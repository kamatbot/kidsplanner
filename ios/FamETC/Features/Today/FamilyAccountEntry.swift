import SwiftUI

/// App Store 5.1.1(v): every signed-in user can reach sign out, and parents can delete their
/// account, from the Today screen. Parents open Family & account (native settings + Family tools);
/// kids get direct access to Family tools, their personal Daily 4 / My Corner space, and sign-out.
enum FamilyAccountEntryKind: Equatable {
    case familyAndAccount, signOut

    init(isParent: Bool) { self = isParent ? .familyAndAccount : .signOut }

    var title: String { self == .familyAndAccount ? "Family & account" : "Sign out" }
    var systemImage: String { self == .familyAndAccount ? "person.2" : "rectangle.portrait.and.arrow.right" }
}

struct FamilyAccountEntry: View {
    @Environment(AppStore.self) private var store
    @Environment(\.famSignOut) private var signOut
    @State private var showSettings = false
    @State private var confirmSignOut = false

    private var kind: FamilyAccountEntryKind { FamilyAccountEntryKind(isParent: store.isParent) }

    var body: some View {
        if store.me != nil, !store.needsAuth {
            VStack(spacing: Space.sm) {
                if !store.isParent {
                    Button {
                        Haptics.selection()
                        showSettings = true
                    } label: {
                        Label("Family tools & My Corner", systemImage: "square.grid.2x2")
                            .font(.headline)
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                            .padding(.horizontal, Space.sm)
                    }
                    .buttonStyle(.bordered)
                    .accessibilityIdentifier("today.familyTools")
                }

                Button {
                    Haptics.selection()
                    if kind == .familyAndAccount { showSettings = true } else { confirmSignOut = true }
                } label: {
                    Label(kind.title, systemImage: kind.systemImage)
                        .font(.headline)
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .padding(.horizontal, Space.sm)
                }
                .buttonStyle(.bordered)
                .accessibilityIdentifier(kind == .familyAndAccount ? "today.familyAccount" : "today.signOut")
            }
            .sheet(isPresented: $showSettings) { FamilyAccountSheet() }
            .confirmationDialog("Sign out of Fam ETC?", isPresented: $confirmSignOut, titleVisibility: .visible) {
                Button("Sign out", role: .destructive) { signOut() }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("A grown-up will need to show you a new code to sign back in.")
            }
            .onChange(of: store.me?.id) { _, _ in showSettings = false }
            .onChange(of: store.needsAuth) { _, value in if value { showSettings = false } }
        }
    }
}

/// Family tools, personal space, and account settings in a large sheet.
/// Sign out and account recovery stay reachable at the top level even if initial family loading failed.
struct FamilyAccountSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.famSignOut) private var signOut
    @State private var confirmSignOut = false
    @State private var activeSheet: ToolSheet?

    private enum ToolSheet: Identifiable {
        case goals
        case activities
        case corner(ownerID: String, familyID: String?, role: String?)
        case studentSupport
        case studyPal(ownerID: String)

        var id: String {
            switch self {
            case .goals: return "goals"
            case .activities: return "activities"
            case .corner(let ownerID, _, _): return "corner-\(ownerID)"
            case .studentSupport: return "student-support"
            case .studyPal(let ownerID): return "study-pal-\(ownerID)"
            }
        }
    }

    private var themeSelection: Binding<Int> {
        Binding(
            get: {
                switch store.themeOverride {
                case .light: return 1
                case .dark: return 2
                case nil: return 0
                @unknown default: return 0
                }
            },
            set: { value in
                switch value {
                case 1: store.setTheme(.light)
                case 2: store.setTheme(.dark)
                default: store.setTheme(nil)
                }
            }
        )
    }

    private var displayName: String {
        let own = store.ownName.trimmingCharacters(in: .whitespacesAndNewlines)
        if !own.isEmpty { return own }
        if !store.isParent, let kidId = store.me?.kidId,
           let kidName = store.kids.first(where: { $0.id == kidId })?.name {
            return kidName
        }
        return store.me?.email ?? "Signed in"
    }

    var body: some View {
        NavigationStack {
            List {
                accountSummarySection

                if store.family != nil {
                    familyToolsSection
                    if !store.isParent, let user = store.me {
                        kidSpaceSection(user: user)
                    }
                } else {
                    familyLoadRecoverySection
                }

                appearanceSection
                accountActionsSection
            }
            .font(Typography.body)
            .scrollContentBackground(.hidden)
            .background(ScreenBackground())
            .navigationTitle("Family & account")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                        .frame(minHeight: 44)
                }
            }
            .sheet(item: $activeSheet) { sheet in
                switch sheet {
                case .goals:
                    RingsWebSheet(title: "Goals", path: "/?tab=goals")
                        .onDisappear { Task { await store.loadGoals() } }
                case .activities:
                    RingsWebSheet(title: "Activities", path: "/?tab=activities")
                case .corner(let ownerID, let familyID, let role):
                    MyCornerScreen(ownerID: ownerID, familyID: familyID, role: role)
                case .studentSupport:
                    StudentSupportView()
                case .studyPal(let ownerID):
                    StudyPalPanel(ownerID: ownerID, usesPopover: false)
                }
            }
            .confirmationDialog("Sign out of Fam ETC?", isPresented: $confirmSignOut, titleVisibility: .visible) {
                Button("Sign out", role: .destructive) { signOut() }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text(store.isParent
                     ? "You'll sign back in with your passkey or a recovery code."
                     : "A grown-up will need to show you a new code to sign back in.")
            }
        }
        .presentationDetents([.large])
        .tint(Palette.frYou)
        .accessibilityIdentifier("family.accountSheet")
    }

    private var accountSummarySection: some View {
        Section {
            HStack(spacing: Space.md) {
                Circle()
                    .fill(Palette.accentSoft)
                    .frame(width: 44, height: 44)
                    .overlay {
                        Text(String(displayName.prefix(1)).uppercased())
                            .font(Typography.cardTitle)
                            .foregroundStyle(Palette.frYouInk)
                    }
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text(displayName)
                        .font(Typography.cardTitle)
                        .foregroundStyle(Palette.text)
                    Text(store.family?.name ?? (store.isParent ? "Parent" : "Student"))
                        .font(Typography.caption)
                        .foregroundStyle(Palette.textSecond)
                }
            }
            .padding(.vertical, Space.xs)
        }
    }

    private var familyToolsSection: some View {
        Section("Family tools") {
            NavigationLink {
                TripsScreen()
                    .navigationTitle("Trips")
                    .navigationBarTitleDisplayMode(.inline)
            } label: {
                Label("Trips", systemImage: "airplane")
                    .frame(minHeight: 44)
            }
            .accessibilityIdentifier("tools.trips")

            NavigationLink {
                MealsScreen()
            } label: {
                Label(store.isParent ? "Meals" : "Shopping", systemImage: store.isParent ? "fork.knife" : "cart")
                    .frame(minHeight: 44)
            }
            .accessibilityIdentifier("tools.meals")

            Button {
                Haptics.selection()
                activeSheet = .goals
            } label: {
                Label("Goals", systemImage: "target")
                    .foregroundStyle(Palette.text)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .accessibilityIdentifier("tools.goals")

            NavigationLink {
                NotesScreen()
            } label: {
                Label("Notes", systemImage: "note.text")
                    .frame(minHeight: 44)
            }
            .accessibilityIdentifier("tools.notes")

            Button {
                Haptics.selection()
                activeSheet = .activities
            } label: {
                Label("Activities", systemImage: "figure.run")
                    .foregroundStyle(Palette.text)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .accessibilityIdentifier("tools.activities")

            Button {
                Haptics.selection()
                activeSheet = .studentSupport
            } label: {
                Label(store.isParent ? "Student organizer" : "My Next", systemImage: "checklist")
                    .foregroundStyle(Palette.text)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .accessibilityIdentifier("tools.studentSupport")

            if store.isParent {
                NavigationLink {
                    PersonalSpaceView(isKid: false)
                } label: {
                    Label("Daily 4", systemImage: "sparkles")
                        .frame(minHeight: 44)
                }
                .accessibilityIdentifier("tools.daily4")
            }
        }
    }

    private func kidSpaceSection(user: User) -> some View {
        Section("My Space") {
            NavigationLink {
                PersonalSpaceView(isKid: true)
            } label: {
                Label("Daily 4 & puzzles", systemImage: "sparkles")
                    .frame(minHeight: 44)
            }
            .accessibilityIdentifier("tools.kidDaily4")

            Button {
                Haptics.selection()
                activeSheet = .corner(ownerID: user.id, familyID: store.family?.id, role: user.role)
            } label: {
                Label("My Corner", systemImage: "paintpalette")
                    .foregroundStyle(Palette.text)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .accessibilityIdentifier("tools.myCorner")

            Button {
                Haptics.selection()
                activeSheet = .studyPal(ownerID: user.id)
            } label: {
                Label("Study Pal", systemImage: "graduationcap")
                    .foregroundStyle(Palette.text)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .accessibilityIdentifier("tools.studyPal")
        }
    }

    private var familyLoadRecoverySection: some View {
        Section("Family sync") {
            Text(store.syncError ?? "Your family details haven't loaded yet.")
                .font(Typography.caption)
                .foregroundStyle(Palette.textSecond)
            Button {
                Haptics.selection()
                Task { await store.refresh() }
            } label: {
                Label(store.isRefreshing ? "Retrying…" : "Retry loading family", systemImage: "arrow.clockwise")
                    .frame(minHeight: 44)
            }
            .disabled(store.isRefreshing)
            .accessibilityIdentifier("tools.retryFamily")
        }
    }

    private var appearanceSection: some View {
        Section("Appearance") {
            Picker("Appearance", selection: themeSelection) {
                Text("Auto").tag(0)
                Text("Light").tag(1)
                Text("Dark").tag(2)
            }
            .pickerStyle(.segmented)
            .frame(minHeight: 44)
            .accessibilityIdentifier("tools.appearance")
        }
    }

    private var accountActionsSection: some View {
        Section("Account") {
            if store.isParent {
                NavigationLink {
                    FamilySettingsView()
                } label: {
                    Label("Manage family & security", systemImage: "gearshape")
                        .frame(minHeight: 44)
                }
                .accessibilityIdentifier("tools.manageFamily")
            }

            Button(role: .destructive) {
                Haptics.selection()
                confirmSignOut = true
            } label: {
                Label("Sign out", systemImage: "rectangle.portrait.and.arrow.right")
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .accessibilityIdentifier("tools.signOut")
        }
    }
}

private struct PersonalSpaceView: View {
    let isKid: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.lg) {
                DailyFiveCard(isKid: isKid)
            }
            .padding(Space.lg)
        }
        .background(ScreenBackground(glow: true))
        .navigationTitle(isKid ? "Daily 4" : "Daily 4")
        .navigationBarTitleDisplayMode(.inline)
    }
}
