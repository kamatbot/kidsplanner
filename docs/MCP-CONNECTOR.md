# FamETC MCP connector

Status: built 2026-12-02 (read tools, write tools, OAuth, alerts, "Connected apps" in Settings), off by default
behind `FAM_MCP=on` and `FAM_MCP_WRITE=on`. Written 2026-12-01.

## As built

- Code: `lib/mcp-oauth.js`, `lib/mcp-server.js`, `lib/mcp-tools.js`, `lib/mcp-monitor.js`, mounted in `server.js`
  with `RL_MCP_MAX` (default 300/min) and `RL_MCP_AUTH_MAX` (default 60 per 15 min). Tests: `tests/mcp-connector.test.js`.
- Grants are pinned to the parent's existing `authSessionGeneration` instead of a new `sessionVersion`. FamETC's
  logout already bumps it and signs out every device, so signing out also disconnects every app.
- Replaying a rotated-out refresh token ends the whole connection (reuse detection).
- Write tools reuse `family-assistant.runWrite` (now exported, with `{ via, grantId }` added to the undo-log entry)
  and `operatorExecution.validateAction` for `dryRun`. `fametc_undo_last` only undoes this grant's own writes.
- Idempotency keys are kept for 24 hours per grant; reusing a key with different arguments is an error.
- The login page now honours a same-site `?next=` path so a signed-out parent returns to the consent page.
- Turning it on: set `FAM_MCP=on` (and later `FAM_MCP_WRITE=on`) in hPanel's Node.js environment variables and
  restart, then add `https://www.fametc.com/mcp` as a custom connector in Claude.

A remote MCP server that lets a parent connect FamETC to Cuety (and to Claude, Claude Code or any MCP
client), so their assistant can answer "what's on today", "is Maya's maths homework done" or "add the dentist
on Thursday at 4" from FamETC's real data. It copies the RetireOdds connector, which is already in production,
and reuses FamETC's existing write path, so no new business logic is invented here.

## What already exists

| Piece | Where | Reuse? |
|---|---|---|
| RetireOdds remote MCP | `retireodds` repo, `lib/mcp-server.js`, `lib/mcp-oauth.js`, `lib/mcp-tools.js`, `lib/mcp-monitor.js` (about 1,240 lines) | **Yes, port it.** Streamable HTTP at `POST /mcp`, OAuth 2.1 with discovery (RFC 9728), dynamic client registration (RFC 7591), PKCE S256, passkey sign-in plus a consent page, hashed codes and tokens, rotating refresh tokens. |
| Hermes operator MCP | `lib/hermes-mcp.js`, mounted at `POST /api/hermes/mcp` behind `requireHermes` | **No.** It serves the external Hermes gateway (uninstalled 2026-11-06) and needs a per-message `actorToken`. Leave it alone; it is not a user-facing connector. |
| OIDC provider | `lib/oidc-provider.js`, `/oauth/authorize` and `/oauth/token` | **No, and avoid its paths.** It is a single-client provider for PathOdds. The connector's OAuth endpoints must live under `/mcp/oauth/*` so the two never collide. |
| Built-in assistant tools | `lib/family-assistant.js`: `add_event`, `update_event`, `add_todo`, `update_todo`, `set_reminder`, `remember`, `forget`, `close_followup`, `undo_last` | **Yes, as the write catalogue.** Their writes run through `operatorExecution.runDirectParentAction` with the undo log; the MCP write tools call the same functions. |
| Family snapshot | `lib/family-context.js`, `operator.contextForFamily` | **Yes**, for the read tools and `fametc_today`. |
| Integration grants | `lib/integration-grants.js` | Pattern only. Connector grants get their own store (below). |

## Endpoint and hosting

- URL: `https://www.fametc.com/mcp`. The bare apex `fametc.com` is served by LiteSpeed, not Node (see
  CLAUDE.md), so every MCP and OAuth URL, and every URL inside the discovery metadata, must use the `www` host.
- Transport: MCP Streamable HTTP, stateless JSON responses, no SSE stream, no session id, like RetireOdds.
  Support protocol `2025-11-25` and the newer `2026-07-28` routing headers the same way `hermes-mcp.js` already does.
- Cookies are never accepted on `/mcp`: bearer tokens only, so a web page cannot ride a parent's session into it.

## Authorization

Port `lib/mcp-oauth.js` from RetireOdds with these changes:

1. **Paths:** `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server` (both served
   by Node on `www`), `POST /mcp/oauth/register`, `GET|POST /mcp/oauth/authorize`, `POST /mcp/oauth/token`,
   `POST /mcp/oauth/revoke`.
2. **Who can connect:** parents only. The consent page requires a parent passkey session (`requireParent`).
   Kid and display accounts can never authorize. One grant covers one family.
3. **Scopes:** `family:read` (default) and `family:write` (opt-in checkbox on the consent page, off by default).
   The consent page names the client (from its registration), lists what each scope allows in plain words, and
   shows the family it applies to.
4. **Revocation:** a "Connected apps" section in Settings lists each grant (client name, scopes, created, last
   used) with a Disconnect button. FamETC has no `sessionVersion` today, so add one to the parent record, bump it
   on "sign out everywhere", and pin each grant to it as RetireOdds does.
5. **Storage:** only hashes of codes, tokens and client secrets, in the datastore meta bag so connecting never
   bumps the family's data revision. Access tokens last 1 hour, refresh tokens rotate on every use, codes expire
   after 10 minutes and are single-use, bound to client, redirect URI and PKCE challenge.
6. **Redirect URIs:** https, or http on a loopback host (Claude Code). Cuety's service redirect is https.

## Tools

Names are `fametc_*`. Every tool takes optional `kidId` filters where it makes sense, returns compact JSON (cap
each response at 64 KB like `hermes-mcp.js`), and carries MCP annotations (`readOnlyHint`, `destructiveHint`,
`idempotentHint`). Text that came from outside FamETC (school feeds, imported calendars, homework descriptions,
chat) is returned inside an `untrusted` field so clients fence it.

### Read (`family:read`)

| Tool | Returns | Built on |
|---|---|---|
| `fametc_today` | Today and tomorrow for the family: events, homework due, open to-dos, meals, reminders, pending decisions, one line per item | `family-context.js` snapshot |
| `fametc_calendar_list` | Events in a date range (max 31 days), with kid, category, source (manual, school feed, imported) | `GET /api/calendar/events` logic in `lib/routes/calendar.js` |
| `fametc_homework_list` | Homework by kid and status (due, overdue, done) with due dates | `lib/homework.js` |
| `fametc_todos_list` | Family to-dos (open by default) | `lib/actions.js` |
| `fametc_activities_list` | Recurring activities and their next sessions | `lib/activities.js` |
| `fametc_meals_week` | This week's menu and pantry gaps | `lib/meals.js` |
| `fametc_goals_list` | Goals and progress | `lib/goals.js` |
| `fametc_decisions_list` | Open family decisions and who has responded | `lib/decisions.js` |
| `fametc_family` | Members (display names, roles, kid ages), no contact details | `lib/family.js` |
| `fametc_check_alerts` | Things worth a nudge, each with a stable id and severity `action`/`warn`/`info`: calendar clashes, homework due tomorrow not started, overdue to-dos, school feed sync failures, decisions waiting on this parent | new `lib/mcp-monitor.js`, built only from the modules above |

`fametc_check_alerts` mirrors RetireOdds' `check_alerts`: a scheduled Cuety bot can call it and report only ids
it has not seen before.

### Write (`family:write`, parent grants only)

| Tool | Same as assistant tool | Notes |
|---|---|---|
| `fametc_calendar_add_event` | `add_event` (`calendar.create`) | |
| `fametc_calendar_update_event` | `update_event` (`calendar.update`) | only events the family owns, not school-feed events |
| `fametc_todo_add` / `fametc_todo_update` | `add_todo` / `update_todo` | |
| `fametc_reminder_set` | `set_reminder` | reminder goes to the granting parent |
| `fametc_note_add` | `remember` | |
| `fametc_undo_last` | `undo_last` | undoes this grant's last write |

Rules for every write tool:

- It runs through `operatorExecution.runDirectParentAction` with the granting parent as the actor and
  `via: "connector:<client name>"` recorded in the action log, so FamETC's history shows who changed what.
- It takes a required `idempotencyKey`; a retry with the same key returns the first result.
- It accepts `dryRun: true`, which returns exactly what would change without changing it. Cuety uses this to
  show an approval card before it calls again for real.
- No delete tools in v1. Deleting stays a parent action in the app.

### Never exposed

School credentials or capability URLs, private kid chats and kid companion conversations, passkeys, billing,
invite codes, push tokens, raw attachments. Family chat is out of v1; if added later it needs its own scope.

## Files

| File | Change |
|---|---|
| `lib/mcp-oauth.js` | new, ported from RetireOdds (paths, parent-only, scopes, family binding) |
| `lib/mcp-server.js` | new, ported (mount `/mcp`, bearer auth, protocol versions, size caps) |
| `lib/mcp-tools.js` | new: the catalogue above, calling existing modules only |
| `lib/mcp-monitor.js` | new: alert aggregation for `fametc_check_alerts` |
| `server.js` | mount with its own rate limiters (`RL_MCP_AUTH_MAX`, `RL_MCP_MAX`) |
| Settings web page | "Connected apps" list with Disconnect |
| `deploy/hostinger-public_html/` | nothing: discovery documents are served by Node on `www` |
| `tests/` | below |

## Tests

- OAuth: discovery documents, DCR, PKCE S256 only, code single-use and expiry, refresh rotation and reuse
  detection, kid account refused at consent, revoke and "sign out everywhere" both cut access, wrong family
  impossible.
- `/mcp`: no cookie auth, bearer required, `family:read` token refused on write tools, 64 KB cap, protocol
  version handling (reuse the `hermes-mcp.js` tests).
- Tools: each read tool against the seed family; each write tool creates the same record the assistant tool
  creates, appears in the undo log with `via: connector:...`, honours `dryRun` and `idempotencyKey`;
  `fametc_check_alerts` ids are stable across calls.
- Live check after deploy: connect from Claude (custom connector, `https://www.fametc.com/mcp`) and from Cuety,
  list tools, call `fametc_today`, then `fametc_calendar_add_event` with `dryRun`.

## Rollout

1. Read tools plus OAuth behind `FAM_MCP=on` (off by default), tested with Claude's custom connector.
2. Write tools behind `FAM_MCP_WRITE=on`, after the Cuety approval-card flow exists (see Cuety's
   `docs/CONNECTORS-PLAN.md`).
3. Turn both on in production and add FamETC to Cuety's connector catalogue.

## Open questions

- Should a grant be able to narrow to some kids only? (v1: whole family.)
- Should `fametc_today` include the family chat's open follow-ups? They come from `lib/chat-followups.js` and
  may quote chat text, so v1 leaves them out.
- Retention of the connector audit trail: keep with the existing action log rules?
