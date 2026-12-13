import SwiftUI

/// Add or edit a family appointment. Saves to the server-synced family events store,
/// and the server posts a "📅 New event" card to chat.
struct AddEventSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    var initialDate: Date = Date()
    var initialTitle: String = ""
    var initialTime: String? = nil
    var initialEndTime: String? = nil
    var initialLocation: String = ""
    var initialNotes: String = ""
    var initialKidId: String? = nil
    var sourceType: String? = nil
    var sourceId: String? = nil
    /// When set, the sheet edits this event in place (title/CTA become "Edit
    /// event"/"Save", fields prefill from it, and save() PATCHes instead of
    /// POSTing). Editing a recurring event updates the whole series.
    var editing: FamilyEvent? = nil

    @State private var title = ""
    @State private var date = Date()
    @State private var hasTime = false
    @State private var time = Date()
    @State private var hasEndTime = false
    @State private var endTime = Date()
    @State private var location = ""
    @State private var notes = ""
    @State private var category = "other"
    @State private var kidId: String? = nil
    @State private var driverMemberId: String? = nil
    @State private var saving = false
    @State private var isMultiDay = false
    @State private var endDate = Date()
    @State private var repeatRule = "none"
    @State private var hasRepeatUntil = false
    @State private var repeatUntilDate = Date()
    @State private var showSayPlans = false
    @State private var validationError: String?

    init(
        initialDate: Date = Date(),
        initialTitle: String = "",
        initialTime: String? = nil,
        initialEndTime: String? = nil,
        initialLocation: String = "",
        initialNotes: String = "",
        initialKidId: String? = nil,
        sourceType: String? = nil,
        sourceId: String? = nil,
        editing: FamilyEvent? = nil
    ) {
        self.initialDate = initialDate
        self.initialTitle = initialTitle
        self.initialTime = initialTime
        self.initialEndTime = initialEndTime
        self.initialLocation = initialLocation
        self.initialNotes = initialNotes
        self.initialKidId = initialKidId
        self.sourceType = sourceType
        self.sourceId = sourceId
        self.editing = editing
    }

    init(draft: ChatEventDraft) {
        let parsedDate = draft.date.flatMap { EventFmt.ymd.date(from: $0) } ?? Date()
        self.init(
            initialDate: parsedDate,
            initialTitle: draft.title,
            initialTime: draft.time,
            initialEndTime: nil,
            initialLocation: draft.location ?? "",
            initialNotes: draft.notes ?? "",
            initialKidId: draft.kidId,
            sourceType: draft.sourceMessageId != nil ? "chat" : nil,
            sourceId: draft.sourceMessageId,
            editing: nil
        )
    }

    private let categories = ["school", "sports", "arts", "social", "other"]
    private let repeatOptions: [(value: String, label: String)] = [
        ("none", "None"), ("daily", "Daily"), ("weekly", "Weekly"),
        ("biweekly", "Biweekly"), ("monthly", "Monthly"),
    ]

    private var isEditing: Bool { editing != nil }
    private var canSave: Bool { !title.trimmingCharacters(in: .whitespaces).isEmpty && !saving }
    private var protectsDraftFromInteractiveDismissal: Bool {
        saving || !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
            !notes.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
            !location.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private var audienceKids: [Kid] {
        store.isParent ? store.kids : store.kids.filter { $0.id == store.me?.kidId }
    }

    private var drivingParents: [Parent] {
        store.family?.parents ?? (store.family?.parentIds.map { Parent(id: $0, name: nil) } ?? [])
    }

    var body: some View {
        NavigationStack {
            Form {
                if !isEditing && store.isParent && sourceType == nil {
                    Section {
                        Button { showSayPlans = true } label: {
                            Label("Say several plans at once", systemImage: "mic.fill")
                        }
                        .accessibilityIdentifier("event.add.sayPlans")
                        DeviceCalendarRow()
                    }
                }
                Section {
                    TextField("Title — e.g. Soccer practice ⚽", text: $title)
                    TextField("Location (optional)", text: $location)
                    DatePicker("Date", selection: $date, displayedComponents: .date)
                    Toggle("Set a time", isOn: $hasTime.animation())
                    if hasTime {
                        DatePicker("Start time", selection: $time, displayedComponents: .hourAndMinute)
                        Toggle("Set an end time", isOn: $hasEndTime.animation())
                        if hasEndTime {
                            DatePicker("End time", selection: $endTime, displayedComponents: .hourAndMinute)
                        }
                    }
                    Toggle("Multi-day", isOn: $isMultiDay.animation())
                    if isMultiDay {
                        DatePicker("End date", selection: $endDate, in: date..., displayedComponents: .date)
                    }
                }
                if let validationError {
                    Section {
                        Text(validationError)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.frDanger)
                    }
                }
                Section("Repeat") {
                    Picker("Repeat", selection: $repeatRule) {
                        ForEach(repeatOptions, id: \.value) { Text($0.label).tag($0.value) }
                    }
                    .pickerStyle(.menu)
                    if repeatRule != "none" {
                        Toggle("Until a date", isOn: $hasRepeatUntil.animation())
                        if hasRepeatUntil {
                            DatePicker("Until", selection: $repeatUntilDate, in: date..., displayedComponents: .date)
                        }
                    }
                    if isEditing && (editing?.isRecurring ?? false) {
                        Text("Editing updates the whole series, not just this occurrence.")
                            .font(Typography.caption)
                            .foregroundStyle(Palette.textSecond)
                    }
                }
                Section("For") {
                    Picker("For", selection: $kidId) {
                        Text("Whole family").tag(String?.none)
                        ForEach(audienceKids) { kid in
                            HStack {
                                KidProfileAvatar(kid: kid, size: 24)
                                Text(kid.name)
                            }
                            .tag(Optional(kid.id))
                        }
                    }
                    .pickerStyle(.menu)
                }
                if store.isParent {
                    Section("Who's driving?") {
                        Picker("Who's driving?", selection: $driverMemberId) {
                            Text("Nobody").tag(String?.none)
                            ForEach(drivingParents) { parent in
                                let name = parent.name?.components(separatedBy: " ").first ?? parent.name ?? "Parent"
                                Text(name).tag(Optional(parent.id))
                            }
                        }
                        .pickerStyle(.menu)
                        .accessibilityLabel("Who's driving?")
                    }
                }
                Section("Category") {
                    Picker("Category", selection: $category) {
                        ForEach(categories, id: \.self) { Text($0.capitalized).tag($0) }
                    }
                    .pickerStyle(.menu)
                }
                Section("Notes") {
                    TextField("Optional notes", text: $notes, axis: .vertical).lineLimit(2...5)
                }
            }
            .navigationTitle(isEditing ? "Edit Event" : "New Event")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(isEditing ? "Save" : "Add") { save() }.fontWeight(.bold).disabled(!canSave)
                }
            }
            .sheet(isPresented: $showSayPlans) { KidAddPlansSheet(initialMode: .say, initialDate: date) }
        }
        .interactiveDismissDisabled(protectsDraftFromInteractiveDismissal)
        .onAppear { populateInitialValues() }
    }

    private func populateInitialValues() {
        if let editing {
            title = editing.title
            location = editing.location ?? ""
            if let d = EventFmt.ymd.date(from: editing.date) { date = d }
            if let et = editing.endDate, !et.isEmpty, let d = EventFmt.ymd.date(from: et) {
                endDate = d
                isMultiDay = true
            } else {
                endDate = editing.date.isEmpty ? Date() : (EventFmt.ymd.date(from: editing.date) ?? Date())
            }
            if let t = editing.time, !t.isEmpty, let parsed = EventFmt.hm.date(from: t) {
                let comps = Calendar.current.dateComponents([.hour, .minute], from: parsed)
                if let combined = Calendar.current.date(bySettingHour: comps.hour ?? 0, minute: comps.minute ?? 0, second: 0, of: date) {
                    hasTime = true
                    time = combined
                    endTime = Calendar.current.date(byAdding: .hour, value: 1, to: combined) ?? combined
                }
            }
            if let end = editing.endTime, !end.isEmpty, let parsed = EventFmt.hm.date(from: end) {
                let comps = Calendar.current.dateComponents([.hour, .minute], from: parsed)
                if let combined = Calendar.current.date(bySettingHour: comps.hour ?? 0, minute: comps.minute ?? 0, second: 0, of: date) {
                    hasEndTime = true
                    endTime = combined
                }
            }
            notes = editing.notes ?? ""
            category = editing.category ?? "other"
            kidId = editing.kidId
            driverMemberId = editing.driverMemberId
            repeatRule = editing.repeatRule ?? "none"
            repeatUntilDate = date
            if let ru = editing.repeatUntil, !ru.isEmpty, let d = EventFmt.ymd.date(from: ru) {
                hasRepeatUntil = true
                repeatUntilDate = d
            }
        } else {
            if !store.isParent { kidId = store.me?.kidId }
            else if let initialKidId { kidId = initialKidId }
            date = initialDate
            endDate = initialDate
            repeatUntilDate = initialDate
            if !initialTitle.isEmpty { title = initialTitle }
            if !initialLocation.isEmpty { location = initialLocation }
            if !initialNotes.isEmpty { notes = initialNotes }
            if let initialTime, let parsed = EventFmt.hm.date(from: initialTime) {
                let comps = Calendar.current.dateComponents([.hour, .minute], from: parsed)
                if let combined = Calendar.current.date(bySettingHour: comps.hour ?? 0, minute: comps.minute ?? 0, second: 0, of: date) {
                    hasTime = true
                    time = combined
                    endTime = Calendar.current.date(byAdding: .hour, value: 1, to: combined) ?? combined
                }
            }
            if let initialEndTime, let parsed = EventFmt.hm.date(from: initialEndTime) {
                let comps = Calendar.current.dateComponents([.hour, .minute], from: parsed)
                if let combined = Calendar.current.date(bySettingHour: comps.hour ?? 0, minute: comps.minute ?? 0, second: 0, of: date) {
                    hasEndTime = true
                    endTime = combined
                }
            }
        }
    }

    private func save() {
        validationError = nil
        let startHHMM = hasTime ? EventFmt.hm.string(from: time) : nil
        let endHHMM = (hasTime && hasEndTime) ? EventFmt.hm.string(from: endTime) : nil
        if let s = startHHMM, let e = endHHMM, e <= s {
            validationError = "End time must be after start time."
            return
        }
        saving = true
        Haptics.selection()
        let d = EventFmt.ymd.string(from: date)
        let clean = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let loc = location.trimmingCharacters(in: .whitespacesAndNewlines)
        let n = notes.trimmingCharacters(in: .whitespacesAndNewlines)
        let ed = (isMultiDay && endDate > date) ? EventFmt.ymd.string(from: endDate) : nil
        let until = (repeatRule != "none" && hasRepeatUntil) ? EventFmt.ymd.string(from: repeatUntilDate) : nil
        let drv = store.isParent ? driverMemberId : (editing?.driverMemberId ?? nil)
        Task {
            if let editing {
                await store.updateEvent(
                    editing.id,
                    title: clean,
                    date: d,
                    time: startHHMM,
                    notes: n.isEmpty ? nil : n,
                    location: .some(loc.isEmpty ? nil : loc),
                    category: category,
                    kidId: kidId,
                    endDate: ed,
                    repeatRule: repeatRule == "none" ? nil : repeatRule,
                    repeatUntil: until,
                    driverMemberId: drv,
                    endTime: .some(endHHMM)
                )
            } else {
                await store.addEvent(
                    title: clean,
                    date: d,
                    time: startHHMM,
                    notes: n.isEmpty ? nil : n,
                    location: loc.isEmpty ? nil : loc,
                    category: category,
                    kidId: kidId,
                    endDate: ed,
                    repeatRule: repeatRule == "none" ? nil : repeatRule,
                    repeatUntil: until,
                    driverMemberId: drv,
                    sourceType: sourceType,
                    sourceId: sourceId,
                    endTime: endHHMM
                )
            }
            dismiss()
        }
    }
}

/// Detail for a family event (opened from Calendar or by tapping a "📅" chat card).
struct EventDetailSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let eventId: String
    var occurrenceDate: String? = nil
    @State private var showDeleteConfirm = false
    @State private var showEditSheet = false
    @State private var reminderEnabled = false
    @State private var pickupBusy = false
    @State private var pickupError: String?
    @State private var sharedConfirmation = false

    private var event: FamilyEvent? {
        let source = store.isParent ? store.familyEvents : store.visibleFamilyEvents
        return source.first { $0.id == eventId && (occurrenceDate == nil || $0.date == occurrenceDate) }
            ?? source.first { $0.id == eventId }
    }

    private var eventKey: String? { event.map { NotificationScheduler.reminderPreferenceKey(for: $0) } }

    var body: some View {
        NavigationStack {
            ZStack {
                ScreenBackground()
                if let ev = event {
                    ScrollView {
                        VStack(alignment: .leading, spacing: Space.lg) {
                            Text(ev.title)
                                .font(Typography.title)
                                .foregroundStyle(Palette.sdInk)
                                .fixedSize(horizontal: false, vertical: true)

                            detailRow("When", whenText(for: ev))
                            if let ed = ev.endDate, !ed.isEmpty { detailRow("Through", Agenda.dayLabel(ed)) }
                            if let loc = ev.location, !loc.isEmpty { detailRow("Location", loc) }
                            if let kidName = Agenda.kidName(ev.kidId, kids: store.kids) {
                                detailRow("For", kidName)
                            } else {
                                detailRow("For", "Whole family")
                            }
                            if ev.isRecurring {
                                let rule = (ev.repeatRule ?? "none").capitalized
                                let until = ev.repeatUntil.flatMap { $0.isEmpty ? nil : " until \(Agenda.dayLabel($0))" } ?? ""
                                detailRow("Repeats", rule + until)
                            }
                            if let cat = ev.category, !cat.isEmpty { detailRow("Category", cat.capitalized) }

                            let driver = ev.driverName ?? store.family?.parents?.first(where: { $0.id == ev.driverMemberId })?.name?.components(separatedBy: " ").first
                            if let driver, !driver.isEmpty {
                                detailRow("Driving", driver)
                                    .accessibilityLabel("Driving: \(driver)")
                            }
                            detailRow("Source", (ev.sourceLabel?.isEmpty == false) ? ev.sourceLabel! : "Family")

                            if let notes = ev.notes, !notes.isEmpty {
                                VStack(alignment: .leading, spacing: Space.xs) {
                                    MicroLabel(text: "Notes")
                                    Text(notes).font(Typography.body).foregroundStyle(Palette.sdInk)
                                }
                            }

                            if store.isParent && !ev.isImportedTimetable && ev.category != "trip" {
                                pickupControls(for: ev)
                            }

                            if let pickupError {
                                Text(pickupError)
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.sdAmberInk)
                                    .padding(Space.sm)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .background(Palette.sdAmberSoft, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                            }

                            if let time = ev.time, !time.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                                VStack(alignment: .leading, spacing: Space.xs) {
                                    Toggle("Reminder", isOn: Binding(
                                        get: { reminderEnabled },
                                        set: { setReminder($0, for: ev) }
                                    ))
                                    .frame(minHeight: 44)
                                    Text(ev.isImportedTimetable
                                         ? "Off by default for timetable lessons. Turn it on for a 10-minute reminder on this device."
                                         : "Get a local reminder 10 minutes before this event on this device.")
                                        .font(Typography.caption)
                                        .foregroundStyle(Palette.sdMuted)
                                }
                                .padding(.top, Space.xs)
                            }

                            if !ev.isImportedTimetable {
                                Button {
                                    shareInChat(ev)
                                } label: {
                                    Label(sharedConfirmation ? "Shared in Family Chat" : "Share in Family Chat",
                                          systemImage: sharedConfirmation ? "checkmark.circle.fill" : "bubble.left.and.bubble.right")
                                        .font(Typography.body.weight(.semibold))
                                        .frame(maxWidth: .infinity, minHeight: 44)
                                }
                                .buttonStyle(.bordered)
                                .tint(Palette.sdViolet)
                                .accessibilityIdentifier("event.detail.shareChat")
                            }

                            if ev.canEdit == true && !ev.isImportedTimetable {
                                Button { showEditSheet = true } label: {
                                    Text("Edit Event")
                                        .frame(maxWidth: .infinity, minHeight: 44)
                                }
                                .buttonStyle(.bordered)
                                Button(role: .destructive) { showDeleteConfirm = true } label: {
                                    Text("Delete Event")
                                        .frame(maxWidth: .infinity, minHeight: 44)
                                }
                                .buttonStyle(.borderedProminent)
                                .tint(Palette.coral)
                            }
                        }
                        .padding(Space.xl)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .sheet(isPresented: $showEditSheet) { AddEventSheet(editing: ev) }
                    .alert("Delete Event", isPresented: $showDeleteConfirm) {
                        Button("Cancel", role: .cancel) {}
                        Button("Delete", role: .destructive) {
                            Task { await store.deleteEvent(ev.id); dismiss() }
                        }
                    } message: {
                        Text(ev.isRecurring ? "Delete this event and all its repeats?" : "Delete this event?")
                    }
                } else {
                    VStack(spacing: Space.md) {
                        Image(systemName: "calendar.badge.exclamationmark").font(.system(size: 34)).foregroundStyle(Palette.sdMuted)
                        Text("This event is no longer available.").font(Typography.body).foregroundStyle(Palette.sdMuted)
                    }
                    .padding(Space.xl)
                }
            }
            .navigationTitle("Event")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } } }
        }
        .onAppear { syncReminderState() }
        .onChange(of: eventKey) { _, _ in syncReminderState() }
    }

    @ViewBuilder
    private func pickupControls(for ev: FamilyEvent) -> some View {
        let isMine = ev.driverMemberId != nil && ev.driverMemberId == store.me?.id
        if ev.driverMemberId == nil {
            Button {
                runPickup(eventId: ev.id, action: "claim")
            } label: {
                Label(pickupBusy ? "Claiming pickup…" : "I'll pick up", systemImage: "car.fill")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdOnViolet)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(Palette.sdViolet, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
            }
            .buttonStyle(.plain)
            .disabled(pickupBusy)
            .accessibilityIdentifier("event.detail.claimPickup")
        } else if isMine {
            Button {
                runPickup(eventId: ev.id, action: "release")
            } label: {
                Label(pickupBusy ? "Releasing…" : "Release pickup", systemImage: "car.fill")
                    .font(Typography.body.weight(.semibold))
                    .frame(maxWidth: .infinity, minHeight: 44)
            }
            .buttonStyle(.bordered)
            .tint(Palette.sdPlanInk)
            .disabled(pickupBusy)
            .accessibilityIdentifier("event.detail.releasePickup")
        }
    }

    private func runPickup(eventId: String, action: String) {
        pickupBusy = true
        pickupError = nil
        Task {
            let err = await store.claimPickup(eventId: eventId, action: action)
            pickupBusy = false
            if let err {
                pickupError = err
            } else if action == "claim" {
                Haptics.notify(.success)
            } else {
                Haptics.selection()
            }
        }
    }

    private func shareInChat(_ ev: FamilyEvent) {
        let text = "📅 \(ev.title) — \(whenText(for: ev))"
        let card: [String: Any] = ["type": "event", "id": ev.id, "title": ev.title]
        store.enqueueChatMessage(text: text, card: card, roomId: familyRoomId)
        Haptics.notify(.success)
        sharedConfirmation = true
        store.pendingChatRoomId = familyRoomId
        store.pendingTab = .chat
        dismiss()
    }

    private func whenText(for ev: FamilyEvent) -> String {
        let day = Agenda.dayLabel(ev.date)
        guard let t = ev.time, !t.isEmpty else { return day }
        if let end = ev.endTime, !end.isEmpty {
            return "\(day) · \(t)–\(end)"
        }
        return "\(day) · \(t)"
    }

    private func syncReminderState() {
        reminderEnabled = event.map { NotificationScheduler.reminderEnabled(for: $0) } ?? false
    }

    private func setReminder(_ enabled: Bool, for event: FamilyEvent) {
        reminderEnabled = enabled
        NotificationScheduler.setReminderEnabled(enabled, for: event)
        Task {
            await NotificationScheduler.reschedule(
                events: store.visibleFamilyEvents,
                homework: store.homework,
                kids: store.kids
            )
        }
    }

    private func detailRow(_ label: String, _ value: String) -> some View {
        HStack {
            MicroLabel(text: label)
            Spacer()
            Text(value).font(Typography.body).foregroundStyle(Palette.sdInk)
        }
        .padding(.vertical, Space.sm)
        .overlay(Divider().overlay(Palette.sdRule), alignment: .bottom)
    }
}

enum EventFmt {
    static let ymd: DateFormatter = { let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; return f }()
    static let hm: DateFormatter = { let f = DateFormatter(); f.dateFormat = "HH:mm"; return f }()
}
