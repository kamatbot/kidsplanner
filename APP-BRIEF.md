# Fam ETC — App Brief
> Decided 2026-07-03 via /new-app-interview. This brief is a CONTRACT: changing
> Identity or Design rows after scaffolding = rebrand/pivot; list affected
> files and get explicit confirmation first.
>
> Fam ETC evolves the existing KidsPlanner web app (vanilla JS at this repo root:
> app.js/index.html/styles.css, feature plan in FEATURE_PLAN.md) into a native-heavy
> family hub. The KidsPlanner planner/calendar/homework/goals feature set and the
> verified St Andrews public Google Calendar feeds (see FEATURE_PLAN.md Phase 2)
> carry forward; the headline new capability is **family group chat** (2 parents + kids).

## Identity (FINAL)
| Decision | Value |
|---|---|
| Name | Fam ETC |
| Pitch / target user | "The etcetera hub for your family — school calendars, homework, activities, goals, and family chat in one place." Target: families (2 parents + kids), starting with St Andrews (standrews.ac.th) parents. The 2026-10-01 second line ("Screen Time for any family, free, in the app.") was dropped on 2026-11-27 when Screen Time moved to Canopy; Fam ETC is invite-code gated. |
| Domain (www canonical) | fametc.com |
| Hostinger status | on Hostinger (purchased + set up) |
| Prefix (JS globals, env) | `FAM` / `fam` (note: existing KidsPlanner uses `kp_` localStorage keys — migrate to `fam_` during scaffold) |
| Bundle ID / Apple team | com.fametc.app / Team B4F73U5RGR (same Apple account as RetireOdds) |

## Architecture
| Decision | Value | → Components |
|---|---|---|
| Shape | **hybrid iOS + web** (RetireOdds model: native shell + native tabs + WKWebView surfaces) | iOS Tiers 1–3 reused; native hero screens + HybridWebView for the rest |
| Native screens at launch | **Today/dashboard, Chat, Calendar, Homework fully native**; Settings, Goals, Activities, billing, marketing stay web via HybridWebView | native where interaction speed matters; web where content churns |
| iPad support | **iPad is a KEY app surface, co-equal with iPhone** (kids may have iPhones and/or iPads — both personal devices). Every native screen designed for both from the start: iPad landscape = nav rail + main content + docked family chat column; iPad portrait = chat collapses to slide-over; iPhone = tab-bar layout. Not a stretched-iPhone afterthought. Auth/usage model unchanged: one passkey login per person per device. | SwiftUI size classes + responsive web |
| Chat backend | lightweight custom (WebSocket/polling on our Node/Hostinger backend, same auth + encryption) | net-new chat.js module; not a copy-ready RetireOdds component |
| Auth | passkey-only + backup codes; family invite code links members into one Fam ETC group. The invite code gates creating a family (at signup or family creation), not account creation, so a co-parent can sign up and join with a parent invite | webauthn.js, backup-codes.js, AuthService.swift |
| Account sync | shared cookie session (AuthService syncs HTTPCookieStorage ↔ WKWebsiteDataStore) — one passkey login covers native tabs AND the embedded web surfaces; web app also serves billing/settings/marketing + desktop access | AuthService.swift as-is |
| Encryption at rest | **yes** — chat messages + kids' schedule/activity data. Key backup location: ⚠ TBD, record before first prod deploy (Hostinger panel DATA_ENCRYPTION_KEY + offline backup) | datacrypto.js, gen-encryption-key.js |
| Worker pool | no | skip simpool.js |
| Uploads | yes — timetable/homework photos (JPG/PNG/PDF), feeds existing Claude parse pipeline | multer; native document scanner on iOS |
| Min iOS | latest major minus 1 | modern SwiftUI @Observable |

## Design (FINAL — School Day web + iOS, owner-confirmed; spec: origin/design/fametc-school-day:docs/design/school-day/README.md)
| Decision | Value |
|---|---|
| Language & navigation | **School Day**: calm paper-and-ink planner answering "Who's picking Leo up?" and "What's due?" on the first screen. Five primary destinations in exact order across web, iPhone, and iPad: **Today · Calendar · Homework · School · Chat** (children see **My school** for School). Wide screens dock a 392–488 px family chat column alongside Today, Homework, and School, and give Calendar the full workspace width (chat stays mounted one tab/click away with drafts intact); below 901 px, a 5-tab bottom bar frames the planner and dedicated Chat view. |
| Surfaces & palette | Warm canvas `#FBFAF7`, white paper cards `#FFFFFF`, ink `#222237`, muted `#66657A`, rule `#E9E7EC`, primary violet `#6943ED`, action ink `#5834CE`, and soft violet wash `#F0EBFF`. Mint/pine tones (`#D9F4DF`/`#C0EDDD` surface, `#153B34`/`#193F38`/`#236550` ink) signal plans and confirmed pickups; amber (`#FFF0D7`/`#FFEFE6`, `#864512`/`#A74422`/`#EC9438`) marks near deadlines with explicit text. Configured child colors/avatars identify people, never ranking. Preserve existing semantic dark mode tokens alongside the light surfaces. |
| Hero & Today | Today surfaces a parent-only fixable school exception when present, one time-sensitive next decision (unclaimed or confirmed pickup, or next unhandled commitment/assignment), up to three pending homework items, and upcoming plans with a Full day shortcut to Calendar. Remove aggregate progress rings, points, streaks, promotional tiles, assistant queues, and empty setup cards from the shared start screen. |
| Secondary & personal space | Secondary features (**Trips, Meals, Shopping, Notes, Activities, Goals**) move into **"Family tools"** behind the profile menu while remaining contextually reachable from plans and messages with existing links and data preserved. **Daily 4**, learning tiles, habits, puzzles, rewards, and **My Corner** live in the child's personal space (My Corner and its 48 stickers remain iOS-only and private per account/family/role; explicit emotion check-in rules and kid privacy/role boundaries remain intact). |
| Dark mode | Auto/Light/Dark in Settings; preserves existing semantic dark mode across web and iOS alongside School Day's light paper surfaces. |
| Typography | Self-hosted Geist variable 100–900 (`tabular-nums` throughout): 30–42 px desktop headings, 26–31 px mobile headings, 21–26 px section heads, 15–16 px chat bubbles, 13–14 px metadata. iOS uses Geist with system text scaling / Dynamic Type. |
| Native, assistant & marketing scope | Five primary tabs (**Today · Calendar · Homework · School · Chat**) stay native on iOS; secondary Family tools and settings remain web via `HybridWebView`. Keep `fam_` storage names, encryption at rest, passkey/session revocation, Cuety assistant (`hermes` room/internal IDs kept separate from Family chat), and kid privacy/role boundaries intact. The public marketing landing page (`landing.html`/`landing.css`) retains its separate Horizon palette and typography unchanged. |
| Superseded | **School Day** (`origin/design/fametc-school-day:docs/design/school-day/README.md`) supersedes **Family Rings** (2026-09-26, `docs/design/family-rings/`) on web and **Soft Rings** (2026-10-17, `docs/design/soft-rings/`) on iOS, as well as the earlier Horizon app design (2026-07-11) and Needs-You Stack (2026-09-24). |

## Screen Time (removed 2026-11-27)
| Decision | Value |
|---|---|
| Removed | Owner decision 2026-11-27: every Screen Time and parental-control feature moved to the separate Canopy product (github.com/kamatbot/canopy-parental-control). Removed from Fam ETC: the iOS FamilyControls enforcer, its three extensions and the Family Controls entitlement; `lib/screen-time.js`, the Canopy Home Wi-Fi link (`lib/home-network.js`), school-day rules; web Screen Time cards and Settings > Home Wi-Fi; and the free `screen_time` plan with its plan gate. Every family is the whole Fam ETC. Stored Screen Time records are left in place, unused. |

## Monetization
| Decision | Value | → Components |
|---|---|---|
| Model | free 30-day no-card trial → paid annual (+ optional lifetime later) for the full hub | billing.js |
| Web payments | Stripe, env-gated, test mode until launch | webhook-before-json-parser pattern |
| iOS payments | ship iOS free at launch → StoreKit 2 IAP later; NEVER Stripe in-app; grandfather existing iOS users when IAP flips on | docs/IAP-PLAN.md + IAP-GUIDE.md playbook |
| Promo codes / grandfathering | both | promo-codes.json, grandfatherExisting() |

## Marketing & growth
| Decision | Value |
|---|---|
| App Store assets | adapt appstore-ss pipeline, re-skinned to Fam ETC palette; iPhone + iPad sizes; light mode |
| Landing page / tour video | landing page at launch; tour video after UI settles |
| SEO | meta + sitemap only (canonical www redirect, per-page meta, sitemap.xml) |
| Referrals | decided: none (add later — index is lazy) |
| Analytics | privacy-first aggregate daily counters, no per-user event log |

## Quality & ops
| Decision | Value |
|---|---|
| Correctness-critical core | none (standard test baseline). Closest concern: calendar-sync dedup (no duplicate/missing events, keyed by iCal UID) and chat message ordering/delivery — cover with good tests, no formal freeze policy. |
| Security gate | decided: baseline only (headers, rate limits, signed sessions, encryption at rest). ⚠ RECOMMENDATION ON RECORD: run /security-review before real families beyond your own use it — it handles kids' data + family chat. |
| Deploy | auto-pipeline, standing authorization granted 2026-07-03: test → commit → deploy (Hostinger MCP) → verify on live fametc.com. iOS builds go via TestFlight, never auto-shipped to App Store. |
| Performance notes | shared-hosting defaults (gzip, edge cache on public pages, ?v=BUILD asset hashing). Calendar sync uses a rolling window (past 2 weeks → next 3 months) + per-feed keyword filters — the school sport feed alone has 3,500+ events. |

## iOS on-device features
| Feature | Decision | → Components |
|---|---|---|
| JSCore engine | no | skip SimEngine |
| Camera/OCR | yes — native document scanner (Vision OCR, on-device) for timetables/homework, feeds existing Claude parse pipeline | ScannerService + DocumentScannerViewController + NSCameraUsageDescription |
| Voice | decided: none (add on-device SFSpeechRecognizer later if younger kids need it) | — |
| Push | **at launch** (⚠ net-new work — no copy-ready code): chat messages + reminders. Needs APNs setup + server-side push sender. **Build as a REUSABLE, app-agnostic module** (decided 2026-07-03): generic sender core (token-based .p8 auth, HTTP/2, retries, bad-token feedback pruning) configured only via env/config (team ID, key ID, bundle ID, key path); no Fam ETC logic inside. Fam ETC's notification triggers are a thin app layer on top. Intended reuse: RetireOdds, mytharva. Device-token registration endpoint + iOS registration client follow the same split. | net-new apns-sender (portable) + fam-notifications (app layer) |

## Kids' privacy & compliance (decided 2026-07-03)
| Decision | Value |
|---|---|
| Who is the customer | **Parents' app.** The parent is the account owner, customer, and billing relationship. The trial/subscription belongs to a parent. All App Store listing, onboarding copy, and marketing address parents. |
| Kid accounts | **No direct kid signup — ever.** Kid profiles/logins are created only by a parent from inside the family and joined via family invite. This doubles as the verifiable-parental-consent mechanism (COPPA / GDPR-K / Thailand PDPA): the parent consents by creating the kid's profile. |
| Kid sign-in (revised 2026-07-04) | **Request → parent approves → device passkey.** A kid has NO email and NO self-signup. On their OWN device the kid picks "I'm a kid" on the login screen, enters the family invite code + a name, and submits a request (no parent session needed on that device). Every family parent gets a push + an in-app approval banner; a parent approving CREATES the kid profile and unlocks passkey registration. The kid then registers a device-bound passkey and is signed straight in with Face ID / Touch ID. Parent consent is still required (the approval), but the parent never has to sign in on the kid's device. Kid sessions stay role-scoped: their own calendar/homework/goals + family chat, but NOT billing, family management, or removing members. Server: lib/kid-access.js + /api/kid/access-request/* (public, pollToken-gated) and /api/family/access-requests/* (parent approve/deny). Supersedes the earlier "parent-provisioned on the kid's device" flow, which was removed. **Added 2026-10-01:** the parent can also show a per-kid 6-character setup code (30 min, single use); the kid types it on their device (no QR/camera), the request targets that parent-created kid profile, and after approval the kid creates a passkey or continues without one (an approved request may sign the kid in once without a passkey; a fresh code signs them in again). |
| App Store category | Standard family/productivity app rated 4+ (parent-facing) — NOT the Kids Category (avoids its ad/analytics/link restrictions, honest because parents are the target customer). Revisit only if marketing ever targets kids directly. |
| UGC compliance (Apple 1.2) | Chat ships with parent-admin controls framed as parental controls: parents can delete any message in the family, a report/flag path exists, and members can be removed from the family (block equivalent). Required for App Review of any chat app. |
| Kid data minimization | Collect the minimum for kid profiles (name, grade, color, optional parent-selected thumbnail); no kid emails required; no per-user analytics (already decided: aggregate counters only); kids' data encrypted at rest (already decided). |

## Rename map (derived — apply mechanically)
| RetireOdds | Fam ETC |
|---|---|
| RetireOdds / retireodds / com.retire.odds | Fam ETC / fametc / com.fametc.app |
| retireodds.com / www.retireodds.com | fametc.com / www.fametc.com |
| RETIREODDS_DATA_DIR / ~/.retireodds-data | FAM_DATA_DIR / ~/.fametc-data |
| np_sess | fam_sess |
| RO_ / ro- / ro_ prefixes | FAM_ / fam- / fam_ |
| X-RetireOdds-Client | X-FamETC-Client |
| dev@retireodds.local | dev@fametc.local |
| Team B4F73U5RGR | Team B4F73U5RGR (unchanged — same Apple account) |
| (existing KidsPlanner) kp_ localStorage keys | fam_ |

## Trips (feature addendum, decided 2026-07-31)
Collaborative vacation planning at fametc.com/trips — a parent invites OTHER
ADULTS (outside the family) to plan together. Additive: no Identity or Design
row changes. Full decisions + contract: [docs/TRIPS-PLAN.md](docs/TRIPS-PLAN.md).
| Decision | Value |
|---|---|
| Scope model | A trip is its own scope object (member list, max 12) — never routed through the family model; `requireTrip` middleware, not `requireFamily`. |
| Guest access | Invite link (24-char revocable code) → free passkey account with no family; guests see only their trips. No email invites (no mail infra). |
| Kids | Read-only view of trips their family is on; no votes/edits/trip chat. |
| Chat | Per-trip room on the existing chat engine (scope key `trip:<tripId>`, encrypted at rest); owner-or-author delete + flag (Apple UGC 1.2). |
| Calendar | Server merges read-only trip events into GET /api/calendar/events — native iOS calendar needs no changes. |
| iOS | Trip chat native (multi-room Chat tab), trip events native; trips UI is the first live HybridWebView surface (/trips). |
| Billing | No paywall on trips in v1. |

## Launch checklist
- [ ] ⚠ Confirm Apple Developer enrollment active on team B4F73U5RGR (blocks build/sign/TestFlight)
- [ ] Server foundation boots, /api/health ok, passkey signup works (dev-login)
- [ ] First Hostinger deploy verified on live fametc.com
- [ ] Env vars set in panel (SESSION_SECRET, DATA_ENCRYPTION_KEY backed up offline, FAM_DATA_DIR outside app dir)
- [ ] Family model: invite code links 2 parents + kids into one group; per-kid data scoping works
- [ ] Chat: real-time message send/receive between two family members; encrypted at rest
- [ ] Calendar sync: St Andrews public feeds import, deduped by UID, windowed
- [ ] iOS native tabs (Today, Chat, Calendar, Homework) render on iPhone AND iPad (adaptive layout); web tabs (Settings/Goals/Activities) load in HybridWebView with shared session; passkey autofill works on device
- [ ] AASA served with com.fametc.app + team B4F73U5RGR
- [ ] Push: APNs delivers a chat message + a reminder to a real device
- [ ] grep for retireodds|RO_|np_sess|kp_ → zero hits
- [ ] Stripe test-mode checkout round-trip
- [ ] Tests green · dark mode pass · (recommend /security-review before public)
- [ ] App Store assets (iPhone + iPad) · TestFlight round

### Daily 4 and crossword practice — 2026-09-26

Daily 4 comprises News, Quote, Word, and one Challenge. A completed brain teaser or puzzle counts as the Challenge; completing both still counts once. Legacy daily5 routes/storage and daily3 component identifiers stay compatible. iOS shows a single Daily 4 heading. Crossword clues offer a first-letter hint and an explicit answer reveal without filling cells or completing the puzzle. Optional weekly recall cards show recorded mistakes and unattempted words, scoped to the signed-in player. Older aggregate mistake counts do not establish a weekly mistake date. On iOS, My Corner offers 48 stickers across Moods, Activities and Little things, with an All filter and the existing 18-placement limit. The web has no My Corner or stickers (owner decision 2026-09-26). Parents and kids each have a private account/family/role-scoped Corner. Emotion check-ins remain unsaved unless explicitly sent to family chat.
