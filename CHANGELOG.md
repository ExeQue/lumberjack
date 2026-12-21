# Changelog

All notable changes are written here, newest first, in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. A release's section is also its release notes on GitHub.

## [Unreleased]

## [0.17.1] - 2026-12-21

### Changed

- The image is built on PHP 8.5.14, the latest FrankenPHP 1 image for PHP 8.5. PHP 8.6 waits until the PHP extension installer can install `redis` on it.

## [0.17.0] - 2026-12-16

### Added

- **MCP** requests: a call to an app's `laravel/mcp` server is shown under the tool it called (`/mcp → get-timeline`) with the kind **MCP**, also on its trace. The new **MCP errors** column, with a sort of its own, is the share of calls answered with an error, such as a tool error. Those are HTTP 200, so they stay out of the error rate; calls whose outcome the SDK cannot tell are left out, and said to be unknown. Needs Laravel Lumberjack 0.16.0 or newer. Only the method, the tool's name and whether it failed are stored.
- The `list_routes` MCP tool returns `mcp` for those routes (`failed`, `unknown`, `error_rate`) and sorts by `mcp_errors`.
- `POST /api/ingest` takes `failed` and `unknown` on `request_counts` rows of the kind `mcp`.

### Changed

- Updated the PHP and JavaScript packages, among them Laravel 13.46, Guzzle 8 and Vite+ 1.10.

## [0.16.0] - 2026-11-23

### Added

- Connecting a GitHub repository can reuse a token the team already saved for another repository, picked under **Token** by the repositories it reads, instead of pasting it again.

## [0.15.0] - 2026-11-22

### Added

- A project can have custom alert topics of its own, created in its settings and marked **This project only**; other projects never see them.
- The team and project switchers show how much needs a look in each team and project, the sidebar's numbers added up.

### Changed

- A topic an app sends to that the team does not have becomes the sending project's own topic instead of a team topic, so it no longer shows up on every other project in the team.

### Fixed

- A project's customized custom alert topic is shown by its topic name instead of "Custom alert".
- Pressing Enter on a checkbox, such as **Remember me** on the login page, submits its form like a native checkbox does.

## [0.14.1] - 2026-11-19

### Changed

- The number next to **Commands** in the sidebar counts the commands whose last run failed, instead of every failed run in the last day, so a command that runs fine again drops off at once.

### Fixed

- The film in the README opens on the docs site, where it plays; GitHub only offered it as a download.

## [0.14.0] - 2026-11-19

### Added

- A tour of Lumberjack on film (1:49) at the top of the README and the docs: one night from the first alert to the fix. It is made with Remotion in `video/` and lands in `art/`.
- Inertia and Livewire requests are told apart: requests and request counts carry a `kind` (`inertia`, `inertia-partial`, `inertia-prefetch`, `livewire`), and each kind of a route is its own row on the Requests page with a badge and a **Kind** picker. A Livewire update arrives as its component and method (`livewire:cart.checkout@save`) instead of `/livewire/update`. A request event can carry a `context` with the Inertia component and partial props or the Livewire components and calls, shown on its trace, and Livewire calls and renders are `livewire` spans on the timeline. An unknown kind is stored as an ordinary request. Sent by Laravel Lumberjack 0.13.0 and newer.
- The showcase has a Livewire project (Helpdesk) and an Inertia project (Planner), and the docs show their Requests pages and a Livewire trace.

## [0.13.1] - 2026-11-19

### Fixed

- A new AI price is valid from the start of the day of the oldest AI call kept instead of from now, so usage recorded before it was added gets a cost too. Calls made before a price's **valid from** show no cost; move it back to price them.

## [0.13.0] - 2026-11-19

### Added

- AI usage on status screens: AI cost and AI tokens against the period before (cost by who pays), one AI budget's use with where it is headed, the AI error rate (of one key too), AI cost and tokens per model over time, and the top AI spenders by key, key owner or actor. Keys show by name or short id, never by fingerprint.
- AI usage in the metrics API: `ai_calls`, `ai_errors`, `ai_tokens_input`, `ai_tokens_output`, `ai_tokens_cache_read`, `ai_tokens_cache_write`, `ai_tokens_reasoning` and `ai_cost` (in the team's currency, priced as on the AI pages) as series, filtered and split by environment, provider, model, key (by name or short id), owner, actor (per day) and, for cost, payer. The summary carries the AI usage page's totals, and the Prometheus page `lumberjack_ai_calls`, `lumberjack_ai_tokens` and `lumberjack_ai_cost` per environment, provider and model. Only a team token that may use `get_ai_usage` reads them; public stats never do.
- AI usage tracking: an `ai_call` ingest event records each call an app makes to an AI model, with its provider, model, operation, tokens (input, output, cache read and write, reasoning), duration, status, the key it was made with, the key's owner and the actor who caused it. Prompts and answers are never sent. Calls are added up per hour and per day, per key and per actor.
- API keys are known only by a fingerprint: the app sends a SHA-256 of provider and key, and Lumberjack keeps an HMAC of it made with a secret of each project's own, which every project gets and existing projects are given.
- OpenTelemetry GenAI spans (`gen_ai.*`) are stored as AI calls instead of outgoing HTTP spans, with the older `gen_ai.usage.prompt_tokens` and `completion_tokens` read too. Agent and tool spans are skipped, since their model calls already count.
- **AI usage** page per project: tokens, cost to us and cost to customers, calls and error rate against the period before, cost and tokens over time per model, and the keys, key owners and actors that cost the most, each searchable. A page per key (its prices, who pays for it and its latest calls), per key owner and per actor.
- **AI prices** per million tokens (input, output, cache read, cache write, reasoning) for the whole team, one project, one key owner or one key, by model name or a pattern such as `claude-*`, valid from a moment on. Cost is worked out when shown, never stored, so a price applies to usage recorded before it too, and a price change in the middle of a period prices each side with its own price.
- Who pays for a key: us or the customer. A key with an owner is the customer's unless set otherwise; any other key follows the project's default.
- A **name** for an AI key, given on its page and shown in place of the label the app reports, which calls never change.
- **Find a key** by pasting it: the browser hashes it and only the hash is sent.
- A team **currency** (USD by default) that AI prices and cost are in, on the team page. A project with AI prices or cost budgets of its own cannot move to a team with another currency.
- Retention for **AI calls** (30 days), **Hourly AI usage** and **Daily AI usage** (400 days each), in a group of their own. Keys unused for longer than the AI usage is kept are forgotten. The AI usage totals and keys are kept at least from the start of last month, which AI budgets count.
- **AI budgets** per project, under **AI usage**, **Budgets**: how much the whole project, a set of keys, of key owners or of actors may use a day or a month, in the team's currency or in tokens, of the usage paid by us, by customers or by anyone, with what each used so far and where it is headed by the period's end. Keys, owners and actors are picked by searching for them: keys of any age, owners and actors of the last 90 days. A key's, key owner's and actor's page shows the budgets that count it.
- **AI budget** alert rule: tells once per budget and period as a budget passes 80% and 100% (50% too, if ticked) and when it is on course to go over. Muted during maintenance, like the other rules.
- **AI error rate** alert rule: an AI key with more than 50% of at least 10 calls failing in 15 minutes (all three adjustable, and which environments count), and again when it works.
- **AI budgets and errors** as a kind in the notification settings, for mail, in app and browser push.
- MCP tools for AI usage, in a new **AI usage** permission area: `get_ai_usage`, `list_ai_spenders`, `get_ai_key`, `list_ai_budgets` and `list_ai_prices` to read usage, cost, keys, budgets and prices, and `save_ai_budget`, `delete_ai_budget`, `save_ai_price`, `delete_ai_price`, `update_ai_key` and `set_ai_default_payer` to change them, with the same rules and permissions as the pages. Keys are named by uuid or short id only. Existing tokens get None for the new area.

### Changed

- Alert rules are grouped, on the team's Alerts page and in a project's settings: Issues, Releases, Health, Queues and maintenance, AI, Summary and Custom alerts, which holds the custom alert topics. Groups start folded, say how many of their rules are on and stay as each viewer left them; a search by name or description opens the groups it finds rules in. MCP `list_alert_rules` names each rule's group.

### Fixed

- A screen's widgets show the new period, projects or environment as soon as the screen's are changed in the designer, instead of at their next refresh.
- A page that asks often, such as a status screen or the project search, no longer uses up the limit of other actions: each rate-limited action, such as sending a test alert, now counts on its own.

## [0.12.0] - 2026-11-18

### Added

- **Group** widget on status screens: one card behind the widgets wholly inside it, which then draw no card of their own (**Show card** is locked off). Groups nest, a group moves with all it holds when dragged by the space between its widgets, and it cannot be made smaller than them. Its title is off by default.
- A screen's **Margin** around the grid and **Spacing** between its widgets: none, small, medium (as before) or large. With no spacing, tiles have square corners and neighbours share one border.
- The **QR code** widget's style: the Lumberjack logo on or off, the code's color and a background, its modules, its eyes as a set or outer and inner apart, and up to 3 filters, each picked from pictures of the QR library's own parts, with **Reset** per section. A style phones could not read reliably is refused when saved.
- What a screen's header shows: the logo, the title (or a title of its own), team, projects, environment, period, the count of widgets needing attention and the live state can each be turned off; offline always shows. The header comes in four sizes, and its title grows to the clock's size with nothing under it. The clock can show seconds and the date, in a format of five or one of its own from tokens (`ddd D. MMM`), in the app's language, the TV's own, or one picked.
- **Move to another team** in a project's danger zone, for owners and admins of both teams. The project's own alert rules and channels go with it; links to the old team's rules and channels, MCP token access, the old team's screens' references and assignees or watchers outside the new team are dropped. A taken slug or issue prefix is replaced in the dialog, and each move is in the audit log.
- MCP: `update_screen` sets `margin`, `gap` and `header`; the design guide covers groups and these settings.

### Changed

- Screen settings are in tabs (**Display**, **Look**, **Data**, **Header**); **Aspect** and **Orientation** moved there from the designer's toolbar.
- Spacing, alignment, text and title sizes, theme, fit, aspect and orientation are picked from pictures of what they do, and a screen's projects and header parts from switches.
- `list_widget_types` leaves out the designer's pictures of the QR code's parts.
- The **Mail domain** check's form and docs say what a DKIM selector is entered as (the name only, such as `dkim`) and where to find it.

## [0.11.1] - 2026-11-15

### Changed

- **Administration > System** lists the 10 largest tables with a total of them all under the table, and **Show more** opens every table in a dialog, sorted by size, rows or name.
- **Administration > System** reads the queues and Redis again every 10 seconds; the rest of the page still every minute.

### Fixed

- **Administration > System** names every table in words: one that is no retention data type showed as its raw name (`request_counts`), and now reads **Request counts**, with the table's own name under it.
- The sidebar stays in place while a dialog is open on a page scrolled down; it jumped to the top of the page behind the dialog.
- Names read from a slug spell **TV**, **UTM** and **MCP** in capitals, in health checks, activity and the table list alike.

## [0.11.0] - 2026-11-15

### Added

- **Administration > System**: how the server Lumberjack itself runs on is doing. Its CPU load, memory and disk are sampled every minute (`lumberjack:sample-system`) and shown as they are now and over the last hour, day or week, beside the database's size and largest tables, Redis memory, and the jobs waiting, wait and workers of Lumberjack's own queues. The page says when the scheduler has stopped sampling, and opens when Redis does not answer. The samples are kept 7 days, a new retention data type, **Server metrics**, set at the application level.
- A mail to every administrator when the server's disk is 90% full, sent again only after it has been back under 85%.

### Fixed

- A chart's hover label near the left or right edge opens inward, so it no longer reaches outside the page and makes it scroll sideways.

## [0.10.0] - 2026-11-15

### Added

- **Mail domain** health check: reads from DNS what receiving mail servers look up about a domain that sends mail and says what they would object to. It fails without an SPF record or with several, on one that does not parse, includes a domain without SPF or needs more than 10 DNS lookups with its includes, on `+all`, without a valid DMARC policy, on a missing or revoked DKIM key for the selectors named, on a null MX and on a mail server address whose reverse DNS does not point back; it warns on `?all`, an SPF record without an end, a DMARC policy weaker than the one set (quarantine by default) or applied to part of the mail, and a domain without MX records. A subdomain without a DMARC record takes its parent's. Sends no mail. Available to the MCP tools as type `mail`.
- `LUMBERJACK_HEALTH_DNS_SERVERS` names the name servers DNS and mail domain checks ask, for servers whose own resolver gives no answer to large lookups.

### Changed

- **DNS** checks tell a lookup that got no answer from a record that is missing: a resolver that is down or refuses fails the check with **The lookup of ... got no answer** instead of **No records**. Lookups give a name server 3 seconds, take answers too large for UDP over TCP, and no longer read `/etc/hosts` or the search domains of `resolv.conf`, so a check of a short internal name needs the full name.

## [0.9.0] - 2026-11-13

### Added

- **Packagist** connector: one Composer package per connection, picked from a search of Packagist as it is typed (no key needed). Its page shows the downloads over 1, 7 or 30 days against the days before, the downloads in all, favers, dependents, suggesters and GitHub stars, the downloads per day, the period's downloads by major version, the latest releases, and the security advisories against the package. Packagist publishes a day once it is over, so the page says through which day. The downloads, downloads per day, downloads in all, favers, dependents and the number of advisories are data sources for screens.
- **Activity**: apps record what happens in them (an order placed, a user signed in) with an `activity` ingest event: a name, a group (`default` without one), an optional actor and up to 10 subjects (each a type and a key only, no personal data; an upload can be done to the image and its gallery) and an optional payload of at most 16 KB, scrubbed. The new **Activity** page lists the period's activity by group with a count and trend, for the actors and subjects picked in searchable selects (searched on the server, in natural order, up to 20 of each type); each opens to its occurrences, sortable by actor in natural order and narrowed to actors or subjects by a click, with the payload and a link to the trace. Activity is counted per hour, and the counts outlive it: activity is kept 30 days and its counts 365 by default, two new retention data types. `DELETE /api/activity/actor` (server token) and a **Forget actor** button for team admins delete one actor's activity, such as when an account is deleted. See the new Activity docs page.
- **Activity** on status screens: a stat, gauge or chart counts the activity of its period, narrowed to `group:name` with the filter (`billing:*`); a gauge holds it against a target of the widget's own (red when it falls short), a chart can split it per activity. The metrics API serves it as the `activity` series, filtered by `activity` and split by `group_by=activity`; whole-hour buckets read the hourly counts, shorter ones the activity itself.
- **Most frequent activity** and **Latest activity** lists on status screens; a share link leaves the latest activity's actors and subjects out.
- Activity groups and activities show readably (`order.placed` as **Order placed**, `api` as **API**), with the recorded name beside them, and can be given names of their own: team admins use **Name** beside each on the Activity page, as for Umami's UTM values. The names show on the Activity pages and on status screens, including a chart split per activity.

### Changed

- **About** links to the source on GitHub, and a GitHub mark beside the version in the sidebar opens it too.
- **What's new** on About lists the 10 newest releases (and any older one that is running), the rest behind **Show more**; a version chip or a link to an older release lists them all and opens it.
- **About** lists the release's contributors, each linking to their GitHub profile. The Docker image carries the list, read from GitHub when it is built; a git checkout reads it from GitHub once a day (unless update checks are off) and ends it with **You?**.
- A screen with projects ticked limits its widgets to them: the designer offers only those projects, and only their health checks, data sources and filter names, and a widget's own projects are cut down to the screen's when it shows (one pointing only elsewhere shows nothing). A screen with no project ticked still offers every project of the team. A share link names only the screen's projects.
- The test workflow can be run by hand from the Actions tab.

## [0.8.0] - 2026-11-11

### Added

- **OpenTelemetry**: apps with an OpenTelemetry SDK, and the OpenTelemetry Collector's `otlphttp` exporter, send traces and logs over OTLP/HTTP to `/api/v1/opentelemetry` with the project's server token, in protobuf or JSON, plain or gzip. Server spans become requests, consumer spans job runs, database spans queries, outgoing HTTP and Redis spans spans of the trace, `exception` span events issues with frames read from the stack trace, and log records log lines (at error and above also issues); the resource's environment, `service.version` and `host.name` set the environment, release and host. Same limits as the agent's batches, except at most 2 MB once inflated, and at most 5000 events an export; metrics are taken and dropped. See the new OpenTelemetry docs page.
- **Weekly summary** alert rule, off by default: once a week, on the day and at the time set on the rule (Monday 08:00 by default, in the app's time zone), each project's past 7 days against the 7 before: requests, error rate, p95 and Apdex, new issues and regressions, the most frequent issues, the routes that got slower, uptime and outages, maintenance windows and overruns, failed jobs and missed scheduled tasks, and the releases first seen in the week with the one that brought the most new issues. Like the other rules it is a team rule with project overrides; each channel gets one message with a section per project routed to it, projects with nothing in the week left out. Mail gets the full report, chat channels a line per project with a link, and webhooks the full report as JSON with `event: weekly_summary`.
- **Maintenance windows** per project and environment, planned on the Health page or over MCP, or reported by the app with a `maintenance` ingest event (the Laravel library sends one on `artisan down` and `artisan up`). During a window health checks and queue backlogs are muted up to its expected end, down time does not count against uptime or the SLO widget up to the expected end, errors are flagged **Under maintenance** (a filter on the issues list), and other alerts are still sent, marked as sent during maintenance, with a `maintenance` object in webhooks. Past its expected end the new **Maintenance overrun** rule fires at once and every 30 minutes by default until the window ends, then says how long it ran over; the expected length and the repeat are project settings. Windows show as bands on the charts, in the health history, on the Releases page and on screens.
- **Source maps** for browser errors: upload a bundle's map to `POST /api/ingest/sourcemaps` (with `php artisan lumberjack:sourcemaps` from the Laravel library, or curl), and browser stack traces show the original files, lines and code. Issues group on the original frames, so they stay the same across builds. The minified frames are a toggle away on the issue page; maps are listed under the project's settings and kept 90 days, or longer while they belong to one of the last 10 releases.
- **GitHub** connector: one repository per connection, read with its own read-only fine-grained token (Metadata, Pull requests, Actions, Contents), which connecting checks permission by permission. Its page shows open pull requests, those waiting for review, pull requests merged and workflow runs failed against the period before, open issues, CI on the default branch and the latest release, with tabs for pull requests, Actions and releases. It also counts commits (over time, by author, the latest ones and the top contributors), pull request lead time, stars, forks and watchers. With the optional Issues and security alert permissions it shows issues opened and closed, open bugs, and open Dependabot, code scanning and secret scanning alerts. Every list loads more on demand, and each release opens to its notes. A connection can follow another branch than the default one for CI and commits. Each connection picks which key figures its page shows, and the figures link to the matching page on GitHub. The same figures are data sources for screens.
- **Vipps MobilePay** connector: one ledger per connection, read from the Report API with a sales unit's API keys (client ID, client secret, subscription key, merchant serial number), which connecting uses to look up the ledger the sales unit settles to. Its page shows revenue, transactions, refunds, fees and payouts over the period against the period before, and the revenue of each day; whole days only, as Vipps MobilePay books its ledger per day. It also shows the average order, refund and fee rates, the balance waiting to be paid out, sales by hour and weekday, revenue per sales unit, and lists of the latest transactions, the largest sales and the payouts, loading more on demand. Days are fetched in parallel. The same figures are data sources for screens.

### Upgrading

- Existing teams get the **Maintenance overrun** rule on but with no channels, and the **Weekly summary** rule off with none. Pick their channels on the team's **Alerts** page to receive them; new shared channels are not added to **Weekly summary** either.
- PHP needs `upload_max_filesize` of at least 20M and `post_max_size` of at least 21M for source map uploads, and enough `memory_limit` (512M in the Docker image) for OTLP decoding and the decoded maps each worker keeps. The Docker image sets these.

### Changed

- **Connectors** has a page of its own, always in the project's sidebar: every connector as a card with its icon, what it reads, its tags and its connections, connected ones first, with a search and tag filters kept in the address. The chevron beside the entry folds out the connected ones. **Data sources** no longer lists the connectors, and links to the page instead.

## [0.7.0] - 2026-11-11

### Added

- **Data source value** health check: holds a number from a data source against a warn and a fail limit (`>`, `>=`, `<`, `<=`, `=` or `!=`), judged after each fetch. JSON and Prometheus sources are read at a path; Umami, mosparo and connected apps' number sources over a period, which the check keeps pulled. It fails when the source fails, is not fetched in time or has no number, and shows the value it read. The source is picked in the same searchable, grouped picker as in the screen designer. The MCP tools set it up too.
- **About** shows the changelog the install was built with, by release, with a sticky row of versions to jump to.

### Changed

- A grouped sidebar entry folds its pages out from a chevron beside it, not on hover, so the sidebar no longer changes height under the mouse.
- With a single connector, the sidebar shows it as its own entry instead of under **Connectors**.
- Periods a health check reads are pulled before those only screens show when an app's pulls are rationed, and count on the **Data sources** page as being read: a failing one shows as failing there.

## [0.6.1] - 2026-11-10

### Changed

- Dependencies updated, among them Laravel 13.42, Inertia 3.11 and Tailwind 4.3.4.

## [0.6.0] - 2026-11-10

### Added

- **Connectors**: Lumberjack reads outside services itself, listed under **Data sources**. The first are Umami, on Umami Cloud with an API key or self-hosted with an API key or a login, picking the website from your own and your teams', and mosparo. Each connector can be connected as often as needed, such as several Umami websites in one project.
- An **Umami** page per connected project: visitors, visits, page views, bounce rate and time per visit against the period before, traffic with releases marked, the busiest hours of the week, notes kept as Umami annotations, and pages (with their domain and LCP), sources, audience and events to filter by with a click, search across the period and load more of. The tab, website and view are kept in the address.
- UTM values can be given names, shown on the page, in screens and as the name of a campaign's data source.
- Umami's figures, lists, custom events and UTM campaigns as data sources for screen widgets.
- A **mosparo** page per connected mosparo project: valid and spam submissions, the spam rate and the requests delayed or blocked over 1, 7 or 30 days against the days before, and those submissions per day. Its counts, spam rate and submissions per day are data sources for screens; as mosparo counts whole days, they offer no hour.
- Both connector pages keep their key figures above their tabs and a **Connection** tab, for team owners and admins, to connect another or disconnect.
- On **Data sources**, each connection lists its sources below it, folded away until opened.

### Changed

- A service connection's credentials and settings are kept in one encrypted column.

## [0.5.1] - 2026-11-10

### Added

- **Connect a client** on the team page, and the dialog with a new token, show the setup for Claude Code, Codex, Cursor, VS Code and Claude Desktop, with the token kept in an environment variable or the client's secret store instead of a committed file.

## [0.5.0] - 2026-11-10

### Added

- MCP tokens get a permission per area (issues, telemetry, health checks, scheduled tasks, alerts, data sources, screens, project settings, team) at None, Read, Write or Manage, with presets, single tools turned on or off, and changes per project.
- A token can cover all projects, including ones created later.
- Tokens can be edited without making a new one.
- 55 new MCP tools: set up health checks, alert rules, data sources and project settings, manage labels and bulk-change issues, read releases, browser errors, queues, hosts and metric series, and manage screens and displays. `list_my_permissions` tells an agent what its token may do where.

### Changed

- The token's read or write scope and **Can design screens** are replaced by permissions. Existing tokens keep what they could do, and Read also reaches the new read tools.
- The metrics API reads only the projects where the token reads telemetry, and lists issues only where it reads issues.
- Agents only see the MCP tools their token may use.

## [0.4.1] - 2026-11-09

### Added

- A searchable tree select for data sources, widget sources and time zones, as deep as the groups go.
- The data sources page groups connected sources by what their app files them under with `#[Group]`.

### Fixed

- Release and other summary alerts on Discord link back with a button, like custom alerts.
- A release alert no longer says "First seen just now".
- Changing a scheduled command's description no longer makes a new task and a false "missed" alert. The task keeps its runs under the new name; its issues start fresh.

## [0.4.0] - 2026-11-09

### Added

- Agents can design status screens over MCP: read screens, widgets and data sources, change them live, and open a preview link that expires after 5 minutes. Changing needs a token with **Can design screens**, and only within the token's projects.
- **History** in the screen designer: look at one of the last 20 versions and go back to it.
- The designer notices when a screen was changed somewhere else, and saving on top of it is refused.
- The **Data source** picker in the designer groups connected sources by what their app files them under with `#[Group]`, within each project.

### Changed

- A chart with **Y axis starts at zero** off now fits its axis to the values drawn, at both ends.

## [0.3.1] - 2026-11-09

### Fixed

- A list showing a data source read a raw translation key in its corner.

## [0.3.0] - 2026-11-09

### Added

- **Unit** on a data source value: percent, durations, bytes, bits per second, or your own with a prefix, a word and **Divide by**.
- **Resolution** on a chart of a connected data source.
- Each connected app has a **Time zone**, and Lumberjack tells it the resolution and time zone a series is grouped by.

### Changed

- **External JSON** is called **Data source** in the designer.

## [0.2.0] - 2026-11-09

### Added

- Connected data sources: connect an app using the Laravel package under **Data sources**, and Lumberjack pulls the figures, series, lists and tables it offers, to show on a screen. Pulled only over https, signed with a pull token per connection, one source per call, and only for what a screen shows.

### Changed

- The name of an HTTP check without one of its own is its host, not its whole address.

### Fixed

- Health check chips on a screen could read just "HTTP:" or "SSL:" with no address.

## [0.1.10] - 2026-11-09

### Added

- Health checks Lumberjack runs: **Domain expiry** and **SMTP server**, and HTTP checks can require a value at a JSON path.
- About shows system administrators the size of the database.
- Schedule can sort by next run first.

### Changed

- A reported health check without a name of its own reads as its slug in words: `queue:default` is shown as **Queue: Default**, with the slug under it.
- The name of a check Lumberjack runs is optional, and comes from its settings: an SSL check on example.com is **SSL: example.com**.
- The details of a health check, route, release, job and command open in a dialog instead of under the list.

## [0.1.9] - 2026-11-09

### Added

- System administrators are told when a newer release is out, checked every six hours or right away with **Check now** on About. `LUMBERJACK_UPDATE_CHECK=false` turns it off.
- About links to the changelog.

## [0.1.8] - 2026-11-09

### Added

- **Copy as Markdown** on an issue copies its details, latest stacktrace, context, notes and history, ready to hand to an agent.

### Fixed

- A long release hash on an issue is cut to fit its card, with the full value on hover.

## [0.1.7] - 2026-11-09

### Changed

- The Schedule page cuts a long command to one line and shows the description under it in a muted color, also the description of the artisan command itself. Needs `exeque/laravel-lumberjack` 0.1.5.

## [0.1.6] - 2026-11-09

### Changed

- A missed scheduled task says that Lumberjack received no record of the run, not that the scheduler never ran it.

## [0.1.5] - 2026-11-09

### Changed

- The Schedule page shows the command a task runs, with its description under it. Needs `exeque/laravel-lumberjack` 0.1.3.
- A task's runs open in a dialog.

### Fixed

- Telegram buttons on custom alerts use the primary and danger styles.
- A custom alert with a link Discord or Slack would refuse no longer loses the message: link labels are cut at 75 characters and URLs over 512 are dropped.
- A scheduled artisan command with a description no longer makes two issues when it fails.

## [0.1.4] - 2026-11-09

### Added

- Custom alerts: apps send alerts with a title, message, level, fields, tables and links to named topics, whose channels are picked on the Alerts page. Works on Discord, Slack, Teams, Telegram, ntfy, Pushover, webhooks and mail.
- A project can add channels to a team's topic, or customize it for that project only.
- **Sent alerts** on the Alerts page lists the latest custom alerts and how each channel went.
- New release alert: sent when an environment reports a release for the first time.
- Host charts on the overview: CPU, memory, disk, response times, exceptions and failed jobs, one line per host, with focus on a host through the legend.

### Changed

- Channels on a rule are picked in a dialog, grouped by type, and the rule shows how many it sends to.
- A new channel is no longer added to alert rules automatically.
- The heartbeat answer lists the event types the server knows under `features`.
- An event of an unknown type is skipped and the rest of its batch kept, instead of rejecting the batch.

### Fixed

- The favicon on the docs site works when the docs are served from the root of a domain.

## [0.1.3] - 2026-11-06

### Changed

- Docker: the database and storage are kept in folders next to `compose.yaml`.

## [0.1.2] - 2026-11-05

No changes to the application. The install script and Docker images are now tested in CI.

## [0.1.1] - 2026-11-05

### Fixed

- Project settings install the Laravel package from Packagist.
- A first install is quiet about containers that are not there yet.

## [0.1.0] - 2026-11-05

First public release.

[Unreleased]: https://github.com/ExeQue/lumberjack/compare/v0.17.1...HEAD
[0.17.1]: https://github.com/ExeQue/lumberjack/compare/v0.17.0...v0.17.1
[0.17.0]: https://github.com/ExeQue/lumberjack/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/ExeQue/lumberjack/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/ExeQue/lumberjack/compare/v0.14.1...v0.15.0
[0.14.1]: https://github.com/ExeQue/lumberjack/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/ExeQue/lumberjack/compare/v0.13.1...v0.14.0
[0.13.1]: https://github.com/ExeQue/lumberjack/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/ExeQue/lumberjack/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/ExeQue/lumberjack/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/ExeQue/lumberjack/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/ExeQue/lumberjack/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/ExeQue/lumberjack/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/ExeQue/lumberjack/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/ExeQue/lumberjack/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/ExeQue/lumberjack/compare/v0.6.1...v0.7.0
[0.6.1]: https://github.com/ExeQue/lumberjack/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/ExeQue/lumberjack/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/ExeQue/lumberjack/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/ExeQue/lumberjack/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/ExeQue/lumberjack/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/ExeQue/lumberjack/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/ExeQue/lumberjack/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/ExeQue/lumberjack/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ExeQue/lumberjack/compare/v0.1.10...v0.2.0
[0.1.10]: https://github.com/ExeQue/lumberjack/compare/v0.1.9...v0.1.10
[0.1.9]: https://github.com/ExeQue/lumberjack/compare/v0.1.8...v0.1.9
[0.1.8]: https://github.com/ExeQue/lumberjack/compare/v0.1.7...v0.1.8
[0.1.7]: https://github.com/ExeQue/lumberjack/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/ExeQue/lumberjack/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/ExeQue/lumberjack/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/ExeQue/lumberjack/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/ExeQue/lumberjack/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/ExeQue/lumberjack/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/ExeQue/lumberjack/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/ExeQue/lumberjack/releases/tag/v0.1.0
