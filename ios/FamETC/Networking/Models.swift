import Foundation

// MARK: - Domain models
//
// Mirrors server.js's lib/family.js and lib/chat.js response shapes exactly.
// Kept intentionally small — this is the whole Fam ETC domain model.

struct User: Codable, Identifiable {
    let id: String
    let email: String
    var name: String?
    var role: String? = nil    // "parent" | "kid" (matches server publicProfile)
    var kidId: String? = nil   // set when role == "kid" — the kid profile id
}

/// A parent member of a family, with a display name resolved server-side.
/// Mirrors `publicFamily().parents` (server lib/family.js).
struct Parent: Codable, Identifiable {
    let id: String
    var name: String?
}

struct Kid: Codable, Identifiable {
    let id: String
    var name: String
    var grade: String
    var color: String
    var photo: String? = nil
    let createdAt: String
    // NOTE: no `email` field — kids never get one, per privacy requirement.
}

struct Family: Codable, Identifiable {
    let id: String
    var name: String
    // The server redacts this from kid-scoped family responses. Parents still
    // receive it for family management, while kids must decode the same family
    // shape without learning the reusable join code.
    let inviteCode: String?
    var parentIds: [String]
    var parents: [Parent]? = nil   // id + display name for each parent (optional for cache back-compat)
    var kids: [Kid]
    let createdAt: String
    /// IANA time zone stored on the family (nil until set).
    var timezone: String? = nil
}

/// `POST /api/family/parent-invite` — the single-use, 48-hour code a parent gives a co-parent.
struct ParentInvite: Decodable, Equatable {
    let code: String
    let expiresAt: String
}

/// `GET|PUT /api/hermes/settings` (parents, full plan) — which topics Cuety may help the family with.
/// Decoded tolerantly: unknown keys are ignored, missing keys fall back to the defaults below.
struct HermesSettings: Decodable, Equatable {
    struct HelpsWith: Decodable, Equatable {
        var schoolDay: Bool?
        var homework: Bool?
        var dinner: Bool?
    }
    var helpsWith: HelpsWith?

    var schoolDay: Bool { helpsWith?.schoolDay ?? true }
    var homework: Bool { helpsWith?.homework ?? true }
    var dinner: Bool { helpsWith?.dinner ?? false }

    func value(for key: String) -> Bool {
        switch key {
        case "schoolDay": return schoolDay
        case "homework": return homework
        default: return dinner
        }
    }
}

/// `POST /api/family/kids/:kidId/setup-code` — the short code a parent shows so the
/// kid can type it on their own device.
struct KidSetupCode: Codable, Equatable {
    let code: String
    /// Expiry as an ISO-8601 string (an epoch-number response is normalised to one).
    let expiresAt: String
    let kidId: String

    /// `expiresAt` parsed for countdowns; nil if it can't be read.
    var expiresAtDate: Date? {
        let plain = ISO8601DateFormatter()
        let fractional = ISO8601DateFormatter()
        fractional.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return fractional.date(from: expiresAt) ?? plain.date(from: expiresAt)
    }

    init(code: String, expiresAt: String, kidId: String) {
        self.code = code
        self.expiresAt = expiresAt
        self.kidId = kidId
    }

    private enum CodingKeys: String, CodingKey { case code, expiresAt, kidId }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        code = try c.decode(String.self, forKey: .code)
        kidId = try c.decode(String.self, forKey: .kidId)
        if let text = try? c.decode(String.self, forKey: .expiresAt) {
            expiresAt = text
        } else {
            // Epoch milliseconds (server `nowMs()` convention) or seconds.
            let n = try c.decode(Double.self, forKey: .expiresAt)
            let seconds = n > 100_000_000_000 ? n / 1000 : n
            expiresAt = ISO8601DateFormatter().string(from: Date(timeIntervalSince1970: seconds))
        }
    }
}

/// A structured chat card: family homework/event references are tappable;
/// trip-* cards are informational timeline updates with category styling;
/// hermes-nudge cards are the private Cuety thread's actionable prompts
/// (docs/HERMES-THREADS-CONTRACT.md §3).
struct ChatCard: Codable, Equatable {
    let type: String   // "homework" | "event" | "trip-flight" | "hermes-nudge" | ...
    let id: String
    var title: String?
    var url: String? = nil
    var source: String? = nil
    /// hermes-nudge fields only — optional/additive so any other card type,
    /// and any card decoded before this feature shipped, keeps decoding.
    var kind: String? = nil
    var lines: [String]? = nil
    var actions: [HermesNudgeAction]? = nil
    var state: HermesNudgeState? = nil
    /// Set to `true` when a sibling's private homework card is redacted for a child session.
    var isPrivate: Bool? = nil

    private enum CodingKeys: String, CodingKey {
        case type, id, title, url, source, kind, lines, actions, state
        case isPrivate = "private"
    }
}

struct ChatReplyReference: Codable, Equatable {
    var messageId: String
    var senderName: String? = nil
    var snippet: String? = nil
}

struct ChatSticker: Codable, Equatable {
    var id: String

    static let allowlist: [(id: String, label: String, assetName: String)] = [
        ("dancing-dino", "Dancing Dino", "Corner-dancing-dino"),
        ("clever-fox", "Clever Fox", "Corner-clever-fox"),
        ("joyful-panda", "Joyful Panda", "Corner-joyful-panda"),
        ("happy-capybara", "Happy Capybara", "Corner-happy-capybara"),
        ("pizza-slice", "Pizza Slice", "Corner-pizza-slice"),
        ("lucky-frog", "Lucky Frog", "Corner-lucky-frog"),
        ("space-rocket", "Space Rocket", "Corner-space-rocket"),
        ("reading-bear", "Reading Bear", "Corner-reading-bear"),
        ("soccer-ball", "Soccer Ball", "Corner-soccer-ball"),
    ]

    var assetName: String? {
        Self.allowlist.first(where: { $0.id == id })?.assetName
    }

    var accessibilityLabel: String {
        Self.allowlist.first(where: { $0.id == id })?.label ?? id.replacingOccurrences(of: "-", with: " ").capitalized
    }
}

/// One button on a `hermes-nudge` card (docs/HERMES-THREADS-CONTRACT.md §3).
/// `open` actions are client navigation only (no server call); anything else
/// posts to the thread's `/actions` endpoint with this `id`.
struct HermesNudgeAction: Codable, Equatable, Identifiable {
    let id: String
    var label: String
    var style: String? = nil    // "primary" | "secondary"
    var open: String? = nil     // "homework" | "meals" | "goals" | "today" | unknown (treated as plain text)
    var done: Bool? = nil
    var doneLabel: String? = nil
}

/// A `hermes-nudge` card's resolution state (docs/HERMES-THREADS-CONTRACT.md §3).
struct HermesNudgeState: Codable, Equatable {
    var status: String   // "open" | "done" | "dismissed" | "snoozed"
    var label: String? = nil
    var at: String? = nil
    var by: String? = nil
    var until: String? = nil
}

/// Media attached to a chat message. GIF fields remain optional for the Giphy
/// contract; private attachment fields are additive and decode safely on older
/// cached messages.
struct ChatMedia: Codable, Equatable {
    let type: String       // "gif" | "attachment"
    var url: String?
    var previewUrl: String?
    var width: Int?
    var height: Int?
    var attachmentId: String?
    var filename: String?
    var mimeType: String?
    var size: Int?
    var kind: String?      // "photo" | "video" | "file" | "audio"
    /// Voice messages only (docs/VOICE-MESSAGES.md): recording length in ms.
    /// Optional so older cached messages and non-audio media keep decoding.
    var durationMs: Int?
}

struct ChatMessage: Codable, Identifiable, Equatable {
    let id: String
    let familyId: String
    let senderType: String   // "parent" | "kid"
    let senderId: String
    var postedByUserId: String?
    var text: String
    var card: ChatCard?
    var media: ChatMedia? = nil
    let createdAt: String
    var deleted: Bool
    var deletedBy: String?
    var flagged: Bool
    var flagReason: String?
    var flaggedBy: String?
    /// Trips (docs/TRIPS-PLAN.md): "family" or "trip:<tripId>". Optional so old
    /// cached/decoded messages (pre-Trips) keep decoding — treat a missing value
    /// as the family room.
    var roomId: String? = nil
    /// Server-resolved sender display name — set for trip rooms, where the
    /// sender may be a guest the client can't resolve via `family.parents`/
    /// `family.kids`. Optional/back-compat; family-room messages may also carry
    /// it (harmless — `AppStore.senderName(for:)` prefers it when present).
    var senderName: String? = nil
    /// True only for a server-created Buzz. Optional for cached messages from
    /// before Buzz existed; `isBuzz` keeps the UI check simple and fails closed.
    var buzz: Bool? = nil
    /// Emoji reactions (one of `ChatReaction.all`), absent on older payloads.
    var reactions: [ChatReaction]? = nil
    /// Quoted reply reference (School Day). Optional/additive.
    var replyTo: ChatReplyReference? = nil
    /// One of the 9 allowlisted My Corner stickers (School Day). Optional/additive.
    var sticker: ChatSticker? = nil
    /// Client-supplied idempotency key echoed on the sender's POST response.
    var clientMessageId: String? = nil

    var isBuzz: Bool { buzz == true }
}

enum OptimisticChatStatus: Equatable {
    case sending
    case failed
}

struct ChatEventDraft: Equatable, Identifiable {
    var id: String = UUID().uuidString
    var title: String
    var date: String? = nil
    var time: String? = nil
    var kidId: String? = nil
    var location: String? = nil
    var notes: String? = nil
    var sourceMessageId: String? = nil
}

struct OptimisticChatItem: Identifiable, Equatable {
    let clientMessageId: String
    let roomId: String
    let senderType: String
    let senderId: String
    let text: String
    let card: ChatCard?
    let media: ChatMedia?
    let replyTo: ChatReplyReference?
    let sticker: ChatSticker?
    let createdAt: String
    var status: OptimisticChatStatus
    var error: String?

    var id: String { clientMessageId }
}

/// One reaction on a message: which of the five, who added it, and their
/// display names (server-resolved; optional for cached messages).
struct ChatReaction: Codable, Equatable {
    let key: String
    var userIds: [String]
    var names: [String]? = nil

    struct Option: Hashable { let key: String; let emoji: String }
    /// The fixed eight, in display order: server key and emoji.
    static let all: [Option] = [
        Option(key: "thumbsup", emoji: "👍"), Option(key: "heart", emoji: "❤️"), Option(key: "laugh", emoji: "😂"),
        Option(key: "wow", emoji: "😮"), Option(key: "sad", emoji: "😢"), Option(key: "pray", emoji: "🙏"),
        Option(key: "fire", emoji: "🔥"), Option(key: "party", emoji: "🎉"),
    ]
    static func emoji(for key: String) -> String? { all.first { $0.key == key }?.emoji }
}

/// The room id for the always-present family chat thread (docs/TRIPS-PLAN.md).
/// Every existing family-chat call site defaults to this room, so a build with
/// no trips behaves exactly as before.
let familyRoomId = "family"

/// One chat room (`GET /api/chat/rooms`): the family thread, the private
/// per-user Cuety thread (roomId "hermes"), or a per-trip thread scoped
/// `"trip:<tripId>"`. Drives the iOS Chat tab's room list once a user has
/// more than the family room.
struct ChatRoom: Decodable, Identifiable {
    let roomId: String
    var tripId: String? = nil
    var title: String
    var memberCount: Int? = nil
    /// "family" | "assistant" | "trip" (docs/HERMES-THREADS-CONTRACT.md §1).
    /// Optional/additive — clients must ignore unknown keys, and a
    /// pre-Cuety server response simply omits it.
    var kind: String? = nil
    /// Server-computed unread count per room (optional/additive).
    var unreadCount: Int? = nil

    var id: String { roomId }
}

/// A pending kid sign-in request awaiting a parent's approval. Mirrors the
/// server's publicForParent shape (lib/kid-access.js): a kid entered the family
/// invite code + a name on their device; approving creates the kid profile and
/// lets them register a passkey.
struct KidAccessRequest: Codable, Identifiable {
    let id: String
    var name: String
    var deviceLabel: String?
    let createdAt: String
    /// The kid this request is for when a parent's setup code created it (the server sends
    /// `kidId` only for targeted requests, null otherwise and on older servers).
    var kidId: String? = nil
}

/// A calendar event from a subscribed school feed (read-only). Mirrors the
/// objects returned by `/api/calendar/sync` (lib/school-feeds.collectFromCache).
struct CalendarEvent: Codable, Identifiable {
    var uid: String?
    var feedId: String? = nil
    var title: String
    var start: String?     // ISO-8601 (or all-day date)
    var end: String?
    var allDay: Bool?
    var location: String?
    var feedLabel: String?
    var kidId: String?
    var isDeadline: Bool?
    var type: String?      // "event" | "deadline"
    var sourceLabel: String? = nil
    var previousStart: String? = nil
    var movedAt: String? = nil

    var id: String { uid ?? "\(feedLabel ?? "")|\(title)|\(start ?? "")" }
    var isImportedTimetable: Bool { feedId == "sta-child-timetable" }
}

/// A manually-added family appointment (`/api/calendar/events`), server-synced
/// across the family. Distinct from read-only school-feed `CalendarEvent`s.
///
/// The server expands a recurring series into occurrences (lib/events.js
/// `expandRecurring`): every occurrence shares the series' `id`, and carries
/// `seriesId`/`recurring`/`occurrenceDate` plus `date`/`endDate` shifted to
/// that occurrence. Non-recurring events keep the plain shape with those
/// fields nil.
struct FamilyEvent: Codable, Identifiable {
    let id: String
    var title: String
    var date: String      // YYYY-MM-DD
    var time: String?     // HH:mm
    var endTime: String?
    var endDate: String?      // YYYY-MM-DD — multi-day span end (nil = single day)
    var notes: String?
    var location: String? = nil
    var category: String?
    var kidId: String?
    var driverMemberId: String? = nil
    var driverName: String? = nil
    var repeatRule: String?   // "none" | "daily" | "weekly" | "biweekly" | "monthly" (server key "repeat")
    var repeatUntil: String?  // YYYY-MM-DD
    var seriesId: String?     // set on expanded occurrences — the series' event id
    var recurring: Bool?      // true on expanded occurrences
    var occurrenceDate: String?  // this occurrence's date (== date) on expanded occurrences
    /// True when the signed-in user created this event OR is a parent (server-computed,
    /// GET /api/calendar/events). Optional for cache/back-compat — treat nil as false
    /// (not editable/deletable) since the app always round-trips through the server.
    var canEdit: Bool?
    /// Optional opaque source reference. Chat conversions use sourceType="chat"
    /// and the family-chat message id; the server keeps it immutable.
    var sourceType: String? = nil
    var sourceId: String? = nil
    var sourceLabel: String? = nil

    /// True for a recurring series or any of its expanded occurrences.
    var isRecurring: Bool { recurring == true || (repeatRule ?? "none") != "none" }

    private enum CodingKeys: String, CodingKey {
        case id, title, date, time, endTime, endDate, notes, location, category, kidId
        case driverMemberId, driverName
        case repeatRule = "repeat"
        case repeatUntil, seriesId, recurring, occurrenceDate, canEdit, sourceType, sourceId, sourceLabel
    }
}

// MARK: - School Summary & Feeds

struct SchoolChildCounts: Codable, Equatable {
    var homework: Int
    var timetable: Int
}

struct SchoolChildSummary: Codable, Equatable, Identifiable {
    let kidId: String
    var name: String
    var connected: Bool
    var lastSuccessAt: String? = nil
    var status: String
    var calendars: [String] = []
    var counts: SchoolChildCounts? = nil

    var id: String { kidId }

    init(kidId: String, name: String, connected: Bool, lastSuccessAt: String? = nil,
         status: String, calendars: [String] = [], counts: SchoolChildCounts? = nil) {
        self.kidId = kidId
        self.name = name
        self.connected = connected
        self.lastSuccessAt = lastSuccessAt
        self.status = status
        self.calendars = calendars
        self.counts = counts
    }

    private enum CodingKeys: String, CodingKey {
        case kidId, name, connected, lastSuccessAt, status, calendars, counts
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        kidId = try c.decode(String.self, forKey: .kidId)
        name = try c.decode(String.self, forKey: .name)
        connected = try c.decode(Bool.self, forKey: .connected)
        lastSuccessAt = try c.decodeIfPresent(String.self, forKey: .lastSuccessAt)
        status = try c.decode(String.self, forKey: .status)
        calendars = try c.decodeIfPresent([String].self, forKey: .calendars) ?? []
        counts = try c.decodeIfPresent(SchoolChildCounts.self, forKey: .counts)
    }
}

struct SchoolSummaryResponse: Codable, Equatable {
    var children: [SchoolChildSummary]
    var calendars: [String] = []

    init(children: [SchoolChildSummary], calendars: [String] = []) {
        self.children = children
        self.calendars = calendars
    }

    private enum CodingKeys: String, CodingKey {
        case children, calendars
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        children = try c.decodeIfPresent([SchoolChildSummary].self, forKey: .children) ?? []
        calendars = try c.decodeIfPresent([String].self, forKey: .calendars) ?? []
    }
}

struct SchoolFeedConnectionStatus: Codable, Equatable, Identifiable {
    let kidId: String
    var connected: Bool
    var updatedAt: String? = nil
    var lastAttemptAt: String? = nil
    var lastSyncAt: String? = nil
    var nextSyncAt: String? = nil
    var syncDue: Bool? = nil
    var paused: Bool? = nil
    var lastError: String? = nil
    var week: Int? = nil
    var homeworkCount: Int? = nil
    var timetableCount: Int? = nil

    var id: String { kidId }
}

struct SchoolStatusResponse: Codable, Equatable {
    var connected: Bool
    var encryptionAvailable: Bool? = nil
    var feedEncryptionAvailable: Bool? = nil
    var feedConnections: [SchoolFeedConnectionStatus] = []
}

struct CalendarFeedBuiltin: Codable, Equatable, Identifiable {
    let id: String
    var name: String
    var description: String? = nil
    var filterKeyword: String? = nil
}

struct CalendarFeedSubscription: Codable, Equatable, Identifiable {
    let id: String
    var kidId: String
    var feedId: String? = nil
    var customName: String? = nil
    var label: String? = nil
    var filterKeyword: String? = nil
    var deadline: Bool? = nil
    var createdAt: String? = nil
}

struct CalendarFeedsResponse: Codable, Equatable {
    var builtin: [CalendarFeedBuiltin] = []
    var subscriptions: [CalendarFeedSubscription] = []
    var lastSyncAt: String? = nil
}

/// One student-owned step in a homework plan. The array order is significant:
/// the server's idempotent step endpoint addresses these by index.
struct HomeworkChecklistItem: Codable, Equatable {
    var text: String
    var done: Bool

    init(text: String, done: Bool = false) {
        self.text = text
        self.done = done
    }
}

/// A homework item (`/api/homework`). Kids see their own; parents see the family's.
struct HomeworkItem: Codable, Identifiable {
    let id: String
    var kidId: String?
    var title: String
    var subject: String?
    var dueDate: String    // YYYY-MM-DD
    var dueTime: String?   // HH:mm
    var status: String     // "todo" | "in_progress" | "done"
    var effortMin: Int?
    /// Additive server fields stay optional so pre-checklist caches and existing
    /// memberwise construction remain source- and wire-compatible.
    var notes: String? = nil
    var checklist: [HomeworkChecklistItem]? = nil

    var isDone: Bool { status == "done" }
    /// Normalizes a missing legacy checklist without changing item order, since
    /// checklist indices are part of the step-mutation API contract.
    var checklistItems: [HomeworkChecklistItem] { checklist ?? [] }
    var completedChecklistCount: Int { checklistItems.filter(\.done).count }
    var remainingChecklistCount: Int { checklistItems.count - completedChecklistCount }
    var firstIncompleteChecklistIndex: Int? { checklistItems.firstIndex { !$0.done } }
    var firstIncompleteChecklistItem: HomeworkChecklistItem? {
        firstIncompleteChecklistIndex.map { checklistItems[$0] }
    }
}

/// A family action from `GET /api/family/actions`. The server scopes the list
/// for kid sessions to shared actions plus actions assigned to that kid. The
/// native Today card deliberately renders only the display fields; notes and
/// reference ids stay in the model for wire compatibility but are not shown.
struct FamilyAction: Codable, Identifiable {
    let id: String
    let familyId: String
    var title: String
    var notes: String?
    var status: String       // "open" | "done" | "snoozed"
    var dueDate: String?
    var dueTime: String?
    var assigneeType: String // "parent" | "kid" | "family"
    var assigneeId: String?
    var kidId: String?
    var sourceType: String   // "manual" | "homework" | "calendar" | ...
    var sourceId: String?
    var createdBy: String?
    var createdAt: String
    var updatedAt: String?
    var snoozedUntil: String?
    var completedAt: String? = nil
    /// Set when a kid added this reminder for themselves (they may delete it).
    var createdByKidId: String? = nil

    var isDone: Bool { status == "done" }
}

/// A GIF result from the Giphy proxy (`/api/gifs/*`).
struct GifResult: Codable, Identifiable {
    let id: String
    var previewUrl: String
    var url: String
    var width: Int?
    var height: Int?
}

/// A ref pointer attached to a note back to the thing it was pinned from
/// (a quote, a chat message, a news item, etc). Mirrors `lib/notes.js`.
struct NoteRef: Codable {
    var kind: String
    var id: String
    var context: String?
}

/// A parent/kid reflection or pinned snippet (`/api/notes`). Mirrors
/// `lib/notes.js`'s note shape.
struct Note: Codable, Identifiable {
    let id: String
    var authorType: String   // "kid" | "parent"
    var authorId: String
    var date: String         // YYYY-MM-DD
    var body: String
    var source: String       // "manual" | "quote" | "sat" | "chat" | "social" | "news"
    var ref: NoteRef?
}

struct NotesResponse: Codable { var notes: [Note] }
struct NoteResponse: Codable { var note: Note }

/// A dated story from the authenticated recent-news feed. The server and
/// client both enforce the rolling 14-day window before this reaches Today.
struct RecentNewsItem: Codable, Identifiable {
    let id: String
    var cat: String
    var headline: String
    var summary: String
    var url: String
    var publishedAt: String
    var source: String
    var question: String
    var scheduledFor: String? = nil
}

struct RecentNewsResponse: Codable {
    var items: [RecentNewsItem]
    var maxAgeDays: Int
    var choices: [DailyNewsChoice]? = nil
    var editionDate: String? = nil
}

struct DailyNewsChoice: Codable, Identifiable {
    var category: String
    var label: String
    var article: RecentNewsItem?
    var id: String { category }
}

struct VocabularyWord: Codable {
    var word: String
    var pos: String
    var def: String
    var example: String
}

/// Optional weekly-learning context. These fields are additive so an older
/// cached vocabulary response remains decodable.
struct VocabularyRoot: Codable {
    var form: String
    var meaning: String
    var origin: String
}

struct WeeklyQuote: Codable {
    var text: String
    var author: String
    var theme: String
    var weekStart: String
}

struct VocabularyGrammar: Codable {
    var title: String
    var explanation: String
    var example: String
}

struct VocabularyLesson: Codable {
    var title: String
    var focus: String
    var explanation: String
    var examples: [String]
    var grammar: VocabularyGrammar? = nil
}

struct VocabularyContextOption: Codable {
    var text: String
    var explanation: String
}

struct VocabularyChallenge: Codable {
    var id: String
    var prompt: String
    var options: [VocabularyContextOption]
    var answerIndex: Int
}

struct DailyVocabularyResponse: Codable {
    var date: String
    var weekStart: String
    var word: VocabularyWord
    var weekWords: [VocabularyWord]
    var challenge: VocabularyChallenge
    var theme: String? = nil
    var root: VocabularyRoot? = nil
    var quote: WeeklyQuote? = nil
    var lesson: VocabularyLesson? = nil
}

/// A single word bank entry (`/api/wordbank`). Mirrors `lib/wordbank.js`.
struct WordBankEntry: Codable, Identifiable {
    var word: String
    var state: String   // "learning" | "mastered" | "known"
    var seenCount: Int
    var correctCount: Int

    var id: String { word }
}

struct WordStats: Codable {
    var learning: Int
    var mastered: Int
    var known: Int
}

struct WordBankResponse: Codable { var words: [WordBankEntry]; var stats: WordStats }
struct WordEntryResponse: Codable { var entry: WordBankEntry }

struct WordQuizQuestion: Codable {
    var word: String
    var prompt: String
    var options: [String]
    var answerIndex: Int
}

struct WordQuizResponse: Codable {
    var questions: [WordQuizQuestion]
    var needMore: Bool? = nil
}

/// A single brain teaser question served for the day (`/api/brainteaser/today`).
/// Mirrors `lib/brainteaser.js`.
struct BrainTeaserQ: Codable, Identifiable {
    var qid: String
    var q: String
    var options: [String]
    var answerIndex: Int
    var exp: String? = nil
    var resurfaced: Bool? = nil
    var visual: BrainTeaserVisual? = nil
    var category: String? = nil
    var difficulty: String? = nil

    var id: String { qid }
}

struct BrainTeaserVisual: Codable {
    var kind: String
    var alt: String
    var items: [String]
    var columns: Int? = nil

    /// An invalid optional diagram must never hide the complete text question.
    var isRenderable: Bool {
        guard ["sequence", "balance", "path", "rotation"].contains(kind),
              !alt.isEmpty, alt.count <= 600, (2...25).contains(items.count),
              items.allSatisfy({ !$0.isEmpty && $0.count <= 48 }) else { return false }
        if let columns { return (2...5).contains(columns) && items.count % columns == 0 }
        return true
    }
}

struct BrainTeaserPracticeResponse: Codable {
    var count: Int
    var questions: [BrainTeaserQ]
}

struct BrainTeaserTodayResponse: Codable {
    var date: String
    var count: Int
    var questions: [BrainTeaserQ]
}

struct CrosswordEntry: Codable, Identifiable {
    var number: Int
    var direction: String
    var clue: String
    var answer: String
    var row: Int
    var col: Int

    var id: String { "\(number)-\(direction)" }
}

struct CrosswordPuzzle: Codable {
    var rows: Int
    var cols: Int
    var solution: [String]
    var entries: [CrosswordEntry]
}

/// A per-player review item supplied with a crossword. These are deliberately
/// separate from the word-bank contract: reviewing one does not change its
/// placement or mastery state.
struct CrosswordPracticeWord: Codable, Identifiable {
    var word: String
    var definition: String
    var example: String?
    var reason: String

    var id: String { word }
}

struct SudokuPuzzle: Codable {
    var puzzle: String
    var solution: String
    var size: Int
    var difficulty: String
}

struct MentalMathPuzzle: Codable {
    var title: String
    var prompt: String
    var answer: String
    var explanation: String
}

struct PuzzleSource: Codable {
    var title: String
    var url: String
    var publishedAt: String
}

struct PuzzleChart: Codable {
    var title: String
    var unit: String
    var labels: [String]
    var values: [Double]
    var source: PuzzleSource
}

struct PuzzleQuestion: Codable, Identifiable {
    var id: String
    var passage: String
    var prompt: String
    var options: [String]
    var answerIndex: Int
    var explanations: [String]
    var attribution: String? = nil
}

struct DailyPuzzleResponse: Codable {
    var date: String
    var available: Bool
    var type: String?
    var title: String?
    var instructions: String?
    var crossword: CrosswordPuzzle?
    var practiceWords: [CrosswordPracticeWord]? = nil
    var sudoku: SudokuPuzzle?
    var mentalMath: MentalMathPuzzle? = nil
    var chart: PuzzleChart? = nil
    var question: PuzzleQuestion? = nil
}

// MARK: - Response wrappers (thin, match server.js route shapes)

struct FamiliesResponse: Codable { var families: [Family] }
struct GifsResponse: Codable { var gifs: [GifResult] }
struct CalendarSyncResponse: Codable { var events: [CalendarEvent]?; var lastSyncAt: String?; var throttled: Bool? }
struct FamilyEventsResponse: Codable { var events: [FamilyEvent] }
struct FamilyEventResponse: Codable { var event: FamilyEvent; var existing: Bool? = nil }
struct HomeworkResponse: Codable { var homework: [HomeworkItem] }
struct HomeworkItemResponse: Codable { var homework: HomeworkItem }
struct FamilyActionsResponse: Codable { var actions: [FamilyAction] }
struct FamilyActionResponse: Codable { var action: FamilyAction }

/// `POST /api/kid-plans`: what the server added from a kid's spoken note.
struct KidPlansResult: Codable, Equatable {
    struct Item: Codable, Equatable, Identifiable {
        var type: String   // "event" | "reminder"
        var id: String
        var title: String
        var date: String
        var time: String?
        var label: String?
        var isReminder: Bool { type == "reminder" }
    }
    struct Skipped: Codable, Equatable {
        var title: String?
        var reason: String
    }
    var requestId: String
    var reply: String
    var items: [Item]
    var undone: Bool
    var skipped: [Skipped]?
}
struct FamilyResponse: Codable { var family: Family }
struct FamilyKidResponse: Codable { var family: Family; var kid: Kid }
struct KidAccessRequestsResponse: Codable { var requests: [KidAccessRequest] }
/// Read receipts (`reads` on chat GETs, `POST …/chat/read`): one forward-only
/// "read up to" mark per room member. Optional fields keep older servers and
/// partial payloads decoding.
struct ChatRead: Codable, Equatable {
    let userId: String
    var name: String? = nil
    let messageId: String
    var messageCreatedAt: String? = nil
    var readAt: String? = nil
}
/// `reads` is absent on servers from before read receipts.
struct MessagesResponse: Codable { var messages: [ChatMessage]; var reads: [ChatRead]? = nil; var updated: [ChatMessage]? = nil }
struct ChatReadsResponse: Codable { var reads: [ChatRead] }
/// One receive response: messages plus the room's read marks (nil = unknown).
/// `updated` carries older messages edited in place (reactions); they are
/// merged by id and never move the receive cursor.
struct ChatPage { var messages: [ChatMessage]; var reads: [ChatRead]? = nil; var updated: [ChatMessage] = [] }
struct MessageResponse: Codable { var message: ChatMessage }
/// `POST /api/hermes/thread/messages/:messageId/actions` (docs/HERMES-THREADS-CONTRACT.md §2):
/// `message` is the tapped card, updated; `messages` are new Cuety follow-ups to append.
struct HermesNudgeActionResponse: Codable { var message: ChatMessage; var messages: [ChatMessage] }
struct OKResponse: Codable { var ok: Bool }

struct UploadResponse: Codable {
    var ok: Bool
    var filename: String
    var size: Int
    var mimetype: String
}

struct BillingStatusResponse: Codable {
    var status: String?
    var plan: String?
    var currentPeriodEnd: String?
}
struct BillingCheckoutResponse: Codable { var url: String? }
struct BillingPortalResponse: Codable { var url: String? }

struct HealthResponse: Codable { var ok: Bool?; var status: String? }
struct MeResponse: Codable { var user: User? }

// MARK: - Meals (parent composite + family shopping; /api/ai/parse parent-gated)
//
// Mirrors the server's meals shapes. The composite Meals response is
// parent-only; the shopping projection is family-readable for kids.

/// `category` ∈ produce, protein, dairy, grain, pantry, frozen, spice, other.
/// `level` ∈ "plenty" | "some" | "low".
struct PantryItem: Codable, Identifiable {
    let id: String
    var name: String
    var category: String
    var level: String
    var unitHint: String? = nil
    var expiresOn: String? = nil
    var updatedAt: String? = nil
    var updatedBy: String? = nil
}

/// `slot` is usually "dinner"; unknown/extra server fields are ignored by Codable.
struct MenuEntry: Codable, Identifiable {
    let id: String
    var date: String     // YYYY-MM-DD
    var slot: String? = nil
    var title: String
    var note: String? = nil
    var recipeId: String? = nil
    var createdAt: String? = nil
    var cookedAt: String? = nil

    var isCooked: Bool { cookedAt != nil }
}

/// One menu entry proposed by Cuety for `POST /api/meals/menu/import-chat/:messageId/preview`.
struct MealPlanPreviewItem: Codable, Identifiable {
    let key: String
    var date: String
    var slot: String
    var title: String

    var id: String { key }
}

/// An imported menu entry that would replace an existing entry at the same key.
struct MealPlanConflict: Codable, Identifiable {
    let key: String
    var date: String
    var slot: String
    var title: String
    var existingEntryId: String
    var existingTitle: String

    var id: String { key }
}

/// A menu entry Cuety cannot import, with the server-provided reason.
struct MealPlanBlocked: Codable, Identifiable {
    let key: String
    var date: String
    var slot: String
    var title: String
    var reason: String

    var id: String { key }
}

struct MealPlanPreviewResponse: Codable {
    var items: [MealPlanPreviewItem]
    var conflicts: [MealPlanConflict]
    var blocked: [MealPlanBlocked]
    var imported: Bool

    init(items: [MealPlanPreviewItem] = [], conflicts: [MealPlanConflict] = [],
         blocked: [MealPlanBlocked] = [], imported: Bool = false) {
        self.items = items
        self.conflicts = conflicts
        self.blocked = blocked
        self.imported = imported
    }

    private enum CodingKeys: String, CodingKey {
        case items, conflicts, blocked, imported
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        items = try c.decodeIfPresent([MealPlanPreviewItem].self, forKey: .items) ?? []
        conflicts = try c.decodeIfPresent([MealPlanConflict].self, forKey: .conflicts) ?? []
        blocked = try c.decodeIfPresent([MealPlanBlocked].self, forKey: .blocked) ?? []
        imported = try c.decodeIfPresent(Bool.self, forKey: .imported) ?? false
    }
}

struct MealPlanImportResponse: Codable {
    var menu: [MenuEntry]
    var importedEntries: [MenuEntry]
    var blocked: [MealPlanBlocked]
    var existing: Bool

    init(menu: [MenuEntry] = [], importedEntries: [MenuEntry] = [],
         blocked: [MealPlanBlocked] = [], existing: Bool = false) {
        self.menu = menu
        self.importedEntries = importedEntries
        self.blocked = blocked
        self.existing = existing
    }

    private enum CodingKeys: String, CodingKey {
        case menu, importedEntries, blocked, existing
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        menu = try c.decodeIfPresent([MenuEntry].self, forKey: .menu) ?? []
        importedEntries = try c.decodeIfPresent([MenuEntry].self, forKey: .importedEntries) ?? []
        blocked = try c.decodeIfPresent([MealPlanBlocked].self, forKey: .blocked) ?? []
        existing = try c.decodeIfPresent(Bool.self, forKey: .existing) ?? false
    }
}

// MARK: - Trip itinerary import (Trip chat)

/// One itinerary item proposed by Cuety for a native Trip-chat review.
/// Import responses contain persisted itinerary rows with `id` instead of the
/// preview-only `key`; decoding that id as the key keeps this DTO usable for
/// both frozen response shapes without introducing a native Trip model.
struct TripItineraryImportItem: Codable, Identifiable {
    let key: String
    var date: String
    var time: String
    var title: String
    var category: String
    var note: String

    var id: String { key }

    private enum CodingKeys: String, CodingKey {
        case key, id, date, time, title, category, note
    }

    init(key: String, date: String, time: String, title: String, category: String, note: String) {
        self.key = key
        self.date = date
        self.time = time
        self.title = title
        self.category = category
        self.note = note
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        key = try c.decodeIfPresent(String.self, forKey: .key)
            ?? (try c.decode(String.self, forKey: .id))
        date = try c.decode(String.self, forKey: .date)
        time = try c.decode(String.self, forKey: .time)
        title = try c.decode(String.self, forKey: .title)
        category = try c.decode(String.self, forKey: .category)
        note = try c.decode(String.self, forKey: .note)
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(key, forKey: .key)
        try c.encode(date, forKey: .date)
        try c.encode(time, forKey: .time)
        try c.encode(title, forKey: .title)
        try c.encode(category, forKey: .category)
        try c.encode(note, forKey: .note)
    }
}

struct TripItineraryDuplicate: Codable, Identifiable {
    let key: String
    var date: String
    var time: String
    var title: String
    var category: String
    var note: String
    var existingItemId: String
    var existingTitle: String

    var id: String { key }
}

struct TripItineraryPreviewResponse: Codable {
    var items: [TripItineraryImportItem]
    var duplicates: [TripItineraryDuplicate]
    var imported: Bool

    init(items: [TripItineraryImportItem] = [], duplicates: [TripItineraryDuplicate] = [], imported: Bool = false) {
        self.items = items
        self.duplicates = duplicates
        self.imported = imported
    }

    private enum CodingKeys: String, CodingKey {
        case items, duplicates, imported
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        items = try c.decodeIfPresent([TripItineraryImportItem].self, forKey: .items) ?? []
        duplicates = try c.decodeIfPresent([TripItineraryDuplicate].self, forKey: .duplicates) ?? []
        imported = try c.decodeIfPresent(Bool.self, forKey: .imported) ?? false
    }
}

/// The response's full `trip` payload is intentionally ignored: native Trip
/// planning remains HybridWebView-backed and has no native Trip domain model.
struct TripItineraryImportResponse: Codable {
    var importedItems: [TripItineraryImportItem]
    var skippedDuplicates: [TripItineraryDuplicate]
    var existing: Bool

    init(importedItems: [TripItineraryImportItem] = [], skippedDuplicates: [TripItineraryDuplicate] = [], existing: Bool = false) {
        self.importedItems = importedItems
        self.skippedDuplicates = skippedDuplicates
        self.existing = existing
    }

    private enum CodingKeys: String, CodingKey {
        case importedItems, skippedDuplicates, existing
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        importedItems = try c.decodeIfPresent([TripItineraryImportItem].self, forKey: .importedItems) ?? []
        skippedDuplicates = try c.decodeIfPresent([TripItineraryDuplicate].self, forKey: .skippedDuplicates) ?? []
        existing = try c.decodeIfPresent(Bool.self, forKey: .existing) ?? false
    }
}

struct ShoppingItem: Codable, Identifiable {
    let id: String
    var text: String
    var category: String? = nil
    var assigneeUserId: String? = nil
    var done: Bool
    var doneBy: String? = nil
    var doneAt: String? = nil
    var addedBy: String? = nil
    var createdAt: String? = nil
    var sourceType: String? = nil
    var sourceId: String? = nil

    // Compatibility aliases for pre-family-shopping call sites and cached
    // payloads. New requests/responses use the canonical text/done names.
    var name: String {
        get { text }
        set { text = newValue }
    }
    var checked: Bool {
        get { done }
        set { done = newValue }
    }

    private enum CodingKeys: String, CodingKey {
        case id, text, name, category, assigneeUserId, done, checked, doneBy, doneAt, addedBy, createdAt, sourceType, sourceId
    }

    init(id: String, text: String, category: String? = nil, assigneeUserId: String? = nil,
         done: Bool = false, doneBy: String? = nil, doneAt: String? = nil,
         addedBy: String? = nil, createdAt: String? = nil, sourceType: String? = nil,
         sourceId: String? = nil) {
        self.id = id
        self.text = text
        self.category = category
        self.assigneeUserId = assigneeUserId
        self.done = done
        self.doneBy = doneBy
        self.doneAt = doneAt
        self.addedBy = addedBy
        self.createdAt = createdAt
        self.sourceType = sourceType
        self.sourceId = sourceId
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        text = try c.decodeIfPresent(String.self, forKey: .text)
            ?? (try c.decodeIfPresent(String.self, forKey: .name))
            ?? ""
        category = try c.decodeIfPresent(String.self, forKey: .category)
        assigneeUserId = try c.decodeIfPresent(String.self, forKey: .assigneeUserId)
        done = try c.decodeIfPresent(Bool.self, forKey: .done)
            ?? (try c.decodeIfPresent(Bool.self, forKey: .checked))
            ?? false
        doneBy = try c.decodeIfPresent(String.self, forKey: .doneBy)
        doneAt = try c.decodeIfPresent(String.self, forKey: .doneAt)
        addedBy = try c.decodeIfPresent(String.self, forKey: .addedBy)
        createdAt = try c.decodeIfPresent(String.self, forKey: .createdAt)
        sourceType = try c.decodeIfPresent(String.self, forKey: .sourceType)
        sourceId = try c.decodeIfPresent(String.self, forKey: .sourceId)
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(text, forKey: .text)
        try c.encodeIfPresent(category, forKey: .category)
        try c.encodeIfPresent(assigneeUserId, forKey: .assigneeUserId)
        try c.encode(done, forKey: .done)
        try c.encodeIfPresent(doneBy, forKey: .doneBy)
        try c.encodeIfPresent(doneAt, forKey: .doneAt)
        try c.encodeIfPresent(addedBy, forKey: .addedBy)
        try c.encodeIfPresent(createdAt, forKey: .createdAt)
        try c.encodeIfPresent(sourceType, forKey: .sourceType)
        try c.encodeIfPresent(sourceId, forKey: .sourceId)
    }
}

struct MealsTargets: Codable {
    var proteinGPerMeal: Int? = nil
    var fiberGPerMeal: Int? = nil
}

struct MealsPrefs: Codable {
    var dinnerTime: String? = nil
    var cuisines: [String]? = nil
    var avoid: [String]? = nil
    var diets: [String]? = nil
    var targets: MealsTargets? = nil
}

/// `GET /api/meals` response body — pantryEvents is server-internal audit data
/// the app doesn't render, so it's left undeclared (Codable ignores unknown keys).
struct MealsState: Codable {
    var pantry: [PantryItem] = []
    var menu: [MenuEntry] = []
    var shopping: [ShoppingItem] = []
    var prefs: MealsPrefs? = nil
}

/// One item detected from a pantry photo (`POST /api/ai/parse`, kind:"pantry") —
/// reviewed/edited by the user before bulk-adding to the pantry. `id` is local-only
/// (not sent to/from the server) so the review list can identify rows for editing.
struct ScannedPantryItem: Codable, Identifiable {
    var id = UUID()
    var name: String
    var category: String
    var levelGuess: String
    var unitHint: String? = nil

    private enum CodingKeys: String, CodingKey { case name, category, levelGuess, unitHint }
}

// MARK: Recipes

struct RecipeIngredient: Codable, Identifiable, Hashable {
    var name: String
    var category: String
    var core: Bool
    var qtyHint: String? = nil

    var id: String { "\(name)|\(category)" }
}

struct RecipePrep: Codable, Identifiable, Hashable {
    var label: String
    var leadHours: Int

    var id: String { "\(label)|\(leadHours)" }
}

struct RecipeCoverage: Codable, Hashable {
    var have: [String]
    var missing: [String]
    var coreMissing: [String]
    var ratio: Double
}

/// One recipe from the existing parent-only Meals library. List responses
/// include pantry coverage; the recipe itself carries the full ingredients and
/// steps, so native detail can open instantly without a second request.
struct Recipe: Codable, Identifiable, Hashable {
    let id: String
    var title: String
    var cuisine: String
    var region: String
    var slots: [String]
    var veg: Bool
    var spice: Int
    var kidFriendly: Bool
    var timeMins: Int
    var prep: [RecipePrep]
    var ingredients: [RecipeIngredient]
    var steps: [String]
    var proteinGPerPortion: Int
    var fiberGPerPortion: Int
    var allergens: [String]
    var tags: [String]
    var coverage: RecipeCoverage? = nil
}

struct RecipeListResponse: Codable { var recipes: [Recipe] }

struct PantryItemResponse: Codable { var item: PantryItem }
struct PantryItemsResponse: Codable { var items: [PantryItem] }
struct MenuEntryResponse: Codable { var entry: MenuEntry }
struct ShoppingItemsResponse: Codable { var shopping: [ShoppingItem] }
struct ShoppingItemResponse: Codable { var item: ShoppingItem; var existing: Bool? = nil }
struct AIParsePantryResponse: Codable { var items: [ScannedPantryItem] }
