import SwiftUI

/// Day view for the School Day Calendar: 7-day Monday-Sunday ribbon strip,
/// full timed events (with time ranges, location, source, and atomic pickup
/// claim/release), and a separate Homework deadlines section with "Schedule
/// study time" (never giving deadlines fake start times).
struct DayCalendarView: View {
    @Environment(AppStore.self) private var store

    let events: [CalendarEvent]
    let familyEvents: [FamilyEvent]
    let homework: [HomeworkItem]
    @Binding var selectedDayKey: String
    var showKidLabels: Bool = false
    var isTimetable: Bool = false
    var onAdd: ((Date, String?) -> Void)? = nil
    var onScheduleStudyTime: ((HomeworkItem) -> Void)? = nil

    @State private var eventRef: DayViewEventRef?
    @State private var schoolDetail: AgendaItem?
    @State private var homeworkDetailRef: DayViewHomeworkRef?
    @State private var pickupBusyEventId: String?
    @State private var pickupError: String?

    private let cal = Calendar.current

    private var selectedDate: Date {
        DateFmt.ymd.date(from: selectedDayKey) ?? Date()
    }

    private var weekDays: [Date] {
        let monday = WeekCalendarMath.monday(containing: selectedDate, calendar: cal)
        return WeekCalendarMath.weekDates(startingAt: monday, calendar: cal)
    }

    private var allItemsByDay: [String: [AgendaItem]] {
        Agenda.itemsByDay(events: events, familyEvents: familyEvents, homework: homework)
    }

    private var dayItems: [AgendaItem] {
        allItemsByDay[selectedDayKey] ?? []
    }

    private var allDayItems: [AgendaItem] {
        dayItems.filter { $0.kind != .homework && $0.time == nil }
    }

    private var timedItems: [AgendaItem] {
        dayItems.filter { $0.kind != .homework && $0.time != nil }
    }

    private var dayHomework: [HomeworkItem] {
        homework
            .filter { $0.dueDate == selectedDayKey }
            .sorted { lhs, rhs in
                if lhs.isDone != rhs.isDone { return !lhs.isDone }
                return lhs.title.localizedCaseInsensitiveCompare(rhs.title) == .orderedAscending
            }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.lg) {
                header
                sevenDayStrip
                if let pickupError {
                    HStack(spacing: Space.sm) {
                        Image(systemName: "exclamationmark.triangle.fill")
                            .foregroundStyle(Palette.sdAmberInk)
                        Text(pickupError)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdInk)
                        Spacer()
                        Button("Dismiss") { self.pickupError = nil }
                            .font(Typography.caption.weight(.semibold))
                    }
                    .padding(Space.md)
                    .background(Palette.sdAmberSoft, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                }
                if allDayItems.isEmpty && timedItems.isEmpty && dayHomework.isEmpty {
                    emptyDayCard
                } else {
                    if !allDayItems.isEmpty {
                        allDaySection
                    }
                    if !timedItems.isEmpty {
                        timedScheduleSection
                    }
                    if !dayHomework.isEmpty {
                        homeworkDeadlinesSection
                    }
                }
            }
            .padding(.horizontal, Space.lg)
            .padding(.vertical, Space.md)
            .padding(.bottom, Layout.bottomNavigationClearance)
        }
        .refreshable { await store.refreshDashboard() }
        .onKeyPress(.leftArrow) {
            shiftDay(-1)
            return .handled
        }
        .onKeyPress(.rightArrow) {
            shiftDay(1)
            return .handled
        }
        .sheet(item: $eventRef) { ref in
            EventDetailSheet(eventId: ref.eventId, occurrenceDate: ref.occurrenceDate)
        }
        .sheet(item: $schoolDetail) { item in
            SchoolAgendaDetail(item: item)
        }
        .sheet(item: $homeworkDetailRef) { ref in
            HomeworkDetailSheet(homeworkId: ref.id)
        }
    }

    // MARK: Header & 7-day strip

    private var header: some View {
        HStack(spacing: Space.sm) {
            VStack(alignment: .leading, spacing: 2) {
                Text(selectedDate.formatted(.dateTime.weekday(.wide).month(.wide).day()))
                    .font(Typography.title)
                    .foregroundStyle(Palette.sdInk)
                    .accessibilityAddTraits(.isHeader)
                Text(selectedDate.formatted(.dateTime.year()))
                    .font(Typography.caption)
                    .foregroundStyle(Palette.sdMuted)
            }
            Spacer(minLength: Space.sm)
            if let onAdd, !isTimetable {
                Button {
                    Haptics.selection()
                    onAdd(selectedDate, nil)
                } label: {
                    Image(systemName: "plus")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(Palette.sdOnViolet)
                        .frame(width: 44, height: 44)
                        .background(Palette.sdViolet, in: Circle())
                }
                .accessibilityLabel("New event on \(Agenda.dayLabel(selectedDayKey))")
                .accessibilityIdentifier("calendar.day.add")
            }
            Button { shiftDay(-1) } label: {
                navCircle("chevron.left")
            }
            .accessibilityLabel("Previous day")
            Button {
                Haptics.selection()
                selectedDayKey = Agenda.todayKey()
            } label: {
                Text("Today")
                    .font(Typography.caption.weight(.bold))
                    .foregroundStyle(Palette.sdAction)
                    .padding(.horizontal, Space.md)
                    .frame(height: 36)
                    .background(Palette.sdWash, in: Capsule())
                    .frame(minHeight: 44)
            }
            .accessibilityLabel("Jump to today")
            Button { shiftDay(1) } label: {
                navCircle("chevron.right")
            }
            .accessibilityLabel("Next day")
        }
    }

    private func navCircle(_ symbol: String) -> some View {
        Image(systemName: symbol)
            .font(.system(size: 15, weight: .bold))
            .foregroundStyle(Palette.sdAction)
            .frame(width: 36, height: 36)
            .background(Palette.sdWash, in: Circle())
            .frame(width: 44, height: 44)
    }

    private var sevenDayStrip: some View {
        HStack(spacing: Space.xs) {
            ForEach(weekDays, id: \.self) { day in
                let key = DateFmt.ymd.string(from: day)
                let isSelected = key == selectedDayKey
                let isToday = key == Agenda.todayKey()
                let dots = dayDots(for: allItemsByDay[key] ?? [])

                Button {
                    Haptics.selection()
                    selectedDayKey = key
                } label: {
                    VStack(spacing: 4) {
                        Text(day.formatted(.dateTime.weekday(.narrow)))
                            .font(Typography.caption.weight(.semibold))
                            .foregroundStyle(isSelected ? Palette.sdOnViolet : Palette.sdMuted)
                        Text(day.formatted(.dateTime.day()))
                            .font(Theme.font(15, weight: isSelected || isToday ? .bold : .medium, relativeTo: .body))
                            .monospacedDigit()
                            .foregroundStyle(isSelected ? Palette.sdOnViolet : (isToday ? Palette.sdAction : Palette.sdInk))
                        HStack(spacing: 3) {
                            ForEach(Array(dots.enumerated()), id: \.offset) { _, color in
                                Circle()
                                    .fill(isSelected ? Palette.sdOnViolet : color)
                                    .frame(width: 5, height: 5)
                            }
                        }
                        .frame(height: 5)
                    }
                    .frame(maxWidth: .infinity, minHeight: 58)
                    .background(
                        isSelected ? Palette.sdViolet : Palette.sdCard,
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .strokeBorder(isToday && !isSelected ? Palette.sdViolet : Palette.sdRule, lineWidth: isToday && !isSelected ? 1.5 : 1)
                    )
                }
                .buttonStyle(.plain)
                .accessibilityLabel(day.formatted(.dateTime.weekday(.wide).month(.wide).day()))
                .accessibilityAddTraits(isSelected ? [.isSelected] : [])
                .accessibilityIdentifier("calendar.dayStrip.\(key)")
            }
        }
    }

    // MARK: Sections

    private var allDaySection: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            MicroLabel(text: "All day")
            Card(padding: Space.md) {
                VStack(spacing: 0) {
                    ForEach(allDayItems) { item in
                        eventRow(item)
                        if item.id != allDayItems.last?.id {
                            Divider().overlay(Palette.sdRule).padding(.vertical, Space.xs)
                        }
                    }
                }
            }
        }
    }

    private var timedScheduleSection: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            MicroLabel(text: isTimetable ? "Class timetable" : "Schedule")
            VStack(spacing: Space.sm) {
                ForEach(timedItems) { item in
                    timedEventCard(item)
                }
            }
        }
    }

    private var homeworkDeadlinesSection: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            HStack {
                MicroLabel(text: "Homework deadlines")
                Spacer()
                Text("\(dayHomework.count)")
                    .font(Typography.caption.weight(.semibold))
                    .monospacedDigit()
                    .foregroundStyle(Palette.sdAmberInk)
                    .padding(.horizontal, Space.sm)
                    .padding(.vertical, 2)
                    .background(Palette.sdAmberSoft, in: Capsule())
            }
            VStack(spacing: Space.sm) {
                ForEach(dayHomework) { hw in
                    homeworkDeadlineCard(hw)
                }
            }
        }
    }

    private var emptyDayCard: some View {
        Card {
            VStack(alignment: .leading, spacing: Space.md) {
                Image(systemName: isTimetable ? "clock" : "calendar")
                    .font(.system(size: 26, weight: .semibold))
                    .foregroundStyle(Palette.sdViolet)
                Text(isTimetable ? "No lessons scheduled" : "Nothing planned for this day")
                    .font(Typography.cardTitle)
                    .foregroundStyle(Palette.sdInk)
                Text(isTimetable
                     ? "No imported timetable classes appear on this date."
                     : "Events and homework deadlines for \(Agenda.dayLabel(selectedDayKey)) will show up here.")
                    .font(Typography.body)
                    .foregroundStyle(Palette.sdMuted)
                if let onAdd, !isTimetable {
                    Button {
                        Haptics.selection()
                        onAdd(selectedDate, nil)
                    } label: {
                        Label("Add event", systemImage: "plus")
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.sdOnViolet)
                            .padding(.horizontal, Space.lg)
                            .frame(minHeight: 44)
                            .background(Palette.sdViolet, in: Capsule())
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    // MARK: Rows & Cards

    @ViewBuilder
    private func eventRow(_ item: AgendaItem) -> some View {
        Button { openItem(item) } label: {
            HStack(spacing: Space.md) {
                RoundedRectangle(cornerRadius: 2, style: .continuous)
                    .fill(colorForItem(item))
                    .frame(width: 4, height: 28)
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.title)
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdInk)
                        .multilineTextAlignment(.leading)
                    if let meta = metadataLine(for: item) {
                        Text(meta)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                    }
                }
                Spacer(minLength: Space.sm)
                if let kidName = Agenda.kidName(item.kidId, kids: store.kids), showKidLabels || item.kidId != nil {
                    kidBadge(name: kidName, kidId: item.kidId)
                }
            }
            .padding(.vertical, Space.xs)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    private func timedEventCard(_ item: AgendaItem) -> some View {
        let accent = colorForItem(item)
        let familyEv = item.familyEvent
        let canPickup = store.isParent && !isTimetable && familyEv != nil && familyEv?.category != "trip" && familyEv?.isImportedTimetable != true

        return Card(padding: Space.md) {
            VStack(alignment: .leading, spacing: Space.sm) {
                Button { openItem(item) } label: {
                    HStack(alignment: .top, spacing: Space.md) {
                        RoundedRectangle(cornerRadius: 2, style: .continuous)
                            .fill(accent)
                            .frame(width: 4)
                            .padding(.vertical, 2)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(timeRangeLabel(for: item))
                                .font(Typography.mono(12, .semibold))
                                .monospacedDigit()
                                .foregroundStyle(Palette.sdAction)
                            Text(item.title)
                                .font(Typography.itemTitle)
                                .foregroundStyle(Palette.sdInk)
                                .multilineTextAlignment(.leading)
                            if let location = locationText(for: item) {
                                Label(location, systemImage: "mappin.and.ellipse")
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.sdMuted)
                            }
                            HStack(spacing: Space.sm) {
                                if let kidName = Agenda.kidName(item.kidId, kids: store.kids) {
                                    kidBadge(name: kidName, kidId: item.kidId)
                                } else {
                                    Text("Family")
                                        .font(Typography.caption.weight(.semibold))
                                        .foregroundStyle(Palette.sdAction)
                                        .padding(.horizontal, Space.sm)
                                        .padding(.vertical, 2)
                                        .background(Palette.sdWash, in: Capsule())
                                }
                                if let source = item.sourceLabel ?? familyEv?.sourceLabel, !source.isEmpty {
                                    Text(source)
                                        .font(Typography.caption)
                                        .foregroundStyle(Palette.sdMuted)
                                }
                            }
                        }
                        Spacer(minLength: Space.xs)
                        Image(systemName: "chevron.right")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Palette.sdMuted)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)

                if canPickup, let ev = familyEv {
                    Divider().overlay(Palette.sdRule)
                    pickupRow(for: ev)
                }
            }
        }
    }

    @ViewBuilder
    private func pickupRow(for event: FamilyEvent) -> some View {
        let isMine = event.driverMemberId != nil && event.driverMemberId == store.me?.id
        let otherDriverName = event.driverName
            ?? store.family?.parents?.first(where: { $0.id == event.driverMemberId })?.name?.components(separatedBy: " ").first
        let isBusy = pickupBusyEventId == event.id

        HStack(spacing: Space.sm) {
            if let driverId = event.driverMemberId, !driverId.isEmpty {
                Label(isMine ? "You're picking up" : "Driver: \(otherDriverName ?? "Parent")", systemImage: "car.fill")
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle(Palette.sdPlanInk)
                    .padding(.horizontal, Space.sm)
                    .padding(.vertical, 4)
                    .background(Palette.sdPlanSoft, in: Capsule())
                Spacer(minLength: Space.xs)
                if isMine {
                    Button {
                        togglePickup(event: event, action: "release")
                    } label: {
                        Text(isBusy ? "Updating…" : "Release")
                            .font(Typography.caption.weight(.semibold))
                            .foregroundStyle(Palette.sdAction)
                            .padding(.horizontal, Space.md)
                            .frame(minHeight: 36)
                            .background(Palette.sdWash, in: Capsule())
                    }
                    .buttonStyle(.plain)
                    .disabled(isBusy)
                }
            } else {
                Text("No driver claimed yet")
                    .font(Typography.caption)
                    .foregroundStyle(Palette.sdMuted)
                Spacer(minLength: Space.xs)
                Button {
                    togglePickup(event: event, action: "claim")
                } label: {
                    Label(isBusy ? "Claiming…" : "I'll pick up", systemImage: "car.fill")
                        .font(Typography.caption.weight(.semibold))
                        .foregroundStyle(Palette.sdOnViolet)
                        .padding(.horizontal, Space.md)
                        .frame(minHeight: 36)
                        .background(Palette.sdViolet, in: Capsule())
                }
                .buttonStyle(.plain)
                .disabled(isBusy)
            }
        }
        .frame(minHeight: 40)
    }

    private func homeworkDeadlineCard(_ hw: HomeworkItem) -> some View {
        Card(padding: Space.md) {
            VStack(alignment: .leading, spacing: Space.sm) {
                HStack(alignment: .top, spacing: Space.sm) {
                    if store.canChangeHomeworkProgress(hw) {
                        Button {
                            Haptics.selection()
                            Task {
                                let ok = await store.setHomeworkStatus(hw, status: hw.isDone ? "todo" : "done")
                                if ok && !hw.isDone { Haptics.notify(.success) }
                            }
                        } label: {
                            Image(systemName: hw.isDone ? "checkmark.circle.fill" : "circle")
                                .font(.system(size: 22))
                                .foregroundStyle(hw.isDone ? Palette.sdPlanInk : Palette.sdAmber)
                                .frame(minWidth: 44, minHeight: 44)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(hw.isDone ? "Mark \(hw.title) not done" : "Mark \(hw.title) done")
                    } else {
                        Image(systemName: hw.isDone ? "checkmark.circle.fill" : "book.closed.fill")
                            .font(.system(size: 18))
                            .foregroundStyle(hw.isDone ? Palette.sdPlanInk : Palette.sdAmber)
                            .frame(width: 28, height: 28)
                    }

                    Button {
                        homeworkDetailRef = DayViewHomeworkRef(id: hw.id)
                    } label: {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(hw.title)
                                .font(Typography.itemTitle)
                                .foregroundStyle(hw.isDone ? Palette.sdMuted : Palette.sdInk)
                                .strikethrough(hw.isDone, color: Palette.sdMuted)
                                .multilineTextAlignment(.leading)
                            HStack(spacing: Space.sm) {
                                if let subject = hw.subject, !subject.isEmpty {
                                    Text(subject)
                                        .font(Typography.caption.weight(.semibold))
                                        .foregroundStyle(Palette.sdAmberInk)
                                        .padding(.horizontal, Space.sm)
                                        .padding(.vertical, 2)
                                        .background(Palette.sdAmberSoft, in: Capsule())
                                }
                                if let kidName = Agenda.kidName(hw.kidId, kids: store.kids) {
                                    kidBadge(name: kidName, kidId: hw.kidId)
                                }
                                Text(hw.isDone ? "Completed" : "Due \(Agenda.dayLabel(hw.dueDate))")
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.sdMuted)
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }

                if !hw.isDone && !isTimetable, let onScheduleStudyTime {
                    Divider().overlay(Palette.sdRule)
                    HStack {
                        if let effort = hw.effortMin {
                            Label("\(effort) min estimate", systemImage: "clock")
                                .font(Typography.caption)
                                .foregroundStyle(Palette.sdMuted)
                        }
                        Spacer(minLength: Space.xs)
                        Button {
                            Haptics.selection()
                            onScheduleStudyTime(hw)
                        } label: {
                            Label("Schedule study time", systemImage: "calendar.badge.plus")
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(Palette.sdAction)
                                .padding(.horizontal, Space.md)
                                .frame(minHeight: 36)
                                .background(Palette.sdWash, in: Capsule())
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }

    // MARK: Helpers

    private func togglePickup(event: FamilyEvent, action: String) {
        pickupBusyEventId = event.id
        pickupError = nil
        Task {
            let err = await store.claimPickup(eventId: event.id, action: action)
            pickupBusyEventId = nil
            if let err {
                pickupError = err
            } else if action == "claim" {
                Haptics.notify(.success)
            } else {
                Haptics.selection()
            }
        }
    }

    private func openItem(_ item: AgendaItem) {
        if let fe = item.familyEvent {
            eventRef = DayViewEventRef(id: "\(fe.id)-\(fe.date)", eventId: fe.id, occurrenceDate: item.dayKey)
        } else {
            schoolDetail = item
        }
    }

    private func shiftDay(_ delta: Int) {
        guard let next = cal.date(byAdding: .day, value: delta, to: selectedDate) else { return }
        Haptics.selection()
        selectedDayKey = DateFmt.ymd.string(from: next)
    }

    private func dayDots(for items: [AgendaItem]) -> [Color] {
        var seen: [String] = []
        var colors: [Color] = []
        for item in items {
            let key = item.kind == .homework || item.kind == .deadline ? "deadline" : (item.kidId ?? "family")
            guard !seen.contains(key) else { continue }
            seen.append(key)
            colors.append(colorForItem(item))
            if colors.count == 3 { break }
        }
        return colors
    }

    private func colorForItem(_ item: AgendaItem) -> Color {
        if item.kind == .homework || item.kind == .deadline { return Palette.sdAmber }
        return Agenda.kidColor(item.kidId, kids: store.kids) ?? Palette.sdViolet
    }

    private func kidBadge(name: String, kidId: String?) -> some View {
        let color = Agenda.kidColor(kidId, kids: store.kids) ?? Palette.sdViolet
        return HStack(spacing: 4) {
            Circle().fill(color).frame(width: 7, height: 7)
            Text(name)
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.sdInk)
        }
        .padding(.horizontal, Space.sm)
        .padding(.vertical, 2)
        .background(color.opacity(0.14), in: Capsule())
    }

    private func timeRangeLabel(for item: AgendaItem) -> String {
        guard let start = item.time else { return "All day" }
        if let fe = item.familyEvent, let end = fe.endTime, !end.isEmpty {
            return "\(start) – \(formatTime(end))"
        }
        if let calEv = events.first(where: { "ev-\($0.id)" == item.id }),
           let endRaw = calEv.end, let endDate = Agenda.parseISO(endRaw) {
            return "\(start) – \(Agenda.displayTime(endDate))"
        }
        return start
    }

    private func formatTime(_ hhmm: String) -> String {
        guard let d = EventFmt.hm.date(from: hhmm) else { return hhmm }
        return Agenda.displayTime(d)
    }

    private func locationText(for item: AgendaItem) -> String? {
        if let loc = item.familyEvent?.location, !loc.isEmpty { return loc }
        if let calEv = events.first(where: { "ev-\($0.id)" == item.id }), let loc = calEv.location, !loc.isEmpty {
            return loc
        }
        return nil
    }

    private func metadataLine(for item: AgendaItem) -> String? {
        var parts: [String] = []
        if let loc = locationText(for: item) { parts.append(loc) }
        if let sub = item.subtitle, !sub.isEmpty, sub != parts.first { parts.append(sub) }
        if let src = item.sourceLabel, !src.isEmpty { parts.append(src) }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }
}

private struct DayViewEventRef: Identifiable {
    let id: String
    let eventId: String
    let occurrenceDate: String
}

private struct DayViewHomeworkRef: Identifiable {
    let id: String
}
