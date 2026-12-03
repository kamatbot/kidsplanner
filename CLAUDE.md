# Fam ETC — project instructions

Fam ETC is a hybrid iOS + web family hub (school calendars, homework,
activities, goals, and family group chat for 2 parents + kids). It evolves the
original KidsPlanner web app in this repo. Following the RetireOdds model: a
native SwiftUI shell with native tabs for the hero screens (Today, Chat,
Calendar, Homework) and WKWebView surfaces for the rest (Settings, Goals,
Activities, billing, marketing). All product decisions are recorded in
[APP-BRIEF.md](APP-BRIEF.md) — that brief is a contract; changing Identity or
Design rows is a rebrand/pivot and requires listing affected files and getting
explicit confirmation first.

## Architecture at a glance
- **Web app** (fametc.com, on Hostinger): Node/Express backend, passkey auth,
  encrypted JSON storage, Stripe billing, marketing/landing + desktop family
  settings. Reuses the RetireOdds server foundation (see rename map in the brief).
- **iOS app** (com.fametc.app, Apple team B4F73U5RGR): native SwiftUI shell,
  native tabs for Today/Chat/Calendar/Homework, HybridWebView for Settings/Goals/
  Activities, iPhone + iPad adaptive layouts, shared cookie session (one passkey
  login across native + web). APNs push at launch. Native document scanner
  (Vision OCR) exists (`ScannerService`/`DocumentScannerViewController` + the
  `Bridge` JS⇄native router) but is currently **unwired**: its only host,
  `WebShellController`, was superseded by the plain-WKWebView `HybridWebView`
  (no bridge). Re-wire the bridge into `HybridWebView` before relying on the
  scanner — see the iOS note in [docs/ARCHITECTURE-PLAN.md](docs/ARCHITECTURE-PLAN.md).
- **Screen Time / parental controls**: removed on 2026-11-27. They live in the
  separate Canopy product now (github.com/kamatbot/canopy-parental-control); do
  not add Screen Time, FamilyControls or home-network code back into Fam ETC.
  Every family is the whole Fam ETC (no plan gate); creating a family needs an
  invite code.
- **Family assistant** (`lib/family-assistant.js`): the built-in assistant seat, shown
  to users as **Cuety** since 2026-12-03 (was "Hermes"; `@Cuety` mentions, `@Hermes`
  still accepted). Internal ids keep the old name for shipped clients:
  `/api/hermes/*`, room id `hermes`, `hermes:` scope keys, `hermes-nudge` cards.
  A parent's @Hermes message (or any message in their private Hermes thread)
  makes the server call the Claude API with a compact family snapshot and tools
  (add/update event and to-do, reminders, notes, follow-ups, undo); writes run through
  `operatorExecution.runDirectParentAction`. Needs `ANTHROPIC_API_KEY`;
  `FAM_ASSISTANT=off` disables it, `FAM_ASSISTANT_MODEL` overrides the model.
  It stays silent while an external Hermes gateway is connected. The external
  Hermes Agent gateway was uninstalled on 2026-11-06. Memory (family notes,
  reminders, chat follow-ups, undo log) lives in `lib/assistant-memory.js`;
  chat follow-up detection in `lib/chat-followups.js` (`FAM_FOLLOWUPS=off`
  stops it). Design: [docs/HERMES-ASSISTANT.md](docs/HERMES-ASSISTANT.md).
  A parent can hand their own Hermes seat to an outside agent (Cuety) in
  Settings → Connections → Family assistant (`lib/external-assistant.js`):
  their Hermes messages then go to its signed webhook / MCP inbox and it answers
  with `fametc_assistant_reply`. Design: [docs/EXTERNAL-ASSISTANT.md](docs/EXTERNAL-ASSISTANT.md).
- **Hermes reminders** (`lib/proactive-loop.js`): a once-a-minute server loop
  that ports the Mac's old `proactive.py` planner (school day end, welcome
  home, tonight's homework, dinner). It reads `hermes-proactive.buildState()`
  and posts with `hermesThreads.postNudge()` (idempotent, pushes, topic and
  kid-safety rules). `FAM_PROACTIVE=off` stops it.
- **MCP connector** (`lib/mcp-server.js`, `mcp-oauth.js`, `mcp-tools.js`,
  `mcp-monitor.js`): a parent connects FamETC to Claude, Cuety or any MCP
  client at `https://www.fametc.com/mcp` (OAuth under `/mcp/oauth/*`, never
  `/oauth/*`, which is PathOdds). `FAM_MCP=on` turns it on, `FAM_MCP_WRITE=on`
  adds the write tools. Design: [docs/MCP-CONNECTOR.md](docs/MCP-CONNECTOR.md).
- **Family chat**: lightweight custom real-time (WebSocket/polling) on our own
  backend, encrypted at rest — net-new, not a copy-ready component.
- **Private child feeds** (`lib/school-api.js`): parents connect each child in
  Settings with the St Andrews homework + timetable capability URLs. FamETC
  retains only the separately encrypted shared code, performs an immediate
  import, then conditionally syncs server-side every eight hours using ETags.
  `chrome-extension/` is now an optional helper only for school stats and
  legacy verified-completion delivery; its active flow must not import
  homework, timetable, or ECA data. The stored-credential Moodle importer is
  retained only as rollback compatibility and is not presented in the UI.

## Deploy pipeline (standing authorization granted 2026-07-03)
For an authorized web release: **test → commit → merge to main → deploy → verify on live fametc.com.**
Hostinger deployments must come from committed, merged `main`, never a feature branch. Verify the release SHA equals current `origin/main` before packaging or uploading. A request for a branch handoff stops before merge/deploy, even under standing authorization.
- **Canonical packer:** use [`scripts/pack-deploy.sh`](scripts/pack-deploy.sh)
  for the Hostinger artifact. It refreshes the approved `.env.hostinger`
  fallback, stamps the commit, excludes `ios/`, includes only the named APNs
  key, and boot-smokes the extracted archive under production settings.
- [`scripts/deploy-hostinger.sh`](scripts/deploy-hostinger.sh) is a compatibility
  wrapper for the canonical packer. It preserves the optional output path and
  default `../Builds/` archive, enforces Node 24, prints a deprecation notice,
  and contains no independent archive recipe. The older dual-script pointer in
  [`docs/ARCHITECTURE-PLAN.md`](docs/ARCHITECTURE-PLAN.md) now means canonical
  packer plus this compatibility wrapper.
- **Artifact-only means no deployment:** if the user asks for a ZIP, build, or
  archive, package and provide that artifact only. Do not upload it, start a
  hosting build, or deploy it—even when an earlier deployment was planned or
  authorized—unless the user explicitly asks to deploy again after receiving
  the artifact.
- **Bare fametc.com is served by LiteSpeed, not Node:** the Business plan can't
  start the extra Node process the apex host needs (it answered 503, breaking
  passkey association). `public_html` carries the files in
  [`deploy/hostinger-public_html/`](deploy/hostinger-public_html/) (static
  `.well-known` association files + an apex→www 301). After every deploy run
  [`scripts/check-apex.sh`](scripts/check-apex.sh); if it fails, re-upload those
  files (TUS, same as the archive) and keep them in sync with server.js.
- Run tests (`node --test`) before committing.
- Commit each completed task with a conventional commit message; never bundle
  unrelated changes.
- Deploy to Hostinger via the Hostinger MCP / deploy script, then verify on the
  live domain — a change is not "done" until confirmed where the user sees it
  (live fametc.com for web; the device/simulator for iOS), not just localhost.
- iOS builds ship via **TestFlight** first, then App Store — never auto-shipped.
- **iOS version (user rule 2026-10-27, updated 2026-11-27):** `MARKETING_VERSION`
  lives only in `ios/project.yml` (all targets inherit it). 1.3 was approved and
  1.4 archived, so new builds use **1.5 or higher**. Never set a version or build
  number at or below one already uploaded — App Store Connect rejects it.
- **Opening Xcode (user rule 2026-11-27):** finished work is merged to `main`.
  When asked to open Xcode, first update the owner's checkout to the latest
  `origin/main` and run `xcodegen`; never open a checkout missing the latest
  changes.
- CI trigger and branch-protection observations are recorded in
  [`docs/CI-RELEASE.md`](docs/CI-RELEASE.md); refresh the dated provider read
  there before each release.

## Client contract and recovery checks

- Server response roles are represented by `User.role`/`kidId` in
  `ios/FamETC/Networking/Models.swift` and `MeResponse`; chat responses use
  `ChatMessage`/`MessagesResponse` and must keep optional `roomId`/`senderName`
  backwards-compatible for old caches. Verify these with the existing native
  model fixtures and the focused server role/privacy tests before changing a
  boundary.
- Sign-out is a server-side recovery boundary: native `APIClient.logout()`
  posts to `/api/logout`, and `tests/session-revocation.test.js` proves a
  copied signed cookie is rejected after the session generation is bumped.
  Keep backup-code recovery (`ios/FamETC/Onboarding/BackupCodeSignInView.swift`)
  and the shared cookie sync in scope when touching auth.

## Security & data
- Encryption at rest for chat messages + kids' data (datacrypto.js pattern).
  **DATA_ENCRYPTION_KEY loss = data loss** — back it up offline; record the
  backup location in the brief before first production deploy.
- Never echo secrets (API keys, Stripe keys, tokens, encryption keys) into chat,
  logs, or commits. Use env vars in the Hostinger panel; refer to them by name.
- Baseline security (headers, rate limits, signed sessions) is the decided gate;
  running `/security-review` before real families beyond the owner's use it is a
  recommendation on record (app handles kids' data + family chat).

## Conventions
- Prefix: `FAM` / `fam` for JS globals and env vars; `fam_` for storage keys
  (migrate the original KidsPlanner `kp_` keys). After scaffolding,
  `grep -ri 'retireodds\|RO_\|np_sess\|kp_'` must return zero hits.
- No secrets in the repo. Keep generated bundles unedited by hand.
- Calendar sync: dedup by iCal UID, rolling window (past 2 weeks → next 3
  months), per-feed keyword filters (school sport feed has 3,500+ events).

## Reference
- [APP-BRIEF.md](APP-BRIEF.md) — full decisions record, component plan, rename
  map, launch checklist.
- [FEATURE_PLAN.md](FEATURE_PLAN.md) — the phased feature roadmap and the verified
  St Andrews public Google Calendar feeds (Phase 2).
