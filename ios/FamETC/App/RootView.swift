import SwiftUI

// A single native tab hierarchy adapts to phone, tablet, and resizable displays.
// Do not branch the screen tree by device idiom: doing so recreates local drafts,
// navigation stacks, and web views when the available space changes.
// Primary 5 destinations in exact School Day order:
// Today · Calendar · Homework · School (My school for kids) · Chat.
enum Tab: String, CaseIterable, Identifiable {
    case today, calendar, homework, school, chat
    var id: String { rawValue }

    var label: String {
        switch self {
        case .today: return "Today"
        case .calendar: return "Calendar"
        case .homework: return "Homework"
        case .school: return "School"
        case .chat: return "Chat"
        }
    }

    func displayLabel(isParent: Bool) -> String {
        if self == .school && !isParent { return "My school" }
        return label
    }

    var icon: String {
        switch self {
        case .today: return "sun.max.fill"
        case .calendar: return "calendar"
        case .homework: return "book.closed.fill"
        case .school: return "graduationcap.fill"
        case .chat: return "bubble.left.and.bubble.right.fill"
        }
    }
}

/// Signs the user out from anywhere under `RootView` (clears private content, revokes the
/// server session, returns to onboarding). Used by the native Family & account settings,
/// which have no sidebar footer to host the button.
private struct FamSignOutKey: EnvironmentKey {
    static let defaultValue: () -> Void = {}
}

extension EnvironmentValues {
    var famSignOut: () -> Void {
        get { self[FamSignOutKey.self] }
        set { self[FamSignOutKey.self] = newValue }
    }
}

struct RootView: View {
    @Environment(AppStore.self) private var store
    @AppStorage("fam_onboarded") private var onboarded = false
    @State private var selection: Tab = .today
    @State private var assistanceChild: AssistanceChildRoute?
    @State private var pendingAssistanceURL: URL?
    @State private var signingOut = false
    @State private var showHermesGoals = false
    @State private var showHermesMeals = false
    @State private var showHermesTrips = false
    @State private var showFamilyAccount = false
    private struct AssistanceChildRoute: Identifiable { let id: String }

    /// Copy the phone's chosen Calendar events into Fam ETC (no-op until the
    /// person turns it on in Calendar › Phone calendar).
    private func syncDeviceCalendar() async {
        guard !store.needsAuth else { return }
        let sync = DeviceCalendarSync.shared
        sync.bind(userId: store.me?.id, familyId: store.family?.id, role: store.me?.role, kidId: store.me?.kidId)
        sync.onImported = { [store] in await store.loadCalendarAndHomework() }
        await sync.sync()
    }

    private func openAssistanceRoute(_ url: URL) {
        // Calendar widgets: open the Calendar tab on the tapped day.
        if let day = FamilyCalendarRoute.dayKey(from: url) {
            guard !store.needsAuth else { return }
            store.pendingCalendarDayKey = day ?? Agenda.todayKey()
            store.pendingCalendarMode = .day
            selection = .calendar
            return
        }
        guard url.scheme == "https", let host = url.host?.lowercased(),
              ["fametc.com", "www.fametc.com"].contains(host), url.path == "/",
              let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              components.queryItems?.first(where: { $0.name == "famRoute" })?.value == "today",
              let id = components.queryItems?.first(where: { $0.name == "childId" })?.value else { return }
        if (store.me == nil || store.isRefreshing || !store.assistanceIdentityVerified), !store.needsAuth {
            pendingAssistanceURL = url
            return
        }
        pendingAssistanceURL = nil
        guard !store.needsAuth, store.assistanceIdentityVerified, let user = store.me, user.role != "kid",
              store.family?.parentIds.contains(user.id) == true,
              store.kids.contains(where: { $0.id == id }) else { return }
        selection = .today
        assistanceChild = AssistanceChildRoute(id: id)
    }

    var body: some View {
        Group {
            if signingOut { ProgressView("Signing out…").frame(maxWidth: .infinity, maxHeight: .infinity) }
            else { adaptiveLayout }
        }
        .environment(\.famSignOut, { signOut() })
        .tint(Palette.sdViolet)
        .preferredColorScheme(store.colorScheme)
        .onOpenURL { openAssistanceRoute($0) }
        .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
            if let url = activity.webpageURL { openAssistanceRoute(url) }
        }
        .sheet(item: $assistanceChild) { route in
            ParentAttentionSheet(childID: route.id)
        }
        .onChange(of: store.isRefreshing) { _, refreshing in
            guard !refreshing else { return }
            if store.assistanceIdentityVerified, let url = pendingAssistanceURL { openAssistanceRoute(url) }
            else { pendingAssistanceURL = nil }
        }
        .onChange(of: store.me?.id) { _, _ in assistanceChild = nil }
        .onChange(of: store.needsAuth) { _, needsAuth in
            if needsAuth { assistanceChild = nil; pendingAssistanceURL = nil }
        }
        // Parents: kids waiting to be let in appear as a banner above everything.
        .safeAreaInset(edge: .top, spacing: 0) {
            VStack(spacing: 0) {
                KidApprovalBanner()
                    .animation(Motion.snappy, value: store.kidRequests.map(\.id))
                if store.family == nil && store.syncError != nil && !store.needsAuth && !signingOut {
                    initialLoadRecoveryBar
                }
            }
        }
        .task {
            await store.load()
            await syncDeviceCalendar()
            if let url = pendingAssistanceURL { openAssistanceRoute(url) }
            consumePendingChatRoute()
            // Now that we know there's an authenticated session, ask for push
            // permission (prompts once) and register/refresh the APNs token. Gated
            // on !needsAuth so the token POST to /api/push/register has a session.
            if !store.needsAuth {
                #if DEBUG
                if !DebugLaunch.skipPush { PushRegistrationService.shared.requestAuthorizationAndRegister() }
                #else
                PushRegistrationService.shared.requestAuthorizationAndRegister()
                #endif
            }
        }
        // A kid_access_request push (or returning to the foreground) refreshes the
        // pending list so the approval banner is current without waiting for a poll.
        .onReceive(NotificationCenter.default.publisher(for: .famDeepLinkToKidApproval)) { _ in
            Task { await store.refreshKidRequests() }
        }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.willEnterForegroundNotification)) { _ in
            Task { await store.refreshKidRequests() }
            Task { await syncDeviceCalendar() }
        }
        .onChange(of: store.me?.id) { _, _ in Task { await syncDeviceCalendar() } }
        .onReceive(NotificationCenter.default.publisher(for: .famDeepLinkToChat)) { _ in
            routeFromLiveChatNotification(fallbackRoomId: familyRoomId)
        }
        // Trips (docs/TRIPS-PLAN.md) push routing: surface the Chat tab/room.
        // `ChatTabHost` finishes the job (switches to the exact trip
        // room) once `store.pendingChatRoomId` matches a room it knows about —
        // see `AppStore.pendingChatRoomId`.
        .onReceive(NotificationCenter.default.publisher(for: .famDeepLinkToTripChat)) { note in
            guard let tripId = note.userInfo?["tripId"] as? String else { return }
            routeFromLiveChatNotification(fallbackRoomId: "trip:\(tripId)")
        }
        // meal_prep push (docs/HERMES-THREADS-CONTRACT.md §4)
        .onReceive(NotificationCenter.default.publisher(for: .famDeepLinkToToday)) { _ in
            selection = .today
        }
        // A tapped hermes-nudge card's `open` action (docs/HERMES-THREADS-CONTRACT.md
        // §3) — same pending-route pattern as `pendingChatRoomId` above, just for
        // a tab/destination instead of a chat room.
        .onChange(of: store.pendingHermesOpen) { _, target in
            guard let target else { return }
            store.pendingHermesOpen = nil
            switch target {
            case .today: selection = .today
            case .homework: selection = .homework
            case .meals: showHermesMeals = true
            case .goals: showHermesGoals = true
            }
        }
        .onChange(of: store.pendingTab) { _, target in
            guard let target else { return }
            store.pendingTab = nil
            selection = target
        }
        .onChange(of: store.pendingEventDraftFromChat) { _, draft in
            if draft != nil { selection = .calendar }
        }
        .onChange(of: store.pendingTimetableKidId) { _, kidId in
            if kidId != nil { selection = .calendar }
        }
        .onChange(of: store.pendingCalendarDayKey) { _, key in
            if key != nil { selection = .calendar }
        }
        .sheet(isPresented: $showHermesGoals) { RingsWebSheet(title: "Goals", path: "/?tab=goals") }
        .sheet(isPresented: $showHermesMeals) {
            NavigationStack {
                MealsScreen()
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) { Button("Done") { showHermesMeals = false } }
                    }
            }
            .tint(Palette.sdViolet)
        }
        .sheet(isPresented: $showHermesTrips) {
            NavigationStack {
                TripsScreen()
                    .navigationTitle("Trips")
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) { Button("Done") { showHermesTrips = false } }
                    }
            }
            .tint(Palette.sdViolet)
        }
        .overlay { if store.needsAuth && !signingOut { ReauthOverlay() } }
        .onAppear {
            #if DEBUG
            switch DebugLaunch.screen {
            case "chat": selection = .chat
            case "calendar": selection = .calendar
            case "homework": selection = .homework
            case "school": selection = .school
            case "trips": showHermesTrips = true
            case "meals": showHermesMeals = true
            default: break   // today starts on the today tab
            }
            #endif
            consumePendingChatRoute()
        }
    }

    private var initialLoadRecoveryBar: some View {
        HStack(spacing: Space.sm) {
            Image(systemName: "wifi.exclamationmark")
                .foregroundStyle(Palette.sdAmberInk)
                .accessibilityHidden(true)
            Text("Couldn't load your family yet.")
                .font(Typography.caption.weight(.medium))
                .foregroundStyle(Palette.sdInk)
                .lineLimit(2)
            Spacer(minLength: Space.xs)
            Button("Retry") {
                Task { await store.refresh() }
            }
            .font(Typography.caption.weight(.semibold))
            .frame(minHeight: 44)
            .accessibilityIdentifier("recovery.retry")
            Button("Sign out", role: .destructive) {
                signOut()
            }
            .font(Typography.caption.weight(.semibold))
            .frame(minHeight: 44)
            .accessibilityIdentifier("recovery.signOut")
        }
        .padding(.horizontal, Space.lg)
        .padding(.vertical, Space.xs)
        .background(Palette.sdAmberSoft)
        .overlay(Divider().overlay(Palette.sdRule), alignment: .bottom)
    }

    private func routeToChat(roomId: String) {
        selection = .chat
        store.pendingChatRoomId = roomId
    }

    private func routeFromLiveChatNotification(fallbackRoomId: String) {
        let roomId = NotificationHandler.shared.consumePendingChatRoomId() ?? fallbackRoomId
        routeToChat(roomId: roomId)
    }

    private func consumePendingChatRoute() {
        guard let roomId = NotificationHandler.shared.consumePendingChatRoomId() else { return }
        routeToChat(roomId: roomId)
    }

    /// One structural identity across window sizes and display transitions.
    /// System bars own safe areas and can adapt to Duo's vertical presentation.
    private var adaptiveLayout: some View {
        TabView(selection: $selection) {
            TodayScreen(onOpenHomework: { selection = .homework }, onOpenMeals: {
                showHermesMeals = true
            }, onOpenCalendar: { day in
                store.pendingCalendarDayKey = day
                store.pendingCalendarMode = .day
                selection = .calendar
            })
                .accessibilityIdentifier("screen-today")
                .tabItem { Label(Tab.today.label, systemImage: Tab.today.icon) }
                .tag(Tab.today)
            CalendarScreen()
                .accessibilityIdentifier("screen-calendar")
                .tabItem { Label(Tab.calendar.label, systemImage: Tab.calendar.icon) }
                .tag(Tab.calendar)
            HomeworkScreen()
                .accessibilityIdentifier("screen-homework")
                .tabItem { Label(Tab.homework.label, systemImage: Tab.homework.icon) }
                .tag(Tab.homework)
            SchoolScreen()
                .accessibilityIdentifier("screen-school")
                .tabItem { Label(Tab.school.displayLabel(isParent: store.isParent), systemImage: Tab.school.icon) }
                .tag(Tab.school)
            ChatTabHost()
                .accessibilityIdentifier("screen-chat")
                .badge(store.unreadChatCount)
                .tabItem { Label(Tab.chat.label, systemImage: Tab.chat.icon) }
                .tag(Tab.chat)
        }
        .tabViewStyle(.sidebarAdaptable)
        .tabViewSidebarFooter {
            // Parents manage the account (sign out + delete) inside Family & account;
            // kids and unresolved sessions still get a direct Sign out button.
            if store.me != nil && store.isParent {
                Button("Family & account", systemImage: "person.2") { showFamilyAccount = true }
                    .accessibilityIdentifier("sidebar.familyAccount")
            } else {
                Button("Sign out", systemImage: "rectangle.portrait.and.arrow.right", action: signOut)
                    .accessibilityIdentifier("sidebar.signOut")
            }
        }
        .sheet(isPresented: $showFamilyAccount) { FamilyAccountSheet() }
        .onChange(of: store.me?.id) { _, _ in showFamilyAccount = false }
        .onChange(of: store.needsAuth) { _, needsAuth in if needsAuth { showFamilyAccount = false } }
        .onChange(of: selection) { _, _ in Haptics.selection() }
    }

    private func signOut() {
        guard !signingOut else { return }
        signingOut = true
        assistanceChild = nil
        pendingAssistanceURL = nil
        // Unmount private native/web content before the network revocation wait.
        store.signedOut()
        Task {
            // Detach push while the session cookie is still valid.
            await PushRegistrationService.shared.unregisterStoredToken()
            let confirmed = await APIClient.shared.logout()
            UserDefaults.standard.set(!confirmed, forKey: "fam_logout_unconfirmed")
            onboarded = false
        }
    }
}


// MARK: - Re-auth

/// Shown when a native request 401s (session expired). Re-establishes the session
/// with a passkey and resyncs, without dropping the user back to onboarding.
struct ReauthOverlay: View {
    @Environment(AppStore.self) private var store
    @State private var working = false
    @State private var error: String?
    @State private var showBackupSignIn = false

    var body: some View {
        ZStack {
            Color.black.opacity(0.35).ignoresSafeArea()
            Card {
                VStack(alignment: .leading, spacing: Space.md) {
                    Text("Session expired")
                        .font(Typography.cardTitle)
                        .foregroundStyle(Palette.text)
                    Text("Sign in again with your passkey to keep your family in sync.")
                        .font(Typography.body)
                        .foregroundStyle(Palette.textSecond)
                    Button(action: startSignIn) {
                        Text(working ? "Signing in…" : "Sign in")
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.onAccent)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, Space.md)
                            .background(Palette.accent, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                    }
                    .disabled(working)
                    Button("Use a backup code") { showBackupSignIn = true }
                        .font(Typography.caption.weight(.semibold))
                        .foregroundStyle(Palette.accent)
                        .frame(maxWidth: .infinity)
                        .disabled(working)
                    if let error {
                        Text(error)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.warn)
                    }
                }
            }
            .padding(Space.xl)
        }
        .sheet(isPresented: $showBackupSignIn) {
            BackupCodeSignInView {
                showBackupSignIn = false
                store.needsAuth = false
                Task { await store.refresh() }
                PushRegistrationService.shared.requestAuthorizationAndRegister()
            }
            .presentationDetents([.large])
        }
    }

    private func startSignIn() {
        Task { await signIn() }
    }

    private func signIn() async {
        working = true
        error = nil
        do {
            try await AuthService.shared.signInWithPasskey()
            store.needsAuth = false
            await store.refresh()
            // Fresh session — (re)register for push so the token is attached to it.
            PushRegistrationService.shared.requestAuthorizationAndRegister()
        } catch {
            self.error = error.localizedDescription
        }
        working = false
    }
}
