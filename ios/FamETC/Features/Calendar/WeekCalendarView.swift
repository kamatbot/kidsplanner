import SwiftUI

/// The timed calendar surface for regular-width windows and compact landscape.
/// It keeps seven days visible at once while allowing vertical scrolling beyond
/// the useful daytime range. Phone portrait retains the separate agenda.
struct WeekCalendarView: View {
    @Environment(AppStore.self) private var store

    let events: [CalendarEvent]
    let familyEvents: [FamilyEvent]
    let homework: [HomeworkItem]
    var showKidLabels = false
    var compactLandscape = false
    var onAdd: ((Date, String?) -> Void)?
    /// Today's week strip: show the week containing this yyyy-MM-dd day once,
    /// then clear it.
    var focusDayKey: Binding<String?> = .constant(nil)
    var onOpenDay: ((String) -> Void)? = nil

    @State private var weekStart = WeekCalendarMath.monday(containing: Date())
    @State private var eventDetailRef: WeekEventRef?

    private var timeAxisWidth: CGFloat { compactLandscape ? 42 : 50 }
    /// The smallest hour row; on a tall iPad the rows grow so the first
    /// visible hour through midnight fills the grid without scrolling.
    private var minimumHourHeight: CGFloat { compactLandscape ? 44 : 52 }
    private static let allDayRowHeight: CGFloat = 28
    private static let allDayVisibleRows = 3
    private var days: [Date] { WeekCalendarMath.weekDates(startingAt: weekStart) }

    var body: some View {
        let visibleDays = days
        let itemsByDay = WeekCalendarData.itemsByDay(
            events: events,
            familyEvents: familyEvents,
            homework: homework
        )
        let maxAllDayItemCount = visibleDays
            .map { itemsByDay[DateFmt.ymd.string(from: $0), default: []].filter { !$0.isTimed }.count }
            .max() ?? 0
        let allDayContentHeight = Self.allDayContentHeight(maxItemCount: maxAllDayItemCount)
        let firstHour = WeekCalendarMath.firstVisibleHour(
            startMinutes: visibleDays.flatMap { day in
                itemsByDay[DateFmt.ymd.string(from: day), default: []].compactMap(\.startMinute)
            }
        )

        GeometryReader { proxy in
            VStack(spacing: compactLandscape ? Space.xs : Space.sm) {
                header
                allDayBand(
                    days: visibleDays,
                    itemsByDay: itemsByDay,
                    maxAllDayItemCount: maxAllDayItemCount,
                    contentHeight: allDayContentHeight
                )
                GeometryReader { timelineProxy in
                    let hourHeight = WeekCalendarMath.fittedHourHeight(
                        visibleHeight: timelineProxy.size.height,
                        firstHour: firstHour,
                        minimum: minimumHourHeight
                    )
                    timeline(
                        width: proxy.size.width,
                        days: visibleDays,
                        itemsByDay: itemsByDay,
                        hourHeight: hourHeight,
                        firstHour: firstHour
                    )
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .layoutPriority(1)
            .padding(.horizontal, Space.md)
            .padding(.top, compactLandscape ? 0 : Space.sm)
        }
        .refreshable { await store.refreshDashboard() }
        .onKeyPress(.leftArrow) {
            shiftWeek(-1)
            return .handled
        }
        .onKeyPress(.rightArrow) {
            shiftWeek(1)
            return .handled
        }
        .sheet(item: $eventDetailRef) { ref in
            EventDetailSheet(eventId: ref.eventId, occurrenceDate: ref.occurrenceDate)
        }
        .onAppear { focusPendingDay() }
        .onChange(of: focusDayKey.wrappedValue) { _, _ in focusPendingDay() }
    }

    private func focusPendingDay() {
        guard let key = focusDayKey.wrappedValue, let date = DateFmt.ymd.date(from: key) else { return }
        focusDayKey.wrappedValue = nil
        weekStart = WeekCalendarMath.monday(containing: date)
    }

    private var header: some View {
        HStack(spacing: Space.sm) {
            VStack(alignment: .leading, spacing: 2) {
                Text(weekLabel)
                    .font(compactLandscape ? Typography.cardTitle : Typography.title)
                    .foregroundStyle(Palette.text)
            }
            Spacer(minLength: Space.sm)
            if onAdd != nil {
                Button { addForDisplayedWeek() } label: {
                    Image(systemName: "plus")
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(Palette.onAccent)
                        .frame(width: 44, height: 44)
                        .background(Palette.accent, in: Circle())
                }
                .accessibilityLabel("New event")
                .accessibilityHint("Adds an event to the displayed week")
            }
            Button { shiftWeek(-1) } label: { navigationIcon("chevron.left") }
                .accessibilityLabel("Previous week")
            Button { weekStart = WeekCalendarMath.monday(containing: Date()) } label: {
                Text("Today")
                    .font(Typography.caption.weight(.bold))
                    .foregroundStyle(Palette.accent)
                    .padding(.horizontal, Space.md)
                    .frame(height: 36)
                    .background(Palette.accentSoft, in: Capsule())
                    .frame(minHeight: 44)
            }
            .accessibilityLabel("This week")
            Button { shiftWeek(1) } label: { navigationIcon("chevron.right") }
                .accessibilityLabel("Next week")
        }
    }

    private func navigationIcon(_ symbol: String) -> some View {
        Image(systemName: symbol)
            .font(.system(size: 15, weight: .bold))
            .foregroundStyle(Palette.accent)
            .frame(width: 36, height: 36)
            .background(Palette.accentSoft, in: Circle())
            .frame(width: 44, height: 44)
    }

    private func allDayBand(
        days: [Date],
        itemsByDay: [String: [WeekCalendarItem]],
        maxAllDayItemCount: Int,
        contentHeight: CGFloat
    ) -> some View {
        VStack(spacing: 0) {
            HStack(spacing: 0) {
                Color.clear
                    .frame(width: timeAxisWidth, height: 1)
                ForEach(days, id: \.self) { day in
                    dayHeader(day)
                        .frame(maxWidth: .infinity)
                }
            }
            .frame(height: 38)
            .background(Palette.panel2)

            if maxAllDayItemCount > 0 {
                ScrollView(.vertical) {
                    HStack(alignment: .top, spacing: 0) {
                        Text("ALL-DAY")
                            .font(Typography.mono(9, .bold))
                            .foregroundStyle(Palette.textSecond)
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                            .padding(.top, 8)
                            .padding(.leading, 4)
                            .frame(width: timeAxisWidth, height: contentHeight, alignment: .topLeading)
                        ForEach(days, id: \.self) { day in
                            allDayItems(
                                items: itemsByDay[DateFmt.ymd.string(from: day), default: []],
                                contentHeight: contentHeight
                            )
                                .frame(maxWidth: .infinity)
                                .frame(height: contentHeight)
                                .padding(.horizontal, 2)
                        }
                    }
                }
                // Three rows stay visible; a busier day scrolls inside the band
                // instead of pushing the hour grid down.
                .frame(height: min(contentHeight, Self.allDayContentHeight(maxItemCount: Self.allDayVisibleRows)))
                .scrollBounceBehavior(.basedOnSize)
                .background(Palette.panel)
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                .strokeBorder(Palette.border, lineWidth: 1)
        )
    }

    private func dayHeader(_ date: Date) -> some View {
        let today = Calendar.current.isDateInToday(date)
        let key = DateFmt.ymd.string(from: date)
        let content = VStack(spacing: 1) {
            Text(date.formatted(.dateTime.weekday(.abbreviated)))
                .font(Typography.caption.weight(.bold))
                .foregroundStyle(Palette.sdMuted)
            Text(date.formatted(.dateTime.day()))
                .font(Typography.mono(13, today ? .bold : .semibold))
                .foregroundStyle(today ? Palette.sdOnViolet : Palette.sdInk)
                .frame(width: 23, height: 23)
                .background(today ? Palette.sdViolet : Color.clear, in: Circle())
        }
        return Group {
            if let onOpenDay {
                Button {
                    Haptics.selection()
                    onOpenDay(key)
                } label: {
                    content.frame(maxWidth: .infinity, minHeight: 38)
                }
                .buttonStyle(.plain)
            } else {
                content
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(date.formatted(.dateTime.weekday(.wide).month(.wide).day().year()))
    }

    @ViewBuilder
    private func allDayItems(items dayItems: [WeekCalendarItem], contentHeight: CGFloat) -> some View {
        let items = dayItems.filter { !$0.isTimed }
        if items.isEmpty {
            Color.clear
                .frame(maxWidth: .infinity, minHeight: contentHeight)
                .accessibilityHidden(true)
        } else {
            VStack(alignment: .leading, spacing: 3) {
                ForEach(items) { item in
                    eventLabel(item, compact: true)
                }
            }
            .padding(.vertical, 4)
            .frame(maxWidth: .infinity, alignment: .topLeading)
            .accessibilityElement(children: .contain)
        }
    }

    private func timeline(
        width: CGFloat,
        days: [Date],
        itemsByDay: [String: [WeekCalendarItem]],
        hourHeight: CGFloat,
        firstHour: Int
    ) -> some View {
        let timelineHeight = 24 * hourHeight + 44
        return ScrollViewReader { proxy in
            ScrollView(.vertical) {
                ZStack(alignment: .topLeading) {
                    HStack(alignment: .top, spacing: 0) {
                        timeAxis(hourHeight: hourHeight, timelineHeight: timelineHeight)
                            .frame(width: timeAxisWidth)
                        ForEach(days, id: \.self) { day in
                            WeekTimelineDayColumn(
                                date: day,
                                items: itemsByDay[DateFmt.ymd.string(from: day), default: []],
                                hourHeight: hourHeight,
                                timelineHeight: timelineHeight,
                                showKidLabels: showKidLabels,
                                kids: store.kids,
                                onAdd: onAdd,
                                onFamilyEvent: openFamilyEvent
                            )
                            .frame(maxWidth: .infinity)
                        }
                    }
                    .frame(minWidth: max(width - (Space.md * 2), 0), maxWidth: .infinity)
                    .frame(height: timelineHeight)

                    VStack(spacing: 0) {
                        Color.clear
                            .frame(height: CGFloat(firstHour) * hourHeight)
                        Color.clear
                            .frame(width: 1, height: 1)
                            .id(Self.firstHourAnchor)
                        Spacer(minLength: 0)
                    }
                    .frame(width: 1, height: timelineHeight, alignment: .top)
                    .allowsHitTesting(false)
                }
                .padding(.bottom, Layout.bottomNavigationClearance)
            }
            .scrollIndicators(.visible)
            .onAppear { scrollToInitialHour(proxy) }
            .onChange(of: weekStart) { _, _ in scrollToInitialHour(proxy) }
            .onChange(of: firstHour) { _, _ in scrollToInitialHour(proxy) }
            .onChange(of: hourHeight) { _, _ in scrollToInitialHour(proxy, animated: false) }
        }
    }

    private static let firstHourAnchor = "week-first-hour"

    private func timeAxis(hourHeight: CGFloat, timelineHeight: CGFloat) -> some View {
        VStack(alignment: .trailing, spacing: 0) {
            ForEach(0..<24, id: \.self) { hour in
                Text(WeekCalendarMath.hourLabel(hour))
                    .font(Typography.mono(10))
                    .foregroundStyle(Palette.textSecond)
                    .padding(.top, 3)
                    .frame(height: hourHeight, alignment: .topTrailing)
                    .frame(maxWidth: .infinity, alignment: .topTrailing)
                    .padding(.trailing, 5)
            }
            Spacer(minLength: 44)
        }
        .frame(height: timelineHeight, alignment: .top)
    }

    private var weekLabel: String {
        let end = days.last ?? weekStart
        let startText = weekStart.formatted(.dateTime.month(.abbreviated).day())
        let endText = end.formatted(.dateTime.month(.abbreviated).day().year())
        return "\(startText)–\(endText)"
    }

    private static func allDayContentHeight(maxItemCount: Int) -> CGFloat {
        guard maxItemCount > 0 else { return 0 }
        let itemHeight = CGFloat(maxItemCount) * allDayRowHeight
        let spacing = CGFloat(max(0, maxItemCount - 1) * 3)
        return itemHeight + spacing + 8
    }

    private func shiftWeek(_ amount: Int) {
        if let shifted = Calendar.current.date(byAdding: .day, value: amount * 7, to: weekStart) {
            weekStart = WeekCalendarMath.monday(containing: shifted)
        }
    }

    private func addForDisplayedWeek() {
        let today = Date()
        let date = days.first(where: { Calendar.current.isDate($0, inSameDayAs: today) }) ?? weekStart
        onAdd?(date, nil)
    }

    private func scrollToInitialHour(_ proxy: ScrollViewProxy, animated: Bool = true) {
        DispatchQueue.main.async {
            if animated {
                withAnimation(.easeOut(duration: 0.2)) {
                    proxy.scrollTo(Self.firstHourAnchor, anchor: .top)
                }
            } else {
                proxy.scrollTo(Self.firstHourAnchor, anchor: .top)
            }
        }
    }

    @ViewBuilder
    private func eventLabel(_ item: WeekCalendarItem, compact: Bool) -> some View {
        let label = WeekEventLabel(item: item, compact: compact, showKidLabels: showKidLabels, kids: store.kids)
        if item.familyEventID != nil {
            Button {
                openFamilyEvent(item)
            } label: {
                label
            }
            .buttonStyle(.plain)
            .accessibilityHint("Opens event details")
        } else {
            label
                .accessibilityHint("Read-only calendar item")
        }
    }

    private func openFamilyEvent(_ item: WeekCalendarItem) {
        guard let eventId = item.familyEventID else { return }
        eventDetailRef = WeekEventRef(
            id: "\(eventId)-\(item.occurrenceDate ?? item.dateKey)",
            eventId: eventId,
            occurrenceDate: item.occurrenceDate ?? item.dateKey
        )
    }
}

private struct WeekTimelineDayColumn: View {
    let date: Date
    let items: [WeekCalendarItem]
    let hourHeight: CGFloat
    let timelineHeight: CGFloat
    let showKidLabels: Bool
    let kids: [Kid]
    let onAdd: ((Date, String?) -> Void)?
    let onFamilyEvent: (WeekCalendarItem) -> Void

    private var timedItems: [WeekCalendarItem] { items.filter(\.isTimed) }

    var body: some View {
        let timedItems = timedItems
        let placements = WeekCalendarMath.placements(for: timedItems.compactMap { item in
            guard let start = item.startMinute, let end = item.endMinute else { return nil }
            return WeekTimedInterval(id: item.id, startMinute: start, endMinute: end)
        })

        GeometryReader { proxy in
            ZStack(alignment: .topLeading) {
                (Calendar.current.isDateInToday(date) ? Palette.frYouSoft : Palette.frCard)
                    .contentShape(Rectangle())
                    .overlay(alignment: .top) {
                        ZStack(alignment: .top) {
                            ForEach(0...24, id: \.self) { hour in
                                Rectangle()
                                    .fill(Palette.grid)
                                    .frame(height: 1)
                                    .offset(y: CGFloat(hour) * hourHeight)
                            }
                        }
                        .allowsHitTesting(false)
                    }
                if onAdd != nil {
                    Color.clear
                        .contentShape(Rectangle())
                        .onTapGesture(count: 1, coordinateSpace: .local) { point in
                            let slot = WeekCalendarMath.selectedSlot(
                                date: date,
                                offset: point.y,
                                hourHeight: hourHeight
                            )
                            onAdd?(slot.date, WeekCalendarMath.timeString(for: slot.minute))
                        }
                        .accessibilityLabel("Empty time slots for \(date.formatted(.dateTime.weekday(.wide).month(.wide).day()))")
                        .accessibilityHint("Double tap an empty time to create a new event")
                }
                ForEach(timedItems) { item in
                    if let placement = placements[item.id], let start = item.startMinute, let end = item.endMinute {
                        let y = WeekCalendarMath.offset(for: start, hourHeight: hourHeight)
                        let naturalHeight = WeekCalendarMath.durationHeight(start: start, end: end, hourHeight: hourHeight)
                        // Blocks keep their real length (minus a hairline gap) so a
                        // 30-minute event no longer covers the one that follows it.
                        let height = min(max(22, naturalHeight - 2), max(22, timelineHeight - y - 2))
                        let columnWidth = proxy.size.width / CGFloat(placement.columnCount)
                        timedEventBlock(
                            item,
                            width: max(24, columnWidth - 5),
                            height: height,
                            x: CGFloat(placement.column) * columnWidth + 2,
                            y: y,
                            onFamilyEvent: onFamilyEvent
                        )
                    }
                }
            }
            .frame(height: timelineHeight)
        }
        .frame(height: timelineHeight)
    }

    @ViewBuilder
    private func timedEventBlock(
        _ item: WeekCalendarItem,
        width: CGFloat,
        height: CGFloat,
        x: CGFloat,
        y: CGFloat,
        onFamilyEvent: @escaping (WeekCalendarItem) -> Void
    ) -> some View {
        let label = WeekEventLabel(item: item, compact: false, short: height < 40, showKidLabels: showKidLabels, kids: kids)
        if item.familyEventID != nil {
            Button { onFamilyEvent(item) } label: { label }
                .buttonStyle(.plain)
                .frame(width: width, height: height, alignment: .topLeading)
                .offset(x: x, y: y)
                .accessibilityHint("Opens event details")
        } else {
            label
                .frame(width: width, height: height, alignment: .topLeading)
                .overlay {
                    // Consume taps on read-only blocks so they cannot fall
                    // through to the empty-slot creator beneath them.
                    Color.clear
                        .contentShape(Rectangle())
                        .onTapGesture {}
                }
                .offset(x: x, y: y)
                .accessibilityHint("Read-only calendar item")
        }
    }
}

private struct WeekEventLabel: View {
    let item: WeekCalendarItem
    let compact: Bool
    /// A timed block under 40pt tall: one line, no time row (its position
    /// on the grid already says when it starts).
    var short = false
    let showKidLabels: Bool
    let kids: [Kid]

    private var color: Color {
        if item.kind == .homework || item.kind == .deadline { return Palette.sdAmber }
        return Agenda.kidColor(item.kidID, kids: kids)
            ?? (item.category == "trip" ? Palette.teal : Palette.sdViolet)
    }

    var body: some View {
        HStack(alignment: compact ? .center : .top, spacing: 4) {
            RoundedRectangle(cornerRadius: 1, style: .continuous)
                .fill(color)
                .frame(width: compact ? 2.5 : 3)
                .padding(.vertical, compact ? 5 : 0)
            VStack(alignment: .leading, spacing: 1) {
                Text(title)
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle((item.kind == .homework || item.kind == .deadline) ? Palette.sdAmberInk : Palette.sdInk)
                    .lineLimit(compact || short ? 1 : 3)
                    .minimumScaleFactor(0.75)
                if !compact, !short, let time = item.displayTime {
                    Text(time)
                        .font(Typography.mono(9))
                        .foregroundStyle(Palette.sdMuted)
                        .lineLimit(1)
                }
            }
        }
        .padding(.vertical, compact ? 0 : (short ? 2 : 5))
        .padding(.horizontal, compact ? 3 : 4)
        .frame(maxWidth: .infinity, maxHeight: compact ? nil : .infinity, alignment: compact ? .leading : .topLeading)
        .frame(height: compact ? 28 : nil)
        .background((item.kind == .homework || item.kind == .deadline)
                    ? Palette.sdAmberSoft
                    : (item.kidID == nil ? Palette.sdWash : color.opacity(0.16)),
                    in: RoundedRectangle(cornerRadius: 9, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 9, style: .continuous)
                .strokeBorder(color.opacity(0.28), lineWidth: 1)
        )
        .strikethrough(item.isDone, color: Palette.textSecond)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(accessibilityText)
    }

    private var title: String {
        let recurring = item.isRecurring ? "↻ " : ""
        let kid = showKidLabels ? (Agenda.kidName(item.kidID, kids: kids).map { "\($0): " } ?? "") : ""
        return recurring + kid + item.title
    }

    private var accessibilityText: String {
        let day = DateFmt.ymd.date(from: item.dateKey)?.formatted(.dateTime.weekday(.wide).month(.wide).day()) ?? item.dateKey
        let time = item.displayTime.map { " at \($0)" } ?? " all day"
        return "\(title), \(day)\(time)"
    }
}

private struct WeekEventRef: Identifiable {
    let id: String
    let eventId: String
    let occurrenceDate: String
}

struct WeekCalendarItem: Identifiable {
    enum Kind: Equatable { case event, deadline, homework, family }

    let id: String
    let title: String
    let dateKey: String
    let startMinute: Int?
    let endMinute: Int?
    let kind: Kind
    let subtitle: String?
    let kidID: String?
    let category: String?
    let isDone: Bool
    let isRecurring: Bool
    let familyEventID: String?
    let occurrenceDate: String?

    var isTimed: Bool { startMinute != nil && endMinute != nil }
    var displayTime: String? {
        guard let startMinute else { return nil }
        return WeekCalendarMath.timeString(for: startMinute)
    }
}

enum WeekCalendarData {
    static func items(
        events: [CalendarEvent],
        familyEvents: [FamilyEvent],
        homework: [HomeworkItem]
    ) -> [WeekCalendarItem] {
        events.compactMap(calendarItem(from:))
            + familyEvents.flatMap(familyItems(from:))
            + homework.map(homeworkItem(from:))
    }

    static func itemsByDay(
        events: [CalendarEvent],
        familyEvents: [FamilyEvent],
        homework: [HomeworkItem]
    ) -> [String: [WeekCalendarItem]] {
        Dictionary(
            grouping: items(events: events, familyEvents: familyEvents, homework: homework),
            by: \WeekCalendarItem.dateKey
        )
    }

    private static func calendarItem(from event: CalendarEvent) -> WeekCalendarItem? {
        let raw = event.start ?? ""
        let allDay = (event.allDay ?? false) || raw.count <= 10
        let kind: WeekCalendarItem.Kind = (event.isDeadline ?? false) || event.type == "deadline" ? .deadline : .event
        guard !raw.isEmpty else { return nil }
        if allDay {
            return WeekCalendarItem(
                id: "ev-\(event.id)", title: event.title, dateKey: String(raw.prefix(10)),
                startMinute: nil, endMinute: nil, kind: kind, subtitle: event.feedLabel ?? event.location,
                kidID: event.kidId, category: nil, isDone: false, isRecurring: false,
                familyEventID: nil, occurrenceDate: nil
            )
        }
        guard let startDate = Agenda.parseISO(raw) else { return nil }
        let dateKey = DateFmt.ymd.string(from: startDate)
        let startMinute = minute(from: startDate)
        let endMinute = event.end.flatMap { Agenda.parseISO($0) }.map { endDate in
            let endKey = DateFmt.ymd.string(from: endDate)
            return endKey == dateKey ? max(startMinute + 30, minute(from: endDate)) : 1440
        } ?? startMinute + 60
        return WeekCalendarItem(
            id: "ev-\(event.id)", title: event.title, dateKey: dateKey,
            startMinute: startMinute, endMinute: min(1440, endMinute), kind: kind,
            subtitle: event.feedLabel ?? event.location, kidID: event.kidId, category: nil,
            isDone: false, isRecurring: false, familyEventID: nil, occurrenceDate: nil
        )
    }

    private static func familyItems(from event: FamilyEvent) -> [WeekCalendarItem] {
        let startMinute = event.time.flatMap(parseMinute)
        let endMinute = startMinute.map { start in
            event.endTime.flatMap(parseMinute).map { max(start + 30, $0) } ?? start + 60
        }
        var result = [familyItem(event, dateKey: event.date, startMinute: startMinute, endMinute: endMinute)]
        guard let endDate = event.endDate, endDate > event.date,
              let startDate = DateFmt.ymd.date(from: event.date),
              let finalDate = DateFmt.ymd.date(from: endDate) else { return result }
        var date = startDate
        for _ in 0..<120 {
            guard let next = Calendar.current.date(byAdding: .day, value: 1, to: date), next <= finalDate else { break }
            date = next
            result.append(familyItem(event, dateKey: DateFmt.ymd.string(from: date), startMinute: nil, endMinute: nil))
        }
        return result
    }

    private static func familyItem(_ event: FamilyEvent, dateKey: String, startMinute: Int?, endMinute: Int?) -> WeekCalendarItem {
        WeekCalendarItem(
            id: "fe-\(event.id)-\(dateKey)", title: event.title, dateKey: dateKey,
            startMinute: startMinute, endMinute: endMinute, kind: .family,
            subtitle: event.notes, kidID: event.kidId, category: event.category,
            isDone: false, isRecurring: event.isRecurring, familyEventID: event.id,
            occurrenceDate: dateKey
        )
    }

    private static func homeworkItem(from homework: HomeworkItem) -> WeekCalendarItem {
        // Homework deadlines stay in the untimed/all-day band rather than
        // receiving fake start times on the hour grid.
        WeekCalendarItem(
            id: "hw-\(homework.id)", title: homework.title, dateKey: homework.dueDate,
            startMinute: nil, endMinute: nil, kind: .homework,
            subtitle: homework.subject ?? "Homework", kidID: homework.kidId, category: nil,
            isDone: homework.isDone, isRecurring: false, familyEventID: nil, occurrenceDate: nil
        )
    }

    private static func parseMinute(_ value: String) -> Int? {
        guard let date = EventFmt.hm.date(from: value) else { return nil }
        return minute(from: date)
    }

    private static func minute(from date: Date) -> Int {
        let calendar = Calendar.current
        return calendar.component(.hour, from: date) * 60 + calendar.component(.minute, from: date)
    }
}

struct WeekTimedInterval: Identifiable, Equatable {
    let id: String
    let startMinute: Int
    let endMinute: Int
}

struct WeekEventPlacement: Equatable {
    let column: Int
    let columnCount: Int
}

struct WeekCalendarSlot: Equatable {
    let date: Date
    let minute: Int
}

enum WeekCalendarMath {
    static let initialHour = 8
    /// The grid always keeps the hours to midnight reachable (PR #52), but
    /// opens at 8 AM, or earlier when the week has an earlier event.
    static func firstVisibleHour(startMinutes: [Int]) -> Int {
        let earliest = startMinutes.min().map { max(0, min(23, $0 / 60)) } ?? initialHour
        return min(initialHour, earliest)
    }

    /// Row height that fits `firstHour` through midnight in `visibleHeight`,
    /// never smaller than `minimum` and never taller than 88pt.
    static func fittedHourHeight(visibleHeight: CGFloat, firstHour: Int, minimum: CGFloat) -> CGFloat {
        let hours = CGFloat(max(1, 24 - firstHour))
        guard visibleHeight > 0 else { return minimum }
        return min(88, max(minimum, (visibleHeight / hours).rounded(.down)))
    }


    static func monday(containing date: Date, calendar: Calendar = .current) -> Date {
        let local = calendar.startOfDay(for: date)
        let weekday = calendar.component(.weekday, from: local)
        let daysSinceMonday = (weekday + 5) % 7
        return calendar.date(byAdding: .day, value: -daysSinceMonday, to: local) ?? local
    }

    static func weekDates(startingAt monday: Date, calendar: Calendar = .current) -> [Date] {
        (0..<7).compactMap { calendar.date(byAdding: .day, value: $0, to: calendar.startOfDay(for: monday)) }
    }

    static func offset(for minute: Int, hourHeight: CGFloat) -> CGFloat {
        CGFloat(max(0, min(1440, minute))) / 60 * hourHeight
    }

    static func minute(for offset: CGFloat, hourHeight: CGFloat, snap: Int = 30) -> Int {
        let raw = max(0, min(1439, offset / hourHeight * 60))
        let snapped = Int((raw / CGFloat(snap)).rounded()) * snap
        return min(1430, max(0, snapped))
    }

    static func selectedSlot(
        date: Date,
        offset: CGFloat,
        hourHeight: CGFloat,
        snap: Int = 30,
        calendar: Calendar = .current
    ) -> WeekCalendarSlot {
        let minute = self.minute(for: offset, hourHeight: hourHeight, snap: snap)
        let day = calendar.startOfDay(for: date)
        let selectedDate = calendar.date(byAdding: .minute, value: minute, to: day) ?? day
        return WeekCalendarSlot(date: selectedDate, minute: minute)
    }

    static func durationHeight(start: Int, end: Int, hourHeight: CGFloat) -> CGFloat {
        CGFloat(max(30, min(1440, end) - max(0, start))) / 60 * hourHeight
    }

    static func timeString(for minute: Int) -> String {
        let hour = max(0, min(23, minute / 60))
        let minutePart = max(0, min(59, minute % 60))
        return String(format: "%02d:%02d", hour, minutePart)
    }

    static func hourLabel(_ hour: Int) -> String {
        let h = hour == 0 ? 12 : (hour > 12 ? hour - 12 : hour)
        return "\(h)\(hour < 12 ? "a" : "p")"
    }

    static func placements(for intervals: [WeekTimedInterval]) -> [String: WeekEventPlacement] {
        let valid = intervals.filter { $0.endMinute > $0.startMinute }
        var result: [String: WeekEventPlacement] = [:]
        var remaining = Set(valid.map(\.id))

        while let firstID = remaining.first,
              let firstIndex = valid.firstIndex(where: { $0.id == firstID }) {
            var component = [firstIndex]
            remaining.remove(firstID)
            var cursor = 0
            while cursor < component.count {
                for candidate in valid.indices where remaining.contains(valid[candidate].id) {
                    if component.contains(where: { overlaps(valid[$0], valid[candidate]) }) {
                        component.append(candidate)
                        remaining.remove(valid[candidate].id)
                    }
                }
                cursor += 1
            }

            let sorted = component.map { valid[$0] }.sorted {
                ($0.startMinute, $0.endMinute, $0.id) < ($1.startMinute, $1.endMinute, $1.id)
            }
            var columns: [[WeekTimedInterval]] = []
            for interval in sorted {
                var column = 0
                while column < columns.count && columns[column].contains(where: { overlaps($0, interval) }) {
                    column += 1
                }
                if column == columns.count { columns.append([]) }
                columns[column].append(interval)
            }
            for interval in sorted {
                let column = columns.firstIndex(where: { $0.contains(interval) }) ?? 0
                result[interval.id] = WeekEventPlacement(column: column, columnCount: columns.count)
            }
        }
        return result
    }

    private static func overlaps(_ lhs: WeekTimedInterval, _ rhs: WeekTimedInterval) -> Bool {
        lhs.startMinute < rhs.endMinute && rhs.startMinute < lhs.endMinute
    }
}
