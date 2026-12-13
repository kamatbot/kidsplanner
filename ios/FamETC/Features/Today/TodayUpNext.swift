import SwiftUI

/// Today's upcoming plans list (School Day). Shows today's school-feed and
/// family events in chronological order, with location, owner, source, and
/// confirmed pickup driver. Tapping opens event detail or jumps to Calendar Day view.
struct TodayUpNext: View {
    @Environment(AppStore.self) private var store
    @State private var eventRef: TodayEventRef?
    @State private var schoolDetail: AgendaItem?
    var kidID: String? = nil
    var onAddEvent: (() -> Void)? = nil
    var onOpenFullDay: (() -> Void)? = nil

    private static let time24: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        return formatter
    }()

    private var todaysItems: [AgendaItem] {
        let now = Date()
        let today = Agenda.todayKey()
        let nowMinute = Calendar.current.component(.hour, from: now) * 60 + Calendar.current.component(.minute, from: now)
        return Agenda.items(on: today, events: store.visibleEvents, familyEvents: store.visibleFamilyEvents, homework: [])
            .filter { item in
                guard item.kind != .homework else { return false }
                guard kidID == nil || item.kidId == nil || item.kidId == kidID else { return false }
                // Today's timed events stay listed until they end; all-day events stay all day.
                guard item.time != nil else { return true }
                return endMinute(item) > nowMinute
            }
    }

    var body: some View {
        let items = todaysItems
        VStack(alignment: .leading, spacing: Space.md) {
            HStack(alignment: .firstTextBaseline, spacing: Space.sm) {
                Text("Today's plan")
                    .font(Typography.sectionTitle)
                    .foregroundStyle(Palette.sdInk)
                    .accessibilityAddTraits(.isHeader)
                Spacer(minLength: Space.sm)
                if let onAddEvent {
                    Button {
                        Haptics.selection()
                        onAddEvent()
                    } label: {
                        Label("Add", systemImage: "plus")
                            .font(Typography.label.weight(.semibold))
                            .foregroundStyle(Palette.sdAction)
                            .frame(minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("today.upnext.add")
                }
                Button {
                    Haptics.selection()
                    openFullDay()
                } label: {
                    HStack(spacing: 4) {
                        Text("Full day")
                        Image(systemName: "calendar")
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdAction)
                    .frame(minHeight: 44)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityIdentifier("today.upnext.fullDay")
            }

            if items.isEmpty {
                Card(padding: Space.lg) {
                    HStack(spacing: Space.md) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(store.isLoadingCalendar ? "Loading today's plan…" : "No more plans today")
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.sdInk)
                            Text("Open Calendar to see the full day or add an event.")
                                .font(Typography.caption)
                                .foregroundStyle(Palette.sdMuted)
                        }
                        Spacer(minLength: Space.sm)
                        Button("Full day") {
                            Haptics.selection()
                            openFullDay()
                        }
                        .font(Typography.label.weight(.semibold))
                        .foregroundStyle(Palette.sdAction)
                        .frame(minHeight: 44)
                    }
                }
            } else {
                VStack(spacing: Space.sm) {
                    ForEach(items) { item in
                        row(item)
                    }
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("today.upnext")
        .sheet(item: $eventRef) { EventDetailSheet(eventId: $0.eventID, occurrenceDate: $0.occurrenceDate) }
        .sheet(item: $schoolDetail) { SchoolAgendaDetail(item: $0) }
    }

    private func openFullDay() {
        if let onOpenFullDay {
            onOpenFullDay()
            return
        }
        store.pendingCalendarDayKey = Agenda.todayKey()
        store.pendingCalendarMode = .day
        store.pendingTab = .calendar
    }

    private func row(_ item: AgendaItem) -> some View {
        let tint = Agenda.kidColor(item.kidId, kids: store.kids) ?? Palette.sdViolet
        let meta = metadataText(for: item)
        return Button {
            Haptics.selection()
            open(item)
        } label: {
            HStack(spacing: Space.md) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.time ?? "All day")
                        .font(Typography.label.weight(.semibold))
                        .monospacedDigit()
                        .foregroundStyle(Palette.sdPlanInk)
                }
                .frame(width: 72, alignment: .leading)
                .padding(.vertical, 6)
                .padding(.horizontal, 8)
                .background(Palette.sdPlanSoft, in: RoundedRectangle(cornerRadius: Radius.chip, style: .continuous))

                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(item.title)
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.sdInk)
                            .lineLimit(2)
                        if let prev = item.previousStart, !prev.isEmpty {
                            Text("Moved")
                                .font(Typography.caption.weight(.bold))
                                .foregroundStyle(Palette.sdAmberInk)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(Palette.sdAmberSoft, in: Capsule())
                        }
                    }
                    if !meta.isEmpty {
                        Text(meta)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                            .lineLimit(2)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if let kid = kid(for: item) {
                    KidProfileAvatar(kid: kid, size: 28)
                } else {
                    Circle()
                        .fill(tint.opacity(0.16))
                        .frame(width: 28, height: 28)
                        .overlay {
                            Image(systemName: "house.fill")
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(tint)
                        }
                        .accessibilityHidden(true)
                }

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
        .accessibilityLabel("\(item.title), \(spokenOwner(item)), \(timeRange(item))\(meta.isEmpty ? "" : ", \(meta)")")
        .accessibilityHint("Opens the event")
        .accessibilityIdentifier("today.upnext.\(item.id)")
    }

    private func metadataText(for item: AgendaItem) -> String {
        var parts: [String] = []
        let owner = spokenOwner(item)
        parts.append(owner)
        if let location = locationText(for: item) {
            parts.append(location)
        }
        if let driver = driverName(item) {
            parts.append("Driving: \(driver)")
        } else if let source = item.sourceLabel, !source.isEmpty {
            parts.append(source)
        }
        return parts.joined(separator: " · ")
    }

    private func locationText(for item: AgendaItem) -> String? {
        if let loc = item.familyEvent?.location?.trimmingCharacters(in: .whitespacesAndNewlines), !loc.isEmpty {
            return loc
        }
        if item.familyEvent == nil,
           let place = item.subtitle?.trimmingCharacters(in: .whitespacesAndNewlines),
           !place.isEmpty, place != item.sourceLabel {
            return place
        }
        return nil
    }

    private func kid(for item: AgendaItem) -> Kid? {
        guard let id = item.kidId else { return nil }
        return store.kids.first { $0.id == id }
    }

    private func spokenOwner(_ item: AgendaItem) -> String {
        Agenda.kidName(item.kidId, kids: store.kids) ?? "Family"
    }

    private func driverName(_ item: AgendaItem) -> String? {
        guard let ev = item.familyEvent else { return nil }
        if ev.driverMemberId == store.me?.id { return "You" }
        let name = ev.driverName ?? store.family?.parents?.first(where: { $0.id == ev.driverMemberId })?.name?.components(separatedBy: " ").first
        return (name?.isEmpty == false) ? name : nil
    }

    private func timeRange(_ item: AgendaItem) -> String {
        guard let start = item.time else { return "All day" }
        if let end = item.familyEvent?.endTime, let date = Self.time24.date(from: end) {
            return "\(start)–\(Agenda.displayTime(date))"
        }
        if let source = store.visibleEvents.first(where: { "ev-\($0.id)" == item.id }),
           let raw = source.end, let end = Agenda.parseISO(raw), DateFmt.ymd.string(from: end) == item.dayKey {
            return "\(start)–\(Agenda.displayTime(end))"
        }
        return start
    }

    private func endMinute(_ item: AgendaItem) -> Int {
        let start = minute(item.sortKey)
        if let end = item.familyEvent?.endTime { return max(start + 15, minute(end)) }
        if let source = store.visibleEvents.first(where: { "ev-\($0.id)" == item.id }),
           let raw = source.end, let end = Agenda.parseISO(raw) {
            if DateFmt.ymd.string(from: end) > item.dayKey { return 24 * 60 }
            return max(start + 15, Calendar.current.component(.hour, from: end) * 60 + Calendar.current.component(.minute, from: end))
        }
        return start + 60
    }

    private func minute(_ value: String) -> Int {
        let parts = value.split(separator: ":").compactMap { Int($0) }
        return parts.count == 2 ? parts[0] * 60 + parts[1] : 0
    }

    private func open(_ item: AgendaItem) {
        if let event = item.familyEvent {
            eventRef = TodayEventRef(eventID: event.id, occurrenceDate: item.dayKey)
        } else {
            schoolDetail = item
        }
    }
}

/// Kept for source compatibility with any remaining callers.
struct TodayTonightCard: View {
    @Environment(AppStore.self) private var store
    let onOpenMeals: () -> Void

    private var dinner: MenuEntry? {
        store.meals?.menu.first { $0.date == Agenda.todayKey() && ($0.slot ?? "dinner") == "dinner" }
    }

    var body: some View {
        Button(action: onOpenMeals) {
            HStack(spacing: Space.md) {
                Image(systemName: "fork.knife")
                    .font(.system(size: 22, weight: .semibold))
                    .foregroundStyle(Palette.sdAmberInk)
                    .frame(width: 56, height: 56)
                    .background(Palette.sdAmberSoft, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Tonight")
                        .font(Typography.sectionTitle)
                        .foregroundStyle(Palette.sdInk)
                    Text(dinner?.title ?? "Dinner not planned · Plan tonight")
                        .font(Typography.body)
                        .foregroundStyle(Palette.sdMuted)
                        .lineLimit(2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Image(systemName: "chevron.right")
                    .font(.system(size: 15, weight: .bold))
                    .foregroundStyle(Palette.sdAction)
                    .frame(width: 44, height: 44)
                    .background(Palette.sdWash, in: Circle())
                    .accessibilityHidden(true)
            }
            .padding(Space.md)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.card, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: Radius.card, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
            .contentShape(Rectangle())
        }
        .buttonStyle(PressableStyle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel(dinner.map { "Tonight: \($0.title)" } ?? "Tonight: dinner not planned")
        .accessibilityHint("Opens Meals")
        .accessibilityIdentifier("today.tonight")
    }
}

struct TodayEventRef: Identifiable {
    let eventID: String
    let occurrenceDate: String
    var id: String { eventID + occurrenceDate }
}

/// Read-only detail for a school-feed event (family events open the editable
/// EventDetailSheet instead).
struct SchoolAgendaDetail: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let item: AgendaItem

    var body: some View {
        NavigationStack {
            List {
                Text(item.title).font(Typography.title)
                Text(item.time ?? "All day")
                if let subtitle = item.subtitle, !subtitle.isEmpty {
                    HStack {
                        Text("Details").foregroundStyle(Palette.textSecond)
                        Spacer()
                        Text(subtitle).foregroundStyle(Palette.text)
                    }
                }
                if let source = item.sourceLabel, !source.isEmpty {
                    HStack {
                        Text("Source").foregroundStyle(Palette.textSecond)
                        Spacer()
                        Text(source).foregroundStyle(Palette.text)
                    }
                }
                if let prev = item.previousStart, !prev.isEmpty {
                    HStack {
                        Text("Status").foregroundStyle(Palette.textSecond)
                        Spacer()
                        Text("Moved · was \(Agenda.displayMoved(prev))")
                            .font(Typography.caption.weight(.bold))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .background(Palette.sdAmberSoft, in: Capsule())
                            .foregroundStyle(Palette.sdAmberInk)
                            .accessibilityLabel("Moved, was \(Agenda.displayMoved(prev))")
                    }
                }
                Button {
                    store.pendingCalendarDayKey = item.dayKey
                    store.pendingCalendarMode = .day
                    store.pendingTab = .calendar
                    dismiss()
                } label: {
                    Label("Open day in Calendar", systemImage: "calendar")
                        .frame(minHeight: 44)
                }
            }
            .navigationTitle("Calendar event")
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
    }
}
