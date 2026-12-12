# Fam ETC · School day

Interactive design proposal for the signed-in family planner. Based on [581699d](https://github.com/kamatbot/kidsplanner/tree/581699d102ed527b7b319c701e03d773d7e19900) and the public [Fam ETC](https://fametc.com/) experience. This is a design branch. Existing brand approvals, production routes, account boundaries and release settings remain unchanged.

**Design goal** A parent should be able to answer “Who’s picking Leo up?” and a child should be able to answer “What’s due?” before either has to explore the app. Give every school event, assignment and family conversation a way back to the same plan.

## Open and try

Use [index.html](index.html) from a full checkout or serve the repository root and visit `/docs/design/school-day/`. The HTML file viewer on GitHub shows code. Relative paths reuse the repository’s Geist font and nine native My Corner stickers. [art.js](art.js) contains the custom illustrations and avatars. [app.js](app.js) contains fictional, in-memory state. [style.css](style.css) and [paper.svg](paper.svg) define the presentation. No build step or third-party asset service.

1. **Claim a pickup.** Begin as Kate. Choose “I’ll pick up” from Today or below Leo’s question. Watch the same decision appear in the thread and day plan. Open the confirmed driver to release the pickup. Try “What time?” for a sample reply.
2. **Experience speed.** Type several messages quickly. On a computer use Enter to send, Shift+Enter for a line break and / to focus chat. Tap a bubble for reactions and actions. Swipe right on a phone to reply. Try the empty composer’s heart and the smile button’s sticker drawer.
3. **Try recovery.** In chat’s ••• menu choose “Fail the next message”. Send, continue typing and retry the failed bubble. Repeat with offline mode and reconnect. Try receiving a sample message while reading older history. Change rooms via the room title and switch back to find the draft.
4. **Turn words into a plan.** Tap a text bubble → Add to calendar. Review title, date, time, person and location. Save. A plan for today also appears on Today. A later plan stays on its own date.
5. **Do homework together.** Open Fractions worksheet as Kate. Share it in chat or plan time. From the avatar choose Mia. Open Homework, work through the steps, mark it done and tell the family. Return as Kate. The assignment is in Completed, and Kate cannot check it off on Mia’s behalf.
6. **Connect school.** School → Manage → Disconnect for one child. Review the consequence, then reconnect. Try the mismatched-link path. Check the other child’s assignments throughout. Under School calendars, preview and subscribe to a sample swim calendar. Remove it independently.

7. **Plan a full week.** Open [Calendar](index.html#calendar). Pick October 14, then try Week. Monday has overlapping commitments and Tuesday is a school holiday. Try Mia alone, turn homework off, then toggle Timetable. Return to the family calendar. Pick a time on the grid, save a family event, edit its time and share it in chat. Return to the same week. On a phone, use the add button beside the day.

The day is a fictional Wednesday, 14 October. The walkthrough includes two parents, two children and an example trip. The identity switch and transport controls are review-only. No connection to school, messaging backend, microphone, analytics or real accounts. Optional local photo previews use browser object URLs. Use sample content. Reload clears the demo. There is no benchmark result in this handoff.

## Why change it

The public homepage already makes the useful promise. School information arrives once and a family thread helps people act on it. The [reference desktop](../family-rings/today-desktop-light.png) puts the parent ring, two large sets of progress rings and points ahead of the timeline. Current [web navigation](../../../public/index.html) has separate role-specific destinations and overflow menus. The existing [product principles](../../../PRODUCT.md) still give us the right test for each screen. Does it save this family time?

| Current friction | Decision | Evidence to collect |
| --- | --- | --- |
| Parents read counts, then locate the task that needs attention. | One time-sensitive decision with the person, time, place and a verb. No aggregate score. | Can a parent identify and accept a pickup from the first screen? |
| A parent must know which Settings path contains their child’s school connection. | School becomes a top-level destination. A small status link takes Today directly there. | Can a parent distinguish stale data from an empty workload? |
| The Homework hub, progress surfaces and Today repeat related information. | One assignment identity with three presentations. Today gives a short list, Homework gives the full list and chat references the item. | Can a child share a blocker without retyping the assignment? |
| Many message actions compete with the content. The current web text send awaits the POST before clearing the draft. | Keep one contextual reply row and a quiet composer. Move the rest behind the bubble, plus and smile. Clear an accepted local draft immediately. | Can people send three distinct messages during one slow round trip and retry only the failed one? |

These are findings from public copy, source and reference designs. They are hypotheses about real usage. No signed-in family data or production telemetry was used.

## Navigation and simplification

Keep five first-level destinations in the order Today, Calendar, Homework, School and Chat across phone, iPad and web. Today is the default once joined. Chat expands in place on large screens. Persistent navigation should take a person back to their last scroll position in each destination. Keep the existing passkey, invitation and account-recovery flows.

| Destination | Keep in the first view | Move out of the way |
| --- | --- | --- |
| Today | Full day shortcut, optional school exception, one decision, three pending assignments and upcoming plans | Personal profile, child profiles, notifications and account controls behind avatar. |
| Calendar | Full-width Month, Week and Day, person filters, deadlines and separate timetable | Chat remains one tab away with its draft intact. Event details, edit and sharing open in context. |
| Homework | Due groups, child filter for adults, completed work and Add | Details, steps, work sessions, existing study support and photo/PDF import belong inside assignment or Add. |
| School | One connection per child, health, last successful refresh, pair or repair, separate read-only calendar subscriptions | Feed internals, keyword filters and diagnostics behind Manage. Children have a read-only My school view for their own day. |
| Chat | Family conversation by default, room picker, media, stickers, contextual replies and one composer | Room-specific unread counts in picker. Cuety and trip threads stay separate, preserving authorized room IDs. Pin, flag, delete and conversions live on message actions. |

**Existing secondary features.** Preserve links and data. Keep a single “Family tools” list behind the production profile for trips, meals, shopping, notes, activities and goals. They can open contextually from a plan or message. Move learning, daily content, habits, puzzles, rewards and My Corner to the child’s personal space. Preserve the existing routines for families who use them. Remove points, streaks, ring summaries, promotional tiles, assistant queues and empty setup cards from the shared start screen. Avoid an additional catch-all tab. Keep billing, privacy, exports, family membership, sign out and account switch accessible even if family loading fails. The demo intentionally stops at the five core surfaces.

## Surface behavior

### Today

The only large panel is the next decision that benefits from a human. Rank an unresolved change affecting today before an unclaimed pickup, then the next unhandled commitment, then the first unfinished assignment. Break ties by deadline. Avoid repeating a resolved item as urgent. A confirmed pickup remains visible until the time passes, with its driver and the option for that person to release it. The fixture demonstrates pickup and a study fallback. Production selection must be derived from actual data.

- A fixable school exception appears before the decision for parents only. No connection yet gives one invitation to connect, plus manual entry. A failed refresh leaves the last known data visible with its age. Success is quiet.
- Homework previews use the same scoped IDs and statuses as the full list. Sort unfinished overdue first, then local due date. The count is all visible unfinished work. Show at most three rows. Keep “No open homework” separate from “Couldn’t check homework”.
- The date and Full day open Calendar in Day view including all-day items. Keep event identity, school origin, time zone, conflict details and the existing full calendar route there. Avoid squeezing the week into the header.
- **New product behavior** is assigning pickup directly from a message. Use an explicit structured event reference and family-confirmed driver assignment. The first tap creates one pending operation with both the plan card and chat reply subscribed to it. Commit the owner on server acknowledgement and project a single system message. Make the server reject a competing claim atomically. Show the confirmed owner after conflict. Never infer custody or silently change a driver based on prose. Until the backend supports this, use an editable message and keep ownership unconfirmed.

### Calendar

**Calendar owns the complete family schedule.** Today is a short view into the same records. Keep the native Calendar tab and current web route. Use [calendar.js](calendar.js) and [calendar.css](calendar.css) as the design reference. Keep the current web calendar functions in [app.js](../../../public/js/app.js) as the authority for production event identity, role scoping, recurrence and sync.

- Enter Calendar directly in Month. A shortcut from Today opens Day at the fixture date. Switching modes preserves the selected date and filters. Previous and next move by the current period, clamping the date to the last day of a shorter month. Today returns to the current date. Arrow keys move between date buttons.
- Give the calendar all available width, including the former chat dock. Keep chat mounted and drafts intact. Sharing opens Family chat. The collapse action returns to the prior planner surface. The preview deep link is **#calendar**.
- Desktop Month uses a Monday-first grid with four to six weeks. A filled date identifies today, an outline identifies the selection. Show up to two event or deadline labels per cell plus an overflow count. The selected agenda contains every item with time, owner, place and assignment links. Selecting the same date again opens Day.
- Desktop Week uses a shared hour axis. All-day events and due dates sit above the timed lanes. Concurrent events share horizontal space. Exactly adjacent intervals do not overlap. The grid extends through midnight and expands to accommodate early starts. On entry scroll near the selected day’s first appointment. Clicking an empty hour prefills an event.
- Day uses a seven-day strip, full time ranges and a separate deadline list. A deadline is never given a made-up start time. Creating study time is a separate deliberate action. Finishing the assignment removes the deadline, preserving any study appointment.
- Below 761 px, Month keeps seven columns with colored markers instead of clipped titles. The complete day list follows the grid. Week becomes a dated, vertically scrolling agenda. Keep day selections at least 44 pt high and provide a compact date-strip layout for very narrow devices. Use labels, not color alone, in accessible names.
- Everyone includes family-wide events plus scoped events. Filtering to Mia or Leo keeps shared commitments visible. Children see family plans and their own authorized work only. Timetable is a separate read-only layer. School → Class timetable opens that child’s lessons. Hide creation and editing while in this mode. Never merge the raw timetable into the default parent week.
- Violet identifies family-wide plans, pink and blue identify the two sample children, and amber identifies homework. Filter dots, avatars, labels and event details supply redundant cues. Preserve each real child’s configured color.
- The prototype demonstrates one-off timed and all-day events, editing, deletion with confirmation, chat sharing and schedule filtering. School imports are read-only. The existing production editor must additionally preserve multi-day spans, recurring series and exceptions, categories, notes, source attribution, moved notices, duplicate checks, guest/role restrictions and event provenance. Do not change an entire series when editing an occurrence without explicit scope.
- Use the family’s time zone and calendar-safe date math. Keep floating all-day dates separate from instants. Preserve scroll, selection and drafts through sync. Test month/year boundaries, leap years, DST changes, two simultaneous pickups, long labels, dense days and calendar changes while the event editor is open.

### School connectors

Use [school.js](../../../public/js/school.js), [school routes](../../../lib/routes/school.js), [private feeds](../../../lib/school-api.js) and [calendar feeds](../../../lib/school-feeds.js) as separate contracts.

| Connection | Setup and result | Recovery |
| --- | --- | --- |
| St Andrews Bangkok private feeds | Parent selects child, supplies homework and timetable links from that one profile, confirms and gets a first import. The UI subsequently shows only status and counts. Refresh conditionally every eight hours per existing integration. | Distinguish missing, waiting, last success, transient failure and paused. Preserve previous data. Mismatch keeps the same child selected with two field-level hints. Allow Sync now, Replace links or confirmed Disconnect. Name exactly whose synced records disappear. |
| Built-in school calendars | Choose relevant calendars for a child. Keep keyword/deadline controls in details. | Show subscription errors independently of private feed health. |
| Custom calendar | Parent previews calendar name, count and example events before subscribing for one child. Make clear it imports events only. | Invalid or inaccessible feed can be corrected without clearing other feeds. Confirm removal and explain which events disappear. |
| School without supported feeds | Continue with manual entry or existing reviewed import tools. | Never imply live support for a provider without an integration. |

Use the existing parent-only status and feeds endpoints. Keep private links out of telemetry, chat, screenshots, clipboard history UI and persisted drafts. Retain the encrypted shared code contract. No school password field, extension dependency or change to read-only access. A child sees authorized data and can ask for help without receiving provider secrets or parent-only responses. The current scanner bridge is unwired. Do not promise native scanning as part of this change.

### Homework

Parents see per-child filters, source, instructions and a way to schedule help. Children see their own assignments, steps and completion control. A parent must never mark homework done for a child. Enforce this on the server as well as the client. Keep the existing [homework route](../../../lib/routes/homework.js) as the source of truth.

1. Always show child, subject, assignment and due day in the first row. On a narrow phone use the child’s name in the metadata. Supply the full date for ambiguous dates and accessibility labels.
2. Open detail without losing list filters. Show school text before optional tools. Keep the on-device starting plan, checklist, files, editing and reminders in context. On completion, allow reopening. Never equate a local checkmark with a verified submission to the school.
3. Sharing is explicit. Carry an authorized assignment reference and a human sentence into Family chat. No source links or private content in push payloads. If a recipient cannot read it, render a neutral private-assignment state. Never issue a sibling fetch. Resolve current status when opening a shared card.
4. On an error, leave work and selections intact. Revert the pending status, give an inline retry and avoid a premature celebration. Celebrate once, when accepted. Tell the family is optional.

## Chat is the fast path

### Interaction contract

| Gesture or control | Result |
| --- | --- |
| Type, then send | The text area clears on local acceptance. Keep keyboard focus, allow another message immediately and show a small sending state on the new bubble. Keep the composer in the same place. |
| Empty composer | Send a heart in one tap. While replying, a heart applies to the quoted message. A long text draft always replaces the heart with Send. |
| Bubble tap or accessible action | Show six frequent reactions, Reply, Add to calendar for eligible text, applicable quick action and Flag. Put existing pin, role-allowed delete, calendar, shopping, meal, buzz and media actions on the appropriate secondary menu. Never put a destructive action under a default swipe. |
| Swipe right | Require 55 pt predominantly horizontal motion and release. Show a quoted strip with cancel. Tap Reply and desktop hover controls provide equivalents. Never fight vertical scrolling or the system back gesture. |
| Smile | Emoji inserts into draft. Sticker sends in one tap. Use FamETC’s original [My Corner art](../../../ios/FamETC/Assets.xcassets) with accessible names. Preserve GIF support behind this drawer. |
| Plus | Choose a photo, an assignment or a plan. Preserve existing voice, PDF and attachment support here. Show upload progress on the media tile. A voice session needs explicit start, preview, cancel and send. |
| Quick reply | Use at most three suggestions tied to the latest actionable item. Hide them while typing. No automated posting. The pickup reply is a specific commitment and uses the same operation as Today. |
| Room title | Show authorized rooms with individual unread counts, never a blended conversation. Preserve draft, quoting state, read cursor and scroll anchor by user, family and room. |
| Incoming while reading older history | Keep the viewport anchored. Offer a New messages button and announce the count. Only auto-follow near the bottom or on an intentional send. |
| Hardware keyboard | Enter sends outside IME composition, Shift+Enter adds a line, slash focuses the composer outside text fields, Escape backs out of the innermost surface. Mobile return stays a newline. |

### What currently adds friction

- In [public/js/app.js](../../../public/js/app.js), handleSendChatMessage guards on chatSending, awaits sendChatMessage and then clears an unchanged draft. chatSendRequest holds one pending payload. Keep the existing merge-by-ID and single long-poll listener. The response and long-poll event can arrive in either order.
- In [ChatView.swift](../../../ios/FamETC/Features/Chat/ChatView.swift), canSend and sendingRooms block another send in the active room. Separate “can enqueue” from “transport busy”. Preserve the separate Cuety, trip and Buzz contracts. See [room handoff](../../handoffs/ios-chat-room-tabs.md).
- [auth.js](../../../public/js/auth.js) and [chat routes](../../../lib/routes/chat.js) support clientMessageId. The family route also accepts expectedContext. [lib/chat.js](../../../lib/chat.js) derives a scope-specific retry ID and checks the payload fingerprint. Keep that behavior.

### Proposed send pipeline

1. On submit capture immutable user, family, role, room, draft generation, payload and one secure clientMessageId per intentional send. A repeated sentence is a new send. A retry keeps the old ID and payload. Check attachment authorization before enqueue.
2. Append a stable local row immediately. Clear only the consumed draft generation. Keep input editable. Queue transport in order per room. Use a small bounded queue, backpressure and explicit inline failures. Do not wait for speech, sticker decode, photo encoding, room refresh or a second round trip to draw text.
3. Set expectedContext where supported. Revalidate before reconnecting. Clear protected caches and suspend stale callbacks on logout, role change, revoked membership or family switch. If persistent offline delivery ships, use protected storage with expiry and explicit policy. Never put child content into plain localStorage. Preserve existing fam_ names, same-origin CSP and encryption at rest.
4. Reconcile response, poll and retry by authoritative ID with a sender-only correlation token. Verify whether each current response echoes that token. Extend the authorized sender response if required. Never match by message text or timing. Patch one row and receipt, preserving scroll, voice playback, selection and focus. Deduplicate notifications and haptics. An accepted server write is not evidence that another person read it.
5. Keep queued, sending, acknowledged, read and failed distinct. A failed message stays in the thread with Retry. Avoid a blocking error sheet. A retry of an old row must never clear current input or jump to another room. Attachment retries retain a valid upload reference. Abort stale transfers. Make an edited retry a new operation.
6. Pre-size media and decode outside the render-critical path. Use lightweight sticker thumbnails on demand and a bounded memory cache. Retain the existing cursor-based receive loop with backoff. Avoid rebuilding the entire transcript or reloading Today per keystroke. Profile long histories before choosing virtualization.

**Review targets, not measurements.** On the oldest supported phone and an iPad, aim for p95 local bubble paint and composer readiness within 80 ms of Send and first visual feedback within one frame. Try three rapid sends under 1.5 s latency, a delayed POST behind an earlier poll, two identical messages, a failed middle message and a photo in flight. Expect three intentional messages in order with no duplicates, no lost draft and no repeated alert. Measure delivery latency separately. Instrument only durations and coarse result codes on test fixtures. Preserve privacy.

## Visual and motion handoff

- **Surfaces** Warm canvas #FBFAF7, white paper, ink #222237, secondary #66657A, rule #E9E7EC, primary violet #6943ED and stronger action ink #5834CE. Mint and pine signal a plan. Amber marks near deadlines with text. Child avatars supply personality, never ranking. Reuse self-hosted Geist. Keep the existing production dark appearance with semantic colors. The prototype demonstrates light mode.
- **Type and spacing** 30–42 px desktop heading, 26–31 px mobile, 21–26 px section heads, 15–16 px bubbles, 13–14 px metadata. Use the system text scale on iOS. Use an 8 pt rhythm, 22–27 pt surface radii and generous white space between jobs. Keep controls at least 44 pt square with invisible hit insets where needed.
- **Wide screens** Up to 1520 px centered. Give chat a stable 392–488 px column and a clear expansion control. Retain production resize support. On iPad landscape keep the dual view for Today and Homework, with the full canvas for Calendar. Below 901 px chat has a dedicated page, five thumb destinations, safe-area-aware composer and bottom sheets. At large Dynamic Type let columns stack early. Avoid losing access to account controls when a keyboard appears.
- **Motion** A sent bubble settles upward 7 pt from 93% scale in 180–280 ms. A heart or sticker can emit a single short color burst. The ball settles once on entry. Avoid repeating the entrance for background updates. A new reaction should move only the reaction cluster. Keep normal messages visually quiet.
- **Haptics** Use native selection feedback at reply threshold, a light tap on explicit reaction and a single soft success on confirmed pickup or homework completion. Do not vibrate for every incoming bubble, background sync or retry. Suppress duplicates across transport callbacks. Honor device settings. Web demonstrates motion only.
- **Accessibility** Provide labeled control equivalents for every gesture, visible focus, dialog focus return, text statuses and color-independent avatars. Announce each new message once, without reading the history again. With Reduce Motion use immediate insertion and a static success mark. Support Reduce Transparency, high contrast, larger text and external keyboards.

## Delivery boundary and checks

This concept does not change [APP-BRIEF.md](../../../APP-BRIEF.md), [DESIGN.md](../../../DESIGN.md), the public homepage or production code. It proposes a different hierarchy from Family Rings. Before adopting it, review the identity and design decisions with the owner. Likely production touchpoints include public/index.html, public/css/horizon.css, public/js/app.js, public/js/school.js, public/js/chat-media.js, public/js/chat-voice.js, the native tab shell, chat view/store, Today, Homework and Networking/Models.swift. Preserve native primary surfaces and the HybridWebView boundary for secondary screens. Reuse existing services. Do not deploy this static study as the live app.

1. **Local prototype review.** Try the seven walkthroughs on Safari and Chrome at 360, 390, 820, 1024 and 1440 px, alongside keyboard-only, large text and reduced motion. Review real touch hit areas, composer placement under the software keyboard and slow-loading assets.
2. **First implementation slice.** Wire the same family room and one real school-fed assignment across Today, Homework and Chat. Preserve the fallback hierarchy until role checks and navigation routes are verified. Keep automatic assignment and pickup actions behind explicit server support.
3. **Connector and safety checks.** Test empty, partial, stale, duplicate import, paused links, replacement and disconnect. Ensure manually added work remains. Verify child-scoped family responses, missing parent fields, revocation, family switching, app relaunch, failed initial loads and accessible sign out.
4. **Chat regression checks.** Extend ChatMergeTests.swift, ModelDecodingTests.swift and relevant web chat and session-revocation tests. Exercise offline reconnect, duplicate poll/POST, media, unread counts, drafts, message moderation and role changes. Check iPhone and iPad on device before release.

No execution tests, builds, native changes or production deployments are part of this handoff.
