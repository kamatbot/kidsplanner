import SwiftUI

/// Native Daily tab: each child's Fam points + progress rings and the Daily 4.
/// Reuses the Family Rings and Daily 4 components the pre-redesign Today used.
struct DailyScreen: View {
    @Environment(AppStore.self) private var store
    @State private var showActions = false
    let onOpenHomework: () -> Void

    var body: some View {
        ScrollViewReader { proxy in
            SurfaceScaffold(
                title: "Daily",
                subtitle: store.isParent ? "Daily 4 and Fam points" : "Your Daily 4 and Fams"
            ) {
                FamilyRingsHero(onSeeAll: { showActions = true })
                if store.isParent {
                    FamilyRingsKidGrid(onOpenHomework: onOpenHomework, onDaily3: { scrollToDaily(proxy) })
                } else if let kidID = store.me?.kidId {
                    FamilyRingsKidCard(kidID: kidID, onOpenHomework: onOpenHomework, onDaily3: { scrollToDaily(proxy) })
                        .id("\(store.me?.id ?? "")|\(store.family?.id ?? "")|\(kidID)|\(Agenda.todayKey())")
                }
                DailyFiveCard(isKid: !store.isParent).id("daily3")
            }
        }
        .sheet(isPresented: $showActions) { FamilyRingsActionsSheet() }
        .onChange(of: store.me?.id) { _, _ in showActions = false }
        .onChange(of: store.needsAuth) { _, needsAuth in if needsAuth { showActions = false } }
    }

    private func scrollToDaily(_ proxy: ScrollViewProxy) {
        withAnimation { proxy.scrollTo("daily3", anchor: .top) }
    }
}
