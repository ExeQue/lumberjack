import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { DashboardFilterControls, TopBar } from '@/components/lj/top-bar';
import {
    bucketLabel,
    Badge,
    Card,
    EmptyState,
    Eyebrow,
    Input,
    PageTitle,
    Select,
    numClass,
    tableClass,
    tdClass,
    thClass,
    Sparkline,
    spreadTips,
    tipAlign,
} from '@/components/lj/ui';
import { KindBadge } from '@/components/lj/kind-badge';
import { SampleNote } from '@/components/lj/sample-note';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { PageBody } from '@/layouts/lumberjack-layout';
import {
    formatDuration,
    formatNumber,
    formatPercent,
    formatTime,
} from '@/lib/format';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useProjectLive } from '@/lib/use-project-live';
import { show as projectShow } from '@/routes/projects';
import { index as routesIndex } from '@/routes/routes';
import { show as traceShow } from '@/routes/traces';
import { REQUEST_KINDS } from '@/types/lumberjack';
import type {
    DashboardFilters,
    ProjectHeader,
    RequestKind,
    RouteStat,
    TeamShared,
} from '@/types/lumberjack';

type Filters = DashboardFilters & {
    sort: string;
    search: string;
    route: string;
    method: string;
    domain: string | null;
    route_domain: string | null;
    /** A kind to narrow the table to; 'none' is ordinary requests. */
    kind: RequestKind | 'none' | null;
    /** The open route's kind: 'none' for an ordinary one, null for all of its kinds. */
    route_kind: RequestKind | 'none' | null;
};

type Detail = {
    method: string;
    route: string;
    domain: string | null;
    kind: RequestKind | null;
    route_name: string | null;
    hourly: { t: string; p50: number | null; p95: number | null }[];
    slowest: {
        at: string;
        host: string | null;
        domain: string | null;
        status: number | null;
        /** Whether an MCP call was answered with an error; null for other requests too. */
        mcp_failed: boolean | null;
        duration_us: number;
        trace_id: string | null;
        queries: number | null;
    }[];
};

type Props = {
    project: ProjectHeader;
    filters: Filters;
    routes: RouteStat[];
    /** The domains requests came in on in the period. */
    domains: string[];
    detail: Detail | null;
    /** The lowest sample rate of the period's requests; null when none was sampled. */
    sample_rate: number | null;
};

export default function RoutesIndex({
    project,
    filters,
    routes,
    domains,
    detail,
    sample_rate,
}: Props) {
    const t = useT();
    const { team } = usePage<{ team: TeamShared }>().props;
    const [search, setSearch] = useState(filters.search);

    useProjectLive(
        project.uuid,
        ['performance.changed'],
        ['routes', 'domains', 'detail', 'sample_rate'],
    );

    const apply = (changes: Partial<Filters>, only?: string[]) => {
        const query = Object.fromEntries(
            Object.entries({ ...filters, ...changes }).filter(
                ([, v]) => v !== null && v !== '',
            ),
        ) as Record<string, string>;

        router.get(
            routesIndex(project.uuid, { query }).url,
            {},
            { preserveState: true, preserveScroll: true, replace: true, only },
        );
    };

    useEffect(() => {
        if (search === filters.search) {
            return;
        }

        const timer = setTimeout(() => apply({ search }), 300);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    // Split by domain, a route is told apart by its domain too.
    const split = routes.some((r) => r.domain !== null);
    const isSelected = (r: RouteStat) =>
        r.route === filters.route &&
        r.method === filters.method &&
        (filters.route_kind === null ||
            (r.kind ?? 'none') === filters.route_kind) &&
        (r.domain === null || r.domain === (filters.route_domain ?? ''));
    const pick = (r: RouteStat) =>
        isSelected(r)
            ? apply(
                  {
                      route: '',
                      method: '',
                      route_domain: null,
                      route_kind: null,
                  },
                  ['detail', 'filters'],
              )
            : apply(
                  {
                      route: r.route,
                      method: r.method,
                      route_domain: r.domain,
                      route_kind: r.kind ?? 'none',
                  },
                  ['detail', 'filters'],
              );
    const selected = routes.find(isSelected);
    const hasMcp = routes.some((r) => r.mcp);
    const totalRequests = routes.reduce((sum, r) => sum + r.requests, 0);

    return (
        <>
            <Head title={`${t('routes.title')} · ${project.name}`} />
            <TopBar
                crumbs={[
                    { label: team.name },
                    {
                        label: project.name,
                        href: projectShow(project.uuid).url,
                        mono: true,
                    },
                    { label: t('routes.title') },
                ]}
            >
                <DashboardFilterControls
                    filters={filters}
                    environments={project.environments}
                />
            </TopBar>
            <PageBody>
                <PageTitle
                    title={t('routes.title')}
                    description={
                        <>
                            {t(
                                'routes.description',
                                { requests: formatNumber(totalRequests) },
                                routes.length,
                            )}{' '}
                            <SampleNote rate={sample_rate} />
                        </>
                    }
                    actions={
                        <>
                            <label className="sr-only" htmlFor="route-search">
                                {t('routes.search')}
                            </label>
                            <Input
                                id="route-search"
                                type="search"
                                placeholder={t('routes.search')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-56 max-w-full"
                            />
                            {(domains.length > 1 || filters.domain) && (
                                <>
                                    <label
                                        className="sr-only"
                                        htmlFor="route-domain"
                                    >
                                        {t('routes.domain.label')}
                                    </label>
                                    <Select
                                        id="route-domain"
                                        value={filters.domain ?? ''}
                                        onChange={(e) =>
                                            apply({
                                                domain: e.target.value,
                                                route: '',
                                                method: '',
                                                route_domain: null,
                                            })
                                        }
                                    >
                                        <option value="">
                                            {t('routes.domain.all')}
                                        </option>
                                        {domains.map((d) => (
                                            <option key={d} value={d}>
                                                {d}
                                            </option>
                                        ))}
                                    </Select>
                                </>
                            )}
                            {(routes.some((r) => r.kind !== null) ||
                                filters.kind) && (
                                <>
                                    <label
                                        className="sr-only"
                                        htmlFor="route-kind"
                                    >
                                        {t('routes.kind.label')}
                                    </label>
                                    <Select
                                        id="route-kind"
                                        value={filters.kind ?? ''}
                                        onChange={(e) =>
                                            apply({
                                                kind: (e.target.value ||
                                                    null) as Filters['kind'],
                                                route: '',
                                                method: '',
                                                route_domain: null,
                                                route_kind: null,
                                            })
                                        }
                                    >
                                        <option value="">
                                            {t('routes.kind.all')}
                                        </option>
                                        <option value="none">
                                            {t('routes.kind.none')}
                                        </option>
                                        {REQUEST_KINDS.map((k) => (
                                            <option key={k} value={k}>
                                                {t(`routes.kind.${k}`)}
                                            </option>
                                        ))}
                                    </Select>
                                </>
                            )}
                            <label className="sr-only" htmlFor="route-sort">
                                {t('routes.sort.label')}
                            </label>
                            <Select
                                id="route-sort"
                                value={filters.sort}
                                onChange={(e) =>
                                    apply({ sort: e.target.value })
                                }
                            >
                                <option value="p95">
                                    {t('routes.sort.p95')}
                                </option>
                                <option value="count">
                                    {t('routes.sort.count')}
                                </option>
                                <option value="errors">
                                    {t('routes.sort.errors')}
                                </option>
                                <option value="total">
                                    {t('routes.sort.total')}
                                </option>
                                <option value="apdex">
                                    {t('routes.sort.apdex')}
                                </option>
                                <option value="mcp_errors">
                                    {t('routes.sort.mcp_errors')}
                                </option>
                            </Select>
                        </>
                    }
                />

                <Card className="relative overflow-x-auto">
                    {routes.length === 0 ? (
                        <EmptyState title={t('routes.empty_title')}>
                            {t('routes.empty_body')}
                        </EmptyState>
                    ) : (
                        <table className={tableClass}>
                            <thead>
                                <tr>
                                    <th className={thClass}>
                                        {t('routes.columns.route')}
                                    </th>
                                    {split && (
                                        <th
                                            className={`${thClass} hidden lg:table-cell`}
                                        >
                                            {t('routes.columns.domain')}
                                        </th>
                                    )}
                                    <th className={`${thClass} text-right`}>
                                        {t('routes.columns.requests')}
                                    </th>
                                    <th
                                        className={`${thClass} hidden text-right md:table-cell`}
                                    >
                                        p50
                                    </th>
                                    <th className={`${thClass} text-right`}>
                                        p95
                                    </th>
                                    <th
                                        className={`${thClass} hidden text-right md:table-cell`}
                                    >
                                        p99
                                    </th>
                                    <th className={`${thClass} text-right`}>
                                        {t('routes.columns.error_rate')}
                                    </th>
                                    {hasMcp && (
                                        <th
                                            className={`${thClass} text-right`}
                                            title={t(
                                                'routes.columns.mcp_errors_help',
                                            )}
                                        >
                                            {t('routes.columns.mcp_errors')}
                                        </th>
                                    )}
                                    <th className={`${thClass} text-right`}>
                                        {t('routes.columns.total')}
                                    </th>
                                    <th
                                        className={`${thClass} text-right`}
                                        title={t('routes.columns.apdex_help', {
                                            target: formatDuration(
                                                APDEX_TARGET_US,
                                            ),
                                            tolerated: formatDuration(
                                                4 * APDEX_TARGET_US,
                                            ),
                                        })}
                                    >
                                        {t('routes.columns.apdex')}
                                    </th>
                                    <th
                                        className={`${thClass} hidden md:table-cell`}
                                    >
                                        {t('routes.columns.trend')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {routes.map((r) => {
                                    const active = isSelected(r);

                                    return (
                                        <tr
                                            key={`${r.method} ${r.kind ?? ''} ${r.domain ?? ''} ${r.route}`}
                                            className={cn(
                                                'lj-row hover:bg-panel-2/60',
                                                active && 'bg-panel-2',
                                            )}
                                        >
                                            <td
                                                className={cn(
                                                    tdClass,
                                                    'min-w-48 md:min-w-[280px]',
                                                    active &&
                                                        'shadow-[inset_2px_0_0_var(--lj-amber)]',
                                                )}
                                            >
                                                <button
                                                    type="button"
                                                    aria-pressed={active}
                                                    onClick={() => pick(r)}
                                                    className="lj-row-link cursor-pointer text-left font-mono text-xs wrap-anywhere text-ink hover:text-amber"
                                                >
                                                    <span className="text-ink-3">
                                                        {r.method}
                                                    </span>{' '}
                                                    {r.route}
                                                    {r.kind && (
                                                        <KindBadge
                                                            kind={r.kind}
                                                        />
                                                    )}
                                                    {/* Wraps whole onto the next line rather than mid-name. */}
                                                    {r.route_name && (
                                                        <span className="ml-2 inline-block text-ink-3">
                                                            {r.route_name}
                                                        </span>
                                                    )}
                                                </button>
                                                {/* The domain column shows from lg, below it the domain sits under the route. */}
                                                {split && (
                                                    <span
                                                        className={cn(
                                                            'block font-mono text-[11px] lg:hidden',
                                                            r.domain
                                                                ? 'text-ink-2'
                                                                : 'text-ink-3',
                                                        )}
                                                    >
                                                        {r.domain ||
                                                            t(
                                                                'routes.domain.unknown',
                                                            )}
                                                    </span>
                                                )}
                                            </td>
                                            {split && (
                                                <td
                                                    className={cn(
                                                        tdClass,
                                                        'hidden font-mono text-xs lg:table-cell',
                                                        r.domain
                                                            ? 'text-ink-2'
                                                            : 'text-ink-3',
                                                    )}
                                                >
                                                    {r.domain ||
                                                        t(
                                                            'routes.domain.unknown',
                                                        )}
                                                </td>
                                            )}
                                            <td
                                                className={`${tdClass} ${numClass}`}
                                            >
                                                {formatNumber(r.requests)}
                                            </td>
                                            <td
                                                className={`${tdClass} ${numClass} hidden md:table-cell`}
                                            >
                                                {formatDuration(r.p50)}
                                            </td>
                                            <td
                                                className={`${tdClass} ${numClass}`}
                                            >
                                                {formatDuration(r.p95)}
                                            </td>
                                            <td
                                                className={`${tdClass} ${numClass} hidden md:table-cell`}
                                            >
                                                {formatDuration(r.p99)}
                                            </td>
                                            <td
                                                className={cn(
                                                    tdClass,
                                                    numClass,
                                                    r.error_rate > 0.01
                                                        ? 'text-err'
                                                        : r.error_rate === 0 &&
                                                              'text-ink-3',
                                                )}
                                            >
                                                {formatPercent(r.error_rate, 2)}
                                            </td>
                                            {hasMcp && (
                                                <McpErrorCell mcp={r.mcp} />
                                            )}
                                            <td
                                                className={`${tdClass} ${numClass} text-ink-2`}
                                            >
                                                {formatDuration(r.total_us)}
                                            </td>
                                            <td
                                                className={cn(
                                                    tdClass,
                                                    numClass,
                                                    r.apdex !== null &&
                                                        (r.apdex < 0.7
                                                            ? 'text-err'
                                                            : r.apdex < 0.85 &&
                                                              'text-warn'),
                                                )}
                                            >
                                                {r.apdex === null
                                                    ? '-'
                                                    : r.apdex.toFixed(2)}
                                            </td>
                                            <td
                                                className={`${tdClass} hidden md:table-cell`}
                                            >
                                                <Sparkline
                                                    values={r.series ?? []}
                                                    tips={spreadTips(
                                                        r.series ?? [],
                                                        filters.period,
                                                        formatNumber,
                                                    )}
                                                    color="var(--lj-info)"
                                                    label={t(
                                                        'routes.trend_label',
                                                        {
                                                            count: formatNumber(
                                                                r.requests,
                                                            ),
                                                        },
                                                    )}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </Card>

                <Dialog
                    open={detail !== null}
                    onOpenChange={(open) =>
                        !open &&
                        apply(
                            {
                                route: '',
                                method: '',
                                route_domain: null,
                                route_kind: null,
                            },
                            ['detail', 'filters'],
                        )
                    }
                >
                    {detail && (
                        <DialogContent
                            aria-describedby={undefined}
                            className="max-h-[90vh] overflow-y-auto sm:max-w-5xl"
                        >
                            <DialogHeader>
                                <DialogTitle className="pr-6 font-mono text-sm break-words">
                                    <span className="font-mono">
                                        <span className="text-ink-3">
                                            {detail.method}
                                        </span>{' '}
                                        {detail.route}
                                        {detail.kind && (
                                            <KindBadge kind={detail.kind} />
                                        )}
                                        {detail.route_name && (
                                            <span className="ml-2 text-sm text-ink-3">
                                                {detail.route_name}
                                            </span>
                                        )}
                                        {detail.domain && (
                                            <span className="ml-2 text-sm text-ink-3">
                                                {detail.domain}
                                            </span>
                                        )}
                                    </span>
                                </DialogTitle>
                                {selected && (
                                    <span className="text-xs text-ink-3">
                                        {t('routes.detail.summary', {
                                            requests: formatNumber(
                                                selected.requests,
                                            ),
                                            p95: formatDuration(selected.p95),
                                            errors: formatPercent(
                                                selected.error_rate,
                                                2,
                                            ),
                                        })}
                                    </span>
                                )}
                                {selected?.mcp && (
                                    <McpErrors
                                        mcp={selected.mcp}
                                        requests={selected.requests}
                                    />
                                )}
                            </DialogHeader>
                            <div className="flex flex-wrap">
                                <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2 p-4">
                                    <Eyebrow>
                                        {t('routes.detail.hourly')}
                                    </Eyebrow>
                                    <HourlyChart
                                        hourly={detail.hourly}
                                        period={filters.period}
                                    />
                                    {selected && (
                                        <StatusBar
                                            statuses={selected.statuses}
                                        />
                                    )}
                                </div>
                                <div className="flex min-w-0 flex-[1_1_420px] flex-col border-line md:border-l">
                                    <Eyebrow className="px-4 pt-4 pb-2">
                                        {t('routes.detail.slowest')}
                                    </Eyebrow>
                                    {detail.slowest.length === 0 ? (
                                        <p className="px-4 pb-4 text-ink-3">
                                            {t('routes.detail.no_requests')}
                                        </p>
                                    ) : (
                                        <ul>
                                            {detail.slowest.map((s, i) => (
                                                <li
                                                    key={i}
                                                    className="flex flex-wrap justify-between gap-3 border-t border-line/60 px-4 py-2 font-mono text-xs"
                                                >
                                                    <span className="text-ink-2">
                                                        <time dateTime={s.at}>
                                                            {formatTime(s.at)}
                                                        </time>
                                                        {s.domain &&
                                                            !detail.domain &&
                                                            ` · ${s.domain}`}
                                                        {s.host &&
                                                            ` · ${s.host}`}
                                                        {s.queries !== null &&
                                                            ` · ${t('routes.detail.queries', {}, s.queries)}`}
                                                        {s.trace_id && (
                                                            <>
                                                                {' · '}
                                                                <Link
                                                                    href={
                                                                        traceShow(
                                                                            [
                                                                                project.uuid,
                                                                                s.trace_id,
                                                                            ],
                                                                        ).url
                                                                    }
                                                                    title={t(
                                                                        'traces.open',
                                                                    )}
                                                                    className="hover:text-amber hover:underline"
                                                                >
                                                                    {s.trace_id}
                                                                </Link>
                                                            </>
                                                        )}
                                                    </span>
                                                    <span className="flex items-center gap-2">
                                                        {formatDuration(
                                                            s.duration_us,
                                                        )}
                                                        {s.mcp_failed && (
                                                            <Badge tone="err">
                                                                {t(
                                                                    'routes.detail.mcp_failed',
                                                                )}
                                                            </Badge>
                                                        )}
                                                        {s.status !== null && (
                                                            <Badge
                                                                tone={
                                                                    s.status >=
                                                                    500
                                                                        ? 'err'
                                                                        : s.status >=
                                                                            400
                                                                          ? 'warn'
                                                                          : 'neutral'
                                                                }
                                                            >
                                                                {s.status}
                                                            </Badge>
                                                        )}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </DialogContent>
                    )}
                </Dialog>
            </PageBody>
        </>
    );
}

/** Same target as RouteStatisticsQuery::APDEX_TARGET_US. */
const APDEX_TARGET_US = 500_000;

const STATUS_TONES: [keyof RouteStat['statuses'], string][] = [
    ['2xx', 'bg-ok'],
    ['3xx', 'bg-info'],
    ['4xx', 'bg-warn'],
    ['5xx', 'bg-err'],
];

/** The MCP error rate of a route in the table; empty for a route that is no MCP call. */
function McpErrorCell({ mcp }: { mcp: RouteStat['mcp'] }) {
    const t = useT();
    const rate = mcp?.error_rate ?? null;

    return (
        <td
            className={cn(
                tdClass,
                numClass,
                rate !== null && rate > 0.01
                    ? 'text-err'
                    : !rate && 'text-ink-3',
            )}
        >
            {mcp &&
                (rate === null
                    ? t('routes.columns.mcp_errors_unknown')
                    : formatPercent(rate, 2))}
        </td>
    );
}

function McpErrors({
    mcp,
    requests,
}: {
    mcp: NonNullable<RouteStat['mcp']>;
    requests: number;
}) {
    const t = useT();

    return (
        <span className="text-xs text-ink-3">
            {mcp.error_rate !== null &&
                t('routes.detail.mcp_errors', {
                    failed: formatNumber(mcp.failed),
                    known: formatNumber(requests - mcp.unknown),
                    rate: formatPercent(mcp.error_rate, 2),
                })}{' '}
            {mcp.unknown > 0 &&
                t(
                    'routes.detail.mcp_unknown',
                    { calls: formatNumber(mcp.unknown) },
                    mcp.unknown,
                )}
        </span>
    );
}

function StatusBar({ statuses }: { statuses: RouteStat['statuses'] }) {
    const t = useT();
    const total = Math.max(
        1,
        Object.values(statuses).reduce((sum, n) => sum + n, 0),
    );

    return (
        <div className="mt-2 flex flex-col gap-2">
            <Eyebrow>{t('routes.detail.statuses')}</Eyebrow>
            <div
                role="img"
                aria-label={t('routes.detail.statuses_label', {
                    ok: formatNumber(statuses['2xx']),
                    redirect: formatNumber(statuses['3xx']),
                    client: formatNumber(statuses['4xx']),
                    server: formatNumber(statuses['5xx']),
                })}
                className="flex h-2 overflow-hidden rounded-full bg-line"
            >
                {STATUS_TONES.map(([key, tone]) =>
                    statuses[key] > 0 ? (
                        <div
                            key={key}
                            className={tone}
                            style={{
                                width: `${(statuses[key] / total) * 100}%`,
                            }}
                            title={`${key} · ${formatNumber(statuses[key])}`}
                        />
                    ) : null,
                )}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-ink-2">
                {STATUS_TONES.map(([key, tone]) => (
                    <span
                        key={key}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            aria-hidden="true"
                            className={`size-2.5 rounded-sm ${tone}`}
                        />
                        {key}
                        <span className="font-mono text-ink-3">
                            {formatNumber(statuses[key])}
                        </span>
                    </span>
                ))}
            </div>
        </div>
    );
}

function HourlyChart({
    hourly,
    period,
}: {
    hourly: Detail['hourly'];
    period: string;
}) {
    const t = useT();
    const max = Math.max(1, ...hourly.map((h) => h.p95 ?? 0));
    const peak = hourly.reduce<Detail['hourly'][number] | null>(
        (best, h) =>
            h.p95 !== null && (best === null || h.p95 > (best.p95 ?? 0))
                ? h
                : best,
        null,
    );
    const label = peak
        ? t('routes.detail.chart_label', {
              p95: formatDuration(peak.p95),
              time: formatTime(peak.t),
          })
        : t('routes.detail.no_requests');

    const ticks =
        hourly.length > 1
            ? [0, 0.25, 0.5, 0.75, 1].map(
                  (f) => hourly[Math.round(f * (hourly.length - 1))],
              )
            : hourly;
    const tip = (h: Detail['hourly'][number]) =>
        h.p95 === null
            ? `${bucketLabel(h.t, period)} · -`
            : `${bucketLabel(h.t, period)} · p95 ${formatDuration(h.p95)} · p50 ${formatDuration(h.p50)}`;

    return (
        <>
            <div className="flex gap-2">
                <div
                    className="flex w-14 shrink-0 flex-col justify-between text-right font-mono text-[11px] text-ink-3"
                    aria-hidden="true"
                >
                    <span>{formatDuration(max)}</span>
                    <span>0</span>
                </div>
                <div
                    role="img"
                    aria-label={label}
                    className="flex h-[120px] min-w-0 flex-1 items-end gap-[3px]"
                >
                    {hourly.map((h, i) => (
                        <div
                            key={h.t}
                            className="group relative flex h-full flex-1 items-end"
                        >
                            {h.p95 === null ? (
                                <div className="h-[2px] w-full rounded-t-sm bg-line" />
                            ) : (
                                <div
                                    className="relative w-full rounded-t-sm bg-info/45 group-hover:brightness-125"
                                    style={{
                                        height: `${Math.max(2, (h.p95 / max) * 100)}%`,
                                    }}
                                >
                                    <div
                                        className="absolute inset-x-0 bottom-0 bg-info"
                                        style={{
                                            height: `${h.p95 ? ((h.p50 ?? 0) / h.p95) * 100 : 0}%`,
                                        }}
                                    />
                                </div>
                            )}
                            <span
                                className={cn(
                                    'pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded border border-line-strong bg-panel-2 px-2 py-1 font-mono text-[11px] whitespace-nowrap text-ink shadow-lg group-hover:block',
                                    tipAlign(i, hourly.length),
                                )}
                                aria-hidden="true"
                            >
                                {tip(h)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
            <div
                className="ml-16 flex justify-between font-mono text-[11px] text-ink-3"
                aria-hidden="true"
            >
                {ticks.map((h, i) => (
                    <span key={i}>{bucketLabel(h.t, period)}</span>
                ))}
            </div>
            <div className="flex gap-4 text-xs text-ink-2">
                <span className="inline-flex items-center gap-1.5">
                    <span
                        aria-hidden="true"
                        className="size-2.5 rounded-sm bg-info"
                    />
                    p50
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span
                        aria-hidden="true"
                        className="size-2.5 rounded-sm bg-info/45"
                    />
                    p95
                </span>
            </div>
        </>
    );
}
