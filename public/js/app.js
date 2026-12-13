/* ============================================================
   DAILY CONTENT DATA
============================================================ */

const SAT_WORDS = [
  { word: "Eloquent",    pos: "adjective", def: "Fluent or persuasive in speaking or writing.",                                    example: "The eloquent speaker captivated the audience with her powerful words." },
  { word: "Persevere",   pos: "verb",      def: "Continue in a course of action despite difficulty or with little indication of success.", example: "She decided to persevere with her studies despite the many challenges." },
  { word: "Diligent",    pos: "adjective", def: "Showing care and conscientiousness in one's work or duties.",                     example: "The diligent student always completed his homework before watching TV." },
  { word: "Benevolent",  pos: "adjective", def: "Well-meaning and kindly; generous or charitable.",                                example: "The benevolent teacher stayed after class to help struggling students." },
  { word: "Tenacious",   pos: "adjective", def: "Tending to keep a firm hold; persistent.",                                        example: "The tenacious athlete practiced every day for three years to reach the Olympics." },
  { word: "Ambiguous",   pos: "adjective", def: "Open to more than one interpretation; unclear.",                                  example: "The teacher's ambiguous instructions confused many students in the class." },
  { word: "Candid",      pos: "adjective", def: "Truthful and straightforward; frank.",                                            example: "She gave a candid answer about why she didn't finish her homework." },
  { word: "Meticulous",  pos: "adjective", def: "Showing great attention to detail; very careful and precise.",                    example: "The meticulous scientist checked each experiment three times before recording results." },
  { word: "Resilient",   pos: "adjective", def: "Able to withstand or recover quickly from difficult conditions.",                 example: "Despite failing twice, the resilient student tried again and passed the exam." },
  { word: "Collaborate", pos: "verb",      def: "Work jointly on an activity, especially to produce or create something.",         example: "The students decided to collaborate on the science project to combine their strengths." },
  { word: "Empathy",     pos: "noun",      def: "The ability to understand and share the feelings of another.",                    example: "She showed great empathy when her friend was upset about not making the team." },
  { word: "Innovative",  pos: "adjective", def: "Featuring new methods; advanced and original.",                                   example: "The innovative inventor created a device that solved a common household problem." },
  { word: "Intrepid",    pos: "adjective", def: "Fearless; adventurous.",                                                          example: "The intrepid explorer ventured deep into the jungle without hesitation." },
  { word: "Verbose",     pos: "adjective", def: "Using more words than are needed.",                                               example: "His verbose essay needed editing because the main point got lost in extra words." },
  { word: "Pragmatic",   pos: "adjective", def: "Dealing with things sensibly and realistically based on practical considerations.", example: "The pragmatic student chose an essay topic she already knew well to save time." },
  { word: "Prolific",    pos: "adjective", def: "Present in large numbers or quantities; highly productive.",                      example: "The prolific author wrote over 50 books during his lifetime." },
  { word: "Resolute",    pos: "adjective", def: "Admirably purposeful, determined, and unwavering.",                               example: "She was resolute in her decision to become a doctor, despite the long years of study." },
  { word: "Skeptical",   pos: "adjective", def: "Not easily convinced; having doubts or reservations.",                            example: "He was skeptical about the magic trick until he saw it performed three times." },
  { word: "Steadfast",   pos: "adjective", def: "Resolutely firm and unwavering.",                                                 example: "She remained steadfast in her belief that hard work would lead to success." },
  { word: "Ubiquitous",  pos: "adjective", def: "Present, appearing, or found everywhere.",                                        example: "Smartphones have become ubiquitous in modern society." },
  { word: "Vivacious",   pos: "adjective", def: "Attractively lively and animated.",                                               example: "The vivacious student lit up every classroom discussion with her enthusiasm." },
  { word: "Zealous",     pos: "adjective", def: "Having or showing great energy or enthusiasm in pursuit of a goal.",              example: "The zealous volunteer spent every weekend helping at the animal shelter." },
  { word: "Adept",       pos: "adjective", def: "Very skilled or proficient at something.",                                        example: "After years of practice, she became adept at playing the violin." },
  { word: "Astute",      pos: "adjective", def: "Having an ability to accurately assess situations and turn this to one's advantage.", example: "The astute student noticed the pattern in the math problem before others did." },
  { word: "Coherent",    pos: "adjective", def: "Logical and consistent; forming a unified whole.",                                example: "A coherent essay has a clear introduction, body, and conclusion." },
  { word: "Enigmatic",   pos: "adjective", def: "Difficult to interpret or understand; mysterious.",                               example: "The Mona Lisa's smile is considered enigmatic — no one can tell exactly what emotion it shows." },
  { word: "Transient",   pos: "adjective", def: "Lasting only for a short time; impermanent.",                                     example: "The snow was transient, melting by noon on the first day of spring." },
  { word: "Placid",      pos: "adjective", def: "Not easily upset or excited; calm and peaceful.",                                 example: "The placid lake reflected the mountains perfectly on the windless morning." },
  { word: "Credible",    pos: "adjective", def: "Able to be believed; convincing.",                                                example: "Use credible sources like encyclopedias and textbooks for your research paper." },
  { word: "Wary",        pos: "adjective", def: "Feeling or showing caution about possible dangers or problems.",                  example: "Be wary of anyone who promises easy success without hard work." },
  {"word": "Analyze", "pos": "verb", "def": "Examine something carefully by studying its parts.", "example": "We analyze the survey results to understand what students need."},
  {"word": "Anticipate", "pos": "verb", "def": "Expect something to happen and prepare for it.", "example": "We anticipate heavy rain and pack our waterproof jackets."},
  {"word": "Integrity", "pos": "noun", "def": "The quality of being honest and following strong moral principles.", "example": "Her integrity kept her from cheating even when nobody was watching."},
  {"word": "Paradox", "pos": "noun", "def": "A statement or situation that seems contradictory but may be true.", "example": "It is a paradox that having more choices can make a decision harder."},
  {"word": "Consensus", "pos": "noun", "def": "A general agreement reached by a group.", "example": "The class reached a consensus that the trip should be on Friday."},
];

const QUIZ = [
  { q: "What is the largest planet in our Solar System?",           opts: ["Saturn","Jupiter","Neptune","Uranus"],          ans: 1, exp: "Jupiter is the largest — all other planets could fit inside it!" },
  { q: "How many continents are there on Earth?",                   opts: ["5","6","7","8"],                                ans: 2, exp: "7 continents: Africa, Antarctica, Asia, Australia, Europe, North America, South America." },
  { q: "What gas do plants use during photosynthesis?",             opts: ["Oxygen","Nitrogen","Carbon Dioxide","Hydrogen"], ans: 2, exp: "Plants absorb CO₂ and release oxygen — the opposite of what animals do!" },
  { q: "Which is the chemical symbol for water?",                   opts: ["WO","H₂O","HO₂","W₂O"],                        ans: 1, exp: "H₂O means two hydrogen atoms bonded to one oxygen atom." },
  { q: "Who invented the telephone?",                               opts: ["Thomas Edison","Nikola Tesla","Alexander Graham Bell","Benjamin Franklin"], ans: 2, exp: "Alexander Graham Bell patented the first practical telephone in 1876." },
  { q: "What is the fastest land animal?",                          opts: ["Lion","Gazelle","Horse","Cheetah"],             ans: 3, exp: "The cheetah can reach speeds up to 70 mph (112 km/h)." },
  { q: "How many bones does an adult human body have?",             opts: ["196","206","216","226"],                        ans: 1, exp: "Adults have 206 bones. Babies are born with ~270, but many fuse as we grow." },
  { q: "What is the capital city of France?",                       opts: ["Lyon","Marseille","Nice","Paris"],              ans: 3, exp: "Paris is the capital and largest city of France." },
  { q: "Which planet is called the Red Planet?",                    opts: ["Venus","Mars","Mercury","Jupiter"],             ans: 1, exp: "Mars gets its red color from iron oxide (rust) on its surface." },
  { q: "What is the hardest natural substance on Earth?",           opts: ["Quartz","Gold","Diamond","Iron"],               ans: 2, exp: "Diamond rates 10 on the Mohs hardness scale — the highest possible." },
  { q: "Who wrote 'Romeo and Juliet'?",                             opts: ["Charles Dickens","William Shakespeare","Jane Austen","Homer"], ans: 1, exp: "Shakespeare wrote Romeo and Juliet around 1594–1596." },
  { q: "What is the largest ocean on Earth?",                       opts: ["Atlantic","Indian","Arctic","Pacific"],         ans: 3, exp: "The Pacific Ocean covers ~30% of Earth's surface — larger than all land combined!" },
  { q: "How many sides does a hexagon have?",                       opts: ["5","6","7","8"],                                ans: 1, exp: "Hex = six. Think of a honeycomb — each cell is a hexagon!" },
  { q: "What organ pumps blood through your body?",                 opts: ["Liver","Lung","Brain","Heart"],                 ans: 3, exp: "Your heart beats about 100,000 times every day!" },
  { q: "What is the longest river in the world?",                   opts: ["Amazon","Mississippi","Nile","Yangtze"],        ans: 2, exp: "The Nile River in Africa stretches about 6,650 km." },
  { q: "In what year did World War II end?",                        opts: ["1943","1944","1945","1946"],                    ans: 2, exp: "WWII ended in 1945: Germany surrendered in May and Japan in September." },
  { q: "What is the smallest planet in our Solar System?",          opts: ["Mercury","Mars","Venus","Pluto"],               ans: 0, exp: "Mercury is smallest (Pluto is a dwarf planet now). Mercury is barely larger than Earth's Moon." },
  { q: "What language is spoken in Brazil?",                        opts: ["Spanish","Portuguese","French","Brazilian"],    ans: 1, exp: "Brazil was colonized by Portugal, so Portuguese is the official language." },
  { q: "How many strings does a standard guitar have?",             opts: ["4","5","6","7"],                                ans: 2, exp: "A standard acoustic or electric guitar has 6 strings." },
  { q: "What is the square root of 144?",                           opts: ["11","12","13","14"],                            ans: 1, exp: "12 × 12 = 144, so √144 = 12." },
  { q: "Which animal is the largest mammal on Earth?",              opts: ["African Elephant","Blue Whale","Giraffe","Hippopotamus"], ans: 1, exp: "The blue whale is the largest animal ever known, reaching up to 30 meters long!" },
  { q: "What does HTML stand for?",                                 opts: ["HyperText Makeup Language","HyperText Markup Language","HighText Markup Language","HyperText Machine Language"], ans: 1, exp: "HTML (HyperText Markup Language) is the standard language for building web pages." },
  { q: "Where were the ancient Olympic Games held?",                opts: ["Athens","Rome","Sparta","Olympia"],             ans: 3, exp: "The ancient Olympics began in Olympia, Greece, in 776 BC." },
  { q: "What is the most widely studied language globally?",        opts: ["English","Spanish","Mandarin Chinese","Hindi"], ans: 0, exp: "English is the most widely learned and used language worldwide, with ~1.5 billion speakers." },
  { q: "What does DNA stand for?",                                  opts: ["Digital Nucleic Acid","Deoxyribonucleic Acid","Double Natural Atoms","Dynamic Nucleic Assembly"], ans: 1, exp: "DNA = Deoxyribonucleic Acid, the molecule that carries genetic information." },
  { q: "How many colors are in a rainbow?",                         opts: ["5","6","7","8"],                                ans: 2, exp: "7 colors: Red, Orange, Yellow, Green, Blue, Indigo, Violet (ROY G BIV)." },
  { q: "Who was the first person to walk on the Moon?",             opts: ["Buzz Aldrin","Neil Armstrong","Yuri Gagarin","John Glenn"], ans: 1, exp: "Neil Armstrong walked on the Moon on July 20, 1969, during Apollo 11." },
  { q: "What is the approximate speed of light?",                   opts: ["150,000 km/s","200,000 km/s","300,000 km/s","400,000 km/s"], ans: 2, exp: "Light travels at ~300,000 km/s (186,000 miles/s) in a vacuum." },
  { q: "Which continent has the most countries?",                   opts: ["Asia","Europe","South America","Africa"],       ans: 3, exp: "Africa has 54 recognized countries — more than any other continent." },
  { q: "How many players are on a basketball team on the court?",   opts: ["4","5","6","7"],                                ans: 1, exp: "Each basketball team has 5 players on the court at a time." },
];

/* ============================================================
   LEGACY STORAGE MIGRATION (kp_ -> fam_) — one-time, idempotent.
   This is the ONLY place kp_ keys are read or written anywhere
   in this file. Every other function below uses fam_ only.
============================================================ */
function migrateLegacyStorage() {
  const KP_KEYS = ['kp_users', 'kp_events', 'kp_schedules', 'kp_session'];
  try {
    KP_KEYS.forEach((kpKey) => {
      const famKey = kpKey.replace(/^kp_/, 'fam_');
      if (localStorage.getItem(famKey) !== null) return; // already migrated
      const legacy = localStorage.getItem(kpKey);
      if (legacy !== null) localStorage.setItem(famKey, legacy);
    });
    // Prefixed per-user keys: kp_qoffset_<id>, kp_streak_<id>
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (/^kp_(qoffset|streak)_/.test(key)) {
        const famKey = key.replace(/^kp_/, 'fam_');
        if (localStorage.getItem(famKey) === null) {
          localStorage.setItem(famKey, localStorage.getItem(key));
        }
      }
    }
  } catch (e) { /* localStorage unavailable — nothing to migrate */ }
}

/* ============================================================
   STATE
============================================================ */
let sessionUser     = null;   // { id, email, name, createdAt } from GET /api/me
let currentFamily    = null;  // { id, name, inviteCode, parentIds, kids, createdAt }
let activeChildViewId = null;
let activeKidId      = null;  // currently selected kid filter ("" = all kids)
let calendarAudience  = 'all'; // parent Calendar audience: all/selected kid/timetable
let currentView     = 'week';
let weekStart       = null;   // Monday of displayed week
let monthDate       = null;   // any date in displayed month
let chatDockWidth   = window.FamChatWidth.DEFAULT_WIDTH;
let chatDockResizeSession = null;
let quizIndex       = 0;
let activeEventId   = null;
let activeEventRecurring = false; // set by showDetail; drives the delete confirm() copy
let activeEventObj  = null;   // the resolved event object from showDetail; source for editCurrentEvent()
let editingEventId  = null;   // set by editCurrentEvent(); when non-null saveEvent() PATCHes instead of POSTs
let pendingDate     = null;   // pre-filled date for add-event modal
let chatEventComposerSource = null; // transient source reference for a chat-created event
let chatShoppingComposerSource = null; // transient source reference for a chat-created shopping item
let uploadedFile    = null;

/* Today action queue (phase 2) — server is the source of truth. The list is
   intentionally independent from schedule/homework/meals so a queue outage
   can show a retry state without taking down the rest of Today. */
let todayActionItems       = [];
let todayActionQueueState  = 'loading'; // loading | ready | error
let todayActionQueueError  = '';
let todayActionLoadToken   = 0;
let todayActionComposerSource = null; // transient source reference for the open composer
let chatAddTodayTipShownForUser = null;

/* Chat */
let chatMessages    = [];     // messages currently rendered, oldest-first
let chatLastAt      = null;   // createdAt cursor (used for the one-shot ?since= fetch)
let chatLastId      = null;   // id cursor for the long-poll ?afterId=
let chatPollTimer   = null;   // AbortController owning exactly one receive loop
let chatSending     = false;
let chatPendingSend = null; // one uncertain send; scoped to account, family and payload
let chatPollAbort   = null;   // AbortController for the in-flight long-poll fetch, if any
let chatReads       = [];     // [{ userId, name, messageId, messageCreatedAt, readAt }] — family members' read marks
let chatReadPosted  = null;   // last message id this session reported as read
const CHAT_LONGPOLL_WAIT_S = 25; // must match LONG_POLL_MS in lib/routes/chat.js
const CHAT_BACKOFF_MS = [2000, 5000, 10000]; // retry backoff on poll errors, capped

/* Cuety private thread — a second room shown in the same dock via the
   Family|Cuety chips (see switchChatRoom). Kept as its own state so the
   family room above stays byte-for-byte unchanged while Cuety is active;
   see docs/HERMES-THREADS-CONTRACT.md. */
let chatActiveRoom  = 'family'; // 'family' | 'hermes' — which room #chat-messages shows
let chatRoomDot     = { family: false, hermes: false }; // unread dot on the inactive chip
let hermesMessages  = [];
let hermesLastId    = null;
let hermesPollTimer = null;
let hermesPollAbort = null;
let hermesSending   = false;
let hermesLoaded    = false;
let hermesAvailable = true; // sticky false once the thread endpoints fail (e.g. 404 pre-launch)
// In-memory only: never carry a child's companion or private thread across accounts.
let companionState = null;

/* Parent-only Cuety meal-plan draft review. The dialog is created lazily so
   the existing shell HTML stays unchanged, then reused for every draft. */
let mealPlanReviewDialog = null;
let mealPlanReviewState = null;
let mealPlanReviewRequestToken = 0;

/* Chat: emoji + GIF pickers (see CHAT PICKERS section near the bottom) */
const CHAT_EMOJI_LIST = [
  '😀','😁','😂','🤣','😊','😍','😘','😜','🤪','😎',
  '🥳','🤩','😇','🙂','😉','😢','😭','😱','😡','🤔',
  '🙄','😴','🤗','🤭','😬','🥺','😅','😆','😋','🤤',
  '👍','👎','👏','🙌','🙏','💪','🤝','👋','✌️','🤞',
  '❤️','🧡','💛','💚','💙','💜','🖤','💕','💯','🔥',
  '⭐','✨','🎉','🎈','🎂','🏆','⚽','🎮','📚','🐶',
  '🐱','🦄','🌈','☀️','🍕','🍔','🍦','🚗','🏠','⏰',
];
let chatGifSearchTimer = null;
let chatGifOpenToken   = 0; // bumped on every open/search so stale async loads no-op

/* School calendar (Phase 2) — server-sourced, read-only events merged
   alongside localStorage manual events for display. Never written to
   localStorage; always re-fetched from /api/calendar/sync. */
let schoolFeedsInfo  = null;  // { builtin, subscriptions, lastSyncAt } from GET /api/calendar/feeds
let schoolEvents     = [];    // windowed, deduped, tagged events from last sync
let schoolSyncErrors = [];    // [{ subscriptionId, label, error }] from the last sync
const SCHOOL_AUTO_SYNC_MIN_MS = 60 * 60 * 1000; // mirrors server-side throttle

/* Kid -> Moodle numeric user id mappings (Settings "School (Moodle) IDs"
   card). Cached from GET /api/school/status (kidMappings) so the Chrome
   extension's background worker can read them via window.famGetSchoolMappings()
   without re-hitting the server on every check. Kept in sync whenever a
   parent saves a mapping — see handleSaveMoodleId(). */
let schoolKidMappings = []; // [{ kidId, moodleUserId }] as returned by the server

/* ============================================================
   THEME (dark mode) — fam_theme in localStorage: 'light' | 'dark' | 'system'.
   Applied before first paint by the inline <head> script in index.html;
   this just keeps it in sync after a user picks a theme in Settings.
============================================================ */
function setTheme(choice) {
  if (choice === 'system') {
    localStorage.removeItem('fam_theme');
  } else {
    save('fam_theme', choice);
  }
  applyThemeChoice();
}

function applyThemeChoice() {
  const choice = load('fam_theme') || 'system';
  const dark = choice === 'dark' || (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelectorAll('#theme-toggle [data-theme-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeChoice === choice);
  });
  window.FamSchoolDayNav?.refreshAppearanceToggle?.();
}

function initTheme() {
  applyThemeChoice();
  // Auto mode should follow a live OS theme change, not just the page load.
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (!load('fam_theme')) applyThemeChoice();
    });
  }
}

/* ============================================================
   SIDEBAR USER MENU (click-toggle dropdown — the old header version was
   hover-only, which doesn't work on touch/iPad)
============================================================ */
function toggleUserMenu() {
  const menu = document.getElementById('sidebar-user-menu');
  if (menu) menu.classList.toggle('open');
}
document.addEventListener('click', (e) => {
  const menu = document.getElementById('sidebar-user-menu');
  if (menu && menu.classList.contains('open') && !menu.contains(e.target)) menu.classList.remove('open');
});

/* ============================================================
   ENRICHMENT + NOTES (Notes tab, quote/mood/news reflections,
   SAT word activity + word bank + pop quiz, brain teaser, gating).
   See /private/tmp .../enrichment-spec.md section 4 for the contract.
============================================================ */
let notesItems      = [];    // last-loaded list from GET /api/notes
let currentQuote    = null;  // today's { text, author }
let currentNews     = null;  // today's accepted recent news item
let currentSatWord  = null;  // today's { word, pos, def, example }
let wordBankState   = { words: [], stats: { learning: 0, mastered: 0, known: 0 } };
let wordQuizState   = { questions: [], index: 0 };
let satPlacementDone = false; // tracked via localStorage per-user, see satPlacementKey()

const NEWS_MAX_AGE_DAYS = 14;
const NEWS_MAX_AGE_MS = NEWS_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
const NEWS_FUTURE_SKEW_MS = 60 * 60 * 1000;
const NEWS_EMPTY_STATE = 'No recent stories right now.';
let newsRequestToken = 0;
let newsChoices = [];
let newsDrafts = new Map();
let newsScope = '';
let currentDailyPuzzle = null;
let puzzleRequestToken = 0;
let currentPuzzleProgressKey = null;
let currentPuzzleCompletionKey = null;

/* ---------- Quote widget: flip + reflection ---------- */
function flipQuoteCard(showBack) {
  const inner = document.getElementById('quote-flip-inner');
  if (!inner) return;
  inner.classList.toggle('flipped', !!showBack);
}

async function saveQuoteReflection() {
  const textEl = document.getElementById('quote-reflect-text');
  const body = textEl ? textEl.value.trim() : '';
  if (!body) { toast('Write a few words first 🙂'); return; }
  const scope = daily5DoneKey();
  window.famChildProgress?.report('quote', 'started');
  const note = await saveNoteFromWidget(body, 'quote', { kind: 'quote', id: '', context: currentQuote ? currentQuote.text : '' });
  if (note && scope === daily5DoneKey()) {
    window.famChildProgress?.report('quote', 'completed');
    markDaily5Done('quote');
    textEl.value = '';
    flipQuoteCard(false);
  }
}

async function handlePinQuote() {
  if (!currentQuote) return;
  const full = `"${currentQuote.text}" — ${currentQuote.author}`;
  await saveNoteFromWidget(full, 'quote', { kind: 'quote', id: '', context: full });
}

/* ---------- News widget: recent stories + reflection ---------- */
function newsUrlIsHttps(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch (e) {
    return false;
  }
}

function newsPublishedAtIsFresh(publishedAt, now) {
  if (typeof publishedAt !== 'string' || !publishedAt.trim()) return false;
  const publishedMs = Date.parse(publishedAt);
  const nowMs = new Date(now || Date.now()).getTime();
  if (!Number.isFinite(publishedMs) || !Number.isFinite(nowMs)) return false;
  const ageMs = nowMs - publishedMs;
  return ageMs >= -NEWS_FUTURE_SKEW_MS && ageMs <= NEWS_MAX_AGE_MS;
}

function isRecentNewsItem(item, now) {
  return !!item && typeof item === 'object' &&
    (!item.scheduledFor || item.scheduledFor === new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now || Date.now()))) &&
    newsPublishedAtIsFresh(item.publishedAt, now) && newsUrlIsHttps(item.url);
}

function newsFreshnessLabel(publishedAt, now) {
  const publishedMs = Date.parse(publishedAt);
  const nowMs = new Date(now || Date.now()).getTime();
  const ageMs = Math.max(0, nowMs - publishedMs);
  if (ageMs < 24 * 60 * 60 * 1000) return 'Today';
  const days = Math.floor(ageMs / (24 * 60 * 60 * 1000));
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function newsArticleLink(n) {
  return n && newsUrlIsHttps(n.url) ? n.url.trim() : '';
}

function setNewsLinkState(link, url) {
  if (!link) return;
  if (url) {
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.removeAttribute('aria-disabled');
    link.removeAttribute('tabindex');
  } else {
    link.removeAttribute('href');
    link.removeAttribute('target');
    link.removeAttribute('rel');
    link.setAttribute('aria-disabled', 'true');
    link.setAttribute('tabindex', '-1');
  }
  if (link.classList && link.classList.toggle) {
    link.classList.toggle('news-link-disabled', !url);
  }
}

function setNewsReflectionAvailability(enabled) {
  const details = document.getElementById('news-details');
  if (details) {
    details.hidden = !enabled;
    if (!enabled && details.classList) details.classList.remove('news-open');
  }
  const moreButton = document.getElementById('news-more-btn');
  if (moreButton) {
    moreButton.hidden = !enabled;
    moreButton.disabled = !enabled;
    if (enabled) moreButton.removeAttribute('aria-disabled');
    else moreButton.setAttribute('aria-disabled', 'true');
  }
  const prompt = document.getElementById('news-reflect-prompt');
  if (prompt) prompt.hidden = !enabled;
  const text = document.getElementById('news-reflect-text');
  if (text) {
    text.hidden = !enabled;
    text.disabled = !enabled;
    if (!enabled) text.value = '';
  }
  const saveButton = details && details.querySelector ? details.querySelector('.fam-save-btn') : null;
  if (saveButton) {
    saveButton.hidden = !enabled;
    saveButton.disabled = !enabled;
  }
}

function clearNewsState(message) {
  currentNews = null;
  const badge = document.getElementById('news-badge');
  if (badge) badge.textContent = '';
  const headline = document.getElementById('news-headline');
  if (headline) {
    headline.textContent = message;
    setNewsLinkState(headline, '');
  }
  const summary = document.getElementById('news-summary');
  if (summary) summary.textContent = '';
  const link = document.getElementById('news-link');
  if (link) {
    link.textContent = '';
    setNewsLinkState(link, '');
  }
  const prompt = document.getElementById('news-reflect-prompt');
  if (prompt) prompt.textContent = '';
  const text = document.getElementById('news-reflect-text');
  if (text) text.value = '';
  setNewsReflectionAvailability(false);
}

function renderNewsLoading() {
  rememberNewsDraft();
  const scope = daily5DoneKey();
  if (scope !== newsScope) { newsDrafts.clear(); newsScope = scope; }
  newsChoices = [];
  renderNewsChoices();
  clearNewsState('Loading recent stories…');
  const badge = document.getElementById('news-badge');
  if (badge) badge.textContent = 'Loading…';
}

function renderNewsUnavailable() {
  clearNewsState(NEWS_EMPTY_STATE);
  renderNewsChoices();
}

function renderNewsItem(n, now) {
  if (!isRecentNewsItem(n, now)) {
    renderNewsUnavailable();
    return;
  }
  currentNews = n;
  const category = typeof n.cat === 'string' ? n.cat.trim() : '';
  const source = typeof n.source === 'string' ? n.source.trim() : '';
  const freshness = n.scheduledFor ? 'Selected for today' : newsFreshnessLabel(n.publishedAt, now);
  const cue = [source, freshness].filter(Boolean).join(' · ');
  const badge = document.getElementById('news-badge');
  if (badge) badge.textContent = [category, cue].filter(Boolean).join(' · ');
  const headline = document.getElementById('news-headline');
  if (headline) {
    headline.textContent = typeof n.headline === 'string' ? n.headline : '';
    setNewsLinkState(headline, newsArticleLink(n));
  }
  const summary = document.getElementById('news-summary');
  if (summary) summary.textContent = typeof n.summary === 'string' ? n.summary : '';
  const link = document.getElementById('news-link');
  if (link) {
    link.textContent = 'Read the full story';
    setNewsLinkState(link, newsArticleLink(n));
  }
  const prompt = document.getElementById('news-reflect-prompt');
  if (prompt) {
    prompt.textContent = (typeof n.question === 'string' && n.question.trim())
      ? n.question.trim()
      : 'Why do you think this matters, and what question would you ask next?';
  }
  const text = document.getElementById('news-reflect-text');
  if (text) text.value = newsDrafts.get(newsArticleLink(n)) || '';
  setNewsReflectionAvailability(true);
}

function rememberNewsDraft() {
  const text = document.getElementById('news-reflect-text');
  if (currentNews && text && newsScope === daily5DoneKey()) newsDrafts.set(newsArticleLink(currentNews), text.value);
}

function renderNewsChoices() {
  const container = document.getElementById('news-choices');
  if (!container) return;
  const helper = document.getElementById('news-helper-line');
  const stories = newsChoices.filter((choice) => choice.article).length;
  if (helper) {
    helper.textContent = stories >= 3 ? 'Pick any of today’s stories — read one or all three.'
      : stories === 2 ? 'Pick either of today’s stories — read one or both.'
      : stories === 1 ? 'Today’s story is ready to read.' : '';
  }
  container.innerHTML = newsChoices.map((choice, index) => `<button type="button" class="news-choice" onclick="selectNewsStory(${index})" aria-pressed="${!!choice.article && choice.article === currentNews}" ${choice.article ? '' : 'disabled'}>${choice.article ? `<span class="news-choice-headline">${esc(choice.article.headline)}</span><span class="news-choice-meta">${esc(choice.label)} · ${esc(choice.article.source || '')} · ${esc(choice.article.scheduledFor ? 'Selected for today' : newsFreshnessLabel(choice.article.publishedAt))}</span>` : `<span class="news-choice-empty">No recent ${esc(choice.label)} story today.</span>`}</button>`).join('');
}

function selectNewsStory(index) {
  if (newsScope !== daily5DoneKey()) { renderNewsLoading(); return; }
  const article = newsChoices[index] && newsChoices[index].article;
  if (!article || !isRecentNewsItem(article, new Date())) return;
  rememberNewsDraft();
  renderNewsItem(article, new Date());
  renderNewsChoices();
  const details = document.getElementById('news-details');
  if (details) details.classList.add('news-open');
}

async function loadRecentNews(requestToken, now) {
  const scope = daily5DoneKey();
  const requestedDate = isoDate(now || new Date());
  const categories = [['regional', 'Local Innovation'], ['science', 'Global Science & Discovery'], ['culture', 'Culture, Sports & Human Interest']];
  try {
    const data = await window.auth.getRecentNews(requestedDate);
    if (requestToken !== newsRequestToken || scope !== daily5DoneKey()) return;
    if (!data || data.editionDate !== requestedDate) throw new Error('News edition unavailable');
    if (newsScope !== scope) { newsDrafts.clear(); newsScope = scope; }
    const currentTime = now || new Date();
    newsChoices = categories.map(([category, label]) => {
      const choice = data && Array.isArray(data.choices) && data.choices.find((item) => item.category === category);
      return { category, label, article: choice && isRecentNewsItem(choice.article, currentTime) ? choice.article : null };
    });
    const featured = data.choices?.find((choice) => choice.category === 'featured');
    if (featured?.article?.scheduledFor && isRecentNewsItem(featured.article, currentTime)) {
      newsChoices.unshift({ category: 'featured', label: "Editor's pick", article: featured.article });
    }
    // A fake headline while nothing is picked is exactly what the redesign
    // removed (#news-headline:empty collapses to nothing in CSS) — only the
    // true empty-state gets a visible message here.
    clearNewsState(newsChoices.some((choice) => choice.article) ? '' : NEWS_EMPTY_STATE);
    renderNewsChoices();
  } catch (e) {
    if (requestToken === newsRequestToken && scope === daily5DoneKey()) {
      rememberNewsDraft();
      newsChoices = categories.map(([category, label]) => ({ category, label, article: null }));
      renderNewsUnavailable();
    }
  }
}

async function saveNewsReflection() {
  if (newsScope && newsScope !== daily5DoneKey()) return;
  if (!currentNews || !isRecentNewsItem(currentNews, new Date())) return;
  const textEl = document.getElementById('news-reflect-text');
  const body = textEl ? textEl.value.trim() : '';
  if (!body) { toast('Write a few words first 🙂'); return; }
  const link = newsArticleLink(currentNews);
  const newsFull = currentNews ? `${currentNews.headline}\n\n${currentNews.summary}\n\n${link}` : '';
  const completionKey = daily5DoneKey();
  window.famChildProgress?.report('news', 'started');
  const savedArticle = currentNews;
  const note = await saveNoteFromWidget(body, 'news', { kind: 'news', id: '', context: newsFull });
  if (note && completionKey === daily5DoneKey()) {
    if (currentNews === savedArticle && textEl.value.trim() === body) textEl.value = '';
    if (newsDrafts.get(link)?.trim() === body) newsDrafts.delete(link);
    markDaily5Done('news');
  }
}

/* ---------- chat: pin a message to notes ---------- */
async function handlePinChatMessage(id) {
  const msg = chatMessages.find((m) => m.id === id);
  if (!msg || !msg.text) return;
  await saveNoteFromWidget(msg.text, 'chat', { kind: 'chat', id: msg.id, context: msg.text });
}

/* ============================================================
   SESSION / FAMILY BOOTSTRAP (backend-sourced)
============================================================ */
async function bootstrapSession() {
  sessionUser = null;
  currentFamily = null;
  resetFamilyEventCache();
  famEventsSync = null;
  clearReminderTimers();
  window.famPuzzleStudio?.setScope('');
  resetCompanionSession();
  const sessionState = companionState;
  window.famMoodCheckIn?.clear();
  activeChildViewId = null;
  window.famChildView?.clear();
  window.famChildProgress?.clear();
  const me = await window.auth.getMe();
  if (companionState !== sessionState) return false;
  if (!me || !me.user) {
    window.location.href = '/login';
    return false;
  }
  sessionUser = me.user;
  save('fam_user', sessionUser);
  applyRoleScopingToUI();

  let familyLoadFailed = false;
  try {
    const families = await window.auth.getFamilies();
    if (companionState !== sessionState) return false;
    currentFamily = families[0] || null;
  } catch (e) {
    if (companionState !== sessionState) return false;
    currentFamily = null;
    familyLoadFailed = true;
  }
  save('fam_family', currentFamily);

  if (familyLoadFailed) {
    hideFirstRunPanel();
    const panel = document.getElementById('family-load-error-panel');
    panel?.classList.add('open');
    panel?.querySelector('button')?.focus();
    return false;
  }
  document.getElementById('family-load-error-panel')?.classList.remove('open');

  if (!currentFamily) {
    // A kid session should never reach first-run (their family already
    // exists — a parent created it) — but guard anyway rather than show a
    // parent-only create/join panel to a kid.
    if (isKidSession()) {
      toast('❌ No family found for this account. Ask a parent to check your device setup.');
    } else {
      // Guests with zero families but at least one trip live in /trips, not
      // the create-family first-run panel (Phase C — docs/TRIPS-PLAN.md "Web
      // UI"). A trips API failure here must never break bootstrap, hence the
      // try/catch swallowing everything but a successful, non-empty result.
      let redirectedToTrips = false;
      try {
        const trips = await window.auth.getTrips();
        if (trips && trips.length > 0) {
          redirectedToTrips = true;
          location.href = '/trips';
        }
      } catch (e) { /* ignore — fall through to the first-run panel */ }
      if (!redirectedToTrips) showFirstRunPanel();
    }
  } else {
    hideFirstRunPanel();
    renderKidSwitcher();
  }
  return true;
}

/* ============================================================
   ROLE SCOPING (kid sessions vs parent sessions)
   Kids are role-scoped to their own calendar/homework/goals + family chat —
   NOT billing, family management, or removing members. See APP-BRIEF.md
   "Kid sign-in". The backend enforces this independently (requireParent on
   every parent-only route) — this is UI-layer only, so a kid never even
   sees a control they can't use.
============================================================ */
function isKidSession() {
  return !!(sessionUser && sessionUser.role === 'kid');
}

function applyRoleScopingToUI() {
  const kid = isKidSession();
  if (kid) {
    activeChildViewId = null;
    window.famChildView?.clear();
    if (document.getElementById('tab-child')?.classList.contains('active')) switchNavTab('today');
  }

  const billingLink = document.getElementById('nav-billing-link');
  if (billingLink) billingLink.style.display = kid ? 'none' : '';

  // Meals is a parent tool (owner decision 2026-08-03): the server already
  // 403s/redirects a kid on /meals and every /api/meals route, so this is
  // UI-layer tidiness — a kid is never shown a door they can't open.
  document.querySelectorAll('.parent-only').forEach((el) => { el.style.display = kid ? 'none' : ''; });
  const tonightCard = document.getElementById('today-meals-card');
  if (tonightCard && kid) tonightCard.hidden = true;

  const connectionsParentOnly = document.getElementById('connections-parent-only');
  if (connectionsParentOnly) connectionsParentOnly.hidden = kid;
  const settingsParentOnly = document.getElementById('settings-parent-only');
  const settingsNotice = document.getElementById('kid-settings-notice');
  if (settingsParentOnly) settingsParentOnly.style.display = kid ? 'none' : '';
  if (settingsNotice) settingsNotice.style.display = kid ? '' : 'none';

  const schoolParentOnly = document.getElementById('settings-parent-only-school');
  const schoolNotice = document.getElementById('kid-school-notice');
  if (schoolParentOnly) schoolParentOnly.style.display = kid ? 'none' : '';
  if (schoolNotice) schoolNotice.style.display = kid ? '' : 'none';

  const schoolApiParentOnly = document.getElementById('settings-parent-only-school-api');
  const schoolApiNotice = document.getElementById('kid-school-api-notice');
  if (schoolApiParentOnly) schoolApiParentOnly.style.display = kid ? 'none' : '';
  if (schoolApiNotice) schoolApiNotice.style.display = kid ? '' : 'none';

  const securityParentOnly = document.getElementById('settings-parent-only-security');
  const securityNotice = document.getElementById('kid-security-notice');
  if (securityParentOnly) securityParentOnly.style.display = kid ? 'none' : '';
  if (securityNotice) securityNotice.style.display = kid ? '' : 'none';

  // Adding school calendars is a parent action — hide the sidebar shortcut for kids.
  const addSchoolCal = document.getElementById('sidebar-add-school-cal');
  if (addSchoolCal) addSchoolCal.style.display = kid ? 'none' : '';

  // Legacy account import stays hidden; private feeds are now configured in
  // Settings and synchronized server-side.
  const schoolImportBtn = document.getElementById('school-import-btn');
  if (schoolImportBtn) schoolImportBtn.style.display = 'none';
}

function showFirstRunPanel() {
  // .modal-overlay is display:none by default and shown via the .open class
  // (see openModal/closeModal) — toggling style.display alone never shows it.
  const panel = document.getElementById('first-run-panel');
  if (panel) panel.classList.add('open');
}
function hideFirstRunPanel() {
  const panel = document.getElementById('first-run-panel');
  if (panel) panel.classList.remove('open');
}

async function handleCreateFamily(e) {
  e.preventDefault();
  const nameInput = document.getElementById('first-run-family-name');
  const name = nameInput ? nameInput.value.trim() : '';
  const modeInput = document.querySelector('input[name="first-run-mode"]:checked');
  const schoolSync = !modeInput || modeInput.value !== 'organizer';
  const errEl = document.getElementById('first-run-error');
  try {
    const res = await window.auth.createFamily(name, { schoolSync });
    currentFamily = res.family;
    save('fam_family', currentFamily);
    hideFirstRunPanel();
    renderKidSwitcher();
    renderManageFamily();
    renderTodayScreen();
    toast('Family created! 🎉');
    loadFamilyActions();
    loadSchoolFeedsInfo().then(() => { renderSchoolSettings(); renderTodayScreen(); });
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
  }
}

async function handleJoinFamily(e) {
  e.preventDefault();
  const codeInput = document.getElementById('first-run-join-code');
  const code = codeInput ? codeInput.value.trim() : '';
  const errEl = document.getElementById('first-run-error');
  try {
    const res = await window.auth.joinFamily(code);
    currentFamily = res.family;
    save('fam_family', currentFamily);
    hideFirstRunPanel();
    renderKidSwitcher();
    renderManageFamily();
    renderTodayScreen();
    toast('Joined family! 🎉');
    loadFamilyActions();
    loadSchoolFeedsInfo().then(() => { renderSchoolSettings(); renderTodayScreen(); });
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
  }
}

/* Kid profile form (Settings/Manage Family panel) — name + grade + color only */
async function handleAddKid(e) {
  e.preventDefault();
  if (!currentFamily) return;
  const name  = document.getElementById('kid-name').value.trim();
  const grade = document.getElementById('kid-grade').value;
  const colorInput = document.querySelector('input[name="kid-color"]:checked');
  const color = colorInput ? colorInput.value : undefined;
  const errEl = document.getElementById('kid-form-error');
  try {
    const res = await window.auth.addKid(name, grade, color);
    currentFamily = res.family;
    save('fam_family', currentFamily);
    document.getElementById('kid-name').value = '';
    document.getElementById('kid-grade').value = '';
    renderKidSwitcher();
    renderManageFamily();
    renderTodayActionAssigneeOptions();
    renderTodaySetupCard();
    toast(`${name || 'Kid'} added to the family! 👋`);
    if (errEl) errEl.textContent = '';
  } catch (err) {
    if (errEl) errEl.textContent = err.message;
  }
}

async function handleRemoveKid(kidId) {
  if (!currentFamily) return;
  try {
    const res = await window.auth.removeKid(kidId);
    currentFamily = res.family;
    save('fam_family', currentFamily);
    renderKidSwitcher();
    renderManageFamily();
    renderTodayActionAssigneeOptions();
    renderTodaySetupCard();
    toast('Kid profile removed.');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

// Renders into every .kid-switcher on the page — Calendar and Homework each
// have their own header instance (canvas 1b/1c), sharing the one activeKidId
// state, so both stay in sync no matter which one triggered the change.
function renderKidSwitcher() {
  if (typeof window !== 'undefined') window.famChildView?.renderNavigation();
  const els = document.querySelectorAll('.kid-switcher');
  if (!els.length || !currentFamily) return;
  const kids = currentFamily.kids || [];

  // A kid session is locked to its own profile — no "All kids" view and no
  // switching to a sibling. Render a single, non-interactive chip instead.
  if (isKidSession()) {
    const mine = kids.find((k) => k.id === sessionUser.kidId);
    activeKidId = sessionUser.kidId || null;
    const html = mine
      ? `<span class="kid-chip active" style="--kid-color:${kidColorFor(mine.id) || mine.color}">${kidAvatarMarkup(mine.id)}${esc(mine.name)}</span>`
      : '';
    els.forEach((el) => { el.innerHTML = html; });
    return;
  }

  const chipsFor = (el) => {
    const isCalendar = el.id === 'kid-switcher-calendar';
    const source = isCalendar ? 'calendar' : 'homework';
    const allActive = activeKidId === null && (!isCalendar || calendarAudience !== 'timetable');
    const allLabel = isCalendar ? 'Parents' : 'All kids';
    const allAriaLabel = isCalendar ? 'Show parent calendar' : "Show all kids' homework";
    const chips = [`<button type="button" class="kid-chip${allActive ? ' active' : ''}" aria-pressed="${allActive}" aria-label="${allAriaLabel}" onclick="setActiveKid(null,'${source}')">${allLabel}</button>`]
    .concat(kids.map((k) =>
      `<button type="button" class="kid-chip${activeKidId === k.id && (!isCalendar || calendarAudience !== 'timetable') ? ' active' : ''}" style="--kid-color:${kidColorFor(k.id) || k.color}" aria-pressed="${activeKidId === k.id && (!isCalendar || calendarAudience !== 'timetable')}" aria-label="Show ${esc(k.name)}'s events" onclick="setActiveKid('${k.id}','${source}')">${kidAvatarMarkup(k.id)}${esc(k.name)}</button>`
    ));
    if (isCalendar) {
      const timetableActive = calendarAudience === 'timetable';
      chips.push(`<button type="button" class="kid-chip timetable-chip${timetableActive ? ' active' : ''}" aria-pressed="${timetableActive}" aria-label="Show all kids' timetable" title="Show all kids' timetable" onclick="setCalendarAudience('timetable')"><span class="kid-chip-dot" aria-hidden="true"></span>Timetable</button>`);
    }
    return chips.join('');
  };
  els.forEach((el) => { el.innerHTML = chipsFor(el); });
}

function setCalendarAudience(audience) {
  if (isKidSession()) return;
  calendarAudience = audience === 'timetable' ? 'timetable' : 'all';
  if (calendarAudience === 'timetable') activeKidId = null;
  renderKidSwitcher();
  renderCalendar();
}

function setActiveKid(kidId, source = 'calendar') {
  activeKidId = kidId;
  if (source === 'calendar') calendarAudience = 'all';
  renderKidSwitcher();
  renderCalendar();
  renderSchoolStatsWidget();
  // Homework has its own kid-switcher instance now (canvas 1c) sharing this
  // same state — re-render it too so switching kid from either screen stays
  // in sync without needing a tab switch.
  if (document.getElementById('homework-list')) renderHomeworkHub();
}

function removeHermesConnectionCard() {
  const card = document.getElementById('hermes-connection-card');
  if (card) card.remove();
}

function ensureHermesConnectionCard() {
  const parentOnly = document.getElementById('connections-parent-only');
  if (!parentOnly) return null;

  let card = document.getElementById('hermes-connection-card');
  if (card && card.parentElement !== parentOnly) {
    card.remove();
    card = null;
  }
  if (!card) {
    card = document.createElement('section');
    card.id = 'hermes-connection-card';
    card.className = 'settings-subcard';
    parentOnly.insertBefore(card, parentOnly.firstElementChild);
  }
  return card;
}

function hermesConnectedAtLabel(value) {
  const date = new Date(value || '');
  return Number.isNaN(date.getTime()) ? String(value || 'unknown time') : date.toLocaleString();
}

function hermesCardRequest(card) {
  card._hermesRequestId = (card._hermesRequestId || 0) + 1;
  return card._hermesRequestId;
}

function hermesCardIsCurrent(card, requestId) {
  return document.getElementById('hermes-connection-card') === card
    && card._hermesRequestId === requestId;
}

function bindHermesCardActions(card) {
  const connect = card.querySelector('[data-hermes-action="connect"]');
  if (connect) connect.addEventListener('click', () => handleHermesConnect(false));

  const rotate = card.querySelector('[data-hermes-action="rotate"]');
  if (rotate) rotate.addEventListener('click', () => handleHermesConnect(true));

  const disconnect = card.querySelector('[data-hermes-action="disconnect"]');
  if (disconnect) disconnect.addEventListener('click', handleHermesDisconnect);

  const retry = card.querySelector('[data-hermes-action="retry"]');
  if (retry) retry.addEventListener('click', renderHermesConnectionCard);

  card.querySelectorAll('[data-hermes-copy]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = card.querySelector(`[data-hermes-value="${button.dataset.hermesCopy}"]`);
      if (input) copyTextToClipboard(input.value, `${button.dataset.hermesCopy === 'token' ? 'Token' : 'API URL'} copied! 📋`);
    });
  });
}

function renderHermesLoading(card, message) {
  const requestId = hermesCardRequest(card);
  card._hermesActionPending = true;
  delete card.dataset.hermesOneTime;
  card.innerHTML = `<h4 style="margin-bottom:6px">🤖 Cuety assistant</h4>
    <p class="text-muted" style="margin:0">${message || 'Loading connection status…'}</p>`;
  return requestId;
}

function renderHermesConnectionState(card, connection, oneTime) {
  card._hermesActionPending = false;
  const connected = !!connection;
  const connectedAt = connected ? esc(hermesConnectedAtLabel(connection.connectedAt)) : '';
  const oneTimeHtml = oneTime ? `
    <div class="invite-box" style="margin-top:14px">
      <p style="margin:0 0 6px;font-weight:700">Save this token now — it won’t be shown again.</p>
      <p class="text-muted" style="margin:0 0 12px">Install and configure the existing <code>integrations/hermes/fametc/README.md</code> adapter, then restart Cuety.</p>
      <div class="form-group" style="margin-bottom:10px">
        <label for="hermes-api-url">API URL</label>
        <div class="invite-code-row">
          <input type="text" readonly autocomplete="off" data-hermes-value="api-url" id="hermes-api-url" value="${esc(oneTime.apiBaseUrl)}" aria-label="Cuety API URL" style="flex:1;min-width:240px">
          <button type="button" class="btn-secondary" data-hermes-copy="api-url">Copy URL</button>
        </div>
      </div>
      <div class="form-group" style="margin-bottom:0">
        <label for="hermes-token">Bearer token</label>
        <div class="invite-code-row">
          <input type="text" readonly autocomplete="off" data-hermes-value="token" id="hermes-token" value="${esc(oneTime.token)}" aria-label="Cuety bearer token">
          <button type="button" class="btn-secondary" data-hermes-copy="token">Copy token</button>
        </div>
      </div>
    </div>` : '';

  card.dataset.hermesOneTime = oneTime ? 'true' : 'false';
  card.innerHTML = connected ? `
    <h4 style="margin-bottom:6px">🤖 Cuety assistant</h4>
    <p class="text-muted" style="margin:0 0 10px">One family connection covers Family chat and every authorized Trip room. Cuety replies when a human mentions <strong>@Cuety</strong>.</p>
    <p class="text-muted" style="margin:0 0 12px">Connected ${connectedAt}</p>
    <div class="invite-code-row">
      <button type="button" class="btn-secondary" data-hermes-action="rotate">Rotate token</button>
      <button type="button" class="btn-link-danger" data-hermes-action="disconnect">Disconnect</button>
    </div>
    ${oneTimeHtml}` : `
    <h4 style="margin-bottom:6px">🤖 Cuety assistant</h4>
    <p class="text-muted" style="margin:0 0 12px">Connect one user-owned Cuety gateway for Family chat and authorized Trip rooms. It only receives messages that mention <strong>@Cuety</strong>.</p>
    <button type="button" class="btn-primary" data-hermes-action="connect">Connect Cuety</button>`;
  bindHermesCardActions(card);
}

function renderHermesStatusError(card) {
  card._hermesActionPending = false;
  card.dataset.hermesOneTime = 'false';
  card.innerHTML = `<h4 style="margin-bottom:6px">🤖 Cuety assistant</h4>
    <p class="text-muted" style="margin:0 0 12px">Could not load the Cuety connection status.</p>
    <button type="button" class="btn-secondary" data-hermes-action="retry">Try again</button>`;
  bindHermesCardActions(card);
}

async function renderHermesConnectionCard() {
  if (isKidSession() || !currentFamily || !window.auth || !window.auth.getHermesConnection) return;
  const card = ensureHermesConnectionCard();
  if (!card || card._hermesActionPending || card.dataset.hermesOneTime === 'true') return;

  const requestId = hermesCardRequest(card);
  card.innerHTML = `<h4 style="margin-bottom:6px">🤖 Cuety assistant</h4>
    <p class="text-muted" style="margin:0">Loading connection status…</p>`;
  try {
    const result = await window.auth.getHermesConnection();
    if (!hermesCardIsCurrent(card, requestId)) return;
    renderHermesConnectionState(card, result && result.connection, null);
  } catch (err) {
    if (!hermesCardIsCurrent(card, requestId)) return;
    renderHermesStatusError(card);
    toast('❌ ' + ((err && err.message) || 'Could not load Cuety connection status.'));
  }
}

async function handleHermesConnect(rotate) {
  if (isKidSession() || !currentFamily || !window.auth || !window.auth.connectHermes) return;
  if (rotate && !confirm('Rotate the Cuety token? The current token will stop working immediately.')) return;

  const card = ensureHermesConnectionCard();
  if (!card) return;
  const requestId = renderHermesLoading(card, rotate ? 'Rotating the Cuety token…' : 'Creating the Cuety connection…');
  try {
    const result = await window.auth.connectHermes();
    if (!result || !result.token || !result.apiBaseUrl || !result.connection) {
      throw new Error('The server did not return complete Cuety connection details.');
    }
    if (!hermesCardIsCurrent(card, requestId)) return;
    renderHermesConnectionState(card, result.connection, {
      apiBaseUrl: result.apiBaseUrl,
      token: result.token,
    });
    toast(rotate ? 'Cuety token rotated.' : 'Cuety connected.');
  } catch (err) {
    if (hermesCardIsCurrent(card, requestId)) {
      card._hermesActionPending = false;
      renderHermesConnectionCard();
    }
    toast('❌ ' + ((err && err.message) || 'Could not connect Cuety.'));
  }
}

async function handleHermesDisconnect() {
  if (isKidSession() || !currentFamily || !window.auth || !window.auth.disconnectHermes) return;
  if (!confirm('Disconnect Cuety? The current gateway token will stop working immediately.')) return;

  const card = ensureHermesConnectionCard();
  if (!card) return;
  const requestId = renderHermesLoading(card, 'Disconnecting Cuety…');
  try {
    await window.auth.disconnectHermes();
    if (!hermesCardIsCurrent(card, requestId)) return;
    renderHermesConnectionState(card, null, null);
    toast('Cuety disconnected.');
  } catch (err) {
    if (hermesCardIsCurrent(card, requestId)) {
      card._hermesActionPending = false;
      renderHermesConnectionCard();
    }
    toast('❌ ' + ((err && err.message) || 'Could not disconnect Cuety.'));
  }
}

function renderYourNameSettings() {
  const card = document.getElementById('settings-your-name-card');
  if (!card) return;
  card.hidden = isKidSession();
  const input = document.getElementById('settings-your-name');
  if (input && document.activeElement !== input) input.value = ownName();
}

// Early iOS sign-ups stored the family name as the parent's own name; treat that as blank.
function ownName() {
  const own = (sessionUser?.name || '').trim();
  return own !== (currentFamily?.name || '').trim() ? own : '';
}

async function handleSettingsSaveName(event) {
  event.preventDefault();
  const input = document.getElementById('settings-your-name');
  const status = document.getElementById('settings-your-name-status');
  const name = (input?.value || '').trim();
  if (!name) { if (status) status.textContent = 'Please enter your name.'; return; }
  try {
    const user = await window.auth.updateMyName(name);
    if (user) sessionUser = Object.assign({}, sessionUser, { name: user.name });
    if (input) input.value = sessionUser.name || name;
    if (status) status.textContent = 'Saved.';
    renderTodayScreen();
  } catch (e) {
    if (status) status.textContent = e.message || 'Could not save your name. Please try again.';
  }
}

function renderManageFamily() {
  applyRoleScopingToUI();
  renderChatDockAvatars();
  // Kid sessions never render family-management controls at all — the
  // parent-only container is hidden by applyRoleScopingToUI(), and the
  // backend independently rejects any parent-only call a kid might still
  // trigger (e.g. via devtools), so this is defense in depth, not the gate.
  if (isKidSession()) {
    removeHermesConnectionCard();
    return;
  }
  renderSchoolApiSettings(); // kid list may have changed (add/remove)
  renderSecuritySettings();

  const parentsEl0 = document.getElementById('manage-family-parents');
  const inviteEl0  = document.getElementById('co-parent-invite');
  const kidsEl0    = document.getElementById('manage-family-kids');
  if (!currentFamily) {
    removeHermesConnectionCard();
    // No family loaded yet — guide the user instead of showing blank sections.
    const msg = `<p class="text-muted">You're not in a family yet.
      <a href="#" onclick="showFirstRunPanel();return false" style="color:var(--accent);font-weight:700">Create or join a family</a> to add parents and kids.</p>`;
    if (parentsEl0) parentsEl0.innerHTML = msg;
    if (inviteEl0)  inviteEl0.innerHTML = '';
    if (kidsEl0)    kidsEl0.innerHTML = '';
    return;
  }

  renderHermesConnectionCard();

  // --- Parents ---
  const parentsEl = document.getElementById('manage-family-parents');
  if (parentsEl) {
    const parents = currentFamily.parents || (currentFamily.parentIds || []).map((id) => ({ id, name: null }));
    parentsEl.innerHTML = parents.map((p) => {
      const isYou = p.id === (sessionUser && sessionUser.id);
      const label = esc(p.name || 'Parent') + (isYou ? ' <span class="text-muted">(you)</span>' : '');
      const remove = isYou ? '' :
        `<button class="kid-row-remove" onclick="handleRemoveParent('${p.id}')" title="Remove co-parent">×</button>`;
      return `<div class="kid-row">
        <span class="kid-row-swatch" style="background:#6C63FF"></span>
        <span class="kid-row-name">${label}</span>
        <span class="kid-row-grade">Parent</span>
        ${remove}
      </div>`;
    }).join('');
  }

  // --- Co-parent invite (only while there's an open slot) ---
  const inviteEl = document.getElementById('co-parent-invite');
  if (inviteEl) {
    const max = currentFamily.maxParents || 2;
    const count = (currentFamily.parentIds || []).length;
    const code = esc(currentFamily.inviteCode || '');
    // The family code is for kids only; a co-parent needs a single-use parent
    // invite (kids know the family code, so it can't make anyone a parent).
    const parentInvite = count < max
      ? `<div class="invite-box" style="margin-top:12px">
          <p style="margin:0 0 6px;font-weight:700">Invite the other parent</p>
          <p class="text-muted" style="margin:0 0 12px">Make a one-time parent code (valid 48 hours).
            They sign up at <strong>fametc.com</strong> or in the app and enter it. They'll get their own passkey.</p>
          <div class="invite-code-row" id="parent-invite-row">
            <button type="button" class="btn-secondary" onclick="makeParentInvite()">Make parent code</button>
          </div>
        </div>`
      : '';
    inviteEl.innerHTML =
      `<div class="invite-box">
        <p style="margin:0 0 6px;font-weight:700">Family code for kids</p>
        <p class="text-muted" style="margin:0 0 12px">Share this code with your kids. They enter it in the app
          and you approve them from Today. It can't be used to join as a parent.</p>
        <div class="invite-code-row">
          <code id="invite-code-value" class="invite-code">${code}</code>
          <button type="button" class="btn-secondary" onclick="copyInviteCode()">Copy code</button>
        </div>
      </div>${parentInvite}`;
  }

  // --- Kids ---
  const el = document.getElementById('manage-family-kids');
  if (el) {
    const kids = currentFamily.kids || [];
    el.innerHTML = kids.map(renderKidProfileEditor).join('') || '<p class="text-muted">No kids added yet. Add a profile below to get started.</p>';
  }
  renderWatchDevices();
}

async function renderWatchDevices() {
  if (isKidSession() || !window.auth || !window.auth.getWatchDevices) return;
  const target = document.getElementById('watch-pair-target');
  const list = document.getElementById('watch-devices-list');
  if (target) {
    const options = ['<option value="self">My watch</option>']
      .concat((currentFamily && currentFamily.kids || []).map((kid) => `<option value="kid:${esc(kid.id)}">${esc(kid.name)}’s watch</option>`));
    target.innerHTML = options.join('');
  }
  if (!list) return;
  try {
    const res = await window.auth.getWatchDevices();
    const devices = (res && res.devices) || [];
    list.innerHTML = devices.length
      ? devices.map((device) => `<div class="kid-row">
          <span class="kid-row-swatch" style="background:#4ECDC4"></span>
          <span class="kid-row-name">${esc(device.targetName || 'Family member')} — ${esc(device.label || 'Apple Watch')}</span>
          <span class="kid-row-grade">${device.revokedAt ? 'Revoked' : 'Connected'}</span>
          ${device.revokedAt ? '' : `<button class="kid-row-remove" onclick="handleRevokeWatchDevice('${esc(device.id)}')" title="Revoke watch">×</button>`}
        </div>`).join('')
      : '<p class="text-muted">No watches paired yet.</p>';
  } catch (err) {
    list.innerHTML = `<p class="text-muted">${esc(err.message || 'Could not load watches.')}</p>`;
  }
}

async function handleStartWatchPairing() {
  const target = document.getElementById('watch-pair-target');
  const result = document.getElementById('watch-pairing-result');
  if (!target || !result || !window.auth || !window.auth.startWatchPairing) return;
  const value = target.value || 'self';
  const [kind, kidId] = value.split(':');
  result.textContent = 'Creating a one-time code…';
  try {
    const res = await window.auth.startWatchPairing(kind === 'kid' ? 'kid' : 'self', kidId);
    const pairing = res && res.pairing;
    if (!pairing || !pairing.code) throw new Error('The server did not return a pairing code.');
    result.innerHTML = `<div class="invite-box">
      <strong>Enter this code on ${esc(pairing.targetName || 'the watch')}</strong>
      <div class="invite-code-row" style="margin-top:8px">
        <code class="invite-code">${esc(pairing.code)}</code>
        <button type="button" class="btn-secondary" onclick="copyTextToClipboard('${esc(pairing.code)}')">Copy</button>
      </div>
      <p class="text-muted" style="margin:8px 0 0">It expires in 10 minutes and works once.</p>
    </div>`;
    renderWatchDevices();
  } catch (err) {
    result.textContent = err.message || 'Could not create a pairing code.';
  }
}

async function handleRevokeWatchDevice(deviceId) {
  if (!deviceId || !window.auth || !window.auth.revokeWatchDevice) return;
  if (!confirm('Revoke this watch? It will stop syncing until paired again.')) return;
  try {
    await window.auth.revokeWatchDevice(deviceId);
    renderWatchDevices();
    toast('Watch access revoked.');
  } catch (err) {
    toast('❌ ' + (err.message || 'Could not revoke watch access.'));
  }
}

/* Kids now sign in from the login screen themselves: they enter the family
   invite code + name, a parent approves the request (Today banner / push), then
   the kid registers a passkey on their own device. The old "parent provisions
   on the kid's device" button was removed — see lib/kid-access.js. */

function copyInviteCode() {
  const code = currentFamily && currentFamily.inviteCode;
  if (!code) return;
  copyTextToClipboard(code, 'Invite code copied! 📋');
}

async function makeParentInvite() {
  const row = document.getElementById('parent-invite-row');
  try {
    const res = await window.auth.createParentInvite();
    const code = esc(res.code || '');
    if (row) row.innerHTML = `<code class="invite-code">${code}</code>
      <button type="button" class="btn-secondary" onclick="copyTextToClipboard('${code}', 'Parent code copied! 📋')">Copy code</button>`;
  } catch (e) {
    toast((e && e.message) || 'Could not make a parent code.');
  }
}

function copyTextToClipboard(text, message) {
  const done = () => toast(message || 'Copied! 📋');
  const fallback = () => {
    const t = document.createElement('textarea');
    t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t); done();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(fallback);
  } else fallback();
}

async function handleRemoveParent(userId) {
  if (!currentFamily) return;
  if (!confirm('Remove this co-parent from the family? They will lose access to the family chat and calendar.')) return;
  try {
    const res = await window.auth.removeMember(userId);
    currentFamily = res.family;
    save('fam_family', currentFamily);
    renderManageFamily();
    renderTodaySetupCard();
    toast('Co-parent removed from the family.');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

/* ============================================================
   DASHBOARD
============================================================ */
function showDashboard() {
  const now  = new Date();

  // Kids get the SAME interface as parents — one shell, no separate kid UX.
  // (Data is still scoped to the kid and parent-only controls stay hidden via
  // applyRoleScopingToUI; that's permissions, not a different layout.)

  const av = document.getElementById('user-avatar');
  if (av) av.textContent = (sessionUser.name || '?')[0].toUpperCase();
  document.querySelectorAll('#user-name-display, #user-name-display-2').forEach((el) => {
    el.textContent = sessionUser.name || '';
  });
  const roleEl = document.getElementById('sidebar-user-role');
  if (roleEl) roleEl.textContent = isKidSession() ? 'Kid' : 'Parent';
  const kidAvatarEl = document.getElementById('kid-topbar-avatar');
  if (kidAvatarEl) {
    kidAvatarEl.innerHTML = kidAvatarMarkup(sessionUser.kidId);
    kidAvatarEl.style.background = kidColorFor(sessionUser.kidId) || 'var(--accent)';
  }

  initTheme();
  initChatDockWidth();
  window.FamSchoolDayNav?.init?.();
  window.FamChat?.init?.();

  weekStart = mondayOf(now);
  monthDate = new Date(now.getFullYear(), now.getMonth(), 1);

  renderCalendar();
  renderWidgets();
  renderUploads();
  renderStreak();
  renderManageFamily();
  renderTodayScreen();
  loadFamilyActions();
  renderChatDockAvatars();
  applyChatDockState('today');
  window.FamSchoolDayNav?.refreshNavAndAccount?.();

  // Manual events (server-synced with iOS): fetch once up front — until it
  // resolves the calendar renders the localStorage mirror. Also uploads any
  // this account's offline-queued local events.
  loadFamilyEvents();

  // Homework (Phase 3): load once up front so calendar "due" chips render on
  // first paint; the Homework tab reloads on its own each time it's opened.
  loadHomework().then(() => { renderCalendar(); updateHomeworkBadge(); renderTodayScreen(); });

  // Goals (Phase W3): load once up front so Today's habits card renders real
  // check-ins on first paint; the Goals tab reloads on its own when opened.
  loadGoals().then(() => renderTodayScreen());

  // Notes: load once up front so the Notes tab is ready and pin affordances
  // elsewhere have fresh state; the Notes tab reloads on its own when opened.
  loadNotes();

  // School calendar: load subscriptions then auto-sync (throttled ~1/hour
  // both client- and server-side) — fire-and-forget so the dashboard never
  // blocks on a slow feed fetch.
  loadSchoolFeedsInfo().then(() => {
    renderSchoolSettings();
    syncSchoolCalendar({ silent: false, showToast: false });
    renderTodayScreen();
  });

  // Private child feeds: status contains no URLs/codes and is safe to load on
  // app start. The server performs the actual eight-hour synchronization.
  loadSchoolApiStatus().then(() => renderSchoolApiSettings());
  window.FamSchoolDayToday?.loadSchoolSummary?.();

  // School stats (house points/attendance/canteen) — purely localStorage-
  // sourced (populated by the extension's famImportSchoolData bridge calls),
  // so this just renders whatever's already stored; no network round-trip.
  renderSchoolStatsWidget();

  // Chat is a core part of the dashboard (not a separate tab) — load + poll
  // it as soon as the dashboard is shown. switchNavTab() takes over the
  // start/stop lifecycle from here on as the user navigates between tabs.
  loadChatMessages();
  startChatPolling();
  loadHermesMessages();
  if (isKidSession()) loadCompanionSettings();
  startHermesPolling();
}

/* ============================================================
   MAIN CALENDAR
============================================================ */
function setCalView(v) {
  currentView = v;
  document.getElementById('btn-week').classList.toggle('active', v === 'week');
  document.getElementById('btn-month').classList.toggle('active', v === 'month');
  renderCalendar();
}

function calPrev() {
  if (currentView === 'week') weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7);
  else monthDate = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
  renderCalendar();
}

function calNext() {
  if (currentView === 'week') weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);
  else monthDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
  renderCalendar();
}

/* Normalize a server school-feed event (ISO start/end, possibly all-day)
   into the same {date, time, endTime, category, title} shape manual events
   use, so week/month rendering doesn't need two code paths. School events
   are always read-only and carry source:"school" + a feedId/uid for the
   detail modal's lock affordance. */
function normalizeSchoolEvent(ev) {
  const startDate = ev.allDay ? ev.start : (ev.start || '').slice(0, 10);
  const time = (!ev.allDay && ev.start && ev.start.length > 10) ? ev.start.slice(11, 16) : '';
  const endTime = (!ev.allDay && ev.end && ev.end.length > 10) ? ev.end.slice(11, 16) : '';
  return {
    id: 'school-' + ev.subscriptionId + '-' + ev.uid,
    uid: ev.uid,
    subscriptionId: ev.subscriptionId,
    title: ev.title,
    date: startDate,
    time,
    endTime,
    category: ev.isDeadline ? 'other' : (ev.feedId === 'sta-hs-sport' ? 'sports' : 'school'),
    notes: ev.description || '',
    location: ev.location || '',
    kidId: ev.kidId || null,
    source: 'school',
    readOnly: true,
    isDeadline: !!ev.isDeadline,
    feedLabel: ev.feedLabel,
    recurring: !!ev.recurring,
    isTimetable: ev.feedId === 'sta-child-timetable',
  };
}

// Moodle timetable rows are imported through the legacy local-event bridge.
// Before the server round-trip they carry source:"timetable-import"; older
// persisted rows are identified by the bridge's canonical school/Timetable
// shape. They belong on the child's calendar only, never a parent's calendar.
function isImportedTimetableEvent(ev) {
  if (!ev || !ev.kidId) return false;
  if (ev.isTimetable === true) return true;
  if (ev.source === 'timetable-import') return true;
  if (ev.source === 'school' || ev.category !== 'school') return false;
  if (ev.notes === 'Timetable') return true;
  const notes = String(ev.notes || '');
  return notes.startsWith('Import warning — needs review:')
    && notes.includes('\nRaw values — day:')
    && notes.includes('; period:');
}

function isTimetableMode() {
  return !isKidSession() && calendarAudience === 'timetable';
}

function mergedCalendarEvents() {
  return getEvents().concat(schoolEvents.map(normalizeSchoolEvent));
}

// Manual + school events merged and scoped to the signed-in role, before the
// parent's optional kid filter. Parents do not receive imported timetable
// rows; kids receive family events plus only their own kid-scoped events.
function allEvents() {
  const merged = mergedCalendarEvents();
  if (isKidSession()) {
    return merged.filter((ev) => ev.kidId == null || ev.kidId === sessionUser.kidId);
  }
  return merged.filter((ev) => !isImportedTimetableEvent(ev));
}

let calendarGuesses = [];
let activeGuess = null;

function formatMovedTag(previousStart) {
  if (!previousStart) return '';
  try {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(String(previousStart));
    if (!m) return 'Moved';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const wday = days[d.getUTCDay()];
    if (m[4] && m[5]) {
      const timeStr = fmt12(`${m[4]}:${m[5]}`);
      return `Moved, was ${wday} ${timeStr}`;
    }
    return `Moved, was ${wday}`;
  } catch (_) {
    return 'Moved';
  }
}

async function loadCalendarGuesses() {
  if (typeof isKidSession === 'function' && isKidSession()) {
    calendarGuesses = [];
    return;
  }
  if (typeof window === 'undefined' || !window.auth || typeof window.auth.getCalendarGuesses !== 'function') {
    calendarGuesses = [];
    return;
  }
  try {
    calendarGuesses = await window.auth.getCalendarGuesses();
  } catch (_) {
    calendarGuesses = [];
  }
}

function openGuessDialog(id) {
  const guess = calendarGuesses.find((g) => g.id === id);
  if (!guess) return;
  activeGuess = guess;
  const titleEl = document.getElementById('guess-title');
  if (titleEl) titleEl.textContent = guess.title;
  const dateEl = document.getElementById('guess-date');
  if (dateEl) dateEl.textContent = formatLong(parseIso(guess.date));
  const timeEl = document.getElementById('guess-time');
  if (timeEl) timeEl.textContent = guess.time ? fmt12(guess.time) + (guess.endTime ? ' – ' + fmt12(guess.endTime) : '') : 'All day';
  const kidRow = document.getElementById('guess-kid-row');
  if (guess.kidId && kidRow) {
    const kidNameEl = document.getElementById('guess-kid');
    if (kidNameEl) kidNameEl.textContent = kidNameFor(guess.kidId);
    kidRow.style.display = '';
  } else if (kidRow) {
    kidRow.style.display = 'none';
  }
  openModal('guess-modal');
}

async function dismissCurrentGuess() {
  if (!activeGuess) return;
  const id = activeGuess.id;
  closeModal('guess-modal');
  calendarGuesses = calendarGuesses.filter((g) => g.id !== id);
  renderCalendar();
  toast('Guess dismissed for this week 👍');
  try {
    await window.auth.dismissCalendarGuess(id);
  } catch (err) {
    console.error('Failed to dismiss guess:', err);
  }
}

async function addCurrentGuess() {
  if (!activeGuess) return;
  const guess = activeGuess;
  closeModal('guess-modal');
  calendarGuesses = calendarGuesses.filter((g) => g.id !== guess.id);
  toast(`Adding ${guess.title}… 📅`);
  try {
    await window.auth.addCalendarGuess(guess);
    toast(`Added ${guess.title} to calendar! ✨`);
    await loadFamilyEvents();
  } catch (err) {
    toast(`❌ ${err.message || 'Could not add event'}`);
    renderCalendar();
  }
}

function visibleEvents() {
  const merged = mergedCalendarEvents();
  if (isKidSession()) {
    const own = merged.filter((ev) => ev.kidId == null || ev.kidId === sessionUser.kidId);
    if (!activeKidId) return own;
    return own.filter((ev) => ev.kidId === activeKidId || ev.kidId == null);
  }
  if (isTimetableMode()) return merged.filter(isImportedTimetableEvent);

  const ordinary = merged.filter((ev) => !isImportedTimetableEvent(ev));
  const guesses = (typeof calendarGuesses !== 'undefined' && Array.isArray(calendarGuesses) ? calendarGuesses : []).filter((g) => !activeKidId || g.kidId === activeKidId || g.kidId == null);
  if (!activeKidId) return ordinary.concat(guesses);
  // A filtered view (parent tapping a kid chip, or a kid session which pins
  // activeKidId to itself) is "that kid's calendar": their own events PLUS
  // every whole-family event (kidId == null covers both null and undefined) —
  // family events must never be hidden just because a kid filter is active.
  return ordinary
    .filter((e) => e.kidId === activeKidId || e.kidId == null || (e.source === 'school' && !e.kidId))
    .concat(merged.filter((e) => isImportedTimetableEvent(e) && e.kidId === activeKidId))
    .concat(guesses);
}

function renderCalendar() {
  currentView === 'week' ? renderWeekView() : renderMonthView();
  renderCalendarFooter();
  const addButton = document.getElementById('calendar-add-event-btn');
  if (addButton) addButton.hidden = isTimetableMode();
}

// Horizon event styling: a left bar in the owning kid's color (violet for
// school/whole-family events with no kidId), mono start time, and an
// "all day" marker for events with no time set — shared by week + month.
function eventBarColor(ev) {
  return ev.kidId ? (kidColorFor(ev.kidId) || 'var(--c-violet)') : 'var(--c-violet)';
}

function timetableEventKidLabel(ev) {
  if (!isImportedTimetableEvent(ev)) return '';
  return `<span class="timetable-event-kid">${esc(kidNameFor(ev.kidId) || 'Kid')}</span>`;
}

// "Repeats weekly until Jul 30" — occurrences carry `repeat`/`repeatUntil`
// from the series (see lib/events.js makeOccurrence); fall back to a generic
// label if a server ever sends recurring:true without the repeat field.
const REPEAT_LABELS = { daily: 'daily', weekly: 'weekly', biweekly: 'every 2 weeks', monthly: 'monthly' };
function repeatLabel(ev) {
  if (!ev || !ev.recurring) return '';
  let label = `Repeats ${REPEAT_LABELS[ev.repeat] || ''}`.trim();
  if (ev.repeatUntil) label += ` until ${formatShort(parseIso(ev.repeatUntil))}`;
  return label;
}

const allDayIconSvg = '<svg class="evt-allday-icon" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"></path><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"></path></svg>';

function calendarMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return minutes >= 0 && minutes < 1440 && Number(match[2]) < 60 ? minutes : null;
}

function calendarDateAt(date, offset) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

function calendarIsoDateAt(date, offset) {
  return isoDate(calendarDateAt(date, offset));
}

function calendarWeekAxis(events, start, end) {
  let axisStart = 8 * 60;
  // Always run through midnight so 10 PM and 11 PM slots can be tapped.
  const axisEnd = 24 * 60;
  events.forEach((ev) => {
    if (calendarMinutes(ev.time) === null || ev.date > end || (ev.endDate || ev.date) < start) return;
    if (calendarMinutes(ev.time) < axisStart) axisStart = 0;
  });
  return { start: axisStart, end: axisEnd };
}

function calendarTimedEventRange(ev, ds, axis) {
  const startMinutes = ds === ev.date ? calendarMinutes(ev.time) : axis.start;
  if (startMinutes === null) return null;
  let endMinutes = null;
  if (ds === ev.date && (!ev.endDate || ev.endDate === ds)) {
    const candidate = calendarMinutes(ev.endTime);
    if (candidate !== null && candidate > startMinutes) endMinutes = candidate;
  }
  if (endMinutes === null) endMinutes = Math.min(axis.end, startMinutes + 60);
  if (ev.endDate && ev.endDate > ds) endMinutes = axis.end;
  return { start: startMinutes, end: Math.max(endMinutes, startMinutes + 30) };
}

function layoutTimedEventsForDay(events, ds, axis, rowHeight) {
  const items = events.filter((ev) => calendarMinutes(ev.time) !== null && ev.date <= ds && (ev.endDate || ev.date) >= ds)
    .map((ev, index) => {
      const range = calendarTimedEventRange(ev, ds, axis);
      return range ? { ev, index, start: range.start, end: range.end } : null;
    }).filter(Boolean)
    .sort((a, b) => a.start - b.start || a.end - b.end || String(a.ev.id || '').localeCompare(String(b.ev.id || '')) || a.index - b.index);

  const laidOut = [];
  let group = [];
  let groupEnd = -1;
  const flush = () => {
    if (!group.length) return;
    const columns = [];
    group.forEach((item) => {
      let column = columns.findIndex((columnItems) => !columnItems.some((other) => other.start < item.end && other.end > item.start));
      if (column < 0) { column = columns.length; columns.push([]); }
      columns[column].push(item);
      item.column = column;
    });
    group.forEach((item) => {
      item.columns = columns.length;
      item.top = (item.start - axis.start) / 60 * rowHeight;
      item.height = Math.max((item.end - item.start) / 60 * rowHeight, 34);
      laidOut.push(item);
    });
    group = [];
    groupEnd = -1;
  };
  items.forEach((item) => {
    if (group.length && item.start >= groupEnd) flush();
    group.push(item);
    groupEnd = Math.max(groupEnd, item.end);
  });
  flush();
  return laidOut.sort((a, b) => a.start - b.start || a.column - b.column || a.index - b.index);
}

function formatCalendarTime(minutes) {
  if (minutes === 0 || minutes === 1440) return minutes === 0 ? '12 AM' : '12 AM';
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${suffix}`;
}

function calendarPeriodDefaultDate() {
  const today = new Date();
  const todayIso = isoDate(today);
  if (currentView === 'week' && weekStart) {
    const start = isoDate(weekStart);
    const end = calendarIsoDateAt(weekStart, 6);
    return todayIso >= start && todayIso <= end ? todayIso : start;
  }
  if (currentView === 'month' && monthDate) {
    return today.getFullYear() === monthDate.getFullYear() && today.getMonth() === monthDate.getMonth()
      ? todayIso
      : isoDate(new Date(monthDate.getFullYear(), monthDate.getMonth(), 1));
  }
  return todayIso;
}

function openCalendarAddEvent() {
  openAddEventModal(calendarPeriodDefaultDate());
}

function renderWeekEvent(ev, ds, continuation, className, style, onClick) {
  const rLabel = repeatLabel(ev);
  const isGuess = !!ev.isGuess;
  const guessClass = isGuess ? ' cal-guess-evt' : '';
  const movedText = ev.previousStart ? formatMovedTag(ev.previousStart) : '';
  const movedTag = ev.previousStart ? `<span class="cal-moved-tag" title="${esc(movedText)}" aria-label="${esc(movedText)}">Moved</span>` : '';
  const srcTag = (!isGuess && ev.sourceLabel) ? `<span class="cal-source-badge">${esc(ev.sourceLabel)}</span>` : '';
  const guessTag = isGuess ? `<span class="guess-badge">Guess</span>` : '';
  const clickHandler = isGuess ? `openGuessDialog('${esc(ev.id)}')` : onClick;
  return `<button type="button" class="${className}${ev.source === 'school' ? ' school-evt' : ''}${continuation ? ' evt-continuation' : ''}${guessClass}" style="${style}"
    onclick="${clickHandler}"${rLabel ? ` title="${esc(rLabel)}"` : ''}>
    <span class="evt-time">${ev.time ? fmt12(ev.time) : `All day ${allDayIconSvg}`}</span>
    <span class="evt-title">${timetableEventKidLabel(ev)}${guessTag}${srcTag}${movedTag}${ev.source === 'school' ? '<span class="school-badge" title="Synced from school calendar — read-only">🎓</span>' : ''}${ev.recurring ? `<span class="evt-repeat-badge">↻</span>` : ''}${esc(ev.title)}</span>
  </button>`;
}

function renderWeekView() {
  const today  = isoDate(new Date());
  const events = visibleEvents();
  const timetable = isTimetableMode();
  const days   = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const weekEnd = calendarDateAt(weekStart, 6);
  const weekStartIso = isoDate(weekStart);
  const weekEndIso = isoDate(weekEnd);
  const axis = calendarWeekAxis(events, weekStartIso, weekEndIso);
  const rowHeight = 44;
  const axisHeight = Math.max((axis.end - axis.start) / 60, 1) * rowHeight;

  document.getElementById('cal-title').textContent =
    `${formatShort(weekStart)} – ${formatShort(weekEnd)}, ${weekEnd.getFullYear()}`;

  let html = `<div class="week-view timed-week-view" style="--week-axis-height:${axisHeight}px;--week-row-height:${rowHeight}px">`;
  html += `<div class="week-grid-head"><div class="week-grid-corner" aria-hidden="true"></div>`;
  for (let i = 0; i < 7; i++) {
    const d   = calendarDateAt(weekStart, i);
    const ds  = isoDate(d);
    const isT = ds === today;
    const isW = i >= 5;
    html += `<div class="week-day-col-hdr${isT?' is-today':''}${isW?' is-weekend':''}">
      <div class="wday-name">${days[i]}${isT ? ' · today' : ''}</div><div class="wday-num">${d.getDate()}</div>
    </div>`;
  }
  html += '</div><div class="week-all-day-row"><div class="week-all-day-label">All day</div>';
  for (let i = 0; i < 7; i++) {
    const d = calendarDateAt(weekStart, i);
    const ds = isoDate(d);
    const evs = events.filter(e => e.date <= ds && (e.endDate || e.date) >= ds);
    const dueHw = timetable ? [] : visibleHomeworkDueItems().filter(h => h.dueDate === ds);
    const allDayEvents = evs.filter(ev => calendarMinutes(ev.time) === null);
    html += `<div class="week-all-day-track${ds === today ? ' is-today' : ''}">
        ${dueHw.map(h => {
          const overdue = h.dueDate < today;
          return `<button type="button" class="week-evt hw-due-chip all-day-event${overdue ? ' hw-due-overdue' : ''}" onclick="switchNavTab('homework');openHomeworkDetail('${h.id}')" title="Homework due">
            <span class="hw-due-icon">📚</span>${esc(h.title)}
          </button>`;
        }).join('')}
        ${allDayEvents.map(ev => renderWeekEvent(ev, ds, ev.date !== ds, 'week-evt all-day-event', `border-left-color:${eventBarColor(ev)}`, `showDetail('${ev.id}','${ev.occurrenceDate || ev.date}')`)).join('')}
      </div>`;
  }
  html += '</div><div class="week-timed-row"><div class="week-time-axis" style="height:${axisHeight}px">';
  for (let minutes = axis.start; minutes <= axis.end; minutes += 60) {
    html += `<span class="week-time-label" style="top:${(minutes - axis.start) / 60 * rowHeight}px">${formatCalendarTime(minutes)}</span>`;
  }
  html += '</div>';
  for (let i = 0; i < 7; i++) {
    const d = calendarDateAt(weekStart, i);
    const ds = isoDate(d);
    const isT = ds === today;
    const isW = i >= 5;
    const evs = events.filter(e => e.date <= ds && (e.endDate || e.date) >= ds);
    const timed = layoutTimedEventsForDay(evs, ds, axis, rowHeight);
    html += `<div class="week-day-track${isT?' is-today':''}${isW?' is-weekend':''}" style="height:${axisHeight}px">`;
    if (!timetable) {
      for (let minutes = axis.start; minutes < axis.end; minutes += 60) {
        const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
        const displayDate = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        html += `<button type="button" class="week-time-slot" style="top:${(minutes - axis.start) / 60 * rowHeight}px;height:${rowHeight}px" onclick="openAddEventModal('${ds}','${time}')" aria-label="Add event on ${displayDate} at ${formatCalendarTime(minutes)}"></button>`;
      }
    }
    html += timed.map((item) => {
      const width = 100 / item.columns;
      const left = width * item.column;
      return renderWeekEvent(item.ev, ds, item.ev.date !== ds, 'week-evt timed-event', `border-left-color:${eventBarColor(item.ev)};top:${item.top}px;height:${item.height}px;left:calc(${left}% + 2px);width:calc(${width}% - 4px)`, `showDetail('${item.ev.id}','${item.ev.occurrenceDate || item.ev.date}')`);
    }).join('');
    html += '</div>';
  }
  html += '</div></div>';
  document.getElementById('calendar-grid').innerHTML = html;
}

// Calendar legend only. Sync state remains available in the school settings
// surface; the Calendar utility group is intentionally kept task-focused.
function renderCalendarFooter() {
  const el = document.getElementById('calendar-footer');
  if (!el) return;
  const kids = (currentFamily && currentFamily.kids) || [];
  const legendKids = activeKidId ? kids.filter((k) => k.id === activeKidId) : kids;
  const kidLegend = legendKids.map((k) =>
    `<span class="cal-legend-item"><span class="cal-legend-swatch" style="background:${kidColorFor(k.id) || 'var(--c-violet)'}"></span>${esc(k.name)}</span>`
  ).join('');

  if (isTimetableMode()) {
    el.innerHTML = `
      ${kidLegend}
      <span class="cal-legend-item cal-timetable-key"><span class="cal-legend-swatch" style="background:var(--accent)"></span>Timetable</span>`;
    return;
  }

  el.innerHTML = `
    ${kidLegend}
    <span class="cal-legend-item"><span class="cal-legend-swatch" style="background:var(--c-violet)"></span>School feed</span>
    <span class="cal-legend-item"><span class="cal-legend-swatch cal-legend-dashed"></span>Homework due</span>`;
}

function renderMonthView() {
  const today  = isoDate(new Date());
  const events = visibleEvents();
  const timetable = isTimetableMode();
  const d      = monthDate;
  const dayHdrs = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  document.getElementById('cal-title').textContent =
    d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const last  = new Date(d.getFullYear(), d.getMonth() + 1, 0);

  let html = '<div class="month-view">';
  html += dayHdrs.map(n => `<div class="month-day-hdr">${n}</div>`).join('');

  // Blank leading cells
  for (let i = 0; i < first.getDay(); i++) {
    html += '<div class="month-day other-month"></div>';
  }

  for (let day = 1; day <= last.getDate(); day++) {
    const date = new Date(d.getFullYear(), d.getMonth(), day);
    const ds   = isoDate(date);
    const isT  = ds === today;
    const evs  = events.filter(e => e.date <= ds && (e.endDate || e.date) >= ds);
    const dueHw = timetable ? [] : visibleHomeworkDueItems().filter(h => h.dueDate === ds);
    html += `<div class="month-day${isT?' is-today':''}${timetable ? ' timetable-mode' : ''}"${timetable ? '' : ` onclick="openAddEventModal('${ds}')"`}>
      <span class="mday-num">${day}</span>
      ${dueHw.slice(0,3).map((h) => {
        const overdue = h.dueDate < today;
        return `<span class="month-evt hw-due-chip${overdue ? ' hw-due-overdue' : ''}" onclick="event.stopPropagation();switchNavTab('homework');openHomeworkDetail('${h.id}')" title="Homework due">📚 ${esc(h.title)}</span>`;
      }).join('')}
      ${evs.slice(0,3).map((ev) => {
        const isCont = ev.date !== ds;
        const rLabel = repeatLabel(ev);
        const isGuess = !!ev.isGuess;
        const guessClass = isGuess ? ' cal-guess-evt' : '';
        const movedText = ev.previousStart ? formatMovedTag(ev.previousStart) : '';
        const movedTag = ev.previousStart ? `<span class="month-moved-tag" title="${esc(movedText)}" aria-label="${esc(movedText)}">Moved</span>` : '';
        const srcTag = (!isGuess && ev.sourceLabel) ? `<span class="cal-source-badge">${esc(ev.sourceLabel)}</span>` : '';
        const guessTag = isGuess ? `<span class="guess-badge">Guess</span>` : '';
        const clickHandler = isGuess ? `openGuessDialog('${esc(ev.id)}')` : `showDetail('${ev.id}','${ev.occurrenceDate || ev.date}')`;
        return `<span class="month-evt${ev.source === 'school' ? ' school-evt' : ''}${isCont ? ' evt-continuation' : ''}${guessClass}" style="border-left-color:${eventBarColor(ev)}" onclick="event.stopPropagation();${clickHandler}"${rLabel ? ` title="${esc(rLabel)}"` : ''}>${timetableEventKidLabel(ev)}${guessTag}${srcTag}${movedTag}${ev.source === 'school' ? '🎓 ' : ''}${ev.recurring ? '↻ ' : ''}${esc(ev.title)}</span>`;
      }).join('')}
      ${evs.length > 3 ? `<span class="month-more">+${evs.length-3} more</span>` : ''}
    </div>`;
  }
  // Keep the month canvas to six complete week rows so it stays the same
  // deliberate height as the week view even in shorter months.
  const usedCells = first.getDay() + last.getDate();
  for (let i = usedCells; i < 42; i++) html += '<div class="month-day other-month" aria-hidden="true"></div>';
  html += '</div>';
  document.getElementById('calendar-grid').innerHTML = html;
}

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ============================================================
   MOODLE IDs (Settings "School (Moodle) IDs" card)
   Lets a parent store each kid's Moodle numeric user id. This is what
   drives the Chrome extension's auto-sync: the extension's background
   service worker injects window.famGetSchoolMappings() into an open
   fametc.com tab to learn which kids to import homework/timetable for —
   see chrome-extension/background.js and content.js.
============================================================ */
async function loadSchoolKidMappings() {
  if (isKidSession()) { schoolKidMappings = []; return schoolKidMappings; }
  try {
    const status = await window.auth.getSchoolStatus();
    schoolKidMappings = (status && status.kidMappings) || [];
  } catch (e) {
    schoolKidMappings = [];
  }
  return schoolKidMappings;
}

function renderMoodleIdsSettings() {
  const el = document.getElementById('moodle-ids-list');
  if (!el || isKidSession()) return;

  const kids = (currentFamily && currentFamily.kids) || [];
  if (!kids.length) {
    el.innerHTML = '<p class="text-muted">Add a kid profile first (below) to set up Moodle sync.</p>';
    return;
  }

  el.innerHTML = kids.map((k) => {
    const mapping = schoolKidMappings.find((m) => m.kidId === k.id);
    const value = mapping ? esc(mapping.moodleUserId) : '';
    return `<div class="kid-row" id="moodle-id-row-${k.id}">
      ${kidAvatarMarkup(k.id)}
      <span class="kid-row-name">${esc(k.name)}</span>
      <input type="text" inputmode="numeric" placeholder="Moodle id, e.g. 14197"
        id="moodle-id-input-${k.id}" value="${value}" style="width:140px;margin:0 8px">
      <button type="button" class="btn-secondary" onclick="handleSaveMoodleId('${k.id}')">Save</button>
    </div>`;
  }).join('');
}

async function handleSaveMoodleId(kidId) {
  const input = document.getElementById(`moodle-id-input-${kidId}`);
  if (!input) return;
  const value = input.value.trim();
  if (!/^\d+$/.test(value)) {
    toast('❌ Enter a numeric Moodle user id.');
    return;
  }
  try {
    await window.auth.setKidMoodleId(kidId, value);
    const idx = schoolKidMappings.findIndex((m) => m.kidId === kidId);
    if (idx >= 0) schoolKidMappings[idx].moodleUserId = value;
    else schoolKidMappings.push({ kidId, moodleUserId: value });
    toast('Moodle id saved! 🆔');
  } catch (err) {
    toast(`❌ ${(err && err.message) || 'Could not save Moodle id.'}`);
  }
}

// STABLE global read by the Chrome extension (background.js) via
// chrome.scripting.executeScript world:"MAIN" — returns which kids have a
// Moodle id set, so auto-sync knows who to import for. Kid sessions never
// expose mappings (they can't see/edit them either — see applyRoleScopingToUI).
function famGetSchoolMappings() {
  if (isKidSession() || !currentFamily) return [];
  const kids = currentFamily.kids || [];
  const out = [];
  for (const m of schoolKidMappings) {
    if (!m || !m.moodleUserId) continue;
    const kid = kids.find((k) => k.id === m.kidId);
    if (!kid) continue;
    out.push({ kidId: m.kidId, kidName: kid.name || '', moodleUserId: m.moodleUserId });
  }
  return out;
}
// Intentionally not exposed: extension v0.5 no longer needs per-child Moodle
// ids, and withdrawing the global prevents a still-loaded v0.4 worker from
// continuing its covered homework/timetable import loop.

/* ============================================================
   EVENTS — ADD / VIEW / DELETE
============================================================ */
// Audience ("For") select: whole family (default, kidId null) or one specific
// kid. Kid sessions may only target themselves or the family — never a
// sibling — mirroring the server's own coercion (see calendar.js PATCH/POST).
function populateEventAudienceOptions(selected) {
  const sel = document.getElementById('event-audience');
  if (!sel) return;
  const kids = isKidSession()
    ? (currentFamily?.kids || []).filter((k) => k.id === sessionUser.kidId)
    : (currentFamily?.kids || []);
  sel.innerHTML = ['<option value="family">👨‍👩‍👧‍👦 Whole family</option>']
    .concat(kids.map((k) => {
      const color = kidColorFor(k.id) || k.color || 'var(--accent)';
      return `<option value="${esc(k.id)}" style="color:${color}">${esc(k.name)}</option>`;
    })).join('');
  sel.value = selected && sel.querySelector(`option[value="${selected}"]`) ? selected : 'family';
}

function resolveDriverNameFromCurrentFamily(driverMemberId) {
  if (!driverMemberId) return null;
  const parents = typeof todayActionParentOptions === 'function' ? todayActionParentOptions() : [];
  const parent = parents.find((p) => p.id === driverMemberId);
  if (parent && parent.name) {
    return parent.name.trim().split(' ')[0] || parent.name;
  }
  return null;
}

function populateEventDriverOptions(selected) {
  const sel = document.getElementById('event-driver');
  const group = document.getElementById('event-driver-group');
  if (!sel || !group) return;
  const isKid = typeof isKidSession === 'function' ? isKidSession() : false;
  if (isKid) {
    group.style.display = 'none';
    return;
  }
  group.style.display = '';
  const parents = typeof todayActionParentOptions === 'function' ? todayActionParentOptions() : [];
  const escFn = typeof esc === 'function' ? esc : (s) => String(s);
  sel.innerHTML = '<option value="">Nobody</option>' + parents.map((p) => {
    const name = p.name ? p.name.trim().split(' ')[0] : 'Parent';
    return `<option value="${escFn(p.id)}">${escFn(name)}</option>`;
  }).join('');
  sel.value = selected && Array.from(sel.options).some((o) => o.value === selected) ? selected : '';
}

function openAddEventModal(ds, time) {
  editingEventId = null; // adding fresh — make sure a stale edit session can't hijack this save
  chatEventComposerSource = null;
  pendingDate = ds || null;
  const startDate = ds || isoDate(new Date());
  document.getElementById('event-title').value   = '';
  document.getElementById('event-date').value    = startDate;
  document.getElementById('event-time').value    = time || '';
  document.getElementById('event-end-time').value= '';
  const locEl = document.getElementById('event-location');
  if (locEl) locEl.value = '';
  document.getElementById('event-notes').value   = '';
  document.getElementById('event-end-date').value = '';
  document.getElementById('event-end-date').min   = startDate;
  document.getElementById('event-repeat').value  = 'none';
  document.getElementById('event-repeat-until').value = '';
  document.getElementById('event-repeat-until-group').style.display = 'none';
  document.querySelector('input[name="cat"][value="school"]').checked = true;
  populateEventAudienceOptions('family');
  if (typeof populateEventDriverOptions === 'function') populateEventDriverOptions('');
  setAddEventModalMode(false);
  openModal('add-event-modal');
}

function openAddEventModalFromChatMessage(messageId) {
  const message = chatMessages.find((m) => m && m.id === messageId);
  if (!chatMessageCanAddToCalendar(message)) return;
  openAddEventModal();
  chatEventComposerSource = { sourceType: 'chat', sourceId: message.id };
  const titleEl = document.getElementById('event-title');
  if (titleEl) {
    titleEl.value = String(message.text || '').trim().slice(0, 200);
    titleEl.focus();
  }
  const other = document.querySelector('input[name="cat"][value="other"]');
  if (other) other.checked = true;
}

function chatMessageCanAddToShopping(msg) {
  return chatMessageHasAddableText(msg) &&
    (!msg.roomId || msg.roomId === 'family') &&
    !(msg.familyId && String(msg.familyId).startsWith('trip:')) &&
    (!msg.media || chatMessageHasAddableText(msg)) &&
    !msg.card;
}

function chatShoppingMembers() {
  if (!currentFamily) return [];
  const seen = new Set();
  const members = [];
  const parents = currentFamily.parents || (currentFamily.parentIds || []).map((id) => ({ id, name: '' }));
  parents.concat(currentFamily.kids || []).forEach((member) => {
    if (!member || !member.id || seen.has(member.id)) return;
    seen.add(member.id);
    members.push({ id: member.id, name: member.name || 'Member' });
  });
  return members;
}

function populateChatShoppingAssigneeOptions(selected) {
  const select = document.getElementById('chat-shopping-assignee');
  const group = document.getElementById('chat-shopping-assignee-group');
  if (!select || !group) return;
  const kid = isKidSession();
  group.style.display = kid ? 'none' : '';
  select.innerHTML = '<option value="">No assignee</option>' + chatShoppingMembers()
    .map((member) => `<option value="${esc(member.id)}">${esc(member.name)}</option>`).join('');
  select.value = selected && Array.from(select.options).some((option) => option.value === selected) ? selected : '';
}

function openShoppingComposerFromChatMessage(messageId) {
  const message = chatMessages.find((m) => m && m.id === messageId);
  if (!chatMessageCanAddToShopping(message)) return;
  chatShoppingComposerSource = { sourceType: 'chat', sourceId: message.id };
  const text = document.getElementById('chat-shopping-text');
  const category = document.getElementById('chat-shopping-category');
  if (text) text.value = String(message.text || '').trim().slice(0, 200);
  if (category) category.value = 'other';
  populateChatShoppingAssigneeOptions('');
  openModal('chat-shopping-modal');
  if (text) {
    text.focus();
    text.select();
  }
}

async function handleChatShoppingSubmit(e) {
  e.preventDefault();
  const source = chatShoppingComposerSource;
  const textEl = document.getElementById('chat-shopping-text');
  const categoryEl = document.getElementById('chat-shopping-category');
  const assigneeEl = document.getElementById('chat-shopping-assignee');
  const text = textEl ? textEl.value.trim() : '';
  if (!source || !text) return;
  const payload = {
    text,
    category: categoryEl ? categoryEl.value : 'other',
    sourceType: source.sourceType,
    sourceId: source.sourceId,
  };
  if (!isKidSession() && assigneeEl && assigneeEl.value) payload.assigneeUserId = assigneeEl.value;
  try {
    const result = await window.auth.addShoppingItem(payload);
    closeModal('chat-shopping-modal');
    toast(result && result.existing ? 'That message is already on the shopping list.' : 'Added to the shopping list. 🛒');
  } catch (err) {
    toast(`❌ ${err.message || 'Could not add that item.'}`);
  }
}

// Prefills the add/edit modal from an existing event and switches saveEvent()
// into PATCH mode via editingEventId. Recurring edits apply to the whole
// series server-side, so surface a one-line hint rather than pretending this
// is a single-occurrence edit.
function openEditEventModal(ev) {
  editingEventId = ev.id;
  pendingDate = null;
  const startDate = ev.date || isoDate(new Date());
  document.getElementById('event-title').value    = ev.title || '';
  document.getElementById('event-date').value     = startDate;
  document.getElementById('event-time').value     = ev.time || '';
  document.getElementById('event-end-time').value = ev.endTime || '';
  const locEl = document.getElementById('event-location');
  if (locEl) locEl.value = ev.location || '';
  document.getElementById('event-notes').value    = ev.notes || '';
  document.getElementById('event-end-date').value = ev.endDate || '';
  document.getElementById('event-end-date').min    = startDate;
  document.getElementById('event-repeat').value    = ev.repeat || (ev.recurring ? 'weekly' : 'none');
  document.getElementById('event-repeat-until').value = ev.repeatUntil || '';
  const repeats = document.getElementById('event-repeat').value !== 'none';
  document.getElementById('event-repeat-until-group').style.display = repeats ? '' : 'none';
  const catRadio = document.querySelector(`input[name="cat"][value="${ev.category}"]`);
  if (catRadio) catRadio.checked = true;
  else document.querySelector('input[name="cat"][value="other"]').checked = true;
  populateEventAudienceOptions(ev.kidId || 'family');
  if (typeof populateEventDriverOptions === 'function') populateEventDriverOptions(ev.driverMemberId || '');
  setAddEventModalMode(true, repeats);
  openModal('add-event-modal');
}

function setAddEventModalMode(isEdit, isRecurring) {
  const titleEl = document.getElementById('add-event-modal-title');
  if (titleEl) titleEl.textContent = isEdit ? '✏️ Edit Event' : '✏️ Add New Event';
  const submitBtn = document.getElementById('add-event-submit-btn');
  if (submitBtn) submitBtn.textContent = isEdit ? 'Save Changes 💾' : 'Save Event 🎯';
  const hint = document.getElementById('edit-event-recurring-hint');
  if (hint) hint.style.display = (isEdit && isRecurring) ? '' : 'none';
}

function editCurrentEvent() {
  if (!activeEventId || !activeEventObj) return;
  closeModal('event-detail-modal');
  openEditEventModal(activeEventObj);
}

function onEventRepeatChange() {
  const repeats = document.getElementById('event-repeat').value !== 'none';
  document.getElementById('event-repeat-until-group').style.display = repeats ? '' : 'none';
  if (editingEventId) {
    const hint = document.getElementById('edit-event-recurring-hint');
    if (hint) hint.style.display = repeats ? '' : 'none';
  }
}

/* Manual events are server-synced family data (/api/calendar/events — the same
   store the iOS app reads/writes), so an event added here shows up on every
   device. The server posts the family-chat announcement on POST, so the web no
   longer sends its own (that would double-post). Account/family-scoped local
   storage is the offline mirror + pending-upload queue — see loadFamilyEvents(). */
async function saveEvent(e) {
  e.preventDefault();
  const scope = familyEventScope();
  if (!scope) return;
  const chatSource = chatEventComposerSource;
  const audience = document.getElementById('event-audience').value;
  const driverEl = document.getElementById('event-driver');
  const locationEl = document.getElementById('event-location');
  const isKid = typeof isKidSession === 'function' ? isKidSession() : false;
  const driverMemberId = (!isKid && driverEl) ? (driverEl.value || null) : null;
  const payload = {
    kidId:    audience === 'family' ? null : audience,
    title:    document.getElementById('event-title').value.trim(),
    date:     document.getElementById('event-date').value,
    time:     document.getElementById('event-time').value,
    endTime:  document.getElementById('event-end-time').value,
    location: locationEl ? locationEl.value.trim() : '',
    category: document.querySelector('input[name="cat"]:checked').value,
    notes:    document.getElementById('event-notes').value.trim(),
    endDate:  document.getElementById('event-end-date').value || null,
    repeat:   document.getElementById('event-repeat').value,
    repeatUntil: document.getElementById('event-repeat-until').value || null,
  };
  if (!isKid && driverEl) payload.driverMemberId = driverMemberId;
  if (chatSource) Object.assign(payload, chatSource);

  if (editingEventId) {
    const id = editingEventId;
    let updated;
    // Local-only (offline-queued) events have no server id to PATCH — just
    // update the mirror; the next loadFamilyEvents() upload picks it up.
    if (!String(id).startsWith('ev_')) {
      updated = Object.assign({ id }, payload);
    } else {
      try {
        updated = (await window.auth.updateCalendarEvent(id, payload)).event;
        if (familyEventScope() !== scope) return;
      } catch (err) {
        // 403 (not permitted) / 400 (validation) — surface and keep the modal open.
        toast(`❌ ${err.message || 'Could not update that event.'}`);
        return;
      }
    }
    saveEvents(getEvents().map((ev) => (ev.id === id ? Object.assign({}, ev, updated) : ev)));
    editingEventId = null;
    closeModal('add-event-modal');
    toast('Event updated ✏️');
    renderCalendar();
    if (typeof renderTodayScreen === 'function') renderTodayScreen();
    scheduleReminders();
    return;
  }

  let ev;
  try {
    const result = await window.auth.addCalendarEvent(payload);
    ev = result.event;
    toast(result.existing ? 'That message is already on the calendar.' : 'Event added! 🎯');
  } catch (err) {
    if (familyEventScope() !== scope) return;
    if (chatSource || (err && err.status)) { // chat conversions stay server-idempotent; don't queue them offline
      toast(`❌ ${err.message || 'Could not save that event.'}`);
      return;
    }
    // Offline: keep it locally (non-ev_ id) — the next loadFamilyEvents()
    // uploads it silently. The chat announcement is skipped in that case.
    ev = { id: uid(), ...payload };
    toast('Saved on this device — will sync when back online. 📴');
  }
  if (familyEventScope() !== scope) return;
  const localEvents = getEvents();
  const existingIndex = localEvents.findIndex((item) => item && item.id === ev.id);
  saveEvents(existingIndex >= 0
    ? localEvents.map((item, index) => index === existingIndex ? Object.assign({}, item, ev) : item)
    : localEvents.concat([ev]));
  closeModal('add-event-modal');
  renderCalendar();
  scheduleReminders();
}

/* Fetch the family's server events, then upload its own account-scoped
   offline-queued adds without a server id ('ev_' prefix). Uploads are silent — no chat
   flood — and dedup by date|time|title|kid so a re-run never duplicates.
   Queued back-to-back (bulk imports call this too) so runs never interleave. */
let famEventsSync = null;
function loadFamilyEvents() {
  const scope = familyEventScope();
  if (!scope) return Promise.resolve();
  const run = async () => {
    if (familyEventScope() !== scope) return;
    let serverEvents;
    try {
      serverEvents = await window.auth.getCalendarEvents();
    } catch (e) {
      return; // offline — keep rendering the localStorage mirror
    }
    if (familyEventScope() !== scope) return;
    const evKey = (ev) => `${ev.date}|${ev.time || ''}|${String(ev.title || '').trim().toLowerCase()}|${ev.kidId || ''}`;
    const seen = new Set(serverEvents.map(evKey));
    const pending = [];
    for (const ev of getEvents()) {
      if (familyEventScope() !== scope) return;
      if (String(ev.id).startsWith('ev_') || seen.has(evKey(ev))) continue;
      try {
        const res = await window.auth.addCalendarEvent({
          title: ev.title, date: ev.date, time: ev.time || '', endTime: ev.endTime || '',
          notes: ev.notes || '', category: ev.category, kidId: ev.kidId || null, silent: true,
          sourceType: ev.sourceType || undefined, sourceId: ev.sourceId || undefined,
        });
        if (familyEventScope() !== scope) return;
        serverEvents.push(res.event);
        seen.add(evKey(res.event));
      } catch (e) {
        if (familyEventScope() !== scope) return;
        if (e && e.status) continue; // server rejected it (e.g. bad legacy date) — drop, don't retry forever
        pending.push(ev); // network hiccup — keep locally, retried next load
      }
    }
    saveEvents(serverEvents.concat(pending));
    if (typeof isKidSession === 'function' && !isKidSession() && typeof loadCalendarGuesses === 'function') {
      loadCalendarGuesses().then(() => { if (typeof renderCalendar === 'function') renderCalendar(); }).catch(() => {});
    }
    renderCalendar();
    renderTodayScreen();
    scheduleReminders();
  };
  famEventsSync = (famEventsSync || Promise.resolve()).then(run, run);
  return famEventsSync;
}

function showDetail(id, occDate) {
  // School events live in server state (schoolEvents), not localStorage —
  // look there first via the normalized id shape ('school-<subId>-<uid>').
  // Recurring occurrences share their series' `id`, so match on occDate
  // (the occurrence's own date) too — otherwise two occurrences of the same
  // series would always resolve to whichever one getEvents() finds first.
  const ev = String(id).startsWith('school-')
    ? visibleEvents().find(e => e.id === id)
    : getEvents().find(e => e.id === id && (!occDate || (e.occurrenceDate || e.date) === occDate));
  if (!ev) return;
  activeEventId = id;
  activeEventObj = ev;
  activeEventRecurring = !!ev.recurring && ev.source !== 'school';

  const catLabel = { school:'🏫 School', sports:'⚽ Sports', arts:'🎨 Arts', social:'👫 Social', other:'⭐ Other' };
  const badge = document.getElementById('detail-badge');
  badge.textContent  = (ev.source === 'school' ? '🎓 ' : '') + (ev.isDeadline ? 'Deadline' : (catLabel[ev.category] || ev.category));
  badge.className    = `detail-category-badge chip-${ev.category}`;

  const srcBadge = document.getElementById('detail-source-badge');
  if (srcBadge) {
    if (ev.sourceLabel) {
      srcBadge.textContent = ev.sourceLabel;
      srcBadge.style.display = '';
    } else {
      srcBadge.style.display = 'none';
    }
  }
  const movedTag = document.getElementById('detail-moved-tag');
  if (movedTag) {
    if (ev.previousStart) {
      const text = formatMovedTag(ev.previousStart);
      movedTag.textContent = text;
      movedTag.title = text;
      movedTag.setAttribute('aria-label', text);
      movedTag.style.display = '';
    } else {
      movedTag.style.display = 'none';
    }
  }

  document.getElementById('detail-title').textContent = ev.title;
  document.getElementById('detail-date').textContent  = formatLong(parseIso(ev.date));
  document.getElementById('detail-time').textContent  = ev.time
    ? `${fmt12(ev.time)}${ev.endTime ? ' – ' + fmt12(ev.endTime) : ''}`
    : 'All day';
  const notesRow = document.getElementById('detail-notes-row');
  const notesParts = [ev.notes, ev.location ? `📍 ${ev.location}` : ''].filter(Boolean);
  if (notesParts.length) {
    document.getElementById('detail-notes').textContent = notesParts.join(' · ');
    notesRow.style.display = '';
  } else {
    notesRow.style.display = 'none';
  }

  // "Through <date>" (multi-day span) and "Repeats <cadence>" — manual events
  // only; school-feed recurrence is already surfaced via the lock hint below.
  const throughRow = document.getElementById('detail-through-row');
  if (ev.source !== 'school' && ev.endDate) {
    document.getElementById('detail-through').textContent = `Through ${formatLong(parseIso(ev.endDate))}`;
    throughRow.style.display = '';
  } else {
    throughRow.style.display = 'none';
  }
  const repeatRow = document.getElementById('detail-repeat-row');
  const rLabel = ev.source !== 'school' ? repeatLabel(ev) : '';
  if (rLabel) {
    document.getElementById('detail-repeat').textContent = rLabel;
    repeatRow.style.display = '';
  } else {
    repeatRow.style.display = 'none';
  }

  const driverRow = document.getElementById('detail-driver-row');
  const driverName = ev.driverName || (ev.driverMemberId && typeof resolveDriverNameFromCurrentFamily === 'function' ? resolveDriverNameFromCurrentFamily(ev.driverMemberId) : null);
  if (driverRow) {
    if (driverName) {
      document.getElementById('detail-driver').textContent = `Driving: ${driverName}`;
      driverRow.style.display = '';
    } else {
      driverRow.style.display = 'none';
    }
  }

  // School events are read-only for kids (synced from the school's calendar)
  // — hide edit/delete and show a lock hint instead. Parents can delete (hide)
  // a school event too; it stays hidden across future syncs. School events are
  // never editable (they're synced from the feed, not authored here).
  const editBtn = document.getElementById('btn-edit-event');
  const deleteBtn = document.getElementById('btn-delete-event');
  const lockHint = document.getElementById('detail-readonly-hint');
  if (ev.source === 'school') {
    editBtn.style.display = 'none';
    if (isKidSession()) {
      deleteBtn.style.display = 'none';
      if (lockHint) {
        lockHint.style.display = '';
        lockHint.textContent = `🔒 Synced from ${ev.feedLabel || 'the school calendar'} — read-only.` + (ev.recurring ? ' Repeats — showing the next occurrence.' : '');
      }
    } else {
      deleteBtn.style.display = '';
      if (lockHint) {
        lockHint.style.display = '';
        lockHint.textContent = `🎓 Synced from ${ev.feedLabel || 'the school calendar'}.` + (ev.recurring ? ' Repeats — showing the next occurrence.' : '') + ' Deleting hides it from Fam ETC only.';
      }
    }
  } else {
    // Manual events are family-shared on the server now. `canEdit` (creator-or-
    // parent, computed server-side) gates Edit + Delete together — kids can now
    // manage their OWN events, parents manage all, nobody else sees the buttons.
    // Offline local-only events (non-'ev_' id) were authored on this device and
    // have no canEdit from the server, so treat them as manageable.
    const localOnly = !String(ev.id).startsWith('ev_');
    const manageable = localOnly || !!ev.canEdit;
    editBtn.style.display = manageable ? '' : 'none';
    deleteBtn.style.display = manageable ? '' : 'none';
    if (lockHint) lockHint.style.display = 'none';
  }

  openModal('event-detail-modal');
}

async function deleteCurrentEvent() {
  if (!activeEventId) return;
  const scope = familyEventScope();
  const deletingId = activeEventId;
  if (String(activeEventId).startsWith('school-')) {
    if (isKidSession()) return;
    const ev = visibleEvents().find(e => e.id === activeEventId);
    if (!ev) return;
    try {
      await window.auth.hideSchoolEvent(ev.subscriptionId, ev.uid);
      if (familyEventScope() !== scope) return;
      schoolEvents = schoolEvents.filter(e => !(e.subscriptionId === ev.subscriptionId && e.uid === ev.uid));
      closeModal('event-detail-modal');
      renderCalendar();
      toast('School event removed 🎓');
      activeEventId = null;
      activeEventObj = null;
    } catch (err) {
      toast(`❌ ${err.message || 'Could not remove that event.'}`);
    }
    return;
  }
  // Deleting a recurring event removes the whole series server-side — confirm
  // that explicitly so a tap on one occurrence doesn't silently wipe them all.
  if (activeEventRecurring && !confirm('Delete this event and all its repeats?')) return;
  // Server-synced manual event ('ev_' id): delete on the server first so it
  // disappears everywhere (iOS too). Events without a server id are still
  // local-only (offline-queued) and just get dropped from the mirror.
  if (String(activeEventId).startsWith('ev_')) {
    try {
      await window.auth.deleteCalendarEvent(activeEventId);
      if (familyEventScope() !== scope) return;
    } catch (err) {
      toast(`❌ ${err.message || 'Could not delete that event.'}`);
      return;
    }
  }
  saveEvents(getEvents().filter(e => e.id !== deletingId));
  closeModal('event-detail-modal');
  renderCalendar();
  toast('Event deleted.');
  activeEventId = null;
  activeEventObj = null;
}

/* ============================================================
   UPLOAD / SCHEDULES
============================================================ */
function openUploadModal() {
  clearUpload();
  document.getElementById('schedule-name').value = '';
  openModal('upload-modal');
}

function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.add('dragover');
}

function handleDragLeave() {
  document.getElementById('upload-zone').classList.remove('dragover');
}

function handleDrop(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) processUpload(file);
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) processUpload(file);
}

function processUpload(file) {
  uploadedFile = file;
  if (!document.getElementById('schedule-name').value) {
    document.getElementById('schedule-name').value = file.name.replace(/\.[^.]+$/, '');
  }
  document.getElementById('preview-filename').textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;

  const reader = new FileReader();
  reader.onload = ev => {
    const content = document.getElementById('preview-content');
    if (file.type.startsWith('image/')) {
      content.innerHTML = `<img src="${ev.target.result}" alt="Schedule preview">`;
    } else if (file.type === 'application/pdf') {
      content.innerHTML = `<iframe src="${ev.target.result}" title="Schedule PDF"></iframe>`;
    } else {
      content.innerHTML = `<div style="padding:16px;color:var(--text-2)">Preview not available for this file type.</div>`;
    }
    document.getElementById('upload-preview').style.display = '';
    uploadedFile._dataUrl = ev.target.result;

    // Auto-parse — AI parsing runs server-side (POST /api/ai/parse), so it's
    // available whenever the user is signed in.
    document.getElementById('ai-parse-section').style.display = '';
    setParseStatus('⏳', 'Parsing schedule with AI…');
    parseScheduleWithAI();
  };
  reader.readAsDataURL(file);
}

function clearUpload() {
  uploadedFile = null;
  document.getElementById('upload-preview').style.display = 'none';
  document.getElementById('preview-content').innerHTML = '';
  document.getElementById('file-input').value = '';
  document.getElementById('ai-parse-section').style.display = 'none';
}

function saveSchedule() {
  if (!uploadedFile || !uploadedFile._dataUrl) { toast('Please select a file first!'); return; }
  const name = document.getElementById('schedule-name').value.trim() || uploadedFile.name;
  const schedules = getSchedules();
  schedules.push({
    id:         uid(),
    userId:     sessionUser.id,
    name,
    filename:   uploadedFile.name,
    type:       uploadedFile.type,
    data:       uploadedFile._dataUrl,
    uploadedAt: new Date().toISOString(),
  });
  saveSched(schedules);
  closeModal('upload-modal');
  renderUploads();
  toast('Schedule saved! 📚');
}

function renderUploads() {
  const list = document.getElementById('uploads-list');
  if (!list) return;
  const mine = getSchedules().filter(s => s.userId === sessionUser.id);
  const history = document.getElementById('uploads-history');
  if (history) history.hidden = !mine.length;
  list.innerHTML = mine.map(s =>
    `<div class="upload-item">
      <span>${s.type === 'application/pdf' ? '📄' : '🖼️'}</span>
      <span class="upload-item-name" onclick="viewSchedule('${s.id}')">${esc(s.name)}</span>
      <button class="upload-delete-btn" onclick="deleteSchedule('${s.id}')" title="Delete schedule">×</button>
    </div>`
  ).join('');
}

function deleteSchedule(id) {
  saveSched(getSchedules().filter(s => s.id !== id));
  renderUploads();
  toast('Schedule removed.');
}

function viewSchedule(id) {
  const s = getSchedules().find(x => x.id === id);
  if (!s) return;
  document.getElementById('view-schedule-title').textContent = `📋 ${s.name}`;
  const content = document.getElementById('view-schedule-content');
  if (s.type.startsWith('image/')) {
    content.innerHTML = `<img src="${s.data}" alt="${esc(s.name)}" style="width:100%;height:auto;display:block">`;
  } else {
    content.innerHTML = `<iframe src="${s.data}" title="${esc(s.name)}" style="width:100%;height:500px;border:none;display:block"></iframe>`;
  }
  openModal('view-schedule-modal');
}

/* ============================================================
   WIDGETS
============================================================ */
/* Daily 5 completion — once the day's word activity / brain teaser is
   answered, the interactive blocks leave the Today view for the rest of the
   day (the word, quote, and news stay). Per-user, per-local-day. */
function daily5DoneKey() {
  const d = new Date();
  const ymd = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  return `fam_daily5_done_${sessionUser ? sessionUser.id : 'anon'}_${ymd}`;
}
function markDaily5Done(part) {
  const s = load(daily5DoneKey()) || {};
  s[part] = true;
  save(daily5DoneKey(), s);
  applyDaily5Done();
  if (['news', 'puzzle', 'bt'].includes(part)) window.famChildProgress?.report(part, 'completed');
}
function applyDaily5Done() {
  const s = load(daily5DoneKey()) || {};
  if (typeof isKidSession === 'function' && isKidSession() && currentFamily) {
    const observed = todayRingData.get(todayRingDataKey(sessionUser.kidId,isoDate(new Date())))?.progress?.parts;
    ['news','quote','word','bt','puzzle'].forEach(key => { if (observed?.[key]?.status === 'completed') s[key] = true; });
  }
  s.challenge = !!(s.puzzle || s.bt);
  const parts = [['news', 'News reflection'], ['quote', 'Quote reflection'], ['word', 'Word activity'], ['challenge', 'Challenge']];
  const quest = document.getElementById('daily-quest-summary');
  if (quest) {
    quest.textContent = `News, Quote, Word & Challenge · ${parts.filter(([key]) => s[key]).length} of 4 complete`;
    quest.title = parts.map(([key, label]) => `${label}${s[key] ? ': done' : ': try it'}`).join(' · ');
  }
  // CSS shows a small check after a tab's label when it carries data-done.
  parts.forEach(([key]) => {
    const tab = document.getElementById(`daily5-tab-${key}`);
    if (!tab) return;
    if (s[key]) tab.setAttribute('data-done', 'true');
    else tab.removeAttribute('data-done');
  });
  // Brain teaser completion belongs to the separate challenge section.
  const bt = document.getElementById('widget-quiz');
  if (bt) bt.hidden = !!s.bt;
  const completed = document.getElementById('daily5-quiz-done');
  if (completed) completed.hidden = !s.bt;
  if (typeof renderTodayLearningRings === 'function') renderTodayLearningRings(s);
  if (typeof paintTodayKidCards === 'function') paintTodayKidCards();
}

function renderTodayLearningRings(done = load(daily5DoneKey()) || {}) {
  const ownProgress = typeof isKidSession === 'function' && isKidSession() && currentFamily ? todayRingData.get(todayRingDataKey(sessionUser.kidId,isoDate(new Date())))?.progress : null;
  ['news','quote','word','challenge'].forEach(key => {
    const target = document.getElementById('fr-learning-' + key);
    if (!target) return;
    const recorded = (key === 'challenge' ? ['puzzle','bt'] : [key]).map(part => ownProgress?.parts?.[part]?.status);
    const complete = (key === 'challenge' ? !!(done.bt || done.puzzle) : !!done[key]) || recorded.includes('completed');
    const started = !complete && recorded.includes('started');
    target.innerHTML = famRing({ size:44,stroke:6,key:`learning-${key}`,rings:[{ value:complete ? 1 : started ? .35 : 0,total:1,color:'var(--fr-d3)',radius:17 }],label:`${key}: ${complete ? 'Done' : started ? 'Started' : 'Not completed'}` });
    if (key === 'challenge') document.getElementById('fr-challenge-status').textContent = complete ? 'Done ✓' : 'Brain teaser & puzzle';
  });
}

// Daily 4 tabs preserve drafts. The separate challenge stays mounted.
// Selection is transient and resets on account/day changes.
const DAILY5_ACTIVITIES = ['news', 'quote', 'word'];
let daily5ActivityScope = '';
let daily5Activity = 'news';

function selectDaily5Activity(activity, focusTab = false) {
  if (!DAILY5_ACTIVITIES.includes(activity)) return;
  daily5Activity = activity;
  DAILY5_ACTIVITIES.forEach((key) => {
    const tab = document.getElementById(`daily5-tab-${key}`);
    const panel = document.getElementById(`daily5-panel-${key}`);
    const selected = key === activity;
    if (tab) {
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) tab.focus();
    }
    if (panel) panel.hidden = !selected;
  });
}

function initDaily5Tabs() {
  const scope = daily5DoneKey();
  if (daily5ActivityScope !== scope) {
    daily5ActivityScope = scope;
    daily5Activity = 'news';
  }
  selectDaily5Activity(daily5Activity);
  const tabs = document.getElementById('daily5-tabs');
  if (!tabs) return;
  tabs.onkeydown = (event) => {
    const index = DAILY5_ACTIVITIES.findIndex((key) => event.target.id === `daily5-tab-${key}`);
    if (index < 0) return;
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % DAILY5_ACTIVITIES.length;
    else if (event.key === 'ArrowLeft') next = (index + DAILY5_ACTIVITIES.length - 1) % DAILY5_ACTIVITIES.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = DAILY5_ACTIVITIES.length - 1;
    else return;
    event.preventDefault();
    selectDaily5Activity(DAILY5_ACTIVITIES[next], true);
  };
}

function applyWeeklyQuote(quote) {
  currentQuote = quote && quote.text && quote.author ? quote : null;
  document.getElementById('quote-text').textContent = currentQuote ? currentQuote.text : 'Quote unavailable. Retry the Word activity to reload this week’s edition.';
  document.getElementById('quote-author').textContent = currentQuote ? `— ${currentQuote.author}` : '';
  const theme = document.getElementById('quote-theme');
  if (theme) theme.textContent = currentQuote ? `This week: ${quote.theme}` : '';
  document.getElementById('quote-reflect-prompt').textContent = currentQuote ? `How could you practise ${quote.theme.toLowerCase()} today?` : 'What matters to you today?';
}

// Marks today's chip in the challenge region's day-schedule row and fills
// the matching .today-sr sentence for screen readers (the chips themselves
// are aria-hidden). Chip day membership lives in each chip's data-days
// attribute so this never needs to be kept in sync with a parallel list.
function markTodayChallengeChip() {
  const day = String(new Date().getDay()); // 0=Sun..6=Sat
  let name = '';
  document.querySelectorAll('#tab-today .challenge-chip').forEach((chip) => {
    const isToday = (chip.dataset.days || '').split(',').includes(day);
    chip.classList.toggle('is-today', isToday);
    if (isToday) name = (chip.textContent.split('·')[1] || '').trim();
  });
  const sr = document.getElementById('challenge-today-sr');
  if (sr) sr.textContent = name ? `Today: ${name}` : '';
}

function renderWidgets() {
  const now = new Date();
  const requestToken = ++newsRequestToken;
  renderNewsLoading();
  markTodayChallengeChip();

  // Quote and word share the server's Monday-based weekly edition.
  currentQuote = null;
  document.getElementById('quote-text').textContent = 'Loading this week’s quote…';
  document.getElementById('quote-author').textContent = '';
  const theme = document.getElementById('quote-theme');
  if (theme) theme.textContent = '';
  flipQuoteCard(false);
  document.getElementById('quote-reflect-text').value = '';

  // SAT Word
  renderSatActivity();
  loadWordBank();

  // Brain teaser (server-backed, day-ramped)
  loadBrainTeaser();
  loadDailyPuzzle(now);

  applyDaily5Done();
  return loadRecentNews(requestToken, now);
}

/* ============================================================
   DATE-BASED PUZZLE — daily Sudoku or crossword
============================================================ */
async function loadDailyPuzzle(now) {
  const card = document.getElementById('widget-puzzle');
  if (!card) return;
  const requestToken = ++puzzleRequestToken;
  const userId = sessionUser && sessionUser.id;
  currentDailyPuzzle = null;
  currentPuzzleProgressKey = null;
  const completionKey = daily5DoneKey();
  currentPuzzleCompletionKey = completionKey;
  card.hidden = false;
  const puzzlePanel = document.getElementById('daily5-panel-puzzle');
  if (puzzlePanel) puzzlePanel.hidden = false;
  const teaserPanel = document.getElementById('daily5-panel-quiz');
  if (teaserPanel) teaserPanel.hidden = true;
  document.getElementById('puzzle-grid-wrap').innerHTML = '';
  document.getElementById('puzzle-clues').innerHTML = '';
  document.getElementById('crossword-practice')?.remove();
  document.getElementById('puzzle-status').textContent = 'Loading today’s puzzle…';
  const retry = document.getElementById('puzzle-retry-btn');
  if (retry) retry.hidden = true;
  try {
    const result = await window.auth.getDailyPuzzle(isoDate(now || new Date()));
    if (requestToken !== puzzleRequestToken || userId !== (sessionUser && sessionUser.id) || completionKey !== daily5DoneKey()) return;
    if (!result || result.date !== isoDate(now || new Date())) throw new Error('Puzzle edition unavailable');
    const teaserPanel = document.getElementById('daily5-panel-quiz');
    const puzzlePanel = document.getElementById('daily5-panel-puzzle');
    if (teaserPanel) teaserPanel.hidden = result.type !== 'brainteaser';
    if (puzzlePanel) puzzlePanel.hidden = result.type === 'brainteaser';
    if (result.type === 'brainteaser') { document.getElementById('puzzle-status').textContent = ''; applyDaily5Done(); return; }
    if (!result.available) throw new Error(result.instructions || 'Puzzle unavailable');
    currentDailyPuzzle = result;
    // The complete board identity prevents restoring answers into a changed puzzle.
    currentPuzzleProgressKey = `fam_puzzle_${userId || 'anon'}_${result.date || isoDate(now || new Date())}_${JSON.stringify([result.type, result.sudoku, result.crossword, result.question, result.chart, result.mentalMath])}`;
    card.hidden = false;
    const title = document.getElementById('puzzle-title');
    const icon = document.getElementById('puzzle-icon');
    const instructions = document.getElementById('puzzle-instructions');
    if (title) title.textContent = result.title ? result.title.charAt(0).toUpperCase() + result.title.slice(1).toLowerCase() : "Today's puzzle";
    if (icon) icon.innerHTML = todayIcon(result.question ? 'target' : 'puzzle', 16);
    if (instructions) instructions.textContent = result.instructions || '';
    for (const id of ['puzzle-clear-btn', 'puzzle-check-btn']) {
      const button = document.getElementById(id);
      if (button) button.hidden = !!result.question;
    }
    renderMentalMath(result.mentalMath);
    if (result.question) { renderAcademicChallenge(result); return; }
    renderDailyPuzzle(result);
    const progress = load(currentPuzzleProgressKey);
    const inputs = Array.from(document.querySelectorAll('#puzzle-grid-wrap input[data-solution]'));
    if (progress && Array.isArray(progress.values) && progress.values.length === inputs.length) {
      inputs.forEach((input, index) => { input.value = String(progress.values[index] || '').slice(0, 1); });
      if (progress.solved) document.getElementById('puzzle-status').textContent = 'Puzzle complete — your answers are saved on this device.';
    }
    const grid = document.getElementById('puzzle-grid-wrap');
    grid.oninput = saveDailyPuzzleProgress;
    grid.onkeyup = saveDailyPuzzleProgress;
  } catch (e) {
    if (requestToken !== puzzleRequestToken || userId !== (sessionUser && sessionUser.id) || completionKey !== daily5DoneKey()) return;
    document.getElementById('puzzle-status').textContent = 'Could not load today’s puzzle. Try again.';
    if (retry) retry.hidden = false;
  }
}

function renderMentalMath(math) {
  const root = document.getElementById('puzzle-mental-math');
  if (!root) return;
  root.innerHTML = math ? `<section class="challenge-mental-math" aria-label="Mental math shortcut"><h3>${esc(math.title)}</h3><p>${esc(math.prompt)}</p><label>Your answer <input id="mental-math-answer" inputmode="decimal" autocomplete="off" oninput="resetMentalMath()"></label> <button type="button" class="today-mini-btn" onclick="checkMentalMath()">Check shortcut</button><p id="mental-math-feedback" role="status"></p></section>` : '';
  const progress = load(currentPuzzleProgressKey);
  if (math && progress?.mathAnswer) document.getElementById('mental-math-answer').value = progress.mathAnswer;
  if (math && progress?.mathSolved) document.getElementById('mental-math-feedback').textContent = `Correct. ${math.explanation}`;
}

function resetMentalMath() {
  if (!currentDailyPuzzle?.mentalMath || currentPuzzleCompletionKey !== daily5DoneKey()) return;
  const previous = load(currentPuzzleProgressKey) || {};
  save(currentPuzzleProgressKey, { ...previous, mathAnswer: document.getElementById('mental-math-answer').value, mathSolved: false, solved: false });
  document.getElementById('mental-math-feedback').textContent = '';
  const done = load(daily5DoneKey()) || {};
  delete done.puzzle;
  save(daily5DoneKey(), done);
  window.famChildProgress?.report('puzzle', 'started', { reset: true });
  applyDaily5Done();
}

function checkMentalMath() {
  if (!currentDailyPuzzle?.mentalMath || currentPuzzleCompletionKey !== daily5DoneKey()) return;
  const math = currentDailyPuzzle.mentalMath;
  const answer = document.getElementById('mental-math-answer').value.trim().replaceAll(',', '');
  const correct = answer !== '' && Number.isFinite(Number(answer)) && Number(answer) === Number(math.answer);
  if (!correct) resetMentalMath();
  const previous = load(currentPuzzleProgressKey) || {};
  save(currentPuzzleProgressKey, { ...previous, mathAnswer: answer, mathSolved: correct, solved: correct && !!previous.solved });
  document.getElementById('mental-math-feedback').textContent = `${correct ? 'Correct.' : 'Try this method, then try again.'} ${math.explanation}`;
  const inputs = Array.from(document.querySelectorAll('#puzzle-grid-wrap input[data-solution]'));
  if (correct && inputs.length && inputs.every(input => input.value)) checkDailyPuzzle();
}

function renderAcademicChallenge(result) {
  const status = document.getElementById('puzzle-status');
  if (status) status.textContent = '';
  const question = result.question;
  const chart = result.chart;
  const grid = document.getElementById('puzzle-grid-wrap');
  const max = chart ? Math.max(1, ...chart.values) : 1;
  const chartMarkup = chart ? `<table class="challenge-chart"><caption>${esc(chart.title)} (${esc(chart.unit)})</caption><tbody>${chart.labels.map((label, index) => `<tr><th scope="row">${esc(label)}</th><td><span class="challenge-bar-row"><span class="challenge-bar" role="img" aria-label="${esc(label)}: ${esc(chart.values[index])} ${esc(chart.unit)}"><span style="width:${Math.max(0, Math.min(100, chart.values[index] / max * 100))}%"></span></span><span class="challenge-bar-value">${esc(chart.values[index])}</span></span></td></tr>`).join('')}</tbody></table><p class="challenge-source"><a href="${esc(chart.source.url)}" target="_blank" rel="noopener noreferrer">${esc(chart.source.title)}</a> · ${esc(chart.source.publishedAt.slice(0, 10))}</p>` : '';
  const passageRepeatsSource = !!chart && String(question.passage || '').trim() === `Data reported by ${chart.source.title}.`;
  grid.innerHTML = `${chartMarkup}${question.passage && !passageRepeatsSource ? `<p class="challenge-passage">${esc(question.passage)}</p>` : ''}<h3 class="challenge-question">${esc(question.prompt)}</h3><div class="quiz-options challenge-options">${question.options.map((option, index) => `<button type="button" class="quiz-option" onclick="answerAcademicChallenge(${index})"><span class="challenge-opt-letter">${String.fromCharCode(65 + index)}.</span> ${esc(option)}</button>`).join('')}</div>${question.attribution ? `<p class="puzzle-instructions">${esc(question.attribution)}</p>` : ''}<div id="academic-feedback" role="status"></div>`;
  const progress = load(currentPuzzleProgressKey);
  if (Number.isInteger(progress?.choice)) answerAcademicChallenge(progress.choice, true);
}

function answerAcademicChallenge(choice, restoring = false) {
  if (!currentDailyPuzzle?.question || currentPuzzleCompletionKey !== daily5DoneKey()) return;
  const question = currentDailyPuzzle.question;
  if (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length) return;
  const correct = choice === question.answerIndex;
  const buttons = document.querySelectorAll('#puzzle-grid-wrap .quiz-option');
  buttons.forEach((button, index) => {
    button.disabled = correct;
    button.setAttribute('aria-pressed', String(index === choice));
    button.classList.toggle('correct', correct && index === choice);
    button.classList.toggle('wrong', !correct && index === choice);
  });
  document.getElementById('academic-feedback').innerHTML = `<p>${correct ? 'Correct — challenge complete.' : 'Not quite. Read the explanations and try again.'}</p>${question.explanations.map((explanation, index) => `<p class="challenge-explain"><strong>${String.fromCharCode(65 + index)}.</strong> ${esc(explanation)}</p>`).join('')}`;
  if (!restoring) {
    save(currentPuzzleProgressKey, { choice, solved: correct });
    if (correct) markDaily5Done('puzzle');
    else window.famChildProgress?.report('puzzle', 'started');
  }
}

function saveDailyPuzzleProgress(solved = false) {
  if (!currentPuzzleProgressKey || !currentDailyPuzzle || currentPuzzleCompletionKey !== daily5DoneKey()) return;
  const previous = load(currentPuzzleProgressKey) || {};
  const values = Array.from(document.querySelectorAll('#puzzle-grid-wrap input[data-solution]')).map((input) => input.value);
  const changed = JSON.stringify(values) !== JSON.stringify(previous.values || []);
  if (changed && solved !== true) {
    window.famChildProgress?.report('puzzle', 'started', { reset: true });
    document.getElementById('puzzle-status').textContent = '';
    const done = load(daily5DoneKey()) || {};
    if (done.puzzle) {
      delete done.puzzle;
      save(daily5DoneKey(), done);
      applyDaily5Done();
    }
  }
  save(currentPuzzleProgressKey, { ...previous, values, solved: solved === true || (!changed && !!previous.solved) });
}

function renderDailyPuzzle(result) {
  const grid = document.getElementById('puzzle-grid-wrap');
  const clues = document.getElementById('puzzle-clues');
  const status = document.getElementById('puzzle-status');
  if (!grid || !clues || !status) return;
  status.textContent = '';
  if (result.type === 'crossword' && result.crossword) {
    const crossword = result.crossword;
    const starts = new Map((crossword.entries || []).map((entry) => [`${entry.row},${entry.col}`, entry.number]));
    const cells = [];
    (crossword.solution || []).forEach((line, row) => {
      Array.from(line).forEach((letter, col) => {
        if (letter === '.') {
          cells.push('<span class="crossword-blank" aria-hidden="true"></span>');
        } else {
          const number = starts.get(`${row},${col}`);
          cells.push(`<label class="crossword-cell">${number ? `<span>${number}</span>` : ''}<input inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Crossword row ${row + 1}, column ${col + 1}" data-row="${row}" data-col="${col}" data-solution="${esc(letter)}"></label>`);
        }
      });
    });
    grid.innerHTML = `<div class="crossword-grid" style="--puzzle-cols:${Number(crossword.cols) || 1}">${cells.join('')}</div>`;
    clues.innerHTML = ['across', 'down'].map((direction) => {
      const entries = (crossword.entries || []).filter((entry) => entry.direction === direction);
      return entries.length ? `<section><h4>${direction}</h4>${entries.map((entry) => `<div class="crossword-clue-row"><button type="button" class="crossword-clue" data-entry-id="${Number(entry.number)}-${direction}" aria-label="${Number(entry.number)} ${direction}: ${esc(entry.clue)}"><strong>${Number(entry.number)}.</strong> ${esc(entry.clue)}</button><details class="crossword-hint"><summary aria-label="Hint for ${Number(entry.number)} ${direction}">Hint</summary><p>Starts with <strong>${esc(entry.answer?.[0] || '')}</strong> · ${String(entry.answer || '').length} letters</p><details><summary>Show answer</summary><p>${esc(entry.answer)}</p></details></details></div>${newsUrlIsHttps(entry.url) ? `<a class="news-link" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer">${esc(entry.source || 'Clue source')}</a>` : ''}`).join('')}</section>` : '';
    }).join('');
    renderCrosswordPractice(result.practiceWords, grid);
    wireCrosswordTyping(crossword, grid, clues);
  } else if (result.type === 'sudoku' && result.sudoku) {
    const sdk = result.sudoku;
    grid.innerHTML = `<div class="sudoku-grid">${Array.from(sdk.puzzle || '').map((value, index) => {
      const solution = Array.from(sdk.solution || '')[index] || '';
      const row = Math.floor(index / 9), col = index % 9;
      const classes = `${col === 2 || col === 5 ? ' box-right' : ''}${row === 2 || row === 5 ? ' box-bottom' : ''}`;
      return value !== '0'
        ? `<span class="sudoku-cell given${classes}">${esc(value)}</span>`
        : `<label class="sudoku-cell${classes}"><input maxlength="1" inputmode="numeric" autocomplete="off" aria-label="Sudoku row ${row + 1}, column ${col + 1}" data-solution="${esc(solution)}"></label>`;
    }).join('')}</div>`;
    clues.innerHTML = '';
  }
}

function renderCrosswordPractice(words, grid) {
  document.getElementById('crossword-practice')?.remove();
  if (!Array.isArray(words) || !words.length) return;
  const panel = document.createElement('details');
  panel.id = 'crossword-practice';
  panel.className = 'crossword-practice';
  panel.open = true;
  panel.innerHTML = `<summary>Warm up with this week’s words <span>${words.length} to revisit</span></summary><p>Read the meaning, try saying the word, then reveal it. Practise as many as you like before the crossword.</p><div class="crossword-practice-words">${words.map(item => `<article><small>${item.reason === 'missed' ? 'Missed this week' : 'Not practised this week'}</small><p>${esc(item.definition)}</p><details><summary>Reveal word</summary><strong>${esc(item.word)}</strong>${item.example ? `<p>${esc(item.example)}</p>` : ''}</details></article>`).join('')}</div>`;
  grid.before(panel);
}

function crosswordEntryCells(entry) {
  const rowStep = entry.direction === 'down' ? 1 : 0;
  const colStep = entry.direction === 'down' ? 0 : 1;
  return Array.from(String(entry.answer || '')).map((_, index) => ({
    row: Number(entry.row) + rowStep * index,
    col: Number(entry.col) + colStep * index,
  }));
}

function wireCrosswordTyping(crossword, grid, clues) {
  const entries = (crossword.entries || []).map((entry) => ({
    ...entry,
    id: `${Number(entry.number)}-${entry.direction}`,
    cells: crosswordEntryCells(entry),
  }));
  const inputs = new Map(Array.from(grid.querySelectorAll('input[data-row][data-col]')).map((input) => [
    `${input.dataset.row},${input.dataset.col}`,
    input,
  ]));
  let activeEntry = null;

  const contains = (entry, row, col) => entry && entry.cells.some((cell) => cell.row === row && cell.col === col);
  const entryForCell = (row, col) => {
    if (contains(activeEntry, row, col)) return activeEntry;
    return entries.find((entry) => entry.row === row && entry.col === col)
      || entries.find((entry) => contains(entry, row, col))
      || null;
  };
  const focusCell = (entry, index) => {
    const cell = entry?.cells[index];
    const input = cell && inputs.get(`${cell.row},${cell.col}`);
    if (input) input.focus();
  };
  const selectEntry = (entry, focusFirstBlank = false) => {
    activeEntry = entry;
    inputs.forEach((input) => input.classList.toggle('in-active-word', !!entry && contains(entry, Number(input.dataset.row), Number(input.dataset.col))));
    clues.querySelectorAll('.crossword-clue').forEach((button) => {
      const selected = button.dataset.entryId === entry?.id;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    if (focusFirstBlank && entry) {
      const firstBlank = entry.cells.findIndex((cell) => !inputs.get(`${cell.row},${cell.col}`)?.value);
      focusCell(entry, firstBlank >= 0 ? firstBlank : 0);
    }
  };

  clues.querySelectorAll('.crossword-clue').forEach((button) => {
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => selectEntry(entries.find((entry) => entry.id === button.dataset.entryId), true));
  });

  inputs.forEach((input) => {
    input.addEventListener('focus', () => {
      const row = Number(input.dataset.row), col = Number(input.dataset.col);
      selectEntry(entryForCell(row, col));
    });
    input.addEventListener('input', (event) => {
      const row = Number(input.dataset.row), col = Number(input.dataset.col);
      const entry = entryForCell(row, col);
      if (!entry) return;
      selectEntry(entry);
      const index = entry.cells.findIndex((cell) => cell.row === row && cell.col === col);
      const letters = Array.from(String(input.value || '').toUpperCase()).filter((letter) => /[A-Z]/.test(letter));
      input.classList.remove('right', 'wrong');
      if (event.inputType === 'insertFromPaste' && letters.length > 1) {
        letters.slice(0, entry.cells.length - index).forEach((letter, offset) => {
          const cell = entry.cells[index + offset];
          const target = inputs.get(`${cell.row},${cell.col}`);
          if (target) { target.value = letter; target.classList.remove('right', 'wrong'); }
        });
        focusCell(entry, Math.min(index + letters.length, entry.cells.length - 1));
      } else {
        input.value = letters.at(-1) || '';
        if (input.value && index < entry.cells.length - 1) focusCell(entry, index + 1);
      }
    });
    input.addEventListener('keydown', (event) => {
      const row = Number(input.dataset.row), col = Number(input.dataset.col);
      const entry = entryForCell(row, col);
      if (!entry) return;
      const index = entry.cells.findIndex((cell) => cell.row === row && cell.col === col);
      if (event.key === 'Backspace' && !input.value && index > 0) {
        event.preventDefault();
        const previous = entry.cells[index - 1];
        const target = inputs.get(`${previous.row},${previous.col}`);
        if (target) { target.value = ''; target.focus(); }
      }
    });
  });
}

function clearDailyPuzzle() {
  if (!currentDailyPuzzle || currentPuzzleCompletionKey !== daily5DoneKey()) return;
  window.famChildProgress?.report('puzzle', 'started', { reset: true });
  document.querySelectorAll('#puzzle-grid-wrap input').forEach((input) => { input.value = ''; input.classList.remove('right', 'wrong'); });
  const status = document.getElementById('puzzle-status');
  if (status) status.textContent = 'Board and today’s puzzle credit reset. Ready for a fresh try.';
  save(currentPuzzleProgressKey, { values: [], solved: false });
  const done = load(daily5DoneKey()) || {};
  delete done.puzzle;
  save(daily5DoneKey(), done);
  renderMentalMath(currentDailyPuzzle.mentalMath);
  applyDaily5Done();
}

function checkDailyPuzzle() {
  const inputs = Array.from(document.querySelectorAll('#puzzle-grid-wrap input[data-solution]'));
  if (!currentDailyPuzzle || currentPuzzleCompletionKey !== daily5DoneKey() || !inputs.length) return;
  let correct = 0;
  let unanswered = 0;
  inputs.forEach((input) => {
    const value = String(input.value || '').trim().toUpperCase();
    const expected = String(input.dataset.solution || '').toUpperCase();
    input.classList.remove('right', 'wrong');
    if (!value) unanswered++;
    else if (value === expected) { correct++; input.classList.add('right'); }
    else input.classList.add('wrong');
  });
  const status = document.getElementById('puzzle-status');
  if (!status) return;
  const mathComplete = !currentDailyPuzzle.mentalMath || !!load(currentPuzzleProgressKey)?.mathSolved;
  if (correct === inputs.length && mathComplete) { markDaily5Done('puzzle'); saveDailyPuzzleProgress(true); }
  if (correct === inputs.length && !mathComplete) {
    saveDailyPuzzleProgress(false);
    status.textContent = 'Sudoku correct! Complete the mental math shortcut above to finish today’s challenge.';
    return;
  }
  status.textContent = correct === inputs.length
    ? 'You did it — every answer is correct!'
    : unanswered
      ? `${unanswered} square${unanswered === 1 ? '' : 's'} still need an answer.`
      : `${correct} of ${inputs.length} squares are correct — take another look.`;
}

/* ============================================================
   BRAIN TEASER (server-backed — GET /api/brainteaser/today,
   POST /api/brainteaser/answer). Day-ramped question count (Mon1..Fri5,
   weekend 3), resurfacing previously-wrong questions with shuffled options.
   Falls back to the local QUIZ bank if the server route isn't reachable yet.
============================================================ */
let brainTeaserQuestions = []; // [{qid,q,options,answerIndex,resurfaced}]
let brainTeaserIndex     = 0;
let brainTeaserAnswered  = false;
let brainTeaserScope = null;
let brainTeaserRequest = 0;

async function loadBrainTeaser() {
  const scope = daily5DoneKey();
  const request = ++brainTeaserRequest;
  brainTeaserScope = null;
  try {
    const res = await window.auth.getBrainTeaserToday();
    if (request !== brainTeaserRequest || scope !== daily5DoneKey()) return;
    brainTeaserQuestions = (res && res.questions) || [];
  } catch (e) {
    if (request !== brainTeaserRequest || scope !== daily5DoneKey()) return;
    // Contract mismatch / route not up yet — fall back to the local bank so
    // the widget still works, using the same weekday ramp.
    const now = new Date();
    const day = now.getDay(); // 0=Sun..6=Sat
    const count = (day === 0 || day === 6) ? 3 : [0,1,2,3,4,5][day] || 1;
    const baseIdx = dayOfYear(now) % QUIZ.length;
    brainTeaserQuestions = [];
    for (let i = 0; i < count; i++) {
      const q = QUIZ[(baseIdx + i) % QUIZ.length];
      brainTeaserQuestions.push({ qid: `local_${(baseIdx + i) % QUIZ.length}`, q: q.q, options: q.opts, answerIndex: q.ans, resurfaced: false, _exp: q.exp });
    }
  }
  brainTeaserScope = scope;
  brainTeaserIndex = 0;
  renderBrainTeaser();
}

function renderBrainTeaser() {
  const progressEl = document.getElementById('bt-progress');
  const visualEl = document.getElementById('quiz-visual');
  if (visualEl) visualEl.innerHTML = '';
  const total = brainTeaserQuestions.length;
  if (!total) {
    document.getElementById('quiz-question').textContent = 'No brain teasers to show right now — check back tomorrow!';
    document.getElementById('quiz-options').innerHTML = '';
    document.getElementById('quiz-feedback').textContent = '';
    document.getElementById('btn-next-q').hidden = true;
    if (progressEl) progressEl.textContent = '';
    return;
  }
  brainTeaserAnswered = false;
  const q = brainTeaserQuestions[brainTeaserIndex];
  if (visualEl) visualEl.innerHTML = window.famPuzzleStudio?.visualMarkup(q.visual) || '';
  if (progressEl) progressEl.textContent = `${brainTeaserIndex + 1}/${total}`;
  document.getElementById('quiz-question').innerHTML =
    (q.resurfaced ? '<span class="fam-bt-hint">Seen before</span> ' : '') + esc(q.q);
  document.getElementById('quiz-options').innerHTML = q.options.map((opt, i) =>
    `<button class="quiz-opt" onclick="answerBrainTeaserQ(${i})">${esc(opt)}</button>`
  ).join('');
  document.getElementById('quiz-feedback').textContent = '';
  document.getElementById('quiz-feedback').className   = 'quiz-feedback';
  document.getElementById('btn-next-q').hidden = true;
}

async function answerBrainTeaserQ(chosen) {
  if (brainTeaserScope !== daily5DoneKey()) { loadBrainTeaser(); return; }
  if (brainTeaserAnswered || !brainTeaserQuestions[brainTeaserIndex]) return;
  window.famChildProgress?.report('bt', 'started');
  brainTeaserAnswered = true;
  const q = brainTeaserQuestions[brainTeaserIndex];
  const correct = chosen === q.answerIndex;
  const btns = document.querySelectorAll('#quiz-options .quiz-opt');
  btns.forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answerIndex) btn.classList.add('correct');
    else if (i === chosen) btn.classList.add('wrong');
  });

  const fb = document.getElementById('quiz-feedback');
  const exp = q.exp || q._exp || '';
  if (correct) {
    fb.textContent = `Correct. ${exp}`;
    fb.className   = 'quiz-feedback correct';
    incrementStreak();
  } else {
    fb.textContent = `Not quite. ${exp}`;
    fb.className   = 'quiz-feedback wrong';
  }
  document.getElementById('btn-next-q').hidden = false;

  if (!String(q.qid || '').startsWith('local_')) {
    try { await window.auth.answerBrainTeaser(q.qid, correct); } catch (e) { /* best effort */ }
  }
}

function nextQuestion() {
  if (brainTeaserScope !== daily5DoneKey()) { loadBrainTeaser(); return; }
  if (!brainTeaserAnswered || !brainTeaserQuestions.length) return;
  if (brainTeaserIndex < brainTeaserQuestions.length - 1) {
    brainTeaserIndex++;
    renderBrainTeaser();
  } else {
    document.getElementById('quiz-question').textContent = "That's today's brain teasers done — nice work!";
    document.getElementById('quiz-options').innerHTML = '';
    document.getElementById('quiz-feedback').textContent = '';
    document.getElementById('btn-next-q').hidden = true;
    const scope = brainTeaserScope;
    setTimeout(() => { if (scope === brainTeaserScope && scope === daily5DoneKey()) markDaily5Done('bt'); }, 1500);
  }
}

/* ============================================================
   STREAK
============================================================ */
function setStreakDisplays(count) {
  ['streak-count', 'daily5-streak-count'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = count;
  });
  // Today shows "Start a streak" instead of a zero-day count.
  document.querySelector('#tab-today .daily5-streak')?.classList.toggle('is-zero', !Number(count));
}

function renderStreak() {
  const key    = `fam_streak_${sessionUser.id}`;
  const streak = load(key) || { count: 0, last: '' };
  setStreakDisplays(streak.count);
}

function incrementStreak() {
  const key    = `fam_streak_${sessionUser.id}`;
  const today  = isoDate(new Date());
  const streak = load(key) || { count: 0, last: '' };
  if (streak.last === today) return; // already answered today
  const yesterday = isoDate(new Date(Date.now() - 86400000));
  streak.count = (streak.last === yesterday) ? streak.count + 1 : 1;
  streak.last  = today;
  save(key, streak);
  setStreakDisplays(streak.count);
}

/* ============================================================
   AI SCHEDULE PARSING (server-side proxy — POST /api/ai/parse)
============================================================ */

let parsedEvents = [];

function guessCategory(subject) {
  const s = (subject || '').toLowerCase();
  if (/\bpe\b|sport|soccer|football|basketball|swim|gym|athletics|hockey|tennis/.test(s)) return 'sports';
  if (/\bdance\b/.test(s)) return 'sports';
  if (/\bart\b|music|drama|theatre|theater|choir|band|orchestra|dance/.test(s)) return 'arts';
  return 'school';
}

function getNextMonday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay(); // 0=Sun, 1=Mon…
  const daysUntilMon = dow === 0 ? 1 : dow === 1 ? 0 : 8 - dow;
  d.setDate(d.getDate() + daysUntilMon);
  return d;
}

let pdfJsLoadingPromise = null;
function loadPdfJs() {
  if (typeof pdfjsLib !== 'undefined') return Promise.resolve(pdfjsLib);
  if (pdfJsLoadingPromise) return pdfJsLoadingPromise;
  pdfJsLoadingPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/js/vendor/pdfjs/pdf.min.js';
    s.onload = () => {
      if (typeof pdfjsLib !== 'undefined') {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdfjs/pdf.worker.min.js';
        resolve(pdfjsLib);
      } else {
        pdfJsLoadingPromise = null;
        reject(new Error('PDF.js failed to initialize.'));
      }
    };
    s.onerror = () => {
      pdfJsLoadingPromise = null;
      reject(new Error('Could not load PDF.js library.'));
    };
    document.head.appendChild(s);
  });
  return pdfJsLoadingPromise;
}

async function renderPdfToBase64(file) {
  await loadPdfJs();
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/vendor/pdfjs/pdf.worker.min.js';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const pdf  = await pdfjsLib.getDocument({ data: new Uint8Array(e.target.result) }).promise;
        const page = await pdf.getPage(1);
        const vp   = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width  = vp.width;
        canvas.height = vp.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        const dataUrl = canvas.toDataURL('image/png');
        resolve({ base64: dataUrl.split(',')[1], mediaType: 'image/png' });
      } catch (err) { reject(err); }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

function setParseStatus(icon, text) {
  const spinner = document.getElementById('ai-spinner');
  const label   = document.getElementById('ai-status-text');
  if (spinner) spinner.textContent = icon;
  if (label)   label.textContent   = text;
}

async function parseScheduleWithAI() {
  try {
    let base64, mediaType;

    if (uploadedFile.type === 'application/pdf') {
      const result = await renderPdfToBase64(uploadedFile);
      base64    = result.base64;
      mediaType = result.mediaType;
    } else {
      const dataUrl = uploadedFile._dataUrl;
      base64    = dataUrl.split(',')[1];
      mediaType = dataUrl.split(',')[0].match(/:(.*?);/)[1];
      // Anthropic only supports jpeg, png, gif, webp
      if (!['image/jpeg','image/png','image/gif','image/webp'].includes(mediaType)) {
        throw new Error('Unsupported image type. Please use JPG or PNG.');
      }
    }

    const { items: events } = await window.auth.parseWithAI('schedule', mediaType, base64);
    if (!Array.isArray(events) || events.length === 0) throw new Error('No events found in the schedule image.');

    setParseStatus('✅', `Found ${events.length} classes — review below`);
    openParseReview(events);

  } catch (err) {
    setParseStatus('❌', `Parse failed: ${err.message}`);
    toast(`❌ ${err.message}`);
    console.error(err);
  }
}

function openParseReview(events) {
  parsedEvents = events;

  // Default to next Monday
  document.getElementById('parse-week-date').value = isoDate(getNextMonday());
  document.getElementById('parse-repeat').value    = '1';

  renderParseTable(events);
  updateParseSummary();
  closeModal('upload-modal');
  openModal('parse-modal');
}

function renderParseTable(events) {
  const tbody = document.getElementById('parse-tbody');
  tbody.innerHTML = events.map((ev, i) => {
    const cat = guessCategory(ev.subject);
    const teacherRoom = [ev.teacher, ev.room].filter(Boolean);
    return `<tr>
      <td><input type="checkbox" class="parse-check" data-i="${i}" checked onchange="updateParseSummary()"></td>
      <td style="font-weight:700;white-space:nowrap">${esc(ev.day || '')}</td>
      <td class="parse-subject">${esc(ev.subject || '')}</td>
      <td><input type="time" class="parse-time" value="${ev.startTime || ''}" data-i="${i}" data-f="startTime" onchange="updateParsedEvent(${i},'startTime',this.value)"></td>
      <td><input type="time" class="parse-time" value="${ev.endTime   || ''}" data-i="${i}" data-f="endTime"   onchange="updateParsedEvent(${i},'endTime',this.value)"></td>
      <td class="parse-teacher">
        ${teacherRoom.length ? esc(teacherRoom[0]) : ''}
        ${ev.room ? `<span class="parse-room">${esc(ev.room)}</span>` : ''}
      </td>
      <td>
        <select onchange="updateParsedEvent(${i},'category',this.value)">
          <option value="school" ${cat==='school'?'selected':''}>🏫 School</option>
          <option value="sports" ${cat==='sports'?'selected':''}>⚽ Sports</option>
          <option value="arts"   ${cat==='arts'  ?'selected':''}>🎨 Arts</option>
          <option value="social" ${cat==='social'?'selected':''}>👫 Social</option>
          <option value="other"  ${cat==='other' ?'selected':''}>⭐ Other</option>
        </select>
      </td>
    </tr>`;
  }).join('');

  // Init category on each event
  events.forEach((ev, i) => { parsedEvents[i].category = guessCategory(ev.subject); });
}

function updateParsedEvent(i, field, value) {
  parsedEvents[i][field] = value;
}

function toggleAllParsed(checked) {
  document.querySelectorAll('.parse-check').forEach(cb => {
    cb.checked = checked;
    cb.closest('tr').classList.toggle('unchecked', !checked);
  });
  updateParseSummary();
}

function updateParseSummary() {
  const checked  = document.querySelectorAll('.parse-check:checked').length;
  const total    = parsedEvents.length;
  const weeks    = parseInt(document.getElementById('parse-repeat')?.value) || 1;
  const added    = checked * weeks;
  const summary  = document.getElementById('parse-summary');
  if (summary) summary.textContent = `${checked} of ${total} classes selected · ${weeks} week(s) · ${added} total events will be added`;
}

function applyParsedSchedule() {
  const weekStr = document.getElementById('parse-week-date').value;
  const weeks   = parseInt(document.getElementById('parse-repeat').value) || 1;
  if (!weekStr) { toast('Please choose a start date.'); return; }

  const monday = mondayOf(parseIso(weekStr));
  const DAY_OFF = { Monday:0, Tuesday:1, Wednesday:2, Thursday:3, Friday:4, Saturday:5, Sunday:6 };

  // Read which rows are checked + grab current category values from dropdowns
  const rows     = document.querySelectorAll('#parse-tbody tr');
  const selected = [];
  rows.forEach((row, i) => {
    if (!row.querySelector('.parse-check')?.checked) return;
    const ev = { ...parsedEvents[i] };
    selected.push(ev);
  });

  if (!selected.length) { toast('No classes selected.'); return; }

  const events = getEvents();
  let added = 0;

  for (let w = 0; w < weeks; w++) {
    const wMon = new Date(+monday + w * 7 * 86400000);
    selected.forEach(ev => {
      const off  = DAY_OFF[ev.day] ?? 0;
      const date = new Date(+wMon + off * 86400000);
      const notes = [ev.teacher, ev.room].filter(Boolean).join(' · ');
      events.push({
        id:       uid(),
        userId:   sessionUser.id,
        kidId:    activeKidId || null,
        title:    ev.subject,
        date:     isoDate(date),
        time:     ev.startTime  || '',
        endTime:  ev.endTime    || '',
        category: ev.category   || guessCategory(ev.subject),
        notes,
      });
      added++;
    });
  }

  saveEvents(events);
  loadFamilyEvents(); // push the new local events to the server (silent — no chat flood)
  closeModal('parse-modal');
  renderCalendar();
  toast(`✅ Added ${added} events to your calendar!`);
}

/* ============================================================
   MODALS
============================================================ */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'add-event-modal') chatEventComposerSource = null;
  if (id === 'chat-shopping-modal') chatShoppingComposerSource = null;
}

function closeModalOnBg(e, id) {
  if (e.target.id === id) closeModal(id);
}

/* ============================================================
   CHAT
   Poll-based (GET /api/chat/messages?since=) rather than WebSocket for this
   scaffold — see lib/chat.js. Chat lives on the dashboard (Calendar tab),
   not a separate tab — polling runs while the dashboard is the active panel
   and stops the moment the user switches to another tab (Homework/Goals/
   Activities/Settings), so it doesn't poll needlessly in the background.
   Parent-only controls (delete/flag) are still backend-enforced
   (requireParent) — the UI just doesn't offer delete to a kid session.
============================================================ */
function kidColorFor(kidProfileId) {
  const kids = (currentFamily && currentFamily.kids) || [];
  const idx = kids.findIndex((k) => k.id === kidProfileId);
  if (idx < 0) return null;
  if (/^#[0-9a-f]{6}$/i.test(kids[idx].color)) return kids[idx].color;
  return ['var(--c-teal)', 'var(--c-amber)', 'var(--c-violet)'][Math.min(idx, 2)];
}

function chatSenderName(msg) {
  if (msg.senderType === 'agent') return msg.senderName || 'Cuety';
  if (msg.senderType === 'kid') {
    const kids = (currentFamily && currentFamily.kids) || [];
    const k = kids.find((x) => x.id === msg.senderId);
    return k ? k.name : 'Kid';
  }
  if (currentFamily && currentFamily.parents) {
    const p = currentFamily.parents.find((x) => x.id === msg.senderId);
    if (p && p.name) return p.name;
  }
  if (sessionUser && msg.senderId === sessionUser.id) return sessionUser.name || 'You';
  return 'Parent';
}

function isOwnMessage(msg) {
  if (!sessionUser) return false;
  if (isKidSession()) return msg.senderType === 'kid' && msg.senderId === sessionUser.kidId;
  return msg.senderType === 'parent' && msg.senderId === sessionUser.id;
}

function chatSenderColor(msg) {
  if (msg.senderType === 'kid') return kidColorFor(msg.senderId) || 'var(--accent)';
  return isOwnMessage(msg) ? 'var(--c-blue)' : 'var(--accent)';
}

function chatMessageIsFamilyRoom(msg) {
  if (!msg) return false;
  if (msg.roomId && msg.roomId !== 'family') return false;
  if (msg.scopeId && msg.scopeId !== 'family') return false;
  return !(msg.familyId && String(msg.familyId).startsWith('trip:'));
}

function chatMessageCanReviewMealPlan(msg) {
  return !isKidSession() && !!(msg && msg.id != null && !msg.deleted &&
    msg.senderType === 'agent' && msg.senderId === 'hermes' &&
    msg.card && msg.card.type === 'meal-plan-draft' &&
    chatMessageIsFamilyRoom(msg));
}

function renderMealPlanReviewAction(msg) {
  if (!chatMessageCanReviewMealPlan(msg)) return '';
  const messageId = todayActionIdArg(msg.id);
  return `<div class="chat-msg-card chat-meal-plan-draft-card">
    <span class="chat-card-icon" aria-hidden="true">🍽️</span>
    <div class="chat-card-body">
      <div class="chat-card-label">Meal plan ready</div>
      <div class="chat-card-summary">Cuety prepared a menu for your family.</div>
      <button type="button" class="btn-primary" style="margin-top:8px" onclick="openMealPlanReviewFromChatMessage('${messageId}')" aria-controls="meal-plan-review-modal">Review &amp; add to Meals</button>
    </div>
  </div>`;
}

function renderChatCard(card, senderName) {
  if (!card || !card.type || card.type === 'meal-plan-draft') return '';
  if (card.type === 'news') {
    let url;
    try { url = new URL(card.url); } catch (_) { return ''; }
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return `<a class="chat-msg-card chat-news-card" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">
      <span class="chat-card-icon" aria-hidden="true">📰</span>
      <span class="chat-card-body"><span class="chat-card-label">${esc(card.source || url.hostname)}</span>
      <span class="chat-card-title">${esc(card.title || 'Read this story')}</span>
      <span class="chat-news-open">Read article ↗</span></span>
    </a>`;
  }
  const mealCard = card.type === 'menu' || card.type === 'meal' || card.sourceType === 'meal';
  const eventCard = card.type === 'event';
  const icon = mealCard ? '🍽️' : card.type === 'homework' ? '📚' : card.type === 'event' ? '📅' : '🔗';
  const label = mealCard ? 'Meals' : card.type === 'homework' ? 'Homework' : card.type === 'event' ? 'Event' : esc(card.type);
  const mealSummary = mealCard ? [
    famMealCardCount(card.prepCount) !== null ? 'Prep ' + famMealCardCount(card.prepCount) : '',
    famMealCardCount(card.pendingShoppingCount) !== null ? 'Shopping ' + famMealCardCount(card.pendingShoppingCount) + ' pending' : '',
    famMealCardCount(card.lowPantryCount) !== null ? 'Pantry low/out ' + famMealCardCount(card.lowPantryCount) : '',
  ].filter(Boolean).join(' · ') : '';
  const mealLink = mealCard ? '<a href="/meals" class="btn-link" style="font-size:11px">Open Meals →</a>' : '';
  const eventAttribution = eventCard && senderName ? `<div class="chat-card-attribution">Added by ${esc(senderName)}</div>` : '';
  return `<div class="chat-msg-card">
    <span class="chat-card-icon">${icon}</span>
    <div class="chat-card-body">
      ${!eventCard ? `<div class="chat-card-label">${label}</div>` : ''}
      ${card.title ? `<div class="chat-card-title">${esc(card.title)}</div>` : ''}
      ${eventAttribution}
      ${mealSummary ? `<div class="chat-card-summary">${esc(mealSummary)}</div>` : ''}
      ${mealLink}
    </div>
  </div>`;
}

function scrollChatToBottom() {
  const el = document.getElementById('chat-messages');
  if (el) el.scrollTop = el.scrollHeight;
}

function chatMessageHasAddableText(msg) {
  return !!(msg && msg.id != null && !msg.deleted &&
    typeof msg.text === 'string' && msg.text.trim());
}

function chatMessageCanAddToToday(msg) {
  return !isKidSession() && chatMessageHasAddableText(msg) &&
    !(msg.card && msg.card.type === 'event');
}

function chatMessageCanAddToCalendar(msg) {
  return chatMessageHasAddableText(msg) &&
    (!msg.roomId || msg.roomId === 'family') &&
    !(msg.familyId && String(msg.familyId).startsWith('trip:')) &&
    !msg.card;
}

function todayActionTitleFromChatMessage(text) {
  return String(text == null ? '' : text).slice(0, 200);
}

function todayActionSourcePayload(source) {
  if (!source) return {};
  return { sourceType: source.sourceType, sourceId: source.sourceId };
}

function chatAddTodayTipStorageKey() {
  const userId = sessionUser && sessionUser.id ? String(sessionUser.id) : 'anon';
  return `fam_chat_add_today_tip_${encodeURIComponent(userId)}`;
}

function chatAddTodayTipShouldShow() {
  const userId = sessionUser && sessionUser.id ? String(sessionUser.id) : 'anon';
  if (chatAddTodayTipShownForUser === userId) return false;
  try {
    if (localStorage.getItem(chatAddTodayTipStorageKey()) === '1') {
      chatAddTodayTipShownForUser = userId;
      return false;
    }
    localStorage.setItem(chatAddTodayTipStorageKey(), '1');
  } catch (e) { /* first-use guidance remains session-only when storage is unavailable */ }
  chatAddTodayTipShownForUser = userId;
  return true;
}

function mealPlanReviewDateInputValue(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function mealPlanReviewDateModeFromMessage(msg) {
  const text = msg && typeof msg.text === 'string' ? msg.text : '';
  const modes = new Set();
  text.split(/\r?\n/).forEach((line) => {
    if (!/^\s{0,3}#{1,6}\s+/.test(line) || !/\bmeal\s+plan\b/i.test(line)) return;
    const hasToday = /\btoday(?:['’]s)?\b/i.test(line);
    const hasTomorrow = /\btomorrow(?:['’]s)?\b/i.test(line);
    if (hasToday === hasTomorrow) return;
    modes.add(hasToday ? 'today' : 'tomorrow');
  });
  return modes.size === 1 ? Array.from(modes)[0] : 'weekly';
}

function nextMealPlanReviewMonday(now) {
  let d = now instanceof Date ? new Date(now.getTime()) : new Date(now || Date.now());
  if (Number.isNaN(d.getTime())) d = new Date();
  const daysUntilMonday = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + daysUntilMonday);
  return mealPlanReviewDateInputValue(d);
}

function mealPlanReviewDefaultDate(dateMode, now) {
  let d = now instanceof Date ? new Date(now.getTime()) : new Date(now || Date.now());
  if (Number.isNaN(d.getTime())) d = new Date();
  if (dateMode === 'tomorrow') d.setDate(d.getDate() + 1);
  if (dateMode === 'today' || dateMode === 'tomorrow') return mealPlanReviewDateInputValue(d);
  return nextMealPlanReviewMonday(d);
}

function mealPlanReviewDateLabel(value) {
  const raw = value == null ? '' : String(value);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (!Number.isNaN(d.getTime()) && d.getFullYear() === Number(match[1]) &&
        d.getMonth() === Number(match[2]) - 1 && d.getDate() === Number(match[3])) {
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
  }
  return raw || 'Date not specified';
}

function mealPlanReviewIsSingleDay(dateMode) {
  return dateMode === 'today' || dateMode === 'tomorrow';
}

function mealPlanReviewIsValidDate(value) {
  const raw = String(value || '');
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return !Number.isNaN(d.getTime()) && d.getFullYear() === Number(match[1]) &&
    d.getMonth() === Number(match[2]) - 1 && d.getDate() === Number(match[3]);
}

function mealPlanReviewIsMonday(value) {
  if (!mealPlanReviewIsValidDate(value)) return false;
  const raw = String(value || '');
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return d.getDay() === 1;
}

function mealPlanReviewItems(preview) {
  return preview && Array.isArray(preview.items) ? preview.items : [];
}

function mealPlanReviewConflicts(preview) {
  return preview && Array.isArray(preview.conflicts) ? preview.conflicts : [];
}

function mealPlanReviewBlocked(preview) {
  return preview && Array.isArray(preview.blocked) ? preview.blocked : [];
}

function mealPlanReviewSafeItems(preview) {
  const blockedKeys = new Set(mealPlanReviewBlocked(preview)
    .filter((item) => item && item.key != null)
    .map((item) => String(item.key)));
  return mealPlanReviewItems(preview).filter((item) => !blockedKeys.has(String(item && item.key)));
}

function mealPlanReviewCanConfirm(state) {
  const preview = state && state.preview;
  return !!(state && preview && state.status === 'ready' && !state.imported &&
    preview.imported !== true && mealPlanReviewSafeItems(preview).length > 0 &&
    (mealPlanReviewConflicts(preview).length === 0 || state.replaceExisting === true));
}

function mealPlanReviewResultCount(value) {
  if (Array.isArray(value)) return value.length;
  return value === true ? 1 : 0;
}

function mealPlanReviewSuccessMessage(result) {
  const imported = mealPlanReviewResultCount(result && result.importedEntries);
  const alreadyImported = result && result.existing === true;
  const existing = alreadyImported ? 0 : mealPlanReviewResultCount(result && result.existing);
  const blocked = mealPlanReviewResultCount(result && result.blocked);
  let message;
  if (alreadyImported) {
    message = 'This meal plan was already in Meals.';
  } else if (imported && existing) {
    message = `Added ${imported} ${imported === 1 ? 'meal' : 'meals'} to Meals; ${existing} ${existing === 1 ? 'was' : 'were'} already there.`;
  } else if (imported) {
    message = `Added ${imported} ${imported === 1 ? 'meal' : 'meals'} to Meals.`;
  } else if (existing) {
    message = `Those ${existing === 1 ? 'meal' : 'meals'} were already in Meals.`;
  } else {
    message = 'Meal plan import finished. Open Meals to review it.';
  }
  if (blocked) message += ` ${blocked} ${blocked === 1 ? 'item was' : 'items were'} blocked by the server.`;
  return `✅ ${message} Open Meals to see the plan.`;
}

function renderMealPlanReviewEntries(items) {
  const groups = new Map();
  items.forEach((item) => {
    const date = item && item.date != null ? String(item.date) : '';
    if (!groups.has(date)) groups.set(date, []);
    groups.get(date).push(item || {});
  });
  return Array.from(groups.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, entries]) => `<section aria-labelledby="meal-plan-review-day-${esc(date)}" style="margin-top:14px">
      <h4 id="meal-plan-review-day-${esc(date)}" style="margin:0 0 6px;font-size:14px">${esc(mealPlanReviewDateLabel(date))}</h4>
      <ul style="margin:0;padding-left:20px">${entries
        .slice()
        .sort((a, b) => String(a.slot || '').localeCompare(String(b.slot || '')))
        .map((item) => `<li style="margin:4px 0"><strong>${esc(item.slot || 'Meal')}</strong>: ${esc(item.title || 'Untitled meal')}</li>`)
        .join('')}</ul>
    </section>`)
    .join('');
}

function renderMealPlanReviewIssues(title, items, detail) {
  if (!items.length) return '';
  return `<section aria-labelledby="meal-plan-review-${title.toLowerCase().replace(/[^a-z]+/g, '-')}-heading" style="margin-top:16px">
    <h4 id="meal-plan-review-${title.toLowerCase().replace(/[^a-z]+/g, '-')}-heading" style="margin:0 0 6px;font-size:14px">${esc(title)} (${items.length})</h4>
    <ul style="margin:0;padding-left:20px">${items.map((item) => detail(item)).join('')}</ul>
  </section>`;
}

function renderMealPlanReviewContent(preview, dateMode) {
  if (!preview) return '<p class="text-muted">Loading the meal-plan preview…</p>';
  const items = mealPlanReviewSafeItems(preview);
  const conflicts = mealPlanReviewConflicts(preview);
  const blocked = mealPlanReviewBlocked(preview);
  const imported = preview.imported === true;
  const planScope = mealPlanReviewIsSingleDay(dateMode) ? 'this single-day plan' : 'this week';
  const safeSummary = imported
    ? `${items.length} ${items.length === 1 ? 'meal is' : 'meals are'} already in Meals.`
    : items.length === 1 ? '1 meal can be added.' : `${items.length} meals can be added.`;
  const content = [`<div class="parse-summary" role="status">${esc(safeSummary)}</div>`];

  if (items.length) {
    content.push(`<h4 style="margin:16px 0 0;font-size:14px">Meals by day</h4>${renderMealPlanReviewEntries(items)}`);
  } else if (!imported) {
    content.push(`<p class="text-muted" style="margin:14px 0 0">No safe meals are available to add for ${planScope}.</p>`);
  }
  if (blocked.length) {
    content.push(renderMealPlanReviewIssues('Blocked', blocked, (item) => `<li style="margin:4px 0"><strong>${esc(item.title || 'Meal')}</strong> — ${esc(item.slot || 'slot')}<br><span class="text-muted">${esc(item.reason || 'The server cannot add this item.')}</span></li>`));
  }
  if (conflicts.length) {
    content.push(renderMealPlanReviewIssues('Conflicts', conflicts, (item) => `<li style="margin:4px 0"><strong>${esc(item.title || 'Meal')}</strong> — ${esc(item.date || 'date')}, ${esc(item.slot || 'slot')}<br><span class="text-muted">Existing: ${esc(item.existingTitle || 'Meal already in this slot.')}</span></li>`));
  }
  if (imported) {
    content.push('<p class="text-muted" style="margin:16px 0 0">This draft has already been added to Meals.</p>');
  }
  return content.join('');
}

function mealPlanReviewDialogIsOpen() {
  return !!(mealPlanReviewDialog && mealPlanReviewDialog.classList.contains('open'));
}

function ensureMealPlanReviewDialog() {
  if (mealPlanReviewDialog && document.body.contains(mealPlanReviewDialog)) return mealPlanReviewDialog;
  const existing = document.getElementById('meal-plan-review-modal');
  if (existing) {
    mealPlanReviewDialog = existing;
    return existing;
  }

  const overlay = document.createElement('div');
  overlay.id = 'meal-plan-review-modal';
  overlay.className = 'modal-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `<div class="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="meal-plan-review-title" aria-describedby="meal-plan-review-status">
    <div class="modal-header">
      <h3 id="meal-plan-review-title">🍽️ Review meal plan</h3>
      <button type="button" class="modal-close meal-plan-review-close" aria-label="Close meal plan review">×</button>
    </div>
    <div class="form-group">
      <label for="meal-plan-review-start-date">Week starting Monday</label>
      <input type="date" id="meal-plan-review-start-date" autocomplete="off">
      <p class="text-muted" style="margin:5px 0 0">Choose the Monday for this meal plan. Changing it refreshes the preview.</p>
    </div>
    <div id="meal-plan-review-status" role="status" aria-live="polite" class="text-muted" style="min-height:20px;margin:12px 0"></div>
    <div id="meal-plan-review-error" role="alert" aria-live="assertive" style="display:none;margin:10px 0;color:var(--danger)"></div>
    <div id="meal-plan-review-content"></div>
    <div id="meal-plan-review-replace-group" class="form-group" style="margin-top:16px;display:none">
      <label for="meal-plan-review-replace"><input type="checkbox" id="meal-plan-review-replace"> Replace meals already in these slots</label>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn-secondary meal-plan-review-cancel">Cancel</button>
      <button type="button" class="btn-primary meal-plan-review-confirm">Add safe meals to Meals</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
  mealPlanReviewDialog = overlay;

  overlay.querySelector('.meal-plan-review-close').addEventListener('click', closeMealPlanReviewDialog);
  overlay.querySelector('.meal-plan-review-cancel').addEventListener('click', closeMealPlanReviewDialog);
  overlay.querySelector('.meal-plan-review-confirm').addEventListener('click', confirmMealPlanReviewImport);
  overlay.querySelector('#meal-plan-review-start-date').addEventListener('change', (event) => {
    handleMealPlanReviewDateChange(event.target.value);
  });
  overlay.querySelector('#meal-plan-review-replace').addEventListener('change', (event) => {
    if (!mealPlanReviewState) return;
    mealPlanReviewState.replaceExisting = event.target.checked;
    renderMealPlanReviewDialog();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeMealPlanReviewDialog();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mealPlanReviewDialogIsOpen()) closeMealPlanReviewDialog();
  });
  return overlay;
}

function renderMealPlanReviewDialog() {
  if (!mealPlanReviewDialog || !mealPlanReviewState) return;
  const state = mealPlanReviewState;
  const preview = state.preview;
  const status = mealPlanReviewDialog.querySelector('#meal-plan-review-status');
  const error = mealPlanReviewDialog.querySelector('#meal-plan-review-error');
  const content = mealPlanReviewDialog.querySelector('#meal-plan-review-content');
  const dateInput = mealPlanReviewDialog.querySelector('#meal-plan-review-start-date');
  const replaceGroup = mealPlanReviewDialog.querySelector('#meal-plan-review-replace-group');
  const replaceInput = mealPlanReviewDialog.querySelector('#meal-plan-review-replace');
  const confirm = mealPlanReviewDialog.querySelector('.meal-plan-review-confirm');
  const conflictCount = mealPlanReviewConflicts(preview).length;
  const singleDay = mealPlanReviewIsSingleDay(state.dateMode);
  const dateLabel = mealPlanReviewDialog.querySelector('label[for="meal-plan-review-start-date"]');
  const dateHelper = dateInput.nextElementSibling;

  if (dateLabel) dateLabel.textContent = singleDay ? 'Meal date' : 'Week starting Monday';
  if (dateHelper) dateHelper.textContent = singleDay
    ? 'Choose the date for this single-day meal plan. Changing it refreshes the preview.'
    : 'Choose the Monday for this meal plan. Changing it refreshes the preview.';
  dateInput.value = state.startDate || '';
  dateInput.disabled = state.status === 'importing';
  replaceInput.checked = state.replaceExisting === true;
  replaceGroup.style.display = conflictCount && !state.imported ? '' : 'none';
  replaceInput.disabled = !conflictCount || state.status === 'loading' || state.status === 'importing' || state.imported === true || (preview && preview.imported === true);
  content.innerHTML = renderMealPlanReviewContent(preview, state.dateMode);

  if (state.status === 'loading') status.textContent = singleDay
    ? 'Loading preview for the single-day meal date…'
    : 'Loading preview for the week starting Monday…';
  else if (state.status === 'importing') status.textContent = 'Adding meals to Meals…';
  else if (state.status === 'error') status.textContent = 'Preview or import needs attention.';
  else if (state.imported || (preview && preview.imported === true)) status.textContent = 'This meal plan is already in Meals.';
  else if (preview) {
    const safeCount = mealPlanReviewSafeItems(preview).length;
    const previewScope = singleDay ? 'single-day preview' : 'preview';
    status.textContent = `${safeCount} safe meal${safeCount === 1 ? '' : 's'} in the ${previewScope} for ${mealPlanReviewDateLabel(state.startDate)}.`;
  }
  else status.textContent = '';

  error.textContent = state.error || '';
  error.style.display = state.error ? '' : 'none';
  confirm.disabled = !mealPlanReviewCanConfirm(state);
  confirm.textContent = state.status === 'importing' ? 'Adding…' : state.imported || (preview && preview.imported === true) ? 'Already in Meals' : 'Add safe meals to Meals';
}

function mealPlanReviewRequestIsCurrent(token, messageId, startDate) {
  return !!(mealPlanReviewDialogIsOpen() && mealPlanReviewState &&
    mealPlanReviewState.requestToken === token && mealPlanReviewRequestToken === token &&
    mealPlanReviewState.messageId === String(messageId) && mealPlanReviewState.startDate === startDate);
}

function requestMealPlanReviewPreview() {
  const state = mealPlanReviewState;
  if (!state) return;
  const messageId = state.messageId;
  const startDate = state.startDate;
  const token = ++mealPlanReviewRequestToken;
  state.requestToken = token;
  state.status = 'loading';
  state.preview = null;
  state.imported = false;
  state.error = '';
  renderMealPlanReviewDialog();

  const previewFn = window.auth && window.auth.previewMealPlanChatImport;
  if (typeof previewFn !== 'function') {
    state.status = 'error';
    state.error = 'Meal-plan preview is not available yet.';
    renderMealPlanReviewDialog();
    return;
  }
  Promise.resolve(previewFn(messageId, startDate)).then((preview) => {
    if (!mealPlanReviewRequestIsCurrent(token, messageId, startDate)) return;
    state.preview = preview || {};
    state.imported = state.preview.imported === true;
    state.status = 'ready';
    state.error = '';
    renderMealPlanReviewDialog();
  }).catch((err) => {
    if (!mealPlanReviewRequestIsCurrent(token, messageId, startDate)) return;
    state.status = 'error';
    state.error = (err && err.message) || 'Could not preview this meal plan.';
    renderMealPlanReviewDialog();
  });
}

function handleMealPlanReviewDateChange(value) {
  if (!mealPlanReviewState) return;
  const singleDay = mealPlanReviewIsSingleDay(mealPlanReviewState.dateMode);
  let invalidMessage = '';
  if (!singleDay) {
    if (!mealPlanReviewIsMonday(value)) invalidMessage = 'Choose a Monday for the week start.';
  } else if (!mealPlanReviewIsValidDate(value)) {
    invalidMessage = 'Choose a valid date for this single-day meal plan.';
  }
  if (invalidMessage) {
    mealPlanReviewRequestToken++;
    mealPlanReviewState.requestToken = mealPlanReviewRequestToken;
    mealPlanReviewState.startDate = String(value || '');
    mealPlanReviewState.status = 'error';
    mealPlanReviewState.error = invalidMessage;
    mealPlanReviewState.preview = null;
    mealPlanReviewState.replaceExisting = false;
    renderMealPlanReviewDialog();
    return;
  }
  mealPlanReviewState.startDate = String(value);
  mealPlanReviewState.replaceExisting = false;
  requestMealPlanReviewPreview();
}

function closeMealPlanReviewDialog() {
  if (!mealPlanReviewDialog) return;
  const returnFocus = mealPlanReviewState && mealPlanReviewState.returnFocus;
  mealPlanReviewRequestToken++;
  closeModal('meal-plan-review-modal');
  mealPlanReviewDialog.setAttribute('aria-hidden', 'true');
  if (returnFocus && typeof returnFocus.focus === 'function' && document.contains(returnFocus)) returnFocus.focus();
}

function openMealPlanReviewFromChatMessage(messageId) {
  if (isKidSession()) return;
  const message = chatMessages.find((item) => item && String(item.id) === String(messageId));
  if (!chatMessageCanReviewMealPlan(message)) return;
  const dialog = ensureMealPlanReviewDialog();
  const dateMode = mealPlanReviewDateModeFromMessage(message);
  mealPlanReviewRequestToken++;
  mealPlanReviewState = {
    messageId: String(message.id),
    dateMode,
    startDate: mealPlanReviewDefaultDate(dateMode),
    preview: null,
    imported: false,
    replaceExisting: false,
    status: 'loading',
    error: '',
    returnFocus: document.activeElement,
    requestToken: mealPlanReviewRequestToken,
  };
  openModal('meal-plan-review-modal');
  dialog.setAttribute('aria-hidden', 'false');
  renderMealPlanReviewDialog();
  const closeButton = dialog.querySelector('.meal-plan-review-close');
  if (closeButton && typeof closeButton.focus === 'function') closeButton.focus();
  requestMealPlanReviewPreview();
}

function confirmMealPlanReviewImport() {
  const state = mealPlanReviewState;
  if (!mealPlanReviewCanConfirm(state)) return;
  const importFn = window.auth && window.auth.importMealPlanChat;
  if (typeof importFn !== 'function') {
    state.status = 'error';
    state.error = 'Meal-plan import is not available yet.';
    renderMealPlanReviewDialog();
    return;
  }

  const messageId = state.messageId;
  const startDate = state.startDate;
  const replaceExisting = state.replaceExisting === true;
  const token = ++mealPlanReviewRequestToken;
  state.requestToken = token;
  state.status = 'importing';
  state.error = '';
  renderMealPlanReviewDialog();
  Promise.resolve(importFn(messageId, startDate, replaceExisting)).then((result) => {
    if (!mealPlanReviewRequestIsCurrent(token, messageId, startDate)) return;
    const blocked = mealPlanReviewResultCount(result && result.blocked);
    const imported = mealPlanReviewResultCount(result && result.importedEntries);
    const existing = mealPlanReviewResultCount(result && result.existing);
    if (!imported && !existing && blocked) {
      state.status = 'ready';
      state.error = `${blocked} ${blocked === 1 ? 'meal was' : 'meals were'} blocked by the server; nothing was added.`;
      state.preview = Object.assign({}, state.preview, { blocked: (result && result.blocked) || [] });
      renderMealPlanReviewDialog();
      return;
    }
    state.imported = true;
    state.status = 'success';
    closeMealPlanReviewDialog();
    toast(mealPlanReviewSuccessMessage(result));
  }).catch((err) => {
    if (!mealPlanReviewRequestIsCurrent(token, messageId, startDate)) return;
    state.status = 'error';
    state.error = (err && err.message) || 'Could not add this meal plan.';
    renderMealPlanReviewDialog();
  });
}

function renderChatMessages() {
  if (typeof window !== 'undefined' && window.FamChat && typeof window.FamChat.renderMessages === 'function') {
    window.FamChat.renderMessages();
    return;
  }
  // Cuety is showing in #chat-messages right now — keep chatMessages/cursors
  // current (mergeChatMessages already ran, and lights the Family dot for new
  // messages) but don't touch the DOM. Family behaviour below this guard is
  // untouched when Family is the active room (including in isolated tests
  // that extract this function without the chatActiveRoom global).
  if (typeof chatActiveRoom !== 'undefined' && chatActiveRoom !== 'family') return;
  const el = document.getElementById('chat-messages');
  if (!el) return;
  const wasAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  const seenBy = typeof chatSeenByLine === 'function' ? chatSeenByLine() : null;

  const rows = chatMessages.map((m) => {
    if (m.deleted) {
      return `<div data-chat-id="${esc(m.id)}" class="chat-msg chat-msg-deleted"><span class="chat-msg-deleted-text">Message deleted</span></div>`;
    }
    const own = isOwnMessage(m);
    const color = chatSenderColor(m);
    const time = m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
    const pinBtn = (!m.deleted && m.text) ? `<button class="chat-msg-ctrl" onclick="handlePinChatMessage('${m.id}')" title="Pin to notes">📌</button>` : '';
    const showAddToTodayTip = chatMessageCanAddToToday(m) && chatAddTodayTipShouldShow();
    const addToTodayBtn = chatMessageCanAddToToday(m)
      ? `<span class="chat-msg-add-action-wrap"><button type="button" class="chat-msg-ctrl chat-msg-add-action" onclick="openTodayActionComposerFromChatMessage('${todayActionIdArg(m.id)}')" aria-controls="today-action-composer" aria-label="Add message to Today" title="Add message to Today"${showAddToTodayTip ? ' aria-describedby="chat-add-today-tip"' : ''}>⊕</button>${showAddToTodayTip ? '<span id="chat-add-today-tip" class="chat-add-today-tip" role="tooltip">Turn this message into a Today action</span>' : ''}</span>`
      : '';
    const addToCalendarBtn = chatMessageCanAddToCalendar(m)
      ? `<span class="chat-msg-add-action-wrap"><button type="button" class="chat-msg-ctrl chat-msg-add-action" onclick="openAddEventModalFromChatMessage('${todayActionIdArg(m.id)}')" aria-controls="add-event-modal" aria-label="Add message to Calendar" title="Add message to Calendar">📅</button></span>`
      : '';
    const addToShoppingBtn = chatMessageCanAddToShopping(m)
      ? `<span class="chat-msg-add-action-wrap"><button type="button" class="chat-msg-ctrl chat-msg-add-action" onclick="openShoppingComposerFromChatMessage('${todayActionIdArg(m.id)}')" aria-controls="chat-shopping-modal" aria-label="Add message to Shopping" title="Add message to Shopping">🛒</button></span>`
      : '';
    const controls = !isKidSession() ? `
      <div class="chat-msg-controls">
        ${pinBtn}
        <button class="chat-msg-ctrl" onclick="handleDeleteChatMessage('${m.id}')" title="Delete message" aria-label="Delete message">${todayIcon('trash', 14)}</button>
      </div>` : `
      <div class="chat-msg-controls">
        ${pinBtn}
      </div>`;
    return `<div data-chat-id="${esc(m.id)}" class="chat-msg ${own ? 'chat-msg-own' : 'chat-msg-other'}${m.senderType === 'kid' ? ' chat-msg-kid' : ''}">
      ${m.senderType === 'kid' ? kidAvatarMarkup(m.senderId) : `<span class="chat-person-avatar" style="--avatar-color:${color}" aria-hidden="true">${m.senderType === 'agent' ? '✦' : esc(chatSenderName(m).trim().slice(0, 1).toUpperCase())}</span>`}
      ${!own ? `<div class="chat-msg-sender" style="color:${color}">${esc(chatSenderName(m))}${m.senderType === 'agent' ? ' <span class="fr-helper-tag">HELPER</span>' : ''}</div>` : ''}
      <div class="chat-msg-bubble" style="--sender-color:${color}">
        ${m.card?.type === 'news' ? renderChatCard(m.card, chatSenderName(m)) : ''}
        ${m.text ? `<div class="chat-msg-text">${linkifyChatText(m.text)}</div>` : ''}
        ${renderChatMedia(m.media)}
        ${m.card?.type !== 'news' ? renderChatCard(m.card, chatSenderName(m)) : ''}
        ${renderMealPlanReviewAction(m)}
      </div>
      ${typeof renderChatReactions === 'function' ? renderChatReactions(m) : ''}
      <div class="chat-msg-meta">
        <span class="chat-msg-time">${time}</span>
        ${addToTodayBtn}
        ${addToCalendarBtn}
        ${addToShoppingBtn}
        ${controls}
      </div>
      ${seenBy && seenBy.messageId === m.id ? `<div class="chat-msg-seen" aria-label="${esc(seenBy.text)}">${esc(seenBy.text)}</div>` : ''}
    </div>`;
  });

  // Keep unchanged media, focus and selection alive when a new message arrives.
  const existing = new Map(Array.from(el.children).map(node => [node.dataset.chatId, node]));
  const retained = new Set();
  const initial = !el.querySelector('[data-chat-id]');
  rows.forEach((markup, index) => {
    let row = existing.get(chatMessages[index].id);
    if (!row || row._famChatMarkup !== markup) {
      const template = document.createElement('template');
      template.innerHTML = markup;
      const replacement = template.content.firstElementChild;
      replacement._famChatMarkup = markup;
      if (row) row.replaceWith(replacement);
      else if (!initial) replacement.classList.add('chat-msg-arriving');
      row = replacement;
    }
    retained.add(row);
    if (el.children[index] !== row) el.insertBefore(row, el.children[index] || null);
  });
  Array.from(el.children).forEach(row => { if (!retained.has(row)) row.remove(); });
  if (!rows.length) el.innerHTML = '<p class="text-muted chat-empty">Your family’s little corner. Say hi! 👋</p>';

  if (wasAtBottom) el.scrollTop = el.scrollHeight;
  updateChatUnreadBadge();
}

// Reactions: a fixed set of eight, stored by key on the server.
const CHAT_REACTIONS = [['thumbsup', '👍'], ['heart', '❤️'], ['laugh', '😂'], ['wow', '😮'], ['sad', '😢'], ['pray', '🙏'], ['fire', '🔥'], ['party', '🎉']];

function renderChatReactions(m) {
  if (m.deleted || m.senderType === 'agent') return '';
  const me = sessionUser?.id;
  const chips = (m.reactions || []).map((r) => {
    const emoji = (CHAT_REACTIONS.find(([key]) => key === r.key) || [])[1];
    if (!emoji || !r.userIds?.length) return '';
    const mine = r.userIds.includes(me);
    const who = (r.names || []).join(', ');
    return `<button type="button" class="chat-reaction${mine ? ' chat-reaction-mine' : ''}" data-reaction="${r.key}" onclick="handleChatReaction('${todayActionIdArg(m.id)}','${r.key}')" title="${esc(who)}" aria-label="${esc(`${emoji} ${r.userIds.length}${who ? ' — ' + who : ''}`)}" aria-pressed="${mine}"><span class="chat-reaction-emoji">${emoji}</span>${r.userIds.length > 1 ? `<span class="chat-reaction-count">${r.userIds.length}</span>` : ''}</button>`;
  }).join('');
  const tray = CHAT_REACTIONS.map(([key, emoji]) =>
    `<button type="button" class="chat-react-pick" onclick="handleChatReaction('${todayActionIdArg(m.id)}','${key}')" aria-label="React ${emoji}">${emoji}</button>`).join('');
  return `<div class="chat-reactions">${chips}<span class="chat-react-add-wrap"><button type="button" class="chat-react-add" onclick="toggleChatReactTray(this)" aria-label="Add reaction" aria-expanded="false" title="React">☺︎+</button><span class="chat-react-tray" role="group" aria-label="Reactions">${tray}</span></span></div>`;
}

function toggleChatReactTray(button) {
  const open = !button.parentElement.classList.contains('open');
  document.querySelectorAll('.chat-react-add-wrap.open').forEach((el) => {
    el.classList.remove('open');
    el.querySelector('.chat-react-add')?.setAttribute('aria-expanded', 'false');
  });
  if (open) { button.parentElement.classList.add('open'); button.setAttribute('aria-expanded', 'true'); }
}

async function handleChatReaction(id, key) {
  document.querySelectorAll('.chat-react-add-wrap.open').forEach((el) => el.classList.remove('open'));
  try {
    const res = await window.auth.reactToChatMessage(id, key);
    if (res && res.message) mergeChatMessages([res.message]);
    const chip = document.querySelector(`[data-chat-id="${CSS.escape(id)}"] .chat-reaction[data-reaction="${key}"]`);
    if (chip) { chip.classList.remove('chat-reaction-pop'); void chip.offsetWidth; chip.classList.add('chat-reaction-pop'); }
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

// Read receipts: "Seen by Dad, Arya" under this user's most recent message,
// listing everyone else whose read mark has reached it.
function chatSeenByLine() {
  let own = null;
  for (let i = chatMessages.length - 1; i >= 0; i--) {
    if (!chatMessages[i].deleted && isOwnMessage(chatMessages[i])) { own = chatMessages[i]; break; }
  }
  if (!own) return null;
  const names = chatReads
    .filter((r) => r.userId !== sessionUser?.id && r.messageCreatedAt && r.messageCreatedAt >= own.createdAt)
    .map((r) => (r.name || 'Someone').trim().split(/\s+/)[0]);
  if (!names.length) return null;
  return { messageId: own.id, text: 'Seen by ' + names.join(', ') };
}

function applyChatReads(reads) {
  const next = Array.isArray(reads) ? reads : [];
  if (JSON.stringify(next) === JSON.stringify(chatReads)) return;
  chatReads = next;
  renderChatMessages();
}

// Report the newest message as read while the family room is actually on
// screen. The server keeps the furthest mark, so a repeat or race is harmless.
function maybeMarkChatRead() {
  if (document.hidden || chatActiveRoom !== 'family') return;
  const dock = document.getElementById('chat-dock');
  if (!dock || dock.hidden || (dock.classList.contains('chat-collapsed') && !dock.classList.contains('chat-force-open'))) return;
  const latest = chatMessages[chatMessages.length - 1];
  if (!latest || latest.id === chatReadPosted || !window.auth?.markChatRead) return;
  chatReadPosted = latest.id;
  window.auth.markChatRead(latest.id).catch(() => { if (chatReadPosted === latest.id) chatReadPosted = null; });
}

async function loadChatMessages() {
  const userId = sessionUser?.id;
  const familyId = currentFamily?.id;
  const previousIDs = new Set(chatMessages.map(m => m.id));
  try {
    const msgs = await window.auth.getMessages();
    if (sessionUser?.id !== userId || currentFamily?.id !== familyId) return;
    const concurrent = chatMessages.filter(m => !previousIDs.has(m.id));
    chatMessages = [];
    chatReadPosted = null;
    chatLastAt = null;
    chatLastId = null;
    mergeChatMessages([...msgs, ...concurrent.filter(m => !msgs.some(fresh => fresh.id === m.id))]);
    if (!chatMessages.length) renderChatMessages();
    if (!previousIDs.size) scrollChatToBottom();
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

// Merge a batch of fetched messages into chatMessages by id: a poll can
// return an update to an already-seen message (e.g. deleted/flagged in
// place), not just brand-new ones.
function mergeChatMessages(msgs) {
  if (!msgs.length) return;
  const byId = new Map(chatMessages.map((m) => [m.id, m]));
  let changed = false;
  for (const m of msgs) {
    if (JSON.stringify(byId.get(m.id)) !== JSON.stringify(m)) { byId.set(m.id, m); changed = true; }
  }
  if (!changed) return;
  // Loads reset the cursor first, so only a merge on top of known history is news.
  const isNews = chatLastId != null;
  chatMessages = Array.from(byId.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  chatLastAt = chatMessages[chatMessages.length - 1].createdAt;
  chatLastId = chatMessages[chatMessages.length - 1].id;
  if (isNews && typeof chatActiveRoom !== 'undefined' && chatActiveRoom !== 'family') { chatRoomDot.family = true; renderChatRoomTabs(); }
  renderChatMessages();
}

// One-shot immediate fetch (not long-polling) — used for the "just sent a
// message" fallback and by the realtime nudge. Callers that want to keep
// receiving new messages continuously should rely on the long-poll loop
// (startChatPolling), not repeated calls to this.
async function pollChatMessages() {
  const userId = sessionUser?.id;
  const familyId = currentFamily?.id;
  try {
    const msgs = await window.auth.getMessages(chatLastAt);
    if (sessionUser?.id !== userId || currentFamily?.id !== familyId) return;
    mergeChatMessages(msgs);
  } catch (err) { /* transient poll failures shouldn't spam toasts */ }
}

// Long-poll loop: hold a GET open (server-side wait, up to CHAT_LONGPOLL_WAIT_S)
// until a new message exists, render it, and immediately re-request — this
// replaces the old fixed 2s setInterval with near-instant delivery and far
// fewer idle requests. Paused entirely while the tab is hidden.
async function chatLongPollFetch(afterId = chatLastId) {
  const qs = `?afterId=${encodeURIComponent(afterId || '')}&wait=1`;
  chatPollAbort = new AbortController();
  const res = await fetch('/api/chat/messages' + qs, { credentials: 'same-origin', signal: chatPollAbort.signal });
  if (!res.ok) throw new Error(`poll failed (${res.status})`);
  const data = await res.json().catch(() => null);
  window.auth?.emitChatReads?.(data);
  // Reactions edit older messages; they arrive beside, not inside, `messages`.
  if (data && Array.isArray(data.updated) && data.updated.length) mergeChatMessages(data.updated);
  return (data && data.messages) || [];
}

// Both visibility waits and retry delays end when their receive loop stops.
function chatReceivePause(signal, milliseconds) {
  return new Promise(resolve => {
    let timer;
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      document.removeEventListener('visibilitychange', onVisible);
      resolve();
    };
    const onVisible = () => { if (!document.hidden) finish(); };
    if (signal.aborted) return resolve();
    signal.addEventListener('abort', finish, { once: true });
    if (milliseconds !== undefined) timer = setTimeout(finish, milliseconds);
    else {
      document.addEventListener('visibilitychange', onVisible);
      onVisible();
    }
  });
}

async function chatLongPollLoop(lifetime) {
  let backoffIdx = 0;
  let cursor = chatLastId; // sends may update the display, never the receive cursor
  let reconciledAt = Date.now();
  while (chatPollTimer === lifetime && !lifetime.signal.aborted) {
    if (document.hidden) { await chatReceivePause(lifetime.signal); continue; }
    const started = Date.now();
    const previousId = cursor;
    try {
      if (Date.now() - reconciledAt >= 60000) {
        reconciledAt = Date.now();
        await reconcileChatSnapshot(lifetime);
        if (chatPollTimer !== lifetime || lifetime.signal.aborted) break;
      }
      const msgs = await chatLongPollFetch(cursor);
      if (chatPollTimer !== lifetime || lifetime.signal.aborted) break;
      mergeChatMessages(msgs);
      cursor = msgs.length ? msgs[msgs.length - 1].id : cursor;
      backoffIdx = 0;
      // A proxy or waiter cap may answer immediately without new messages.
      // Back off only in that case; real messages immediately rearm the listener.
      if (cursor === previousId && Date.now() - started < 1000) {
        await chatReceivePause(lifetime.signal, 1000 - (Date.now() - started));
      }
    } catch (err) {
      if (chatPollTimer !== lifetime || lifetime.signal.aborted) break;
      if (err.name === 'AbortError') continue;
      await chatReceivePause(lifetime.signal, CHAT_BACKOFF_MS[Math.min(backoffIdx++, CHAT_BACKOFF_MS.length - 1)]);
    }
  }
}

async function reconcileChatSnapshot(lifetime) {
  const userId = sessionUser?.id;
  const familyId = currentFamily?.id;
  const before = new Map(chatMessages.map(m => [m.id, m]));
  const msgs = await window.auth.getMessages();
  if (chatPollTimer !== lifetime || lifetime.signal.aborted || sessionUser?.id !== userId || currentFamily?.id !== familyId) return;
  const current = new Map(chatMessages.map(m => [m.id, m]));
  // Keep history outside the rolling window and any locally confirmed mutation
  // that completed while this snapshot was in flight.
  mergeChatMessages(msgs.filter(m => !current.has(m.id) || current.get(m.id) === before.get(m.id)));
}

function startChatPolling() {
  if (chatPollTimer) return; // navigation must not multiply active listeners
  chatPollTimer = new AbortController();
  chatLongPollLoop(chatPollTimer);
  setupChatRealtimeNudges();
}

function stopChatPolling() {
  if (chatPollTimer) chatPollTimer.abort();
  chatPollTimer = null;
  if (chatPollAbort) { chatPollAbort.abort(); chatPollAbort = null; }
}

// Instant-refresh triggers so a new message renders with ~no lag instead of
// waiting out the long-poll: (a) the service worker posts 'fam-push' the
// moment a chat push arrives; (b) the tab regaining focus/visibility. Both
// abort the in-flight long-poll fetch so chatLongPollLoop immediately
// re-requests with the latest cursor, rather than waiting up to
// CHAT_LONGPOLL_WAIT_S. Registered once.
let chatNudgesReady = false;
function setupChatRealtimeNudges() {
  if (chatNudgesReady) return;
  chatNudgesReady = true;
  const nudge = () => { if (chatPollTimer && chatPollAbort) chatPollAbort.abort(); };
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'fam-push') nudge();
    });
  }
  document.addEventListener('visibilitychange', nudge);
  window.addEventListener('focus', nudge);
  window.addEventListener('online', nudge);
  window.auth?.onChatReads?.(applyChatReads);
  document.addEventListener('visibilitychange', maybeMarkChatRead);
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.chat-react-add-wrap')) return;
    document.querySelectorAll('.chat-react-add-wrap.open').forEach((el) => el.classList.remove('open'));
  });
}

/* ============================================================
   HERMES THREAD — private per-user assistant room, shown in the same
   dock as family chat via the Family|Cuety chips (see switchChatRoom
   and index.html's .chat-room-switch). Mirrors the family long-poll/
   merge/send shape above with its own state, so family chat is never
   touched by anything here. Contract: docs/HERMES-THREADS-CONTRACT.md.
============================================================ */
function companionSessionKey() {
  return sessionUser?.id && currentFamily?.id
    ? JSON.stringify([sessionUser.id, currentFamily.id, sessionUser.role || 'parent', sessionUser.kidId || '']) : '';
}

function resetCompanionSession() {
  stopHermesPolling();
  hermesMessages = [];
  hermesLastId = null;
  hermesLoaded = false;
  hermesAvailable = true;
  hermesSending = false;
  chatRoomDot.hermes = false;
  companionState = { scope: companionSessionKey(), status: 'idle', profile: null, companions: [], pending: 0 };
  document.getElementById('kid-companion-card')?.remove();
  ['hermes-page-messages', 'hermes-pending-list'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.replaceChildren();
  });
  const pending = document.getElementById('hermes-pending');
  if (pending) pending.hidden = true;
  if (chatActiveRoom === 'hermes') document.getElementById('chat-messages')?.replaceChildren();
  ['hermes-page-input', ...(chatActiveRoom === 'hermes' ? ['chat-input'] : [])].forEach(id => {
    const input = document.getElementById(id);
    if (input) input.value = '';
  });
  updateCompanionIdentity();
  renderChatRoomTabs();
  updateHermesBadge();
}

function ensureCompanionState() {
  if (!companionState || companionState.scope !== companionSessionKey()) resetCompanionSession();
  return companionState;
}

function companionStateIsCurrent(state) {
  return state === companionState && state.scope === companionSessionKey();
}

function ownCompanionProfile() {
  return isKidSession() && companionState?.scope === companionSessionKey() && companionState.status === 'ready'
    ? companionState.profile : null;
}

function validateCompanionProfile(profile) {
  if (!profile || typeof profile.name !== 'string' || !profile.name.trim() || [...profile.name].length > 24
      || !['comet', 'robot', 'fox', 'owl', 'axolotl'].includes(profile.avatar)
      || !['violet', 'mint', 'orange', 'blue'].includes(profile.color)
      || !['playful', 'calm', 'curious'].includes(profile.personality)
      || !['6-8', '9-12', '13-17'].includes(profile.ageBand)
      || typeof profile.enabled !== 'boolean' || typeof profile.reminders !== 'boolean') {
    throw new Error('The companion settings could not be read. Please try again.');
  }
  return { ...profile };
}

// Five small, local vector characters. Only approved keys select artwork/colors.
function companionAvatar(avatar, color) {
  const shapes = {
    comet: '<path class="companion-tail" d="M47 64 8 71l18-25L14 24l37 6z"/><path class="companion-body" d="m57 17 11 18 20 6-11 19 1 22-23-5-20 8-4-23-14-17 22-9z"/>',
    robot: '<path class="companion-line" d="M50 28V17"/><circle class="companion-detail" cx="50" cy="13" r="6"/><rect class="companion-detail" x="14" y="43" width="12" height="26" rx="6"/><rect class="companion-detail" x="74" y="43" width="12" height="26" rx="6"/><rect class="companion-body" x="23" y="27" width="54" height="55" rx="17"/><rect class="companion-face" x="30" y="37" width="40" height="29" rx="10"/><path class="companion-line" d="M43 74h14"/>',
    fox: '<path class="companion-body" d="m21 49-4-34 29 18h8l29-18-4 34q6 25-29 37Q15 74 21 49Z"/><path class="companion-detail" d="m24 25 4 20 11-10zm52 0-4 20-11-10z"/><path class="companion-face" d="M24 52q13-4 26 15 13-19 26-15-4 20-26 28-22-8-26-28"/><path class="companion-nose" d="m45 64 5 5 5-5z"/>',
    owl: '<path class="companion-body" d="m23 39-1-22 21 11h14l21-11-1 22q17 44-27 46-44-2-27-46"/><path class="companion-detail" d="M23 45q-12 16 2 31l6-8zm54 0q12 16-2 31l-6-8z"/><path class="companion-face" d="M50 43q-5-13-18-5-13 15 5 25 10 2 13-4 3 6 13 4 18-10 5-25-13-8-18 5"/><path class="companion-detail" d="m45 62 5 9 5-9z"/>',
    axolotl: '<path class="companion-tail" d="M27 41 10 29l4 19-10 8 16 6-5 18 19-9m39-30 17-12-4 19 10 8-16 6 5 18-19-9"/><path class="companion-line" d="m12 34 14 15M9 56l15 1m-5 16 10-9m59-30L74 49m17 7-15 1m5 16L71 64"/><path class="companion-body" d="M24 50q-1-24 26-24t26 24v14Q72 84 50 84T24 64z"/>',
  };
  const safeAvatar = Object.hasOwn(shapes, avatar) ? avatar : 'comet';
  const safeColor = ['violet', 'mint', 'orange', 'blue'].includes(color) ? color : 'violet';
  return `<svg class="companion-avatar companion-color-${safeColor}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><ellipse class="companion-shadow" cx="50" cy="90" rx="25" ry="4"/>${shapes[safeAvatar]}<g class="companion-eyes"><ellipse cx="39" cy="52" rx="3" ry="4"/><ellipse cx="61" cy="52" rx="3" ry="4"/></g><path class="companion-smile" d="M44 65q6 6 12 0"/><g class="companion-cheeks"><ellipse cx="31" cy="61" rx="5" ry="2.5"/><ellipse cx="69" cy="61" rx="5" ry="2.5"/></g></svg>`;
}

function updateCompanionIdentity() {
  const kid = isKidSession();
  const profile = ownCompanionProfile();
  const name = kid ? (profile?.name || 'Your companion') : 'Cuety';
  const header = document.querySelector('#tab-hermes .hermes-page-header');
  if (header) {
    header.querySelector('.page-title').textContent = name;
    header.querySelector('.hermes-page-meta').textContent = kid
      ? 'AI helper · your private chat' : 'Your private assistant · only you see this thread';
  }
  const roomTab = document.getElementById('chat-room-tab-hermes');
  if (roomTab?.firstChild) roomTab.firstChild.textContent = kid ? (profile?.name || 'Companion') : 'Cuety';
  const disabled = kid && !profile?.enabled;
  ['hermes-page-input', ...(chatActiveRoom === 'hermes' ? ['chat-input'] : [])].forEach(id => {
    const input = document.getElementById(id);
    if (!input) return;
    input.disabled = disabled;
    input.placeholder = disabled ? (profile ? 'A parent can turn chat on' : (companionState?.status === 'error' ? 'Companion settings unavailable' : 'Loading companion settings…')) : `Message ${name}…`;
    input.setAttribute('aria-label', `Message ${name}`);
    const send = input.form?.querySelector('button[type="submit"]');
    if (send) send.disabled = disabled || hermesSending;
  });
  if (chatActiveRoom === 'family') {
    const input = document.getElementById('chat-input');
    if (input) {
      input.disabled = false;
      input.placeholder = 'Message the family…';
      input.setAttribute('aria-label', 'Message the family');
      const send = input.form?.querySelector('button[type="submit"]');
      if (send) send.disabled = false;
    }
  }
}

function companionEditor(profile, key, parent) {
  const labels = { comet: 'Comet', robot: 'Robot', fox: 'Fox', owl: 'Owl', axolotl: 'Axolotl' };
  return `<form class="companion-form" data-companion-key="${esc(key)}">
    <fieldset class="companion-fields"><legend class="sr-only">${parent ? 'Companion settings' : 'Make it yours'}</legend>
      ${parent ? `<div class="companion-policy">
        <label class="companion-toggle"><input type="checkbox" name="enabled"${profile.enabled ? ' checked' : ''}><span>Enable AI companion<small>Allow this child to chat and receive selected reminders.</small></span></label>
        <label class="companion-field">Age band<select name="ageBand">${['6-8', '9-12', '13-17'].map(age => `<option value="${age}"${age === profile.ageBand ? ' selected' : ''}>${age.replace('-', '–')} years</option>`).join('')}</select><small>Choose the child’s current age range before enabling.</small></label>
      </div>` : ''}
      <label class="companion-field">Companion name<input name="name" type="text" value="${esc(profile.name)}" required maxlength="48" autocomplete="off" aria-describedby="${esc(key)}-name-hint"><small id="${esc(key)}-name-hint">Up to 24 letters, spaces, hyphens or apostrophes.</small></label>
      <fieldset class="companion-choice-field"><legend>Choose a character</legend><div class="companion-avatar-options">${Object.entries(labels).map(([avatar, label]) => `<label class="companion-choice"><input type="radio" name="avatar" value="${avatar}"${profile.avatar === avatar ? ' checked' : ''}><span>${companionAvatar(avatar, profile.color)}<span>${label}</span></span></label>`).join('')}</div></fieldset>
      <fieldset class="companion-choice-field"><legend>Favorite color</legend><div class="companion-color-options">${['violet', 'mint', 'orange', 'blue'].map(color => `<label class="companion-choice"><input type="radio" name="color" value="${color}"${profile.color === color ? ' checked' : ''}><span><i class="companion-swatch companion-color-${color}" aria-hidden="true"></i>${color[0].toUpperCase() + color.slice(1)}</span></label>`).join('')}</div></fieldset>
      <label class="companion-field">Personality<select name="personality">${[['playful', 'Playful · bright & encouraging'], ['calm', 'Calm · one step at a time'], ['curious', 'Curious · questions & discoveries']].map(([value, label]) => `<option value="${value}"${profile.personality === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
      <label class="companion-toggle"><input type="checkbox" name="reminders"${profile.reminders ? ' checked' : ''}><span>Helpful reminders<small>Homework and goals, when chat is enabled. Device notification settings still apply.</small></span></label>
      <div class="companion-save-row"><button type="submit" class="btn-primary">Save ${parent ? 'settings' : 'my companion'}</button><span class="companion-save-status" role="status" aria-live="polite"></span></div>
    </fieldset>
  </form>`;
}

function renderCompanionSettings() {
  const panel = document.getElementById('tab-hermes');
  if (!panel || !companionState?.scope) return;
  let card = document.getElementById('kid-companion-card');
  if (!card) {
    card = document.createElement('section');
    card.id = 'kid-companion-card';
    card.className = 'companion-card';
    card.setAttribute('aria-label', isKidSession() ? 'Your AI companion' : 'Kids’ AI companion controls');
    panel.querySelector('.hermes-page-header').after(card);
  }
  card.setAttribute('aria-busy', String(companionState.status === 'loading'));
  if (companionState.status === 'loading' || companionState.status === 'idle') {
    card.innerHTML = '<p class="companion-notice" role="status">Loading companion settings…</p>';
    return;
  }
  if (companionState.status === 'error') {
    card.innerHTML = '<div class="companion-notice"><p role="alert">Could not load companion settings. Please try again.</p><button type="button" class="btn-secondary" data-companion-retry>Try again</button></div>';
    card.querySelector('[data-companion-retry]').addEventListener('click', () => loadCompanionSettings(true));
    return;
  }
  if (isKidSession()) {
    const profile = companionState.profile;
    card.innerHTML = `<div class="companion-hero"><div class="companion-portrait" data-companion-preview>${companionAvatar(profile.avatar, profile.color)}</div><div class="companion-hello"><span class="companion-eyebrow">YOUR AI HELPER</span><h2 data-companion-name>${esc(profile.name)}</h2><p>Big questions. Small steps.<br>Let’s figure things out together.</p><span class="companion-state" data-companion-enabled>${profile.enabled ? 'Ready to chat' : 'Chat is off · ask a parent to enable it'}</span></div></div>
      <details class="companion-customizer"><summary>Make it yours<span aria-hidden="true">＋</span></summary>${companionEditor(profile, 'companion-self', false)}</details>
      <div class="companion-guidance"><p><strong>Hints, then your own thinking.</strong> For homework, your helper guides you through the steps and asks what you’ve tried.</p><p>This is AI, and it can make mistakes. Keep passwords and personal details out of chat. If something feels wrong, talk to a trusted grown-up.</p></div>`;
  } else {
    card.innerHTML = `<div class="companion-parent-intro"><span class="companion-eyebrow">PARENT CONTROLS</span><h2>Kids’ AI companions</h2><p>Choose an age band and explicitly enable a companion for each child. They can then choose its name, look, personality and reminders.</p><p>Messages and relevant homework or goals context are processed by our AI provider, Anthropic. Each child’s thread is private to that child; these controls do not show their conversations.</p><details class="companion-privacy"><summary>Homework help and limitations</summary><p>Requests to copy homework get a gentle reminder in the child’s chat, then hints. No cheating alerts are sent to parents. AI can make mistakes, and filters may miss things.</p></details></div>
      <div class="companion-parent-list">${companionState.companions.map((entry, index) => `<details class="companion-kid" data-companion-kid="${esc(entry.kidId)}"><summary><span class="companion-mini" data-companion-preview>${companionAvatar(entry.profile.avatar, entry.profile.color)}</span><span class="companion-kid-label"><strong>${esc(entry.kidName)}</strong><span data-companion-name>${esc(entry.profile.name)}</span></span><span class="companion-state" data-companion-enabled>${entry.profile.enabled ? 'Enabled' : 'Off'}</span><span class="companion-expand" aria-hidden="true">＋</span></summary>${companionEditor(entry.profile, `companion-kid-${index}`, true)}</details>`).join('') || '<p class="companion-notice">Add a child in Settings to set up their companion.</p>'}</div>`;
  }
  card.querySelectorAll('.companion-form').forEach(form => {
    form.addEventListener('submit', handleSaveCompanion);
    form.addEventListener('input', () => {
      form.elements.namedItem('name').setCustomValidity('');
      const container = form.closest('.companion-kid') || card;
      const name = form.elements.namedItem('name').value.trim();
      container.querySelector('[data-companion-name]').textContent = name || 'Your companion';
      container.querySelector('[data-companion-preview]').innerHTML = companionAvatar(form.elements.namedItem('avatar').value, form.elements.namedItem('color').value);
      form.querySelectorAll('.companion-avatar-options .companion-avatar').forEach(avatar => {
        avatar.setAttribute('class', `companion-avatar companion-color-${form.elements.namedItem('color').value}`);
      });
      form.querySelector('.companion-save-status').textContent = 'Unsaved changes';
    });
  });
}

async function loadCompanionSettings(refresh = false) {
  const state = ensureCompanionState();
  if (!state.scope || state.status === 'loading' || state.pending || (!refresh && state.status === 'ready')) return;
  state.status = 'loading';
  updateCompanionIdentity();
  renderCompanionSettings();
  try {
    const data = await hermesApi(isKidSession() ? '/api/hermes/companion' : '/api/hermes/companions');
    if (!companionStateIsCurrent(state)) return;
    if (isKidSession()) state.profile = validateCompanionProfile(data?.profile);
    else {
      if (!Array.isArray(data?.companions)) throw new Error('Missing companion settings');
      state.companions = data.companions.filter(entry => currentFamily.kids?.some(kid => kid.id === entry.kidId))
        .map(entry => ({ kidId: entry.kidId, kidName: entry.kidName, profile: validateCompanionProfile(entry.profile) }));
    }
    state.status = 'ready';
  } catch (err) {
    if (!companionStateIsCurrent(state)) return;
    state.status = 'error';
  }
  renderCompanionSettings();
  updateCompanionIdentity();
  renderHermesPage();
  if (chatActiveRoom === 'hermes') renderHermesMessages();
}

async function handleSaveCompanion(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const state = companionState;
  if (!state || !companionStateIsCurrent(state) || form.dataset.saving === 'true') return;
  const nameInput = form.elements.namedItem('name');
  const name = nameInput.value.normalize('NFC').trim();
  if ([...name].length > 24 || !/\p{L}/u.test(name) || !/^[\p{L}\p{M} '\u2019-]+$/u.test(name)) {
    nameInput.setCustomValidity('Use 1–24 letters, spaces, hyphens or apostrophes.');
    nameInput.reportValidity();
    return;
  }
  const kidId = form.closest('[data-companion-kid]')?.dataset.companionKid;
  const entry = kidId && state.companions.find(item => item.kidId === kidId);
  if ((!isKidSession() && !entry) || (isKidSession() && kidId)) return;
  const patch = { name, avatar: form.elements.namedItem('avatar').value, color: form.elements.namedItem('color').value,
    personality: form.elements.namedItem('personality').value, reminders: form.elements.namedItem('reminders').checked };
  if (!isKidSession()) {
    patch.enabled = form.elements.namedItem('enabled').checked;
    patch.ageBand = form.elements.namedItem('ageBand').value;
  }
  const status = form.querySelector('.companion-save-status');
  const fields = form.querySelector('.companion-fields');
  const focusedControl = form.contains?.(document.activeElement) ? document.activeElement : null;
  form.dataset.saving = 'true';
  fields.disabled = true;
  state.pending++;
  status.textContent = 'Saving…';
  try {
    const data = await hermesApi(kidId ? `/api/hermes/companions/${encodeURIComponent(kidId)}` : '/api/hermes/companion', { method: 'PUT', body: JSON.stringify(patch) });
    if (!companionStateIsCurrent(state)) return;
    const profile = validateCompanionProfile(data?.profile);
    if (entry) entry.profile = profile;
    else state.profile = profile;
    nameInput.value = profile.name;
    const container = form.closest('.companion-kid') || document.getElementById('kid-companion-card');
    container.querySelector('[data-companion-name]').textContent = profile.name;
    container.querySelector('[data-companion-enabled]').textContent = entry ? (profile.enabled ? 'Enabled' : 'Off') : (profile.enabled ? 'Ready to chat' : 'Chat is off · ask a parent to enable it');
    status.textContent = 'Saved';
    updateCompanionIdentity();
    renderHermesPage();
    if (chatActiveRoom === 'hermes') renderHermesMessages();
  } catch (err) {
    if (companionStateIsCurrent(state)) status.textContent = `Could not save. ${err.message || 'Please try again.'}`;
  } finally {
    state.pending--;
    if (companionStateIsCurrent(state)) {
      fields.disabled = false;
      form.dataset.saving = 'false';
      if (focusedControl?.isConnected && document.activeElement === document.body) focusedControl.focus({ preventScroll: true });
    }
  }
}

async function hermesApi(path, opts) {
  const res = await fetch(path, Object.assign({
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
  }, opts));
  let body = null;
  try { body = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) {
    const err = new Error((body && body.error) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return body;
}

function renderHermesUnavailableNotice() {
  const el = document.getElementById('chat-messages');
  if (el) el.innerHTML = '<p class="text-muted chat-empty">Cuety isn’t available right now.</p>';
}

async function loadHermesMessages() {
  const state = ensureCompanionState();
  if (!state.scope) return;
  if (!hermesAvailable) { if (chatActiveRoom === 'hermes') renderHermesUnavailableNotice(); renderHermesPage(); return; }
  try {
    const data = await hermesApi('/api/hermes/thread/messages?limit=50');
    if (!companionStateIsCurrent(state)) return;
    const first = !hermesLoaded;
    hermesLoaded = true;
    // History on first load isn't news: no unread dot for it.
    mergeHermesMessages((data && data.messages) || [], { quiet: first });
    if (chatActiveRoom === 'hermes') renderHermesMessages();
  } catch (err) {
    if (!companionStateIsCurrent(state)) return;
    // 404 = this account has no Cuety thread; anything else is transient and
    // the next navigation or poll retries.
    if (err.status === 404) hermesAvailable = false;
    if (chatActiveRoom === 'hermes') renderHermesUnavailableNotice();
  }
  updateHermesBadge();
  renderHermesPage();
}

// Same id-dedupe merge as mergeChatMessages, kept separate so a family-room
// change can never touch hermesMessages or vice versa.
function mergeHermesMessages(msgs, { quiet = false } = {}) {
  if (!msgs.length) return;
  const byId = new Map(hermesMessages.map((m) => [m.id, m]));
  let changed = false;
  for (const m of msgs) {
    if (JSON.stringify(byId.get(m.id)) !== JSON.stringify(m)) { byId.set(m.id, m); changed = true; }
  }
  if (!changed) return;
  hermesMessages = Array.from(byId.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  hermesLastId = hermesMessages[hermesMessages.length - 1].id;
  updateHermesBadge();
  renderHermesPage();
  if (chatActiveRoom === 'hermes') renderHermesMessages();
  else if (!quiet) { chatRoomDot.hermes = true; renderChatRoomTabs(); }
}

async function hermesLongPollFetch(afterId = hermesLastId) {
  const qs = `?afterId=${encodeURIComponent(afterId || '')}&wait=1`;
  hermesPollAbort = new AbortController();
  const res = await fetch('/api/hermes/thread/messages' + qs, { credentials: 'same-origin', signal: hermesPollAbort.signal });
  if (!res.ok) { const err = new Error(`poll failed (${res.status})`); err.status = res.status; throw err; }
  const data = await res.json().catch(() => null);
  return (data && data.messages) || [];
}

async function hermesLongPollLoop(lifetime) {
  const state = ensureCompanionState();
  let cursor = hermesLastId; // sends may update the display, never the receive cursor
  let failures = 0;
  while (hermesPollTimer === lifetime && !lifetime.signal.aborted) {
    if (document.hidden) { await chatReceivePause(lifetime.signal); continue; }
    const started = Date.now();
    const previousId = cursor;
    try {
      const msgs = await hermesLongPollFetch(cursor);
      if (hermesPollTimer !== lifetime || lifetime.signal.aborted || !companionStateIsCurrent(state)) break;
      mergeHermesMessages(msgs);
      failures = 0;
      cursor = msgs.length ? msgs[msgs.length - 1].id : cursor;
      if (cursor === previousId && Date.now() - started < 1000) {
        await chatReceivePause(lifetime.signal, 1000 - (Date.now() - started));
      }
    } catch (err) {
      if (hermesPollTimer !== lifetime || lifetime.signal.aborted || !companionStateIsCurrent(state)) break;
      if (err.name === 'AbortError') continue;
      if (err.status === 404) {
        hermesAvailable = false;
        if (chatActiveRoom === 'hermes') renderHermesUnavailableNotice();
        break;
      }
      // Transient (network, deploy restart): back off like family chat.
      await chatReceivePause(lifetime.signal, CHAT_BACKOFF_MS[Math.min(failures++, CHAT_BACKOFF_MS.length - 1)]);
    }
  }
}

function startHermesPolling() {
  if (!ensureCompanionState().scope) return;
  if (hermesPollTimer || !hermesAvailable) return; // navigation must not multiply active listeners
  hermesPollTimer = new AbortController();
  hermesLongPollLoop(hermesPollTimer);
}

function stopHermesPolling() {
  if (hermesPollTimer) hermesPollTimer.abort();
  hermesPollTimer = null;
  if (hermesPollAbort) { hermesPollAbort.abort(); hermesPollAbort = null; }
}

// Shared by the chat dock's Cuety room composer (#chat-input) and the
// Cuety tab's own composer (#hermes-page-input) — same POST path either
// way, just told which input element to read/clear/scroll for.
async function handleSendHermesMessage(e, inputEl) {
  e.preventDefault();
  const state = ensureCompanionState();
  if (!state.scope || (isKidSession() && !ownCompanionProfile()?.enabled)) return;
  const input = inputEl || document.getElementById('chat-input');
  const text = input ? input.value.trim() : '';
  if (!text || hermesSending) return;
  hermesSending = true;
  updateCompanionIdentity();
  const sentDraft = input.value;
  try {
    const data = await hermesApi('/api/hermes/thread/messages', { method: 'POST', body: JSON.stringify({ text }) });
    if (!companionStateIsCurrent(state)) return;
    if (input && input.value === sentDraft) input.value = '';
    mergeHermesMessages([...(data?.message ? [data.message] : []), ...(Array.isArray(data?.messages) ? data.messages : [])]);
    // Your own message: always jump to the bottom of whichever pane sent it.
    const scrollEl = document.getElementById(input && input.id === 'hermes-page-input' ? 'hermes-page-messages' : 'chat-messages');
    if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
  } catch (err) {
    if (companionStateIsCurrent(state)) {
      toast(`❌ ${err.message}`);
      if (isKidSession() && err.status === 403) loadCompanionSettings(true);
    }
  } finally {
    if (companionStateIsCurrent(state)) {
      hermesSending = false;
      updateCompanionIdentity();
    }
  }
}

// Client-nav-only targets for a hermes-nudge button with an `open` field —
// no server call (contract §3). An unrecognized target is plain text: no
// navigation, no fetch.
function handleHermesNudgeOpen(target) {
  if (target === 'homework') switchNavTab('homework');
  else if (target === 'goals') switchNavTab('goals');
  else if (target === 'today') switchNavTab('today');
  else if (target === 'meals') location.href = '/meals';
}

// Any other hermes-nudge button: POST the action, disabling it while in
// flight, then replace that message by id and append any follow-ups not
// already shown (contract §3).
async function handleHermesNudgeAction(messageId, actionId, btn) {
  const state = ensureCompanionState();
  if (!state.scope) return;
  if (btn) btn.disabled = true;
  try {
    const data = await hermesApi(`/api/hermes/thread/messages/${encodeURIComponent(messageId)}/actions`, {
      method: 'POST',
      body: JSON.stringify({ action: actionId }),
    });
    const idx = hermesMessages.findIndex((m) => m.id === messageId);
    if (!companionStateIsCurrent(state)) return;
    if (data && data.message) {
      if (idx !== -1) hermesMessages[idx] = data.message;
      else hermesMessages.push(data.message);
    }
    const known = new Set(hermesMessages.map((m) => m.id));
    ((data && data.messages) || []).forEach((m) => { if (!known.has(m.id)) { hermesMessages.push(m); known.add(m.id); } });
    hermesMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    hermesLastId = hermesMessages.length ? hermesMessages[hermesMessages.length - 1].id : hermesLastId;
    renderHermesMessages();
    updateHermesBadge();
    renderHermesPage();
  } catch (err) {
    if (!companionStateIsCurrent(state)) return;
    if (btn) btn.disabled = false;
    toast(`❌ ${err.message}`);
  }
}

// Renders a hermes-nudge card's title/lines/buttons-or-chip per contract §3.
// `lines` is capped at 7 rows (a week-draft card lists seven dinners).
function renderHermesNudgeButton(messageId, action) {
  const style = action && action.style === 'primary' ? 'primary' : 'secondary';
  const done = !!(action && action.done);
  const label = done ? ((action && action.doneLabel) || `${(action && action.label) || ''} ✓`) : ((action && action.label) || '');
  // Ids travel as escaped data attributes, never inside an inline script string.
  return `<button type="button" class="hermes-nudge-btn hermes-nudge-btn-${style}"${done ? ' disabled' : ''} data-message-id="${esc(messageId)}" data-action-id="${esc((action && action.id) || '')}" data-open="${esc((action && action.open) || '')}" onclick="handleHermesNudgeButton(this)">${esc(label)}</button>`;
}

function handleHermesNudgeButton(btn) {
  const data = (btn && btn.dataset) || {};
  if (data.open) return handleHermesNudgeOpen(data.open);
  return handleHermesNudgeAction(data.messageId, data.actionId, btn);
}

function renderHermesNudgeCard(m) {
  const card = m.card;
  if (!card || card.type !== 'hermes-nudge') return '';
  const title = card.title ? `<div class="chat-card-title">${esc(card.title)}</div>` : '';
  const lines = Array.isArray(card.lines) ? card.lines.slice(0, 7) : [];
  const linesHtml = lines.length ? `<ul class="hermes-nudge-lines">${lines.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : '';
  const state = card.state || {};
  const actions = Array.isArray(card.actions) ? card.actions : [];
  let actionsHtml = '';
  if (state.status === 'open' && actions.length) {
    actionsHtml = `<div class="hermes-nudge-actions">${actions.map((a) => renderHermesNudgeButton(m.id, a)).join('')}</div>`;
  } else if (state.status !== 'open' && state.label) {
    actionsHtml = `<div class="hermes-nudge-resolved">${esc(state.label)}</div>`;
  }
  return `${title}${linesHtml}${actionsHtml}`;
}

function renderHermesMessage(m) {
  if (m.deleted) {
    return `<div data-chat-id="${esc(m.id)}" class="chat-msg chat-msg-deleted"><span class="chat-msg-deleted-text">Message deleted</span></div>`;
  }
  const own = isOwnMessage(m);
  const profile = m.senderType === 'agent' ? ownCompanionProfile() : null;
  const color = chatSenderColor(m);
  const time = m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
  return `<div data-chat-id="${esc(m.id)}" class="chat-msg ${own ? 'chat-msg-own' : 'chat-msg-other'}">
    ${!own ? `<span class="chat-person-avatar${profile ? ' companion-chat-avatar' : ''}" style="--avatar-color:${color}" aria-hidden="true">${profile ? companionAvatar(profile.avatar, profile.color) : '✦'}</span>` : ''}
    ${!own ? `<div class="chat-msg-sender" style="color:${color}">${esc(profile ? profile.name : chatSenderName(m))}${m.senderType === 'agent' ? ' <span class="fr-helper-tag">AI HELPER</span>' : ''}</div>` : ''}
    <div class="chat-msg-bubble" style="--sender-color:${color}">
      ${m.text ? `<div class="chat-msg-text">${linkifyChatText(m.text)}</div>` : ''}
      ${renderHermesNudgeCard(m)}
    </div>
    <div class="chat-msg-meta"><span class="chat-msg-time">${time}</span></div>
  </div>`;
}

function renderHermesMessages() {
  if (chatActiveRoom !== 'hermes') return;
  if (!hermesAvailable) { renderHermesUnavailableNotice(); return; }
  const el = document.getElementById('chat-messages');
  if (!el) return;
  const wasAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  if (!hermesMessages.length) {
    el.innerHTML = `<p class="text-muted chat-empty">${hermesLoaded ? (isKidSession() ? 'Ask a question, explore an idea or work through a homework hint together.' : 'Ask Cuety anything about your family’s day.') : 'Loading…'}</p>`;
    return;
  }
  el.innerHTML = hermesMessages.map((m) => renderHermesMessage(m)).join('');
  if (wasAtBottom) el.scrollTop = el.scrollHeight;
}

function renderChatRoomTabs() {
  ['family', 'hermes'].forEach((room) => {
    const tab = document.getElementById(`chat-room-tab-${room}`);
    if (tab) {
      tab.classList.toggle('active', chatActiveRoom === room);
      tab.setAttribute('aria-selected', String(chatActiveRoom === room));
    }
    const dot = document.getElementById(`chat-room-dot-${room}`);
    if (dot) dot.hidden = !(chatRoomDot[room] && chatActiveRoom !== room);
  });
}

function switchChatRoom(room) {
  if (typeof window !== 'undefined' && window.FamChat && typeof window.FamChat.switchRoom === 'function') {
    window.FamChat.switchRoom(room);
    return;
  }
  chatActiveRoom = room === 'hermes' ? 'hermes' : 'family';
  chatRoomDot[chatActiveRoom] = false;
  renderChatRoomTabs();
  closeChatPickers();
  const hide = chatActiveRoom === 'hermes';
  ['chat-emoji-btn', 'chat-gif-btn', 'chat-media-btn', 'chat-voice-btn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.hidden = hide;
  });
  // Voice messages are Family-only: drop an in-progress recording on leaving.
  if (hide && typeof FamChatVoice !== 'undefined') FamChatVoice.cancel();
  const input = document.getElementById('chat-input');
  if (input) input.placeholder = hide ? 'Message Cuety…' : 'Message the family…';
  if (hide) {
    if (isKidSession()) loadCompanionSettings(true);
    renderHermesMessages();
    if (!hermesLoaded) loadHermesMessages();
  } else {
    renderChatMessages();
  }
  updateCompanionIdentity();
  scrollChatToBottom();
}

// "Waiting on you" (Cuety tab) + nav badge selection, pure so it's cheap to
// unit-test: open hermes-nudge cards from the signed-in person's own thread
// with at least one actionable button (no `open`, not `done`), posted within
// the last 18h (contract §8's actionable window — the passive/status-only
// branch doesn't apply here, since this list is only for things that need
// the user to act). Newest first, capped at `limit` (Infinity for the badge).
function hermesPendingItems(messages, nowMs = Date.now(), limit = 3) {
  const ACTIONABLE_WINDOW_MS = 18 * 3600 * 1000;
  return (messages || [])
    .filter((m) => m && !m.deleted && m.senderType === 'agent' && m.card
      && m.card.type === 'hermes-nudge' && m.card.state && m.card.state.status === 'open'
      // An Undo button on a finished reply isn't something waiting on you.
      && m.card.kind !== 'assistant-done')
    .filter((m) => (Array.isArray(m.card.actions) ? m.card.actions : []).some((a) => a && !a.open && !a.done))
    .filter((m) => {
      const postedAt = Date.parse(m.createdAt);
      return Number.isFinite(postedAt) && (nowMs - postedAt) <= ACTIONABLE_WINDOW_MS;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

// One "Waiting on you" row: the message text, the approval proposal lines
// when present, then the same buttons chat would show (contract §3) — every
// candidate here is already state.status "open" and actionable per
// hermesPendingItems, so buttons always render.
function renderHermesPendingRow(m) {
  const actions = Array.isArray(m.card.actions) ? m.card.actions : [];
  const buttons = actions.length
    ? `<div class="hermes-nudge-actions">${actions.map((a) => renderHermesNudgeButton(m.id, a)).join('')}</div>`
    : '';
  // An approval shows the exact proposal (When / For / Notes) before the buttons.
  const lines = m.card.kind === 'approval' && Array.isArray(m.card.lines) ? m.card.lines.slice(0, 3) : [];
  const details = lines.length ? `<div class="hermes-pending-lines">${lines.map((line) => `<span>${esc(line)}</span>`).join('')}</div>` : '';
  return `<div class="hermes-pending-row" data-message-id="${esc(m.id)}">
    <div class="hermes-pending-text">${esc(m.text || '')}</div>${details}
    ${buttons}
  </div>`;
}

// Sidebar nav badge: how many actionable open cards (contract §8) are
// waiting, no cap — hidden at 0. Kid sessions/phone have no sidebar element,
// so this is a safe no-op there (see updateHomeworkBadge for the same shape).
function updateHermesBadge() {
  const badge = document.getElementById('sidebar-hermes-badge');
  if (!badge) return;
  const count = hermesPendingItems(hermesMessages, Date.now(), Infinity).length;
  badge.textContent = count;
  badge.hidden = count === 0;
}

// Cuety tab (own nav tab — docs/HERMES-THREADS-CONTRACT.md): "Waiting on
// you", then the full conversation. Self-guards on the tab being active so
// every hermesMessages-changing call site can call it unconditionally.
function renderHermesPage() {
  const panel = document.getElementById('tab-hermes');
  if (!panel || !panel.classList.contains('active')) return;

  const pending = document.getElementById('hermes-pending');
  const pendingList = document.getElementById('hermes-pending-list');
  if (pending && pendingList) {
    const items = hermesPendingItems(hermesMessages, Date.now(), 3);
    pending.hidden = !items.length;
    pendingList.innerHTML = items.map(renderHermesPendingRow).join('');
  }

  const el = document.getElementById('hermes-page-messages');
  if (!el) return;
  if (!hermesAvailable) { el.innerHTML = '<p class="text-muted chat-empty">Cuety isn’t available right now.</p>'; return; }
  if (!hermesMessages.length) {
    el.innerHTML = `<p class="text-muted chat-empty">${hermesLoaded ? (isKidSession() ? 'Ask a question, explore an idea or work through a homework hint together.' : 'Cuety checks in here about the topics your family chooses in Settings → Connections. You can also ask it anything.') : 'Loading…'}</p>`;
    return;
  }
  // Auto-scroll to bottom when the tab is freshly opened (scrollHeight/
  // clientHeight both read 0 while the panel was display:none, so this is
  // trivially true) or when new messages arrive while already at bottom.
  const wasAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  el.innerHTML = hermesMessages.map((m) => renderHermesMessage(m)).join('');
  if (wasAtBottom) el.scrollTop = el.scrollHeight;
}

/* ============================================================
   CHAT DOCK — avatar strip, collapse-to-slim-rail (Homework/Goals/
   Activities), unread badge, and the kid-session slide-over.
   Docked-vs-collapsed-vs-hidden per tab is decided in switchNavTab().
============================================================ */
function renderChatDockAvatars() {
  if (!currentFamily) return;
  const parents = currentFamily.parents || (currentFamily.parentIds || []).map((id) => ({ id, name: null }));
  const kids = currentFamily.kids || [];
  const items = parents.map((p) => ({
    initial: ((p.name || 'P')[0] || 'P').toUpperCase(),
    isMe: sessionUser && p.id === sessionUser.id,
    color: 'var(--accent)',
  })).concat(kids.map((k) => ({
    initial: (k.name || 'K')[0].toUpperCase(),
    kidId: k.id,
    isMe: sessionUser && k.id === sessionUser.kidId,
    color: kidColorFor(k.id) || 'var(--accent)',
  })));
  ['chat-dock-avatars'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = items.map((it) =>
      it.kidId ? kidAvatarMarkup(it.kidId) : `<span class="chat-avatar-dot${it.isMe ? ' is-me' : ''}" style="${it.isMe ? '' : `background:${it.color}`}">${esc(it.initial)}</span>`
    ).join('');
  });
}

function chatDockPreferenceUserId() {
  return sessionUser && sessionUser.id !== undefined && sessionUser.id !== null
    ? sessionUser.id
    : null;
}

function chatDockStorage() {
  try { return window.localStorage; } catch (e) { return null; }
}

function applyChatDockWidth(width, persist = true) {
  chatDockWidth = window.FamChatWidth.clamp(width);
  const dock = document.getElementById('chat-dock');
  if (dock) dock.style.setProperty('--chat-dock-width', `${chatDockWidth}px`);
  const handle = document.getElementById('chat-dock-resize-handle');
  if (handle) {
    handle.setAttribute('aria-valuemin', String(window.FamChatWidth.MIN_WIDTH));
    handle.setAttribute('aria-valuemax', String(window.FamChatWidth.MAX_WIDTH));
    handle.setAttribute('aria-valuenow', String(chatDockWidth));
  }
  if (persist) window.FamChatWidth.write(chatDockStorage(), chatDockPreferenceUserId(), chatDockWidth);
  return chatDockWidth;
}

function initChatDockWidth() {
  const width = window.FamChatWidth.read(chatDockStorage(), chatDockPreferenceUserId());
  applyChatDockWidth(width);
}

function chatDockResizeIsDesktop() {
  if (!window.matchMedia) return true;
  try { return !window.matchMedia('(max-width: 900px)').matches; } catch (e) { return true; }
}

function startChatDockResize(event) {
  const dock = document.getElementById('chat-dock');
  const handle = event && (event.currentTarget || event.target);
  if (!dock || !handle || dock.hidden || !chatDockResizeIsDesktop() || chatDockResizeSession) return;
  if (dock.classList.contains('chat-collapsed') && !dock.classList.contains('chat-force-open')) return;
  if (event.button !== undefined && event.button !== 0) return;

  const startX = Number(event.clientX);
  if (!Number.isFinite(startX)) return;
  const pointerId = event.pointerId;
  const startWidth = chatDockWidth;
  event.preventDefault();
  event.stopPropagation();
  dock.classList.add('chat-resizing');
  document.body.classList.add('chat-dock-resizing');

  const cleanup = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    if (handle.releasePointerCapture && pointerId !== undefined && handle.hasPointerCapture && handle.hasPointerCapture(pointerId)) {
      try { handle.releasePointerCapture(pointerId); } catch (e) { /* already released */ }
    }
    dock.classList.remove('chat-resizing');
    document.body.classList.remove('chat-dock-resizing');
    chatDockResizeSession = null;
  };
  const onMove = (moveEvent) => {
    if (pointerId !== undefined && moveEvent.pointerId !== pointerId) return;
    moveEvent.preventDefault();
    // The dock's right edge stays fixed: dragging its left edge left widens it.
    applyChatDockWidth(startWidth - (Number(moveEvent.clientX) - startX), false);
  };
  const onEnd = (endEvent) => {
    if (pointerId !== undefined && endEvent.pointerId !== pointerId) return;
    applyChatDockWidth(chatDockWidth);
    cleanup();
  };

  chatDockResizeSession = { cleanup };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
  if (handle.setPointerCapture && pointerId !== undefined) {
    try { handle.setPointerCapture(pointerId); } catch (e) { /* pointer capture is optional */ }
  }
}

function handleChatDockResizeKeydown(event) {
  const dock = document.getElementById('chat-dock');
  if (!dock || dock.hidden || !chatDockResizeIsDesktop()) return;
  if (dock.classList.contains('chat-collapsed') && !dock.classList.contains('chat-force-open')) return;

  let nextWidth;
  if (event.key === 'ArrowLeft') nextWidth = chatDockWidth + window.FamChatWidth.STEP;
  else if (event.key === 'ArrowRight') nextWidth = chatDockWidth - window.FamChatWidth.STEP;
  else if (event.key === 'Home') nextWidth = window.FamChatWidth.MIN_WIDTH;
  else if (event.key === 'End') nextWidth = window.FamChatWidth.MAX_WIDTH;
  else return;

  event.preventDefault();
  event.stopPropagation();
  applyChatDockWidth(nextWidth);
}

// fam_chat_seen_at: last time the dock was actually open/visible to this
// user — drives the unread badge shown while the dock is collapsed/hidden.
function chatSeenAtKey() { return `fam_chat_seen_at_${(sessionUser && sessionUser.id) || 'anon'}`; }
function markChatSeen() { save(chatSeenAtKey(), new Date().toISOString()); updateChatUnreadBadge(); }

function chatUnreadCount() {
  const seenAt = load(chatSeenAtKey()) || '';
  return chatMessages.filter((m) => !m.deleted && m.createdAt > seenAt && !isOwnMessage(m)).length;
}

function updateChatUnreadBadge() {
  const dock = document.getElementById('chat-dock');
  const dockVisible = dock && !dock.hidden && !dock.classList.contains('chat-collapsed');
  // Being looked at right now — nothing to badge. Compute count as 0 directly
  // rather than calling markChatSeen() here: markChatSeen() itself calls this
  // function, and re-entering it would recurse forever.
  const count = dockVisible ? 0 : chatUnreadCount();
  [['chat-unread-badge'], ['chat-fab-badge']].forEach(([id]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = count > 9 ? '9+' : String(count);
    el.hidden = count === 0;
  });
  if (typeof maybeMarkChatRead === 'function') maybeMarkChatRead();
}

/* Calendar/Homework/Goals/Activities: dock shrinks to a 56px avatar rail;
   clicking it force-expands over the content (doesn't change flow layout).
   Today shows it fully docked; Notes/Settings hide it — see
   applyChatDockState(). */
function handleChatDockClick(event) {
  const dock = document.getElementById('chat-dock');
  if (!dock || !dock.classList.contains('chat-collapsed')) return;
  if (dock.classList.contains('chat-force-open')) {
    // Only collapse back on a click outside the actual chat card (so typing
    // a message doesn't immediately re-collapse the dock).
    if (event.target.closest('.chat-card')) return;
    dock.classList.remove('chat-force-open');
  } else {
    dock.classList.add('chat-force-open');
    markChatSeen();
  }
}

function toggleKidChat() {
  const dock = document.getElementById('chat-dock');
  if (!dock) return;
  const open = dock.classList.toggle('chat-open');
  if (open) markChatSeen();
}

const CHAT_DOCK_MODE = { today: 'open', child: 'collapsed', calendar: 'collapsed', homework: 'open', school: 'open', chat: 'full', personal: 'collapsed', goals: 'collapsed', activities: 'collapsed', hermes: 'collapsed', notes: 'hidden', settings: 'hidden' };
function applyChatDockState(tab) {
  window.FamSchoolDayNav?.applyShellLayout?.(tab);
  const dock = document.getElementById('chat-dock');
  if (!dock) return;
  const mode = CHAT_DOCK_MODE[tab] || 'open';
  dock.hidden = mode === 'hidden';
  dock.classList.toggle('chat-collapsed', mode === 'collapsed');
  dock.classList.remove('chat-force-open');
  dock.classList.remove('chat-open'); // switching tabs closes any open slide-over
  // The FAB (kid sessions, and any session on narrow screens — see styles.css)
  // shouldn't appear at all when the dock itself is hidden (Notes/Settings).
  const fab = document.getElementById('chat-fab');
  if (fab) fab.hidden = mode === 'hidden';
  if (mode === 'open' || mode === 'full') markChatSeen(); else updateChatUnreadBadge();
}

/* ============================================================
   KID SIGN-IN REQUESTS (parent approval)
   A kid asked to join on their device; the family's parents see a banner here
   and Approve/Deny. Approving creates the kid profile and unlocks passkey setup
   on the kid's device. Parents-only; kids never poll or see this. Backed by
   /api/family/access-requests (see lib/kid-access.js).
============================================================ */
const KID_REQ_POLL_MS = 12000;
let kidReqPollTimer = null;
let kidNudgesReady = false;

async function renderKidAccessRequests() {
  const banner = document.getElementById('kid-requests-banner');
  if (!banner) return;
  if (isKidSession() || !currentFamily) { banner.hidden = true; banner.innerHTML = ''; return; }
  let reqs = [];
  try { reqs = await window.auth.getKidAccessRequests(); }
  catch (e) { return; } // transient — keep whatever's shown
  if (!reqs.length) { banner.hidden = true; banner.innerHTML = ''; return; }
  banner.innerHTML = reqs.map((r) => `
    <div class="kid-request-card">
      <div class="kid-request-info">
        <span class="kid-request-emoji">🙋</span>
        <div>
          <div class="kid-request-title"><strong>${esc(r.name)}</strong> wants to sign in</div>
          <div class="kid-request-sub">on ${esc(r.deviceLabel || 'a device')}</div>
        </div>
      </div>
      <div class="kid-request-actions">
        <button class="btn-primary kid-approve" onclick="handleApproveKid('${esc(r.id)}')">Approve</button>
        <button class="btn-secondary kid-deny" onclick="handleDenyKid('${esc(r.id)}')">Deny</button>
      </div>
    </div>`).join('');
  banner.hidden = false;
}

async function handleApproveKid(id) {
  try {
    const res = await window.auth.approveKidAccess(id);
    if (res && res.family) {
      currentFamily = res.family;
      save('fam_family', currentFamily);
      renderKidSwitcher();
      renderTodaySetupCard();
    }
    toast('Approved! They can finish setting up on their device. ✅');
  } catch (err) { toast(`❌ ${err.message}`); }
  renderKidAccessRequests();
}

async function handleDenyKid(id) {
  try { await window.auth.denyKidAccess(id); toast('Request denied.'); }
  catch (err) { toast(`❌ ${err.message}`); }
  renderKidAccessRequests();
}

function startKidRequestPolling() {
  if (isKidSession()) return; // kids don't approve anyone
  stopKidRequestPolling();
  renderKidAccessRequests();
  kidReqPollTimer = setInterval(renderKidAccessRequests, KID_REQ_POLL_MS);
  setupKidRequestNudges();
}
function stopKidRequestPolling() {
  if (kidReqPollTimer) { clearInterval(kidReqPollTimer); kidReqPollTimer = null; }
}
// Instant refresh when a kid-access push lands or the tab regains focus, so a
// waiting kid isn't stuck on the 12s tick. Registered once.
function setupKidRequestNudges() {
  if (kidNudgesReady) return;
  kidNudgesReady = true;
  const nudge = () => { if (kidReqPollTimer) renderKidAccessRequests(); };
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'fam-push') nudge();
    });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) nudge(); });
  window.addEventListener('focus', nudge);
}

function chatSendRequest(text, media = null) {
  const payload = JSON.stringify([sessionUser?.id, currentFamily?.id, text, media]);
  if (!chatPendingSend || chatPendingSend.payload !== payload) {
    chatPendingSend = { payload, id: crypto.randomUUID() };
  }
  return chatPendingSend;
}

async function handleSendChatMessage(e) {
  if (typeof window !== 'undefined' && window.FamChat && typeof window.FamChat.handleSubmit === 'function') {
    return window.FamChat.handleSubmit(e);
  }
  if (typeof chatActiveRoom !== 'undefined' && chatActiveRoom === 'hermes') return handleSendHermesMessage(e, document.getElementById('chat-input'));
  e.preventDefault();
  const input = document.getElementById('chat-input');
  const text = input ? input.value.trim() : '';
  if (!text || chatSending) return;
  chatSending = true;
  const sentDraft = input.value;
  const sendingUser = sessionUser?.id;
  const sendingFamily = currentFamily?.id;
  try {
    const pending = chatSendRequest(text);
    const res = await window.auth.sendChatMessage(text, null, pending.id);
    if (sessionUser?.id !== sendingUser || currentFamily?.id !== sendingFamily) return;
    if (!res?.message) throw new Error("Couldn't confirm delivery. Please retry.");
    if (chatPendingSend === pending) chatPendingSend = null;
    if (input && input.value === sentDraft) input.value = '';
    // Merge (id-dedupe), never raw-push: the server emits to long-poll
    // waiters before this POST returns, so the in-flight poll can deliver
    // the same message first and a push would render it twice.
    mergeChatMessages([res.message]);
    scrollChatToBottom(); // your own message: always jump to the bottom
  } catch (err) {
    if (sessionUser?.id === sendingUser && currentFamily?.id === sendingFamily) toast(`❌ ${err.message}`);
  } finally {
    chatSending = false;
  }
}

// Opens the shared attachment composer for the family room. The composer does
// its own compression, upload and send (see chat-media.js); we only tell it
// which room it is in, how to know the chat is still on screen, and how to
// show the message it sent. Merge, never push: the long-poll may already have
// delivered the same message (same reason as handleSendChatMessage).
function openFamilyChatMedia() {
  if (!window.FamChatMedia || !window.FamMediaCompression) {
    toast('❌ Attachments are still loading. Try again in a moment.');
    return;
  }
  try {
    window.FamChatMedia.open({
      roomId: 'family',
      isCurrent: () => !!document.getElementById('chat-messages'),
      onSent: (message) => {
        mergeChatMessages([message]);
        scrollChatToBottom();
      },
    });
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

// Voice messages (docs/VOICE-MESSAGES.md): chat-voice.js records and uploads;
// this sends the returned descriptor with empty text through the same
// idempotent pending-send path as GIFs, then merges (never pushes) the result.
function startFamilyVoiceMessage() {
  if (typeof FamChatVoice === 'undefined') {
    toast('❌ Voice messages are still loading. Try again in a moment.');
    return;
  }
  const sendingUser = sessionUser?.id;
  const sendingFamily = currentFamily?.id;
  const stillHere = () => sessionUser?.id === sendingUser && currentFamily?.id === sendingFamily &&
    !!document.getElementById('chat-messages') && chatActiveRoom === 'family';
  FamChatVoice.record({
    button: document.getElementById('chat-voice-btn'),
    bar: document.getElementById('chat-voice-bar'),
    roomId: 'family',
    isCurrent: stillHere,
    send: async (media) => {
      const pending = chatSendRequest('', media);
      const res = await window.auth.sendChatMessage('', media, pending.id);
      if (!stillHere()) return;
      if (!res?.message) throw new Error("Couldn't confirm delivery. Retry won't send it twice.");
      if (chatPendingSend === pending) chatPendingSend = null;
      mergeChatMessages([res.message]);
      scrollChatToBottom();
    },
  });
}

async function handleDeleteChatMessage(id) {
  if (!confirm('Delete this message for the whole family?')) return;
  try {
    const res = await window.auth.deleteChatMessage(id);
    const idx = chatMessages.findIndex((m) => m.id === id);
    if (idx !== -1 && res && res.message) chatMessages[idx] = res.message;
    renderChatMessages();
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

async function handleFlagChatMessage(id) {
  const reason = prompt('What\'s wrong with this message? (optional)') || '';
  try {
    await window.auth.flagChatMessage(id, reason);
    toast('Message reported. A parent will review it. 🚩');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

/* ============================================================
   CHAT PICKERS — emoji popover (hardcoded unicode grid, no external lib)
   and GIF popover (Giphy, proxied through our server — see auth.js
   searchGifs/trendingGifs). Only one popover is open at a time.
============================================================ */
function closeChatPickers() {
  const emojiPop = document.getElementById('chat-emoji-popover');
  const gifPop = document.getElementById('chat-gif-popover');
  if (emojiPop) emojiPop.hidden = true;
  if (gifPop) gifPop.hidden = true;
  chatGifOpenToken++; // invalidate any in-flight GIF load/search for this open
}

function renderEmojiPopover() {
  const el = document.getElementById('chat-emoji-popover');
  if (!el) return;
  el.innerHTML = CHAT_EMOJI_LIST.map((e) =>
    `<button type="button" class="chat-emoji-item" onclick="insertChatEmoji('${e}')">${e}</button>`
  ).join('');
}

function toggleEmojiPicker() {
  const el = document.getElementById('chat-emoji-popover');
  if (!el) return;
  const wasHidden = el.hidden;
  closeChatPickers();
  if (wasHidden) {
    renderEmojiPopover();
    el.hidden = false;
  }
}

function insertChatEmoji(emoji) {
  const input = document.getElementById('chat-input');
  if (!input) return;
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
  const caret = start + emoji.length;
  input.focus();
  input.setSelectionRange(caret, caret);
}

function toggleGifPicker() {
  const el = document.getElementById('chat-gif-popover');
  if (!el) return;
  const wasHidden = el.hidden;
  closeChatPickers();
  if (wasHidden) {
    el.hidden = false;
    const search = document.getElementById('chat-gif-search');
    if (search) search.value = '';
    loadTrendingGifsIntoPicker();
  }
}

function renderGifGrid(gifs, token) {
  if (token !== chatGifOpenToken) return; // a newer open/search superseded this one
  const grid = document.getElementById('chat-gif-grid');
  if (!grid) return;
  if (!gifs.length) {
    grid.innerHTML = '<p class="text-muted chat-gif-empty">No GIFs found.</p>';
    return;
  }
  grid.innerHTML = gifs.map((g) =>
    `<button type="button" class="chat-gif-thumb" onclick="handleSendGif('${g.url.replace(/'/g, "\\'")}','${g.previewUrl.replace(/'/g, "\\'")}',${g.width || 0},${g.height || 0})">
      <img src="${esc(g.previewUrl)}" alt="${esc(g.title || 'GIF')}" loading="lazy">
    </button>`
  ).join('');
}

async function loadTrendingGifsIntoPicker() {
  const token = ++chatGifOpenToken;
  const grid = document.getElementById('chat-gif-grid');
  if (grid) grid.innerHTML = '<p class="text-muted chat-gif-loading">Loading GIFs…</p>';
  try {
    const gifs = await window.auth.trendingGifs();
    renderGifGrid(gifs, token);
  } catch (err) {
    if (token !== chatGifOpenToken) return;
    if (grid) grid.innerHTML = '<p class="text-muted chat-gif-empty">GIFs unavailable</p>';
  }
}

function handleGifSearchInput() {
  const input = document.getElementById('chat-gif-search');
  const q = input ? input.value.trim() : '';
  if (chatGifSearchTimer) clearTimeout(chatGifSearchTimer);
  chatGifSearchTimer = setTimeout(async () => {
    const token = ++chatGifOpenToken;
    const grid = document.getElementById('chat-gif-grid');
    if (grid) grid.innerHTML = '<p class="text-muted chat-gif-loading">Loading GIFs…</p>';
    try {
      const gifs = q ? await window.auth.searchGifs(q) : await window.auth.trendingGifs();
      renderGifGrid(gifs, token);
    } catch (err) {
      if (token !== chatGifOpenToken) return;
      if (grid) grid.innerHTML = '<p class="text-muted chat-gif-empty">GIFs unavailable</p>';
    }
  }, 350);
}

async function handleSendGif(url, previewUrl, width, height) {
  if (chatSending) return;
  chatSending = true;
  const sendingUser = sessionUser?.id;
  const sendingFamily = currentFamily?.id;
  closeChatPickers();
  try {
    const media = { type: 'gif', url, previewUrl, width, height };
    const pending = chatSendRequest('', media);
    const res = await window.auth.sendChatMessage('', media, pending.id);
    if (sessionUser?.id !== sendingUser || currentFamily?.id !== sendingFamily) return;
    if (!res?.message) throw new Error("Couldn't confirm delivery. Please retry.");
    if (chatPendingSend === pending) chatPendingSend = null;
    // Merge, never raw-push — same long-poll race as handleSendChatMessage.
    mergeChatMessages([res.message]);
    scrollChatToBottom(); // your own GIF: always jump to the bottom
  } catch (err) {
    if (sessionUser?.id === sendingUser && currentFamily?.id === sendingFamily) toast(`❌ ${err.message}`);
  } finally {
    chatSending = false;
  }
}

// Close popovers on an outside click (but not clicks on the toggle buttons
// themselves — they handle their own open/close via toggle*Picker above).
document.addEventListener('click', (e) => {
  const anchor = document.getElementById('chat-emoji-popover');
  const gifAnchor = document.getElementById('chat-gif-popover');
  if (!anchor && !gifAnchor) return;
  const emojiOpen = anchor && !anchor.hidden;
  const gifOpen = gifAnchor && !gifAnchor.hidden;
  if (!emojiOpen && !gifOpen) return;
  const withinPopover = e.target.closest('.chat-popover');
  const isToggleBtn = e.target.closest('#chat-emoji-btn, #chat-gif-btn');
  if (!withinPopover && !isToggleBtn) closeChatPickers();
});

/* ============================================================
   HOMEWORK HUB (Phase 3)
   Server-sourced (family/kid-scoped, see lib/homework.js) — never stored in
   localStorage. Grouped by due date (Overdue / Today / This week / Later),
   filtered by the kid switcher (activeKidId) + a subject dropdown. Kid
   sessions see + can complete only their own homework (also enforced
   server-side — see server.js /api/homework routes).
============================================================ */
let homeworkItems   = [];   // last-loaded list from GET /api/homework
let homeworkWorkspaceSelection = null;
let homeworkWorkspaceStatus = 'open';
let homeworkLoadState = 'idle';
let homeworkLoadToken = 0;
let editingHomeworkId = null; // set when add-homework modal is in edit mode
let activeHomeworkId  = null; // currently open in the detail modal

async function loadHomework() {
  const token = ++homeworkLoadToken;
  homeworkLoadState = 'loading';
  try {
    const items = await window.auth.getHomework(isKidSession() ? { kidId: sessionUser.kidId } : {});
    if (token !== homeworkLoadToken) return homeworkItems;
    homeworkItems = Array.isArray(items) ? items : [];
    homeworkLoadState = 'ready';
  } catch (e) {
    if (token !== homeworkLoadToken) return homeworkItems;
    // Keep the last successful snapshot; a network failure is not "all done".
    homeworkLoadState = 'error';
  }
  if (typeof scheduleReminders === 'function') scheduleReminders();
  return homeworkItems;
}

/* Local (non-persisted) due-date grouping mirroring lib/homework.js
   groupByDueDate() — kept in sync deliberately; see tests/homework.test.js
   for the server-side source of truth this must match. */
function groupHomeworkByDueDate(items) {
  const today = isoDate(new Date());
  const weekEnd = isoDate(new Date(Date.now() + 7 * 86400000));
  const groups = { overdue: [], today: [], thisWeek: [], later: [] };
  items.forEach((item) => {
    if (!item.dueDate) { groups.later.push(item); return; }
    if (item.dueDate < today) groups.overdue.push(item);
    else if (item.dueDate === today) groups.today.push(item);
    else if (item.dueDate <= weekEnd) groups.thisWeek.push(item);
    else groups.later.push(item);
  });
  return groups;
}

function updateHomeworkBadge() {
  window.FamSchoolDayNav?.refreshHomeworkBadge?.();
  const badge = document.getElementById('sidebar-homework-badge');
  if (!badge) return;
  // Today (and the sidebar badge) show the whole family, unfiltered — the
  // kid switcher lives on the Calendar screen, not the sidebar/Today.
  const groups = groupHomeworkByDueDate(homeworkItems.filter((h) => h.status !== 'done'));
  const count = groups.overdue.length + groups.today.length;
  badge.textContent = count;
  badge.hidden = count === 0;
}

function homeworkSourceBadge(source) {
  if (['school', 'school-portal', 'school-api'].includes(source)) {
    return '<span class="hw-source-badge" title="Synced from school">🎓</span>';
  }
  if (source === 'ai') return '<span class="hw-source-badge" title="Added from a photo (AI parsed)">📸</span>';
  return '<span class="hw-source-badge" title="Added manually">✏️</span>';
}

function kidNameFor(kidId) {
  const kids = (currentFamily && currentFamily.kids) || [];
  const k = kids.find((x) => x.id === kidId);
  return k ? k.name : '';
}


function populateSubjectFilter() {
  const sel = document.getElementById('homework-subject-filter');
  if (!sel) return;
  const current = sel.value;
  const subjects = Array.from(new Set(homeworkItems.map((h) => h.subject).filter(Boolean))).sort();
  sel.innerHTML = '<option value="">All subjects</option>' +
    subjects.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  if (subjects.includes(current)) sel.value = current;
}

function setHomeworkWorkspaceStatus(status) {
  homeworkWorkspaceStatus = status === 'done' ? 'done' : 'open';
  renderHomeworkHub();
  document.querySelector(`[data-homework-status="${homeworkWorkspaceStatus}"]`)?.focus();
}

function homeworkWorkspaceModel() {
  return window.famHomeworkWorkspace.project(homeworkItems, {
    kidId: isKidSession() ? sessionUser.kidId : activeKidId,
    subject: document.getElementById('homework-subject-filter')?.value || '',
    status: homeworkWorkspaceStatus,
  });
}

function homeworkDateHeading(date) {
  if (!date) return 'No due date';
  const today = isoDate(new Date());
  if (date === today) return 'Today';
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  if (date === isoDate(tomorrow)) return 'Tomorrow';
  return parseIso(date).toLocaleDateString('en-US', {weekday:'long', month:'short', day:'numeric'});
}

function renderHomeworkHub() {
  populateSubjectFilter();
  if (document.getElementById('sd-homework-root') && window.FamSchoolDayHomework) {
    window.FamSchoolDayHomework.render();
    return;
  }
  const list = document.getElementById('homework-list');
  if (!list || !window.famHomeworkWorkspace) return;
  const model = homeworkWorkspaceModel();
  const {counts, groups, visible} = model;
  if (!visible.some(item => item.id === homeworkWorkspaceSelection)) homeworkWorkspaceSelection = visible[0]?.id || null;
  const error = homeworkLoadState === 'error' ? `<div class="homework-load-error" role="alert">Couldn't refresh homework. ${homeworkItems.length ? 'Showing the last loaded assignments.' : ''}<button type="button" class="btn-link" onclick="loadHomework().then(renderHomeworkHub)">Try again</button></div>` : '';
  const empty = homeworkLoadState === 'loading' ? 'Loading assignments…' : homeworkLoadState === 'error' ? 'Assignments are temporarily unavailable.' : homeworkWorkspaceStatus === 'done' ? 'No completed assignments in this view yet.' : (homeworkItems.length ? 'No open assignments match these filters.' : 'No homework yet. Add an assignment or connect a school feed in Settings.');
  const ringKids = (currentFamily?.kids || []).filter(kid => !isKidSession() || kid.id === sessionUser.kidId);
  const ringSummary = homeworkLoadState !== 'ready' ? '' : ringKids.map(kid => { const hw = todayKidProgress(kid.id,isoDate(new Date())).homework;
    return `<button type="button" class="fr-homework-kid" onclick="setActiveKid('${todayActionIdArg(kid.id)}','homework')">${famRing({size:52,stroke:6,key:`homework-${kid.id}`,rings:[{value:hw.total ? hw.done : 1,total:hw.total || 1,color:'var(--fr-hw)'}],label:`${kid.name}: ${hw.done} of ${hw.total} homework done this week`})}<span><b>${esc(kid.name)}</b><span>${hw.left} left this week${hw.overdue ? ` · ${hw.overdue} overdue` : ''}</span></span></button>`;
  }).join('');
  list.innerHTML = `${error}<div class="fr-homework-rings">${ringSummary}</div>
    <section class="homework-overview" aria-label="Homework summary for current filters">
      <div><span>Open assignments</span><strong>${counts.open}</strong></div>
      <div><span>Due in the next 7 days</span><strong>${counts.soon}</strong></div>
      <div class="${counts.overdue ? 'needs-attention' : ''}"><span>Overdue</span><strong>${counts.overdue}</strong></div>
      <div><span>Completed</span><strong>${counts.done}<small> / ${counts.open+counts.done}</small></strong></div>
    </section>
    <div class="homework-viewbar"><h2>Assignments</h2><div class="homework-status-switch" role="group" aria-label="Assignment status">
      <button type="button" data-homework-status="open" aria-pressed="${homeworkWorkspaceStatus==='open'}" onclick="setHomeworkWorkspaceStatus('open')">To do <span>${counts.open}</span></button>
      <button type="button" data-homework-status="done" aria-pressed="${homeworkWorkspaceStatus==='done'}" onclick="setHomeworkWorkspaceStatus('done')">Completed <span>${counts.done}</span></button>
    </div></div>
    <div class="homework-workspace">
      <div class="homework-timeline">${groups.length ? groups.map(group => `<section class="homework-day${group.overdue ? ' overdue' : ''}">
        <header><h3>${esc(homeworkDateHeading(group.date))}</h3><span>${group.items.length} assignment${group.items.length===1?'':'s'}${group.overdue?' · Overdue':''}</span></header>
        <div class="homework-day-items">${group.items.map(renderHomeworkRow).join('')}</div>
      </section>`).join('') : `<div class="homework-empty-state"><span aria-hidden="true">${homeworkLoadState==='error'?'!':'✓'}</span><h3>${homeworkLoadState==='error'?'Unable to load assignments':homeworkLoadState==='loading'?'Getting your homework':homeworkWorkspaceStatus==='done'?'Completed work':'A little breathing room'}</h3><p>${empty}</p></div>`}</div>
      <aside id="homework-focus" class="homework-focus" aria-label="Selected assignment" aria-live="polite" ${visible.length?'':'hidden'}></aside>
    </div>`;
  renderHomeworkFocus();
}

function selectHomeworkAssignment(id) {
  if (!homeworkWorkspaceModel().visible.some(item => item.id === id)) return;
  homeworkWorkspaceSelection = id;
  if (window.matchMedia('(max-width: 850px)').matches) { openHomeworkDetail(id); return; }
  document.querySelectorAll('.homework-row').forEach(row => {
    const selected = row.dataset.hwId === id;
    row.classList.toggle('selected', selected);
    row.querySelector('.hw-row-main')?.setAttribute('aria-pressed', String(selected));
  });
  renderHomeworkFocus();
}

function renderHomeworkFocus() {
  const el = document.getElementById('homework-focus');
  const item = homeworkWorkspaceModel().visible.find(item => item.id === homeworkWorkspaceSelection);
  if (!el || !item) return;
  const id = todayActionIdArg(item.id);
  const checklist = item.checklist || [];
  const done = checklist.filter(step => step.done).length;
  el.innerHTML = `<div class="homework-focus-eyebrow">In focus <span>${['school','school-portal','school-api'].includes(item.source)?'School assignment':'Assignment'}</span></div>
    <div class="homework-focus-subject">${esc(item.subject || 'Homework')}<span>${esc(kidNameFor(item.kidId))}</span></div>
    <h2>${esc(item.title)}</h2>
    <dl><div><dt>Due</dt><dd>${esc(homeworkDateHeading(item.dueDate))}${item.dueTime ? ' · '+esc(fmt12(item.dueTime)) : ''}</dd></div><div><dt>Estimated effort</dt><dd>${window.famHomeworkWorkspace.effort(item.effortMin)}</dd></div></dl>
    ${item.notes ? `<div class="homework-focus-notes"><h3>Instructions</h3><p>${esc(item.notes)}</p></div>` : ''}
    ${checklist.length ? `<div class="homework-focus-progress"><h3>${done} of ${checklist.length} steps complete</h3><progress value="${done}" max="${checklist.length}" aria-label="Assignment steps completed"></progress><ul>${checklist.slice(0,5).map(step=>`<li>${step.done?'✓':'○'} ${esc(step.text)}</li>`).join('')}</ul></div>` : ''}
    <button type="button" class="btn-primary" onclick="openHomeworkDetail('${id}')">Open assignment <span aria-hidden="true">↗</span></button>
    <p class="homework-focus-hint">${isKidSession() ? 'Take it one step at a time.' : 'A shared view. Students manage their own progress.'}</p>`;
}

// "Plan a work session" from a homework row (canvas 1c's inline hint) — thin
// wrapper around the existing detail-modal action (planWorkSessionForCurrentHomework)
// so the row doesn't need its own copy of that logic.
function planWorkSessionFor(id) {
  activeHomeworkId = id;
  planWorkSessionForCurrentHomework();
}

function homeworkMetaLine(item) {
  const checklistTotal = (item.checklist || []).length;
  if (checklistTotal) {
    const done = item.checklist.filter((c) => c.done).length;
    return `${done} of ${checklistTotal} steps done`;
  }
  if (['school', 'school-portal', 'school-api'].includes(item.source)) {
    const feed = item.subject ? esc(item.subject) : 'the school calendar';
    const effort = item.effortMin ? ` · ${window.famHomeworkWorkspace.effort(item.effortMin)} estimated` : '';
    return `Synced from ${feed}${effort}`;
  }
  if (item.effortMin) return `~${item.effortMin} min effort`;
  if (isKidSession() || item.status === 'done') return '';
  return `<a href="#" class="hw-meta-link" onclick="event.stopPropagation();planWorkSessionFor('${item.id}');return false">Plan a work session → adds a calendar block</a>`;
}

function renderHomeworkRow(item) {
  const done = item.status === 'done';
  const today = isoDate(new Date());
  const overdue = !done && item.dueDate && item.dueDate < today;
  const isToday = !done && item.dueDate === today;
  const dueClass = overdue ? 'hw-due-overdue' : (isToday ? 'hw-due-today' : '');
  const dueText = item.dueDate ? (isToday ? 'Today' : esc(formatShort(parseIso(item.dueDate)))) : '';
  const kidColor = item.kidId ? kidColorFor(item.kidId) : null;
  const kidTag = (!isKidSession() && item.kidId) ? `
    <span class="hw-kid-tag" style="color:${kidColor || 'var(--text-2)'}">
      ${kidAvatarMarkup(item.kidId)}${esc(kidNameFor(item.kidId))}
    </span>` : '';
  const progressControl = isKidSession()
    ? `<button class="hw-check${done ? ' checked' : ''}${overdue ? ' hw-check-overdue' : ''}" onclick="event.stopPropagation();toggleHomeworkDone('${item.id}')" title="${done ? 'Mark as not done' : 'Mark as done'}" aria-label="Toggle done">${done ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}</button>`
    : `<span class="hw-check${done ? ' checked' : ''}${overdue ? ' hw-check-overdue' : ''}" aria-label="${done ? 'Completed' : 'Not completed'}">${done ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}</span>`;

  return `
    <div class="homework-row${done ? ' hw-done' : ''}${item.id === homeworkWorkspaceSelection ? ' selected' : ''}" data-hw-id="${esc(item.id)}">
      ${progressControl}
      <button type="button" class="hw-row-main" onclick="selectHomeworkAssignment('${todayActionIdArg(item.id)}')" aria-pressed="${item.id === homeworkWorkspaceSelection}">
        <span class="hw-row-title-line"><span class="hw-row-title">${esc(item.title)}</span></span>
        <span class="hw-row-sub">${item.subject ? `<span class="hw-subject-text">${esc(item.subject)}</span>` : ''}${kidTag}${item.effortMin ? `<span>${window.famHomeworkWorkspace.effort(item.effortMin)} estimated</span>` : ''}${['school','school-portal','school-api'].includes(item.source)?'<span class="hw-synced">School synced</span>':''}</span>
      </button>
      <span class="hw-row-chevron" aria-hidden="true">›</span>
    </div>`;
}

async function toggleHomeworkDone(id) {
  if (!isKidSession()) return;
  const item = homeworkItems.find((h) => h.id === id);
  if (!item) return;
  const nextStatus = item.status === 'done' ? 'todo' : 'done';
  try {
    const res = await window.auth.updateHomework(id, { status: nextStatus });
    const idx = homeworkItems.findIndex((h) => h.id === id);
    if (idx >= 0) homeworkItems[idx] = res.homework;
    renderHomeworkHub();
    scheduleReminders();
    if (nextStatus === 'done') {
      toast('Nice work! ✅');
      if (isKidSession()) celebrateHomeworkDone();
    }
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

/* ============================================================
   TODAY SCREEN (the new landing view — canvas 1a/1f/1g)
   Merges real data only: today's schedule (visibleEvents), homework due
   (homeworkItems), and real homework-completion-this-week for the design's
   one required gradient "momentum" element. Habits/goals have no data model
   yet (Goals tab is an unbuilt placeholder) — that card renders an honest
   empty state instead of invented numbers. The Daily 5 card below reuses
   the existing quote/word/quiz/news widgets verbatim (see index.html).
============================================================ */
/* Today icon set — one 24px grid, 2px round strokes, matching the sidebar.
   Icons are decorative (aria-hidden); the control text or aria-label names
   the action. Use these instead of emoji in Today chrome. */
const TODAY_ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  cart: '<path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.3"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  jar: '<path d="M8 3h8M7 6h10M7.5 6v12.5A2.5 2.5 0 0 0 10 21h4a2.5 2.5 0 0 0 2.5-2.5V6"/><path d="M7.5 11h9"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  flame: '<path d="M12 3c1 3-3 4.5-3 8a3.5 3.5 0 0 0 7 0c0-1.5-.7-2.6-1.5-3.5.2 1-.3 2-1.5 2.5.6-2-1-4.5-1-7z" fill="currentColor" stroke="none"/>',
  pin: '<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3z"/><path d="M12 14v7"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h14"/>',
  quote: '<path d="M7 11H4.5A1.5 1.5 0 0 1 3 9.5v-3A1.5 1.5 0 0 1 4.5 5h3A1.5 1.5 0 0 1 9 6.5V12a6 6 0 0 1-4 5.6"/><path d="M18 11h-2.5A1.5 1.5 0 0 1 14 9.5v-3A1.5 1.5 0 0 1 15.5 5h3A1.5 1.5 0 0 1 20 6.5V12a6 6 0 0 1-4 5.6"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7.5 9h6M7.5 12.5h6M7.5 16h3.5"/>',
  puzzle: '<path d="M9 4.5a2 2 0 0 1 4 0V6h3a1 1 0 0 1 1 1v3h-1.5a2 2 0 0 0 0 4H17v3a1 1 0 0 1-1 1h-3v-1.5a2 2 0 0 0-4 0V18H6a1 1 0 0 1-1-1v-3h1.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h3z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  bowl: '<path d="M4 13h16a1 1 0 0 1 1 1 7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7 1 1 0 0 1 1-1Z"/><path d="M9 8c0-1 1-1.5 1-2.5S9 4 9 3"/><path d="M14 8c0-1 1-1.5 1-2.5S14 4 14 3"/>',
};
function todayIcon(name, size = 16) {
  const paths = TODAY_ICONS[name];
  if (!paths) return '';
  return `<svg class="today-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}

function todaySetupFocusTarget(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  const focusable = target.matches && target.matches('button, input, select, textarea, a, [tabindex]')
    ? target
    : target.querySelector && target.querySelector('button, input, select, textarea, a, [tabindex]');
  if (focusable && typeof focusable.focus === 'function') {
    focusable.focus({ preventScroll: true });
  }
}

function takeTodaySetupStep(stepId) {
  if (isKidSession() || !currentFamily) return;
  if (stepId === 'action') {
    openTodayActionComposer();
    return;
  }
  switchNavTab('settings');
  showSettingsSection(stepId === 'school' ? 'school' : 'family');
  if (stepId === 'kid') document.getElementById('add-kid-form')?.closest('details')?.setAttribute('open', '');
  const target = {
    kid: '#add-kid-form',
    parent: '#co-parent-invite',
    school: '#school-calendars-card',
  }[stepId];
  if (target) setTimeout(() => todaySetupFocusTarget(target), 0);
}

function skipTodaySetup() {
  if (isKidSession() || !currentFamily || !window.famTodaySetupGuide) return;
  window.famTodaySetupGuide.setSkipped(currentFamily.id, true);
  renderTodaySetupCard();
}

function renderTodaySetupCard() {
  const card = document.getElementById('today-setup-card');
  const content = document.getElementById('today-setup-content');
  if (!card || !content) return;
  if (isKidSession() || !currentFamily || !window.famTodaySetupGuide) {
    card.hidden = true;
    content.innerHTML = '';
    return;
  }

  const guide = window.famTodaySetupGuide;
  const state = guide.derive(currentFamily, schoolFeedsInfo, todayActionItems, todayActionQueueState);
  const skipped = guide.isSkipped(currentFamily.id);
  if (state.complete || skipped) {
    card.hidden = true;
    card.classList.remove('today-setup-complete', 'today-setup-skipped');
    content.innerHTML = '';
    return;
  }

  card.hidden = false;
  card.classList.remove('today-setup-complete', 'today-setup-skipped');

  const skipBtn = document.getElementById('today-setup-skip-btn');
  if (skipBtn) skipBtn.hidden = false;

  // Only what is left to do; progress lives in the card's head.
  const progress = document.getElementById('today-setup-progress');
  if (progress) progress.textContent = `${state.steps.filter((step) => step.complete).length} of ${state.steps.length} set up`;
  content.innerHTML = `<ol class="today-setup-steps">${state.steps.filter((step) => !step.complete).map((step) => {
    const control = step.pending
      ? '<span class="today-setup-step-pending">Checking…</span>'
      : `<button type="button" class="today-mini-btn today-setup-step-action" onclick="takeTodaySetupStep('${step.id}')">${step.id === 'action' ? 'Add action' : step.id === 'parent' ? 'Invite parent' : step.id === 'school' ? 'Connect calendar' : 'Add kid'}</button>`;
    return `<li class="today-setup-step">
      <div class="today-setup-step-copy"><div class="today-setup-step-title">${step.label}</div><p>${step.description}</p></div>
      <div class="today-setup-step-meta">${control}</div>
    </li>`;
  }).join('')}</ol>`;
}

function todayActionIdArg(id) {
  return String(id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]/g, '');
}

function todayActionParentOptions() {
  const seen = new Set();
  const parents = [];
  const source = (currentFamily && currentFamily.parents) ||
    ((currentFamily && currentFamily.parentIds) || []).map((id) => ({ id, name: '' }));
  source.forEach((parent) => {
    if (!parent || !parent.id || seen.has(parent.id)) return;
    seen.add(parent.id);
    parents.push({ id: parent.id, name: parent.name || (sessionUser && parent.id === sessionUser.id ? sessionUser.name : '') || 'Parent' });
  });
  if (!isKidSession() && sessionUser && !seen.has(sessionUser.id)) {
    parents.unshift({ id: sessionUser.id, name: sessionUser.name || 'You' });
  }
  return parents;
}

function renderTodayActionAssigneeOptions() {
  const select = document.getElementById('today-action-assignee');
  if (!select) return;
  const previous = select.value || 'family';
  const parents = todayActionParentOptions();
  const kids = (currentFamily && currentFamily.kids) || [];
  let html = '<option value="family">Family / shared</option>';
  if (parents.length) {
    html += '<optgroup label="Parents">' + parents.map((parent) =>
      `<option value="parent:${todayActionIdArg(parent.id)}">${esc(parent.id === (sessionUser && sessionUser.id) ? 'You' : parent.name)}</option>`
    ).join('') + '</optgroup>';
  }
  if (kids.length) {
    html += '<optgroup label="Kids">' + kids.map((kid) =>
      `<option value="kid:${todayActionIdArg(kid.id)}">${esc(kid.name)}</option>`
    ).join('') + '</optgroup>';
  }
  select.innerHTML = html;
  const values = Array.from(select.options).map((option) => option.value);
  select.value = values.includes(previous) ? previous : 'family';
}

function todayActionAssigneeLabel(action) {
  if (!action || action.assigneeType === 'family') return 'Family / shared';
  if (action.assigneeType === 'parent') {
    const parent = todayActionParentOptions().find((item) => item.id === action.assigneeId);
    if (parent && sessionUser && parent.id === sessionUser.id) return 'You';
    return parent ? parent.name : 'Parent';
  }
  const kidId = action.assigneeId || action.kidId;
  return kidNameFor(kidId) || 'Kid';
}

function todayActionSourceLabel(sourceType) {
  const labels = {
    manual: 'Manual',
    homework: 'Homework',
    calendar: 'Calendar',
    meal: 'Dinner',
    trip: 'Trip',
    chat: 'Chat',
    school: 'School',
  };
  return labels[sourceType] || (sourceType ? String(sourceType) : '');
}

function todayActionDueLabel(action, now) {
  const due = window.famActionQueue && window.famActionQueue.effectiveDue(action, now);
  if (!due) return { text: 'No date', className: '' };
  const today = isoDate(now);
  const tomorrow = isoDate(new Date(now.getTime() + 86400000));
  let dayText;
  let className = '';
  if (due.date < today) {
    dayText = 'Overdue';
    className = 'overdue';
  } else if (due.date === today) {
    dayText = 'Today';
    className = 'today';
  } else if (due.date === tomorrow) {
    dayText = 'Tomorrow';
  } else {
    dayText = formatShort(parseIso(due.date));
  }
  const withTime = due.time ? `${dayText} · ${fmt12(due.time)}` : dayText;
  return {
    text: due.snoozed ? `Snoozed until ${withTime}` : withTime,
    className,
  };
}

// The server scopes kid responses to shared actions plus the signed-in kid's
// own actions. Keep this client guard explicit as a presentation/mutation
// affordance only; the API remains authoritative for every write.
function todayActionCanManageForViewer(action, kidSession, ownKidId) {
  if (!action) return false;
  if (!kidSession) return action.sourceType !== 'homework';
  if (!ownKidId) return false;
  return action.assigneeType === 'kid' &&
    (action.assigneeId === ownKidId || action.kidId === ownKidId);
}

function todayActionCanManage(action) {
  return todayActionCanManageForViewer(
    action,
    isKidSession(),
    sessionUser && sessionUser.kidId
  );
}

function todayActionCanDeleteForViewer(kidSession) {
  return !kidSession;
}

function todayActionSnoozeOptions(action) {
  const id = todayActionIdArg(action.id);
  const title = esc(action.title || 'action');
  return `<details class="today-action-menu" name="family-action-menu">
    <summary aria-label="Snooze or manage ${title}" title="Snooze or manage action">${todayIcon('clock', 14)}<span>Snooze</span></summary>
    <div class="today-action-popover">
      <span class="today-action-popover-label">Remind me</span>
      <button type="button" onclick="snoozeTodayAction('${id}','later-today',this)">Later today <span>+2 hours</span></button>
      <button type="button" onclick="snoozeTodayAction('${id}','tomorrow',this)">Tomorrow <span>9:00 am</span></button>
      <button type="button" onclick="snoozeTodayAction('${id}','next-week',this)">Next week <span>9:00 am</span></button>
      ${todayActionCanDeleteForViewer(isKidSession()) ? `<button type="button" class="today-action-remove" onclick="this.closest('details').open=false;deleteTodayAction('${id}')">Delete action</button>` : ''}
    </div>
  </details>`;
}

function snoozeTodayAction(id, preset, button) {
  if (button) button.closest('details').open = false;
  return snoozeTodayActionFromSelect({ value: preset }, id);
}

// Today's preview rows carry one control (the ring, or Review homework);
// the all-actions dialog passes withMenu to add snooze/delete.
function renderTodayActionRow(action, now, withMenu = false) {
  const reviewHomework = !isKidSession() && action.sourceType === 'homework';
  const canManage = todayActionCanManage(action);
  const id = todayActionIdArg(action.id);
  const idAttr = esc(action.id);
  const title = esc(action.title || 'Untitled action');
  const due = todayActionDueLabel(action, now);
  const source = todayActionSourceLabel(action.sourceType);
  const snoozed = action.status === 'snoozed' && due.text.indexOf('Snoozed until') === 0;
  const kidId = action.kidId || action.assigneeId;

  const lead = `<span class="today-action-lead">${kidNameFor(kidId) ? kidAvatarMarkup(kidId) : '<span class="fr-family-badge" aria-hidden="true">F</span>'}</span>`;
  const meta = [
    `<span class="today-action-context">${reviewHomework ? `Homework due for ${esc(kidNameFor(kidId) || 'your child')}` : esc(todayActionAssigneeLabel(action))}</span>`,
    !reviewHomework && source ? `<span class="today-action-source">${esc(source)}</span>` : '',
    `<span class="today-action-due ${due.className}">${esc(due.text)}</span>`,
    snoozed ? '<span class="today-action-snoozed">Snoozed</span>' : ''
  ].filter(Boolean).join('');
  const controls = reviewHomework
    ? `<button type="button" class="btn-primary today-review-btn" onclick="reviewTodayHomework('${todayActionIdArg(action.sourceId || '')}')" aria-label="Review homework">Review</button>`
    : canManage ? `<button type="button" class="btn-secondary today-action-done" onclick="completeTodayAction('${id}')" aria-label="Mark ${title} complete">Done ${todayIcon('check',14)}</button>${withMenu ? todayActionSnoozeOptions(action) : ''}` : '';

  return `<article class="today-action-row" data-action-id="${idAttr}">
    ${lead}
    <div class="today-action-body">
      <div class="today-action-title">${title}</div>
      <div class="today-action-meta">${meta}</div>
      ${withMenu && action.notes ? `<div class="today-action-notes">${esc(action.notes)}</div>` : ''}
    </div>
    ${controls ? `<div class="today-action-controls">${controls}</div>` : ''}
  </article>`;
}

async function reviewTodayHomework(id) {
  switchNavTab('homework');
  if (!homeworkItems.some((item) => item.id === id)) await loadHomework();
  if (homeworkItems.some((item) => item.id === id)) openHomeworkDetail(id);
  else toast('This assignment could not be loaded. Try refreshing Homework.');
}

function renderTodayActionSection(title, entries, now, id, laterCount) {
  if (!entries.length) return '';
  return `<section class="today-action-section" aria-labelledby="${id}">
    <div class="today-action-section-header">
      <h3 class="today-action-section-title" id="${id}">${title}</h3>
      <span class="today-action-section-count">${entries.length}</span>
    </div>
    ${laterCount ? `<div class="today-actions-later-note">${laterCount} action${laterCount === 1 ? '' : 's'} due later</div>` : ''}
    <div class="today-action-list">${entries.map((entry) => renderTodayActionRow(entry.action || entry, now, true)).join('')}</div>
  </section>`;
}

function renderTodayCompletedSection(items) {
  if (!items.length) return '';
  const visible = items.slice(0, 5);
  return `<section class="today-action-section" aria-labelledby="today-actions-completed-label">
    <div class="today-action-section-header">
      <h3 class="today-action-section-title" id="today-actions-completed-label">Completed</h3>
      <span class="today-action-section-count">${items.length}</span>
    </div>
    <div class="today-action-completed-list">
      ${visible.map((action) => `<div class="today-action-completed-row">
        <span class="today-action-completed-mark" aria-hidden="true">✓</span>
        <span>${esc(action.title || 'Untitled action')}</span>
        <span class="today-action-assignee">${esc(todayActionAssigneeLabel(action))}</span>
        ${todayActionCanDeleteForViewer(isKidSession()) ? `<button type="button" class="btn-link-danger today-action-delete" onclick="deleteTodayAction('${todayActionIdArg(action.id)}')" aria-label="Delete completed ${esc(action.title || 'action')}">Delete</button>` : ''}
      </div>`).join('')}
      ${items.length > visible.length ? `<div class="today-action-more">${items.length - visible.length} more completed</div>` : ''}
    </div>
  </section>`;
}

function renderTodayActionRoleCopy() {
  const titleEl = document.getElementById('today-actions-title');
  if (titleEl) titleEl.textContent = isKidSession() ? 'Your day' : 'Needs you';
}

function openAllFamilyActions() {
  renderAllFamilyActions();
  const dialog = document.getElementById('family-actions-dialog');
  if (dialog && !dialog.open) dialog.showModal();
}

function renderAllFamilyActions() {
  const list = document.getElementById('family-actions-dialog-list');
  if (!list || !window.famActionQueue) return;
  const now = new Date();
  const groups = window.famActionQueue.groupActions(todayActionItems, now);
  const rows = groups.now.concat(groups.next7, groups.sharedNoDate, groups.later);
  list.innerHTML = rows.map((action) => renderTodayActionRow(action, now, true)).join('') + renderTodayCompletedSection(groups.completed);
  if (!todayActionItems.length) list.innerHTML = '<p class="today-actions-empty">No family actions yet.</p>';
}

// Native details/summary keeps keyboard interaction without a custom menu
// widget. Escape and outside-click close popovers without moving focus away.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const menu = document.querySelector('.today-action-menu[open]');
  if (menu) { event.preventDefault(); menu.open = false; menu.querySelector('summary').focus(); }
});
document.addEventListener('click', (event) => {
  document.querySelectorAll('.today-action-menu[open]').forEach((menu) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});

function renderTodayActionQueue() {
  const listEl = document.getElementById('today-actions-list');
  if (!listEl) return;
  renderTodayActionRoleCopy();
  renderTodayActionAssigneeOptions();

  const addBtn = document.getElementById('today-action-add-btn');
  if (addBtn) {
    addBtn.hidden = isKidSession();
    addBtn.setAttribute('aria-expanded', String(!document.getElementById('today-action-composer')?.hidden));
  }

  const statusEl = document.getElementById('today-actions-status');
  const loadingWithoutData = todayActionQueueState === 'loading' && !todayActionItems.length;
  if (statusEl) {
    if (todayActionQueueState === 'error') {
      const message = todayActionQueueError || 'The action queue is unavailable right now.';
      statusEl.innerHTML = `<div class="today-actions-error" role="alert"><span>${esc(message)}</span><button type="button" class="today-mini-btn" onclick="loadFamilyActions()">Try again</button></div>`;
    } else if (loadingWithoutData) {
      statusEl.innerHTML = '<div class="today-actions-state" aria-busy="true">Loading family actions…</div>';
    } else if (todayActionQueueState === 'loading') {
      statusEl.innerHTML = '<div class="today-actions-state" aria-busy="true">Updating the family queue…</div>';
    } else {
      statusEl.innerHTML = '';
    }
  }

  listEl.setAttribute('aria-busy', String(todayActionQueueState === 'loading'));
  if (!window.famActionQueue) {
    listEl.innerHTML = '<div class="today-actions-error" role="alert">The action queue could not load. Please refresh and try again.</div>';
    return;
  }
  const now = new Date();
  const viewerItems = isKidSession() ? todayActionItems.filter(todayActionCanManage) : todayActionItems;
  const preview = window.famActionQueue.previewActions(viewerItems, now);
  const canShowContents = todayActionQueueState === 'ready' || todayActionItems.length > 0;
  const eligible = viewerItems.filter((item) => item && item.status !== 'done' &&
    !(item.status === 'snoozed' && Date.parse(item.snoozedUntil) > now.getTime()));
  const nowGroup = window.famActionQueue.groupActions(eligible, now).now;
  const count = document.getElementById('today-actions-count');
  if (count) { count.innerHTML = `See all ${eligible.length} ${todayIcon('arrow',14)}`; count.hidden = !canShowContents; }
  const cleared = viewerItems.filter(item => item.status === 'done' && item.completedAt && isoDate(new Date(item.completedAt)) === isoDate(now)).length;
  const ring = document.getElementById('today-parent-ring');
  if (ring) {
    ring.innerHTML = !canShowContents
      ? `<div class="fr-ring-skeleton" aria-label="${loadingWithoutData ? 'Loading actions' : 'Actions unavailable'}"></div><span class="fr-ring-loading">${loadingWithoutData ? 'Loading…' : 'Unavailable'}</span>`
      : famRing({ size:188, stroke:18, key:'needs-you', rings:[{ value:cleared,total:cleared + nowGroup.length,color:'var(--fr-you)',radius:80 }], label:`${eligible.length} ${isKidSession() ? 'things to do' : 'things need you'}, ${cleared} cleared today` }) +
        `<div class="fr-ring-center"><b>${eligible.length || (cleared ? '✓' : '0')}</b><span>${eligible.length ? isKidSession() ? 'To do' : 'Need you' : 'All clear'}</span><small>${cleared} cleared today</small></div>`;
  }
  let emptyStateHtml = `<div class="today-actions-empty"><strong>All clear.</strong><p>Nothing waiting right now.</p><button type="button" class="today-link" onclick="openAllFamilyActions()">Family actions ${todayIcon('arrow',14)}</button></div>`;
  if (!isKidSession()) {
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowIso = isoDate(tomorrow);
    const calEvents = typeof allEvents === 'function' ? eventsOnDay(allEvents(), tomorrowIso) : [];
    const tomorrowActions = todayActionItems.filter(item => {
      if (!item || item.status === 'done') return false;
      const due = window.famActionQueue ? window.famActionQueue.effectiveDue(item, now) : null;
      return due && due.date === tomorrowIso;
    }).map(item => {
      const due = window.famActionQueue.effectiveDue(item, now);
      return { title: item.title, time: due ? due.time : null };
    });
    const tomorrowItems = [
      ...calEvents.map(e => ({ title: e.title, time: e.time || (e.start && e.start.includes('T') ? e.start.slice(11, 16) : null) })),
      ...tomorrowActions
    ];
    const calm = window.famTodayCalm ? window.famTodayCalm.calmToday({ now, needsYouCount: eligible.length, tomorrowItems }) : null;
    if (calm && calm.calmLine) {
      emptyStateHtml = `<div class="today-actions-empty today-calm-state"><p class="today-calm-line">${esc(calm.calmLine)}</p>${calm.tomorrowLine ? `<p class="today-calm-tomorrow">${esc(calm.tomorrowLine)}</p>` : ''}<button type="button" class="today-link" onclick="openAllFamilyActions()">Family actions ${todayIcon('arrow',14)}</button></div>`;
    }
  }
  listEl.innerHTML = preview.map((action) => renderTodayActionRow(action, now)).join('') ||
    (canShowContents ? emptyStateHtml : loadingWithoutData ? '<div class="fr-row-skeleton"></div><div class="fr-row-skeleton"></div>' : '');
  const footer = document.getElementById('today-actions-footer');
  if (footer) footer.innerHTML = eligible.length > preview.length
    ? `<button type="button" class="family-actions-view-all today-link" onclick="openAllFamilyActions()">+${eligible.length - preview.length} more ${todayIcon('arrow',14)}</button>` : '';
  const dialog = document.getElementById('family-actions-dialog');
  if (dialog && dialog.open) renderAllFamilyActions();

  const summaryNeedsEl = document.getElementById('today-summary-needs');
  if (summaryNeedsEl) {
    if (!canShowContents) {
      summaryNeedsEl.innerHTML = '';
    } else {
      const todayIso = isoDate(now);
      const overdueCount = nowGroup.filter((action) => {
        const due = window.famActionQueue.effectiveDue(action, now);
        return due && due.date < todayIso;
      }).length;
      summaryNeedsEl.innerHTML = overdueCount ? `<span class="is-overdue">${overdueCount} overdue</span>` : 'Nothing overdue';
    }
  }
}

async function loadFamilyActions() {
  if (!sessionUser || !window.auth || typeof window.auth.getFamilyActions !== 'function') return [];
  const token = ++todayActionLoadToken;
  todayActionQueueState = 'loading';
  todayActionQueueError = '';
  renderTodaySetupCard();
  renderTodayActionQueue();
  try {
    const items = await window.auth.getFamilyActions();
    if (token !== todayActionLoadToken) return todayActionItems;
    todayActionItems = Array.isArray(items) ? items : [];
    todayActionQueueState = 'ready';
    todayActionQueueError = '';
  } catch (err) {
    if (token !== todayActionLoadToken) return todayActionItems;
    todayActionQueueState = 'error';
    todayActionQueueError = (err && err.message) || 'Could not load family actions.';
  }
  renderTodaySetupCard();
  renderTodayActionQueue();
  return todayActionItems;
}

function openTodayActionComposer() {
  if (isKidSession()) return;
  todayActionComposerSource = null;
  const composer = document.getElementById('today-action-composer');
  const addBtn = document.getElementById('today-action-add-btn');
  if (!composer) return;
  renderTodayActionAssigneeOptions();
  composer.hidden = false;
  if (addBtn) addBtn.setAttribute('aria-expanded', 'true');
  const errorEl = document.getElementById('today-action-form-error');
  if (errorEl) { errorEl.textContent = ''; errorEl.hidden = true; }
  const titleInput = document.getElementById('today-action-title');
  if (titleInput) titleInput.setAttribute('aria-invalid', 'false');
  const titleEl = document.getElementById('today-action-title');
  if (titleEl) titleEl.focus();
}

function openTodayActionComposerFromChatMessage(id) {
  if (isKidSession()) return;
  const message = chatMessages.find((item) => item && String(item.id) === String(id));
  if (!chatMessageCanAddToToday(message)) return;

  openTodayActionComposer();
  todayActionComposerSource = { sourceType: 'chat', sourceId: message.id };

  const composer = document.getElementById('today-action-composer');
  const titleEl = document.getElementById('today-action-title');
  if (titleEl) {
    titleEl.value = todayActionTitleFromChatMessage(message.text);
    titleEl.setAttribute('aria-invalid', 'false');
  }
  if (composer && typeof composer.scrollIntoView === 'function') {
    composer.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (titleEl && typeof titleEl.focus === 'function') titleEl.focus();
}

function closeTodayActionComposer() {
  const composer = document.getElementById('today-action-composer');
  const addBtn = document.getElementById('today-action-add-btn');
  if (composer) composer.hidden = true;
  if (addBtn) addBtn.setAttribute('aria-expanded', 'false');
  todayActionComposerSource = null;
  const form = document.getElementById('today-action-form');
  if (form) form.reset();
  const errorEl = document.getElementById('today-action-form-error');
  if (errorEl) { errorEl.textContent = ''; errorEl.hidden = true; }
  const titleInput = document.getElementById('today-action-title');
  if (titleInput) titleInput.setAttribute('aria-invalid', 'false');
}

function setTodayActionFormError(message) {
  const errorEl = document.getElementById('today-action-form-error');
  if (!errorEl) return;
  errorEl.textContent = message || '';
  errorEl.hidden = !message;
  const titleEl = document.getElementById('today-action-title');
  if (titleEl) titleEl.setAttribute('aria-invalid', String(!!message));
}

async function saveTodayAction(event) {
  event.preventDefault();
  if (isKidSession()) return;
  const titleEl = document.getElementById('today-action-title');
  const dueDateEl = document.getElementById('today-action-due-date');
  const dueTimeEl = document.getElementById('today-action-due-time');
  const assigneeEl = document.getElementById('today-action-assignee');
  const notesEl = document.getElementById('today-action-notes');
  const title = titleEl ? titleEl.value.trim() : '';
  if (!title) {
    setTodayActionFormError('Add a short title so everyone knows the next step.');
    if (titleEl) titleEl.focus();
    return;
  }
  const assigneeValue = assigneeEl ? assigneeEl.value : 'family';
  const split = assigneeValue.split(':');
  const payload = {
    title,
    notes: notesEl ? notesEl.value.trim() : '',
    dueDate: dueDateEl && dueDateEl.value ? dueDateEl.value : null,
    dueTime: dueTimeEl && dueTimeEl.value ? dueTimeEl.value : null,
    assigneeType: split[0] || 'family',
  };
  if (split[1]) payload.assigneeId = split.slice(1).join(':');
  Object.assign(payload, todayActionSourcePayload(todayActionComposerSource));

  const saveBtn = document.getElementById('today-action-save-btn');
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Adding…'; }
  setTodayActionFormError('');
  try {
    await window.auth.createFamilyAction(payload);
    closeTodayActionComposer();
    toast('Action added to the family queue.');
    await loadFamilyActions();
  } catch (err) {
    setTodayActionFormError((err && err.message) || 'Could not add that action.');
  } finally {
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Add action'; }
  }
}

function findTodayAction(id) {
  return todayActionItems.find((action) => action && action.id === id) || null;
}

let todayActionMutationIds = new Set();

async function completeTodayAction(id) {
  const action = findTodayAction(id);
  if (!action || !todayActionCanManage(action) || todayActionMutationIds.has(id)) return;
  todayActionMutationIds.add(id);

  // Signature "the stack advances" motion: mark the row before the network
  // round-trip so it collapses immediately; a failure below restores it.
  const listEl = document.getElementById('today-actions-list');
  const row = listEl && Array.from(listEl.children).find((el) => el.dataset && el.dataset.actionId === String(id));
  if (row) {
    row.style.maxHeight = row.getBoundingClientRect().height + 'px';
    void row.offsetHeight;
    row.classList.add('is-completing');
    if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      await new Promise((resolve) => setTimeout(resolve, 280));
    }
  }
  try {
    await window.auth.updateFamilyAction(id, { status: 'done' });
    toast('Nice work — action complete.');
    await loadFamilyActions();
  } catch (err) {
    if (row) { row.classList.remove('is-completing'); row.style.maxHeight = ''; }
    toast(`❌ ${(err && err.message) || 'Could not complete that action.'}`);
  } finally {
    todayActionMutationIds.delete(id);
  }
}

async function snoozeTodayActionFromSelect(select, id) {
  const preset = select ? select.value : '';
  if (select) select.value = '';
  if (!preset) return;
  const action = findTodayAction(id);
  if (!action || !todayActionCanManage(action) || todayActionMutationIds.has(id)) return;
  const snoozedUntil = window.famActionQueue && window.famActionQueue.snoozeUntil(preset, new Date());
  if (!snoozedUntil) return;
  todayActionMutationIds.add(id);
  try {
    await window.auth.updateFamilyAction(id, { status: 'snoozed', snoozedUntil });
    toast('Action snoozed for later.');
    await loadFamilyActions();
  } catch (err) {
    toast(`❌ ${(err && err.message) || 'Could not snooze that action.'}`);
  } finally {
    todayActionMutationIds.delete(id);
  }
}

async function deleteTodayAction(id) {
  const action = findTodayAction(id);
  if (!action || isKidSession() || todayActionMutationIds.has(id)) return;
  if (!confirm(`Delete “${action.title}” from the family queue?`)) return;
  todayActionMutationIds.add(id);
  try {
    await window.auth.deleteFamilyAction(id);
    toast('Action removed.');
    await loadFamilyActions();
  } catch (err) {
    toast(`❌ ${(err && err.message) || 'Could not delete that action.'}`);
  } finally {
    todayActionMutationIds.delete(id);
  }
}

// SVG-only metric rings. History is scoped to this account/family/day so a
// re-render animates a recorded change, never another person's progress.
const famRingHistory = new Map();
function famRing({ size = 156, stroke = 14, rings, label, key = '' }) {
  const center = size / 2;
  const scope = typeof sessionUser === 'undefined' ? '' : `${sessionUser?.id}:${currentFamily?.id}:${isoDate(new Date())}`;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const description = label || rings.map(r => `${r.label || 'Progress'}: ${r.total > 0 ? `${r.value} of ${r.total}` : 'none yet'}`).join(', ');
  const circles = rings.map((ring, index) => {
    const radius = ring.radius ?? center - stroke / 2 - 5 - index * (stroke + 4);
    const circumference = 2 * Math.PI * radius;
    const fraction = ring.total > 0 ? Math.min(1, Math.max(0, ring.value / ring.total)) : 0;
    const historyKey = `${scope}:${key}:${size}:${radius}:${ring.color}`;
    const previous = key ? famRingHistory.get(historyKey) : undefined;
    if (key) famRingHistory.set(historyKey, fraction);
    const changed = previous !== undefined && previous !== fraction && !reduced;
    const increased = changed && fraction > previous;
    const color = esc(ring.color);
    const dash = `${(fraction * circumference).toFixed(3)} ${circumference.toFixed(3)}`;
    const angle = fraction * 2 * Math.PI - Math.PI / 2;
    const x = center + radius * Math.cos(angle), y = center + radius * Math.sin(angle);
    return `<g class="fr-ring-metric${increased && fraction === 1 ? ' fr-ring-completed' : ''}">
      <circle class="fr-ring-track" cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}"${ring.total > 0 ? '' : ' stroke-dasharray="4 7"'}/>
      ${ring.total > 0 ? `<circle class="fr-ring-fill" cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="${fraction === 0 ? 'butt' : 'round'}" stroke-dasharray="${dash}" transform="rotate(-90 ${center} ${center})"${fraction === 0 && !changed ? ' visibility="hidden"' : ''}>
        ${changed ? `<animate attributeName="stroke-dasharray" from="${(previous * circumference).toFixed(3)} ${circumference.toFixed(3)}" to="${dash}" dur="700ms" calcMode="spline" keyTimes="0;1" keySplines=".2 .8 .2 1"/>` : ''}
      </circle>` : ''}
      ${increased ? `<g class="fr-ring-spark" aria-hidden="true"><circle cx="${x}" cy="${y}" r="4" fill="var(--fr-card)"/><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${color}" stroke-width="2"/></g>` : ''}
    </g>`;
  }).join('');
  return `<svg class="fr-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(description)}">${circles}</svg>`;
}

function todayKidProgress(kidId, todayIso) {
  const today = parseIso(todayIso);
  const monday = new Date(today); monday.setDate(today.getDate() - (today.getDay() + 6) % 7);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const start = isoDate(monday), end = isoDate(sunday);
  const own = homeworkItems.filter(item => item.kidId === kidId);
  const week = own.filter(item => item.dueDate && ((item.dueDate >= start && item.dueDate <= end) || (item.dueDate < start && item.status !== 'done')));
  const done = week.filter(item => item.status === 'done').length;
  const habits = goalsItems.filter(goal => goal.type === 'habit' && goal.kidId === kidId);
  return {
    homework: { done, total: week.length, left: week.length - done,
      overdue: own.filter(item => item.status !== 'done' && item.dueDate && item.dueDate < todayIso).length,
      dueToday: own.filter(item => item.status !== 'done' && item.dueDate === todayIso).length },
    habits: { done: habits.filter(goal => (goal.checks || []).includes(todayIso)).length, total: habits.length }
  };
}

function todayKidFacts(kidId, todayIso) {
  const hw = todayKidProgress(kidId, todayIso).homework;
  return hw.overdue ? `${hw.overdue} overdue` : hw.dueToday ? `${hw.dueToday} due today` : 'Nothing due today';
}

function todayDaily3Progress(data, todayIso, own = false) {
  if (!data || data === 'loading' || data === 'error' || data.date !== todayIso) return null;
  const local = own ? load(daily5DoneKey()) || {} : {};
  const parts = ['news', 'quote', 'word'].map(key => ({ key, ...data.parts?.[key], ...(local[key] ? { status: 'completed' } : {}) }));
  const challenge = ['puzzle', 'bt'].map(key => ({ ...data.parts?.[key], ...(local[key] ? { status: 'completed' } : {}) }));
  const completed = challenge.filter(part => part.status === 'completed').sort((a,b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
  parts.push({ key: 'challenge', ...(completed || challenge.find(part => part.status === 'started') || {}) });
  const done = parts.filter(part => part.status === 'completed').length;
  const latest = parts.filter(part => part.status === 'completed').sort((a,b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
  return { done, total: 4, parts, status: done === 4 ? 'Done ✓' : latest ? `${latest.key[0].toUpperCase() + latest.key.slice(1)} done${latest.updatedAt ? ' ' + timeAgo(latest.updatedAt) : ''}` : parts.some(part => part.status === 'started') ? 'In progress' : 'Not started' };
}

let todayRingData = new Map();
function todayRingDataKey(kidId, date) { return `${sessionUser?.id}:${currentFamily?.id}:${kidId}:${date}`; }

function openTodayKidHomework(kidId) {
  if (isKidSession() && kidId !== sessionUser.kidId) return;
  activeKidId = kidId;
  switchNavTab('homework');
  renderKidSwitcher();
  renderHomeworkHub();
}

function openTodayLearning() {
  document.querySelector('.fr-learning-tiles')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  document.getElementById(`daily5-tab-${daily5Activity}`)?.focus({ preventScroll: true });
}

function openTodayChallenge() {
  document.querySelector('.today-challenge')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  const title = document.getElementById('daily-challenge-title');
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
}

function todayKidRowHtml(kid, parent, state, todayIso, progressState = 'loading') {
  const p = todayKidProgress(kid.id, todayIso), hw = p.homework, hab = p.habits;
  const hwState = typeof homeworkLoadState === 'undefined' ? 'ready' : homeworkLoadState;
  const habState = typeof goalsLoadState === 'undefined' ? 'ready' : goalsLoadState;
  const hwKnown = hwState === 'ready', habKnown = habState === 'ready';
  const hwUnknown = hwState === 'error' ? 'Homework unavailable' : 'Loading homework…';
  const habUnknown = habState === 'error' ? 'Habits unavailable' : 'Loading habits…';
  const daily3 = todayDaily3Progress(progressState, todayIso, !parent);
  const id = todayActionIdArg(kid.id), name = esc(kid.name || sessionUser.name || 'Your day');
  const open = parent ? `openChildView('${id}')` : `openTodayKidHomework('${id}')`;
  const fmt = n => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(n);
  const rings = [
    ...(hwKnown ? [{ value: hw.total ? hw.done : 1, total: hw.total || 1, color: 'var(--fr-hw)', label: 'Homework done this week', radius:66 }] : []), // nothing left = full
    ...(daily3 ? [{ value: daily3.done, total: 4, color: 'var(--fr-d3)', label: 'Daily 4 today', radius:48 }] : []),
    ...(habKnown ? [{ value: hab.done, total: hab.total, color: 'var(--fr-hab)', label: 'Habits checked today', radius:30 }] : [])
  ];
  const summary = `${kid.name || 'Your day'}: ${hwKnown ? `homework ${hw.done} of ${hw.total} done this week` : hwUnknown}, Daily 4 ${daily3 ? `${daily3.done} of 4 today` : progressState === 'loading' ? 'loading' : 'unavailable'}, ${habKnown ? hab.total ? `habits ${hab.done} of ${hab.total} today` : 'no habits yet' : habUnknown}`;
  let fams = state === 'error' ? '<span>Fams unavailable</span>' : '<span>Loading fams…</span>';
  if (state && typeof state === 'object') {
    const earned = state.weekly?.earned || 0, limit = state.weekly?.limit || 0;
    fams = `<b>${fmt(state.balance)} <small>fams</small></b><span class="fr-fams-bar" aria-hidden="true"><i style="width:${limit > 0 ? Math.max(0, Math.min(100, earned / limit * 100)) : 0}%"></i></span><span>${fmt(earned)} of ${fmt(limit)} this week</span>`;
  }
  const habits = goalsItems.filter(goal => goal.type === 'habit' && goal.kidId === kid.id);
  return `<article class="fr-kid-card" data-kid-id="${esc(kid.id)}">
    <header class="fr-kid-head"><button type="button" class="fr-kid-identity" onclick="${open}" aria-label="${parent ? `Open ${name}'s page` : 'Open your homework'}">${kidAvatarMarkup(kid.id)}<b>${name}</b></button><span class="fr-kid-chip ${!hwKnown ? 'is-unknown' : hw.overdue ? 'is-overdue' : hw.dueToday ? 'is-due' : 'is-clear'}">${hwKnown ? todayKidFacts(kid.id,todayIso) : hwUnknown}</span></header>
    <div class="fr-kid-body"><button type="button" class="fr-kid-rings" onclick="${open}" aria-label="${parent ? `Open ${name}'s progress` : 'Open your homework'}">${famRing({ rings, key: `kid-${kid.id}`, label: summary })}</button>
      <div class="fr-kid-stats">
        <button type="button" class="fr-stat fr-stat-hw" onclick="openTodayKidHomework('${id}')"><b>${hwKnown ? hw.left : '—'}</b><span>${hwKnown ? `Homework left this week${hw.total && !hw.left ? ' <span class="fr-stat-note">· Done ✓</span>' : ''}` : hwUnknown}</span></button>
        <button type="button" class="fr-stat fr-stat-d3" onclick="openTodayLearning()"><b>${daily3 ? `${daily3.done}/4` : '—'}</b><span>Daily 4 today <span class="fr-stat-note">· ${daily3 ? esc(daily3.status) : progressState === 'loading' ? 'Loading…' : 'Unavailable'}</span></span></button>
        ${!habKnown ? `<div class="fr-stat fr-stat-hab"><b>—</b><span>${habUnknown}</span></div>` : hab.total ? `<details class="fr-habit-details"><summary class="fr-stat fr-stat-hab"><b>${hab.done}/${hab.total}</b><span>Habits today <span class="fr-stat-note">· ${hab.done === hab.total ? 'Done ✓' : 'Check in'}</span></span></summary><div class="fr-habit-popover"><h3>${name}’s habits</h3>${habits.map(renderTodayHabitRow).join('')}<button class="today-link" type="button" onclick="switchNavTab('goals')">All goals ${todayIcon('arrow')}</button></div></details>` : `<button type="button" class="fr-stat fr-stat-hab" onclick="switchNavTab('goals')"><b>—</b><span>No habits yet <span class="fr-stat-note">· <em>Set a first habit</em></span></span></button>`}
      </div>
    </div>
    <a class="fr-kid-fams" href="/finance${parent ? '?kidId=' + encodeURIComponent(kid.id) : ''}">${fams}</a>
  </article>`;
}

function paintTodayKidCards() {
  const root = document.getElementById('today-fams-body');
  if (!root || !sessionUser || !currentFamily) return;
  const parent = !isKidSession(), date = isoDate(new Date());
  const kids = (currentFamily.kids || []).filter(kid => parent || kid.id === sessionUser.kidId);
  if (!kids.length) { root.innerHTML = '<p class="today-fams-note">Add a child in Settings to start.</p>'; return; }
  const openHabits = Array.from(root.querySelectorAll('.fr-habit-details[open]')).map(el => el.closest('[data-kid-id]').dataset.kidId);
  const focusedGoal = root.querySelector(':focus')?.getAttribute('onclick');
  root.innerHTML = kids.map(kid => { const entry = todayRingData.get(todayRingDataKey(kid.id,date)); return todayKidRowHtml(kid,parent,entry?.fams || 'loading',date,entry?.progress || 'loading'); }).join('');
  root.querySelectorAll('[data-kid-id]').forEach(card => { if (openHabits.includes(card.dataset.kidId)) card.querySelector('.fr-habit-details')?.setAttribute('open',''); });
  if (focusedGoal) Array.from(root.querySelectorAll('[onclick]')).find(el => el.getAttribute('onclick') === focusedGoal)?.focus({ preventScroll: true });
  if (homeworkLoadState === 'error' || goalsLoadState === 'error' || kids.some(kid => { const data = todayRingData.get(todayRingDataKey(kid.id,date)); return data?.fams === 'error' || data?.progress === 'error'; })) root.insertAdjacentHTML('beforeend','<button type="button" class="today-link fr-progress-retry" onclick="retryTodayProgress()">Retry unavailable progress</button>');
}

async function retryTodayProgress() {
  await Promise.all([homeworkLoadState === 'error' ? loadHomework() : null, goalsLoadState === 'error' ? loadGoals() : null]);
  await renderTodayFams(true);
}

function renderTodayScreen() {
  window.famPuzzleStudio?.setScope(sessionUser && currentFamily ? `${sessionUser.id}:${currentFamily.id}` : '');
  window.famMoodCheckIn?.mount(() => ["kid", "parent"].includes(sessionUser?.role) && currentFamily ? `${sessionUser.id}:${currentFamily.id}:${sessionUser.role}` : "");
  if (!sessionUser) return;
  window.FamSchoolDayNav?.refreshNavAndAccount?.();
  window.FamSchoolDayToday?.render?.();
  const mobileAvatar = document.getElementById('mobile-user-avatar');
  if (mobileAvatar) {
    mobileAvatar.textContent = (sessionUser.name || 'F').slice(0,1).toUpperCase();
    mobileAvatar.style.background = isKidSession() ? kidColorFor(sessionUser.kidId) || 'var(--fr-you)' : 'var(--fr-you)';
    mobileAvatar.style.color = 'var(--fr-on-you)';
  }
  const now = new Date();
  const todayIso = isoDate(now);

  const dateLabel = document.getElementById('today-date-label');
  if (dateLabel) dateLabel.textContent = now.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' });

  const greetingEl = document.getElementById('today-greeting');
  if (greetingEl) {
    const firstName = ownName().split(' ')[0] || 'there';
    const calm = window.famTodayCalm ? window.famTodayCalm.calmToday({ now }) : null;
    const salutation = calm ? calm.greeting : (now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening');
    greetingEl.textContent = `${salutation}, ${firstName}`;
  }

  // Kids get the same Today affordances as parents — they can add events
  // (family or their own) now, so the Add-event button and sync status show
  // for everyone. Feed syncing itself is still parent-gated server-side.
  const syncStatusEl = document.getElementById('today-sync-status');
  const addEventBtn = document.getElementById('today-add-event-btn');
  if (addEventBtn) addEventBtn.style.display = '';
  if (syncStatusEl) {
    const hasSchoolSubs = !!(schoolFeedsInfo && Array.isArray(schoolFeedsInfo.subscriptions) && schoolFeedsInfo.subscriptions.length > 0);
    const schoolSyncEnabled = !currentFamily || (window.famTodaySetupGuide ? window.famTodaySetupGuide.isSchoolSyncEnabled(currentFamily) : currentFamily.schoolSync !== false);
    syncStatusEl.hidden = !schoolSyncEnabled && !hasSchoolSubs;
    const textEl = document.getElementById('today-sync-text');
    if (textEl) {
      textEl.textContent = (schoolFeedsInfo && schoolFeedsInfo.lastSyncAt)
        ? `School feeds synced ${timeAgo(schoolFeedsInfo.lastSyncAt)}`
        : 'School feeds not synced yet';
    }
    const dotEl = document.getElementById('today-sync-dot');
    if (dotEl) {
      const lastSyncMs = schoolFeedsInfo && schoolFeedsInfo.lastSyncAt ? Date.parse(schoolFeedsInfo.lastSyncAt) : NaN;
      dotEl.classList.toggle('is-never', !Number.isFinite(lastSyncMs));
      dotEl.classList.toggle('is-stale', Number.isFinite(lastSyncMs) && (now.getTime() - lastSyncMs) > 24 * 3600 * 1000);
    }
  }

  document.getElementById('tab-today')?.classList.toggle('fr-kid-today', isKidSession());
  renderTodaySetupCard();
  renderTodayFams();
  initDaily5Tabs();
  renderTodayLearningRings();
  renderTodayActionQueue();
  renderTodaySchedule(todayIso);
  renderTodayHomework(todayIso);
  renderTodayHabitsAndMomentum();
  famRenderTodayMeals(todayIso);
}

let famsHomeGeneration = 0;
async function renderTodayFams(force = false) {
  const root = document.getElementById('today-fams-body');
  if (!root || !sessionUser || !currentFamily) return;
  const parent = !isKidSession(), account = sessionUser, familyId = currentFamily.id;
  const date = isoDate(new Date()), token = ++famsHomeGeneration;
  const kids = (currentFamily.kids || []).filter(kid => parent || kid.id === sessionUser.kidId);
  const current = () => token === famsHomeGeneration && account === sessionUser && familyId === currentFamily?.id && date === isoDate(new Date());
  paintTodayKidCards();
  await Promise.all(kids.map(async kid => {
    const key = todayRingDataKey(kid.id, date), cached = todayRingData.get(key);
    if (!force && cached && Date.now() - cached.fetchedAt < 60000) return;
    const get = async url => { const res = await fetch(url, { credentials: 'same-origin' }); if (!res.ok) throw new Error('Progress unavailable'); return res.json(); };
    const [fams, progress] = await Promise.allSettled([
      get('/api/fams?kidId=' + encodeURIComponent(kid.id)),
      get(parent ? '/api/children/' + encodeURIComponent(kid.id) + '/insights?date=' + date : '/api/daily5/progress?date=' + date)
    ]);
    if (!current()) return;
    const observed = progress.status === 'fulfilled' ? (parent ? progress.value.daily5 : progress.value) : null;
    todayRingData.set(key, {
      fams: fams.status === 'fulfilled' ? fams.value : 'error',
      progress: observed?.date === date && observed.parts && typeof observed.parts === 'object' ? observed : 'error',
      fetchedAt: Date.now()
    });
  }));
  if (current()) { paintTodayKidCards(); applyDaily5Done(); }
}

// Parent-only Tonight link. A Meals fetch failure leaves the chip hidden
// without interrupting the rest of Today.
async function famRenderTodayMeals(todayIso) {
  const card = document.getElementById('today-meals-card');
  const body = document.getElementById('today-meals-body');
  if (!card || !body) return;
  // Parent tool — don't even call /api/meals on a kid session (it 403s).
  if (isKidSession()) { card.hidden = true; return; }
  const account = sessionUser;
  try {
    const data = await window.auth.getMeals();
    if (account !== sessionUser || isKidSession()) return;
    const tonight = (data?.menu || []).find(entry => entry.date === todayIso && entry.slot === 'dinner');
    body.innerHTML = `${todayIcon('bowl',16)}<span>Tonight: ${tonight ? esc(tonight.title) : 'dinner not planned · Plan tonight'}</span>`;
    card.hidden = false;
  } catch (err) { card.hidden = true; }

}

function famMealCardCount(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(99, Math.max(0, Math.floor(n)));
}

// Mirrors mealPrepDueToday() in public/js/meals.js — kept as a small local
// copy rather than a shared import since this page never loads meals.js.
function famTonightPrepDue(menu, prefs, todayIso) {
  const parts = ((prefs && prefs.dinnerTime) || '18:30').split(':').map(Number);
  const hh = parts[0] || 18, mm = parts[1] || 0;
  const out = [];
  (menu || []).forEach((entry) => {
    if (!entry.date || !(entry.prep || []).length) return;
    const dt = parseIso(entry.date);
    dt.setHours(hh, mm, 0, 0);
    entry.prep.forEach((p) => {
      const prepAt = new Date(dt.getTime() - (p.leadHours || 0) * 3600000);
      if (isoDate(prepAt) === todayIso) out.push(p);
    });
  });
  return out;
}

function todayScheduleMeta(ev) {
  if (ev.location) return ev.location;
  const notes = String(ev.notes || '');
  if (!notes.startsWith('Import warning — needs review:')) return notes;
  return 'Imported item needs review — open to check the details';
}

function renderTodayScheduleRow(ev, now, placement = null) {
  const color = ev.kidId ? kidColorFor(ev.kidId) : 'var(--fr-you)';
  const isMeal = ev.source === 'menu';
  const title = isMeal ? String(ev.title || '').replace(/^\u{1F37D}\uFE0F?\s*/u, '') : ev.title;
  const time = ev.time ? `${fmt12(ev.time)}${ev.endTime ? '–' + fmt12(ev.endTime) : ''}` : 'All day';
  const driverName = ev.driverName || (ev.driverMemberId && typeof resolveDriverNameFromCurrentFamily === 'function' ? resolveDriverNameFromCurrentFamily(ev.driverMemberId) : null);
  const driverText = driverName ? ` · Driving: ${driverName}` : '';
  const text = `${title} · ${time}${driverText}`;
  const srcText = ev.sourceLabel ? ` · ${ev.sourceLabel}` : '';
  const movedText = ev.previousStart ? ` · ${formatMovedTag(ev.previousStart)}` : '';
  const style = placement ? `left:${placement.left}%;width:${placement.width}%;top:${placement.top}px;` : '';
  const srcHtml = ev.sourceLabel ? `<small class="today-source-label">${esc(ev.sourceLabel)}</small>` : '';
  const movedHtml = ev.previousStart ? `<small class="today-moved-tag" title="${esc(formatMovedTag(ev.previousStart))}" aria-label="${esc(formatMovedTag(ev.previousStart))}">Moved</small>` : '';
  return `<button type="button" class="fr-day-event${placement ? '' : ' fr-day-untimed'}" style="${style}--event-color:${esc(color)}" onclick="showDetail('${todayActionIdArg(ev.id)}','${todayActionIdArg(ev.occurrenceDate || ev.date)}')" aria-label="${esc(text + srcText + movedText + (ev.kidId ? ' · ' + kidNameFor(ev.kidId) : '') + (todayScheduleMeta(ev) ? ' · ' + todayScheduleMeta(ev) : ''))}">${isMeal ? todayIcon('bowl',14) : ''}${srcHtml}${movedHtml}<span>${esc(text)}</span></button>`;
}

function eventsOnDay(events, ds) {
  return events.filter((e) => e.date <= ds && (e.endDate || e.date) >= ds);
}

function todayDayStrip(events, date, showNow) {
  const minutes = value => { const [h,m] = value.split(':').map(Number); return h * 60 + m; };
  const start = 7 * 60, end = 21 * 60, span = end - start;
  const now = new Date(), currentMinute = now.getHours() * 60 + now.getMinutes();
  const lanes = [];
  const timed = [], outside = [];
  events.forEach(ev => {
    if (!ev.time || minutes(ev.time) >= end || (ev.endTime && minutes(ev.endTime) <= start)) { outside.push(ev); return; }
    const from = Math.max(start, minutes(ev.time));
    const to = Math.min(end, Math.max(ev.endTime ? minutes(ev.endTime) : from + 60, from + 140));
    let lane = lanes.findIndex(until => until <= from);
    if (lane === -1) lane = lanes.length;
    lanes[lane] = to;
    timed.push({ ev, from, to, lane });
  });
  // Every title remains readable; overlapping events get their own lane.
  const rowHeight = timed.some(({ev}) => String(ev.title).length > 32) ? 76 : 44;
  const ticks = Array.from({length:15},(_,i) => `<span class="fr-day-tick" style="left:${i / 14 * 100}%"><span>${i % 2 === 0 ? `${(i+7)%12 || 12}${i===0 ? ' AM' : i===14 ? ' PM' : ''}` : ''}</span></span>`).join('');
  const marker = showNow && currentMinute >= start && currentMinute <= end ? `<div class="today-now" style="left:${(currentMinute-start)/span*100}%"><span>Now ${esc(fmt12(`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`))}</span></div>` : '';
  return `<div class="fr-day-track" style="height:${Math.max(44,lanes.length * rowHeight)}px">${ticks}${timed.map(({ev,from,to,lane}) => renderTodayScheduleRow(ev,now,{left:(from-start)/span*100,width:(to-from)/span*100,top:lane*rowHeight+5})).join('')}${marker}</div>${outside.length ? `<div class="fr-day-extra">${outside.map(ev=>renderTodayScheduleRow(ev,now)).join('')}</div>` : ''}`;
}

function renderTodaySchedule(todayIso) {
  const listEl = document.getElementById('today-schedule-list');
  if (!listEl) return;
  const events = allEvents().filter(e => !isKidSession() || e.kidId == null || e.kidId === sessionUser.kidId);
  const todays = eventsOnDay(events,todayIso).sort((a,b)=>(a.time || '').localeCompare(b.time || ''));
  const count = document.getElementById('today-schedule-count');
  if (count) count.textContent = `· ${todays.length} event${todays.length === 1 ? '' : 's'}`;
  const summary = document.getElementById('today-summary-events');
  if (summary) summary.textContent = `${todays.length || 'No'} event${todays.length === 1 ? '' : 's'} today`;
  listEl.innerHTML = todayDayStrip(todays,todayIso,true) + (!todays.length ? '<p class="today-empty">Nothing on the calendar today.</p>' : '');
  if (listEl.dataset.centered !== todayIso) {
    requestAnimationFrame(() => { const marker = listEl.querySelector('.today-now'); if (marker) listEl.scrollLeft = Math.max(0,marker.offsetLeft - listEl.clientWidth/2); });
    listEl.dataset.centered = todayIso;
  }
  const now = new Date(), nowHM = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  const dayOver = !todays.length || todays.every(ev => ev.time && (ev.endTime || ev.time) < nowHM);
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate()+1);
  const tomorrowIso = isoDate(tomorrow), next = eventsOnDay(events,tomorrowIso).sort((a,b)=>(a.time || '').localeCompare(b.time || ''));
  const wrap = document.getElementById('today-tomorrow');
  if (wrap) wrap.hidden = !dayOver || !next.length;
  const row = document.getElementById('today-tomorrow-row');
  if (row && next.length && dayOver) row.innerHTML = todayDayStrip(next,tomorrowIso,false);
}

// Keep the "Now" line accurate without a full Today reload.
setInterval(() => {
  const tab = document.getElementById('tab-today');
  if (tab && tab.classList.contains('active')) renderTodaySchedule(isoDate(new Date()));
}, 5 * 60 * 1000);

function renderTodayHomeworkRow(item, todayIso) {
  const done = item.status === 'done';
  const overdue = !done && item.dueDate && item.dueDate < todayIso;
  const isToday = !done && item.dueDate === todayIso;
  let when = '';
  if (overdue) when = isKidSession() ? 'Catch up!' : 'Overdue';
  else if (isToday) when = 'Today';
  else if (item.dueDate) when = parseIso(item.dueDate).toLocaleDateString('en-US', { weekday: 'short' });
  const whenClass = overdue ? 'overdue' : (isToday ? 'today' : '');
  const checkCls = done ? 'done' : (overdue ? 'overdue' : '');
  const checkMark = done
    ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
    : '';
  const rowAction = isKidSession()
    ? `event.stopPropagation();toggleHomeworkDone('${item.id}')`
    : `openHomeworkDetail('${item.id}')`;
  return `<button type="button" class="homework-due-row${done ? ' done' : ''}" onclick="${rowAction}" aria-label="${isKidSession() ? (done ? 'Mark not done' : 'Mark done') : 'Review homework'}: ${esc(item.title)}">
    <span class="homework-due-check ${checkCls}" aria-hidden="true">${checkMark}</span>
    <span class="homework-due-title">${esc(item.title)}</span>
    ${when ? `<span class="homework-due-when ${whenClass}">${esc(when)}</span>` : ''}
  </button>`;
}

function renderTodayHomework(todayIso) {
  const listEl = document.getElementById('today-homework-list');
  if (!listEl) return;
  // Kid-session-only card — tests exercise this function with the card
  // missing from the DOM, so it must keep working without it.
  const card = document.getElementById('today-homework-card');
  if (card) card.hidden = !isKidSession();

  const groups = groupHomeworkByDueDate(homeworkItems.filter((item) => item.status !== 'done'));
  const rows = groups.overdue.concat(groups.today, groups.thisWeek)
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  const count = document.getElementById('today-homework-count');
  if (count) count.textContent = rows.length ? `${rows.length} due` : 'All clear';

  if (!rows.length) {
    listEl.innerHTML = `<div class="today-empty">No homework due this week.</div>`;
    return;
  }
  listEl.innerHTML = rows.slice(0, 2).map((item) => renderTodayHomeworkRow(item, todayIso)).join('');
}

function renderTodayHabitRow(goal) {
  const checkedToday = (goal.checks || []).includes(isoDate(new Date()));
  const streak = goalCurrentStreak(goal);
  const title = esc(goal.title);
  const checkMark = checkedToday
    ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
    : '';
  const avatar = !isKidSession() ? `<span class="habit-kid">${kidAvatarMarkup(goal.kidId)}</span>` : '';
  return `<div class="habit-row">
    <button type="button" class="habit-check${checkedToday ? ' done' : ''}" onclick="toggleGoalCheckIn('${goal.id}')" aria-pressed="${checkedToday}" aria-label="${checkedToday ? 'Undo check-in' : 'Check in'}: ${title}">${checkMark}</button>
    ${avatar}
    <span class="habit-title">${title}</span>
    ${streak > 0 ? `<span class="habit-streak">${todayIcon('flame', 12)}${streak}d</span>` : ''}
  </div>`;
}

function renderTodayHabitsAndMomentum() {
  paintTodayKidCards();
  const listEl = document.getElementById('today-habits-list');
  const countEl = document.getElementById('today-habits-count');
  const habitGoals = goalsItems.filter((g) => g.type === 'habit' && (!isKidSession() || g.kidId === sessionUser.kidId));

  if (listEl) {
    if (!habitGoals.length) {
      listEl.innerHTML = `<p class="today-empty-cta">Set a first goal — reading, practice, anything worth a streak. <a href="#" class="today-link" onclick="switchNavTab('goals');return false">Add one ${todayIcon('arrow', 14)}</a></p>`;
    } else {
      const visible = habitGoals.slice(0, 4);
      listEl.innerHTML = visible.map(renderTodayHabitRow).join('') +
        (habitGoals.length > visible.length ? `<a href="#" class="today-link today-habits-more" onclick="switchNavTab('goals');return false">+${habitGoals.length - visible.length} more</a>` : '');
    }
  }
  const todayIso = isoDate(new Date());
  const checkedTodayCount = habitGoals.filter((g) => (g.checks || []).includes(todayIso)).length;
  if (countEl) countEl.textContent = habitGoals.length ? `${checkedTodayCount}/${habitGoals.length} today` : '';

  // The design reserves exactly one coral→violet gradient "momentum" element
  // per screen, tied to habit completion — now wired to real weekly check-ins
  // across every habit goal.
  const labelEl = document.getElementById('today-momentum-label');
  const valueEl = document.getElementById('today-momentum-value');
  const fillEl = document.getElementById('today-momentum-fill');
  const totalTarget = habitGoals.reduce((sum, g) => sum + (g.target || 0), 0);
  const totalChecked = habitGoals.reduce((sum, g) => sum + goalChecksThisWeek(g), 0);
  if (labelEl) labelEl.textContent = 'Habit check-ins this week';
  if (valueEl) valueEl.textContent = totalTarget ? `${totalChecked}/${totalTarget}` : '—';
  if (fillEl) fillEl.style.width = totalTarget ? `${Math.min(100, Math.round((totalChecked / totalTarget) * 100))}%` : '0%';
}

/* News: quiet single line by default (the design's "news ticker"); the
   headline itself is a real link to the article (opens in a new tab) —
   click the separate chevron to expand the summary + reflection composer. */
function toggleNewsDetails() {
  if (!currentNews) return;
  const details = document.getElementById('news-details');
  if (details) details.classList.toggle('news-open');
}

/* ---------- Add / Edit homework ---------- */
let homeworkChecklistDraft = []; // [{text, done}] while the add/edit modal is open

function openAddHomeworkModal(prefill) {
  editingHomeworkId = null;
  homeworkChecklistDraft = [];
  document.getElementById('add-homework-title').textContent = '📚 Add homework';
  document.getElementById('homework-title').value = (prefill && prefill.title) || '';
  document.getElementById('homework-subject').value = (prefill && prefill.subject) || '';
  document.getElementById('homework-effort').value = '';
  document.getElementById('homework-due-date').value = (prefill && prefill.dueDate) || isoDate(new Date());
  document.getElementById('homework-due-time').value = '';
  document.getElementById('homework-notes').value = '';
  document.getElementById('homework-form-error').textContent = '';
  renderHomeworkChecklistEditor();
  document.getElementById('homework-checklist-group').style.display = isKidSession() ? '' : 'none';

  const kidGroup = document.getElementById('homework-kid-group');
  const kidSelect = document.getElementById('homework-kid');
  if (isKidSession()) {
    kidGroup.style.display = 'none';
  } else {
    kidGroup.style.display = '';
    const kids = (currentFamily && currentFamily.kids) || [];
    kidSelect.innerHTML = kids.map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join('') || '<option value="">Add a kid first</option>';
    if (activeKidId) kidSelect.value = activeKidId;
  }
  openModal('add-homework-modal');
}

function famEditHomeworkById(id) {
  activeHomeworkId = id;
  editCurrentHomework();
}
window.famEditHomeworkById = famEditHomeworkById;

function editCurrentHomework() {
  const item = homeworkItems.find((h) => h.id === activeHomeworkId);
  if (!item) return;
  editingHomeworkId = item.id;
  homeworkChecklistDraft = (item.checklist || []).map((c) => Object.assign({}, c));
  document.getElementById('add-homework-title').textContent = '✏️ Edit homework';
  document.getElementById('homework-title').value = item.title;
  document.getElementById('homework-subject').value = item.subject || '';
  document.getElementById('homework-effort').value = item.effortMin || '';
  document.getElementById('homework-due-date').value = item.dueDate;
  document.getElementById('homework-due-time').value = item.dueTime || '';
  document.getElementById('homework-notes').value = item.notes || '';
  document.getElementById('homework-form-error').textContent = '';
  renderHomeworkChecklistEditor();
  document.getElementById('homework-checklist-group').style.display = isKidSession() ? '' : 'none';

  const kidGroup = document.getElementById('homework-kid-group');
  if (isKidSession()) {
    kidGroup.style.display = 'none';
  } else {
    kidGroup.style.display = '';
    const kids = (currentFamily && currentFamily.kids) || [];
    document.getElementById('homework-kid').innerHTML = kids.map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join('');
    document.getElementById('homework-kid').value = item.kidId;
  }
  closeModal('homework-detail-modal');
  openModal('add-homework-modal');
}

function renderHomeworkChecklistEditor() {
  const el = document.getElementById('homework-checklist-editor');
  if (!el) return;
  el.innerHTML = homeworkChecklistDraft.map((c, i) => `
    <div class="homework-checklist-row">
      <input type="checkbox" ${c.done ? 'checked' : ''} onchange="homeworkChecklistDraft[${i}].done=this.checked">
      <input type="text" value="${esc(c.text)}" placeholder="Sub-step…" oninput="homeworkChecklistDraft[${i}].text=this.value">
      <button type="button" class="hw-checklist-remove" onclick="removeHomeworkChecklistRow(${i})" aria-label="Remove step">×</button>
    </div>`).join('');
}

function addHomeworkChecklistRow() {
  if (!isKidSession()) return;
  homeworkChecklistDraft.push({ text: '', done: false });
  renderHomeworkChecklistEditor();
}

function removeHomeworkChecklistRow(i) {
  if (!isKidSession()) return;
  homeworkChecklistDraft.splice(i, 1);
  renderHomeworkChecklistEditor();
}

async function saveHomeworkForm(e) {
  e.preventDefault();
  const errEl = document.getElementById('homework-form-error');
  const title = document.getElementById('homework-title').value.trim();
  const subject = document.getElementById('homework-subject').value.trim();
  const effortMin = document.getElementById('homework-effort').value;
  const dueDate = document.getElementById('homework-due-date').value;
  const dueTime = document.getElementById('homework-due-time').value;
  const notes = document.getElementById('homework-notes').value.trim();
  const kidId = isKidSession() ? sessionUser.kidId : document.getElementById('homework-kid').value;

  if (!isKidSession() && !kidId) { errEl.textContent = 'Add a kid profile first.'; return; }

  try {
    const payload = { title, subject, dueDate, dueTime, effortMin, notes };
    if (isKidSession()) payload.checklist = homeworkChecklistDraft.filter((c) => c.text.trim());
    if (editingHomeworkId) {
      const res = await window.auth.updateHomework(editingHomeworkId, payload);
      const idx = homeworkItems.findIndex((h) => h.id === editingHomeworkId);
      if (idx >= 0) homeworkItems[idx] = res.homework;
      toast('Homework updated 📚');
    } else {
      const res = await window.auth.addHomework(Object.assign({ kidId }, payload));
      homeworkItems.push(res.homework);
      toast('Homework added 📚');
    }
    closeModal('add-homework-modal');
    renderHomeworkHub();
    renderCalendar();
    scheduleReminders();
  } catch (err) {
    errEl.textContent = err.message;
  }
}

/* ---------- Detail / delete ---------- */
function openHomeworkDetail(id) {
  const item = homeworkItems.find((h) => h.id === id);
  if (!item) return;
  activeHomeworkId = id;

  const badge = document.getElementById('hw-detail-badge');
  badge.innerHTML = homeworkSourceBadge(item.source) + ' ' + (item.subject ? esc(item.subject) : 'Homework');
  badge.className = `detail-category-badge hw-status-${item.status}`;

  document.getElementById('hw-detail-title').textContent = item.title;
  document.getElementById('hw-detail-due').textContent = `${formatLong(parseIso(item.dueDate))}${item.dueTime ? ' · ' + fmt12(item.dueTime) : ''}`;

  const effortRow = document.getElementById('hw-detail-effort-row');
  if (item.effortMin) {
    document.getElementById('hw-detail-effort').textContent = `~${item.effortMin} min`;
    effortRow.style.display = '';
  } else {
    effortRow.style.display = 'none';
  }

  const notesRow = document.getElementById('hw-detail-notes-row');
  const detailNotes = [item.schoolDescription, item.notes && item.notes !== item.schoolDescription ? item.notes : ''].filter(Boolean).join('\n\n');
  if (detailNotes) {
    document.getElementById('hw-detail-notes').textContent = detailNotes;
    notesRow.style.display = '';
  } else {
    notesRow.style.display = 'none';
  }

  const schoolLinkRow = document.getElementById('hw-detail-school-link-row');
  const schoolLink = document.getElementById('hw-detail-school-link');
  if (item.schoolLink && newsUrlIsHttps(item.schoolLink)) {
    schoolLink.href = item.schoolLink;
    schoolLinkRow.style.display = '';
  } else {
    schoolLink.removeAttribute('href');
    schoolLinkRow.style.display = 'none';
  }

  const checklistEl = document.getElementById('hw-detail-checklist');
  if (item.checklist && item.checklist.length) {
    checklistEl.innerHTML = item.checklist.map((c, i) => `
      <label class="hw-checklist-view-row">
        <input type="checkbox" ${c.done ? 'checked' : ''} ${isKidSession() ? `onchange="toggleHomeworkChecklistItem('${item.id}',${i},this.checked)"` : 'disabled'}>
        <span${c.done ? ' style="text-decoration:line-through;opacity:.6"' : ''}>${esc(c.text)}</span>
      </label>`).join('');
  } else {
    checklistEl.innerHTML = '';
  }

  // Kids can edit/delete only their OWN homework (also enforced server-side).
  const canManage = !isKidSession() || item.kidId === sessionUser.kidId;
  document.getElementById('hw-detail-edit-btn').style.display = canManage ? '' : 'none';
  document.getElementById('hw-detail-delete-btn').style.display = canManage ? '' : 'none';
  document.getElementById('hw-detail-plan-btn').style.display = isKidSession() ? 'none' : '';

  openModal('homework-detail-modal');
}

async function toggleHomeworkChecklistItem(id, index, done) {
  if (!isKidSession()) return;
  try {
    const res = await window.auth.updateHomework(id, {
      checklist: (homeworkItems.find((h) => h.id === id).checklist || []).map((c, i) => i === index ? { text: c.text, done } : c),
    });
    const idx = homeworkItems.findIndex((h) => h.id === id);
    if (idx >= 0) homeworkItems[idx] = res.homework;
    renderHomeworkHub();
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

async function deleteCurrentHomework() {
  if (!activeHomeworkId) return;
  try {
    await window.auth.deleteHomework(activeHomeworkId);
    homeworkItems = homeworkItems.filter((h) => h.id !== activeHomeworkId);
    closeModal('homework-detail-modal');
    renderHomeworkHub();
    renderCalendar();
    toast('Homework removed.');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

/* "Plan a work session" — creates a linked manual calendar event (existing
   localStorage event model) before the due date. Parent-only affordance. */
function planWorkSessionForCurrentHomework() {
  const item = homeworkItems.find((h) => h.id === activeHomeworkId);
  if (!item) return;
  closeModal('homework-detail-modal');
  const dayBefore = new Date(+parseIso(item.dueDate) - 86400000);
  openAddEventModal(isoDate(dayBefore));
  // Pre-fill the add-event form with a helpful title; user picks time/category.
  const titleEl = document.getElementById('event-title');
  if (titleEl) titleEl.value = `Work session: ${item.title}`;
  const notesEl = document.getElementById('event-notes');
  if (notesEl) notesEl.value = `Linked to homework: ${item.title} (due ${item.dueDate})`;
}

/* ---------- Celebration animation (kid completions) ----------
   Lightweight CSS/JS confetti burst — no libraries. Draws a short-lived
   particle burst on the #confetti-canvas overlay, then clears itself. */
function celebrateHomeworkDone() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.classList.add('show');

  const colors = ['#6C63FF', '#FF6B9D', '#4ECDC4', '#FFB84C', '#5AC8FA'];
  const particles = Array.from({ length: 80 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 120,
    y: canvas.height * 0.3,
    vx: (Math.random() - 0.5) * 12,
    vy: -Math.random() * 10 - 4,
    size: Math.random() * 8 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * 360,
    vr: (Math.random() - 0.5) * 20,
  }));

  const gravity = 0.35;
  let frame = 0;
  const maxFrames = 90;

  function step() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.vy += gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - frame / maxFrames);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });
    if (frame < maxFrames) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.classList.remove('show');
    }
  }
  requestAnimationFrame(step);
}

/* ============================================================
   GOALS (Phase W3, canvas 1d) — habit rings (check in today, per-week
   target) + milestone bars (total count). Gentle language throughout: a
   missed day is never flagged, streaks just start counting again.
============================================================ */
let goalsItems = []; // last-loaded list from GET /api/goals
let goalsLoadState = 'idle';

async function loadGoals() {
  goalsLoadState = 'loading';
  try { goalsItems = await window.auth.getGoals({}); goalsLoadState = 'ready'; }
  catch (e) { goalsItems = []; goalsLoadState = 'error'; }
  return goalsItems;
}

function goalChecksThisWeek(goal) {
  if (!goal || goal.type !== 'habit') return 0;
  const monday = mondayOf(new Date());
  const sunday = new Date(+monday + 6 * 86400000);
  const mondayIso = isoDate(monday), sundayIso = isoDate(sunday);
  return (goal.checks || []).filter((d) => d >= mondayIso && d <= sundayIso).length;
}

function goalCurrentStreak(goal) {
  if (!goal || goal.type !== 'habit') return 0;
  const set = new Set(goal.checks || []);
  let streak = 0;
  let d = new Date();
  while (set.has(isoDate(d))) { streak++; d = new Date(+d - 86400000); }
  return streak;
}

function goalRingSvg(goal) {
  const r = 26, c = 2 * Math.PI * r;
  const weekChecks = goalChecksThisWeek(goal);
  const frac = Math.min(1, goal.target ? weekChecks / goal.target : 0);
  const dash = (frac * c).toFixed(1);
  const hasProgress = frac > 0;
  const color = 'var(--fr-hab)';
  const checkedToday = (goal.checks || []).includes(isoDate(new Date()));
  return `<button type="button" class="goal-ring-btn" onclick="toggleGoalCheckIn('${goal.id}')" title="${checkedToday ? 'Checked in today — tap to undo' : 'Check in for today'}" aria-pressed="${checkedToday}" aria-label="${checkedToday ? 'Undo check-in' : 'Check in'}: ${esc(goal.title)}">
    <svg viewBox="0 0 66 66" width="66" height="66" role="img" aria-label="${esc(goal.title)}: ${weekChecks} of ${goal.target} check-ins this week">
      <circle class="goal-ring-track" cx="33" cy="33" r="${r}" style="stroke:${color};stroke-opacity:var(--fr-track)"></circle>
      <circle class="goal-ring-fill" cx="33" cy="33" r="${r}" style="stroke:${color};stroke-dasharray:${dash} ${c.toFixed(1)};visibility:${hasProgress ? 'visible' : 'hidden'}"></circle>
      <text x="33" y="38" class="goal-ring-text">${esc(String(weekChecks))}/${esc(String(goal.target))}</text>
    </svg>
  </button>`;
}

function renderGoalCard(goal) {
  const kidName = kidNameFor(goal.kidId);
  // A parent may delete any goal, as today. A kid may delete only a goal
  // THEY created for themselves — a parent-set goal of theirs stays
  // parent-removable only (they can still check it in / progress it).
  const canDeleteGoal = isKidSession()
    ? (goal.createdByRole === 'kid' && goal.kidId === sessionUser.kidId)
    : true;
  const deleteBtn = canDeleteGoal
    ? `<button type="button" class="btn-link-danger goal-card-delete" onclick="deleteGoalItem('${goal.id}')" title="Delete goal" aria-label="Delete goal">${todayIcon('trash', 16)}</button>` : '';
  // Parents get a "set by <Kid>" hint on goals a kid set for themselves, so
  // they can tell those apart from goals they set — kid view is unchanged.
  const kidSetLabel = (!isKidSession() && goal.createdByRole === 'kid') ? ` · set by ${esc(kidName)}` : '';

  if (goal.type === 'habit') {
    const streak = goalCurrentStreak(goal);
    const streakHtml = streak > 0
      ? `<div class="goal-card-streak"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c1 3-3 4.5-3 8a3.5 3.5 0 0 0 7 0c0-1.5-.7-2.6-1.5-3.5.2 1-.3 2-1.5 2.5.6-2-1-4.5-1-7z"></path></svg>${streak}-day streak</div>`
      : `<div class="goal-card-fresh">Fresh start today ✓</div>`;
    return `<div class="card goal-card" data-goal-id="${goal.id}">
      ${goalRingSvg(goal)}
      <div class="goal-card-body">
        <div class="goal-card-title">${esc(goal.title)}</div>
        <div class="goal-card-sub">${esc(kidName)} · habit${kidSetLabel}</div>
        ${streakHtml}
      </div>
      ${deleteBtn}
    </div>`;
  }

  // milestone
  const pct = Math.min(100, goal.target ? Math.round((goal.progress / goal.target) * 100) : 0);
  const reached = goal.progress >= goal.target;
  return `<div class="card goal-card goal-card-milestone" data-goal-id="${goal.id}">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div>
        <div class="goal-card-title">${esc(goal.title)}</div>
        <div class="goal-card-sub">${esc(kidName)} · milestone${kidSetLabel}</div>
      </div>
      ${deleteBtn}
    </div>
    <div class="goal-progress-row"><span class="micro-label">Progress</span><span class="goal-progress-count">${goal.progress}/${goal.target}</span></div>
    <div class="goal-progress-track"><div class="goal-progress-fill" style="width:${pct}%"></div></div>
    <button type="button" class="btn-secondary goal-increment-btn" onclick="incrementGoalMilestone('${goal.id}')"${reached ? ' disabled' : ''}>${reached ? 'Reached 🎉' : '+1'}</button>
  </div>`;
}

function renderGoalsRecap(habitGoals) {
  const card = document.getElementById('goals-recap-card');
  const rowsEl = document.getElementById('goals-recap-rows');
  const weekEl = document.getElementById('goals-recap-week');
  if (!card || !rowsEl) return;
  if (!habitGoals.length) { card.hidden = true; return; }
  card.hidden = false;
  if (weekEl) weekEl.textContent = `Family recap · week of ${formatShort(mondayOf(new Date()))}`;
  rowsEl.innerHTML = habitGoals.map((g) => {
    const color = kidColorFor(g.kidId) || 'var(--accent)';
    const checked = goalChecksThisWeek(g);
    const pct = Math.min(100, g.target ? Math.round((checked / g.target) * 100) : 0);
    return `<div class="goals-recap-row">
      <span class="goals-recap-kid" style="color:${color}">${kidAvatarMarkup(g.kidId)}${esc(kidNameFor(g.kidId))}</span>
      <div class="goals-recap-track"><div class="goals-recap-fill" style="width:${pct}%;background:${color}"></div></div>
      <span class="goals-recap-count">${checked}/${g.target} ${esc(g.title)}</span>
    </div>`;
  }).join('');
}

function renderGoalsHub() {
  const listEl = document.getElementById('goals-list');
  if (!listEl) return;
  let items = goalsItems.slice();
  if (isKidSession()) items = items.filter((g) => g.kidId === sessionUser.kidId);

  if (!items.length) {
    const cta = ` <a href="#" onclick="openAddGoalModal();return false">+ New goal</a>`;
    const copy = isKidSession()
      ? 'Set your first goal — reading, practice, anything worth a streak.'
      : 'Set a first goal — reading, practice, anything worth a streak.';
    listEl.innerHTML = `<p class="goals-empty">${copy}${cta}</p>`;
  } else {
    listEl.innerHTML = items.map(renderGoalCard).join('');
  }
  renderGoalsRecap(items.filter((g) => g.type === 'habit'));
}

function openAddGoalModal() {
  document.getElementById('goal-title').value = '';
  document.getElementById('goal-target').value = '';
  document.getElementById('goal-form-error').textContent = '';
  document.querySelector('input[name="goal-type"][value="habit"]').checked = true;
  updateGoalTargetLabel();

  const kids = (currentFamily && currentFamily.kids) || [];
  const kidGroup = document.getElementById('goal-kid-group');
  const kidSelect = document.getElementById('goal-kid');
  kidSelect.innerHTML = kids.map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join('') || '<option value="">Add a kid first</option>';
  if (isKidSession()) {
    kidGroup.style.display = 'none';
    kidSelect.value = sessionUser.kidId;
  } else {
    kidGroup.style.display = '';
    if (activeKidId) kidSelect.value = activeKidId;
  }
  openModal('add-goal-modal');
}

function updateGoalTargetLabel() {
  const checked = document.querySelector('input[name="goal-type"]:checked');
  const type = checked ? checked.value : 'habit';
  const label = document.getElementById('goal-target-label');
  const input = document.getElementById('goal-target');
  if (type === 'habit') { label.textContent = 'Times per week'; input.placeholder = '7'; }
  else { label.textContent = 'Target total'; input.placeholder = '50'; }
}

async function saveGoalForm(e) {
  e.preventDefault();
  const errEl = document.getElementById('goal-form-error');
  const kidId = isKidSession() ? sessionUser.kidId : document.getElementById('goal-kid').value;
  const title = document.getElementById('goal-title').value.trim();
  const type = document.querySelector('input[name="goal-type"]:checked').value;
  const target = document.getElementById('goal-target').value;
  if (!kidId) { errEl.textContent = 'Add a kid profile first.'; return; }
  try {
    const res = await window.auth.addGoal({ kidId, title, type, target });
    goalsItems.push(res.goal);
    closeModal('add-goal-modal');
    renderGoalsHub();
    renderTodayHabitsAndMomentum();
    toast('Goal added 🎯');
  } catch (err) {
    errEl.textContent = err.message;
  }
}

async function toggleGoalCheckIn(id) {
  try {
    const res = await window.auth.checkGoalToday(id);
    const idx = goalsItems.findIndex((g) => g.id === id);
    if (idx >= 0) goalsItems[idx] = res.goal;
    renderGoalsHub();
    renderTodayHabitsAndMomentum();
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

async function incrementGoalMilestone(id) {
  try {
    const res = await window.auth.incrementGoalProgress(id, 1);
    const idx = goalsItems.findIndex((g) => g.id === id);
    if (idx >= 0) goalsItems[idx] = res.goal;
    renderGoalsHub();
    if (res.goal.progress >= res.goal.target) toast('🎉 Milestone reached!');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

async function deleteGoalItem(id) {
  if (!confirm('Delete this goal?')) return;
  try {
    await window.auth.deleteGoal(id);
    goalsItems = goalsItems.filter((g) => g.id !== id);
    renderGoalsHub();
    renderTodayHabitsAndMomentum();
    toast('Goal deleted.');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

/* ============================================================
   ACTIVITIES (Phase W3, canvas 1e) — extracurricular registry + a day-of
   helper banner rendered only from real data (today's activity + its gear
   tags). Creating/editing an activity does NOT create calendar events in
   this phase — that sync is a follow-up.
============================================================ */
let activitiesItems = []; // last-loaded list from GET /api/activities
let editingActivityId = null;
let activityScheduleDraft = []; // [{day,start,end}] while the add/edit modal is open

async function loadActivities() {
  try { activitiesItems = await window.auth.getActivities({}); } catch (e) { activitiesItems = []; }
  return activitiesItems;
}

const ACTIVITY_DAY_LABEL = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
const ACTIVITY_CATEGORY_LABEL = { sports: 'Sports', arts: 'Arts', music: 'Music', other: 'Other' };

function formatActivitySchedule(schedule) {
  return (schedule || [])
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((s) => `${ACTIVITY_DAY_LABEL[s.day] || s.day} ${fmt12(s.start)}${s.end ? '–' + fmt12(s.end) : ''}`)
    .join(', ');
}

function renderActivityCard(item) {
  const color = kidColorFor(item.kidId) || 'var(--accent)';
  const canManage = !isKidSession();
  const gearHtml = (item.gear || []).map((g) => `<span class="activity-gear-chip">${esc(g)}</span>`).join('');
  const manageLinks = canManage
    ? `<span><a href="#" class="btn-link activity-card-edit" onclick="editActivityItem('${item.id}');return false">Edit</a> · <a href="#" class="btn-link-danger" onclick="deleteActivityItem('${item.id}');return false">Delete</a></span>`
    : '';
  return `<div class="card activity-card" style="--kid-color:${color}" data-activity-id="${item.id}">
    <div class="activity-card-head">
      <div class="activity-card-name">${esc(item.name)}</div>
      <span class="micro-label">${ACTIVITY_CATEGORY_LABEL[item.category] || 'Other'}</span>
    </div>
    <div class="activity-card-kid">${esc(kidNameFor(item.kidId))}</div>
    <div class="activity-card-rows">
      ${item.schedule && item.schedule.length ? `<div class="activity-card-row"><span class="activity-card-row-label">When</span>${esc(formatActivitySchedule(item.schedule))}</div>` : ''}
      ${item.location ? `<div class="activity-card-row"><span class="activity-card-row-label">Where</span>${esc(item.location)}</div>` : ''}
      ${item.coachName ? `<div class="activity-card-row"><span class="activity-card-row-label">${esc(item.coachLabel || 'Coach')}</span>${esc(item.coachName)}</div>` : ''}
    </div>
    ${gearHtml ? `<div class="activity-gear-row">${gearHtml}</div>` : ''}
    ${(item.note || manageLinks) ? `<div class="activity-card-footer"><span>${esc(item.note || '')}</span>${manageLinks}</div>` : ''}
  </div>`;
}

function renderActivitiesDayOfBanner(items) {
  const el = document.getElementById('activities-dayof-banner');
  if (!el) return;
  const dowMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const dow = dowMap[new Date().getDay()];
  const todays = [];
  items.forEach((a) => {
    const slot = (a.schedule || []).filter((s) => s.day === dow).sort((x, y) => x.start.localeCompare(y.start))[0];
    if (slot) todays.push({ activity: a, slot });
  });
  todays.sort((x, y) => x.slot.start.localeCompare(y.slot.start));

  if (!todays.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = todays.map(({ activity, slot }) => {
    const gear = (activity.gear || []).join(', ');
    return `<div class="activities-dayof-row">
      <svg class="activities-dayof-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"></path></svg>
      <div class="activities-dayof-text"><strong>${esc(activity.name)} today at ${esc(fmt12(slot.start))}</strong>${gear ? ' — ' + esc(gear) : ''}</div>
      <span class="activities-dayof-label">Day-of helper</span>
    </div>`;
  }).join('');
}

function renderActivitiesHub() {
  const listEl = document.getElementById('activities-list');
  if (!listEl) return;
  let items = activitiesItems.slice();
  if (isKidSession()) items = items.filter((a) => a.kidId === sessionUser.kidId);

  if (!items.length) {
    const cta = isKidSession() ? '' : ` <a href="#" onclick="openAddActivityModal();return false">+ New activity</a>`;
    listEl.innerHTML = `<p class="goals-empty">No activities yet.${cta}</p>`;
  } else {
    listEl.innerHTML = items.map(renderActivityCard).join('');
  }
  renderActivitiesDayOfBanner(items);
}

function renderActivityScheduleEditor() {
  const el = document.getElementById('activity-schedule-editor');
  if (!el) return;
  const days = Object.keys(ACTIVITY_DAY_LABEL);
  el.innerHTML = activityScheduleDraft.map((s, i) => `
    <div class="activity-schedule-row">
      <select onchange="activityScheduleDraft[${i}].day=this.value">
        ${days.map((d) => `<option value="${d}"${s.day === d ? ' selected' : ''}>${ACTIVITY_DAY_LABEL[d]}</option>`).join('')}
      </select>
      <input type="time" value="${s.start || ''}" onchange="activityScheduleDraft[${i}].start=this.value">
      <input type="time" value="${s.end || ''}" onchange="activityScheduleDraft[${i}].end=this.value">
      <button type="button" class="hw-checklist-remove" onclick="removeActivityScheduleRow(${i})" aria-label="Remove time">×</button>
    </div>`).join('');
}

function addActivityScheduleRow() {
  activityScheduleDraft.push({ day: 'mon', start: '16:00', end: '' });
  renderActivityScheduleEditor();
}

function removeActivityScheduleRow(i) {
  activityScheduleDraft.splice(i, 1);
  renderActivityScheduleEditor();
}

function openAddActivityModal() {
  editingActivityId = null;
  activityScheduleDraft = [];
  document.getElementById('add-activity-title').textContent = '⚽ New activity';
  document.getElementById('activity-name').value = '';
  document.getElementById('activity-location').value = '';
  document.getElementById('activity-coach-name').value = '';
  document.getElementById('activity-gear').value = '';
  document.getElementById('activity-note').value = '';
  document.getElementById('activity-form-error').textContent = '';
  const sportsInput = document.querySelector('input[name="activity-category"][value="sports"]');
  if (sportsInput) sportsInput.checked = true;
  renderActivityScheduleEditor();

  const kids = (currentFamily && currentFamily.kids) || [];
  const kidSelect = document.getElementById('activity-kid');
  kidSelect.innerHTML = kids.map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join('') || '<option value="">Add a kid first</option>';
  if (activeKidId) kidSelect.value = activeKidId;
  openModal('add-activity-modal');
}

function editActivityItem(id) {
  const item = activitiesItems.find((a) => a.id === id);
  if (!item) return;
  editingActivityId = id;
  activityScheduleDraft = (item.schedule || []).map((s) => Object.assign({}, s));
  document.getElementById('add-activity-title').textContent = '✏️ Edit activity';
  document.getElementById('activity-name').value = item.name;
  document.getElementById('activity-location').value = item.location || '';
  document.getElementById('activity-coach-name').value = item.coachName || '';
  document.getElementById('activity-gear').value = (item.gear || []).join(', ');
  document.getElementById('activity-note').value = item.note || '';
  document.getElementById('activity-form-error').textContent = '';
  const catInput = document.querySelector(`input[name="activity-category"][value="${item.category}"]`);
  if (catInput) catInput.checked = true;
  renderActivityScheduleEditor();

  const kids = (currentFamily && currentFamily.kids) || [];
  const kidSelect = document.getElementById('activity-kid');
  kidSelect.innerHTML = kids.map((k) => `<option value="${k.id}">${esc(k.name)}</option>`).join('');
  kidSelect.value = item.kidId;
  openModal('add-activity-modal');
}

async function saveActivityForm(e) {
  e.preventDefault();
  const errEl = document.getElementById('activity-form-error');
  const kidId = document.getElementById('activity-kid').value;
  const name = document.getElementById('activity-name').value.trim();
  const category = document.querySelector('input[name="activity-category"]:checked').value;
  const location = document.getElementById('activity-location').value.trim();
  const coachName = document.getElementById('activity-coach-name').value.trim();
  const gear = document.getElementById('activity-gear').value.split(',').map((s) => s.trim()).filter(Boolean);
  const note = document.getElementById('activity-note').value.trim();
  const schedule = activityScheduleDraft.filter((s) => s.start);
  if (!kidId) { errEl.textContent = 'Add a kid profile first.'; return; }

  try {
    if (editingActivityId) {
      const res = await window.auth.updateActivity(editingActivityId, { name, category, schedule, location, coachName, gear, note });
      const idx = activitiesItems.findIndex((a) => a.id === editingActivityId);
      if (idx >= 0) activitiesItems[idx] = res.activity;
      toast('Activity updated ⚽');
    } else {
      const res = await window.auth.addActivity({ kidId, name, category, schedule, location, coachName, gear, note });
      activitiesItems.push(res.activity);
      toast('Activity added ⚽');
    }
    closeModal('add-activity-modal');
    renderActivitiesHub();
  } catch (err) {
    errEl.textContent = err.message;
  }
}

async function deleteActivityItem(id) {
  if (!confirm('Delete this activity?')) return;
  try {
    await window.auth.deleteActivity(id);
    activitiesItems = activitiesItems.filter((a) => a.id !== id);
    renderActivitiesHub();
    toast('Activity deleted.');
  } catch (err) {
    toast(`❌ ${err.message}`);
  }
}

/* ---------- Calendar fusion: homework "due" chips ----------
   Amber due chips on the week/month calendar, distinct from events,
   respecting the kid switcher + per-kid color (see visibleHomeworkDueItems). */
function visibleHomeworkDueItems() {
  let items = homeworkItems.filter((h) => h.status !== 'done');
  if (activeKidId) items = items.filter((h) => h.kidId === activeKidId);
  return items;
}

/* ============================================================
   NAV TABS (Today / Calendar / Homework / Goals / Activities / Notes / Settings)
   Chat is not a tab — it's the shell-level docked column (see index.html
   #chat-dock), docked on Today, collapsed to a slim rail on
   Calendar/Homework/Goals/Activities, and hidden on Notes/Settings — see
   CHAT_DOCK_MODE/applyChatDockState(). Its poll lifecycle is tied to the
   dock being visible at all (docked or collapsed), so it never polls
   needlessly once hidden.
============================================================ */
function famOnTabActivated(tab) {
  applyChatDockState(tab);
  window.famChildView?.renderNavigation();

  // Re-render dynamic panels each time they're opened so they reflect current state.
  if (tab === 'today') { renderTodayScreen(); }
  if (tab === 'personal') { renderTodayScreen(); }
  if (tab === 'settings') { renderYourNameSettings(); renderManageFamily(); renderSchoolSettings(); renderSchoolApiSettings(); renderSecuritySettings(); showSettingsSection(settingsSection); }
  if (tab === 'homework') { const pending = loadHomework(); renderHomeworkHub(); pending.then(() => { renderHomeworkHub(); updateHomeworkBadge(); }); }
  if (tab === 'goals') { loadGoals().then(() => renderGoalsHub()); }
  if (tab === 'activities') { loadActivities().then(() => renderActivitiesHub()); }
  if (tab === 'notes') { loadNotes(); }
  if (tab === 'hermes') { loadCompanionSettings(true); renderHermesPage(); }

  if (CHAT_DOCK_MODE[tab] !== 'hidden') {
    loadChatMessages();
    startChatPolling();
    loadHermesMessages();
    startHermesPolling();
  } else {
    stopChatPolling();
    stopHermesPolling();
  }
}
window.famOnTabActivated = famOnTabActivated;

function switchNavTab(tab) {
  if (typeof window !== 'undefined' && window.FamSchoolDayNav && typeof window.FamSchoolDayNav.switchTab === 'function') {
    window.FamSchoolDayNav.switchTab(tab);
    return;
  }
  if (tab === 'child' && (isKidSession() || !sessionUser || !currentFamily?.kids?.some(kid => kid.id === activeChildViewId))) tab = 'today';
  if (tab !== 'child') { activeChildViewId = null; window.famChildView?.cancel(); }
  const childPanel = document.getElementById('tab-child');
  if (childPanel) childPanel.hidden = tab !== 'child';
  document.querySelectorAll('.sidebar-nav-item').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tab}`);
  });
  famOnTabActivated(tab);
}

function openChildView(kidId) {
  if (!sessionUser || isKidSession() || !currentFamily?.kids?.some(kid => kid.id === kidId)) return;
  activeChildViewId = kidId;
  switchNavTab('child');
  window.famChildView?.render(kidId);
}

function refreshChildDate() {
  if (document.hidden || !activeChildViewId || isKidSession()) return;
  const displayedDate = document.querySelector('#tab-child time[datetime]')?.getAttribute('datetime');
  if (displayedDate && displayedDate !== isoDate(new Date())) window.famChildView?.render(activeChildViewId);
}
window.addEventListener('focus', refreshChildDate);
document.addEventListener('visibilitychange', refreshChildDate);

async function openChildHomeworkReview(id) {
  if (!sessionUser || isKidSession() || !activeChildViewId) return;
  const scope = `${sessionUser.id}:${currentFamily?.id}:${activeChildViewId}`;
  await loadHomework();
  if (isKidSession() || scope !== `${sessionUser?.id}:${currentFamily?.id}:${activeChildViewId}`) return;
  if (homeworkLoadState === 'error') { toast('Could not refresh homework. Please try again.'); return; }
  if (homeworkItems.some(item => item.id === id && item.kidId === activeChildViewId)) openHomeworkDetail(id);
}

/* ============================================================
   TOAST
============================================================ */
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = String(msg ?? '').replace(/^❌\s*/, '');
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ============================================================
   LOGOUT
============================================================ */
async function handleLogout() {
  if (handleLogout.pending) return;
  handleLogout.pending = true;
  let notificationCleanupFailed = false;
  // Try the old account's notification detach while its session is valid,
  // but keep optional browser APIs independent from session revocation.
  try {
    await detachBrowserPush();
  } catch (_) {
    notificationCleanupFailed = true;
  }
  try {
    await window.auth.signOut();
  } catch (error) {
    toast(error.message || 'Could not sign out. Please try again.');
    return;
  } finally {
    handleLogout.pending = false;
  }
  sessionUser = null;
  currentFamily = null;
  resetFamilyEventCache();
  famEventsSync = null;
  clearReminderTimers();
  window.famPuzzleStudio?.setScope('');
  resetCompanionSession();
  window.famMoodCheckIn?.clear();
  activeChildViewId = null;
  window.famChildView?.clear();
  window.famChildProgress?.clear();
  window.FamChat?.onLogout?.();
  window.FamSchoolDayToday?.clear?.();
  window.FamSchoolDayHomework?.clear?.();
  window.location.href = notificationCleanupFailed ? '/login?notifications=cleanup-failed' : '/login';
}

/* ============================================================
   INSTALLABLE WEB APP
   Chrome owns the final install confirmation. The control is shown only
   after beforeinstallprompt confirms this browser/profile can install it.
============================================================ */
let deferredInstallPrompt = null;

function isInstalledWebApp() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function renderInstallAppControl() {
  const card = document.getElementById('install-app-card');
  const button = document.getElementById('install-app-btn');
  if (!card || !button) return;
  const canInstall = !!deferredInstallPrompt && !isInstalledWebApp();
  card.hidden = !canInstall;
  button.disabled = !canInstall;
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  renderInstallAppControl();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  renderInstallAppControl();
  toast('✅ Fam ETC installed.');
});

async function handleInstallApp() {
  const prompt = deferredInstallPrompt;
  const button = document.getElementById('install-app-btn');
  const status = document.getElementById('install-app-status');
  if (!prompt || !button) return;
  deferredInstallPrompt = null;
  button.disabled = true;
  if (status) status.textContent = 'Opening Chrome installation…';
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice && choice.outcome === 'dismissed' && status) {
      status.textContent = 'Installation canceled. You can also install from Chrome’s address bar.';
    }
  } catch (e) {
    if (status) status.textContent = 'Chrome could not start installation. Try the install icon in the address bar.';
  } finally {
    renderInstallAppControl();
  }
}

/* ============================================================
   SECURITY & BACKUP CODES (Settings tab)
============================================================ */
let currentGeneratedBackupCodes = null;

async function renderSecuritySettings() {
  if (isKidSession()) return;
  const credsList = document.getElementById('settings-credentials-list');
  const countEl = document.getElementById('settings-backup-codes-count');
  const regenBtn = document.getElementById('settings-regen-backup-btn');

  // Backup codes count
  if (countEl) {
    if (sessionUser && typeof sessionUser.backupCodesRemaining === 'number') {
      countEl.textContent = `${sessionUser.backupCodesRemaining} backup codes active`;
      if (regenBtn) regenBtn.textContent = '🔄 Regenerate backup codes';
    } else {
      countEl.textContent = 'No backup codes generated yet';
      if (regenBtn) regenBtn.textContent = '🔑 Generate backup codes';
    }
  }

  // Passkeys list
  if (credsList && window.auth && window.auth.getCredentials) {
    try {
      const creds = await window.auth.getCredentials();
      if (!creds || !creds.length) {
        credsList.innerHTML = '<p class="text-muted">No passkeys found for this browser/account.</p>';
      } else {
        credsList.innerHTML = creds.map((c) => `
          <div class="upload-item" style="justify-content:space-between;padding:10px 14px">
            <div style="display:flex;align-items:center;gap:10px">
              <span style="font-size:18px">🔑</span>
              <div>
                <div style="font-weight:700;font-size:13px">${esc(c.name || 'Passkey')}</div>
                ${c.lastUsed ? `<div class="text-muted" style="font-size:11px">Last used ${esc(new Date(c.lastUsed).toLocaleDateString())}</div>` : ''}
              </div>
            </div>
            ${creds.length > 1 ? `<button type="button" class="upload-delete-btn" style="opacity:1" onclick="handleSettingsRemovePasskey('${c.id}')" title="Remove passkey">×</button>` : ''}
          </div>
        `).join('');
      }
    } catch (e) {
      credsList.innerHTML = `<p class="error-msg">${esc(e.message)}</p>`;
    }
  }
}

async function handleSettingsRegenerateBackupCodes() {
  const out = document.getElementById('settings-backup-codes-output');
  const countEl = document.getElementById('settings-backup-codes-count');
  const regenBtn = document.getElementById('settings-regen-backup-btn');
  if (!out) return;
  out.innerHTML = '<p class="text-muted">Generating recovery backup codes…</p>';
  try {
    const res = await window.auth.regenerateBackupCodes();
    const codes = (res && res.backupCodes) || [];
    currentGeneratedBackupCodes = codes;
    if (sessionUser) sessionUser.backupCodesRemaining = codes.length;
    if (countEl) countEl.textContent = `${codes.length} backup codes active`;
    if (regenBtn) regenBtn.textContent = '🔄 Regenerate backup codes';

    out.innerHTML = `
      <div style="background:var(--card-bg, #ffffff);border:1.5px solid var(--accent, #5856D6);border-radius:var(--radius-md, 12px);padding:18px;margin-top:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-weight:800;font-size:15px;color:var(--text, #1C1C1E)">Save these recovery codes</div>
            <div class="text-muted" style="font-size:12px">These codes are shown only once. Use them to sign in on Android or if you lose your passkey.</div>
          </div>
          <button type="button" class="btn-primary" onclick="handleCopyBackupCodes()" style="font-size:12px;padding:6px 14px;display:inline-flex;align-items:center;gap:6px">
            📋 Copy all codes
          </button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(140px, 1fr));gap:8px;background:var(--bg, #F2F2F7);padding:14px;border-radius:var(--radius-sm, 8px);font-family:monospace;font-weight:700;font-size:14px;letter-spacing:0.5px">
          ${codes.map((c) => `<div style="background:var(--card-bg, #fff);padding:8px 10px;border-radius:6px;text-align:center;border:1px solid rgba(0,0,0,0.06)">${esc(c)}</div>`).join('')}
        </div>
      </div>
    `;
    toast('✅ 10 backup codes generated!');
  } catch (err) {
    out.innerHTML = `<p class="error-msg">${esc(err.message)}</p>`;
  }
}

function handleCopyBackupCodes() {
  if (!currentGeneratedBackupCodes || !currentGeneratedBackupCodes.length) return;
  const text = currentGeneratedBackupCodes.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      toast('📋 10 backup codes copied to clipboard!');
    }).catch(() => {
      prompt('Copy your backup codes:', text);
    });
  } else {
    prompt('Copy your backup codes:', text);
  }
}

async function handleSettingsAddPasskey(event) {
  if (event) event.preventDefault();
  const input = document.getElementById('settings-new-passkey-label');
  const errEl = document.getElementById('settings-passkey-error');
  if (errEl) errEl.textContent = '';
  const label = (input && input.value.trim()) || '';
  try {
    await window.auth.registerAdditionalPasskey(label);
    if (input) input.value = '';
    toast('✅ Passkey added!');
    renderSecuritySettings();
  } catch (err) {
    if (errEl) errEl.textContent = err.message || 'Failed to add passkey';
  }
}

async function handleSettingsRemovePasskey(id) {
  if (!confirm('Are you sure you want to remove this passkey?')) return;
  const errEl = document.getElementById('settings-passkey-error');
  if (errEl) errEl.textContent = '';
  try {
    await window.auth.removeCredential(id);
    toast('Passkey removed');
    renderSecuritySettings();
  } catch (err) {
    if (errEl) errEl.textContent = err.message || 'Failed to remove passkey';
  }
}

/* ============================================================
   WEB PUSH NOTIFICATIONS (Settings tab)
   Registers a root-scope service worker and lets any session (parent OR
   kid — kids have chat access, so this is deliberately not gated behind
   requireParent) subscribe to browser push for new chat messages.
   Gracefully degrades where the browser/OS doesn't support it — notably
   iOS/iPadOS Safari, which only supports web push for a Home Screen–
   installed PWA, not a regular browser tab.
============================================================ */
let swRegistration = null;
let webPushSessionTask = Promise.resolve();

function syncBrowserPush(registration) {
  const account = sessionUser;
  const run = async () => {
    if (!account || sessionUser !== account || handleLogout.pending) return;
    const subscription = await registration.pushManager?.getSubscription();
    if (!subscription || sessionUser !== account || handleLogout.pending) return;
    try {
      await window.auth.subscribeWebPush(subscription.toJSON ? subscription.toJSON() : subscription);
    } catch (error) {
      // An existing subscription may still belong to the previous login.
      // Stop delivery if we cannot establish its new owner.
      await subscription.unsubscribe();
      throw error;
    }
  };
  webPushSessionTask = webPushSessionTask.catch(() => {}).then(run);
  return webPushSessionTask;
}

async function detachBrowserPush() {
  await webPushSessionTask.catch(() => {});
  if (!('serviceWorker' in navigator)) return;
  const registration = swRegistration || await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager?.getSubscription();
  if (subscription) {
    // Still authenticated here. Unsubscribe locally too so a failed server
    // detach cannot keep delivering the old account's notifications.
    try { await window.auth.unsubscribeWebPush(subscription.endpoint); } catch (_) { /* local removal below */ }
    if (!await subscription.unsubscribe()) throw new Error('Could not turn off notifications on this browser. Please try signing out again.');
  }
  const notifications = await registration?.getNotifications?.() || [];
  notifications.forEach((notification) => notification.close());
}

function pushSupported() {
  return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
}

// VAPID public key (base64url, from the server) -> Uint8Array, the shape
// pushManager.subscribe({ applicationServerKey }) requires.
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    await syncBrowserPush(swRegistration);
    return swRegistration;
  } catch (e) {
    console.error('Service worker registration failed:', e);
    return null;
  }
}

// Renders the current state of the notifications control:
// 'unsupported' | 'blocked' | 'off' | 'on'
async function renderNotificationsControl() {
  const btn = document.getElementById('notifications-toggle-btn');
  const statusText = document.getElementById('notifications-status-text');
  if (!btn || !statusText) return;

  if (!pushSupported()) {
    btn.style.display = 'none';
    statusText.textContent = "Notifications aren't supported in this browser. On iPhone/iPad, add Fam ETC to your Home Screen first, then enable them.";
    return;
  }

  if (Notification.permission === 'denied') {
    btn.style.display = 'none';
    statusText.textContent = 'Notifications are blocked for this site. Enable them in your browser settings to turn them back on.';
    return;
  }

  btn.style.display = '';
  let isSubscribed = false;
  try {
    const reg = swRegistration || await registerServiceWorker();
    if (reg) {
      const existing = await reg.pushManager.getSubscription();
      isSubscribed = !!existing;
    }
  } catch (e) { /* treat as not subscribed */ }

  if (isSubscribed) {
    btn.textContent = 'Turn off notifications';
    statusText.textContent = "You'll get a notification when a new family chat message arrives.";
  } else {
    btn.textContent = 'Turn on notifications';
    statusText.textContent = 'Notifications are off.';
  }
}

async function handleToggleNotifications() {
  if (!pushSupported()) return;
  const btn = document.getElementById('notifications-toggle-btn');
  if (btn) btn.disabled = true;
  try {
    const reg = swRegistration || await registerServiceWorker();
    if (!reg) {
      toast('❌ Could not set up notifications on this device.');
      return;
    }
    const existing = await reg.pushManager.getSubscription();
    if (existing) {
      await existing.unsubscribe();
      try { await window.auth.unsubscribeWebPush(existing.endpoint); } catch (e) { /* best effort */ }
      toast('🔕 Notifications turned off');
    } else {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        await renderNotificationsControl();
        if (permission === 'denied') toast('❌ Notifications blocked. Enable them in your browser settings.');
        return;
      }
      const publicKey = await window.auth.getVapidPublicKey();
      if (!publicKey) {
        toast('❌ Notifications are not configured yet.');
        return;
      }
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      await window.auth.subscribeWebPush(subscription.toJSON ? subscription.toJSON() : subscription);
      toast('🔔 Notifications turned on');
    }
  } catch (e) {
    toast('❌ ' + (e.message || 'Could not update notification settings.'));
  } finally {
    if (btn) btn.disabled = false;
    await renderNotificationsControl();
  }
}

/* ============================================================
   LOCAL REMINDERS (web) — mirrors the iOS NotificationScheduler.
   Fires a browser notification 10 min before a calendar event and 8 hrs
   before a homework due time (addressed to the right kid).

   Web constraint (be honest about it): a browser can only fire these while
   Fam ETC is open in a tab or as an installed PWA — there's no OS-level
   pre-scheduling like iOS local notifications. So we set precise in-app
   timers for anything firing within the next window, and roll the window
   forward every 20 min (and whenever the tab regains focus or data changes).
   Closed-tab reminders remain an iOS-only capability (would need Web Push +
   a server-side scheduler).
============================================================ */
const FAM_REMINDER_WINDOW_MS = 12 * 60 * 60 * 1000; // schedule timers up to 12h out
const FAM_REMINDER_MAX = 30;                        // cap concurrent timers
let famReminderTimers = [];

function clearReminderTimers() {
  famReminderTimers.forEach((t) => clearTimeout(t));
  famReminderTimers = [];
}

// Build a local Date from "YYYY-MM-DD" + "HH:mm" in the device timezone.
// Returns null on malformed input so a bad row is skipped, not thrown on.
function famLocalDate(dateStr, timeStr) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  const t = /^(\d{1,2}):(\d{2})/.exec(String(timeStr || ''));
  if (!d || !t) return null;
  const hh = +t[1], mm = +t[2];
  if (hh > 23 || mm > 59) return null;
  return new Date(+d[1], +d[2] - 1, +d[3], hh, mm, 0, 0);
}

function fireReminder(title, body, url) {
  const opts = { body, tag: title + '|' + body, data: { url: url || '/' } };
  try {
    if (swRegistration && swRegistration.showNotification) {
      swRegistration.showNotification(title, opts);
    } else if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, opts)).catch(() => {});
    } else {
      new Notification(title, opts);
    }
  } catch (_) { /* a single failed reminder must never break the loop */ }
}

// Recompute and (re)arm reminder timers. Idempotent: safe to call often.
function scheduleReminders() {
  clearReminderTimers();
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = Date.now();
  const horizon = now + FAM_REMINDER_WINDOW_MS;
  const candidates = [];

  // Calendar events: remind 10 min before start. allEvents() applies the same
  // role scope as Calendar and Today, so parents are not reminded about a
  // child's imported timetable and kids never receive sibling reminders.
  const events = allEvents().filter((event) => !isImportedTimetableEvent(event));
  events.forEach((ev) => {
    if (!ev || !ev.time) return;
    const start = famLocalDate(ev.date, ev.time);
    if (!start) return;
    const fireAt = start.getTime() - 10 * 60 * 1000;
    if (fireAt <= now || fireAt > horizon) return;
    let body = 'Starts at ' + fmt12(ev.time);
    if (ev.notes) body += ' — ' + (ev.notes.length > 80 ? ev.notes.slice(0, 80) + '…' : ev.notes);
    candidates.push({ fireAt, title: '📅 Upcoming: ' + ev.title, body, url: '/#calendar' });
  });

  // Homework: remind 8 hrs before the due moment, addressed to the kid.
  homeworkItems.forEach((hw) => {
    if (!hw || hw.status === 'done') return;
    const due = famLocalDate(hw.dueDate, hw.dueTime || '08:00');
    if (!due) return;
    const fireAt = due.getTime() - 8 * 60 * 60 * 1000;
    if (fireAt <= now || fireAt > horizon) return;
    const kidName = hw.kidId ? kidNameFor(hw.kidId) : '';
    const title = '📚 ' + (kidName ? kidName + "'s homework due soon!" : 'Homework due soon!');
    candidates.push({ fireAt, title, body: hw.title + ' — due ' + hw.dueDate, url: '/#homework' });
  });

  candidates.sort((a, b) => a.fireAt - b.fireAt);
  candidates.slice(0, FAM_REMINDER_MAX).forEach((c) => {
    const delay = c.fireAt - Date.now();
    famReminderTimers.push(setTimeout(() => fireReminder(c.title, c.body, c.url), Math.max(0, delay)));
  });
}

// Roll the 12h window forward periodically and when the tab regains focus,
// so a reminder that was beyond the window at load time gets armed in time.
let famReminderInterval = null;
function startReminderLoop() {
  if (famReminderInterval) return;
  scheduleReminders();
  famReminderInterval = setInterval(scheduleReminders, 20 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleReminders();
  });
}

/* ============================================================
   SCHOOL IMPORT BRIDGE (Chrome extension) — Part A
   Stable global entry point the Fam ETC Chrome extension calls after it
   scrapes homework + timetable from an already-logged-in Moodle tab (see
   chrome-extension/). This is intentionally NOT the /api/school/* flow
   (which drives a server-side Moodle login) — the extension already has an
   authenticated session in the browser, so it just hands us parsed data and
   we do the same client-side work the manual "parse schedule" flow does
   (see applyParsedSchedule above) plus a homework POST.

   Payload shape:
     {
       kidId: string,               // Fam ETC kid id (currentFamily.kids[].id)
       moodleUserId: string|number, // exact child id; required only for completion sync
       homework: [{ subject, title, dueDate (YYYY-MM-DD or parseable), completed, moodleTaskId }],
       timetable: [{ day: 0-4 (Mon-Fri) or 'Mon'.., period, time: 'HH:MM', subject }],
       activitySnapshots: [{
         ecaId: string,
         activities: [{ title, date: 'YYYY-MM-DD', time: 'HH:MM', clubId }]
       }]
     }
   Returns: { homeworkAdded, eventsAdded, timetableEventsAdded,
              activityEventsAdded, activityEventsRemoved, homeworkSkipped,
              intentionalSkipped, importWarnings } (also toasted).
============================================================ */

// Dedupe key helpers — exported as plain functions so they're easy to unit
// test in isolation if ever pulled into a node-testable module.
function schoolImportHomeworkKey(title, dueDate) {
  return `${String(title || '').trim().toLowerCase()}|${dueDate || ''}`;
}
function schoolImportEventKey(date, time, title, kidId) {
  return `${date}|${time || ''}|${String(title || '').trim().toLowerCase()}|${kidId || ''}`;
}
const ECA_SOURCE_TYPE = 'eca';
const ECA_SOURCE_ID_RE = /^([^:]+):([^:]+):([^:]+)$/;
function ecaImportSourceId(kidId, ecaId, clubId) {
  return `${String(kidId)}:${String(ecaId)}:${String(clubId)}`;
}
function parseEcaImportSource(event) {
  if (!event || event.sourceType !== ECA_SOURCE_TYPE) return null;
  const match = String(event.sourceId || '').match(ECA_SOURCE_ID_RE);
  return match ? {
    kidId: match[1], ecaId: match[2], clubId: match[3], sourceId: match[0],
  } : null;
}
function planEcaSnapshotReconciliation(events, kidId, ecaId, activities, options = {}) {
  const desired = new Map((activities || []).map((activity) => [activity.sourceId, activity]));
  const remove = [];
  const ownedInScope = (events || []).filter((event) => {
    const parsed = parseEcaImportSource(event);
    return parsed && event.kidId === kidId && parsed.kidId === kidId && parsed.ecaId === ecaId;
  });

  for (const event of ownedInScope) {
    const parsed = parseEcaImportSource(event);
    const wanted = desired.get(parsed.sourceId);
    const unchanged = wanted && schoolImportEventKey(event.date, event.time, event.title, event.kidId) ===
      schoolImportEventKey(wanted.date, wanted.time, wanted.title, kidId);
    if (unchanged) desired.delete(parsed.sourceId);
    else if (!options.preserveOwned) remove.push(event);
  }

  const removeIds = new Set(remove.map((event) => event.id));
  const existingKeys = new Set((events || [])
    .filter((event) => !removeIds.has(event.id))
    .map((event) => schoolImportEventKey(event.date, event.time, event.title, event.kidId)));
  const add = [];
  for (const activity of desired.values()) {
    const key = schoolImportEventKey(activity.date, activity.time, activity.title, kidId);
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    add.push(activity);
  }
  return { remove, add };
}

// Normalize a day value from the extension into a 0-4 (Mon-Fri) offset, or
// null if it can't be mapped (weekend / unrecognized — callers use a fallback).
function schoolImportDayOffset(day) {
  if (typeof day === 'number' && day >= 0 && day <= 4) return day;
  const map = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4 };
  const key = String(day || '').trim().slice(0, 3).toLowerCase();
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
}

const SCHOOL_IMPORT_HOMEWORK_FALLBACK_TITLE = 'Imported homework — needs review';
const SCHOOL_IMPORT_TIMETABLE_FALLBACK_TITLE = 'Imported timetable item — needs review';
const SCHOOL_IMPORT_ACTIVITY_FALLBACK_TITLE = 'Imported activity — needs review';
const SCHOOL_IMPORT_WARNING_TEXT = 'Import warning — needs review';
const SCHOOL_IMPORT_MAX_WARNINGS = 100;
const SCHOOL_IMPORT_KID_ID_RE = /^[^:]{1,120}$/;
const SCHOOL_IMPORT_NUMERIC_ID_RE = /^\d{1,20}$/;
const SCHOOL_IMPORT_MOODLE_TASK_ID_RE = /^\d{1,200}$/;
const SCHOOL_IMPORT_MOODLE_ORIGIN = 'https://bangkok.learn.nae.school';

function schoolImportMoodleIdentity(moodleUserId, moodleTaskId) {
  const userId = String(moodleUserId || '').trim();
  const taskId = String(moodleTaskId || '').trim();
  if (!SCHOOL_IMPORT_NUMERIC_ID_RE.test(userId) || !SCHOOL_IMPORT_MOODLE_TASK_ID_RE.test(taskId)) return null;
  return {
    origin: SCHOOL_IMPORT_MOODLE_ORIGIN,
    homeworkViewId: '2',
    userId,
    taskId,
  };
}

function schoolImportMoodleIdentityKey(identity) {
  if (!identity || identity.origin !== SCHOOL_IMPORT_MOODLE_ORIGIN || identity.homeworkViewId !== '2') return '';
  const userId = String(identity.userId || '');
  const taskId = String(identity.taskId || '');
  if (!SCHOOL_IMPORT_NUMERIC_ID_RE.test(userId) || !SCHOOL_IMPORT_MOODLE_TASK_ID_RE.test(taskId)) return '';
  return `${userId}:${taskId}`;
}

function schoolImportTodayIso(now) {
  const date = now || new Date();
  return isoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
}

function schoolImportHasRawContent(value) {
  if (!value || typeof value !== 'object') return false;
  return Object.keys(value).some((key) => value[key] !== null && value[key] !== undefined && String(value[key]).trim() !== '');
}

function schoolImportRawValue(value) {
  if (value === null || value === undefined) return '(missing)';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch (e) {
    return String(value);
  }
}

function schoolImportNotes(fields, message) {
  const raw = Object.entries(fields)
    .map(([key, value]) => `${key}: ${schoolImportRawValue(value)}`)
    .join('; ');
  return `${SCHOOL_IMPORT_WARNING_TEXT}: ${message}\nRaw values — ${raw}`.slice(0, 950);
}

function schoolImportWarning(result, type, title, message, added) {
  if (result.importWarnings.length >= SCHOOL_IMPORT_MAX_WARNINGS) {
    if (!result.importWarnings.some((warning) => warning.type === 'import-truncated' && warning.title === 'Import warnings truncated')) {
      result.importWarnings.push({
        type: 'import-truncated',
        title: 'Import warnings truncated',
        message: `Additional import warnings were omitted after ${SCHOOL_IMPORT_MAX_WARNINGS} entries.`,
        added: false,
      });
    }
    return;
  }
  const plain = (value, fallback, limit) => String(value || fallback).replace(/<[^>]*>/g, '').slice(0, limit);
  result.importWarnings.push({
    type: plain(type, 'import', 40),
    title: plain(title, 'Imported item', 160),
    message: plain(message, 'Import needs review.', 300),
    added: added === true,
  });
}

function schoolImportErrorMessage(error, fallback) {
  return String((error && error.message) || error || fallback || 'Import failed.').slice(0, 260);
}

function schoolImportParserWarningText(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    const detail = value.message || value.warning || value.text;
    if (detail) return String(detail);
    try {
      return JSON.stringify(value);
    } catch (e) {
      return String(value);
    }
  }
  return String(value);
}

function schoolImportMergeParserWarnings(result, parseWarnings) {
  if (!Array.isArray(parseWarnings)) return;
  for (const warning of parseWarnings) {
    const message = schoolImportParserWarningText(warning).replace(/\s+/g, ' ').trim().slice(0, 300);
    if (message) schoolImportWarning(result, 'parser', 'School parser warning', message, false);
  }
}

/* ============================================================
   SCHOOL STATS (house points / attendance / canteen balance) — Part B
   Stored per-kid in localStorage `fam_school_stats`, keyed by Fam ETC kid
   id: { [kidId]: { housePoints, attendance, punctual, canteenBalance,
   updatedAt, lastLowBalanceNotifiedAt } }. Matched from the extension's
   family-wide payload.schoolStats (array of { name, housePoints,
   attendance, punctual, canteenBalance }) by first-name, case-insensitive,
   against currentFamily.kids.

   The pure change-detection comparator (compareSchoolStats) and the kid
   name-matcher (matchKidByFirstName) live in public/js/school-stats.js —
   dependency-free so they're independently unit-testable from node --test
   (see tests/school-stats.test.js) without dragging in this whole
   DOM/localStorage-heavy file.
============================================================ */
const SCHOOL_STATS_KEY = 'fam_school_stats';
const { LOW_BALANCE_THRESHOLD, compareSchoolStats, matchKidByFirstName } = window.famSchoolStats;

function getSchoolStats() {
  return load(SCHOOL_STATS_KEY) || {};
}
function saveSchoolStats(stats) {
  save(SCHOOL_STATS_KEY, stats);
}

// STABLE global read by the dashboard widget (and, in principle, anything
// else that wants the latest school stats without re-deriving storage
// details) — mirrors the famGetSchoolMappings() pattern above.
function famGetSchoolStats() {
  return getSchoolStats();
}
window.famGetSchoolStats = famGetSchoolStats;

// Processes payload.schoolStats: matches each row to a kid, runs the pure
// comparator against the previously-stored value, persists the new
// records, and delivers any fired notifications both as an in-app toast
// and (best-effort, fire-and-forget) a real web push via /api/notify/self
// so it reaches the parent even if the tab is backgrounded.
async function processSchoolStats(kids, statsList) {
  if (!sessionUser || isKidSession() || !currentFamily || !Array.isArray(statsList) || !statsList.length) return 0;
  const importScope = `${sessionUser.id}:${currentFamily.id}`;
  const stillCurrent = () => !isKidSession() && `${sessionUser?.id}:${currentFamily?.id}` === importScope;
  const stored = getSchoolStats();
  const now = Date.now();
  let matched = 0;

  for (const stat of statsList) {
    if (!stillCurrent()) return matched;
    if (!stat) continue;
    const kid = matchKidByFirstName(kids, stat.name);
    if (!kid || !currentFamily.kids.some(member => member.id === kid.id)) continue;
    // The extension supplies first names; ambiguous names are not safe to
    // attribute to a shared child profile. Never migrate old browser snapshots.
    if (kids.filter(member => matchKidByFirstName([member], stat.name)).length !== 1) continue;
    matched++;

    const prev = stored[kid.id] || null;
    const { record, notifications: fired } = compareSchoolStats(kid.name || stat.name, prev, {
      housePoints: stat.housePoints ?? null,
      attendance: stat.attendance ?? null,
      punctual: stat.punctual ?? null,
      canteenBalance: stat.canteenBalance ?? null,
    }, now);
    stored[kid.id] = record;

    try {
      await window.auth.saveChildSchoolStats(kid.id, {
        housePoints: record.housePoints, attendance: record.attendance,
        punctual: record.punctual, canteenBalance: record.canteenBalance,
        importedAt: new Date(now).toISOString(),
      });
    } catch (_) {
      if (stillCurrent()) toast('School snapshot saved on this device; shared child view could not be updated. Import again when connected.');
    }
    if (!stillCurrent()) return matched;

    for (const n of fired) {
      if (!stillCurrent()) return matched;
      toast(`🏫 ${n.title}: ${n.body}`);
      try {
        await window.auth.notifySelf(n.title, n.body, n.tag);
      } catch (e) {
        // Best-effort — push not configured/subscribed, or offline. The
        // toast above already surfaced it in-app.
      }
    }
  }

  if (matched && stillCurrent()) {
    saveSchoolStats(stored);
    renderSchoolStatsWidget();
  }
  return matched;
}

async function legacyFamImportSchoolData(payload) {
  const result = {
    homeworkAdded: 0,
    eventsAdded: 0,
    timetableEventsAdded: 0,
    activityEventsAdded: 0,
    activityEventsRemoved: 0,
    schoolStatsUpdated: 0,
    homeworkSkipped: 0,
    intentionalSkipped: 0,
    homeworkIntentionalSkipped: 0,
    timetableIntentionalSkipped: 0,
    activityIntentionalSkipped: 0,
    importWarnings: [],
  };
  schoolImportMergeParserWarnings(result, payload && payload.parseWarnings);
  const intentionalSkip = (counter) => {
    result.intentionalSkipped++;
    result[counter]++;
  };
  try {
    if (isKidSession()) {
      toast('Ask a parent to import');
      return result;
    }
    if (!sessionUser || !currentFamily) {
      toast('❌ Please finish loading Fam ETC (sign in) before importing.');
      return result;
    }
    const kids = currentFamily.kids || [];
    const statsList = (payload && Array.isArray(payload.schoolStats)) ? payload.schoolStats : [];
    if (statsList.length) {
      try {
        result.schoolStatsUpdated = await processSchoolStats(kids, statsList);
      } catch (e) {
        schoolImportWarning(result, 'school-stats', 'School stats',
          `Could not update school stats: ${schoolImportErrorMessage(e)}`, false);
      }
    }

    const hasLegacyImport = !!(payload && (
      (Array.isArray(payload.homework) && payload.homework.length)
      || (Array.isArray(payload.timetable) && payload.timetable.length)
      || (Array.isArray(payload.activitySnapshots) && payload.activitySnapshots.length)
    ));
    if (!hasLegacyImport) {
      if (result.schoolStatsUpdated) toast(`🏫 Updated school stats for ${result.schoolStatsUpdated} child${result.schoolStatsUpdated === 1 ? '' : 'ren'}.`);
      return result;
    }

    // Resolve which child to import into: an explicit kidId, else a name
    // match, else the only child in the family. No need for the parent to
    // know any internal id.
    let kid = null;
    if (payload && payload.kidId) kid = kids.find((k) => k.id === payload.kidId);
    if (!kid && payload && payload.kidName) {
      const n = String(payload.kidName).trim().toLowerCase();
      kid = kids.find((k) => (k.name || '').trim().toLowerCase() === n);
    }
    if (!kid && kids.length === 1) kid = kids[0];
    if (!kid) {
      toast('❌ Import: which child? Enter a name — ' + (kids.map((k) => k.name).join(', ') || 'no children in this family'));
      return result;
    }
    const kidId = kid.id;
    const mappedMoodleUserId = String((payload && payload.moodleUserId) || '').trim();

    /* ---------- Homework ---------- */
    const hwList = (payload && Array.isArray(payload.homework)) ? payload.homework : [];
    if (hwList.length) {
      let existing;
      try {
        existing = await window.auth.getHomework({ kidId });
      } catch (e) {
        existing = [];
        schoolImportWarning(result, 'homework-read', 'Homework import',
          `Could not read existing homework: ${schoolImportErrorMessage(e, 'API read failed.')}`, false);
      }
      const existingIdentityKeys = new Set();
      const existingHomeworkKeys = new Set();
      const legacyByKey = new Map();
      for (const h of (existing || [])) {
        const baseKey = schoolImportHomeworkKey(h.title, h.dueDate);
        const notes = String(h.notes || '');
        const homeworkKey = notes.startsWith(SCHOOL_IMPORT_WARNING_TEXT) ? `${baseKey}|${notes}` : baseKey;
        existingHomeworkKeys.add(homeworkKey);
        const identityKey = schoolImportMoodleIdentityKey(h.moodleIdentity);
        if (identityKey) {
          existingIdentityKeys.add(identityKey);
          continue;
        }
        const matches = legacyByKey.get(homeworkKey) || [];
        matches.push(h);
        legacyByKey.set(homeworkKey, matches);
      }
      const seenThisRun = new Set();

      for (const hw of hwList) {
        if (!hw) {
          schoolImportWarning(result, 'homework', SCHOOL_IMPORT_HOMEWORK_FALLBACK_TITLE,
            'Empty homework row could not be imported.', false);
          continue;
        }
        if (hw.completed) {
          result.homeworkSkipped++;
          intentionalSkip('homeworkIntentionalSkipped');
          continue;
        }
        const rawTitle = hw.title;
        const rawDueDate = hw.dueDate;
        const title = String(rawTitle || '').trim() || SCHOOL_IMPORT_HOMEWORK_FALLBACK_TITLE;
        const dueDate = normalizeSchoolImportDate(rawDueDate) || schoolImportTodayIso();
        const normalizedRawDueDate = normalizeSchoolImportDate(rawDueDate);
        const malformed = !String(rawTitle || '').trim() || !normalizedRawDueDate;
        const warningMessage = [
          !String(rawTitle || '').trim() ? 'title is missing' : '',
          !normalizedRawDueDate ? 'due date is missing or unparseable' : '',
        ].filter(Boolean).join('; ');
        const notes = malformed
          ? schoolImportNotes({ title: rawTitle, dueDate: rawDueDate, subject: hw.subject, setDate: hw.setDate, rawText: hw.rawText, warnings: hw.warnings }, warningMessage)
          : (hw.setDate ? `Set ${hw.setDate}` : '');
        const key = malformed
          ? `${schoolImportHomeworkKey(title, dueDate)}|${notes}`
          : schoolImportHomeworkKey(title, dueDate);
        const moodleIdentity = schoolImportMoodleIdentity(mappedMoodleUserId, hw.moodleTaskId);
        const identityKey = schoolImportMoodleIdentityKey(moodleIdentity);
        const runKey = identityKey ? `moodle:${identityKey}` : `legacy:${key}`;
        if ((identityKey && existingIdentityKeys.has(identityKey))
            || (!identityKey && existingHomeworkKeys.has(key))
            || seenThisRun.has(runKey)) {
          result.homeworkSkipped++;
          intentionalSkip('homeworkIntentionalSkipped');
          continue;
        }
        seenThisRun.add(runKey);

        const legacyMatches = identityKey ? (legacyByKey.get(key) || []) : [];
        if (identityKey && legacyMatches.length === 1) {
          try {
            await window.auth.updateHomework(legacyMatches[0].id, { moodleIdentity });
            existingIdentityKeys.add(identityKey);
            legacyByKey.delete(key);
            result.homeworkSkipped++;
            intentionalSkip('homeworkIntentionalSkipped');
          } catch (e) {
            schoolImportWarning(result, 'homework', title,
              `Could not link Moodle completion sync: ${schoolImportErrorMessage(e, 'API write failed.')}`, false);
          }
          continue;
        }

        try {
          await window.auth.addHomework({
            kidId,
            title,
            subject: hw.subject || '',
            dueDate,
            source: 'school-portal',
            notes,
            moodleIdentity: moodleIdentity || undefined,
          });
          result.homeworkAdded++;
          if (identityKey) existingIdentityKeys.add(identityKey);
          else legacyByKey.set(key, [{ title, dueDate, notes }]);
          existingHomeworkKeys.add(key);
          if (malformed) {
            schoolImportWarning(result, 'homework', title, warningMessage, true);
          }
        } catch (e) {
          schoolImportWarning(result, 'homework', title,
            `Could not save homework: ${schoolImportErrorMessage(e, 'API write failed.')}`, false);
          if (malformed) {
            schoolImportWarning(result, 'homework', title, warningMessage, false);
          }
        }
      }

      // The extension runs inside an already-open Fam ETC tab. Refresh every
      // homework-backed surface immediately so a successful import cannot
      // leave that tab showing the pre-import snapshot.
      try {
        await loadHomework();
        renderHomeworkHub();
        renderCalendar();
        renderTodayScreen();
        updateHomeworkBadge();
      } catch (e) {
        schoolImportWarning(result, 'homework-refresh', 'Homework import',
          `Homework was saved but the view could not refresh: ${schoolImportErrorMessage(e)}`, false);
      }
    }

    /* ---------- Timetable -> calendar events (current Mon-Fri) ---------- */
    const ttList = (payload && Array.isArray(payload.timetable)) ? payload.timetable : [];
    if (ttList.length) {
      const monday = mondayOf(new Date());
      const events = getEvents();
      const existingKeys = new Set(events.map((e) => schoolImportEventKey(e.date, e.time, e.title, e.kidId)));
      let eventsChanged = false;

      for (const lesson of ttList) {
        if (!lesson || typeof lesson !== 'object' || !schoolImportHasRawContent(lesson)) {
          schoolImportWarning(result, 'timetable', SCHOOL_IMPORT_TIMETABLE_FALLBACK_TITLE,
            'Empty timetable row was not a usable candidate.', false);
          continue;
        }
        const offset = schoolImportDayOffset(lesson.day);
        const parsedDate = lesson.date ? normalizeSchoolImportDate(lesson.date) : null;
        const hasRawDate = !!String(lesson.date || '').trim();
        const date = hasRawDate
          ? (parsedDate || schoolImportTodayIso())
          : (offset === null ? schoolImportTodayIso() : isoDate(new Date(+monday + offset * 86400000)));
        const rawTitle = String(lesson.subject || '').trim() ? lesson.subject : lesson.title;
        const title = String(rawTitle || '').trim() || SCHOOL_IMPORT_TIMETABLE_FALLBACK_TITLE;
        const rawTime = lesson.time;
        const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(rawTime || '').trim())
          ? String(rawTime).trim()
          : '';
        const malformed = offset === null || (lesson.date && !parsedDate) || !String(rawTitle || '').trim() || !time;
        const warningMessage = [
          offset === null ? 'day is missing or unrecognized' : '',
          lesson.date && !parsedDate ? 'date is missing or unparseable' : '',
          !String(rawTitle || '').trim() ? 'subject/title is missing' : '',
          !time ? 'time is missing or invalid' : '',
        ].filter(Boolean).join('; ');
        const key = schoolImportEventKey(date, time, title, kidId);
        if (existingKeys.has(key)) {
          intentionalSkip('timetableIntentionalSkipped');
          continue;
        }

        try {
          const response = await window.auth.addCalendarEvent({
            kidId,
            title,
            date,
            time,
            endTime: '',
            category: 'school',
            notes: malformed
              ? schoolImportNotes({ day: lesson.day, dayLabel: lesson.dayLabel, date: lesson.date, period: lesson.period, periodRaw: lesson.periodRaw, time: lesson.time, timeRaw: lesson.timeRaw, subject: lesson.subject, title: lesson.title, rawText: lesson.rawText, warnings: lesson.warnings }, warningMessage)
              : 'Timetable',
            silent: true,
          });
          if (!response || !response.event) throw new Error('API returned no calendar event.');
          events.push(response.event);
          existingKeys.add(key);
          eventsChanged = true;
          if (!response.existing) {
            result.eventsAdded++;
            result.timetableEventsAdded++;
          } else {
            intentionalSkip('timetableIntentionalSkipped');
          }
          if (malformed) schoolImportWarning(result, 'timetable', title, warningMessage, true);
        } catch (e) {
          schoolImportWarning(result, 'timetable', title,
            `Could not save timetable item: ${schoolImportErrorMessage(e, 'API write failed.')}`, false);
          if (malformed) schoolImportWarning(result, 'timetable', title, warningMessage, false);
        }
      }

      if (eventsChanged) {
        try {
          saveEvents(events);
          renderCalendar();
        } catch (e) {
          schoolImportWarning(result, 'timetable-persistence', 'Timetable import',
            `Timetable events were accepted but local persistence failed: ${schoolImportErrorMessage(e)}`, false);
        }
      }
    }

    /* ---------- Signed-up activities -> exact calendar events ----------
       Each open ECA page sends a complete snapshot for one Moodle ECA id.
       The calendar's durable source fields survive server round-trips, so
       removals can target only extension-owned events from that exact page.
       Manual events are never adopted or deleted, and internal Moodle ids
       never appear in the user-visible notes field. ---------- */
    const activitySnapshots = (payload && Array.isArray(payload.activitySnapshots))
      ? payload.activitySnapshots
      : [];
    if (activitySnapshots.length) {
      let events = getEvents();
      let changed = false;
      const moodleUserId = String((payload && payload.moodleUserId) || '');

      for (const snapshot of activitySnapshots) {
        const ecaId = String((snapshot && snapshot.ecaId) || '').trim();
        if (!moodleUserId || !ecaId || !snapshot || !Array.isArray(snapshot.activities)) {
          schoolImportWarning(result, 'activity-snapshot', SCHOOL_IMPORT_ACTIVITY_FALLBACK_TITLE,
            'Activity snapshot was incomplete and could not be reconciled.', false);
          continue;
        }

        const normalizedActivities = [];
        const ordinaryActivities = [];
        let unsafeRemoval = false;
        const validEcaId = SCHOOL_IMPORT_NUMERIC_ID_RE.test(ecaId);
        const validKidId = SCHOOL_IMPORT_KID_ID_RE.test(String(kidId));
        for (const activity of snapshot.activities) {
          if (!activity || typeof activity !== 'object') {
            unsafeRemoval = true;
            schoolImportWarning(result, 'activity', SCHOOL_IMPORT_ACTIVITY_FALLBACK_TITLE,
              'Empty activity row could not be imported.', false);
            continue;
          }
          const clubId = String(activity.clubId || '').trim();
          const title = String(activity.title || '').trim();
          const date = normalizeSchoolImportDate(activity.date);
          const time = String(activity.time || '').trim();
          const validClubId = SCHOOL_IMPORT_NUMERIC_ID_RE.test(clubId) && validEcaId && validKidId;
          const validTitle = !!title;
          const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
          const malformed = !validTitle || !date || !validTime || !validClubId;
          if (malformed) unsafeRemoval = true;
          const fallbackTitle = validTitle ? title : SCHOOL_IMPORT_ACTIVITY_FALLBACK_TITLE;
          const fallbackDate = date || schoolImportTodayIso();
          const fallbackTime = validTime ? time : '';
          const warningMessage = [
            !validTitle ? 'title is missing' : '',
            !date ? 'date is missing or unparseable' : '',
            !validTime ? 'time is missing or invalid' : '',
            !validClubId ? 'club or ECA identifier is missing or invalid; automatic ECA removal cannot be guaranteed' : '',
          ].filter(Boolean).join('; ');
          const fallbackNotes = malformed
            ? schoolImportNotes({ title: activity.title, date: activity.date, time: activity.time, clubId: activity.clubId, timeslot: activity.timeslot, rawText: activity.rawText, warnings: activity.warnings }, warningMessage)
            : 'Signed up activity';

          if (validClubId) {
            const sourceId = ecaImportSourceId(kidId, ecaId, clubId);
            normalizedActivities.push({
              sourceType: ECA_SOURCE_TYPE, sourceId, title: fallbackTitle, date: fallbackDate, time: fallbackTime,
              ...(malformed ? { notes: fallbackNotes, warningMessage } : {}),
            });
          } else {
            unsafeRemoval = true;
            ordinaryActivities.push({
              title: fallbackTitle, date: fallbackDate, time: fallbackTime,
              notes: fallbackNotes, warningMessage,
            });
          }
        }

        const plan = planEcaSnapshotReconciliation(events, kidId, ecaId, normalizedActivities, { preserveOwned: unsafeRemoval });
        const failedRemovalMarkers = new Set();
        const plannedSourceIds = new Set(plan.add.map((activity) => activity.sourceId));
        for (const activity of normalizedActivities) {
          if (activity.warningMessage && !plannedSourceIds.has(activity.sourceId)) {
            schoolImportWarning(result, 'activity', activity.title,
              `${activity.warningMessage}; existing event was preserved; fallback was not added.`, false);
          }
        }
        for (const event of plan.remove) {
          if (String(event.id).startsWith('ev_')) {
            try {
              await window.auth.deleteCalendarEvent(event.id);
            } catch (e) {
              const parsed = parseEcaImportSource(event);
              if (parsed) failedRemovalMarkers.add(parsed.sourceId);
              schoolImportWarning(result, 'activity-remove', event.title || SCHOOL_IMPORT_ACTIVITY_FALLBACK_TITLE,
                `Could not remove old activity: ${schoolImportErrorMessage(e, 'API delete failed.')}; replacement was blocked.`, false);
              continue;
            }
          }
          events = events.filter((candidate) => candidate.id !== event.id);
          result.activityEventsRemoved++;
          changed = true;
        }

        for (const activity of plan.add) {
          if (failedRemovalMarkers.has(activity.sourceId)) {
            schoolImportWarning(result, 'activity-replacement', activity.title,
              'Replacement was blocked because the old activity could not be removed.', false);
            continue;
          }
          try {
            const activityPayload = {
              kidId,
              title: activity.title,
              date: activity.date,
              time: activity.time,
              endTime: '',
              category: 'school',
              notes: 'Signed up activity',
              silent: true,
            };
            if (activity.notes) activityPayload.notes = activity.notes;
            if (activity.sourceType) {
              Object.assign(activityPayload, {
                sourceType: activity.sourceType,
                sourceId: activity.sourceId,
              });
            }
            const response = await window.auth.addCalendarEvent(activityPayload);
            if (!response || !response.event) throw new Error('API returned no calendar event.');
            const stored = response.event;
            events = events.filter((event) => event.id !== stored.id).concat([stored]);
            if (!response.existing) {
              result.eventsAdded++;
              result.activityEventsAdded++;
            } else {
              intentionalSkip('activityIntentionalSkipped');
            }
            changed = true;
            if (activity.warningMessage) {
              const warningAdded = !response.existing;
              const warningMessage = warningAdded
                ? activity.warningMessage
                : `${activity.warningMessage}; existing event was preserved; fallback was not added.`;
              schoolImportWarning(result, 'activity', activity.title, warningMessage, warningAdded);
            }
          } catch (e) {
            schoolImportWarning(result, 'activity', activity.title,
              `Could not save activity: ${schoolImportErrorMessage(e, 'API write failed.')}`, false);
            if (activity.warningMessage) schoolImportWarning(result, 'activity', activity.title, activity.warningMessage, false);
          }
        }

        for (const activity of ordinaryActivities) {
          const key = schoolImportEventKey(activity.date, activity.time, activity.title, kidId);
          if (events.some((event) => schoolImportEventKey(event.date, event.time, event.title, event.kidId) === key)) {
            intentionalSkip('activityIntentionalSkipped');
            if (activity.warningMessage) schoolImportWarning(result, 'activity', activity.title,
              `${activity.warningMessage}; an equivalent calendar event already exists.`, true);
            continue;
          }
          try {
            const response = await window.auth.addCalendarEvent({
              kidId,
              title: activity.title,
              date: activity.date,
              time: activity.time,
              endTime: '',
              category: 'school',
              notes: activity.notes,
              silent: true,
            });
            if (!response || !response.event) throw new Error('API returned no calendar event.');
            events = events.concat([response.event]);
            changed = true;
            if (!response.existing) {
              result.eventsAdded++;
              result.activityEventsAdded++;
            } else {
              intentionalSkip('activityIntentionalSkipped');
            }
            if (activity.warningMessage) {
              const warningAdded = !response.existing;
              const warningMessage = warningAdded
                ? activity.warningMessage
                : `${activity.warningMessage}; existing event was preserved; fallback was not added.`;
              schoolImportWarning(result, 'activity', activity.title, warningMessage, warningAdded);
            }
          } catch (e) {
            schoolImportWarning(result, 'activity', activity.title,
              `Could not save activity: ${schoolImportErrorMessage(e, 'API write failed.')}`, false);
            if (activity.warningMessage) schoolImportWarning(result, 'activity', activity.title, activity.warningMessage, false);
          }
        }
      }

      if (changed) {
        try {
          saveEvents(events);
          renderCalendar();
        } catch (e) {
          schoolImportWarning(result, 'activity-persistence', 'Activity import',
            `Activities were accepted but local persistence failed: ${schoolImportErrorMessage(e)}`, false);
        }
      }
    }

    const firstWarning = result.importWarnings[0];
    toast(`🎓 Imported: ${result.homeworkAdded} homework, ${result.timetableEventsAdded} timetable events, ${result.activityEventsAdded} activities added, ${result.activityEventsRemoved} removed` +
      (result.intentionalSkipped ? ` (${result.intentionalSkipped} intentional skips)` : '') +
      (firstWarning ? ` ⚠️ ${result.importWarnings.length} review/error warning${result.importWarnings.length === 1 ? '' : 's'}: ${firstWarning.title} — ${firstWarning.message}` : ''));
    return result;
  } catch (e) {
    schoolImportWarning(result, 'import', 'School import', schoolImportErrorMessage(e, 'unknown error'), false);
    const firstWarning = result.importWarnings[0];
    toast(`❌ Import failed — review/error warning: ${firstWarning.title} — ${firstWarning.message}`);
    return result;
  }
}

// Stable bridge used by the current helper and safely callable by a stale
// extension worker. Only school stats cross this boundary; covered homework,
// timetable, and ECA fields are ignored even if an older extension sends them.
async function famImportSchoolData(payload) {
  const result = {
    homeworkAdded: 0,
    eventsAdded: 0,
    timetableEventsAdded: 0,
    activityEventsAdded: 0,
    activityEventsRemoved: 0,
    schoolStatsUpdated: 0,
    homeworkSkipped: 0,
    intentionalSkipped: 0,
    homeworkIntentionalSkipped: 0,
    timetableIntentionalSkipped: 0,
    activityIntentionalSkipped: 0,
    importWarnings: [],
  };
  if (isKidSession()) return result;
  if (!sessionUser || !currentFamily) return result;

  const stats = payload && Array.isArray(payload.schoolStats) ? payload.schoolStats : [];
  if (!stats.length) return result;
  try {
    result.schoolStatsUpdated = await processSchoolStats(currentFamily.kids || [], stats);
    if (result.schoolStatsUpdated) {
      toast(`🏫 Updated school stats for ${result.schoolStatsUpdated} child${result.schoolStatsUpdated === 1 ? '' : 'ren'}.`);
    }
  } catch (e) {
    // Stats are optional and local; the helper will retry on a later Moodle
    // visit without exposing Moodle content through an error string.
  }
  return result;
}

// Homework dates from Moodle look like "Thu 18 June" (no year) — infer the
// academic year: Aug-Dec = the earlier calendar year of the current
// Aug-Jul school year, Jan-Jul = the later one. Weekday-only dates resolve to
// the next local occurrence, including today. Already-ISO dates pass through
// unchanged. Returns null if unparseable.
function normalizeSchoolImportDate(raw, now) {
  if (!raw) return null;
  const s = String(raw).trim();
  const validDate = (year, monthIdx, dayNum) => {
    const date = new Date(0);
    date.setHours(0, 0, 0, 0);
    date.setFullYear(year, monthIdx, dayNum);
    return date.getFullYear() === year && date.getMonth() === monthIdx && date.getDate() === dayNum
      ? isoDate(date)
      : null;
  };
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) return validDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));

  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const weekdayText = s.toLowerCase().replace(/\.$/, '');
  const weekdayIdx = weekdays.findIndex((name) => weekdayText === name || weekdayText === name.slice(0, 3));
  if (weekdayIdx !== -1) {
    const today = now || new Date();
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    date.setDate(date.getDate() + (weekdayIdx - date.getDay() + 7) % 7);
    return isoDate(date);
  }

  const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
  const m = s.match(/(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?/);
  if (!m) return null;
  const dayNum = parseInt(m[1], 10);
  const monthName = m[2].toLowerCase();
  const monthIdx = MONTHS.findIndex((month, index) =>
    month === monthName || month.slice(0, 3) === monthName || (index === 8 && monthName === 'sept'));
  if (monthIdx === -1 || !dayNum) return null;

  let year;
  if (m[3]) {
    year = parseInt(m[3], 10);
  } else {
    const today = now || new Date();
    const curYear = today.getFullYear();
    const curMonth = today.getMonth(); // 0-11
    // Academic year runs Aug (7) -> Jul (6). If we're currently in the
    // Aug-Dec half, that half's calendar year is curYear; the Jan-Jul half
    // that follows is curYear+1. If we're in the Jan-Jul half, that half is
    // curYear and the preceding Aug-Dec half was curYear-1.
    const academicStartYear = curMonth >= 7 ? curYear : curYear - 1;
    year = monthIdx >= 7 ? academicStartYear : academicStartYear + 1;
  }
  return validDate(year, monthIdx, dayNum);
}

// The chrome extension's background.js calls window.famImportSchoolData(...)
// directly via chrome.scripting.executeScript (see chrome-extension/
// background.js) — no postMessage bridge needed, so none is registered here.
window.famImportSchoolData = famImportSchoolData;

/* ============================================================
   INIT
============================================================ */
async function init() {
  migrateLegacyStorage();
  const ok = await bootstrapSession();
  if (!ok) return; // redirected to /login
  window.famPuzzleStudio?.mount(document.getElementById('puzzle-studio'), () => sessionUser && currentFamily ? `${sessionUser.id}:${currentFamily.id}` : '');
  showDashboard();
  // Standalone feature pages and deep links (#calendar, ?tab=...) land directly.
  const deepTab = window.FamSchoolDayNav?.resolveDeepLinkTab?.();
  if (deepTab) {
    switchNavTab(deepTab);
  } else {
    const requestedTab = new URLSearchParams(window.location.search).get('tab');
    if (['today', 'calendar', 'homework', 'school', 'chat', 'personal', 'goals', 'activities', 'notes', 'settings', 'hermes'].includes(requestedTab)) {
      switchNavTab(requestedTab);
    }
  }
  const requestedChild = new URLSearchParams(window.location.search).get('child');
  if (requestedChild) openChildView(requestedChild);
  // Web push deep link for Cuety (data.url "/app?chat=hermes", see sw.js) —
  // Cuety now lives in its own nav tab, not the chat dock.
  if (new URLSearchParams(window.location.search).get('chat') === 'hermes') switchNavTab('hermes');
  startKidRequestPolling(); // parents: surface pending kid sign-in requests
  renderInstallAppControl();
  registerServiceWorker().then(renderNotificationsControl).then(startReminderLoop);
}

// Expose live bindings for modular School Day surface scripts (today, homework,
// school, chat, nav) while preserving lexical `let` bindings inside app.js.
if (typeof window !== 'undefined') {
  const sharedBindings = {
    sessionUser: [() => sessionUser, (v) => { sessionUser = v; }],
    currentFamily: [() => currentFamily, (v) => { currentFamily = v; }],
    activeChildViewId: [() => activeChildViewId, (v) => { activeChildViewId = v; }],
    activeKidId: [() => activeKidId, (v) => { activeKidId = v; }],
    todayActionItems: [() => todayActionItems, (v) => { todayActionItems = v; }],
    chatMessages: [() => chatMessages, (v) => { chatMessages = v; }],
    chatActiveRoom: [() => chatActiveRoom, (v) => { chatActiveRoom = v; }],
    hermesMessages: [() => hermesMessages, (v) => { hermesMessages = v; }],
    schoolFeedsInfo: [() => schoolFeedsInfo, (v) => { schoolFeedsInfo = v; }],
    schoolEvents: [() => schoolEvents, (v) => { schoolEvents = v; }],
    schoolSyncErrors: [() => schoolSyncErrors, (v) => { schoolSyncErrors = v; }],
    homeworkItems: [() => homeworkItems, (v) => { homeworkItems = v; }],
    homeworkLoadState: [() => homeworkLoadState, (v) => { homeworkLoadState = v; }],
    activeHomeworkId: [() => activeHomeworkId, (v) => { activeHomeworkId = v; }],
  };
  for (const [name, [get, set]] of Object.entries(sharedBindings)) {
    const desc = Object.getOwnPropertyDescriptor(window, name);
    if (!desc || desc.configurable) {
      Object.defineProperty(window, name, { configurable: true, enumerable: true, get, set });
    }
  }
}

document.addEventListener('DOMContentLoaded', init);
