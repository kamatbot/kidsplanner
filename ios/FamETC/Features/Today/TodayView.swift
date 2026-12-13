import SwiftUI

struct TodayScreen: View {
    @Environment(AppStore.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var showAddEvent = false
    @State private var showAccountSheet = false
    @State private var showSchool = false
    @State private var showActionsSheet = false
    @State private var detailHomeworkID: String?
    @State private var detailEventRef: TodayEventRef?
    @State private var schoolAgendaItem: AgendaItem?
    @State private var claimBusy = false
    @State private var claimError: String?
    @State private var lastClaimedPickupID: String?

    let onOpenHomework: () -> Void
    let onOpenMeals: () -> Void
    /// Week / day shortcut: open the Calendar tab on a yyyy-MM-dd day.
    let onOpenCalendar: (String) -> Void

    init(
        onOpenHomework: @escaping () -> Void = {},
        onOpenMeals: @escaping () -> Void = {},
        onOpenCalendar: @escaping (String) -> Void = { _ in }
    ) {
        self.onOpenHomework = onOpenHomework
        self.onOpenMeals = onOpenMeals
        self.onOpenCalendar = onOpenCalendar
    }

    private var scope: String { "\(store.me?.id ?? "")|\(store.family?.id ?? "")" }
    private var todayKey: String { Agenda.todayKey() }
    private var firstName: String {
        let own = store.ownName.split(separator: " ").first.map(String.init) ?? ""
        if !own.isEmpty { return own }
        if !store.isParent, let kidId = store.me?.kidId {
            return store.kids.first(where: { $0.id == kidId })?.name ?? ""
        }
        return ""
    }
    private var greetingLead: String { TodayCalmCopy.greeting(for: Date()) }
    private var dateLabel: String { Date().formatted(.dateTime.weekday(.wide).day().month(.wide)) }

    private var scopedOpenHomework: [HomeworkItem] {
        let scoped = store.homework.filter {
            !$0.isDone && (store.isParent || $0.kidId == store.me?.kidId)
        }
        return StudyStartPriority.sorted(from: scoped, today: todayKey)
    }

    private var schoolStatus: TodaySchoolStatus {
        TodaySchoolStatus.evaluate(
            summary: store.schoolSummary,
            error: store.schoolSummaryError,
            isLoading: store.isLoadingSchoolSummary
        )
    }

    private var decision: TodayDecision {
        if let claimedID = lastClaimedPickupID,
           let claimed = store.visibleFamilyEvents.first(where: {
               $0.id == claimedID && $0.date == todayKey && $0.driverMemberId == store.me?.id
           }) {
            let higherUrgent = TodayDecisionPriority.urgentChange(from: store.visibleEvents, today: todayKey)
            if let higherUrgent { return .urgentChange(higherUrgent) }
            return .claimedPickupByMe(claimed)
        }
        return TodayDecisionPriority.select(
            events: store.visibleEvents,
            familyEvents: store.visibleFamilyEvents,
            actions: store.actions,
            homework: store.homework,
            isParent: store.isParent,
            kidId: store.me?.kidId,
            canViewAction: { store.canViewAction($0) },
            canManageOwnKidAction: { action in store.me?.kidId.map { store.canManageOwnKidAction(action, ownKidId: $0) } ?? false },
            today: todayKey
        )
    }

    var body: some View {
        ScrollView {
            TimelineView(.periodic(from: .now, by: 300)) { _ in
                VStack(alignment: .leading, spacing: sizeClass == .regular ? Space.xl : Space.lg) {
                    SchoolDayTodayHeader(
                        greetingLead: greetingLead,
                        name: firstName,
                        dateLabel: dateLabel,
                        isParent: store.isParent,
                        schoolStatus: schoolStatus,
                        onOpenAccount: { showAccountSheet = true },
                        onOpenFullDay: openFullDay,
                        onOpenSchool: openSchoolTab,
                        onAdd: { showAddEvent = true }
                    )

                    if store.family == nil && store.syncError != nil && !store.isRefreshing {
                        FamilyLoadRecoveryCard(
                            error: store.syncError ?? "Couldn't load your family.",
                            onRetry: { Task { await store.refresh() } },
                            onOpenAccount: { showAccountSheet = true }
                        )
                    }

                    if store.isParent, case .needsAttention(let message, _) = schoolStatus,
                       let summary = store.schoolSummary,
                       summary.children.contains(where: { !$0.connected || $0.status == "error" }) {
                        SchoolAttentionBanner(summary: summary, fallbackMessage: message, onOpenSchool: openSchoolTab)
                    }

                    TodayDecisionCard(
                        decision: decision,
                        isParent: store.isParent,
                        kids: store.kids,
                        parents: store.family?.parents ?? [],
                        claimBusy: claimBusy,
                        claimError: claimError,
                        onClaimPickup: { ev in claimPickup(ev, action: "claim") },
                        onReleasePickup: { ev in claimPickup(ev, action: "release") },
                        onAskForRide: askForRide,
                        onOpenEvent: { ev in detailEventRef = TodayEventRef(eventID: ev.id, occurrenceDate: ev.date) },
                        onOpenSchoolEvent: { ev in openSchoolEventDetail(ev) },
                        onOpenFullDay: openFullDay,
                        onCompleteAction: completeCommitment,
                        onOpenAllActions: { showActionsSheet = true },
                        onOpenHomework: { item in detailHomeworkID = item.id }
                    )

                    TodayPendingHomeworkSection(
                        items: scopedOpenHomework,
                        isParent: store.isParent,
                        kids: store.kids,
                        isLoading: store.isLoadingHomework,
                        error: store.homeworkError,
                        onViewAll: onOpenHomework,
                        onOpenItem: { item in detailHomeworkID = item.id },
                        onRetry: { Task { await store.loadCalendarAndHomework(force: true) } }
                    )

                    TodayUpNext(
                        kidID: store.isParent ? nil : store.me?.kidId,
                        onAddEvent: { showAddEvent = true },
                        onOpenFullDay: openFullDay
                    )

                    FamilyAccountEntry()
                }
                .padding(sizeClass == .regular ? 32 : 16)
                .padding(.bottom, max(Layout.bottomNavigationClearance, Space.xl))
                .frame(maxWidth: 960, alignment: .leading)
                .frame(maxWidth: .infinity, alignment: .center)
            }
        }
        .id(scope)
        .background(ScreenBackground(glow: true))
        .scrollDismissesKeyboard(.interactively)
        .refreshable {
            await store.refreshDashboard()
            if store.family != nil { await store.loadSchoolSummary() }
        }
        .task(id: scope) {
            if store.family != nil, store.schoolSummary == nil {
                await store.loadSchoolSummary()
            }
        }
        .onChange(of: store.me?.id) { _, _ in
            lastClaimedPickupID = nil
            claimError = nil
            showAccountSheet = false
            showActionsSheet = false
        }
        .onChange(of: store.needsAuth) { _, needsAuth in
            if needsAuth {
                lastClaimedPickupID = nil
                claimError = nil
                showAccountSheet = false
                showActionsSheet = false
            }
        }
        .sheet(isPresented: $showAddEvent) {
            if store.isParent {
                AddEventSheet()
            } else {
                KidAddPlansSheet(initialMode: .event, initialDate: Date())
            }
        }
        .sheet(isPresented: $showAccountSheet) { FamilyAccountSheet() }
        .sheet(isPresented: $showSchool) {
            NavigationStack {
                SchoolScreen()
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Done") { showSchool = false }
                        }
                    }
            }
            .tint(Palette.sdViolet)
        }
        .sheet(isPresented: $showActionsSheet) { FamilyRingsActionsSheet() }
        .sheet(item: Binding(
            get: { detailHomeworkID.map { HWRef(id: $0) } },
            set: { detailHomeworkID = $0?.id }
        )) { ref in
            HomeworkAssignmentDetailSheet(
                homeworkID: ref.id,
                onScheduledStudyTime: { draft in
                    store.pendingEventDraftFromChat = draft
                    store.pendingCalendarDayKey = draft.date ?? todayKey
                    store.pendingTab = .calendar
                },
                onSharedToChat: {
                    store.pendingTab = .chat
                }
            )
        }
        .sheet(item: $detailEventRef) { ref in
            EventDetailSheet(eventId: ref.eventID, occurrenceDate: ref.occurrenceDate)
        }
        .sheet(item: $schoolAgendaItem) { item in
            SchoolAgendaDetail(item: item)
        }
    }

    private func openFullDay() {
        store.pendingCalendarDayKey = todayKey
        store.pendingCalendarMode = .day
        store.pendingTab = .calendar
        onOpenCalendar(todayKey)
    }

    private func openSchoolTab() {
        showSchool = true
    }

    private func openSchoolEventDetail(_ ev: CalendarEvent) {
        let items = Agenda.items(on: todayKey, events: [ev], familyEvents: [], homework: [])
        if let first = items.first {
            schoolAgendaItem = first
        } else {
            openFullDay()
        }
    }

    private func claimPickup(_ ev: FamilyEvent, action: String) {
        guard !claimBusy, store.isParent else { return }
        claimBusy = true
        claimError = nil
        Task {
            let error = await store.claimPickup(eventId: ev.id, action: action)
            claimBusy = false
            if let error {
                claimError = error
                Haptics.notify(.error)
            } else {
                if action == "claim" {
                    lastClaimedPickupID = ev.id
                    Haptics.notify(.success)
                } else {
                    if lastClaimedPickupID == ev.id { lastClaimedPickupID = nil }
                    Haptics.selection()
                }
            }
        }
    }

    private func askForRide(_ ev: FamilyEvent) {
        Haptics.selection()
        let timeText = ev.time.flatMap { $0.isEmpty ? nil : " at \($0)" } ?? ""
        store.enqueueChatMessage(
            text: "Can someone pick me up for \(ev.title)\(timeText)?",
            card: ["type": "event", "id": ev.id, "title": ev.title],
            roomId: familyRoomId
        )
        store.pendingChatRoomId = familyRoomId
        store.pendingTab = .chat
    }

    private func completeCommitment(_ action: FamilyAction) {
        Haptics.impact(.light)
        Task {
            await store.completeAction(action)
            if store.actions.first(where: { $0.id == action.id })?.isDone == true {
                Haptics.notify(.success)
            }
        }
    }
}

// MARK: - School status & header

enum TodaySchoolStatus: Equatable {
    case hidden
    case quiet(label: String)
    case needsAttention(label: String, isAmber: Bool)

    var label: String {
        switch self {
        case .hidden: return ""
        case .quiet(let label), .needsAttention(let label, _): return label
        }
    }

    var isAmber: Bool {
        if case .needsAttention(_, let amber) = self { return amber }
        return false
    }

    static func evaluate(
        summary: SchoolSummaryResponse?,
        error: String?,
        isLoading: Bool,
        now: Date = Date(),
        staleInterval: TimeInterval = 12 * 3600
    ) -> TodaySchoolStatus {
        if error != nil {
            return .needsAttention(label: "Check school", isAmber: true)
        }
        guard let summary else {
            return isLoading ? .quiet(label: "Checking school…") : .quiet(label: "School")
        }
        if summary.children.isEmpty {
            return .quiet(label: "School")
        }
        if summary.children.contains(where: { !$0.connected || $0.status == "disconnected" }) {
            return .needsAttention(label: "Connect school", isAmber: true)
        }
        if summary.children.contains(where: { $0.status == "error" }) {
            return .needsAttention(label: "School sync issue", isAmber: true)
        }
        if summary.children.contains(where: { $0.status == "paused" }) {
            return .needsAttention(label: "School paused", isAmber: true)
        }
        let hasStale = summary.children.contains { child in
            guard let raw = child.lastSuccessAt, let date = Agenda.parseISO(raw) else {
                return child.status == "pending"
            }
            return now.timeIntervalSince(date) > staleInterval
        }
        if hasStale {
            return .needsAttention(label: "School stale", isAmber: true)
        }
        return .quiet(label: "School synced")
    }
}

private struct SchoolDayTodayHeader: View {
    @Environment(AppStore.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.dynamicTypeSize) private var textSize

    let greetingLead: String
    let name: String
    let dateLabel: String
    let isParent: Bool
    let schoolStatus: TodaySchoolStatus
    let onOpenAccount: () -> Void
    let onOpenFullDay: () -> Void
    let onOpenSchool: () -> Void
    let onAdd: () -> Void

    private var avatarText: String {
        if let first = name.first { return String(first).uppercased() }
        return store.me?.email.first.map { String($0).uppercased() } ?? "F"
    }

    private var greetingText: Text {
        let leadFont = sizeClass == .regular ? Typography.greetingLeadRegular : Typography.greetingLead
        let nameFont = sizeClass == .regular ? Typography.greetingRegular : Typography.greeting
        if isParent {
            guard !name.isEmpty else { return Text(greetingLead).font(nameFont) }
            return Text("\(greetingLead), ").font(leadFont) + Text(name).font(nameFont)
        } else {
            return Text(name.isEmpty ? "Hi there" : "Hi \(name)").font(nameFont)
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            HStack(alignment: .center, spacing: Space.md) {
                Button {
                    Haptics.selection()
                    onOpenAccount()
                } label: {
                    if !isParent, let kid = store.kids.first(where: { $0.id == store.me?.kidId }) {
                        KidProfileAvatar(kid: kid, size: 44)
                    } else {
                        Text(avatarText)
                            .font(Theme.display(18, weight: .bold, relativeTo: .title3))
                            .foregroundStyle(Palette.sdAction)
                            .frame(width: 44, height: 44)
                            .background(Palette.sdWash, in: Circle())
                            .overlay(Circle().strokeBorder(Palette.sdRule, lineWidth: 1))
                    }
                }
                .buttonStyle(PressableStyle(scale: 0.96))
                .accessibilityLabel("Family tools and account")
                .accessibilityIdentifier("today.header.account")

                greetingText
                    .foregroundStyle(Palette.sdInk)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)

                CircleIconButton(
                    systemImage: "plus",
                    label: isParent ? "Add event" : "Add plan",
                    hint: "Add to calendar",
                    action: onAdd
                )
                .accessibilityIdentifier("today.header.add")
            }

            ViewThatFits(in: .horizontal) {
                HStack(spacing: Space.sm) {
                    fullDayButton
                    if isParent && schoolStatus != .hidden {
                        schoolStatusButton
                    }
                    Spacer(minLength: 0)
                }
                VStack(alignment: .leading, spacing: Space.xs) {
                    fullDayButton
                    if isParent && schoolStatus != .hidden {
                        schoolStatusButton
                    }
                }
            }
        }
    }

    private var fullDayButton: some View {
        Button {
            Haptics.selection()
            onOpenFullDay()
        } label: {
            HStack(spacing: 6) {
                Text(textSize.isAccessibilitySize ? Date().formatted(.dateTime.month(.abbreviated).day()) : dateLabel)
                Text("· Full day")
                    .foregroundStyle(Palette.sdAction)
                Image(systemName: "chevron.right")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Palette.sdAction)
            }
            .font(Typography.label.weight(.semibold))
            .foregroundStyle(Palette.sdMuted)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 44)
            .background(Palette.sdCard, in: Capsule())
            .overlay(Capsule().strokeBorder(Palette.sdRule, lineWidth: 1))
        }
        .buttonStyle(PressableStyle(scale: 0.98))
        .accessibilityLabel("\(dateLabel), open full day in Calendar")
        .accessibilityIdentifier("today.header.fullDay")
    }

    private var schoolStatusButton: some View {
        Button {
            Haptics.selection()
            onOpenSchool()
        } label: {
            HStack(spacing: 6) {
                Image(systemName: schoolStatus.isAmber ? "exclamationmark.triangle.fill" : "checkmark.icloud")
                    .font(.system(size: 13, weight: .semibold))
                Text(schoolStatus.label)
            }
            .font(Typography.label.weight(.semibold))
            .foregroundStyle(schoolStatus.isAmber ? Palette.sdAmberInk : Palette.sdMuted)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 44)
            .background(schoolStatus.isAmber ? Palette.sdAmberSoft : Palette.sdCard, in: Capsule())
            .overlay(
                Capsule().strokeBorder(schoolStatus.isAmber ? Palette.sdAmber.opacity(0.45) : Palette.sdRule, lineWidth: 1)
            )
        }
        .buttonStyle(PressableStyle(scale: 0.98))
        .accessibilityLabel("School status: \(schoolStatus.label)")
        .accessibilityHint("Opens School tab")
        .accessibilityIdentifier("today.header.schoolStatus")
    }
}

private struct FamilyLoadRecoveryCard: View {
    let error: String
    let onRetry: () -> Void
    let onOpenAccount: () -> Void

    var body: some View {
        Card(padding: Space.lg) {
            VStack(alignment: .leading, spacing: Space.sm) {
                Label("Couldn't load your family", systemImage: "wifi.exclamationmark")
                    .font(Typography.cardTitle)
                    .foregroundStyle(Palette.sdAmberInk)
                Text(error)
                    .font(Typography.caption)
                    .foregroundStyle(Palette.sdMuted)
                HStack(spacing: Space.sm) {
                    Button("Retry", action: onRetry)
                        .buttonStyle(.borderedProminent)
                        .tint(Palette.sdViolet)
                        .frame(minHeight: 44)
                    Button("Account & sign out", action: onOpenAccount)
                        .buttonStyle(.bordered)
                        .frame(minHeight: 44)
                }
            }
        }
        .accessibilityIdentifier("today.familyRecovery")
    }
}

private struct SchoolAttentionBanner: View {
    let summary: SchoolSummaryResponse
    let fallbackMessage: String
    let onOpenSchool: () -> Void

    private var headline: String {
        let disconnected = summary.children.filter { !$0.connected || $0.status == "disconnected" }
        if !disconnected.isEmpty {
            let names = disconnected.map(\.name).joined(separator: " & ")
            return "Connect \(names)'s school"
        }
        let errored = summary.children.filter { $0.status == "error" }
        if !errored.isEmpty {
            return "Check \(errored.map(\.name).joined(separator: " & "))'s school sync"
        }
        return fallbackMessage
    }

    var body: some View {
        Button {
            Haptics.selection()
            onOpenSchool()
        } label: {
            HStack(spacing: Space.md) {
                Image(systemName: "graduationcap.fill")
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(Palette.sdAmberInk)
                    .frame(width: 40, height: 40)
                    .background(Palette.sdAmberSoft, in: Circle())
                VStack(alignment: .leading, spacing: 2) {
                    Text(headline)
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdInk)
                    Text("Bring in homework and class timetables.")
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                }
                Spacer(minLength: Space.sm)
                Image(systemName: "chevron.right")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Palette.sdAmberInk)
            }
            .padding(Space.md)
            .frame(maxWidth: .infinity, minHeight: 56, alignment: .leading)
            .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.card - 6, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Radius.card - 6, style: .continuous).strokeBorder(Palette.sdAmber.opacity(0.45), lineWidth: 1))
        }
        .buttonStyle(PressableStyle())
        .accessibilityIdentifier("today.schoolBanner")
    }
}

// MARK: - Decision priority & card

enum TodayDecision: Equatable {
    case urgentChange(CalendarEvent)
    case unclaimedPickup(FamilyEvent)
    case claimedPickupByMe(FamilyEvent)
    case unhandledCommitment(FamilyAction)
    case unfinishedAssignment(HomeworkItem)
    case allClear

    static func == (lhs: TodayDecision, rhs: TodayDecision) -> Bool {
        switch (lhs, rhs) {
        case (.urgentChange(let a), .urgentChange(let b)): return a.id == b.id
        case (.unclaimedPickup(let a), .unclaimedPickup(let b)): return a.id == b.id
        case (.claimedPickupByMe(let a), .claimedPickupByMe(let b)): return a.id == b.id
        case (.unhandledCommitment(let a), .unhandledCommitment(let b)): return a.id == b.id
        case (.unfinishedAssignment(let a), .unfinishedAssignment(let b)): return a.id == b.id
        case (.allClear, .allClear): return true
        default: return false
        }
    }
}

enum TodayDecisionPriority {
    static func isPickupEvent(_ ev: FamilyEvent) -> Bool {
        guard !ev.isImportedTimetable,
              !ev.id.hasPrefix("trip_ev_"),
              !ev.id.hasPrefix("meal_ev_") else { return false }
        if let driver = ev.driverMemberId, !driver.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            return true
        }
        let haystack = "\(ev.title) \(ev.notes ?? "")".lowercased()
        let phrases = ["pickup", "pick up", "pick-up", "dropoff", "drop off", "drop-off", "carpool"]
        if phrases.contains(where: { haystack.contains($0) }) { return true }
        return haystack.range(of: #"\b(ride|drive)\b"#, options: .regularExpression) != nil
    }

    static func urgentChange(from events: [CalendarEvent], today: String = Agenda.todayKey()) -> CalendarEvent? {
        events
            .filter { !$0.isImportedTimetable }
            .filter { ev in
                guard let prev = ev.previousStart?.trimmingCharacters(in: .whitespacesAndNewlines),
                      !prev.isEmpty else { return false }
                return dayKey(for: ev) == today
            }
            .sorted { ($0.start ?? "", $0.id) < ($1.start ?? "", $1.id) }
            .first
    }

    static func unclaimedPickup(from familyEvents: [FamilyEvent], today: String = Agenda.todayKey()) -> FamilyEvent? {
        familyEvents
            .filter { ev in
                ev.date == today
                    && isPickupEvent(ev)
                    && (ev.driverMemberId?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ?? true)
            }
            .sorted { ($0.time ?? "23:59", $0.title, $0.id) < ($1.time ?? "23:59", $1.title, $1.id) }
            .first
    }

    static func select(
        events: [CalendarEvent],
        familyEvents: [FamilyEvent],
        actions: [FamilyAction],
        homework: [HomeworkItem],
        isParent: Bool,
        kidId: String?,
        canViewAction: (FamilyAction) -> Bool = { _ in true },
        canManageOwnKidAction: (FamilyAction) -> Bool = { _ in false },
        today: String = Agenda.todayKey()
    ) -> TodayDecision {
        // 1. Urgent change today (moved event today)
        if let moved = urgentChange(from: events, today: today) {
            return .urgentChange(moved)
        }

        // 2. Unclaimed pickup today
        if let pickup = unclaimedPickup(from: familyEvents, today: today) {
            return .unclaimedPickup(pickup)
        }

        // 3. Next unhandled commitment (non-homework open FamilyAction)
        let scopedActions = actions.filter { action in
            guard !action.isDone,
                  action.sourceType != "homework",
                  canViewAction(action),
                  ActionQueue.effectiveDue(action)?.isSnoozed != true else { return false }
            return isParent || canManageOwnKidAction(action)
        }
        if let nextCommitment = ActionQueue.sortActive(scopedActions).first {
            return .unhandledCommitment(nextCommitment)
        }

        // 4. First unfinished assignment
        let scopedHomework = homework.filter { !$0.isDone && (isParent || $0.kidId == kidId) }
        if let firstHw = StudyStartPriority.select(from: scopedHomework, today: today) {
            return .unfinishedAssignment(firstHw)
        }

        return .allClear
    }

    private static func dayKey(for event: CalendarEvent) -> String {
        let raw = event.start ?? ""
        if !((event.allDay ?? false) || raw.count <= 10), let date = Agenda.parseISO(raw) {
            return DateFmt.ymd.string(from: date)
        }
        return String(raw.prefix(10))
    }
}

private struct TodayDecisionCard: View {
    let decision: TodayDecision
    let isParent: Bool
    let kids: [Kid]
    let parents: [Parent]
    let claimBusy: Bool
    let claimError: String?
    let onClaimPickup: (FamilyEvent) -> Void
    let onReleasePickup: (FamilyEvent) -> Void
    let onAskForRide: (FamilyEvent) -> Void
    let onOpenEvent: (FamilyEvent) -> Void
    let onOpenSchoolEvent: (CalendarEvent) -> Void
    let onOpenFullDay: () -> Void
    let onCompleteAction: (FamilyAction) -> Void
    let onOpenAllActions: () -> Void
    let onOpenHomework: (HomeworkItem) -> Void

    private static let time24: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "HH:mm"
        return f
    }()
    private static let time12: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "h:mm a"
        return f
    }()

    var body: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            switch decision {
            case .urgentChange(let ev):
                urgentChangeBody(ev)
            case .unclaimedPickup(let ev):
                pickupBody(ev, claimedByMe: false)
            case .claimedPickupByMe(let ev):
                pickupBody(ev, claimedByMe: true)
            case .unhandledCommitment(let action):
                commitmentBody(action)
            case .unfinishedAssignment(let item):
                homeworkBody(item)
            case .allClear:
                allClearBody
            }
        }
        .padding(Space.xl)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardBackground, in: RoundedRectangle(cornerRadius: Radius.card, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: Radius.card, style: .continuous)
                .strokeBorder(cardBorder, lineWidth: 1)
        )
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("today.decision")
    }

    private var cardBackground: Color {
        switch decision {
        case .urgentChange: return Palette.sdAmberSoft
        case .unclaimedPickup, .claimedPickupByMe: return Palette.sdWash
        default: return Palette.sdCard
        }
    }

    private var cardBorder: Color {
        switch decision {
        case .urgentChange: return Palette.sdAmber.opacity(0.45)
        case .unclaimedPickup, .claimedPickupByMe: return Palette.sdViolet.opacity(0.25)
        default: return Palette.sdRule
        }
    }

    @ViewBuilder
    private func urgentChangeBody(_ ev: CalendarEvent) -> some View {
        eyebrow("Schedule change · Today", icon: "exclamationmark.circle.fill", tint: Palette.sdAmberInk)
        Text(ev.title)
            .font(Typography.title)
            .foregroundStyle(Palette.sdInk)
            .fixedSize(horizontal: false, vertical: true)
        let movedFrom = ev.previousStart.map { "Moved from \(Agenda.displayMoved($0))" } ?? "Schedule updated"
        let who = ev.kidId.flatMap { id in kids.first(where: { $0.id == id })?.name }
        let place = ev.location?.trimmingCharacters(in: .whitespacesAndNewlines)
        let meta = ([who, movedFrom, place?.isEmpty == false ? place : nil].compactMap { $0 }).joined(separator: " · ")
        Text(meta)
            .font(Typography.body)
            .foregroundStyle(Palette.sdMuted)

        HStack(spacing: Space.sm) {
            Button {
                Haptics.selection()
                onOpenFullDay()
            } label: {
                Label("Open full day", systemImage: "calendar")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdOnViolet)
                    .padding(.horizontal, Space.lg)
                    .frame(minHeight: 44)
                    .background(Palette.sdInk, in: Capsule())
            }
            .buttonStyle(PressableStyle())
            Button("Details") {
                Haptics.selection()
                onOpenSchoolEvent(ev)
            }
            .font(Typography.body.weight(.semibold))
            .foregroundStyle(Palette.sdInk)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 44)
            .background(Palette.sdCard, in: Capsule())
        }
    }

    @ViewBuilder
    private func pickupBody(_ ev: FamilyEvent, claimedByMe: Bool) -> some View {
        let timeLabel = ev.time.flatMap { raw in
            Self.time24.date(from: raw).map { Self.time12.string(from: $0) } ?? (raw.isEmpty ? nil : raw)
        } ?? "Today"
        eyebrow(claimedByMe ? "Confirmed pickup · \(timeLabel)" : "Today · \(timeLabel)",
                icon: claimedByMe ? "checkmark.circle.fill" : "car.fill",
                tint: claimedByMe ? Palette.sdPlanInk : Palette.sdAction)

        Text(ev.title)
            .font(Typography.title)
            .foregroundStyle(Palette.sdInk)
            .fixedSize(horizontal: false, vertical: true)

        let kidName = ev.kidId.flatMap { id in kids.first(where: { $0.id == id })?.name }
        let location = ev.location?.trimmingCharacters(in: .whitespacesAndNewlines)
        let detail = [kidName, (location?.isEmpty == false ? location : nil), ev.sourceLabel]
            .compactMap { $0 }
            .joined(separator: " · ")
        if !detail.isEmpty {
            Text(detail)
                .font(Typography.body)
                .foregroundStyle(Palette.sdMuted)
        }

        if let claimError {
            Text(claimError)
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.frDanger)
                .fixedSize(horizontal: false, vertical: true)
        }

        HStack(spacing: Space.sm) {
            if isParent {
                if claimedByMe {
                    Button {
                        onReleasePickup(ev)
                    } label: {
                        Label(claimBusy ? "Updating…" : "Release pickup", systemImage: "arrow.uturn.backward")
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.sdInk)
                            .padding(.horizontal, Space.lg)
                            .frame(minHeight: 44)
                            .background(Palette.sdCard, in: Capsule())
                            .overlay(Capsule().strokeBorder(Palette.sdRule, lineWidth: 1))
                    }
                    .buttonStyle(PressableStyle())
                    .disabled(claimBusy)
                    .accessibilityIdentifier("today.decision.releasePickup")
                } else {
                    Button {
                        onClaimPickup(ev)
                    } label: {
                        Label(claimBusy ? "Claiming…" : "I'll pick up", systemImage: "car.fill")
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.sdOnViolet)
                            .padding(.horizontal, Space.lg)
                            .frame(minHeight: 44)
                            .background(Palette.sdInk, in: Capsule())
                    }
                    .buttonStyle(PressableStyle())
                    .disabled(claimBusy)
                    .accessibilityIdentifier("today.decision.claimPickup")
                }
            } else {
                Button {
                    onAskForRide(ev)
                } label: {
                    Label("Ask for a ride", systemImage: "bubble.left.fill")
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdOnViolet)
                        .padding(.horizontal, Space.lg)
                        .frame(minHeight: 44)
                        .background(Palette.sdInk, in: Capsule())
                }
                .buttonStyle(PressableStyle())
                .accessibilityIdentifier("today.decision.askRide")
            }

            Button("Details") {
                Haptics.selection()
                onOpenEvent(ev)
            }
            .font(Typography.body.weight(.semibold))
            .foregroundStyle(Palette.sdInk)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 44)
            .background(Palette.sdCard, in: Capsule())
            .overlay(Capsule().strokeBorder(Palette.sdRule, lineWidth: 1))
            .accessibilityIdentifier("today.decision.details")
        }
    }

    @ViewBuilder
    private func commitmentBody(_ action: FamilyAction) -> some View {
        eyebrow("Next commitment · \(ActionQueue.dueLabel(for: action))", icon: "checklist", tint: Palette.sdAction)
        Text(action.title)
            .font(Typography.title)
            .foregroundStyle(Palette.sdInk)
            .fixedSize(horizontal: false, vertical: true)
        if let notes = action.notes?.trimmingCharacters(in: .whitespacesAndNewlines), !notes.isEmpty {
            Text(notes)
                .font(Typography.body)
                .foregroundStyle(Palette.sdMuted)
                .lineLimit(2)
        }
        HStack(spacing: Space.sm) {
            Button {
                onCompleteAction(action)
            } label: {
                Label("Done", systemImage: "checkmark")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdOnViolet)
                    .padding(.horizontal, Space.lg)
                    .frame(minHeight: 44)
                    .background(Palette.sdViolet, in: Capsule())
            }
            .buttonStyle(PressableStyle())
            .accessibilityIdentifier("today.decision.completeAction")

            Button("All actions") {
                Haptics.selection()
                onOpenAllActions()
            }
            .font(Typography.body.weight(.semibold))
            .foregroundStyle(Palette.sdAction)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 44)
            .background(Palette.sdWash, in: Capsule())
        }
    }

    @ViewBuilder
    private func homeworkBody(_ item: HomeworkItem) -> some View {
        let kidName = item.kidId.flatMap { id in kids.first(where: { $0.id == id })?.name }
        eyebrow("Up next · \(StudyStartPriority.dueText(for: item))", icon: "book.closed.fill", tint: Palette.sdAmberInk)
        Text(item.title)
            .font(Typography.title)
            .foregroundStyle(Palette.sdInk)
            .fixedSize(horizontal: false, vertical: true)
        let meta = [isParent ? kidName : nil, item.subject?.isEmpty == false ? item.subject : nil]
            .compactMap { $0 }
            .joined(separator: " · ")
        if !meta.isEmpty {
            Text(meta)
                .font(Typography.body)
                .foregroundStyle(Palette.sdMuted)
        }
        Button {
            Haptics.selection()
            onOpenHomework(item)
        } label: {
            Label("Open assignment", systemImage: "arrow.right")
                .font(Typography.body.weight(.semibold))
                .foregroundStyle(Palette.sdOnViolet)
                .padding(.horizontal, Space.lg)
                .frame(minHeight: 44)
                .background(Palette.sdViolet, in: Capsule())
        }
        .buttonStyle(PressableStyle())
        .accessibilityIdentifier("today.decision.openHomework")
    }

    private var allClearBody: some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            eyebrow("All clear", icon: "checkmark.circle.fill", tint: Palette.sdPlanInk)
            Text("All caught up for today")
                .font(Typography.title)
                .foregroundStyle(Palette.sdInk)
            Text("No schedule changes, unclaimed pickups, or open tasks right now.")
                .font(Typography.body)
                .foregroundStyle(Palette.sdMuted)
        }
    }

    private func eyebrow(_ text: String, icon: String, tint: Color) -> some View {
        Label(text, systemImage: icon)
            .font(Typography.label.weight(.semibold))
            .foregroundStyle(tint)
    }
}

// MARK: - Pending Homework section (max 3 rows)

private struct TodayPendingHomeworkSection: View {
    let items: [HomeworkItem]
    let isParent: Bool
    let kids: [Kid]
    let isLoading: Bool
    let error: String?
    let onViewAll: () -> Void
    let onOpenItem: (HomeworkItem) -> Void
    let onRetry: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            HStack(alignment: .firstTextBaseline, spacing: Space.sm) {
                Text("Homework")
                    .font(Typography.sectionTitle)
                    .foregroundStyle(Palette.sdInk)
                    .accessibilityAddTraits(.isHeader)
                Text("\(items.count)")
                    .font(Typography.caption.weight(.bold))
                    .monospacedDigit()
                    .foregroundStyle(Palette.sdAction)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(Palette.sdWash, in: Capsule())
                    .accessibilityLabel("\(items.count) open")
                Spacer(minLength: Space.sm)
                Button {
                    Haptics.selection()
                    onViewAll()
                } label: {
                    HStack(spacing: 4) {
                        Text("View all")
                        Image(systemName: "arrow.right")
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdAction)
                    .frame(minHeight: 44)
                }
                .buttonStyle(.plain)
                .accessibilityIdentifier("today.homework.viewAll")
            }

            if error != nil && !items.isEmpty {
                homeworkErrorBanner
            }

            if items.isEmpty {
                if isLoading {
                    Card(padding: Space.lg) {
                        HStack(spacing: Space.sm) {
                            ProgressView().tint(Palette.sdViolet)
                            Text("Checking homework…")
                                .font(Typography.body)
                                .foregroundStyle(Palette.sdMuted)
                        }
                    }
                } else if error != nil {
                    Card(padding: Space.lg) {
                        HStack(spacing: Space.md) {
                            Image(systemName: "exclamationmark.triangle.fill")
                                .foregroundStyle(Palette.frDanger)
                            Text("Couldn't check homework")
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.sdInk)
                            Spacer()
                            Button("Retry", action: onRetry)
                                .font(Typography.label.weight(.semibold))
                                .foregroundStyle(Palette.sdAction)
                                .frame(minHeight: 44)
                        }
                    }
                    .accessibilityIdentifier("today.homework.error")
                } else {
                    Card(padding: Space.lg) {
                        HStack(spacing: Space.sm) {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundStyle(Palette.sdPlanInk)
                            Text("No open homework")
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.sdInk)
                        }
                    }
                    .accessibilityIdentifier("today.homework.empty")
                }
            } else {
                VStack(spacing: Space.sm) {
                    ForEach(Array(items.prefix(3))) { item in
                        row(item)
                    }
                }
            }
        }
        .accessibilityIdentifier("today.homework")
    }

    private var homeworkErrorBanner: some View {
        HStack(spacing: Space.sm) {
            Image(systemName: "exclamationmark.triangle.fill")
                .foregroundStyle(Palette.frDanger)
            Text("Couldn't check homework")
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.sdMuted)
            Spacer()
            Button("Retry", action: onRetry)
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.sdAction)
                .frame(minHeight: 44)
        }
        .padding(.horizontal, Space.md)
        .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: Radius.field, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
    }

    private func row(_ item: HomeworkItem) -> some View {
        let today = Agenda.todayKey()
        let isOverdue = item.dueDate < today
        let isToday = item.dueDate == today
        let kid = item.kidId.flatMap { id in kids.first(where: { $0.id == id }) }
        let dueBadge = StudyStartPriority.shortDueLabel(for: item, today: today)
        let meta = [isParent ? kid?.name : nil, item.subject?.isEmpty == false ? item.subject : nil]
            .compactMap { $0 }
            .joined(separator: " · ")

        return Button {
            Haptics.selection()
            onOpenItem(item)
        } label: {
            HStack(spacing: Space.md) {
                if isParent, let kid {
                    KidProfileAvatar(kid: kid, size: 30)
                } else {
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .fill(isOverdue || isToday ? Palette.sdAmberSoft : Palette.sdWash)
                        .frame(width: 30, height: 30)
                        .overlay {
                            Image(systemName: "book.closed.fill")
                                .font(.system(size: 13, weight: .semibold))
                                .foregroundStyle(isOverdue || isToday ? Palette.sdAmberInk : Palette.sdAction)
                        }
                        .accessibilityHidden(true)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text(item.title)
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdInk)
                        .lineLimit(2)
                    if !meta.isEmpty {
                        Text(meta)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                            .lineLimit(1)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                Text(dueBadge)
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle(isOverdue ? Palette.frDanger : (isToday ? Palette.sdAmberInk : Palette.sdMuted))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(isOverdue ? Palette.frDangerSoft : (isToday ? Palette.sdAmberSoft : Palette.sdCard2), in: Capsule())

                Image(systemName: "chevron.right")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(Palette.sdSubtle)
                    .accessibilityHidden(true)
            }
            .padding(Space.md)
            .frame(maxWidth: .infinity, minHeight: 56, alignment: .leading)
            .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.card - 6, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Radius.card - 6, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
            .contentShape(Rectangle())
        }
        .buttonStyle(PressableStyle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(item.title)\(meta.isEmpty ? "" : ", \(meta)"), \(StudyStartPriority.dueText(for: item, today: today))")
        .accessibilityHint("Opens assignment details")
        .accessibilityIdentifier("today.homework.row.\(item.id)")
    }
}

// MARK: - Study start priority (shared with StudyPalPanel + unit tests)

/// Selects open assignments ordered overdue-first, then due date, due time,
/// in-progress status, title, and id.
enum StudyStartPriority {
    private static let displayDate: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEEE, MMM d"
        return formatter
    }()
    private static let shortDayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEE, MMM d"
        return formatter
    }()
    private static let time24Formatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        return formatter
    }()
    private static let humanTimeFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "h:mm a"
        return formatter
    }()

    static func sorted(from homework: [HomeworkItem], today: String = Agenda.todayKey()) -> [HomeworkItem] {
        homework
            .filter { !$0.isDone }
            .sorted { lhs, rhs in
                let lhsOverdue = lhs.dueDate < today
                let rhsOverdue = rhs.dueDate < today
                if lhsOverdue != rhsOverdue { return lhsOverdue }
                if lhs.dueDate != rhs.dueDate { return lhs.dueDate < rhs.dueDate }

                let lhsTime = lhs.dueTime ?? "23:59"
                let rhsTime = rhs.dueTime ?? "23:59"
                if lhsTime != rhsTime { return lhsTime < rhsTime }

                let lhsStarted = lhs.status == "in_progress"
                let rhsStarted = rhs.status == "in_progress"
                if lhsStarted != rhsStarted { return lhsStarted }

                let titleOrder = lhs.title.localizedCaseInsensitiveCompare(rhs.title)
                if titleOrder != .orderedSame { return titleOrder == .orderedAscending }
                return lhs.id < rhs.id
            }
    }

    static func select(from homework: [HomeworkItem], today: String = Agenda.todayKey()) -> HomeworkItem? {
        sorted(from: homework, today: today).first
    }

    static func shortDueLabel(for item: HomeworkItem, today: String = Agenda.todayKey()) -> String {
        if item.dueDate < today { return "Overdue" }
        if item.dueDate == today { return "Today" }
        if let todayDate = DateFmt.ymd.date(from: today),
           let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: todayDate),
           item.dueDate == DateFmt.ymd.string(from: tomorrow) {
            return "Tomorrow"
        }
        return DateFmt.ymd.date(from: item.dueDate).map(shortDayFormatter.string(from:)) ?? item.dueDate
    }

    static func dueText(for item: HomeworkItem, today: String = Agenda.todayKey()) -> String {
        let timeSuffix = item.dueTime.flatMap(humanTime(from:)).map { " at \($0)" } ?? ""
        if item.dueDate < today {
            let date = DateFmt.ymd.date(from: item.dueDate).map(displayDate.string(from:)) ?? item.dueDate
            return "Overdue · was due \(date)\(timeSuffix)"
        }
        if item.dueDate == today { return "Due today\(timeSuffix)" }
        if let todayDate = DateFmt.ymd.date(from: today),
           let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: todayDate),
           item.dueDate == DateFmt.ymd.string(from: tomorrow) {
            return "Due tomorrow\(timeSuffix)"
        }
        let date = DateFmt.ymd.date(from: item.dueDate).map(displayDate.string(from:)) ?? item.dueDate
        return "Due \(date)\(timeSuffix)"
    }

    private static func humanTime(from value: String) -> String? {
        time24Formatter.date(from: value).map { humanTimeFormatter.string(from: $0) }
    }
}
