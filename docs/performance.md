# Performance and traces

These pages show how the app performs: requests, database queries, browser speed, jobs,
scheduled tasks, commands and logs. Each one links to the traces behind it.

::: tip Profiling during development
Lumberjack watches production. To profile a request, job or command in depth on your own
machine, use [Monocle](https://github.com/ExeQue/laravel-monocle).
:::

## Period and environment

Every page has two pickers at the top:

- **Period**: **1 h**, **24 h**, **7 d** or **30 d**. It starts at 24 h, except on Logs,
  where it starts at 1 h. Changes are compared with the period before.
- **Environment**: **All environments**, or one of the environments the project sent
  data from in the last week.

The pickers are part of the page address, so a link opens with the same choice.

## Overview

![The overview of a project](./screenshots/overview.png)

At the top, a card for each key figure, with the change from the period before:

| Card                  | Shows                                                                               |
| --------------------- | ----------------------------------------------------------------------------------- |
| **Requests**          | Requests in the period                                                              |
| **Error rate**        | The share of requests that answered 5xx, and how many exceptions were recorded      |
| **p95 response time** | 95% of requests were faster than this. The p50 and p99 show below it                |
| **Failed jobs**       | The share of job runs that failed, and how many are stuck                           |
| **Open issues**       | Open issues in all environments, whatever the period                                |
| **Health checks**     | How many [health checks](./health) are ok, and how many are down, degraded or stale |

Below the cards, a chip for each health check shows its state in color: red for down,
amber for degraded, blue for recovering, gray for stale or pending.

Then come charts of **Requests over time**, **Exceptions over time** and **Response
times** (p95 and p50), and the **Latest issues**, **Slowest routes (p95)** and **Failed
jobs** of the period. When the app samples its data, a note says so; see
[Sampling](#sampling).

## Pages

[Requests](#requests), [Database](#database), [Browser](#browser), [Jobs](#jobs),
[Schedule](#schedule), [Commands](#commands) and [Logs](#logs) each have a page in the
sidebar.

## Requests

![The Requests page with the routes table](./screenshots/routes.png)

Each route shows its requests, p50, p95 and p99, 5xx rate and [Apdex](#apdex). Sort by
highest p95 (the default), most requests, highest error rate, most total time or lowest
Apdex. **Search routes or names** uses the [search syntax](./finding-things#search-syntax)
and matches a route's URI or its route name, such as `orders.show`.

Click a route to open its details in a dialog. They show its p50 and p95 over the period, its status codes and its 10
slowest requests with their query counts.

When requests came in on more than one domain in the period, a **Domain** picker appears
next to the search. With **All domains**, the same route on two domains shows as two
rows, with a **Domain** column.

### Inertia, Livewire and MCP requests

With [Laravel Lumberjack](./libraries) 0.13 or later, the SDK tells Inertia and Livewire
requests apart from ordinary ones, and from 0.16 also calls to a `laravel/mcp` server. Each
kind of a route is its own row with a badge:

| Kind                 | What it is                                                      |
| -------------------- | --------------------------------------------------------------- |
| **Inertia**          | An Inertia visit answered with a page object                    |
| **Inertia partial**  | A partial reload, such as the request that loads deferred props |
| **Inertia prefetch** | A visit prefetched before the user asked for it                 |
| **Livewire**         | A Livewire update, under the component and method it called     |
| **MCP**              | A call to the app's own MCP server, under the tool it called    |

![An Inertia app's requests: each page as a visit, a partial reload and a prefetch](./screenshots/routes-inertia.png)

A partial reload is much lighter than the full visit, so the two would skew each other's
times in one row. A Livewire update is shown as `livewire:cart.checkout@save` instead of
`/livewire/update`, so a polling component does not hide a slow `save`. A property update
without a call shows as `@(update)`, and a request that updated several components at once
as `livewire:(batch)`.

![A Livewire app's requests: the polling bell apart from the reply form's save](./screenshots/routes-livewire.png)

An MCP server has one address, so without the tool its slow and quick tools would share a
row. A tool is shown as `/mcp → get-timeline`, and the protocol's other methods in
parentheses, such as `/mcp → (tools/list)`. `/mcp → (tools/call)` is calls that never ran a
tool, such as one the server does not have.

![An app's MCP server: each tool with its own times and MCP errors](./screenshots/routes-mcp.png)

A tool that answers with an error is still an HTTP 200, so it is not in the error rate. The
**MCP errors** column, shown when the table has MCP calls, is the share of calls answered with
an error, and **Highest MCP error rate** sorts by it. Calls whose outcome the SDK cannot
tell, such as a streamed answer, are left out of the share; when there are no others, it
says **unknown**. Lumberjack stores the method, the tool's name and whether the call failed,
never its arguments, its answer or who made it.

When any route has a kind, a **Kind** picker appears next to the search: all kinds,
ordinary requests only, or one kind.

A trace of an Inertia, Livewire or MCP request shows what the SDK knew about it: the Inertia
component and which props a partial reload asked for, the method, tool and outcome of an
MCP call, or the Livewire components, the methods they called and the page they live on. Each Livewire call and render is a step
on the timeline.

![The trace of a Livewire update of two components, with each call and render](./screenshots/trace-livewire.png)

## Database

![The Database page: queries grouped by SQL with the share of database time](./screenshots/queries.png)

The top shows the number of queries, the total database time and the slowest single
query. Each query shows its calls, total time, share of database time, p95 and max.
Filter by connection, search the SQL, and sort by most total time, highest p95 or most
calls. **Most from** is the line in the app that ran the query most often.

A query is flagged **N+1** when it runs 5 times or more in one request or job. With 7 or 30 days picked, **Most from** and the N+1 flag
cover the last 24 hours only.

## Jobs

![The Jobs page with the Queues card, the job classes and the latest failed runs](./screenshots/jobs.png)

Each job class shows its runs, failure rate, stuck and retried jobs, duration and wait
time. Filter by queue and sort by highest failure rate, most
runs, highest p95 duration or highest p95 wait. Below the job classes are the **latest failed, stuck and released
runs**, with their parameters, an **Open trace** and the issue they became.

A run is **Queued**, **Processing**, **Processed**, **Released** (put back on the
queue), **Failed** or **Stuck**. A run is stuck when it has been processing for longer
than its timeout plus 2 minutes, or 10 minutes for a job without a timeout. A banner
links to the stuck runs.

## Queues

The Jobs page shows a **Queues** card once agents report queue sizes (the queues the SDK
is set to watch). Per connection and queue:

- **Waiting:** jobs on the queue now. Gray when no agent has reported the queue for 5
  minutes.
- **Workers:** how many workers run on the queue, when the SDK reports it. Red when
  jobs wait and no worker runs. A worker on several queues counts on each.
- **Oldest pending:** how long the oldest waiting job has waited, for Redis and database
  queues.
- **p95 wait:** time from queued to started of the jobs that ran in the period.
- **Size:** the highest size per bucket over the period.
- **Alert:** the queue's own [backlog alert](./alerts#queue-backlog) thresholds, for
  team owners and admins. **custom** marks a queue with its own thresholds, **muted** a
  queue that never alerts.

A [queue backlog alert](./alerts#queue-backlog) catches a queue that grows because every
worker is dead.

## Schedule

![The Schedule page with each task's cron, status and its recent runs](./screenshots/schedule.png)

Each task shows the command it runs, cut to one line, with its description under it (the one given in the schedule, else the artisan command's own), its cron, its latest status (**Running**, **Finished**, **Failed**,
**Skipped** or **Missed**), the last and next run and a strip of its last 20 runs. A
task's details list its runs with their exit code and host. Sort by name, or by next run
to see what is due first; tasks without a next run come last.

A run is late after a minute, and **missed** when it has not started 5 minutes after
its time. A missed run becomes an issue. A task that has not been reported for 24 hours
is no longer flagged. **Forget task**, for owners and admins, deletes a task that is
gone from the app, with its runs.

## Commands

![The Commands page with runs, failures and duration per command](./screenshots/commands.png)

Each command shows its runs, failures, average and longest duration, last run and
status. The latest runs below show their arguments and options, exit code and host.
Click a command to open its runs in a dialog.
The number next to **Commands** in the sidebar counts the commands whose last run failed;
a command drops off once it runs fine again.
Queue workers are not listed.

## Logs

![The Logs page with the channel list, the levels and the latest lines](./screenshots/logs.png)

Filter by channel, minimum level (debug to emergency) and release, and search the
messages. The page shows the newest 200 lines; narrow the filters to see older ones.
The search matches whole words, without the `*` syntax of the other search fields. **Manage channels** opens the project's [log channels](./projects#settings).

New lines appear while you are at the top of the list. When you have scrolled down or
selected text, **Show new lines** appears instead.

## Sampling

A busy app's SDK may record only a share of its requests; see the SDK's docs. The pages
then show estimates, marked **Estimated from a 10% sample** with the lowest rate in the
period.

- **Exact:** request counts, throughput, error rate and status codes, as the SDK counts
  every request. Jobs, commands and scheduled tasks are recorded on every run, so their
  counts, failure rates and durations are exact too.
- **From the sample:** p50, p95 and p99, Apdex, and query calls and times. A route whose
  requests were counted but none sampled shows no percentiles.
- **Releases** estimate their requests and error rate from the recorded requests.

## Apdex

Apdex scores a route from 0 to 1 by how fast its requests felt:

| Request                | Counts |
| ---------------------- | ------ |
| Within 500 ms          | 1      |
| Within 2 s             | ½      |
| Slower, or a 5xx error | 0      |

A score below 0.85 shows in amber, below 0.7 in red.

## Browser

**Browser** shows how fast pages are for the people using them. The
[browser script](./projects#browser-script) measures Core Web Vitals on every page view,
with the class of device: mobile, tablet or desktop.

At the top, cards show page views and the 75th percentile (p75) of each vital, colored
by Google's thresholds. Each card also shows the share of page views rated good and the
change from the period before:

| Vital | Good     | Poor     |
| ----- | -------- | -------- |
| LCP   | ≤ 2.5 s  | > 4 s    |
| INP   | ≤ 200 ms | > 500 ms |
| CLS   | ≤ 0.1    | > 0.25   |

Between good (green) and poor (red) is needs improvement (amber). INP is the slowest
interaction of the page view.

**All**, **Mobile**, **Tablet** and **Desktop** next to the title narrow every figure on
the page to one class of device. **LCP by device** puts the p75 LCP of the three side
by side.

Below them, a chart per vital shows its p75 per bucket of the period, and **Pages**
lists each page path, with ids grouped as `{id}`, with page views and the p75 of LCP, INP, CLS, TTFB (time to first byte) and FCP (first
contentful paint). Sort it by most viewed or slowest LCP.

**Browser errors** counts the occurrences of browser issues in the period, on every
device, and lists the issues with the most; **All issues** opens them in the issues
list.

Values below zero or above a minute are ignored. Web vitals are kept for 30 days by
default, see [retention](./projects#retention). Until a project receives any, the page
shows how to add the browser script.

## Traces

Everything recorded during one request, job, command or scheduled task shares a trace
id. **Open trace** (on a request, a run or an occurrence) shows it on one time axis:

- the request or job, then
- queries,
- spans: cache reads and writes (hits and misses), outgoing HTTP calls, mails,
  notifications and Redis commands,
- log lines and exceptions.

The header names the request's route, route name and domain. Above the timeline, a summary
counts the queries, outgoing calls, cache operations and misses, mails, notifications,
Redis commands, log lines and exceptions. Which spans are recorded depends on the SDK.

![A trace of a failed job: its queries, a log line and the exception, on one time axis](./screenshots/trace.png)

Paste a trace id in the [command palette](./finding-things) to open it.

## Limits

| What                       | Limit                                 |
| -------------------------- | ------------------------------------- |
| Queues on the Queues card  | 20                                    |
| Log lines on the Logs page | The newest 200 that match the filters |
| Steps in a trace           | 500                                   |
