---
name: Fam ETC — School Day
description: Calm paper-and-ink family planner built so a parent sees who is handling pickup and a child sees what is due before exploring the app.
spec: origin/design/fametc-school-day:docs/design/school-day/README.md
supersedes:
  - Family Rings (web, 2026-09-26)
  - Soft Rings (iOS, 2026-10-17)
colors:
  canvas: '#FBFAF7'
  card: '#FFFFFF'
  ink: '#222237'
  muted: '#66657A'
  rule: '#E9E7EC'
  violet: '#6943ED'
  action-ink: '#5834CE'
  wash: '#F0EBFF'
  plan-mint: '#D9F4DF'
  plan-mint-end: '#C0EDDD'
  plan-pine: '#153B34'
  plan-pine-action: '#193F38'
  plan-ok-bg: '#DFF7EB'
  plan-ok-ink: '#236550'
  deadline-amber-bg: '#FFF0D7'
  deadline-amber-now-bg: '#FFEFE6'
  deadline-amber-ink: '#864512'
  deadline-amber-now-ink: '#A74422'
  deadline-amber-edge: '#EC9438'
typography:
  family: Geist
  weights: 100–900
  numeric: tabular-nums
  desktop-heading: 30–42px / 705
  mobile-heading: 26–31px / 705
  section-heading: 21–26px / 705
  bubble: 15–16px / 460
  metadata: 13–14px / 450
radii:
  surface: 22–27px
  card: 22px
  chat-panel: 26px
  hero-and-dialog: 27px
  input: 12px
  pill: 999px
spacing:
  rhythm: 8pt
  desktop-max-width: 1520px
  touch-target-min: 44pt
layout:
  docked-chat-width: 392–488px
  mobile-breakpoint: '<901px'
  calendar-compact-breakpoint: '<761px'
---

# School Day

The owner-confirmed design specification is `origin/design/fametc-school-day:docs/design/school-day/README.md`, superseding **Family Rings** on web and **Soft Rings** on iOS. All signed-in web and native primary surfaces share this system while preserving production dark mode (semantic dark tokens), `fam_` storage names, encryption at rest, passkey/session revocation, Cuety assistant separation, kid privacy/role boundaries, and the public marketing landing page (`landing.html` / `landing.css`, which keeps its Horizon palette and typography unchanged).

## Design Tokens

- **Surfaces & palette:** Warm canvas `#FBFAF7`, white paper cards `#FFFFFF`, primary ink `#222237`, muted secondary ink `#66657A`, hairline rule `#E9E7EC`, primary violet `#6943ED`, stronger action ink `#5834CE`, and soft violet wash `#F0EBFF`.
- **Semantic signals:** Mint/pine (`#D9F4DF`–`#C0EDDD` gradient, `#153B34`/`#193F38` text/action, `#DFF7EB`/`#236550` ok badge) marks plans and confirmed pickups. Amber (`#FFF0D7`/`#FFEFE6`, `#864512`/`#A74422`, `#EC9438` accent) marks near deadlines alongside explicit text labels. Configured child colors and avatars identify people, never ranking or metric categories.
- **Dark mode:** Preserve the existing semantic dark appearance in Auto/Light/Dark Settings on both web and iOS.
- **Typography:** Self-hosted Geist variable 100–900 with `tabular-nums` throughout: 30–42 px desktop headings, 26–31 px mobile headings, 21–26 px section heads, 15–16 px chat bubbles, and 13–14 px metadata. iOS uses Geist with the system text scale / Dynamic Type.
- **Spacing, radii & targets:** 8 pt rhythm, 22–27 px surface radii (22 px lists/cards, 26 px docked chat container, 27 px hero card and dialogs), and generous whitespace between tasks. All interactive controls maintain at least a 44 pt × 44 pt hit target (using invisible hit insets where visually smaller).

## Navigation & Layout Rules

Five primary destinations appear in exact order across web, iPhone, and iPad:

**Today · Calendar · Homework · School · Chat** (children see **My school** for School).

- **Wide screens (≥ 901 px, up to 1520 px centered):** Today, Homework, and School pair the planner column with a stable **392–488 px docked Chat** column featuring an in-place expansion control and production resize support. On iPad landscape, Today, Homework, and School retain this dual view.
- **Full-width Calendar:** Calendar claims all available workspace width—omitting the chat dock—across Month, Week, and Day views while keeping chat mounted and drafts intact one tab/click away.
- **Mobile & compact (`< 901 px`):** A **5-tab bottom bar** with safe-area bottom padding frames the planner; Chat opens as a dedicated full-screen page with a safe-area-aware composer and bottom sheets (`dialog`). At large Dynamic Type sizes, multi-column regions stack early, and account controls remain reachable when the software keyboard is open.
- **Secondary features & personal space:** Secondary features (**Trips, Meals, Shopping, Notes, Activities, Goals**) move into **"Family tools"** behind the profile menu (still contextually reachable from plans and messages, with existing routes and data preserved). **Daily 4**, learning tiles, habits, puzzles, rewards, and **My Corner** move into the child's personal space (My Corner and its stickers remain iOS-only and private per account/family/role). Remove aggregate rings, points, streaks, promotional tiles, assistant queues, and empty setup cards from the shared start screen; keep billing, privacy, exports, family membership, sign-out, and account switching accessible even when initial family loading fails.

## Surface & Interaction Rules

- **Today:** Surfaces a parent-only fixable school exception when present, one time-sensitive next decision card (unresolved change, unclaimed or confirmed pickup with atomic claim/release, or next commitment/assignment), up to three pending homework items, and upcoming plans with a Full day shortcut into Calendar Day.
- **Calendar:** Opens in Month (Monday-first; filled dot for today, outline for selection); Week uses a shared hour axis with concurrent lanes and click-to-prefill; Day uses a 7-day strip and keeps deadlines in a separate list without fake start times. Below 761 px, Month switches to seven columns with colored markers plus an agenda below, and Week becomes a vertical dated agenda. School timetables stay in a separate read-only layer.
- **Homework:** Parents see per-child filters, source, instructions, and scheduling helpers; children see their own assignments, steps, and completion control. Parents must never mark homework done for a child (enforced on server and client).
- **School / My school:** Parents manage one connection per child (health, last successful refresh, Sync now, Replace links, confirmed Disconnect) and independent read-only calendar subscriptions. Children see a read-only **My school** view without provider secrets.
- **Chat:** Opens to the family room by default, with a room picker keeping Cuety (`hermes`) and trip threads separate with per-room unread counts, drafts, quoting state, read cursors, and scroll anchors. Submitting immediately inserts a local row and clears only the consumed draft generation while keeping `queued`, `sending`, `acknowledged`, `read`, and `failed` states distinct and reconciling by `clientMessageId`. Supports empty-composer heart, 55 pt horizontal swipe-to-reply (with tap/hover equivalents), emoji and My Corner sticker drawer, media/assignment/plan/voice attachment sheet, up to 3 contextual quick replies, viewport anchoring while reading older history, and hardware keyboard shortcuts (`Enter`, `Shift+Enter`, `/`, `Escape`).

## Motion, Haptics & Accessibility

- **Motion:** A sent bubble settles upward 7 pt from 93% scale over 180–280 ms. A heart or sticker may emit a single short color burst; the hero ball settles once on entry and never repeats on background updates. Reaction updates animate only the reaction cluster; normal messages remain visually quiet.
- **Haptics (iOS):** Selection feedback at reply threshold, light tap on explicit reaction, and a single soft success on confirmed pickup or homework completion. Never vibrate on incoming bubbles, background sync, or retries, and suppress duplicate feedback across transport callbacks.
- **Accessibility:** Every gesture has a labeled control equivalent. Preserve visible `:focus-visible` outlines, dialog focus return, text status labels alongside color, color-independent avatars, and single announcements per new message. Honor Reduce Motion (immediate insertion and static success mark, disabling motion transitions/animations), Reduce Transparency, high contrast, Dynamic Type / larger text, and external keyboard navigation.
