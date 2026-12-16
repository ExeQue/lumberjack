<?php

declare(strict_types=1);

namespace App\Domains\Performance\Http\Controllers;

use App\Domains\Performance\Enums\RequestKind;
use App\Domains\Performance\Models\RequestRun;
use App\Domains\Performance\Queries\RouteStatisticsQuery;
use App\Domains\Performance\Support\RequestTraffic;
use App\Domains\Projects\Models\Project;
use App\Domains\Projects\Presenters\ProjectPresenter;
use App\Domains\Shared\Enums\Period;
use App\Domains\Shared\Http\Concerns\ReadsDashboardFilters;
use App\Domains\Shared\Support\Percentiles;
use App\Domains\Shared\Support\StatisticsCache;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RouteController
{
    use ReadsDashboardFilters;

    public function __invoke(Request $request, Project $project, RouteStatisticsQuery $query, ProjectPresenter $presenter): Response
    {
        Gate::authorize('view', $project);

        $period = $this->period($request);
        $environment = $this->environment($request);
        $sort = (string) $request->query('sort', 'p95');
        $search = trim((string) $request->query('search', ''));
        $selected = (string) $request->query('route', '');
        $method = (string) $request->query('method', '');
        // A domain to narrow every figure to; the open route's own when the table is split.
        $domain = $request->query('domain');
        $domain = is_string($domain) && $domain !== '' ? mb_strtolower(mb_substr($domain, 0, 255)) : null;
        $routeDomain = $request->query('route_domain');
        $routeDomain = is_string($routeDomain) && $routeDomain !== '' ? mb_strtolower(mb_substr($routeDomain, 0, 255)) : null;
        // A kind to narrow the table to ('none' is ordinary requests), and the open route's own.
        $kind = $this->kind($request->query('kind'));
        // An ordinary row's is 'none'; none at all is every kind, as before kinds were told apart.
        $routeKind = $this->kind($request->query('route_kind'));

        return Inertia::render('routes/index', [
            'project' => $presenter->header($project, $request->user()),
            'filters' => [...$this->filters($request), 'sort' => $sort, 'search' => $search, 'route' => $selected, 'method' => $method, 'domain' => $domain, 'route_domain' => $routeDomain, 'kind' => $kind === '' ? 'none' : $kind, 'route_kind' => $routeKind === '' ? 'none' : $routeKind],
            'domains' => fn (): array => $query->domains($project->id, $period, $environment),
            'routes' => fn (): array => $this->withSeries($project, $period, $environment, $domain, $query->get($project->id, $period, $environment, $sort, $search, domain: $domain, kind: $kind, byKind: true)),
            'sample_rate' => fn (): ?float => $query->sampleRate($project->id, $period, $environment, $domain),
            'detail' => fn (): ?array => $selected === '' ? null : $this->detail($project, $period, $environment, $domain ?? $routeDomain, $routeKind, $method, $selected),
        ]);
    }

    /**
     * A RequestKind value, '' for 'none' (ordinary requests), or null for anything else.
     */
    private function kind(mixed $kind): ?string
    {
        return $kind === 'none' ? '' : RequestKind::fromEvent($kind)?->value;
    }

    /**
     * @return array<string, mixed>
     */
    private function detail(Project $project, Period $period, ?string $environment, ?string $domain, ?string $kind, string $method, string $route): array
    {
        $since = $period->since();
        $size = $period->bucketSeconds();
        // A named route by its index; only a request no route matched is found by its url.
        // Split rather than OR-ed, so the (project_id, route, occurred_at) index is used.
        $named = DB::table('request_runs')->where('project_id', $project->id)->where('route', $route)->where('occurred_at', '>=', $since)->exists();
        $scope = fn ($q) => $q->where('project_id', $project->id)->where('occurred_at', '>=', $since)->where('method', $method)
            ->when($named)->where('route', $route)
            ->when(! $named)->whereNull('route')
            ->when(! $named)->where('url', $route)
            ->when($environment !== null)->where('environment', $environment)
            ->when($domain !== null)->where('domain', $domain)
            ->when($kind !== null && $kind !== '')->where('kind', $kind)
            ->when($kind === '')->whereNull('kind');

        // Percentiles from the runs the SDK picked; a run kept only for being slow would skew them.
        $byBucket = DB::table('request_runs')->tap($scope)->where('sampled', true)
            ->selectRaw("FLOOR(EXTRACT(EPOCH FROM occurred_at) / ?) * ? AS bucket, ".Percentiles::select('duration_us', '0.50', 'p50').', '.Percentiles::select('duration_us', '0.95', 'p95'), [$size, $size])
            ->groupByRaw('1')
            ->get()
            ->mapWithKeys(fn (object $row): array => [(int) $row->bucket => ['p50' => (int) $row->p50, 'p95' => (int) $row->p95]]);

        // Every bucket of the period, empty where no request came in, so one busy hour is
        // one bar among the rest and not the whole chart.
        $hourly = [];
        $start = intdiv($since->getTimestamp(), $size) * $size;

        for ($at = $start; $at <= now()->getTimestamp(); $at += $size) {
            $hourly[] = ['t' => date(DATE_ATOM, $at), 'p50' => $byBucket[$at]['p50'] ?? null, 'p95' => $byBucket[$at]['p95'] ?? null];
        }

        $slowest = RequestRun::query()->tap($scope)->orderByDesc('duration_us')->limit(10)->get();
        // The queries of the slowest runs' traces in one go.
        $queries = DB::table('query_runs')->where('project_id', $project->id)
            ->whereIn('trace_id', $slowest->pluck('trace_id')->filter()->unique()->values())
            ->groupBy('trace_id')->selectRaw('trace_id, COUNT(*) AS c')->pluck('c', 'trace_id');

        return [
            'method' => $method,
            'route' => $route,
            'domain' => $domain,
            'kind' => $kind !== '' ? $kind : null,
            'route_name' => RequestRun::query()->tap($scope)->whereNotNull('route_name')->latest('occurred_at')->value('route_name'),
            'hourly' => $hourly,
            'slowest' => $slowest->map(fn (RequestRun $r): array => [
                    'at' => $r->occurred_at->toIso8601String(),
                    'host' => $r->host,
                    'domain' => $r->domain,
                    'status' => $r->status_code,
                    'mcp_failed' => $r->context['mcp']['failed'] ?? null,
                    'duration_us' => $r->duration_us,
                    'trace_id' => $r->trace_id,
                    'queries' => $r->trace_id !== null ? (int) ($queries[$r->trace_id] ?? 0) : null,
                ])->all(),
        ];
    }

    /**
     * Adds each route's requests per bucket for the sparkline column: of its own domain
     * when the table is split by domain, else of every domain the filter lets in.
     *
     * @param  list<array<string, mixed>>  $routes
     * @return list<array<string, mixed>>
     */
    private function withSeries(Project $project, Period $period, ?string $environment, ?string $domain, array $routes): array
    {
        $size = $period->bucketSeconds();
        $start = intdiv($period->since()->getTimestamp(), $size);

        // Cached like the table it belongs to, so a live reload does not group the period again.
        $counts = collect(StatisticsCache::remember('routes-series', $period, [$project->id, $environment, $domain], fn (): array => RequestTraffic::query($project->id, $period->since(), null, $environment, $domain)
            ->selectRaw('method, route, domain, kind, FLOOR(EXTRACT(EPOCH FROM occurred_at) / ?) AS b, SUM(requests) AS c', [$size])
            ->groupByRaw('method, route, domain, kind, b')
            ->get()
            ->map(fn (object $row): array => (array) $row)
            ->all()))
            ->groupBy(fn (array $row): string => $row['method'].' '.$row['kind'].' '.$row['route']);

        return array_map(function (array $route) use ($counts, $start, $period): array {
            $rows = $counts->get($route['method'].' '.($route['kind'] ?? '').' '.$route['route']);
            $series = array_fill(0, $period->buckets() + 1, 0);

            foreach ($rows ?? [] as $values) {
                $index = (int) $values['b'] - $start;

                if ($index >= 0 && $index < count($series) && ($route['domain'] === null || $route['domain'] === $values['domain'])) {
                    $series[$index] += (int) round((float) $values['c']);
                }
            }

            return [...$route, 'series' => $series];
        }, $routes);
    }
}
