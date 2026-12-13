import SwiftUI

/// Native School tab ("School" for parents, "My school" for children).
/// Parents manage St Andrews private child feeds and school calendar subscriptions;
/// children get a strictly read-only view of their own connection status,
/// Class timetable shortcut, and subscribed calendars.
struct SchoolScreen: View {
    @Environment(AppStore.self) private var store
    @State private var parentStatus: SchoolStatusResponse?
    @State private var syncingKidId: String?
    @State private var syncingAll = false
    @State private var syncFeedback: String?
    @State private var managingChild: SchoolChildSummary?
    @State private var showWebSchoolSettings = false

    private var summaryChildren: [SchoolChildSummary] {
        let fromServer = store.schoolSummary?.children ?? []
        if store.isParent {
            if !fromServer.isEmpty { return fromServer }
            return store.kids.map {
                SchoolChildSummary(kidId: $0.id, name: $0.name, connected: false, lastSuccessAt: nil, status: "disconnected", calendars: [], counts: nil)
            }
        }
        guard let ownKidId = store.me?.kidId else { return [] }
        return fromServer.filter { $0.kidId == ownKidId }
    }

    private var subscribedCalendars: [String] {
        if store.isParent {
            return store.schoolSummary?.calendars ?? []
        }
        return summaryChildren.first?.calendars ?? store.schoolSummary?.calendars ?? []
    }

    var body: some View {
        SurfaceScaffold(
            title: store.isParent ? "School" : "My school",
            subtitle: store.isParent ? "St Andrews feeds & school calendars" : "Your school connection & timetable",
            trailing: {
                if store.isParent {
                    Button {
                        syncAllFeeds()
                    } label: {
                        if syncingAll {
                            ProgressView()
                                .controlSize(.small)
                                .frame(width: 44, height: 44)
                        } else {
                            Image(systemName: "arrow.triangle.2.circlepath")
                                .font(.system(size: 16, weight: .semibold))
                                .foregroundStyle(Palette.sdAction)
                                .frame(width: 44, height: 44)
                                .background(Palette.sdCard, in: Circle())
                                .overlay(Circle().strokeBorder(Palette.sdRule, lineWidth: 1))
                        }
                    }
                    .disabled(syncingAll)
                    .accessibilityLabel("Sync all school feeds")
                    .accessibilityIdentifier("school.syncAll")
                }
            }
        ) {
            if store.isLoadingSchoolSummary && store.schoolSummary == nil {
                Card {
                    HStack(spacing: Space.sm) {
                        ProgressView()
                        Text("Checking school connections…")
                            .font(Typography.body)
                            .foregroundStyle(Palette.sdMuted)
                    }
                }
            }

            if let error = store.schoolSummaryError {
                Card {
                    VStack(alignment: .leading, spacing: Space.sm) {
                        Label("Couldn't refresh school status", systemImage: "wifi.exclamationmark")
                            .font(Typography.cardTitle)
                            .foregroundStyle(Palette.sdInk)
                        Text(error)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                        Button("Retry") {
                            Task { await reloadSchoolData() }
                        }
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdAction)
                        .frame(minHeight: 44)
                    }
                }
            }

            if let syncFeedback {
                Card(padding: Space.md) {
                    HStack(spacing: Space.sm) {
                        Image(systemName: "info.circle.fill")
                            .foregroundStyle(Palette.sdAction)
                        Text(syncFeedback)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdInk)
                        Spacer()
                        Button("Dismiss") { self.syncFeedback = nil }
                            .font(Typography.caption.weight(.semibold))
                    }
                }
            }

            if store.isParent {
                parentFeedsSection
            } else {
                kidSchoolSection
            }

            subscribedCalendarsSection
        }
        .task { await reloadSchoolData() }
        .refreshable { await reloadSchoolData() }
        .sheet(item: $managingChild, onDismiss: {
            Task { await reloadSchoolData() }
        }) { child in
            SchoolFeedManageSheet(child: child)
        }
        .sheet(isPresented: $showWebSchoolSettings, onDismiss: {
            Task { await reloadSchoolData() }
        }) {
            NavigationStack {
                HybridWebView(path: "/?tab=settings", isEmbedded: true)
                    .navigationTitle("School Settings")
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Done") { showWebSchoolSettings = false }
                        }
                    }
            }
            .tint(Palette.sdViolet)
        }
    }

    // MARK: Parent View

    private var parentFeedsSection: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            MicroLabel(text: "St Andrews private feeds")
            if summaryChildren.isEmpty {
                Card {
                    VStack(alignment: .leading, spacing: Space.sm) {
                        Text("No children added yet")
                            .font(Typography.cardTitle)
                            .foregroundStyle(Palette.sdInk)
                        Text("Add a child in Family & account to connect their school feed.")
                            .font(Typography.body)
                            .foregroundStyle(Palette.sdMuted)
                    }
                }
            } else {
                ForEach(summaryChildren) { child in
                    parentChildCard(child)
                }
            }
        }
    }

    private func parentChildCard(_ child: SchoolChildSummary) -> some View {
        let kid = store.kids.first(where: { $0.id == child.kidId })
        let conn = parentStatus?.feedConnections.first(where: { $0.kidId == child.kidId })
        let badge = statusStyle(for: child.status)
        let isBusy = syncingKidId == child.kidId || syncingAll

        return Card(padding: Space.lg) {
            VStack(alignment: .leading, spacing: Space.md) {
                HStack(spacing: Space.md) {
                    if let kid {
                        KidProfileAvatar(kid: kid, size: 36)
                    } else {
                        Circle()
                            .fill(Palette.sdWash)
                            .frame(width: 36, height: 36)
                            .overlay(
                                Text(String(child.name.prefix(1)).uppercased())
                                    .font(Typography.body.weight(.semibold))
                                    .foregroundStyle(Palette.sdAction)
                            )
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(child.name)
                            .font(Typography.cardTitle)
                            .foregroundStyle(Palette.sdInk)
                        if let syncAge = formattedSyncAge(child.lastSuccessAt) {
                            Text("Last synced \(syncAge)")
                                .font(Typography.caption)
                                .foregroundStyle(Palette.sdMuted)
                        } else {
                            Text(child.connected ? "Waiting for first sync" : "Not connected")
                                .font(Typography.caption)
                                .foregroundStyle(Palette.sdMuted)
                        }
                    }
                    Spacer(minLength: Space.xs)
                    Text(badge.label)
                        .font(Typography.caption.weight(.semibold))
                        .foregroundStyle(badge.ink)
                        .padding(.horizontal, Space.sm)
                        .padding(.vertical, 4)
                        .background(badge.soft, in: Capsule())
                }

                if let lastError = conn?.lastError, !lastError.isEmpty, child.status == "error" {
                    Text(lastError)
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdAmberInk)
                        .padding(Space.sm)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Palette.sdAmberSoft, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                }

                if let counts = child.counts, (child.connected || counts.homework > 0 || counts.timetable > 0) {
                    HStack(spacing: Space.md) {
                        Label("\(counts.homework) homework", systemImage: "book.closed")
                        Label("\(counts.timetable) classes", systemImage: "clock")
                    }
                    .font(Typography.caption.weight(.medium))
                    .monospacedDigit()
                    .foregroundStyle(Palette.sdMuted)
                }

                Divider().overlay(Palette.sdRule)

                HStack(spacing: Space.sm) {
                    if child.connected {
                        Button {
                            syncKid(child.kidId)
                        } label: {
                            Label(isBusy ? "Syncing…" : "Sync now", systemImage: "arrow.triangle.2.circlepath")
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(Palette.sdAction)
                                .padding(.horizontal, Space.md)
                                .frame(minHeight: 44)
                                .background(Palette.sdWash, in: Capsule())
                        }
                        .buttonStyle(.plain)
                        .disabled(isBusy)
                    }

                    Button {
                        Haptics.selection()
                        store.pendingTimetableKidId = child.kidId
                        store.pendingTab = .calendar
                    } label: {
                        Label("Class timetable", systemImage: "calendar")
                            .font(Typography.caption.weight(.semibold))
                            .foregroundStyle(Palette.sdInk)
                            .padding(.horizontal, Space.md)
                            .frame(minHeight: 44)
                            .background(Palette.sdCard2, in: Capsule())
                    }
                    .buttonStyle(.plain)

                    Spacer(minLength: 0)

                    Button {
                        Haptics.selection()
                        managingChild = child
                    } label: {
                        Text(child.connected ? "Manage" : "Connect")
                            .font(Typography.caption.weight(.semibold))
                            .foregroundStyle(child.connected ? Palette.sdAction : Palette.sdOnViolet)
                            .padding(.horizontal, Space.md)
                            .frame(minHeight: 44)
                            .background(child.connected ? Palette.sdWash : Palette.sdViolet, in: Capsule())
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("school.manage.\(child.kidId)")
                }
            }
        }
    }

    // MARK: Kid View (Read-only "My school")

    private var kidSchoolSection: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            MicroLabel(text: "Connection")
            if let own = summaryChildren.first {
                let badge = statusStyle(for: own.status)
                Card(padding: Space.lg) {
                    VStack(alignment: .leading, spacing: Space.md) {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(own.name)
                                    .font(Typography.cardTitle)
                                    .foregroundStyle(Palette.sdInk)
                                Text(own.lastSuccessAt.flatMap(formattedSyncAge).map { "Last synced \($0)" }
                                     ?? (own.connected ? "Connected by a parent" : "Not connected yet"))
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.sdMuted)
                            }
                            Spacer()
                            Text(badge.label)
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(badge.ink)
                                .padding(.horizontal, Space.sm)
                                .padding(.vertical, 4)
                                .background(badge.soft, in: Capsule())
                        }

                        Button {
                            Haptics.selection()
                            store.pendingTimetableKidId = own.kidId
                            store.pendingTab = .calendar
                        } label: {
                            Label("Open class timetable", systemImage: "calendar")
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.sdOnViolet)
                                .frame(maxWidth: .infinity, minHeight: 44)
                                .background(Palette.sdViolet, in: Capsule())
                        }
                        .buttonStyle(.plain)
                        .accessibilityIdentifier("school.kid.timetable")
                    }
                }
            } else {
                Card {
                    Text("Your school feed hasn't been connected yet. Ask a parent to connect it.")
                        .font(Typography.body)
                        .foregroundStyle(Palette.sdMuted)
                }
            }
        }
    }

    // MARK: Subscribed School Calendars

    private var subscribedCalendarsSection: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            HStack {
                MicroLabel(text: "School calendars")
                Spacer()
                if store.isParent {
                    Button("Manage") {
                        showWebSchoolSettings = true
                    }
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle(Palette.sdAction)
                    .frame(minHeight: 44)
                }
            }
            Card(padding: Space.md) {
                if subscribedCalendars.isEmpty {
                    VStack(alignment: .leading, spacing: Space.xs) {
                        Text("No school calendars subscribed")
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.sdInk)
                        Text(store.isParent
                             ? "Subscribe to school iCal feeds in School Settings to merge term dates and events."
                             : "School calendars added by your parents will appear here.")
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                    }
                } else {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(Array(subscribedCalendars.enumerated()), id: \.offset) { idx, name in
                            if idx > 0 { Divider().overlay(Palette.sdRule).padding(.vertical, Space.xs) }
                            HStack(spacing: Space.sm) {
                                Image(systemName: "calendar.badge.checkmark")
                                    .foregroundStyle(Palette.sdViolet)
                                Text(name)
                                    .font(Typography.body)
                                    .foregroundStyle(Palette.sdInk)
                                Spacer()
                            }
                            .frame(minHeight: 40)
                        }
                    }
                }
            }
        }
    }

    // MARK: Actions & Formatting

    private func reloadSchoolData() async {
        await store.loadSchoolSummary()
        if store.isParent {
            parentStatus = try? await APIClient.shared.schoolStatus()
        } else {
            parentStatus = nil
        }
    }

    private func syncAllFeeds() {
        syncingAll = true
        syncFeedback = nil
        Task {
            let err = await store.syncSchoolFeeds(kidId: nil)
            if store.isParent {
                parentStatus = try? await APIClient.shared.schoolStatus()
            }
            syncingAll = false
            syncFeedback = err ?? "School feeds synced."
        }
    }

    private func syncKid(_ kidId: String) {
        syncingKidId = kidId
        syncFeedback = nil
        Task {
            let err = await store.syncSchoolFeeds(kidId: kidId)
            if store.isParent {
                parentStatus = try? await APIClient.shared.schoolStatus()
            }
            syncingKidId = nil
            if let err { syncFeedback = err }
        }
    }

    private func statusStyle(for status: String) -> (label: String, ink: Color, soft: Color) {
        switch status {
        case "synced":
            return ("Synced", Palette.sdPlanInk, Palette.sdPlanSoft)
        case "pending":
            return ("Pending", Palette.sdAction, Palette.sdWash)
        case "error":
            return ("Needs attention", Palette.sdAmberInk, Palette.sdAmberSoft)
        case "paused":
            return ("Paused", Palette.sdMuted, Palette.sdCard2)
        default:
            return ("Not connected", Palette.sdMuted, Palette.sdCard2)
        }
    }

    private func formattedSyncAge(_ iso: String?) -> String? {
        guard let iso, !iso.isEmpty, let date = Agenda.parseISO(iso) else { return nil }
        let formatter = RelativeDateTimeFormatter()
        formatter.unitsStyle = .abbreviated
        return formatter.localizedString(for: date, relativeTo: Date())
    }
}

/// Parent-only sheet to connect/replace or disconnect a child's St Andrews
/// private feed capability URLs, or open the full web School Settings.
private struct SchoolFeedManageSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    let child: SchoolChildSummary

    @State private var homeworkUrl = ""
    @State private var timetableUrl = ""
    @State private var saving = false
    @State private var error: String?
    @State private var confirmDisconnect = false
    @State private var showWebSettings = false

    private var canSave: Bool {
        !homeworkUrl.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        !timetableUrl.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        !saving
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Text("Paste \(child.name)'s private St Andrews homework and timetable feed links. Links are encrypted on the server and never stored on this device.")
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                }
                Section("St Andrews Feed Links") {
                    TextField("Homework feed URL", text: $homeworkUrl)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .keyboardType(.URL)
                    TextField("Timetable feed URL", text: $timetableUrl)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .keyboardType(.URL)
                }
                if let error {
                    Section {
                        Text(error)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.frDanger)
                    }
                }
                Section {
                    Button(saving ? "Connecting…" : (child.connected ? "Replace feed links" : "Connect feed")) {
                        saveFeeds()
                    }
                    .disabled(!canSave)
                    .fontWeight(.semibold)
                }
                Section {
                    Button("Open in web School Settings") {
                        showWebSettings = true
                    }
                }
                if child.connected {
                    Section {
                        Button("Disconnect \(child.name)'s school feed", role: .destructive) {
                            confirmDisconnect = true
                        }
                        .disabled(saving)
                    }
                }
            }
            .navigationTitle("Manage \(child.name)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
            .confirmationDialog(
                "Disconnect \(child.name)'s school feed?",
                isPresented: $confirmDisconnect,
                titleVisibility: .visible
            ) {
                Button("Disconnect", role: .destructive) { disconnect() }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("Synced school homework and timetable entries for \(child.name) will be cleared. Manually added homework remains.")
            }
            .sheet(isPresented: $showWebSettings) {
                NavigationStack {
                    HybridWebView(path: "/?tab=settings", isEmbedded: true)
                        .navigationTitle("School Settings")
                        .navigationBarTitleDisplayMode(.inline)
                        .toolbar {
                            ToolbarItem(placement: .confirmationAction) {
                                Button("Done") { showWebSettings = false }
                            }
                        }
                }
                .tint(Palette.sdViolet)
            }
        }
    }

    private func saveFeeds() {
        saving = true
        error = nil
        let hw = homeworkUrl.trimmingCharacters(in: .whitespacesAndNewlines)
        let tt = timetableUrl.trimmingCharacters(in: .whitespacesAndNewlines)
        Task {
            let err = await store.saveSchoolFeeds(kidId: child.kidId, homeworkUrl: hw, timetableUrl: tt)
            saving = false
            if let err {
                error = err
            } else {
                Haptics.notify(.success)
                dismiss()
            }
        }
    }

    private func disconnect() {
        saving = true
        error = nil
        Task {
            let err = await store.disconnectSchoolFeeds(kidId: child.kidId)
            saving = false
            if let err {
                error = err
            } else {
                Haptics.selection()
                dismiss()
            }
        }
    }
}
