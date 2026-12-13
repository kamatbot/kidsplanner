import SwiftUI

/// A full month calendar grid (like the web) for iPad + iPhone-landscape. Shows
/// school events, deadlines and homework as chips per day. Parents can DRAG a
/// homework chip onto another day to reschedule its due date (optimistic, via
/// AppStore.rescheduleHomework — the server ignores a kid's dueDate change, so
/// dragging is gated on isParent).
struct MonthCalendarView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.horizontalSizeClass) private var hSize
    let events: [CalendarEvent]
    let familyEvents: [FamilyEvent]
    let homework: [HomeworkItem]
    var showKidLabels = false
    var compactLandscape = false
    var onAdd: (() -> Void)?
    /// Today's week strip: show this yyyy-MM-dd day's month and open its
    /// agenda once, then clear it.
    var focusDayKey: Binding<String?> = .constant(nil)
    var selectedDayKey: Binding<String> = .constant(Agenda.todayKey())
    var onOpenDay: ((String) -> Void)? = nil
    @State private var monthAnchor = MonthCalendarView.firstOfMonth(Date())
    @State private var dayAgendaRef: DayAgendaRef?

    private let cal = Calendar.current
    private var gridSpacing: CGFloat { compactLandscape ? Space.xs : 6 }
    private var columns: [GridItem] {
        Array(repeating: GridItem(.flexible(), spacing: gridSpacing), count: 7)
    }
    private var weekCount: Int { max(1, gridDays.count / 7) }

    var body: some View {
        let visibleDays = gridDays
        let weekCount = max(1, visibleDays.count / 7)
        let itemsByDay = Agenda.itemsByDay(events: events, familyEvents: familyEvents, homework: homework)
        let homeworkIDs = Set(homework.map(\.id))
        let monthEventCount = visibleDays.compactMap { $0 }
            .filter { cal.isDate($0, equalTo: monthAnchor, toGranularity: .month) }
            .reduce(0) { $0 + (itemsByDay[DateFmt.ymd.string(from: $1)]?.count ?? 0) }

        GeometryReader { proxy in
            VStack(spacing: compactLandscape ? Space.xs : Space.md) {
                header
                    .frame(height: 44)
                weekdayRow
                    .frame(height: 16)
                ScrollView {
                    LazyVGrid(columns: columns, spacing: gridSpacing) {
                        ForEach(Array(visibleDays.enumerated()), id: \.offset) { _, date in
                            if let date {
                                let key = DateFmt.ymd.string(from: date)
                                DayCell(date: date, key: key,
                                        dayNumber: cal.component(.day, from: date), items: itemsByDay[key] ?? [],
                                        homeworkIDs: homeworkIDs,
                                        showKidLabels: showKidLabels,
                                        maxVisibleItems: compactLandscape ? 1 : Self.visibleItems(
                                            cellHeight: cellHeight(availableHeight: proxy.size.height, weekCount: weekCount)
                                        ),
                                        isSelected: key == selectedDayKey.wrappedValue,
                                        onOpenAgenda: {
                                            if key == selectedDayKey.wrappedValue, let onOpenDay {
                                                onOpenDay(key)
                                            } else {
                                                selectedDayKey.wrappedValue = key
                                                dayAgendaRef = DayAgendaRef(id: key, date: date)
                                            }
                                        })
                                    .frame(height: cellHeight(availableHeight: proxy.size.height, weekCount: weekCount))
                            } else {
                                Color.clear.frame(height: cellHeight(availableHeight: proxy.size.height, weekCount: weekCount))
                            }
                        }
                    }
                    .padding(.bottom, compactLandscape || hSize == .compact ? Layout.bottomNavigationClearance : Space.md)
                }
                if !compactLandscape {
                    MicroLabel(text: "\(monthEventCount) item\(monthEventCount == 1 ? "" : "s") this month")
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .padding(.horizontal, compactLandscape ? Space.md : Space.lg)
            .padding(.vertical, compactLandscape ? Space.xs : Space.lg)
        }
        .refreshable { await store.refreshDashboard() }
        .onKeyPress(.leftArrow) {
            shift(-1)
            return .handled
        }
        .onKeyPress(.rightArrow) {
            shift(1)
            return .handled
        }
        .sheet(item: $dayAgendaRef) { ref in
            // Keep the selected date, but derive its rows from the same live,
            // audience-scoped inputs as the grid after an edit or refresh.
            DayAgendaSheet(date: ref.date, dayKey: ref.id, items: itemsByDay[ref.id] ?? [], onOpenDay: onOpenDay)
        }
        .onAppear { focusPendingDay() }
        .onChange(of: focusDayKey.wrappedValue) { _, _ in focusPendingDay() }
    }

    private func focusPendingDay() {
        guard let key = focusDayKey.wrappedValue, let date = DateFmt.ymd.date(from: key) else { return }
        focusDayKey.wrappedValue = nil
        selectedDayKey.wrappedValue = key
        monthAnchor = Self.firstOfMonth(date)
    }

    private func cellHeight(availableHeight: CGFloat, weekCount: Int) -> CGFloat {
        guard compactLandscape else {
            guard hSize == .regular else { return 72 }
            return Self.regularCellHeight(availableHeight: availableHeight, weekCount: weekCount, gridSpacing: gridSpacing)
        }
        return Self.compactCellHeight(
            availableHeight: availableHeight,
            weekCount: weekCount,
            gridSpacing: gridSpacing,
            bottomClearance: Layout.bottomNavigationClearance
        )
    }

    /// Portrait iPad: rows share the height under the header, weekday row and
    /// item count, so a month fills the screen instead of leaving a blank lower
    /// half. Between 104pt (scrolls on short windows) and 180pt.
    static func regularCellHeight(availableHeight: CGFloat, weekCount: Int, gridSpacing: CGFloat = 6) -> CGFloat {
        // header 44 + weekday row 16 + item count ~16, three VStack gaps of 12,
        // vertical padding 16 * 2, bottom grid padding 12.
        let fixedHeight: CGFloat = 44 + 16 + 16 + (Space.md * 3) + (Space.lg * 2) + Space.md
        let rowGaps = CGFloat(max(0, weekCount - 1)) * gridSpacing
        let available = availableHeight - fixedHeight - rowGaps
        return min(180, max(104, floor(available / CGFloat(max(1, weekCount)))))
    }

    /// Chips that fit under the 44pt day-number row (about 19pt each).
    static func visibleItems(cellHeight: CGFloat) -> Int {
        max(3, min(6, Int((cellHeight - 48) / 19)))
    }

    static func compactCellHeight(
        availableHeight: CGFloat,
        weekCount: Int,
        gridSpacing: CGFloat = Space.xs,
        bottomClearance: CGFloat = Layout.bottomNavigationClearance
    ) -> CGFloat {
        let fixedHeight = 44 + 16 + (Space.xs * 2) + (Space.xs * 2) + bottomClearance
        let rowGaps = CGFloat(max(0, weekCount - 1)) * gridSpacing
        let availableRows = availableHeight - fixedHeight - rowGaps
        return min(72, max(52, floor(availableRows / CGFloat(weekCount))))
    }

    private var header: some View {
        HStack {
            Text(monthAnchor.formatted(.dateTime.month(.wide).year()))
                .font(compactLandscape ? Typography.cardTitle : Typography.title)
                .foregroundStyle(Palette.text)
            Spacer()
            if let onAdd {
                Button(action: onAdd) {
                    Image(systemName: "plus").font(.system(size: 15, weight: .bold)).foregroundStyle(Palette.onAccent)
                        .frame(width: 44, height: 44).background(Palette.accent, in: Circle())
                }
                .accessibilityLabel("New event")
            }
            Button { shift(-1) } label: { chevron("chevron.left") }
            Button {
                selectedDayKey.wrappedValue = Agenda.todayKey()
                monthAnchor = Self.firstOfMonth(Date())
            } label: {
                Text("Today").font(Typography.caption.weight(.bold)).foregroundStyle(Palette.accent)
                    .padding(.horizontal, Space.md)
                    .frame(height: 36)
                    .background(Palette.accentSoft, in: Capsule())
                    .frame(minHeight: 44)
            }
            Button { shift(1) } label: { chevron("chevron.right") }
        }
    }
    private func chevron(_ symbol: String) -> some View {
        Image(systemName: symbol).font(.system(size: 15, weight: .bold)).foregroundStyle(Palette.accent)
            .frame(width: 36, height: 36).background(Palette.accentSoft, in: Circle())
            .frame(width: 44, height: 44)
    }

    private var weekdayRow: some View {
        HStack(spacing: 6) {
            ForEach(weekdaySymbols.indices, id: \.self) { i in
                Text(weekdaySymbols[i]).font(Typography.caption.weight(.bold))
                    .foregroundStyle(Palette.textSecond).frame(maxWidth: .infinity)
            }
        }
    }

    // MARK: date math

    /// Monday first, like the Week grid, Today's week strip and the iPhone
    /// month, whatever the device region's first weekday is.
    private static let mondayFirstWeekday = 2

    private var weekdaySymbols: [String] {
        let syms = hSize == .regular ? cal.shortWeekdaySymbols : cal.veryShortWeekdaySymbols
        let start = Self.mondayFirstWeekday - 1
        return Array(syms[start...] + syms[..<start])
    }
    private var gridDays: [Date?] {
        let first = monthAnchor
        let numDays = cal.range(of: .day, in: .month, for: first)?.count ?? 30
        let firstWeekday = cal.component(.weekday, from: first)
        let leading = (firstWeekday - Self.mondayFirstWeekday + 7) % 7
        var days: [Date?] = Array(repeating: nil, count: leading)
        for d in 0..<numDays { days.append(cal.date(byAdding: .day, value: d, to: first)) }
        while days.count % 7 != 0 { days.append(nil) }
        return days
    }
    private func shift(_ n: Int) {
        if let d = cal.date(byAdding: .month, value: n, to: monthAnchor) { monthAnchor = Self.firstOfMonth(d) }
    }
    static func firstOfMonth(_ d: Date) -> Date {
        let c = Calendar.current
        return c.date(from: c.dateComponents([.year, .month], from: d)) ?? d
    }
}

// MARK: - One day cell (drop target + chips)

private struct DayCell: View {
    @Environment(AppStore.self) private var store
    let date: Date
    let key: String
    let dayNumber: Int
    let items: [AgendaItem]
    let homeworkIDs: Set<String>
    let showKidLabels: Bool
    let maxVisibleItems: Int
    var isSelected: Bool = false
    let onOpenAgenda: () -> Void
    @State private var targeted = false
    @State private var eventDetailRef: DayEventRef?

    private var isToday: Bool { key == Agenda.todayKey() }

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Button(action: onOpenAgenda) {
                HStack(spacing: 2) {
                    Text("\(dayNumber)")
                        .font(Typography.mono(12, isToday ? .heavy : .semibold))
                        .foregroundStyle(isToday ? Palette.onAccent : Palette.text)
                        .frame(width: 21, height: 21)
                        .background(isToday ? Palette.accent : Color.clear, in: Circle())
                    Spacer(minLength: 0)
                    if items.count > maxVisibleItems {
                        Text("+\(items.count - maxVisibleItems)")
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(Palette.accent)
                    }
                }
            }
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(Rectangle())
            .buttonStyle(.plain)
            .accessibilityLabel(items.count > maxVisibleItems
                ? "Show all \(items.count) items for \(date.formatted(.dateTime.weekday(.wide).month(.wide).day()))"
                : "Show agenda for \(date.formatted(.dateTime.weekday(.wide).month(.wide).day()))")
            .accessibilityIdentifier("month-day-agenda-\(key)")
            ForEach(items.prefix(maxVisibleItems)) { chip($0) }
            Spacer(minLength: 0)
        }
        .padding(4)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background((targeted || isToday) ? Palette.sdWash : Palette.sdCard, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .strokeBorder(isToday ? Palette.sdViolet : (isSelected ? Palette.sdAction : Palette.sdRule),
                              lineWidth: (isToday || isSelected) ? 2 : 1)
        )
        .dropDestination(for: String.self) { ids, _ in
            guard store.isParent, let id = ids.first, homeworkIDs.contains(id) else { return false }
            Haptics.selection()
            Task { await store.rescheduleHomework(id, to: key) }
            return true
        } isTargeted: { targeted = $0 }
        .sheet(item: $eventDetailRef) { ref in EventDetailSheet(eventId: ref.eventId, occurrenceDate: ref.occurrenceDate) }
    }

    @ViewBuilder private func chip(_ item: AgendaItem) -> some View {
        // Kid-color bar when the item is tied to a specific kid (matches the
        // Today schedule + canvas-1b), otherwise falls back to a kind color.
        // Trips (docs/TRIPS-PLAN.md): read-only trip-derived events carry
        // `category == "trip"` — teal, matching AgendaRow's airplane icon.
        let color: Color = (item.kind == .homework || item.kind == .deadline)
            ? Palette.sdAmber
            : (Agenda.kidColor(item.kidId, kids: store.kids)
                ?? (item.familyEvent?.category == "trip" ? Palette.teal : Palette.sdViolet))
        let kidName = showKidLabels ? Agenda.kidName(item.kidId, kids: store.kids) : nil
        let titleText = (item.familyEvent?.isRecurring == true ? "↻ " : "")
            + (kidName.map { "\($0): " } ?? "") + item.title
        let label = HStack(spacing: 4) {
            RoundedRectangle(cornerRadius: 1, style: .continuous).fill(color).frame(width: 2.5)
            Text(titleText)
                .font(.system(size: 9, weight: .semibold))
                .lineLimit(1)
                .foregroundStyle((item.kind == .homework || item.kind == .deadline) ? Palette.sdAmberInk : Palette.sdInk)
                .strikethrough(item.homework?.isDone == true, color: Palette.sdMuted)
        }
        .padding(.vertical, 2).padding(.trailing, 4)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background((item.kind == .homework || item.kind == .deadline)
                    ? Palette.sdAmberSoft
                    : (item.kidId == nil ? Palette.sdWash : color.opacity(0.16)),
                    in: RoundedRectangle(cornerRadius: 9, style: .continuous))
        if item.kind == .homework, store.isParent, let hw = item.homework {
            label.draggable(hw.id)
        } else if let fe = item.familyEvent {
            Button {
                eventDetailRef = DayEventRef(id: "\(fe.id)-\(fe.date)", eventId: fe.id, occurrenceDate: fe.date)
            } label: { label }
            .buttonStyle(.plain)
        } else {
            label
        }
    }
}

/// Wrapper so a (series id, occurrence date) pair can drive `.sheet(item:)` —
/// occurrences of a recurring event share `id`, so the id alone isn't unique.
private struct DayEventRef: Identifiable {
    let id: String
    let eventId: String
    let occurrenceDate: String
}

private struct DayAgendaRef: Identifiable {
    let id: String
    let date: Date
}

/// The grid intentionally previews only a few items. This sheet keeps the
/// complete day reachable, including the existing event and homework details.
private struct DayAgendaSheet: View {
    let date: Date
    let dayKey: String
    let items: [AgendaItem]
    var onOpenDay: ((String) -> Void)? = nil
    @Environment(\.dismiss) private var dismiss
    @State private var eventDetailRef: DayEventRef?
    @State private var homeworkID: String?

    var body: some View {
        NavigationStack {
            List {
                ForEach(items) { item in
                    Button {
                        if let event = item.familyEvent {
                            eventDetailRef = DayEventRef(
                                id: "\(event.id)-\(event.date)",
                                eventId: event.id,
                                occurrenceDate: event.date
                            )
                        } else if let homework = item.homework {
                            homeworkID = homework.id
                        }
                    } label: {
                        AgendaRow(item: item, showKidLabel: true)
                    }
                    .buttonStyle(.plain)
                    .disabled(item.familyEvent == nil && item.homework == nil)
                    .accessibilityHint(item.familyEvent != nil || item.homework != nil ? "Show details" : "")
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle(date.formatted(.dateTime.weekday(.wide).month(.wide).day()))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } }
                if let onOpenDay {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Day view") {
                            dismiss()
                            onOpenDay(dayKey)
                        }
                    }
                }
            }
        }
        .sheet(item: $eventDetailRef) { ref in
            EventDetailSheet(eventId: ref.eventId, occurrenceDate: ref.occurrenceDate)
        }
        .sheet(item: Binding(
            get: { homeworkID.map(DayHomeworkRef.init) },
            set: { homeworkID = $0?.id }
        )) { ref in
            HomeworkDetailSheet(homeworkId: ref.id)
        }
    }
}

private struct DayHomeworkRef: Identifiable {
    let id: String
}
