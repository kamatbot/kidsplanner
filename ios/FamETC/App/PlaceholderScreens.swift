import Foundation
import SwiftUI

// TodayScreen    → Features/Today/TodayView.swift
// ChatScreen     → Features/Chat/ChatView.swift
// CalendarScreen → Features/Calendar/CalendarView.swift
// SchoolScreen   → Features/School/SchoolScreen.swift

enum HomeworkDueBucket: String, CaseIterable, Equatable {
    case overdue
    case today
    case tomorrow
    case upcoming
    case completed

    var title: String {
        switch self {
        case .overdue: return "Overdue"
        case .today: return "Today"
        case .tomorrow: return "Tomorrow"
        case .upcoming: return "Upcoming"
        case .completed: return "Completed"
        }
    }
}

struct HomeworkSectionGroup: Equatable {
    let bucket: HomeworkDueBucket
    let items: [HomeworkItem]

    static func == (lhs: HomeworkSectionGroup, rhs: HomeworkSectionGroup) -> Bool {
        lhs.bucket == rhs.bucket && lhs.items.map(\.id) == rhs.items.map(\.id)
    }
}

enum HomeworkGrouping {
    static func bucket(for item: HomeworkItem, todayKey: String = Agenda.todayKey(), tomorrowKey: String = Agenda.dayKey(offset: 1)) -> HomeworkDueBucket {
        if item.isDone { return .completed }
        if item.dueDate < todayKey { return .overdue }
        if item.dueDate == todayKey { return .today }
        if item.dueDate == tomorrowKey { return .tomorrow }
        return .upcoming
    }

    static func sections(
        from items: [HomeworkItem],
        showCompleted: Bool,
        todayKey: String = Agenda.todayKey(),
        tomorrowKey: String = Agenda.dayKey(offset: 1)
    ) -> [HomeworkSectionGroup] {
        let filtered = items.filter { $0.isDone == showCompleted }
        let sorted = filtered.sorted { lhs, rhs in
            if lhs.dueDate != rhs.dueDate { return lhs.dueDate < rhs.dueDate }
            if (lhs.dueTime ?? "23:59") != (rhs.dueTime ?? "23:59") {
                return (lhs.dueTime ?? "23:59") < (rhs.dueTime ?? "23:59")
            }
            let titleOrder = lhs.title.localizedCaseInsensitiveCompare(rhs.title)
            if titleOrder != .orderedSame { return titleOrder == .orderedAscending }
            return lhs.id < rhs.id
        }
        if showCompleted {
            return sorted.isEmpty ? [] : [HomeworkSectionGroup(bucket: .completed, items: sorted)]
        }
        let buckets: [HomeworkDueBucket] = [.overdue, .today, .tomorrow, .upcoming]
        return buckets.compactMap { b in
            let matches = sorted.filter { bucket(for: $0, todayKey: todayKey, tomorrowKey: tomorrowKey) == b }
            return matches.isEmpty ? nil : HomeworkSectionGroup(bucket: b, items: matches)
        }
    }
}

struct HomeworkScreen: View {
    @Environment(AppStore.self) private var store
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @State private var selectedKidID: String?
    @State private var showCompleted = false
    @State private var selectedHomeworkID: String?
    @State private var compactHomeworkSelection: HomeworkSheetSelection?
    @State private var showAddHomework = false
    /// Preserves per-assignment step drafts across model refreshes and filter changes.
    @State private var checklistDrafts: [String: String] = [:]
    /// Per-assignment inline error + retry closure when a mutation fails.
    @State private var mutationErrors: [String: HomeworkMutationFailure] = [:]

    private struct HomeworkMutationFailure: Identifiable {
        let id = UUID()
        let message: String
        let retry: () -> Void
    }

    private var activeKidID: String? {
        guard store.isParent, let selectedKidID else { return nil }
        return store.kids.contains(where: { $0.id == selectedKidID }) ? selectedKidID : nil
    }

    private var selectedKidName: String? {
        guard let activeKidID else { return nil }
        return store.kids.first(where: { $0.id == activeKidID })?.name
    }

    /// Kid sessions are already scoped by the server. Parents can narrow the
    /// family list while unassigned family homework remains visible.
    private var visibleHomework: [HomeworkItem] {
        guard let activeKidID else { return store.homework }
        return store.homework.filter { $0.kidId == nil || $0.kidId == activeKidID }
    }

    private var sections: [HomeworkSectionGroup] {
        HomeworkGrouping.sections(from: visibleHomework, showCompleted: showCompleted)
    }

    private var orderedHomework: [HomeworkItem] {
        sections.flatMap(\.items)
    }

    private var openCount: Int {
        visibleHomework.filter { !$0.isDone }.count
    }

    private var completedCount: Int {
        visibleHomework.filter(\.isDone).count
    }

    private var selectedHomework: HomeworkItem? {
        guard let selectedHomeworkID else { return nil }
        return store.homework.first { $0.id == selectedHomeworkID }
    }

    var body: some View {
        GeometryReader { proxy in
            ZStack {
                ScreenBackground(glow: true)
                if canUseRegularWorkspace(availableWidth: proxy.size.width) {
                    regularWorkspace
                } else {
                    compactWorkspace
                }
            }
        }
        .onAppear {
            consumePendingKid()
            reconcileSelection()
        }
        .onChange(of: store.pendingHomeworkKidID) { _, _ in consumePendingKid() }
        .onChange(of: orderedHomework.map(\.id)) { _, _ in reconcileSelection() }
        .onChange(of: store.kids.map(\.id)) { _, kidIDs in
            guard let selectedKidID, !kidIDs.contains(selectedKidID) else { return }
            self.selectedKidID = nil
        }
        .onChange(of: store.me?.id) { _, _ in
            mutationErrors = [:]
            checklistDrafts = [:]
            selectedKidID = nil
            showCompleted = false
        }
        .sheet(isPresented: $showAddHomework) {
            AddHomeworkSheet(defaultKidID: activeKidID)
        }
        .sheet(item: $compactHomeworkSelection) { selection in
            HomeworkAssignmentDetailSheet(
                homeworkID: selection.id,
                draftStep: draftBinding(for: selection.id),
                onScheduledStudyTime: { draft in
                    store.pendingEventDraftFromChat = draft
                    store.pendingCalendarDayKey = draft.date ?? Agenda.todayKey()
                    store.pendingTab = .calendar
                },
                onSharedToChat: {
                    store.pendingTab = .chat
                }
            )
        }
    }

    private var regularWorkspace: some View {
        VStack(alignment: .leading, spacing: 0) {
            header
                .padding(.horizontal, Space.xxl)
                .padding(.vertical, Space.xl)
            Divider().overlay(Palette.sdRule)
            GeometryReader { proxy in
                HStack(spacing: 0) {
                    homeworkQueue.frame(width: queueWidth(for: proxy.size.width))
                    Divider().overlay(Palette.sdRule)
                    detailPane.frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
        }
    }

    private var compactWorkspace: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: Space.lg) {
                header
                filterBar
                listHeading
                homeworkLoadNotice
                if sections.isEmpty {
                    if store.isLoadingHomework && store.homework.isEmpty {
                        HomeworkLoadingState()
                    } else if store.homeworkError == nil || !store.homework.isEmpty {
                        HomeworkEmptyState(
                            isParent: store.isParent,
                            selectedKidName: selectedKidName,
                            showCompleted: showCompleted,
                            hasAnyHomework: !store.homework.isEmpty
                        )
                    }
                } else {
                    LazyVStack(alignment: .leading, spacing: Space.sm) {
                        ForEach(sections, id: \.bucket) { section in
                            sectionHeader(section)
                            ForEach(section.items) { item in
                                VStack(alignment: .leading, spacing: Space.xs) {
                                    HomeworkCompactRow(
                                        item: item,
                                        kidName: kidName(for: item),
                                        kid: kid(for: item),
                                        canMutate: store.canChangeHomeworkProgress(item),
                                        isMutating: store.homeworkMutationIDs.contains(item.id),
                                        onOpen: {
                                            Haptics.selection()
                                            compactHomeworkSelection = HomeworkSheetSelection(
                                                id: item.id,
                                                kidName: kidName(for: item)
                                            )
                                        },
                                        onToggle: store.canChangeHomeworkProgress(item) ? { setCompletion(for: item) } : nil
                                    )
                                    if let failure = mutationErrors[item.id] {
                                        inlineMutationError(failure)
                                    }
                                }
                            }
                        }
                    }
                }
            }
            .padding(Space.lg)
            .frame(maxWidth: 760, alignment: .leading)
            .frame(maxWidth: .infinity, alignment: .center)
        }
        .contentMargins(.bottom, Layout.bottomNavigationClearance, for: .scrollContent)
        .scrollIndicators(.hidden)
        .refreshable { await store.refreshDashboard() }
    }

    private var homeworkQueue: some View {
        VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: Space.md) {
                filterBar
                listHeading
            }
            .padding(Space.lg)
            Divider().overlay(Palette.sdRule)
            ScrollView {
                VStack(spacing: 0) {
                    homeworkLoadNotice
                        .padding(.horizontal, Space.lg)
                        .padding(.top, Space.md)
                    if sections.isEmpty {
                        if store.isLoadingHomework && store.homework.isEmpty {
                            HomeworkLoadingState().padding(Space.lg)
                        } else if store.homeworkError == nil || !store.homework.isEmpty {
                            HomeworkEmptyState(
                                isParent: store.isParent,
                                selectedKidName: selectedKidName,
                                showCompleted: showCompleted,
                                hasAnyHomework: !store.homework.isEmpty,
                                usesCard: false
                            )
                            .padding(Space.lg)
                        }
                    } else {
                        LazyVStack(alignment: .leading, spacing: 0) {
                            ForEach(sections, id: \.bucket) { section in
                                sectionHeader(section)
                                    .padding(.horizontal, Space.lg)
                                    .padding(.top, Space.md)
                                    .padding(.bottom, Space.xs)
                                ForEach(section.items) { item in
                                    VStack(alignment: .leading, spacing: Space.xs) {
                                        HomeworkQueueRow(
                                            item: item,
                                            kidName: kidName(for: item),
                                            kid: kid(for: item),
                                            canMutate: store.canChangeHomeworkProgress(item),
                                            isSelected: selectedHomeworkID == item.id,
                                            isMutating: store.homeworkMutationIDs.contains(item.id),
                                            onSelect: {
                                                Haptics.selection()
                                                selectedHomeworkID = item.id
                                            },
                                            onToggle: store.canChangeHomeworkProgress(item) ? { setCompletion(for: item) } : nil
                                        )
                                        if let failure = mutationErrors[item.id] {
                                            inlineMutationError(failure)
                                                .padding(.horizontal, Space.lg)
                                        }
                                    }
                                }
                            }
                        }
                        .padding(.vertical, Space.sm)
                    }
                }
            }
            .scrollIndicators(.hidden)
            .refreshable { await store.refreshDashboard() }
        }
        .background(Palette.sdCard.opacity(0.65))
    }

    @ViewBuilder
    private var detailPane: some View {
        if let item = selectedHomework {
            HomeworkAssignmentDetail(
                item: item,
                kidName: kidName(for: item),
                draftStep: draftBinding(for: item.id),
                onScheduledStudyTime: { draft in
                    store.pendingEventDraftFromChat = draft
                    store.pendingCalendarDayKey = draft.date ?? Agenda.todayKey()
                    store.pendingTab = .calendar
                },
                onSharedToChat: {
                    store.pendingTab = .chat
                }
            )
            .id(item.id)
        } else if store.isLoadingHomework && store.homework.isEmpty {
            HomeworkLoadingState().frame(maxWidth: .infinity, maxHeight: .infinity)
        } else {
            HomeworkDetailEmptyState().frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    private var header: some View {
        HStack(alignment: .center, spacing: Space.md) {
            VStack(alignment: .leading, spacing: Space.xs) {
                Text("Homework")
                    .font(Typography.largeTitle)
                    .foregroundStyle(Palette.sdInk)
                    .accessibilityAddTraits(.isHeader)
                Text(store.isParent
                     ? "Track due dates and help plan the next step."
                     : "Work through one step at a time.")
                    .font(Typography.body)
                    .foregroundStyle(Palette.sdMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .layoutPriority(1)
            Spacer(minLength: Space.sm)
            Button {
                Haptics.selection()
                showAddHomework = true
            } label: {
                Label("Add", systemImage: "plus")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdAction)
                    .padding(.horizontal, Space.md)
                    .frame(minHeight: 44)
                    .background(Palette.sdWash, in: Capsule())
            }
            .buttonStyle(PressableStyle())
            .accessibilityLabel("Add homework")
            .accessibilityIdentifier("homework.add")
        }
    }

    private var filterBar: some View {
        ScrollView(.horizontal) {
            HStack(spacing: Space.sm) {
                if store.isParent, !store.kids.isEmpty {
                    HomeworkFilterChip(title: "Everyone", isSelected: selectedKidID == nil) {
                        Haptics.selection()
                        selectedKidID = nil
                    }
                    ForEach(store.kids) { kid in
                        HomeworkFilterChip(title: kid.name, isSelected: selectedKidID == kid.id, kid: kid) {
                            Haptics.selection()
                            selectedKidID = kid.id
                        }
                    }
                }
                Button {
                    Haptics.selection()
                    showCompleted.toggle()
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: showCompleted ? "checkmark.circle.fill" : "checkmark.circle")
                            .font(.system(size: 13, weight: .semibold))
                        Text(showCompleted ? "Completed (\(completedCount))" : "Completed")
                    }
                    .font(Typography.label.weight(.semibold))
                    .foregroundStyle(showCompleted ? Palette.sdOnViolet : Palette.sdMuted)
                    .padding(.horizontal, Space.md)
                    .frame(minHeight: 44)
                    .background(showCompleted ? Palette.sdViolet : Palette.sdCard, in: Capsule())
                    .overlay(Capsule().strokeBorder(showCompleted ? Color.clear : Palette.sdRule, lineWidth: 1))
                }
                .buttonStyle(PressableStyle(scale: 0.98))
                .accessibilityLabel(showCompleted ? "Showing completed homework" : "Show completed homework")
                .accessibilityAddTraits(showCompleted ? .isSelected : [])
                .accessibilityIdentifier("homework.filter.completed")
            }
            .padding(.vertical, 1)
        }
        .scrollIndicators(.hidden)
    }

    private func sectionHeader(_ section: HomeworkSectionGroup) -> some View {
        HStack(spacing: Space.sm) {
            Text(section.bucket.title)
                .font(Theme.display(19, weight: .bold, relativeTo: .title3))
                .foregroundStyle(section.bucket == .overdue ? Palette.frDanger : Palette.sdInk)
                .accessibilityAddTraits(.isHeader)
            Text("\(section.items.count)")
                .font(Typography.caption.weight(.bold))
                .monospacedDigit()
                .foregroundStyle(section.bucket == .overdue ? Palette.frDanger : Palette.sdMuted)
                .padding(.horizontal, 8)
                .padding(.vertical, 2)
                .background(section.bucket == .overdue ? Palette.frDangerSoft : Palette.sdCard2, in: Capsule())
        }
        .padding(.top, Space.xs)
    }

    private var listHeading: some View {
        let layout = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
            : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: Space.sm))
        return layout {
            Text(showCompleted ? "Finished work" : (store.isParent ? "Open assignments" : "Your list"))
                .font(Typography.sectionTitle)
                .foregroundStyle(Palette.sdInk)
                .accessibilityAddTraits(.isHeader)
            if !dynamicTypeSize.isAccessibilitySize {
                Spacer(minLength: Space.sm)
            }
            Text(showCompleted
                 ? "\(completedCount) completed"
                 : "\(openCount) open")
                .font(Typography.caption.weight(.semibold))
                .monospacedDigit()
                .foregroundStyle(Palette.sdMuted)
        }
    }

    @ViewBuilder
    private var homeworkLoadNotice: some View {
        if let error = store.homeworkError {
            HomeworkLoadNotice(
                error: error,
                hasCachedHomework: !store.homework.isEmpty,
                isRetrying: store.isLoadingHomework,
                onRetry: { Task { await store.loadCalendarAndHomework(force: true) } }
            )
        } else if store.isLoadingHomework && !store.homework.isEmpty {
            HomeworkUpdatingNotice()
        }
    }

    private func inlineMutationError(_ failure: HomeworkMutationFailure) -> some View {
        HStack(spacing: Space.sm) {
            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(Palette.frDanger)
            Text(failure.message)
                .font(Typography.caption)
                .foregroundStyle(Palette.sdInk)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: Space.xs)
            Button("Retry", action: failure.retry)
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.sdAction)
                .frame(minWidth: 44, minHeight: 44)
        }
        .padding(.horizontal, Space.md)
        .background(Palette.frDangerSoft, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
    }

    private func queueWidth(for width: CGFloat) -> CGFloat {
        min(440, max(340, width * 0.38))
    }

    private func canUseRegularWorkspace(availableWidth: CGFloat) -> Bool {
        horizontalSizeClass == .regular
            && !dynamicTypeSize.isAccessibilitySize
            && availableWidth >= 800
    }

    private func consumePendingKid() {
        guard let id = store.pendingHomeworkKidID else { return }
        store.pendingHomeworkKidID = nil
        guard store.isParent, store.kids.contains(where: { $0.id == id }) else { return }
        selectedKidID = id
        selectedHomeworkID = nil
        reconcileSelection()
    }

    private func reconcileSelection() {
        if let selectedHomeworkID, orderedHomework.contains(where: { $0.id == selectedHomeworkID }) { return }
        selectedHomeworkID = orderedHomework.first?.id
    }

    private func draftBinding(for homeworkID: String) -> Binding<String> {
        Binding(
            get: { checklistDrafts[homeworkID] ?? "" },
            set: { checklistDrafts[homeworkID] = String($0.prefix(200)) }
        )
    }

    private func kid(for item: HomeworkItem) -> Kid? {
        guard let kidID = item.kidId else { return nil }
        return store.kids.first { $0.id == kidID }
    }

    private func kidName(for item: HomeworkItem) -> String? {
        guard store.isParent else { return nil }
        guard let kidID = item.kidId else { return "Family" }
        return store.kids.first(where: { $0.id == kidID })?.name ?? "Family"
    }

    private func setCompletion(for item: HomeworkItem) {
        guard store.canChangeHomeworkProgress(item) else { return }
        let targetStatus = item.isDone ? "todo" : "done"
        mutationErrors[item.id] = nil
        if targetStatus == "todo" { Haptics.selection() }
        Task {
            let ok = await store.setHomeworkStatus(item, status: targetStatus)
            if ok {
                if targetStatus == "done" {
                    Haptics.notify(.success)
                }
            } else {
                Haptics.notify(.error)
                mutationErrors[item.id] = HomeworkMutationFailure(
                    message: store.homeworkError ?? "Couldn't update assignment.",
                    retry: { setCompletion(for: item) }
                )
            }
        }
    }
}

private struct HomeworkSheetSelection: Identifiable {
    let id: String
    let kidName: String?
}

struct HomeworkAssignmentDetailSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let homeworkID: String
    var draftStep: Binding<String>? = nil
    var onScheduledStudyTime: ((ChatEventDraft) -> Void)? = nil
    var onSharedToChat: (() -> Void)? = nil
    @State private var localDraftStep = ""

    private var item: HomeworkItem? {
        store.homework.first { $0.id == homeworkID }
    }

    private var kidName: String? {
        guard let item, store.isParent else { return nil }
        guard let kidID = item.kidId else { return "Family" }
        return store.kids.first(where: { $0.id == kidID })?.name ?? "Family"
    }

    private var effectiveDraft: Binding<String> {
        draftStep ?? $localDraftStep
    }

    var body: some View {
        NavigationStack {
            Group {
                if let item {
                    HomeworkAssignmentDetail(
                        item: item,
                        kidName: kidName,
                        draftStep: effectiveDraft,
                        onScheduledStudyTime: { draft in
                            dismiss()
                            onScheduledStudyTime?(draft)
                        },
                        onSharedToChat: {
                            dismiss()
                            onSharedToChat?()
                        }
                    )
                } else {
                    HomeworkDetailEmptyState()
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .navigationTitle("Assignment")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                        .frame(minHeight: 44)
                }
            }
        }
        .presentationDetents([.large])
    }
}

private struct HomeworkFilterChip: View {
    let title: String
    let isSelected: Bool
    var kid: Kid? = nil
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: Space.xs) {
                if let kid { KidProfileAvatar(kid: kid, size: 22) }
                if isSelected { Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)) }
                Text(title).lineLimit(1)
            }
            .font(Typography.label.weight(.semibold))
            .foregroundStyle(isSelected ? Palette.sdAction : Palette.sdMuted)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 44)
            .background(isSelected ? Palette.sdWash : Palette.sdCard, in: Capsule())
            .overlay(Capsule().strokeBorder(isSelected ? Palette.sdViolet : Palette.sdRule, lineWidth: isSelected ? 1.5 : 1))
        }
        .buttonStyle(PressableStyle(scale: 0.98))
        .accessibilityLabel("Show homework for \(title)")
        .accessibilityValue(isSelected ? "Selected" : "Not selected")
    }
}

private struct HomeworkQueueRow: View {
    let item: HomeworkItem
    let kidName: String?
    let kid: Kid?
    let canMutate: Bool
    let isSelected: Bool
    let isMutating: Bool
    let onSelect: () -> Void
    let onToggle: (() -> Void)?

    private var dueState: HomeworkDueState { HomeworkDueState(item: item, todayKey: Agenda.todayKey()) }
    private var checklistSummary: String {
        guard !item.checklistItems.isEmpty else { return "No steps planned" }
        return "\(item.completedChecklistCount) of \(item.checklistItems.count) steps"
    }

    var body: some View {
        HStack(alignment: .top, spacing: Space.sm) {
            if canMutate, let onToggle {
                HomeworkCompletionButton(item: item, isMutating: isMutating, action: onToggle)
            }
            Button(action: onSelect) {
                VStack(alignment: .leading, spacing: Space.xs) {
                    HStack(alignment: .firstTextBaseline, spacing: Space.sm) {
                        Text(item.title)
                            .font(Typography.cardTitle)
                            .foregroundStyle(item.isDone ? Palette.sdMuted : Palette.sdInk)
                            .strikethrough(item.isDone, color: Palette.sdMuted)
                            .fixedSize(horizontal: false, vertical: true)
                        Spacer(minLength: 0)
                        Image(systemName: "chevron.right")
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(isSelected ? Palette.sdAction : Palette.sdSubtle)
                            .accessibilityHidden(true)
                    }
                    Text(HomeworkRowMeta.subtitle(item: item, kidName: kidName, dueState: dueState))
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                        .lineLimit(2)
                    HStack(spacing: Space.sm) {
                        if let kid {
                            KidProfileAvatar(kid: kid, size: 18)
                        }
                        Label(dueState.shortLabel, systemImage: dueState.systemImage)
                            .font(Typography.caption.weight(.semibold))
                            .foregroundStyle(item.isDone ? Palette.sdMuted : dueState.color)
                        HomeworkStatusLabel(status: item.status)
                        Text(checklistSummary)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(HomeworkRowMeta.accessibilityLabel(item: item, kidName: kidName, dueState: dueState))
            .accessibilityValue([HomeworkCopy.status(item.status), checklistSummary].joined(separator: ", "))
            .accessibilityHint("Shows this assignment while keeping the queue available")
            .accessibilityAddTraits(isSelected ? .isSelected : [])
        }
        .padding(.horizontal, Space.lg)
        .padding(.vertical, Space.md)
        .background(isSelected ? Palette.sdWash : Color.clear)
        .overlay(alignment: .leading) {
            Rectangle().fill(isSelected ? Palette.sdViolet : Color.clear).frame(width: 3)
        }
        .opacity(item.isDone ? 0.8 : 1)
    }
}

private struct HomeworkCompactRow: View {
    let item: HomeworkItem
    let kidName: String?
    let kid: Kid?
    let canMutate: Bool
    let isMutating: Bool
    let onOpen: () -> Void
    let onToggle: (() -> Void)?

    private var dueState: HomeworkDueState { HomeworkDueState(item: item, todayKey: Agenda.todayKey()) }
    private var checklistSummary: String {
        guard !item.checklistItems.isEmpty else { return "No steps planned" }
        return "\(item.completedChecklistCount) of \(item.checklistItems.count) steps"
    }

    var body: some View {
        Card(padding: Space.lg) {
            HStack(alignment: .top, spacing: Space.md) {
                if canMutate, let onToggle {
                    HomeworkCompletionButton(item: item, isMutating: isMutating, action: onToggle)
                }
                Button(action: onOpen) {
                    HStack(alignment: .top, spacing: Space.sm) {
                        VStack(alignment: .leading, spacing: Space.xs) {
                            Text(item.title)
                                .font(Typography.cardTitle)
                                .foregroundStyle(item.isDone ? Palette.sdMuted : Palette.sdInk)
                                .strikethrough(item.isDone, color: Palette.sdMuted)
                                .multilineTextAlignment(.leading)
                                .fixedSize(horizontal: false, vertical: true)
                            Text(HomeworkRowMeta.subtitle(item: item, kidName: kidName, dueState: dueState))
                                .font(Typography.caption)
                                .foregroundStyle(Palette.sdMuted)
                                .lineLimit(2)
                            HStack(spacing: Space.sm) {
                                if let kid {
                                    KidProfileAvatar(kid: kid, size: 20)
                                }
                                Label(dueState.shortLabel, systemImage: dueState.systemImage)
                                    .font(Typography.caption.weight(.semibold))
                                    .foregroundStyle(item.isDone ? Palette.sdMuted : dueState.color)
                                HomeworkStatusLabel(status: item.status)
                            }
                            if let nextStep = item.firstIncompleteChecklistItem {
                                Text("Next step: \(nextStep.text)")
                                    .font(Typography.caption.weight(.semibold))
                                    .foregroundStyle(Palette.sdInk)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .multilineTextAlignment(.leading)
                        Image(systemName: "chevron.right")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Palette.sdSubtle)
                            .frame(minHeight: 44)
                            .accessibilityHidden(true)
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityLabel(HomeworkRowMeta.accessibilityLabel(item: item, kidName: kidName, dueState: dueState))
                .accessibilityValue([HomeworkCopy.status(item.status), checklistSummary].joined(separator: ", "))
                .accessibilityHint(canMutate ? "Opens assignment details and planning controls" : "Opens read-only assignment details")
            }
        }
        .opacity(item.isDone ? 0.78 : 1)
    }
}

private enum HomeworkRowMeta {
    static func subtitle(item: HomeworkItem, kidName: String?, dueState: HomeworkDueState) -> String {
        let subject = HomeworkCopy.nonEmpty(item.subject) ?? "Homework"
        let source = HomeworkCopy.sourceLabel(for: item)
        return [kidName, subject, source, dueState.shortLabel]
            .compactMap { $0 }
            .joined(separator: " · ")
    }

    static func accessibilityLabel(item: HomeworkItem, kidName: String?, dueState: HomeworkDueState) -> String {
        let subject = HomeworkCopy.nonEmpty(item.subject) ?? "Homework"
        let source = HomeworkCopy.sourceLabel(for: item)
        return [item.title, kidName, subject, source, dueState.fullSpokenDue]
            .compactMap { $0 }
            .joined(separator: ", ")
    }
}

private struct HomeworkCompletionButton: View {
    let item: HomeworkItem
    let isMutating: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Group {
                if isMutating {
                    ProgressView()
                        .controlSize(.small)
                        .tint(Palette.sdViolet)
                } else {
                    Image(systemName: item.isDone ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 27, weight: .semibold))
                        .foregroundStyle(item.isDone ? Palette.sdPlanInk : Palette.sdMuted)
                }
            }
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(isMutating)
        .accessibilityLabel(isMutating
                            ? "Updating \(item.title)"
                            : (item.isDone ? "Mark \(item.title) incomplete" : "Mark \(item.title) complete"))
        .accessibilityValue(isMutating ? "Saving" : (item.isDone ? "Completed" : "Not completed"))
        .accessibilityHint("Updates the assignment status without opening it")
    }
}

private struct HomeworkAssignmentDetail: View {
    @Environment(AppStore.self) private var store
    let item: HomeworkItem
    let kidName: String?
    @Binding var draftStep: String
    var onScheduledStudyTime: ((ChatEventDraft) -> Void)? = nil
    var onSharedToChat: (() -> Void)? = nil

    @State private var showingStartHelp = false
    @State private var detailError: String?
    @State private var retryAction: (() -> Void)?
    @State private var sharedConfirmation = false

    private var dueState: HomeworkDueState { HomeworkDueState(item: item, todayKey: Agenda.todayKey()) }
    private var isMutating: Bool { store.homeworkMutationIDs.contains(item.id) }
    private var canMutate: Bool { store.canChangeHomeworkProgress(item) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.xl) {
                context
                schoolInstructionsFirst
                checklist
                if canMutate {
                    if !item.isDone { helpMeStartButton }
                    assignmentActions
                } else if store.isParent {
                    Text(item.isDone
                         ? "\(kidName ?? "The student") marked this assignment done."
                         : "Only \(kidName ?? "the student") can mark this done. You can help plan study time or share it in chat.")
                        .font(Typography.body)
                        .foregroundStyle(Palette.sdMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
                if let detailError {
                    HStack(spacing: Space.sm) {
                        Image(systemName: "exclamationmark.triangle.fill")
                            .foregroundStyle(Palette.frDanger)
                        Text(detailError)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdInk)
                        Spacer()
                        if let retryAction {
                            Button("Retry", action: retryAction)
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(Palette.sdAction)
                                .frame(minHeight: 44)
                        }
                    }
                    .padding(Space.md)
                    .background(Palette.frDangerSoft, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                }
                planningAndShareActions
            }
            .padding(Space.xl)
            .frame(maxWidth: 820, alignment: .leading)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .scrollIndicators(.hidden)
        .background(Palette.sdPaper)
        .sheet(isPresented: $showingStartHelp) {
            HomeworkStartSheet(item: item)
        }
    }

    private var context: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            HStack(spacing: Space.sm) {
                if let kidName {
                    Text(kidName)
                        .font(Typography.label.weight(.semibold))
                        .foregroundStyle(Palette.sdAction)
                }
                if let subject = HomeworkCopy.nonEmpty(item.subject) {
                    Text(subject)
                        .font(Typography.label.weight(.semibold))
                        .foregroundStyle(Palette.sdMuted)
                }
                Text(HomeworkCopy.sourceLabel(for: item))
                    .font(Typography.caption)
                    .foregroundStyle(Palette.sdMuted)
            }
            Text(item.title)
                .font(Typography.title)
                .foregroundStyle(Palette.sdInk)
                .fixedSize(horizontal: false, vertical: true)

            ViewThatFits(in: .horizontal) {
                HStack(spacing: Space.md) { contextLabels }
                VStack(alignment: .leading, spacing: Space.sm) { contextLabels }
            }
            if isMutating {
                HStack(spacing: Space.sm) {
                    ProgressView().controlSize(.small).tint(Palette.sdViolet)
                    Text("Saving changes…")
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                }
                .accessibilityElement(children: .combine)
                .accessibilityLabel("Saving assignment changes")
            }
        }
    }

    /// School instructions / assignment text appears FIRST above steps and planning controls.
    @ViewBuilder
    private var schoolInstructionsFirst: some View {
        VStack(alignment: .leading, spacing: Space.xs) {
            MicroLabel(text: "Assignment details")
            if let notes = HomeworkCopy.nonEmpty(item.notes) {
                Text(notes)
                    .font(Typography.body)
                    .foregroundStyle(Palette.sdInk)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                Text("No extra school instructions were included.")
                    .font(Typography.body)
                    .foregroundStyle(Palette.sdMuted)
            }
        }
        .padding(Space.lg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: Radius.field, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private var contextLabels: some View {
        Label(dueState.detail, systemImage: dueState.systemImage)
            .font(Typography.label.weight(.semibold))
            .foregroundStyle(item.isDone ? Palette.sdMuted : dueState.color)
            .accessibilityLabel(dueState.fullSpokenDue)
        HomeworkStatusLabel(status: item.status)
        if let effortMin = item.effortMin, effortMin > 0 {
            Label(HomeworkCopy.effort(effortMin), systemImage: "hourglass")
                .font(Typography.label)
                .foregroundStyle(Palette.sdMuted)
        }
    }

    private var checklist: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            HStack(alignment: .firstTextBaseline, spacing: Space.sm) {
                VStack(alignment: .leading, spacing: Space.xs) {
                    MicroLabel(text: canMutate ? "Steps" : "Assignment steps")
                    Text(checklistProgress)
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                }
                Spacer(minLength: Space.sm)
                if !item.checklistItems.isEmpty {
                    ProgressView(value: Double(item.completedChecklistCount), total: Double(item.checklistItems.count))
                        .frame(maxWidth: 160)
                        .tint(Palette.sdViolet)
                        .accessibilityLabel("Checklist progress")
                        .accessibilityValue(checklistProgress)
                }
            }
            if item.checklistItems.isEmpty {
                Text(canMutate
                     ? "Add one clear step to break this down."
                     : "No steps added yet.")
                    .font(Typography.body)
                    .foregroundStyle(Palette.sdMuted)
            } else {
                VStack(spacing: 0) {
                    ForEach(Array(item.checklistItems.enumerated()), id: \.offset) { index, step in
                        HomeworkChecklistRow(
                            step: step,
                            isNextStep: index == item.firstIncompleteChecklistIndex,
                            canMutate: canMutate,
                            onToggle: { toggleStep(at: index, done: !step.done) },
                            onDelete: { deleteStep(at: index) }
                        )
                        if index < item.checklistItems.count - 1 { Divider().overlay(Palette.sdRule) }
                    }
                }
                .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                        .strokeBorder(Palette.sdRule, lineWidth: 1)
                }
            }
            if canMutate {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: Space.sm) { stepTextField; addStepButton }
                    VStack(alignment: .leading, spacing: Space.sm) { stepTextField; addStepButton }
                }
            }
        }
        .disabled(isMutating)
    }

    private var stepTextField: some View {
        TextField("Add a step", text: $draftStep)
            .font(Typography.body)
            .textInputAutocapitalization(.sentences)
            .submitLabel(.done)
            .onSubmit(addStep)
            .padding(.horizontal, Space.md)
            .frame(minHeight: 48)
            .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                    .strokeBorder(Palette.sdRule, lineWidth: 1)
            }
            .accessibilityLabel("New checklist step")
            .accessibilityHint("Enter a concise action of up to 200 characters")
    }

    private var addStepButton: some View {
        Button(action: addStep) {
            Label("Add step", systemImage: "plus")
                .font(Typography.body.weight(.semibold))
                .foregroundStyle(Palette.sdOnViolet)
                .padding(.horizontal, Space.lg)
                .frame(minHeight: 48)
                .background(Palette.sdViolet, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
        }
        .buttonStyle(PressableStyle(scale: 0.98))
        .disabled(normalizedDraft.isEmpty)
        .opacity(normalizedDraft.isEmpty ? 0.55 : 1)
        .accessibilityHint("Adds this step to the assignment plan")
    }

    private var assignmentActions: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            MicroLabel(text: "Assignment status")
            ViewThatFits(in: .horizontal) {
                HStack(spacing: Space.md) { statusActions }
                VStack(alignment: .leading, spacing: Space.md) { statusActions }
            }
        }
        .disabled(isMutating)
    }

    private var planningAndShareActions: some View {
        VStack(spacing: Space.sm) {
            Button {
                Haptics.selection()
                let draft = ChatEventDraft(
                    title: "Study · \(item.title)",
                    date: item.dueDate,
                    time: nil,
                    kidId: item.kidId,
                    location: nil,
                    notes: HomeworkCopy.nonEmpty(item.subject),
                    sourceMessageId: nil
                )
                if let onScheduledStudyTime {
                    onScheduledStudyTime(draft)
                } else {
                    store.pendingEventDraftFromChat = draft
                    store.pendingCalendarDayKey = item.dueDate
                    store.pendingTab = .calendar
                }
            } label: {
                Label("Schedule study time", systemImage: "calendar.badge.plus")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdInk)
                    .frame(maxWidth: .infinity, minHeight: 48)
                    .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: Radius.field, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
            }
            .buttonStyle(PressableStyle(scale: 0.98))
            .accessibilityIdentifier("homework.detail.scheduleStudy")

            Button {
                Haptics.selection()
                let prompt = item.isDone
                    ? (store.isParent ? "Nice work on \(item.title)!" : "I finished \(item.title)! 🎉")
                    : (store.isParent ? "Want to work on \(item.title) together?" : "Can someone help me with \(item.title)?")
                store.enqueueChatMessage(
                    text: prompt,
                    card: ["type": "homework", "id": item.id, "title": item.title],
                    roomId: familyRoomId
                )
                store.pendingChatRoomId = familyRoomId
                sharedConfirmation = true
                if let onSharedToChat {
                    onSharedToChat()
                } else {
                    store.pendingTab = .chat
                }
            } label: {
                Label(sharedConfirmation ? "Shared in Family Chat" : "Share in Family Chat", systemImage: "bubble.left.and.bubble.right")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdAction)
                    .frame(maxWidth: .infinity, minHeight: 48)
                    .background(Palette.sdWash, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
            }
            .buttonStyle(PressableStyle(scale: 0.98))
            .accessibilityIdentifier("homework.detail.shareChat")
        }
    }

    private var helpMeStartButton: some View {
        Button {
            Haptics.selection()
            showingStartHelp = true
        } label: {
            VStack(alignment: .leading, spacing: Space.xs) {
                Label("Help me start", systemImage: "sparkles")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdAction)
                Text("Make a short starting plan and, if you choose, ask family for help.")
                    .font(Typography.caption)
                    .foregroundStyle(Palette.sdMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
            .padding(Space.lg)
            .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                    .strokeBorder(Palette.sdRule, lineWidth: 1)
            }
        }
        .buttonStyle(PressableStyle(scale: 0.98))
        .accessibilityHint("Opens hints without changing this assignment")
    }

    @ViewBuilder private var statusActions: some View {
        if item.status == "todo" {
            HomeworkActionButton(title: "Start work", systemImage: "play.fill", isPrimary: false,
                                 hint: "Marks this assignment in progress without completing it") {
                updateStatus("in_progress")
            }
        }
        if !item.isDone {
            HomeworkActionButton(title: "Mark as done", systemImage: "checkmark",
                                 isPrimary: true, hint: "Marks the whole assignment complete") {
                updateStatus("done")
            }
        } else {
            HomeworkActionButton(title: "Reopen homework", systemImage: "arrow.uturn.backward",
                                 isPrimary: false, hint: "Marks this assignment open again") {
                updateStatus("todo")
            }
        }
    }

    private var checklistProgress: String {
        guard !item.checklistItems.isEmpty else { return "No steps yet" }
        return "\(item.completedChecklistCount) of \(item.checklistItems.count) steps complete"
    }
    private var normalizedDraft: String {
        String(draftStep.prefix(200)).trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private func updateStatus(_ status: String) {
        guard canMutate else { return }
        detailError = nil
        retryAction = nil
        if status != "done" { Haptics.selection() }
        Task {
            let ok = await store.setHomeworkStatus(item, status: status)
            if ok {
                if status == "done" { Haptics.notify(.success) }
            } else {
                Haptics.notify(.error)
                detailError = store.homeworkError ?? "Couldn't update status."
                retryAction = { updateStatus(status) }
            }
        }
    }

    private func addStep() {
        guard canMutate else { return }
        let text = normalizedDraft
        guard !text.isEmpty else { return }
        detailError = nil
        retryAction = nil
        let updated = item.checklistItems + [HomeworkChecklistItem(text: text, done: false)]
        Task {
            let didSave = await store.replaceHomeworkChecklist(item, checklist: updated)
            if didSave {
                if normalizedDraft == text { draftStep = "" }
            } else {
                Haptics.notify(.error)
                detailError = store.homeworkError ?? "Couldn't save step."
                retryAction = { addStep() }
            }
        }
    }

    private func toggleStep(at index: Int, done: Bool) {
        guard canMutate, item.checklistItems.indices.contains(index) else { return }
        detailError = nil
        retryAction = nil
        Haptics.selection()
        Task {
            let ok = await store.setHomeworkChecklistStep(item, index: index, done: done)
            if !ok {
                Haptics.notify(.error)
                detailError = store.homeworkError ?? "Couldn't update step."
                retryAction = { toggleStep(at: index, done: done) }
            }
        }
    }

    private func deleteStep(at index: Int) {
        guard canMutate, item.checklistItems.indices.contains(index) else { return }
        detailError = nil
        retryAction = nil
        var updated = item.checklistItems
        updated.remove(at: index)
        Task {
            let ok = await store.replaceHomeworkChecklist(item, checklist: updated)
            if !ok {
                Haptics.notify(.error)
                detailError = store.homeworkError ?? "Couldn't remove step."
                retryAction = { deleteStep(at: index) }
            }
        }
    }
}

private struct AddHomeworkSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    var defaultKidID: String? = nil

    @State private var title = ""
    @State private var subject = ""
    @State private var kidId: String?
    @State private var dueDate = Date()
    @State private var notes = ""
    @State private var saving = false
    @State private var error: String?

    private var canSave: Bool {
        !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !saving
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Assignment title", text: $title)
                        .accessibilityIdentifier("homework.add.title")
                    TextField("Subject (optional)", text: $subject)
                        .accessibilityIdentifier("homework.add.subject")
                    DatePicker("Due date", selection: $dueDate, displayedComponents: .date)
                }
                if store.isParent, !store.kids.isEmpty {
                    Section("Student") {
                        Picker("Student", selection: $kidId) {
                            ForEach(store.kids) { kid in
                                Text(kid.name).tag(Optional(kid.id))
                            }
                        }
                        .pickerStyle(.menu)
                    }
                }
                Section("Instructions") {
                    TextField("Optional notes", text: $notes, axis: .vertical)
                        .lineLimit(2...5)
                }
                if let error {
                    Section {
                        Text(error)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.frDanger)
                    }
                }
            }
            .navigationTitle("Add homework")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(saving ? "Adding…" : "Add") { save() }
                        .fontWeight(.bold)
                        .disabled(!canSave)
                        .accessibilityIdentifier("homework.add.save")
                }
            }
        }
        .onAppear {
            if store.isParent {
                kidId = defaultKidID ?? store.kids.first?.id
            } else {
                kidId = store.me?.kidId
            }
        }
    }

    private func save() {
        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanTitle.isEmpty, !saving else { return }
        saving = true
        error = nil
        let cleanSubject = subject.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanNotes = notes.trimmingCharacters(in: .whitespacesAndNewlines)
        let dateStr = DateFmt.ymd.string(from: dueDate)
        let targetKid = store.isParent ? (kidId ?? store.kids.first?.id) : store.me?.kidId
        Task {
            let err = await store.addHomework(
                kidId: targetKid,
                title: cleanTitle,
                subject: cleanSubject.isEmpty ? nil : cleanSubject,
                dueDate: dateStr,
                notes: cleanNotes.isEmpty ? nil : cleanNotes
            )
            saving = false
            if let err {
                error = err
                Haptics.notify(.error)
            } else {
                Haptics.notify(.success)
                dismiss()
            }
        }
    }
}

private struct HomeworkChecklistRow: View {
    let step: HomeworkChecklistItem
    let isNextStep: Bool
    let canMutate: Bool
    let onToggle: () -> Void
    let onDelete: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: Space.sm) {
            if canMutate {
                Button(action: onToggle) {
                    Image(systemName: step.done ? "checkmark.circle.fill" : "circle")
                        .font(.system(size: 23, weight: .semibold))
                        .foregroundStyle(step.done ? Palette.sdPlanInk : Palette.sdMuted)
                        .frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(step.done ? "Mark step incomplete" : "Mark step done")
                .accessibilityValue(step.text)
                .accessibilityHint("Updates only this checklist step")
            } else {
                Image(systemName: step.done ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 23, weight: .semibold))
                    .foregroundStyle(step.done ? Palette.sdPlanInk : Palette.sdMuted)
                    .frame(width: 44, height: 44).contentShape(Rectangle())
                    .accessibilityLabel(step.done ? "Completed step" : "Incomplete step")
                    .accessibilityValue(step.text)
            }
            VStack(alignment: .leading, spacing: Space.xs) {
                if canMutate, isNextStep { MicroLabel(text: "Start here") }
                Text(step.text)
                    .font(Typography.body.weight(isNextStep ? .semibold : .regular))
                    .foregroundStyle(step.done ? Palette.sdMuted : Palette.sdInk)
                    .strikethrough(step.done, color: Palette.sdMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .padding(.vertical, Space.xs)
            if canMutate {
                Button(role: .destructive, action: onDelete) {
                    Image(systemName: "trash")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(Palette.frDanger)
                        .frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Delete step: \(step.text)")
                .accessibilityHint("Removes this step from the assignment plan")
            }
        }
        .padding(.horizontal, Space.sm)
        .padding(.vertical, Space.xs)
    }
}

private struct HomeworkActionButton: View {
    let title: String
    let systemImage: String
    let isPrimary: Bool
    let hint: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Label(title, systemImage: systemImage)
                .font(Typography.body.weight(.semibold))
                .foregroundStyle(isPrimary ? Palette.sdOnViolet : Palette.sdInk)
                .padding(.horizontal, Space.lg)
                .frame(minHeight: 48)
                .background(isPrimary ? Palette.sdViolet : Palette.sdCard,
                            in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                .overlay {
                    if !isPrimary {
                        RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                            .strokeBorder(Palette.sdRule, lineWidth: 1)
                    }
                }
        }
        .buttonStyle(PressableStyle(scale: 0.98))
        .accessibilityHint(hint)
    }
}

private struct HomeworkStatusLabel: View {
    let status: String
    var body: some View {
        Text(HomeworkCopy.status(status))
            .font(Typography.caption.weight(.semibold))
            .foregroundStyle(color)
            .padding(.horizontal, Space.sm)
            .frame(minHeight: 24)
            .background(color.opacity(0.12), in: Capsule())
            .accessibilityLabel("Status")
            .accessibilityValue(HomeworkCopy.status(status))
    }
    private var color: Color {
        switch status {
        case "done": return Palette.sdPlanInk
        case "in_progress": return Palette.sdAction
        default: return Palette.sdMuted
        }
    }
}

private struct HomeworkLoadNotice: View {
    let error: String
    let hasCachedHomework: Bool
    let isRetrying: Bool
    let onRetry: () -> Void

    private var detail: String {
        let trimmed = error.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? "Please try loading the assignments again." : trimmed
    }

    var body: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            Label("Homework update failed", systemImage: "exclamationmark.triangle.fill")
                .font(Typography.label.weight(.semibold))
                .foregroundStyle(Palette.frDanger)
            Text(hasCachedHomework
                 ? "Showing the assignments already on this device. \(detail)"
                 : "Homework couldn't be loaded. \(detail)")
                .font(Typography.caption)
                .foregroundStyle(Palette.sdMuted)
                .fixedSize(horizontal: false, vertical: true)
            Button(action: onRetry) {
                HStack(spacing: Space.xs) {
                    if isRetrying { ProgressView().controlSize(.small).tint(Palette.sdViolet) }
                    Text(isRetrying ? "Retrying…" : "Retry")
                }
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.sdAction)
                .frame(minWidth: 44, minHeight: 44)
            }
            .buttonStyle(.plain)
            .disabled(isRetrying)
        }
        .padding(Space.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.frDangerSoft, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                .strokeBorder(Palette.frDanger.opacity(0.25), lineWidth: 1)
        }
        .accessibilityElement(children: .contain)
    }
}

private struct HomeworkUpdatingNotice: View {
    var body: some View {
        HStack(spacing: Space.sm) {
            ProgressView().controlSize(.small).tint(Palette.sdViolet)
            Text("Updating homework…")
                .font(Typography.caption)
                .foregroundStyle(Palette.sdMuted)
        }
        .frame(maxWidth: .infinity, minHeight: 32, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Updating homework")
    }
}

private struct HomeworkLoadingState: View {
    var body: some View {
        VStack(spacing: Space.md) {
            ProgressView().tint(Palette.sdViolet)
            Text("Loading homework…").font(Typography.body).foregroundStyle(Palette.sdMuted)
        }
        .frame(maxWidth: .infinity, minHeight: 180)
        .accessibilityElement(children: .combine)
    }
}

private struct HomeworkDetailEmptyState: View {
    var body: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            Image(systemName: "book.closed").font(.system(size: 28, weight: .semibold))
                .foregroundStyle(Palette.sdViolet).accessibilityHidden(true)
            Text("Choose an assignment").font(Typography.title).foregroundStyle(Palette.sdInk)
            Text("Its instructions, steps, and planning options stay visible here while you browse.")
                .font(Typography.body).foregroundStyle(Palette.sdMuted)
        }
        .padding(Space.xxl)
    }
}

private struct HomeworkEmptyState: View {
    let isParent: Bool
    let selectedKidName: String?
    let showCompleted: Bool
    let hasAnyHomework: Bool
    var usesCard = true

    private var title: String {
        if showCompleted { return "Nothing completed yet" }
        if let selectedKidName, hasAnyHomework { return "Nothing open for \(selectedKidName)" }
        return isParent ? "No open homework" : "You're all caught up"
    }
    private var message: String {
        if showCompleted {
            return "Finished assignments will appear here."
        }
        if selectedKidName != nil, hasAnyHomework {
            return "There are no open assignments for this child right now."
        }
        return isParent
            ? "When an assignment arrives, it will show up here with its subject and due date."
            : "When a new assignment arrives, it will show up here."
    }
    var body: some View {
        Group {
            if usesCard { Card(padding: Space.xl) { content } } else { content }
        }
    }
    private var content: some View {
        VStack(alignment: .leading, spacing: Space.md) {
            Image(systemName: hasAnyHomework ? "line.3.horizontal.decrease.circle" : "checkmark.circle.fill")
                .font(.system(size: 28, weight: .semibold))
                .foregroundStyle(Palette.sdPlanInk)
                .accessibilityHidden(true)
            Text(title).font(Typography.cardTitle).foregroundStyle(Palette.sdInk)
            Text(message).font(Typography.body).foregroundStyle(Palette.sdMuted)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

private struct HomeworkDueState {
    enum Kind { case overdue, today, tomorrow, upcoming }
    let kind: Kind
    let dateText: String
    let fullDateText: String
    let timeText: String?

    init(item: HomeworkItem, todayKey: String) {
        let tomorrowKey = Agenda.dayKey(offset: 1)
        if item.dueDate < todayKey { kind = .overdue }
        else if item.dueDate == todayKey { kind = .today }
        else if item.dueDate == tomorrowKey { kind = .tomorrow }
        else { kind = .upcoming }
        dateText = HomeworkDate.displayDate(item.dueDate)
        fullDateText = HomeworkDate.fullDisplayDate(item.dueDate)
        timeText = HomeworkDate.displayTime(item.dueTime)
    }

    var shortLabel: String {
        switch kind {
        case .overdue: return "Overdue · \(dateText)"
        case .today: return "Today"
        case .tomorrow: return "Tomorrow"
        case .upcoming: return dateText
        }
    }

    var detail: String {
        switch kind {
        case .overdue: return "Overdue · \(dateText)\(timeSuffix)"
        case .today: return "Today\(timeSuffix)"
        case .tomorrow: return "Tomorrow\(timeSuffix)"
        case .upcoming: return "\(dateText)\(timeSuffix)"
        }
    }

    var fullSpokenDue: String {
        switch kind {
        case .overdue: return "Overdue, was due \(fullDateText)\(timeSuffix)"
        case .today: return "Due today, \(fullDateText)\(timeSuffix)"
        case .tomorrow: return "Due tomorrow, \(fullDateText)\(timeSuffix)"
        case .upcoming: return "Due \(fullDateText)\(timeSuffix)"
        }
    }

    var systemImage: String {
        switch kind {
        case .overdue: return "exclamationmark.circle.fill"
        case .today, .tomorrow: return "clock.fill"
        case .upcoming: return "calendar"
        }
    }

    var color: Color {
        switch kind {
        case .overdue: return Palette.frDanger
        case .today, .tomorrow: return Palette.sdAmberInk
        case .upcoming: return Palette.sdMuted
        }
    }

    private var timeSuffix: String { timeText.map { " at \($0)" } ?? "" }
}

private enum HomeworkCopy {
    static func nonEmpty(_ value: String?) -> String? {
        guard let value else { return nil }
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }
    static func sourceLabel(for item: HomeworkItem) -> String {
        item.id.hasPrefix("hw_") ? "Family" : "School"
    }
    static func status(_ value: String) -> String {
        switch value { case "in_progress": return "In progress"; case "done": return "Completed"; default: return "Not started" }
    }
    static func effort(_ minutes: Int) -> String {
        guard minutes >= 60 else { return "About \(minutes) min" }
        let hours = minutes / 60, remainder = minutes % 60
        if remainder == 0 { return hours == 1 ? "About 1 hr" : "About \(hours) hr" }
        return "About \(hours) hr \(remainder) min"
    }
}

private enum HomeworkDate {
    private static let inputTime: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale.autoupdatingCurrent
        formatter.dateFormat = "HH:mm"
        return formatter
    }()
    private static let outputTime: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale.autoupdatingCurrent
        formatter.dateStyle = .none
        formatter.timeStyle = .short
        return formatter
    }()
    private static let fullDate: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale.autoupdatingCurrent
        formatter.dateStyle = .full
        formatter.timeStyle = .none
        return formatter
    }()
    static func displayDate(_ value: String) -> String {
        guard let date = DateFmt.ymd.date(from: value) else { return value }
        return DateFmt.monthDay.string(from: date)
    }
    static func fullDisplayDate(_ value: String) -> String {
        guard let date = DateFmt.ymd.date(from: value) else { return value }
        return fullDate.string(from: date)
    }
    static func displayTime(_ value: String?) -> String? {
        guard let value, !value.isEmpty, let date = inputTime.date(from: value) else { return value }
        return outputTime.string(from: date)
    }
}
