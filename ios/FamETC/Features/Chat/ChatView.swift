import Foundation
import PhotosUI
import SwiftUI
import UIKit
import UniformTypeIdentifiers

// MARK: - Chat (native, School Day fast-path)

enum ChatSwipeReplyRule {
    static let horizontalThreshold: CGFloat = 55
    static let maxVerticalDrift: CGFloat = 32

    static func isPredominantlyHorizontal(_ translation: CGSize) -> Bool {
        translation.width > 0 && abs(translation.width) > abs(translation.height) * 1.4
    }

    static func shouldTrigger(_ translation: CGSize) -> Bool {
        translation.width >= horizontalThreshold
            && abs(translation.height) < maxVerticalDrift
            && isPredominantlyHorizontal(translation)
    }
}

struct ChatScreen<HeaderAccessory: View>: View {
    var roomId: String = familyRoomId
    @ViewBuilder var headerAccessory: () -> HeaderAccessory

    @Environment(AppStore.self) private var store
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var drafts: [String: String] = [:]
    @State private var replyTargets: [String: ChatReplyReference] = [:]
    @State private var isNearBottom = true
    @State private var hasUnreadMessages = false
    @State private var displayedRoomID: String?
    @State private var keyboardVisible = false
    @State private var inputBottom: CGFloat = 0
    @State private var showSmileSheet = false
    @State private var showGifPicker = false
    @State private var showShareHomework = false
    @State private var showSharePlan = false
    @State private var hwRef: HWRef?
    @State private var eventRef: EVRef?
    @State private var newEventReq: NewEventReq?
    @State private var newShoppingReq: NewShoppingReq?
    @State private var mealPlanRef: MealPlanRef?
    @State private var tripItineraryRef: TripItineraryRef?
    @State private var scrollPos = ScrollPosition(edge: .bottom)
    @State private var buzzAlert: BuzzAlert?
    @State private var isSendingBuzz = false
    @State private var composerFocused = false
    @State private var pickupBannerError: String?
    @State private var claimingPickup = false
    @State private var companion = KidCompanionStore()
    @State private var showCompanion = false

    private enum BuzzAlert: Identifiable {
        case confirmation
        case error(String)

        var id: String {
            switch self {
            case .confirmation: return "confirmation"
            case .error(let message): return "error:\(message)"
            }
        }
    }

    private var baseInset: CGFloat {
        Layout.bottomNavigationClearance > 0 ? Layout.bottomNavigationClearance : Space.lg
    }
    private var bottomInset: CGFloat { keyboardVisible ? 0 : baseInset }
    private var isFamilyRoom: Bool { roomId == familyRoomId }
    private var isHermesRoom: Bool { roomId == "hermes" }
    private var isKidHermesRoom: Bool { isHermesRoom && store.me?.role == "kid" }
    private var accountCompanionScope: KidCompanionScope? { KidCompanionScope.current(in: store) }
    private var companionScope: KidCompanionScope? { isHermesRoom ? accountCompanionScope : nil }
    private var companionProfile: KidCompanionProfile? { companion.scope == companionScope ? companion.profile : nil }
    private var helperName: String { isKidHermesRoom ? (companionProfile?.name ?? "Your AI helper") : "Cuety" }
    private var currentMessages: [ChatMessage] { store.messagesByRoom[roomId] ?? [] }
    private var optimisticItems: [OptimisticChatItem] { store.optimisticMessages(in: roomId) }
    private var draft: String {
        get { drafts[roomId, default: ""] }
        nonmutating set { drafts[roomId] = newValue }
    }
    private var activeReply: ChatReplyReference? {
        get { replyTargets[roomId] }
        nonmutating set { replyTargets[roomId] = newValue }
    }

    private var unclaimedPickupToday: FamilyEvent? {
        guard isFamilyRoom, store.isParent else { return nil }
        return TodayDecisionPriority.unclaimedPickup(from: store.visibleFamilyEvents, today: Agenda.todayKey())
    }

    var body: some View {
        ZStack {
            ScreenBackground(glow: true)
            VStack(spacing: 0) {
                header
                Divider().overlay(Palette.sdRule)
                messages
                if let pickupBannerError {
                    HStack(spacing: Space.sm) {
                        Image(systemName: "exclamationmark.triangle.fill")
                            .foregroundStyle(Palette.sdAmberInk)
                        Text(pickupBannerError)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdInk)
                        Spacer()
                        Button("Dismiss") { self.pickupBannerError = nil }
                            .font(Typography.caption.weight(.semibold))
                            .foregroundStyle(Palette.sdAction)
                            .frame(minHeight: 44)
                    }
                    .padding(.horizontal, Space.md)
                    .background(Palette.sdAmberSoft)
                }
                composerArea
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .padding(.bottom, bottomInset)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.25), value: keyboardVisible)
        }
        .onGeometryChange(for: CGFloat.self) { $0.frame(in: .global).maxY } action: { inputBottom = $0 }
        .onAppear { displayedRoomID = roomId; store.activeRoomId = roomId; store.markChatRead(roomId) }
        .task(id: roomId) { await store.consumeNotificationChatPrefetch(roomId: roomId) }
        .task(id: companionScope) {
            guard !Task.isCancelled else { return }
            companion.clear()
            guard let scope = companionScope, !scope.isParent else { return }
            await companion.load(for: scope, isCurrent: { companionScope == scope })
        }
        .onChange(of: companionScope) { _, _ in showCompanion = false; companion.clear() }
        .onChange(of: accountCompanionScope) { _, _ in
            drafts["hermes"] = nil
            replyTargets["hermes"] = nil
        }
        .onChange(of: companionProfile?.name) { _, name in
            if isKidHermesRoom, let name, let index = store.chatRooms.firstIndex(where: { $0.roomId == "hermes" }) {
                store.chatRooms[index].title = name
            }
        }
        .onChange(of: roomId) { _, newValue in
            composerFocused = false
            displayedRoomID = newValue
            store.activeRoomId = newValue
            store.markChatRead(newValue)
            pickupBannerError = nil
            isNearBottom = true
            hasUnreadMessages = false
            scrollToBottom(animated: false)
        }
        .onChange(of: store.me?.id) { _, _ in
            composerFocused = false
            drafts = [:]
            replyTargets = [:]
            pickupBannerError = nil
            isSendingBuzz = false
        }
        .onChange(of: store.needsAuth) { _, needsAuth in
            if needsAuth {
                composerFocused = false
                drafts = [:]
                replyTargets = [:]
                pickupBannerError = nil
                isSendingBuzz = false
            }
        }
        .onDisappear {
            composerFocused = false
            displayedRoomID = nil
            if store.activeRoomId == roomId { store.activeRoomId = nil }
        }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didEnterBackgroundNotification)) { _ in
            store.chatDidEnterBackground()
        }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.willEnterForegroundNotification)) { _ in
            store.chatWillEnterForeground()
            if let scope = companionScope, !scope.isParent {
                Task { await companion.load(for: scope, isCurrent: { companionScope == scope }) }
            }
        }
        .sheet(isPresented: $showCompanion) {
            if let scope = companionScope { KidCompanionView(model: companion, scope: scope).environment(store) }
        }
        .sheet(isPresented: $showSmileSheet) {
            ChatSmileSheet(
                onSelectSticker: { sticker in sendSticker(sticker) },
                onSelectEmoji: { emoji in
                    draft += emoji
                    composerFocused = true
                },
                onSelectGif: { gif in Task { await store.sendGif(gif, roomId: roomId) } }
            )
        }
        .sheet(isPresented: $showGifPicker) {
            GifPickerSheet { gif in Task { await store.sendGif(gif, roomId: roomId) } }
        }
        .sheet(isPresented: $showShareHomework) {
            ShareHomeworkChatSheet { hw in
                let text = store.isParent ? "Let's check on \(hw.title)" : "Sharing homework: \(hw.title)"
                store.enqueueChatMessage(
                    text: text,
                    card: ["type": "homework", "id": hw.id, "title": hw.title],
                    replyTo: consumeReply(for: roomId),
                    roomId: roomId
                )
                scrollToBottom(animated: true)
            }
        }
        .sheet(isPresented: $showSharePlan) {
            SharePlanChatSheet { item in
                let when = item.time.map { "\(Agenda.dayLabel(item.dayKey)) · \($0)" } ?? Agenda.dayLabel(item.dayKey)
                let summary = "\(item.title) · \(when)"
                let card: [String: Any]? = item.familyEvent.map { ["type": "event", "id": $0.id, "title": $0.title] }
                store.enqueueChatMessage(
                    text: summary,
                    card: card,
                    replyTo: consumeReply(for: roomId),
                    roomId: roomId
                )
                scrollToBottom(animated: true)
            }
        }
        .sheet(item: $hwRef) { ref in HomeworkDetailSheet(homeworkId: ref.id) }
        .sheet(item: $eventRef) { ref in EventDetailSheet(eventId: ref.id) }
        .sheet(item: $newEventReq) { req in
            ChatAddEventSheet(messageId: req.messageId, initialTitle: req.title, initialTime: req.time)
        }
        .sheet(item: $newShoppingReq) { req in
            ChatAddShoppingSheet(messageId: req.messageId, initialText: req.text)
        }
        .sheet(item: $mealPlanRef) { ref in
            MealPlanReviewSheet(messageId: ref.id, dateMode: ref.dateMode)
        }
        .sheet(item: $tripItineraryRef) { ref in
            TripItineraryReviewSheet(tripId: ref.tripId, messageId: ref.messageId)
        }
        .alert(item: $buzzAlert) { alert in
            switch alert {
            case .confirmation:
                Alert(
                    title: Text("Send a Buzz?"),
                    message: Text("This sends one Time Sensitive alert to everyone else in this chat. Apple Watch controls the vibration pattern."),
                    primaryButton: .cancel(Text("Cancel")),
                    secondaryButton: .destructive(Text("Send Buzz"), action: sendBuzz)
                )
            case .error(let message):
                Alert(
                    title: Text("Buzz not sent"),
                    message: Text("\(message) Your draft is still here."),
                    primaryButton: .cancel(Text("Cancel")),
                    secondaryButton: .default(Text("Retry"), action: sendBuzz)
                )
            }
        }
    }

    // MARK: Header

    private var header: some View {
        VStack(alignment: .leading, spacing: Space.sm) {
            HStack(spacing: Space.sm) {
                headerAccessory().frame(maxWidth: .infinity, alignment: .leading)
                if companionScope != nil {
                    Button { composerFocused = false; showCompanion = true } label: {
                        Image(systemName: isKidHermesRoom ? "paintpalette" : "person.2.badge.gearshape")
                            .font(.title3).frame(width: 44, height: 44)
                    }.buttonStyle(.plain).foregroundStyle(Palette.sdAction)
                        .accessibilityLabel(isKidHermesRoom ? "Customize companion" : "Kids’ AI companion settings")
                        .accessibilityIdentifier("companion.open")
                }
            }
            if isKidHermesRoom && companionProfile?.enabled != true {
                HStack(alignment: .top, spacing: Space.sm) {
                    Text(companion.loading ? "Loading your AI helper…" : companionProfile != nil ? "Chat is paused. A parent can enable your AI helper." : "Couldn't load your companion settings.")
                        .font(Typography.caption).foregroundStyle(Palette.sdMuted)
                        .fixedSize(horizontal: false, vertical: true)
                    if !companion.loading && companionProfile == nil, let scope = companionScope {
                        Button("Retry") { Task { await companion.load(for: scope, isCurrent: { companionScope == scope }) } }
                            .font(Typography.label).frame(minHeight: 44).accessibilityIdentifier("companion.headerRetry")
                    }
                }.accessibilityIdentifier("companion.chatStatus")
            }
        }
        .padding(.horizontal, Space.lg).padding(.top, Space.sm).padding(.bottom, Space.sm)
    }

    // MARK: Messages

    private var messages: some View {
        let snapshot = currentMessages
        let optimisticSnapshot = optimisticItems
        let seenBy = store.seenBy(in: roomId)
        return ScrollView {
            VStack(spacing: Space.md) {
                ForEach(Array(snapshot.enumerated()), id: \.element.id) { index, m in
                    if index == 0 || ChatTime.day(m.createdAt) != ChatTime.day(snapshot[index - 1].createdAt) {
                        Text(ChatTime.day(m.createdAt))
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Palette.sdMuted)
                            .padding(.horizontal, 14).padding(.vertical, 6)
                            .background(Palette.sdCard.opacity(0.95), in: Capsule())
                            .padding(.vertical, 4)
                    }
                    ChatMessageRow(
                        message: m,
                        isMine: store.isMine(m),
                        senderName: isKidHermesRoom && m.senderType == "agent" ? helperName : store.senderName(for: m),
                        onTapCard: handleCardTap,
                        roomId: roomId,
                        canReply: !m.deleted && !isHermesRoom,
                        onReply: handleReply,
                        canAddToCalendar: isFamilyRoom,
                        onAddToCalendar: handleAddToCalendar,
                        canAddToShopping: isFamilyRoom,
                        onAddToShopping: handleAddToShopping,
                        onPinToNotes: handlePinToNotes,
                        canImportMealPlan: canImportMealPlan(m),
                        onImportMealPlan: handleMealPlanImport,
                        canImportTripItinerary: canImportTripItinerary(m),
                        onImportTripItinerary: handleTripItineraryImport,
                        companionProfile: isKidHermesRoom && m.senderType == "agent" ? companionProfile : nil
                    )
                    .equatable()
                    .id(m.id)
                    if let seenBy, seenBy.messageId == m.id {
                        Text(seenBy.text)
                            .font(.caption2)
                            .foregroundStyle(Palette.sdMuted)
                            .frame(maxWidth: .infinity, alignment: .trailing)
                            .padding(.top, -Space.sm)
                            .accessibilityIdentifier("chat-seen-by")
                    }
                }

                ForEach(optimisticSnapshot) { item in
                    OptimisticChatRow(
                        item: item,
                        onRetry: {
                            store.retryChatMessage(roomId: roomId, clientMessageId: item.clientMessageId)
                        },
                        onDismiss: {
                            store.dismissFailedChatMessage(roomId: roomId, clientMessageId: item.clientMessageId)
                        }
                    )
                    .id("opt-\(item.clientMessageId)")
                }
            }
            .scrollTargetLayout()
            .padding(.horizontal, Space.md)
            .padding(.vertical, Space.md)
            .frame(maxWidth: .infinity)
        }
        .scrollPosition($scrollPos, anchor: .bottom)
        .defaultScrollAnchor(.bottom)
        .scrollDismissesKeyboard(.interactively)
        .simultaneousGesture(TapGesture().onEnded { composerFocused = false })
        .overlay { emptyOrLoading }
        .onScrollGeometryChange(for: Bool.self) { geometry in
            geometry.contentOffset.y + geometry.containerSize.height >= geometry.contentSize.height - 100
        } action: { _, nearBottom in
            isNearBottom = nearBottom
            if nearBottom { hasUnreadMessages = false }
        }
        .overlay(alignment: .bottom) {
            if hasUnreadMessages {
                Button {
                    hasUnreadMessages = false
                    scrollToBottom(animated: true)
                } label: {
                    Label("New messages", systemImage: "arrow.down")
                        .font(Typography.label.weight(.semibold))
                        .padding(.horizontal, Space.lg)
                        .frame(minHeight: 44)
                        .foregroundStyle(Palette.sdOnViolet)
                        .background(Palette.sdViolet, in: Capsule())
                }
                .padding(Space.sm)
                .accessibilityIdentifier("chat.newMessages")
            }
        }
        .onChange(of: currentMessages.last?.id) { oldID, newID in
            guard newID != nil else { return }
            if oldID == nil || isNearBottom {
                scrollToBottom(animated: oldID != nil)
            } else {
                hasUnreadMessages = true
            }
        }
        .onChange(of: optimisticItems.last?.clientMessageId) { _, newID in
            guard newID != nil else { return }
            scrollToBottom(animated: true)
        }
        .onChange(of: keyboardVisible) { _, v in if v && isNearBottom { scrollToBottom(animated: true) } }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    @ViewBuilder private var emptyOrLoading: some View {
        if isFamilyRoom && store.family == nil {
            emptyState(icon: "person.2.slash", title: "No family yet", detail: "Join or create a family to start chatting.")
        } else if currentMessages.isEmpty && optimisticItems.isEmpty {
            if store.isRefreshing { ProgressView().tint(Palette.sdViolet) }
            else if isFamilyRoom {
                emptyState(icon: "bubble.left.and.bubble.right", title: "No messages yet", detail: "Say hi to the family! 👋")
            } else if isHermesRoom {
                emptyState(icon: "sparkles", title: isKidHermesRoom ? "Meet your AI helper" : "Your private thread", detail: isKidHermesRoom ? "Explore ideas, ask questions and work through homework with hints. AI can make mistakes." : "Ask Cuety anything — just the two of you.")
            } else {
                emptyState(icon: "airplane", title: "No messages yet", detail: "Say hi to the crew! ✈️")
            }
        }
    }

    private func handleCardTap(_ card: ChatCard) {
        guard card.isPrivate != true else { return }
        if card.type == "homework" { hwRef = HWRef(id: card.id) }
        else if card.type == "event" { eventRef = EVRef(id: card.id) }
    }

    private var currentTripId: String? {
        guard roomId.hasPrefix("trip:") else { return nil }
        let tripId = String(roomId.dropFirst("trip:".count))
        return tripId.isEmpty ? nil : tripId
    }

    private func canImportMealPlan(_ message: ChatMessage) -> Bool {
        store.isParent && isFamilyRoom && !message.deleted
            && message.senderType == "agent"
            && message.senderId == "hermes"
            && message.card?.type == "meal-plan-draft"
    }
    private func handleMealPlanImport(_ message: ChatMessage) {
        guard canImportMealPlan(message) else { return }
        Haptics.selection()
        mealPlanRef = MealPlanRef(id: message.id, dateMode: MealPlanDateMode(messageText: message.text))
    }

    private func canImportTripItinerary(_ message: ChatMessage) -> Bool {
        guard let currentTripId,
              store.isParent,
              !message.deleted,
              message.familyId == roomId,
              message.roomId == nil || message.roomId == roomId,
              message.senderType == "agent",
              message.senderId == "hermes",
              message.postedByUserId == nil,
              let card = message.card else { return false }
        return !currentTripId.isEmpty
            && card.type == "trip-itinerary-draft"
            && card.id == "hermes-trip-itinerary"
            && card.title == "Itinerary ready"
    }

    private func handleTripItineraryImport(_ message: ChatMessage) {
        guard let currentTripId,
              canImportTripItinerary(message) else { return }
        Haptics.selection()
        tripItineraryRef = TripItineraryRef(tripId: currentTripId, messageId: message.id)
    }

    private func handleReply(_ message: ChatMessage) {
        guard !message.deleted, !isHermesRoom else { return }
        let sender = store.senderName(for: message)
        let snippet = String(message.previewText.prefix(85))
        replyTargets[roomId] = ChatReplyReference(messageId: message.id, senderName: sender, snippet: snippet)
        composerFocused = true
    }

    private func handleAddToCalendar(_ message: ChatMessage) {
        guard isFamilyRoom, !message.deleted,
              !message.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              message.card == nil else { return }
        Haptics.selection()
        store.pendingEventDraftFromChat = ChatEventDraft(
            title: message.text,
            date: Agenda.todayKey(),
            time: parseTime(from: message.text),
            kidId: nil,
            location: nil,
            notes: nil,
            sourceMessageId: message.id
        )
        store.pendingCalendarDayKey = Agenda.todayKey()
        store.pendingTab = .calendar
    }

    private func handleAddToShopping(_ message: ChatMessage) {
        guard isFamilyRoom, !message.deleted,
              !message.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              message.card == nil else { return }
        newShoppingReq = NewShoppingReq(messageId: message.id, text: message.text)
    }

    private func handlePinToNotes(_ message: ChatMessage) {
        Haptics.selection()
        Task {
            await store.addNote(body: message.text,
                                 source: "chat",
                                 ref: ["kind": "chat", "id": message.id, "context": message.text])
        }
    }

    private func scrollToBottom(animated: Bool) {
        DispatchQueue.main.async {
            if animated && !reduceMotion {
                withAnimation(.easeOut(duration: 0.2)) { scrollPos.scrollTo(edge: .bottom) }
            } else {
                scrollPos.scrollTo(edge: .bottom)
            }
        }
    }

    // MARK: Composer + Quick Replies + Quoted Reply Strip

    private var hasTextDraft: Bool { !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
    private var canSendMessage: Bool {
        !isSendingBuzz && (!isKidHermesRoom || companionProfile?.enabled == true) && (hasTextDraft || !isHermesRoom)
    }
    private var canBuzz: Bool { hasTextDraft && !isSendingBuzz && !isHermesRoom }

    private var showsQuickReplies: Bool {
        isFamilyRoom && !hasTextDraft && activeReply == nil && !composerFocused
    }

    @ViewBuilder
    private var composerArea: some View {
        VStack(spacing: 0) {
            if showsQuickReplies {
                quickRepliesBar
            }
            if let reply = activeReply {
                quotedReplyStrip(reply)
            }
            SchoolDayChatComposer(
                text: Binding(get: { draft }, set: { draft = $0 }),
                isFocused: $composerFocused,
                keyboardDocked: $keyboardVisible,
                placeholder: isHermesRoom ? "Message \(helperName)…" : (isFamilyRoom ? "Message the family…" : "Message the trip…"),
                hasDraft: hasTextDraft,
                canSend: canSendMessage,
                canBuzz: canBuzz,
                attachmentsEnabled: !isHermesRoom,
                inputBottom: inputBottom,
                onSubmitOrHeart: sendOrHeart,
                onSmile: {
                    composerFocused = false
                    showSmileSheet = true
                },
                onGif: {
                    composerFocused = false
                    showGifPicker = true
                },
                onBuzz: requestBuzz,
                onShareHomework: {
                    composerFocused = false
                    showShareHomework = true
                },
                onSharePlan: {
                    composerFocused = false
                    showSharePlan = true
                },
                onSendAttachment: { picked in
                    try await store.sendCompressedAttachment(picked, roomId: roomId)
                },
                onSendVoice: { recording in
                    try await store.sendAttachment(recording, roomId: roomId)
                }
            )
            .disabled(isKidHermesRoom && companionProfile?.enabled != true)
        }
    }

    @ViewBuilder
    private var quickRepliesBar: some View {
        let pickup = unclaimedPickupToday
        let hasIncoming = currentMessages.last.map { !store.isMine($0) && !$0.deleted } ?? false
        if pickup != nil || hasIncoming {
            ScrollView(.horizontal) {
                HStack(spacing: Space.sm) {
                    if let pickup {
                        Button {
                            claimPickupFromChat(pickup)
                        } label: {
                            Label(claimingPickup ? "Claiming…" : "I'll pick up", systemImage: "car.fill")
                                .font(Typography.label.weight(.semibold))
                                .foregroundStyle(Palette.sdOnViolet)
                                .padding(.horizontal, Space.md)
                                .frame(minHeight: 38)
                                .background(Palette.sdViolet, in: Capsule())
                        }
                        .buttonStyle(PressableStyle())
                        .disabled(claimingPickup)
                        .accessibilityIdentifier("chat.quick.pickup")

                        quickReplyChip("What time?")
                        quickReplyChip("👍")
                    } else {
                        quickReplyChip("On my way")
                        quickReplyChip("Got it!")
                        quickReplyChip("👍")
                    }
                }
                .padding(.horizontal, Space.md)
                .padding(.vertical, Space.xs)
            }
            .scrollIndicators(.hidden)
            .background(Palette.sdPaper.opacity(0.95))
            .accessibilityIdentifier("chat.quickReplies")
        }
    }

    private func quickReplyChip(_ text: String) -> some View {
        Button {
            Haptics.selection()
            store.enqueueChatMessage(text: text, roomId: roomId)
            scrollToBottom(animated: true)
        } label: {
            Text(text)
                .font(Typography.label.weight(.semibold))
                .foregroundStyle(Palette.sdAction)
                .padding(.horizontal, Space.md)
                .frame(minHeight: 38)
                .background(Palette.sdWash, in: Capsule())
        }
        .buttonStyle(PressableStyle())
    }

    private func quotedReplyStrip(_ reply: ChatReplyReference) -> some View {
        HStack(spacing: Space.sm) {
            RoundedRectangle(cornerRadius: 2)
                .fill(Palette.sdViolet)
                .frame(width: 3, height: 30)
            VStack(alignment: .leading, spacing: 2) {
                Text("Replying to \(reply.senderName ?? "message")")
                    .font(Typography.caption.weight(.bold))
                    .foregroundStyle(Palette.sdAction)
                if let snippet = reply.snippet, !snippet.isEmpty {
                    Text(snippet)
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                        .lineLimit(1)
                }
            }
            Spacer(minLength: Space.sm)
            Button {
                Haptics.selection()
                replyTargets[roomId] = nil
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(Palette.sdMuted)
                    .frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Cancel reply")
            .accessibilityIdentifier("chat.replyStrip.cancel")
        }
        .padding(.horizontal, Space.md)
        .padding(.vertical, 4)
        .background(Palette.sdCard)
        .overlay(Divider().overlay(Palette.sdRule), alignment: .top)
        .accessibilityIdentifier("chat.replyStrip")
    }

    private func claimPickupFromChat(_ pickup: FamilyEvent) {
        guard !claimingPickup else { return }
        claimingPickup = true
        pickupBannerError = nil
        Task {
            let err = await store.claimPickup(eventId: pickup.id, action: "claim")
            claimingPickup = false
            if let err {
                pickupBannerError = err
                Haptics.notify(.error)
            } else {
                Haptics.notify(.success)
            }
        }
    }

    private func requestBuzz() {
        guard canBuzz else { return }
        composerFocused = false
        Haptics.selection()
        buzzAlert = .confirmation
    }

    private func sendBuzz() {
        guard !isSendingBuzz else { return }
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        let targetRoom = roomId
        let accountID = store.me?.id
        isSendingBuzz = true
        Task {
            do {
                try await store.sendBuzz(text: text, roomId: targetRoom)
                guard store.me?.id == accountID else { return }
                if drafts[targetRoom]?.trimmingCharacters(in: .whitespacesAndNewlines) == text {
                    drafts[targetRoom] = ""
                }
                Haptics.notify(.success)
            } catch {
                guard store.me?.id == accountID else { return }
                Haptics.notify(.error)
                if displayedRoomID == targetRoom { buzzAlert = .error(error.localizedDescription) }
            }
            isSendingBuzz = false
        }
    }

    private func consumeReply(for targetRoom: String) -> ChatReplyReference? {
        let quote = replyTargets[targetRoom]
        replyTargets[targetRoom] = nil
        return quote
    }

    private func sendOrHeart() {
        guard canSendMessage else { return }
        let targetRoom = roomId
        let trimmed = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        let payloadText = trimmed.isEmpty ? "❤️" : trimmed
        let quote = consumeReply(for: targetRoom)
        if !trimmed.isEmpty {
            drafts[targetRoom] = ""
        }
        Haptics.selection()
        store.enqueueChatMessage(text: payloadText, replyTo: quote, roomId: targetRoom)
        if !trimmed.isEmpty {
            composerFocused = true
        }
        scrollToBottom(animated: true)
    }

    private func sendSticker(_ sticker: ChatSticker) {
        let targetRoom = roomId
        let trimmed = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        let quote = consumeReply(for: targetRoom)
        drafts[targetRoom] = ""
        Haptics.impact(.light)
        store.enqueueChatMessage(text: trimmed, replyTo: quote, sticker: sticker, roomId: targetRoom)
        scrollToBottom(animated: true)
    }

    private func emptyState(icon: String, title: String, detail: String) -> some View {
        VStack(spacing: Space.md) {
            Image(systemName: icon).font(.system(size: 34, weight: .semibold)).foregroundStyle(Palette.sdViolet)
            Text(title).font(Typography.cardTitle).foregroundStyle(Palette.sdInk)
            Text(detail).font(Typography.body).foregroundStyle(Palette.sdMuted).multilineTextAlignment(.center)
        }
        .padding(Space.xl)
    }
}

extension ChatScreen where HeaderAccessory == EmptyView {
    init(roomId: String = familyRoomId) {
        self.init(roomId: roomId, headerAccessory: { EmptyView() })
    }
}

// MARK: - School Day fast-path composer

private struct SchoolDayChatComposer: View {
    @Binding var text: String
    @Binding var isFocused: Bool
    @Binding var keyboardDocked: Bool
    let placeholder: String
    let hasDraft: Bool
    let canSend: Bool
    let canBuzz: Bool
    let attachmentsEnabled: Bool
    let inputBottom: CGFloat
    let onSubmitOrHeart: () -> Void
    let onSmile: () -> Void
    let onGif: () -> Void
    let onBuzz: () -> Void
    let onShareHomework: () -> Void
    let onSharePlan: () -> Void
    let onSendAttachment: (ChatPickedAttachment) async throws -> Void
    let onSendVoice: (ChatPickedAttachment) async throws -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.scenePhase) private var scenePhase
    @State private var recorder = ChatVoiceRecorder()
    @State private var voiceSend: ((ChatPickedAttachment) async throws -> Void)?
    @State private var isSendingVoice = false
    @State private var failedVoice: ChatPickedAttachment?
    @State private var voiceError: String?
    @State private var voiceNotice: String?
    @State private var showMicDenied = false
    @State private var showsAttachments = false
    @State private var keyboardTop: CGFloat?
    @State private var restingBottom: CGFloat = 0
    @State private var lastKeyboardHeight: CGFloat = 300
    @State private var returningToKeyboard = false
    @FocusState private var fieldFocused: Bool
    @State private var pickerKind: PickerKind?
    @State private var isSendingAttachment = false
    @State private var attachmentError: String?
    @State private var failedAttachment: ChatPickedAttachment?
    @State private var pickedSend: ((ChatPickedAttachment) async throws -> Void)?

    private enum PickerKind: String, Identifiable {
        case photoVideo, camera, file
        var id: String { rawValue }
    }

    private var keyboardHeight: CGFloat { keyboardTop.map { max(0, restingBottom - $0) } ?? 0 }
    private var reservedHeight: CGFloat {
        showsAttachments || returningToKeyboard ? max(0, lastKeyboardHeight - keyboardHeight) : 0
    }

    var body: some View {
        VStack(spacing: 0) {
            if recorder.isRecording {
                ChatVoiceRecordingStrip(recorder: recorder,
                                        onCancel: cancelVoiceRecording,
                                        onSend: finishVoiceRecording)
                    .padding(.horizontal, Space.md).padding(.vertical, Space.sm)
                    .background(Palette.sdCard)
                    .overlay(Divider().overlay(Palette.sdRule), alignment: .top)
            } else {
                inputRow
            }

            ZStack(alignment: .top) {
                if attachmentsEnabled && showsAttachments {
                    attachmentPanel
                }
            }
            .frame(height: reservedHeight)
            .clipped()
        }
        .onChange(of: isFocused) { _, focused in
            if !focused {
                showsAttachments = false
                returningToKeyboard = false
                fieldFocused = false
            } else if !showsAttachments {
                fieldFocused = true
            }
        }
        .onChange(of: fieldFocused) { _, focused in
            if focused {
                if showsAttachments { returningToKeyboard = true }
                showsAttachments = false
                isFocused = true
            } else if !showsAttachments {
                isFocused = false
            }
        }
        .onChange(of: inputBottom, initial: true) { _, bottom in
            if !isFocused && !showsAttachments { restingBottom = bottom }
        }
        .onChange(of: keyboardHeight > 0 || showsAttachments || returningToKeyboard) { _, active in
            keyboardDocked = active
        }
        .onChange(of: keyboardHeight) { _, height in
            if height > 0 && !showsAttachments { lastKeyboardHeight = height }
        }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillChangeFrameNotification)) { notification in
            guard let frame = notification.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect,
                  let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first(where: { $0.activationState == .foregroundActive }),
                  let window = scene.windows.first(where: \.isKeyWindow) else { return }
            let converted = window.convert(frame, from: window.screen.coordinateSpace)
            let docked = converted.minY < window.bounds.maxY
                && converted.maxY >= window.bounds.maxY - 1
                && converted.width >= window.bounds.width * 0.8
            let duration = notification.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25
            withAnimation(reduceMotion ? nil : .easeOut(duration: duration)) {
                keyboardTop = docked && fieldFocused ? converted.minY : nil
                if fieldFocused { returningToKeyboard = false }
            }
        }
        .sheet(item: $pickerKind) { kind in
            switch kind {
            case .photoVideo: ComposerPhotoVideoPicker { handlePicked($0) }
            case .camera: ComposerCameraPicker { handlePicked($0) }
            case .file: ComposerDocumentPicker { handlePicked($0) }
            }
        }
        .alert("Attachment not sent", isPresented: Binding(
            get: { attachmentError != nil },
            set: { if !$0 { attachmentError = nil } }
        )) {
            Button("Cancel", role: .cancel) { discardFailedAttachment() }
            Button("Retry") {
                if let failedAttachment { handlePicked(failedAttachment) }
            }
        } message: {
            Text(attachmentError ?? "Please try again.")
        }
        .modifier(ChatVoiceComposerAlerts(voiceError: $voiceError,
                                          voiceNotice: $voiceNotice,
                                          showMicDenied: $showMicDenied,
                                          onRetry: { if let failedVoice { sendVoice(failedVoice) } },
                                          onDiscard: discardFailedVoice))
        .onChange(of: recorder.reachedLimit) { _, hit in
            if hit { finishVoiceRecording() }
        }
        .onChange(of: recorder.wasInterrupted) { _, interrupted in
            guard interrupted else { return }
            recorder.acknowledgeInterruption()
            voiceSend = nil
            voiceNotice = "Recording stopped because another app or a call needed the microphone. Nothing was sent."
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .background, recorder.isRecording {
                recorder.cancel()
                voiceSend = nil
            }
        }
        .onDisappear {
            if recorder.isRecording {
                recorder.cancel()
                voiceSend = nil
            }
        }
    }

    private var inputRow: some View {
        HStack(alignment: .bottom, spacing: Space.sm) {
            if attachmentsEnabled {
                Button {
                    Haptics.selection()
                    if showsAttachments {
                        returningToKeyboard = true
                        showsAttachments = false
                        fieldFocused = true
                    } else {
                        if keyboardHeight > 0 { lastKeyboardHeight = keyboardHeight }
                        showsAttachments = true
                        fieldFocused = false
                    }
                    isFocused = true
                } label: {
                    Group {
                        if isSendingAttachment || isSendingVoice {
                            ProgressView().tint(Palette.sdAction)
                        } else {
                            Image(systemName: showsAttachments ? "keyboard" : "plus")
                                .font(.system(size: 19, weight: .semibold))
                                .foregroundStyle(Palette.sdAction)
                        }
                    }
                    .frame(width: 44, height: 44)
                    .background(Palette.sdWash, in: Circle())
                }
                .buttonStyle(PressableStyle())
                .accessibilityLabel(showsAttachments ? "Show keyboard" : "More chat actions")
                .accessibilityIdentifier("chat.attachments.toggle")

                Button {
                    Haptics.selection()
                    showsAttachments = false
                    fieldFocused = false
                    onSmile()
                } label: {
                    Image(systemName: "face.smiling")
                        .font(.system(size: 19, weight: .semibold))
                        .foregroundStyle(Palette.sdMuted)
                        .frame(width: 44, height: 44)
                }
                .buttonStyle(PressableStyle())
                .accessibilityLabel("Stickers, emoji, and GIFs")
                .accessibilityIdentifier("chat.smile.toggle")
            }

            TextField(placeholder, text: $text, axis: .vertical)
                .font(.body)
                .foregroundStyle(Palette.sdInk)
                .lineLimit(1...5)
                .focused($fieldFocused)
                .onSubmit {
                    if hasDraft { onSubmitOrHeart() }
                }
                .padding(.horizontal, Space.md).padding(.vertical, 11)
                .background(Palette.sdCard2, in: RoundedRectangle(cornerRadius: 22))
                .overlay(RoundedRectangle(cornerRadius: 22).strokeBorder(Palette.sdRule, lineWidth: 1).allowsHitTesting(false))
                .accessibilityIdentifier("chat.composer")

            Button(action: onSubmitOrHeart) {
                Group {
                    if hasDraft {
                        Image(systemName: "paperplane.fill")
                            .font(.system(size: 17, weight: .semibold))
                            .foregroundStyle(Palette.sdOnViolet)
                    } else {
                        Text("❤️")
                            .font(.system(size: 20))
                    }
                }
                .frame(width: 44, height: 44)
                .background(hasDraft ? (canSend ? Palette.sdViolet : Palette.sdSubtle) : Palette.sdWash, in: Circle())
            }
            .disabled(!canSend)
            .buttonStyle(PressableStyle())
            .accessibilityLabel(hasDraft ? "Send message" : "Send a heart")
            .accessibilityIdentifier("chat.send")
        }
        .padding(.horizontal, Space.md).padding(.vertical, Space.sm)
        .background(Palette.sdCard)
        .overlay(Divider().overlay(Palette.sdRule), alignment: .top)
    }

    private var attachmentPanel: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 84), spacing: 12)], spacing: 16) {
                    panelAction("Photos", icon: "photo.on.rectangle.angled", color: Palette.blue, id: "photos") {
                        selectAttachment(.photoVideo)
                    }
                    if UIImagePickerController.isSourceTypeAvailable(.camera) {
                        panelAction("Camera", icon: "camera.fill", color: Palette.coral, id: "camera") {
                            selectAttachment(.camera)
                        }
                    }
                    panelAction("Files", icon: "doc.fill", color: Palette.teal, id: "files") {
                        selectAttachment(.file)
                    }
                    panelAction("Voice", icon: "mic.fill", color: Palette.sdAction, id: "voice") {
                        startVoiceRecording()
                    }
                    panelAction("Homework", icon: "book.closed.fill", color: Palette.sdAmberInk, id: "homework") {
                        closePanel()
                        onShareHomework()
                    }
                    panelAction("Share plan", icon: "calendar.badge.plus", color: Palette.sdPlanInk, id: "plan") {
                        closePanel()
                        onSharePlan()
                    }
                    panelAction("GIFs", icon: "face.smiling.fill", color: Palette.sdViolet, id: "gifs") {
                        closePanel()
                        onGif()
                    }
                    panelAction("Buzz", icon: "wave.3.right.circle.fill", color: Palette.amber, id: "buzz") {
                        closePanel()
                        onBuzz()
                    }
                    .disabled(!canBuzz)
                }
            }
            .padding(Space.lg)
        }
        .background(Palette.sdCard)
        .accessibilityIdentifier("chat.attachments.panel")
    }

    private func panelAction(_ title: String, icon: String, color: Color, id: String, action: @escaping () -> Void) -> some View {
        Button {
            Haptics.selection()
            action()
        } label: {
            VStack(spacing: 6) {
                Image(systemName: icon)
                    .font(.system(size: 23, weight: .semibold))
                    .foregroundStyle(color)
                    .frame(width: 54, height: 50)
                    .background(color.opacity(0.12), in: RoundedRectangle(cornerRadius: 16))
                Text(title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Palette.sdInk)
                    .lineLimit(1)
            }
            .frame(maxWidth: .infinity, minHeight: 76)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressableStyle())
        .disabled(isSendingAttachment)
        .accessibilityIdentifier("chat.attachments.\(id)")
    }

    private func closePanel() {
        isFocused = false
        fieldFocused = false
        showsAttachments = false
        returningToKeyboard = false
    }

    private func selectAttachment(_ kind: PickerKind) {
        closePanel()
        pickedSend = onSendAttachment
        pickerKind = kind
    }

    private func discardFailedAttachment() {
        if let failedAttachment { try? FileManager.default.removeItem(at: failedAttachment.url) }
        failedAttachment = nil
        attachmentError = nil
    }

    private func handlePicked(_ picked: ChatPickedAttachment?) {
        pickerKind = nil
        guard let picked, !isSendingAttachment else { return }
        let send = pickedSend ?? onSendAttachment
        isSendingAttachment = true
        attachmentError = nil
        Task { @MainActor in
            defer { isSendingAttachment = false }
            do {
                try await send(picked)
                try? FileManager.default.removeItem(at: picked.url)
                failedAttachment = nil
                Haptics.notify(.success)
            } catch {
                failedAttachment = picked
                Haptics.notify(.error)
                attachmentError = error.localizedDescription
            }
        }
    }

    private func startVoiceRecording() {
        guard attachmentsEnabled, !recorder.isRecording, !isSendingVoice else { return }
        Task { @MainActor in
            switch ChatVoiceRecorder.permission {
            case .denied:
                showMicDenied = true
                return
            case .undetermined:
                guard await ChatVoiceRecorder.requestPermission() else {
                    showMicDenied = true
                    return
                }
            case .granted:
                break
            }
            guard !recorder.isRecording else { return }
            ChatVoicePlayer.shared.stop()
            closePanel()
            voiceSend = onSendVoice
            do {
                try recorder.start()
                Haptics.impact(.light)
            } catch {
                voiceSend = nil
                Haptics.notify(.error)
                voiceNotice = ChatVoiceError.recordingFailed.localizedDescription
            }
        }
    }

    private func cancelVoiceRecording() {
        recorder.cancel()
        voiceSend = nil
        Haptics.selection()
    }

    private func finishVoiceRecording() {
        guard recorder.isRecording else { return }
        guard let clip = recorder.finish() else {
            voiceSend = nil
            voiceNotice = "That was too short to send. Tap Voice and talk a little longer."
            return
        }
        Haptics.impact(.light)
        sendVoice(ChatPickedAttachment(url: clip.url,
                                       mimeType: ChatVoiceMessage.mimeType,
                                       filename: ChatVoiceMessage.uploadFilename,
                                       durationMs: clip.durationMs))
    }

    private func sendVoice(_ recording: ChatPickedAttachment) {
        guard let send = voiceSend ?? Optional(onSendVoice), !isSendingVoice else { return }
        voiceSend = send
        isSendingVoice = true
        voiceError = nil
        Task { @MainActor in
            defer { isSendingVoice = false }
            do {
                try await send(recording)
                try? FileManager.default.removeItem(at: recording.url)
                failedVoice = nil
                voiceSend = nil
                Haptics.notify(.success)
            } catch {
                failedVoice = recording
                Haptics.notify(.error)
                voiceError = error.localizedDescription
            }
        }
    }

    private func discardFailedVoice() {
        if let failedVoice { try? FileManager.default.removeItem(at: failedVoice.url) }
        failedVoice = nil
        voiceError = nil
        voiceSend = nil
    }
}

// MARK: - Optimistic message row

private struct OptimisticChatRow: View {
    let item: OptimisticChatItem
    let onRetry: () -> Void
    let onDismiss: () -> Void

    var body: some View {
        HStack(alignment: .bottom, spacing: Space.sm) {
            Spacer(minLength: 36)
            VStack(alignment: .trailing, spacing: 4) {
                if let reply = item.replyTo {
                    QuotedReplyBubbleHeader(reply: reply, isMine: true)
                }

                if let sticker = item.sticker, let asset = sticker.assetName, UIImage(named: asset) != nil {
                    Image(asset)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 112, height: 112)
                        .accessibilityLabel(sticker.accessibilityLabel)
                }

                if !item.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    Text(item.text)
                        .font(.body)
                        .foregroundStyle(Palette.sdOnViolet)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.horizontal, 16).padding(.vertical, 11)
                        .background(Palette.sdViolet, in: UnevenRoundedRectangle(topLeadingRadius: 22, bottomLeadingRadius: 22, bottomTrailingRadius: 6, topTrailingRadius: 22))
                } else if let card = item.card {
                    Text(card.title ?? "Shared item")
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdInk)
                        .padding(.horizontal, 16).padding(.vertical, 11)
                        .background(Palette.sdWash, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                }

                HStack(spacing: Space.sm) {
                    if item.status == .failed {
                        Text(item.error ?? "Not sent")
                            .font(Typography.caption)
                            .foregroundStyle(Palette.frDanger)
                        Button("Retry", action: onRetry)
                            .font(Typography.caption.weight(.bold))
                            .foregroundStyle(Palette.sdAction)
                            .frame(minWidth: 44, minHeight: 32)
                            .accessibilityIdentifier("chat.optimistic.retry.\(item.clientMessageId)")
                        Button("Remove", action: onDismiss)
                            .font(Typography.caption)
                            .foregroundStyle(Palette.sdMuted)
                            .frame(minHeight: 32)
                    } else {
                        Text("Sending…")
                            .font(Typography.mono(10.5))
                            .foregroundStyle(Palette.sdMuted)
                            .accessibilityIdentifier("chat.optimistic.sending.\(item.clientMessageId)")
                    }
                }
                .padding(.horizontal, 6)
            }
        }
    }
}

private struct QuotedReplyBubbleHeader: View {
    let reply: ChatReplyReference
    let isMine: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let sender = reply.senderName, !sender.isEmpty {
                Text(sender)
                    .font(Typography.caption.weight(.bold))
                    .foregroundStyle(isMine ? Palette.sdOnViolet.opacity(0.9) : Palette.sdAction)
            }
            if let snippet = reply.snippet, !snippet.isEmpty {
                Text(snippet)
                    .font(Typography.caption)
                    .foregroundStyle(isMine ? Palette.sdOnViolet.opacity(0.8) : Palette.sdMuted)
                    .lineLimit(2)
            }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(isMine ? Color.white.opacity(0.16) : Palette.sdWash, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
    }
}

// MARK: - Share Homework & Share Plan sheets

private struct ShareHomeworkChatSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let onSelect: (HomeworkItem) -> Void

    private var items: [HomeworkItem] {
        let scoped = store.homework.filter { store.isParent || $0.kidId == store.me?.kidId }
        return StudyStartPriority.sorted(from: scoped) + scoped.filter(\.isDone)
    }

    var body: some View {
        NavigationStack {
            List {
                if items.isEmpty {
                    Text("No homework assignments available to share.")
                        .foregroundStyle(Palette.sdMuted)
                } else {
                    ForEach(items) { item in
                        Button {
                            Haptics.selection()
                            onSelect(item)
                            dismiss()
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(item.title)
                                    .font(Typography.body.weight(.semibold))
                                    .foregroundStyle(Palette.sdInk)
                                let kidName = store.isParent ? item.kidId.flatMap { id in store.kids.first(where: { $0.id == id })?.name } : nil
                                let meta = [kidName, item.subject, StudyStartPriority.shortDueLabel(for: item)]
                                    .compactMap { $0 }
                                    .joined(separator: " · ")
                                Text(meta)
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.sdMuted)
                            }
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        }
                    }
                }
            }
            .navigationTitle("Share homework")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

private struct SharePlanChatSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let onSelect: (AgendaItem) -> Void

    private var items: [AgendaItem] {
        Agenda.upcomingSections(
            events: store.visibleEvents,
            familyEvents: store.visibleFamilyEvents,
            homework: [],
            days: 7
        )
        .flatMap(\.items)
        .filter { $0.kind != .homework }
    }

    var body: some View {
        NavigationStack {
            List {
                if items.isEmpty {
                    Text("No upcoming plans this week to share.")
                        .foregroundStyle(Palette.sdMuted)
                } else {
                    ForEach(items) { item in
                        Button {
                            Haptics.selection()
                            onSelect(item)
                            dismiss()
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(item.title)
                                    .font(Typography.body.weight(.semibold))
                                    .foregroundStyle(Palette.sdInk)
                                let when = item.time.map { "\(Agenda.dayLabel(item.dayKey)) · \($0)" } ?? Agenda.dayLabel(item.dayKey)
                                Text(when)
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.sdMuted)
                            }
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        }
                    }
                }
            }
            .navigationTitle("Share a plan")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

// MARK: - Pickers for SchoolDayChatComposer

private struct ComposerCameraPicker: UIViewControllerRepresentable {
    let completion: (ChatPickedAttachment?) -> Void
    func makeCoordinator() -> Coordinator { Coordinator(completion: completion) }
    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.delegate = context.coordinator
        return picker
    }
    func updateUIViewController(_ uiViewController: UIImagePickerController, context: Context) {}
    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        let completion: (ChatPickedAttachment?) -> Void
        init(completion: @escaping (ChatPickedAttachment?) -> Void) { self.completion = completion }
        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { completion(nil) }
        func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
            guard let photo = info[.originalImage] as? UIImage,
                  let data = photo.jpegData(compressionQuality: 0.9) else { completion(nil); return }
            let url = FileManager.default.temporaryDirectory.appendingPathComponent("fam-camera-\(UUID().uuidString).jpg")
            do {
                try data.write(to: url, options: .atomic)
                completion(ChatPickedAttachment(url: url, mimeType: "image/jpeg"))
            } catch { completion(nil) }
        }
    }
}

private struct ComposerPhotoVideoPicker: UIViewControllerRepresentable {
    let completion: (ChatPickedAttachment?) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(completion: completion) }

    func makeUIViewController(context: Context) -> PHPickerViewController {
        var config = PHPickerConfiguration(photoLibrary: .shared())
        config.selectionLimit = 1
        config.filter = .any(of: [.images, .videos])
        let controller = PHPickerViewController(configuration: config)
        controller.delegate = context.coordinator
        return controller
    }

    func updateUIViewController(_ uiViewController: PHPickerViewController, context: Context) {}

    final class Coordinator: NSObject, PHPickerViewControllerDelegate {
        let completion: (ChatPickedAttachment?) -> Void
        init(completion: @escaping (ChatPickedAttachment?) -> Void) { self.completion = completion }

        func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
            guard let provider = results.first?.itemProvider else {
                picker.dismiss(animated: true) { self.completion(nil) }
                return
            }
            let identifier = provider.registeredTypeIdentifiers.first(where: {
                guard let type = UTType($0) else { return false }
                return type.conforms(to: .image) || type.conforms(to: .movie)
            }) ?? provider.registeredTypeIdentifiers.first
            guard let identifier else {
                picker.dismiss(animated: true) { self.completion(nil) }
                return
            }
            provider.loadFileRepresentation(forTypeIdentifier: identifier) { sourceURL, error in
                let picked = sourceURL.flatMap { Self.copyToTemporary($0, provider: provider, identifier: identifier) }
                DispatchQueue.main.async {
                    picker.dismiss(animated: true) { self.completion(error == nil ? picked : nil) }
                }
            }
        }

        private static func copyToTemporary(_ source: URL, provider: NSItemProvider, identifier: String) -> ChatPickedAttachment? {
            let type = UTType(identifier)
            let ext = source.pathExtension.isEmpty ? (type?.preferredFilenameExtension ?? "bin") : source.pathExtension
            let stem = (provider.suggestedName?.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty == false ? provider.suggestedName! : "attachment")
                .replacingOccurrences(of: "/", with: "-")
                .replacingOccurrences(of: "\\", with: "-")
            let filename = stem.lowercased().hasSuffix(".\(ext.lowercased())") ? stem : "\(stem).\(ext)"
            let destination = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString)-\(filename)")
            do {
                try FileManager.default.copyItem(at: source, to: destination)
                return ChatPickedAttachment(url: destination, mimeType: type?.preferredMIMEType ?? "application/octet-stream")
            } catch {
                return nil
            }
        }
    }
}

private struct ComposerDocumentPicker: UIViewControllerRepresentable {
    let completion: (ChatPickedAttachment?) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(completion: completion) }

    func makeUIViewController(context: Context) -> UIDocumentPickerViewController {
        let controller = UIDocumentPickerViewController(forOpeningContentTypes: [.item], asCopy: true)
        controller.allowsMultipleSelection = false
        controller.delegate = context.coordinator
        return controller
    }

    func updateUIViewController(_ uiViewController: UIDocumentPickerViewController, context: Context) {}

    final class Coordinator: NSObject, UIDocumentPickerDelegate {
        let completion: (ChatPickedAttachment?) -> Void
        init(completion: @escaping (ChatPickedAttachment?) -> Void) { self.completion = completion }

        func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
            completion(nil)
        }

        func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
            guard let source = urls.first else { completion(nil); return }
            let name = source.lastPathComponent.isEmpty ? "attachment" : source.lastPathComponent
            let destination = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString)-\(name)")
            let accessed = source.startAccessingSecurityScopedResource()
            defer { if accessed { source.stopAccessingSecurityScopedResource() } }
            do {
                try FileManager.default.copyItem(at: source, to: destination)
                let type = UTType(filenameExtension: source.pathExtension)
                completion(ChatPickedAttachment(url: destination, mimeType: type?.preferredMIMEType ?? "application/octet-stream"))
            } catch {
                completion(nil)
            }
        }
    }
}

// MARK: - Chat tab entry point + compact room switcher

struct ChatTabHost: View {
    @Environment(AppStore.self) private var store
    @State private var selectedRoomId = familyRoomId
    @State private var isResolvingPendingRoom = false

    var body: some View {
        ChatScreen(roomId: selectedRoomId) {
            if store.chatRooms.count > 1 {
                ChatRoomSwitcher(rooms: store.chatRooms, selection: $selectedRoomId)
            }
        }
        .accessibilityElement(children: .contain)
        .onAppear {
            selectDefaultRoomIfNeeded()
            consumePendingRoom()
        }
        .onChange(of: store.chatRooms.map(\.roomId)) { _, _ in
            selectDefaultRoomIfNeeded()
            consumePendingRoom()
        }
        .onChange(of: store.pendingChatRoomId) { _, _ in consumePendingRoom() }
    }

    private func consumePendingRoom() {
        guard let roomId = store.pendingChatRoomId else { return }
        if store.chatRooms.contains(where: { $0.roomId == roomId }) {
            selectedRoomId = roomId
            store.pendingChatRoomId = nil
            return
        }
        guard !isResolvingPendingRoom else { return }
        isResolvingPendingRoom = true
        Task {
            let refreshed = await store.refreshChatRooms()
            isResolvingPendingRoom = false
            guard store.pendingChatRoomId == roomId else { return }
            if store.chatRooms.contains(where: { $0.roomId == roomId }) {
                selectedRoomId = roomId
                store.pendingChatRoomId = nil
            } else if refreshed {
                store.pendingChatRoomId = nil
            }
        }
    }

    private func selectDefaultRoomIfNeeded() {
        guard !store.chatRooms.contains(where: { $0.roomId == selectedRoomId }) else { return }
        selectedRoomId = store.chatRooms.first(where: { $0.roomId == familyRoomId })?.roomId
            ?? store.chatRooms.first?.roomId
            ?? familyRoomId
    }
}

/// Separate, scrollable room tabs keep unread counts visible without a menu.
struct ChatRoomSwitcher: View {
    @Environment(AppStore.self) private var store
    let rooms: [ChatRoom]
    @Binding var selection: String

    private static func icon(for room: ChatRoom) -> String {
        if room.roomId == familyRoomId { return "person.2.fill" }
        if room.roomId == "hermes" || room.kind == "assistant" { return "sparkles" }
        return "airplane"
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal) {
                HStack(spacing: Space.sm) {
                    ForEach(rooms) { room in
                        roomButton(room).id(room.roomId)
                    }
                }
            }
            .scrollIndicators(.hidden)
            .accessibilityIdentifier("chat.rooms")
            .onAppear { proxy.scrollTo(selection) }
            .onChange(of: selection) { _, roomID in proxy.scrollTo(roomID) }
        }
    }

    private func effectiveUnread(for room: ChatRoom) -> Int {
        let localUnread = store.unreadCount(for: room.roomId)
        if store.messagesByRoom[room.roomId] != nil || store.activeRoomId == room.roomId {
            return localUnread
        }
        return max(localUnread, room.unreadCount ?? 0)
    }

    private func roomButton(_ room: ChatRoom) -> some View {
        let selected = room.roomId == selection
        let unread = effectiveUnread(for: room)
        let title = room.roomId == familyRoomId ? "Family" : room.title
        return Button {
            Haptics.selection()
            selection = room.roomId
            store.markChatRead(room.roomId)
        } label: {
            HStack(spacing: 6) {
                Label(title, systemImage: Self.icon(for: room))
                if unread > 0 {
                    Text(unread, format: .number)
                        .monospacedDigit()
                        .padding(.horizontal, 6).padding(.vertical, 2)
                        .foregroundStyle(Palette.sdOnViolet)
                        .background(Palette.sdViolet, in: Capsule())
                }
            }
            .font(Typography.label.weight(.semibold))
            .fixedSize(horizontal: true, vertical: false)
            .padding(.horizontal, 14).padding(.vertical, 8)
            .frame(minHeight: 44)
            .foregroundStyle(selected ? Palette.sdAction : Palette.sdMuted)
            .background(selected ? Palette.sdWash : Palette.sdCard, in: Capsule())
            .overlay(Capsule().strokeBorder(selected ? Palette.sdViolet : Palette.sdRule, lineWidth: selected ? 1.5 : 1))
        }
        .buttonStyle(.plain)
        .accessibilityLabel(title)
        .accessibilityValue(unread == 0 ? "No unread messages" : "\(unread) unread \(unread == 1 ? "message" : "messages")")
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityIdentifier("chat.room.\(room.roomId)")
    }
}

/// Wrappers so an id can drive a `.sheet(item:)`.
struct HWRef: Identifiable { let id: String }
struct EVRef: Identifiable { let id: String }
struct NewEventReq: Identifiable {
    let id = UUID()
    let messageId: String
    let title: String
    let time: String?
}
struct NewShoppingReq: Identifiable {
    let id = UUID()
    let messageId: String
    let text: String
}
private struct MealPlanRef: Identifiable {
    let id: String
    let dateMode: MealPlanDateMode
}
struct TripItineraryRef: Identifiable {
    let tripId: String
    let messageId: String

    var id: String { "\(tripId):\(messageId)" }
}

// MARK: - Cuety meal-plan review

private enum MealPlanDateMode: Equatable {
    case weekly
    case today
    case tomorrow

    init(messageText: String) {
        self = .weekly

        for rawLine in messageText.split(whereSeparator: \.isNewline) {
            let line = rawLine.trimmingCharacters(in: .whitespaces)
            let hashes = line.prefix(while: { $0 == "#" })
            guard (1...6).contains(hashes.count),
                  line.dropFirst(hashes.count).first?.isWhitespace == true else { continue }

            let heading = String(line.dropFirst(hashes.count)).trimmingCharacters(in: .whitespaces)
            let normalized = heading.lowercased()
            guard normalized.range(of: "\\bmeal\\s+plan\\b", options: .regularExpression) != nil else { continue }

            let isToday = normalized.range(of: "\\btoday(?:['’]s)?\\b", options: .regularExpression) != nil
            let isTomorrow = normalized.range(of: "\\btomorrow(?:['’]s)?\\b", options: .regularExpression) != nil
            switch (isToday, isTomorrow) {
            case (true, false):
                self = .today
                return
            case (false, true):
                self = .tomorrow
                return
            default:
                continue
            }
        }
    }
}

private struct MealPlanDayGroup: Identifiable {
    let date: String
    let items: [MealPlanPreviewItem]

    var id: String { date }
}

private struct MealPlanReviewSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    let messageId: String
    let dateMode: MealPlanDateMode

    @State private var selectedStartDate: Date
    @State private var preview: MealPlanPreviewResponse?
    @State private var isLoading = false
    @State private var isSaving = false
    @State private var replaceExisting = false
    @State private var errorMessage: String?
    @State private var successMessage: String?
    @State private var requestToken = UUID()

    private static let slotOrder = ["breakfast", "lunch", "dinner"]

    init(messageId: String, dateMode: MealPlanDateMode) {
        self.messageId = messageId
        self.dateMode = dateMode
        _selectedStartDate = State(initialValue: Self.initialDate(for: dateMode))
    }

    private var startDate: String { Self.ymd(for: selectedStartDate, calendar: .autoupdatingCurrent) }
    private var blockedKeys: Set<String> {
        Set(preview?.blocked.map { $0.key } ?? [])
    }
    private var conflictKeys: Set<String> {
        Set(preview?.conflicts.map { $0.key } ?? [])
    }
    private var safeImportCount: Int {
        (preview?.items ?? []).filter { !blockedKeys.contains($0.key) }.count
    }
    private var dayGroups: [MealPlanDayGroup] {
        let groups = Dictionary(grouping: preview?.items ?? [], by: { $0.date })
        return groups.keys.sorted().map { date in
            let items = (groups[date] ?? []).sorted { lhs, rhs in
                let left = Self.slotOrder.firstIndex(of: lhs.slot) ?? Self.slotOrder.count
                let right = Self.slotOrder.firstIndex(of: rhs.slot) ?? Self.slotOrder.count
                return left == right ? lhs.slot < rhs.slot : left < right
            }
            return MealPlanDayGroup(date: date, items: items)
        }
    }
    private var isAlreadyImported: Bool {
        successMessage != nil || preview?.imported == true
    }
    private var canConfirm: Bool {
        guard let preview else { return false }
        return !isAlreadyImported
            && !isLoading
            && !isSaving
            && successMessage == nil
            && safeImportCount > 0
            && (preview.conflicts.isEmpty || replaceExisting)
    }

    private var dateBinding: Binding<Date> {
        Binding(
            get: { selectedStartDate },
            set: { selectedStartDate = dateMode == .weekly ? Self.monday(on: $0) : $0 }
        )
    }

    private var datePickerLabel: String {
        dateMode == .weekly ? "Week starting Monday" : "Meal date"
    }

    private var datePickerFooter: String {
        dateMode == .weekly
            ? "Choose the Monday for this meal plan. Changing it refreshes the preview."
            : "Choose a meal date. Changing it refreshes the preview."
    }

    private var dateAccessibilityLabel: String {
        dateMode == .weekly ? "Week starts \(startDate)" : "Meal date \(startDate)"
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    DatePicker(datePickerLabel, selection: dateBinding, displayedComponents: .date)
                        .disabled(isLoading || isSaving || isAlreadyImported)
                        .accessibilityLabel(datePickerLabel)
                    Text(startDate)
                        .font(Typography.monoSmall)
                        .foregroundStyle(Palette.textSecond)
                        .accessibilityLabel(dateAccessibilityLabel)
                } footer: {
                    Text(datePickerFooter)
                }

                if isLoading {
                    Section {
                        HStack(spacing: Space.sm) {
                            ProgressView().tint(Palette.accent)
                            Text("Loading meal-plan preview…")
                                .font(Typography.body)
                                .foregroundStyle(Palette.textSecond)
                        }
                        .frame(minHeight: 44, alignment: .leading)
                    }
                }

                if let errorMessage {
                    Section {
                        Label {
                            Text(errorMessage)
                                .font(Typography.body)
                                .fixedSize(horizontal: false, vertical: true)
                        } icon: {
                            Image(systemName: "exclamationmark.triangle.fill")
                        }
                        .foregroundStyle(Palette.coral)
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("Meal-plan error: \(errorMessage)")
                    }
                }

                if let successMessage {
                    Section {
                        Label {
                            Text(successMessage)
                                .font(Typography.body)
                                .fixedSize(horizontal: false, vertical: true)
                        } icon: {
                            Image(systemName: "checkmark.circle.fill")
                        }
                        .foregroundStyle(Palette.green)
                        Button("Done") { dismiss() }
                            .frame(minHeight: 44, alignment: .leading)
                            .accessibilityHint("Closes the meal-plan review")
                    }
                } else if preview?.imported == true {
                    Section {
                        Label {
                            Text("This meal plan is already in Meals.")
                                .font(Typography.body)
                                .fixedSize(horizontal: false, vertical: true)
                        } icon: {
                            Image(systemName: "checkmark.circle.fill")
                        }
                        .foregroundStyle(Palette.green)
                        Button("Done") { dismiss() }
                            .frame(minHeight: 44, alignment: .leading)
                            .accessibilityHint("Closes the meal-plan review")
                    }
                }

                if let preview, !isLoading {
                    previewSections(preview)
                }
            }
            .navigationTitle("Review meal plan")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(isAlreadyImported ? "Done" : "Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(isSaving ? "Adding…" : "Add safe meals") { importMealPlan() }
                        .fontWeight(.bold)
                        .disabled(!canConfirm)
                }
            }
        }
        .task { requestPreview() }
        .onChange(of: selectedStartDate) { _, _ in requestPreview() }
    }

    @ViewBuilder
    private func previewSections(_ preview: MealPlanPreviewResponse) -> some View {
        if preview.imported {
            Section("Meals already in Meals") {
                Text("This draft has already been added. No new meals will be written.")
                    .font(Typography.body)
                    .foregroundStyle(Palette.textSecond)
                    .fixedSize(horizontal: false, vertical: true)
            }
        } else {
            Section("Preview") {
                Text(safeImportCount == 1
                     ? "1 safe meal can be added."
                     : "\(safeImportCount) safe meals can be added.")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(safeImportCount > 0 ? Palette.text : Palette.textSecond)
                    .fixedSize(horizontal: false, vertical: true)

                if preview.items.isEmpty {
                    Text("No meals were parsed for this week.")
                        .font(Typography.body)
                        .foregroundStyle(Palette.textSecond)
                        .fixedSize(horizontal: false, vertical: true)
                } else {
                    ForEach(dayGroups) { group in
                        VStack(alignment: .leading, spacing: Space.sm) {
                            Text(Self.dateHeading(group.date))
                                .font(Typography.cardTitle)
                                .foregroundStyle(Palette.text)
                                .accessibilityAddTraits(.isHeader)
                            ForEach(group.items) { item in
                                mealRow(item)
                                if item.id != group.items.last?.id {
                                    Divider().overlay(Palette.border)
                                }
                            }
                        }
                        .padding(.vertical, Space.xs)
                    }
                }
            }

            if !preview.blocked.isEmpty {
                Section("Blocked (\(preview.blocked.count))") {
                    ForEach(preview.blocked) { item in
                        VStack(alignment: .leading, spacing: Space.xs) {
                            Text("\(Self.dateHeading(item.date)) · \(Self.slotLabel(item.slot))")
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(Palette.textSecond)
                            Text(item.title)
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.text)
                                .fixedSize(horizontal: false, vertical: true)
                            Text(item.reason)
                                .font(Typography.caption)
                                .foregroundStyle(Palette.coral)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("Blocked \(item.title), \(item.reason)")
                    }
                }
            }

            if !preview.conflicts.isEmpty {
                Section("Conflicts (\(preview.conflicts.count))") {
                    ForEach(preview.conflicts) { conflict in
                        VStack(alignment: .leading, spacing: Space.xs) {
                            Text("\(Self.dateHeading(conflict.date)) · \(Self.slotLabel(conflict.slot))")
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(Palette.textSecond)
                            Text(conflict.title)
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.text)
                                .fixedSize(horizontal: false, vertical: true)
                            Text("Existing: \(conflict.existingTitle)")
                                .font(Typography.caption)
                                .foregroundStyle(Palette.warn)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("Conflict for \(conflict.title). Existing meal: \(conflict.existingTitle)")
                    }
                    Toggle("Replace meals already in these slots", isOn: $replaceExisting)
                        .disabled(isLoading || isSaving)
                        .frame(minHeight: 44, alignment: .leading)
                }
            }
        }
    }

    private func mealRow(_ item: MealPlanPreviewItem) -> some View {
        let isBlocked = blockedKeys.contains(item.key)
        let isConflict = conflictKeys.contains(item.key)
        return HStack(alignment: .top, spacing: Space.sm) {
            Text(Self.slotLabel(item.slot))
                .font(Typography.caption.weight(.semibold))
                .foregroundStyle(Palette.accent)
                .frame(width: 72, alignment: .leading)
            Text(item.title)
                .font(Typography.body)
                .foregroundStyle(Palette.text)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: Space.xs)
            if isBlocked {
                Image(systemName: "nosign")
                    .foregroundStyle(Palette.coral)
                    .accessibilityHidden(true)
            } else if isConflict {
                Image(systemName: "exclamationmark.circle")
                    .foregroundStyle(Palette.warn)
                    .accessibilityHidden(true)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(Self.slotLabel(item.slot)): \(item.title)\(isBlocked ? ", blocked" : isConflict ? ", conflicts with an existing meal" : "")")
    }

    private func requestPreview() {
        let token = UUID()
        requestToken = token
        isLoading = true
        preview = nil
        errorMessage = nil
        successMessage = nil
        replaceExisting = false
        let startDate = self.startDate
        let appStore = store

        Task { @MainActor in
            do {
                let response = try await appStore.previewHermesMealPlan(messageId: messageId, startDate: startDate)
                guard !Task.isCancelled, requestToken == token else { return }
                preview = response
                isLoading = false
            } catch {
                guard !Task.isCancelled, requestToken == token else { return }
                errorMessage = error.localizedDescription
                isLoading = false
            }
        }
    }

    private func importMealPlan() {
        guard canConfirm else { return }
        isSaving = true
        errorMessage = nil
        let startDate = self.startDate
        let appStore = store
        let replaceExisting = self.replaceExisting

        Task { @MainActor in
            do {
                let response = try await appStore.importHermesMealPlan(messageId: messageId,
                                                                        startDate: startDate,
                                                                        replaceExisting: replaceExisting)
                guard !Task.isCancelled else {
                    isSaving = false
                    return
                }
                let count = response.importedEntries.count
                if response.existing {
                    successMessage = count == 1
                        ? "This meal plan was already in Meals (1 meal)."
                        : "This meal plan was already in Meals (\(count) meals)."
                } else {
                    successMessage = count == 1
                        ? "Added 1 meal to Meals."
                        : "Added \(count) meals to Meals."
                }
                if !response.blocked.isEmpty {
                    successMessage? += " \(response.blocked.count) item\(response.blocked.count == 1 ? " was" : "s were") blocked by the server."
                }
                isSaving = false
            } catch {
                if Task.isCancelled {
                    isSaving = false
                    return
                }
                errorMessage = error.localizedDescription
                isSaving = false
            }
        }
    }

    private static func initialDate(for mode: MealPlanDateMode,
                                    calendar: Calendar = .autoupdatingCurrent,
                                    now: Date = Date()) -> Date {
        let today = calendar.startOfDay(for: now)
        switch mode {
        case .today:
            return today
        case .tomorrow:
            return calendar.date(byAdding: .day, value: 1, to: today) ?? today
        case .weekly:
            return nextMonday(calendar: calendar, now: now)
        }
    }

    private static func nextMonday(calendar: Calendar = .autoupdatingCurrent, now: Date = Date()) -> Date {
        let today = calendar.startOfDay(for: now)
        let weekday = calendar.component(.weekday, from: today)
        let daysUntilMonday = (2 - weekday + 7) % 7
        let offset = daysUntilMonday == 0 ? 7 : daysUntilMonday
        return calendar.date(byAdding: .day, value: offset, to: today) ?? today
    }

    private static func monday(on date: Date, calendar: Calendar = .autoupdatingCurrent) -> Date {
        let day = calendar.startOfDay(for: date)
        let weekday = calendar.component(.weekday, from: day)
        let daysSinceMonday = (weekday + 5) % 7
        return calendar.date(byAdding: .day, value: -daysSinceMonday, to: day) ?? day
    }

    private static func ymd(for date: Date, calendar: Calendar = .autoupdatingCurrent) -> String {
        let components = calendar.dateComponents([.year, .month, .day], from: calendar.startOfDay(for: date))
        return String(format: "%04d-%02d-%02d", components.year ?? 0, components.month ?? 0, components.day ?? 0)
    }

    private static func dateHeading(_ value: String) -> String {
        let parts = value.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return value }
        var components = DateComponents()
        components.year = parts[0]
        components.month = parts[1]
        components.day = parts[2]
        let calendar = Calendar.current
        guard let date = calendar.date(from: components) else { return value }
        let weekday = calendar.component(.weekday, from: date)
        let name = calendar.weekdaySymbols.indices.contains(weekday - 1)
            ? calendar.weekdaySymbols[weekday - 1]
            : "Date"
        return "\(name) · \(value)"
    }

    private static func slotLabel(_ value: String) -> String {
        value.isEmpty ? "Meal" : value.capitalized
    }
}

// MARK: - Cuety Trip itinerary review

private struct TripItineraryReviewEntry: Identifiable {
    let item: TripItineraryImportItem
    let duplicate: TripItineraryDuplicate?
    let sourceOrder: Int

    var id: String { "\(item.key)-\(sourceOrder)" }
}

private struct TripItineraryDayGroup: Identifiable {
    let date: String
    let entries: [TripItineraryReviewEntry]

    var id: String { date }
}

private struct TripItineraryReviewSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    let tripId: String
    let messageId: String

    @State private var preview: TripItineraryPreviewResponse?
    @State private var isLoading = false
    @State private var isSaving = false
    @State private var errorMessage: String?
    @State private var successMessage: String?
    @State private var requestToken = UUID()

    private var sheetID: String { "\(tripId):\(messageId)" }
    private var duplicateKeys: Set<String> {
        Set(preview?.duplicates.map { $0.key } ?? [])
    }
    private var safeImportCount: Int {
        (preview?.items ?? []).filter { !duplicateKeys.contains($0.key) }.count
    }
    private var isComplete: Bool {
        successMessage != nil || preview?.imported == true
    }
    private var canConfirm: Bool {
        guard let preview else { return false }
        return !isLoading
            && !isSaving
            && !preview.imported
            && successMessage == nil
            && safeImportCount > 0
    }

    private var dayGroups: [TripItineraryDayGroup] {
        guard let preview else { return [] }

        var duplicateByKey: [String: TripItineraryDuplicate] = [:]
        for duplicate in preview.duplicates {
            duplicateByKey[duplicate.key] = duplicate
        }

        var entries: [TripItineraryReviewEntry] = []
        var knownKeys = Set<String>()
        for (sourceOrder, item) in preview.items.enumerated() {
            entries.append(TripItineraryReviewEntry(item: item,
                                                    duplicate: duplicateByKey[item.key],
                                                    sourceOrder: sourceOrder))
            knownKeys.insert(item.key)
        }

        var sourceOrder = entries.count
        for duplicate in preview.duplicates where !knownKeys.contains(duplicate.key) {
            let item = TripItineraryImportItem(key: duplicate.key,
                                               date: duplicate.date,
                                               time: duplicate.time,
                                               title: duplicate.title,
                                               category: duplicate.category,
                                               note: duplicate.note)
            entries.append(TripItineraryReviewEntry(item: item,
                                                    duplicate: duplicate,
                                                    sourceOrder: sourceOrder))
            knownKeys.insert(duplicate.key)
            sourceOrder += 1
        }

        let grouped = Dictionary(grouping: entries, by: { $0.item.date })
        return grouped.keys.sorted().map { date in
            let sorted = Self.sortEntries(grouped[date] ?? [])
            return TripItineraryDayGroup(
                date: date,
                entries: sorted
            )
        }
    }

    var body: some View {
        NavigationStack {
            Form {
                if isLoading {
                    Section {
                        HStack(spacing: Space.sm) {
                            ProgressView()
                            Text("Loading itinerary preview…")
                                .font(Typography.body)
                                .foregroundStyle(Palette.textSecond)
                        }
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("Loading itinerary preview")
                    }
                }

                if let errorMessage {
                    Section("Could not complete request") {
                        VStack(alignment: .leading, spacing: Space.sm) {
                            Label {
                                Text(errorMessage)
                                    .font(Typography.body)
                                    .fixedSize(horizontal: false, vertical: true)
                            } icon: {
                                Image(systemName: "exclamationmark.triangle.fill")
                            }
                            .foregroundStyle(Palette.coral)
                            .accessibilityElement(children: .combine)
                            .accessibilityLabel("Itinerary error: \(errorMessage)")

                            if preview == nil && !isLoading {
                                Button("Retry preview") { requestPreview() }
                                    .frame(minHeight: 44, alignment: .leading)
                                    .accessibilityHint("Requests the itinerary preview again")
                            } else if !isSaving && !isComplete {
                                Text("You can try adding the itinerary again.")
                                    .font(Typography.caption)
                                    .foregroundStyle(Palette.textSecond)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                }

                if let preview, !isLoading {
                    Section("Preview") {
                        if preview.imported {
                            Text("This itinerary was already added to this Trip. No new activities will be written.")
                                .font(Typography.body)
                                .foregroundStyle(Palette.textSecond)
                                .fixedSize(horizontal: false, vertical: true)
                        } else if safeImportCount == 0 {
                            Text("No new activities can be added. The proposed activities are already on the itinerary.")
                                .font(Typography.body)
                                .foregroundStyle(Palette.textSecond)
                                .fixedSize(horizontal: false, vertical: true)
                        } else {
                            Text(safeImportCount == 1
                                 ? "1 new activity can be added to this Trip."
                                 : "\(safeImportCount) new activities can be added to this Trip.")
                                .font(Typography.body.weight(.semibold))
                                .foregroundStyle(Palette.text)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }

                    if dayGroups.isEmpty {
                        Section {
                            Text("No activities were found in this itinerary draft.")
                                .font(Typography.body)
                                .foregroundStyle(Palette.textSecond)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    } else {
                        ForEach(dayGroups) { group in
                            Section {
                                ForEach(group.entries) { entry in
                                    itineraryRow(entry)
                                }
                            } header: {
                                Text(Self.dateHeading(group.date))
                                    .font(Typography.cardTitle)
                                    .foregroundStyle(Palette.text)
                                    .accessibilityAddTraits(.isHeader)
                            }
                        }
                    }
                }

                if let successMessage {
                    Section("Import complete") {
                        Label {
                            Text(successMessage)
                                .font(Typography.body)
                                .fixedSize(horizontal: false, vertical: true)
                        } icon: {
                            Image(systemName: "checkmark.circle.fill")
                        }
                        .foregroundStyle(Palette.green)
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("Itinerary import complete: \(successMessage)")
                        Button("Done") { dismiss() }
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                            .accessibilityHint("Acknowledges the result and closes the itinerary review")
                    }
                } else if preview?.imported == true {
                    Section("Already imported") {
                        Label {
                            Text("This itinerary is already on the Trip itinerary.")
                                .font(Typography.body)
                                .fixedSize(horizontal: false, vertical: true)
                        } icon: {
                            Image(systemName: "checkmark.circle.fill")
                        }
                        .foregroundStyle(Palette.green)
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("This itinerary is already on the Trip itinerary")
                        Button("Done") { dismiss() }
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                            .accessibilityHint("Acknowledges the result and closes the itinerary review")
                    }
                }
            }
            .navigationTitle("Review itinerary")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(isComplete ? "Done" : "Cancel") { dismiss() }
                        .frame(minHeight: 44)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(isSaving ? "Adding…" : "Add to Itinerary") { importItinerary() }
                        .fontWeight(.bold)
                        .disabled(!canConfirm)
                        .accessibilityHint("Adds only activities that are not already on the Trip itinerary")
                }
            }
        }
        .task(id: sheetID) { requestPreview() }
    }

    private func itineraryRow(_ entry: TripItineraryReviewEntry) -> some View {
        let item = entry.item
        let category = item.category.trimmingCharacters(in: .whitespacesAndNewlines)
        let note = item.note.trimmingCharacters(in: .whitespacesAndNewlines)
        return VStack(alignment: .leading, spacing: Space.xs) {
            HStack(alignment: .firstTextBaseline, spacing: Space.sm) {
                Text(Self.displayTime(item.time))
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle(Palette.accent)
                    .frame(minWidth: 68, alignment: .leading)
                Text(item.title)
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.text)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if !category.isEmpty {
                Text("Category: \(category.capitalized)")
                    .font(Typography.caption)
                    .foregroundStyle(Palette.textSecond)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if !note.isEmpty {
                Text("Note: \(note)")
                    .font(Typography.caption)
                    .foregroundStyle(Palette.textSecond)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if let duplicate = entry.duplicate {
                Divider().overlay(Palette.border)
                Label("Already on itinerary", systemImage: "checkmark.circle")
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle(Palette.textSecond)
                Text("Existing: \(duplicate.existingTitle)")
                    .font(Typography.caption)
                    .foregroundStyle(Palette.textSecond)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(Self.accessibilityLabel(for: entry))
    }

    private func requestPreview() {
        let token = UUID()
        requestToken = token
        preview = nil
        isLoading = true
        isSaving = false
        errorMessage = nil
        successMessage = nil
        let tripId = self.tripId
        let messageId = self.messageId
        let appStore = store

        Task { @MainActor in
            do {
                let response = try await appStore.previewHermesTripItinerary(tripId: tripId,
                                                                              messageId: messageId)
                guard requestToken == token, !Task.isCancelled else { return }
                preview = response
                isLoading = false
            } catch {
                guard requestToken == token, !Task.isCancelled else { return }
                errorMessage = error.localizedDescription
                isLoading = false
            }
        }
    }

    private func importItinerary() {
        guard canConfirm else { return }
        let token = UUID()
        requestToken = token
        isSaving = true
        errorMessage = nil
        let tripId = self.tripId
        let messageId = self.messageId
        let appStore = store

        Task { @MainActor in
            do {
                let response = try await appStore.importHermesTripItinerary(tripId: tripId,
                                                                             messageId: messageId)
                guard requestToken == token else { return }
                isSaving = false
                guard !Task.isCancelled else { return }
                successMessage = Self.successText(for: response)
            } catch {
                guard requestToken == token else { return }
                isSaving = false
                guard !Task.isCancelled else { return }
                errorMessage = error.localizedDescription
            }
        }
    }

    private static func successText(for response: TripItineraryImportResponse) -> String {
        let importedCount = response.importedItems.count
        let duplicateCount = response.skippedDuplicates.count

        if response.existing {
            return "This itinerary was already added to this Trip's itinerary."
        }
        if importedCount > 0 {
            var text = importedCount == 1
                ? "Added 1 new activity to this Trip's itinerary."
                : "Added \(importedCount) new activities to this Trip's itinerary."
            if duplicateCount > 0 {
                text += duplicateCount == 1
                    ? " 1 duplicate was skipped."
                    : " \(duplicateCount) duplicates were skipped."
            }
            return text
        }
        if duplicateCount > 0 {
            return duplicateCount == 1
                ? "No new activities were added. The activity was already on the itinerary."
                : "No new activities were added. All \(duplicateCount) activities were already on the itinerary."
        }
        return "The itinerary import completed, but no new activities were added."
    }

    private static func sortEntries(_ entries: [TripItineraryReviewEntry]) -> [TripItineraryReviewEntry] {
        entries.sorted { lhs, rhs in
            let left = normalizedTime(lhs.item.time)
            let right = normalizedTime(rhs.item.time)
            if let left, let right, left != right { return left < right }
            if left != nil && right == nil { return true }
            if left == nil && right != nil { return false }
            return lhs.sourceOrder < rhs.sourceOrder
        }
    }

    private static func normalizedTime(_ value: String) -> String? {
        let text = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty,
              let regex = try? NSRegularExpression(pattern: #"(?i)^\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*$"#),
              let match = regex.firstMatch(in: text, range: NSRange(location: 0, length: (text as NSString).length)) else {
            return nil
        }

        let nsText = text as NSString
        let hour = Int(nsText.substring(with: match.range(at: 1))) ?? -1
        let minuteRange = match.range(at: 2)
        let meridiemRange = match.range(at: 3)
        let hasMinute = minuteRange.location != NSNotFound
        let hasMeridiem = meridiemRange.location != NSNotFound
        var normalizedHour = hour
        let minute = hasMinute ? (Int(nsText.substring(with: minuteRange)) ?? -1) : 0

        if hasMeridiem {
            guard hour >= 1, hour <= 12, minute >= 0, minute <= 59 else { return nil }
            let meridiem = nsText.substring(with: meridiemRange).lowercased()
            if meridiem == "am" {
                if normalizedHour == 12 { normalizedHour = 0 }
            } else if normalizedHour != 12 {
                normalizedHour += 12
            }
        } else {
            guard hasMinute, hour >= 0, hour <= 23, minute >= 0, minute <= 59 else { return nil }
        }
        return String(format: "%02d:%02d", normalizedHour, minute)
    }

    private static func displayTime(_ value: String) -> String {
        let text = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return normalizedTime(text) ?? (text.isEmpty ? "Any time" : text)
    }

    private static func dateHeading(_ value: String) -> String {
        let parts = value.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return value }
        var components = DateComponents()
        components.year = parts[0]
        components.month = parts[1]
        components.day = parts[2]
        let calendar = Calendar.current
        guard let date = calendar.date(from: components) else { return value }
        let weekday = calendar.component(.weekday, from: date)
        let name = calendar.weekdaySymbols.indices.contains(weekday - 1)
            ? calendar.weekdaySymbols[weekday - 1]
            : "Date"
        return "\(name) · \(value)"
    }

    private static func accessibilityLabel(for entry: TripItineraryReviewEntry) -> String {
        let item = entry.item
        var label = "\(displayTime(item.time)), \(item.title)"
        let category = item.category.trimmingCharacters(in: .whitespacesAndNewlines)
        let note = item.note.trimmingCharacters(in: .whitespacesAndNewlines)
        if !category.isEmpty { label += ". Category: \(category)" }
        if !note.isEmpty { label += ". Note: \(note)" }
        if let duplicate = entry.duplicate {
            label += ". Already on itinerary. Existing activity: \(duplicate.existingTitle)"
        }
        return label
    }
}

/// Best-effort time-of-day parser for message text, e.g. "pick up kids at 5pm" → "17:00".
func parseTime(from text: String) -> String? {
    let pattern = #"(?i)\b(1[0-2]|0?[1-9])(?::([0-5][0-9]))?\s*(am|pm)?\b"#
    guard let regex = try? NSRegularExpression(pattern: pattern) else { return nil }
    let ns = text as NSString
    let matches = regex.matches(in: text, range: NSRange(location: 0, length: ns.length))
    for match in matches {
        let hasMinute = match.range(at: 2).location != NSNotFound
        let hasMeridiem = match.range(at: 3).location != NSNotFound
        guard hasMinute || hasMeridiem else { continue }

        var hour = Int(ns.substring(with: match.range(at: 1))) ?? 0
        let minute = hasMinute ? (Int(ns.substring(with: match.range(at: 2))) ?? 0) : 0
        if hasMeridiem {
            let meridiem = ns.substring(with: match.range(at: 3)).lowercased()
            if meridiem == "am" {
                if hour == 12 { hour = 0 }
            } else {
                if hour != 12 { hour += 12 }
            }
        }
        guard hour >= 0, hour <= 23, minute >= 0, minute <= 59 else { continue }
        return String(format: "%02d:%02d", hour, minute)
    }
    let hm = #"\b([01][0-9]|2[0-3]):([0-5][0-9])\b"#
    if let regex24 = try? NSRegularExpression(pattern: hm),
       let match = regex24.firstMatch(in: text, range: NSRange(location: 0, length: ns.length)) {
        let hour = Int(ns.substring(with: match.range(at: 1))) ?? 0
        let minute = Int(ns.substring(with: match.range(at: 2))) ?? 0
        return String(format: "%02d:%02d", hour, minute)
    }
    return nil
}

private struct ChatAddShoppingSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    let messageId: String
    let initialText: String

    @State private var text = ""
    @State private var category = "other"
    @State private var assigneeId: String?
    @State private var saving = false
    @State private var alertMessage = ""
    @State private var alertTitle = "Shopping"
    @State private var showAlert = false
    @State private var dismissAfterAlert = false

    private let categories = ["produce", "protein", "dairy", "grain", "pantry", "frozen", "spice", "other"]

    private var assigneeMembers: [ShoppingAssigneeOption] {
        guard store.isParent else { return [] }
        let parents = (store.family?.parents ?? store.family?.parentIds.map { Parent(id: $0, name: nil) } ?? [])
            .map { ShoppingAssigneeOption(id: $0.id, name: $0.name ?? "Parent") }
        let kids = (store.family?.kids ?? []).map { ShoppingAssigneeOption(id: $0.id, name: $0.name) }
        var seen = Set<String>()
        return (parents + kids).filter { seen.insert($0.id).inserted }
    }

    private var canSave: Bool {
        !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !saving
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Item", text: $text, axis: .vertical)
                        .lineLimit(1...3)
                    Picker("Category", selection: $category) {
                        ForEach(categories, id: \.self) { Text($0.capitalized).tag($0) }
                    }
                    .pickerStyle(.menu)
                }
                if store.isParent {
                    Section("Assign") {
                        Picker("For", selection: $assigneeId) {
                            Text("No one").tag(String?.none)
                            ForEach(assigneeMembers) { member in
                                Text(member.name).tag(Optional(member.id))
                            }
                        }
                        .pickerStyle(.menu)
                    }
                }
            }
            .navigationTitle("Add to Shopping")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") { save() }.fontWeight(.bold).disabled(!canSave)
                }
            }
        }
        .onAppear { text = initialText }
        .alert(alertTitle, isPresented: $showAlert) {
            Button("Done") {
                if dismissAfterAlert { dismiss() }
            }
        } message: {
            Text(alertMessage)
        }
    }

    private func save() {
        saving = true
        Haptics.selection()
        let cleanText = text.trimmingCharacters(in: .whitespacesAndNewlines)
        Task {
            do {
                let result = try await APIClient.shared.addShoppingItemResult(
                    text: cleanText,
                    category: category,
                    assigneeUserId: store.isParent ? assigneeId : nil,
                    sourceMessageId: messageId
                )
                await store.loadMeals()
                alertTitle = "Shopping"
                alertMessage = result.existing == true
                    ? "This message was already added to the shopping list."
                    : "Item added to the family shopping list."
                dismissAfterAlert = true
                showAlert = true
            } catch {
                alertTitle = "Could not add item"
                alertMessage = error.localizedDescription
                dismissAfterAlert = false
                showAlert = true
            }
            saving = false
        }
    }
}

private struct ShoppingAssigneeOption: Identifiable {
    let id: String
    let name: String
}

private struct ChatAddEventSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    let messageId: String
    let initialTitle: String
    let initialTime: String?

    @State private var title = ""
    @State private var date = Date()
    @State private var hasTime = false
    @State private var time = Date()
    @State private var notes = ""
    @State private var category = "other"
    @State private var kidId: String? = nil
    @State private var saving = false
    @State private var alertMessage = ""
    @State private var alertTitle = "Calendar"
    @State private var showAlert = false
    @State private var dismissAfterAlert = false

    private let categories = ["school", "sports", "arts", "social", "other"]

    private var audienceKids: [Kid] {
        store.isParent ? store.kids : store.kids.filter { $0.id == store.me?.kidId }
    }

    private var canSave: Bool {
        !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !saving
    }

    private var protectsDraftFromInteractiveDismissal: Bool {
        saving || !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
            !notes.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Title", text: $title)
                    DatePicker("Date", selection: $date, displayedComponents: .date)
                    Toggle("Set a time", isOn: $hasTime.animation())
                    if hasTime {
                        DatePicker("Time", selection: $time, displayedComponents: .hourAndMinute)
                    }
                }
                Section("For") {
                    Picker("For", selection: $kidId) {
                        Text("Whole family").tag(String?.none)
                        ForEach(audienceKids) { kid in
                            Text(kid.name).tag(Optional(kid.id))
                        }
                    }
                    .pickerStyle(.menu)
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
            .navigationTitle("Add to Calendar")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") { save() }.fontWeight(.bold).disabled(!canSave)
                }
            }
        }
        .interactiveDismissDisabled(protectsDraftFromInteractiveDismissal)
        .onAppear {
            title = initialTitle
            if let initialTime, let parsed = EventFmt.hm.date(from: initialTime) {
                let components = Calendar.current.dateComponents([.hour, .minute], from: parsed)
                if let combined = Calendar.current.date(bySettingHour: components.hour ?? 0,
                                                        minute: components.minute ?? 0,
                                                        second: 0,
                                                        of: Date()) {
                    hasTime = true
                    time = combined
                }
            }
        }
        .alert(alertTitle, isPresented: $showAlert) {
            Button("Done") {
                if dismissAfterAlert { dismiss() }
            }
        } message: {
            Text(alertMessage)
        }
    }

    private func save() {
        saving = true
        Haptics.selection()
        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanNotes = notes.trimmingCharacters(in: .whitespacesAndNewlines)
        let eventDate = EventFmt.ymd.string(from: date)
        let eventTime = hasTime ? EventFmt.hm.string(from: time) : nil

        Task {
            do {
                let result = try await APIClient.shared.addFamilyEventResult(
                    title: cleanTitle,
                    date: eventDate,
                    time: eventTime,
                    notes: cleanNotes.isEmpty ? nil : cleanNotes,
                    category: category,
                    kidId: kidId,
                    sourceType: "chat",
                    sourceId: messageId
                )
                if let refreshed = try? await APIClient.shared.familyEvents() {
                    store.familyEvents = refreshed
                    await NotificationScheduler.reschedule(events: refreshed,
                                                           homework: store.homework,
                                                           kids: store.family?.kids ?? [])
                }
                alertTitle = "Calendar"
                alertMessage = result.existing == true
                    ? "This message was already added to the family calendar."
                    : "Event added to the family calendar."
                dismissAfterAlert = true
                showAlert = true
            } catch {
                alertTitle = "Could not add event"
                alertMessage = error.localizedDescription
                dismissAfterAlert = false
                showAlert = true
            }
            saving = false
        }
    }
}

// MARK: - Moderation rules (App Store guideline 1.2)

enum ChatModeration {
    static func canReport(_ m: ChatMessage, isMine: Bool, roomId: String) -> Bool {
        roomId != "hermes" && !isMine && !m.deleted && m.senderType != "agent"
    }
    static func canDelete(_ m: ChatMessage, isParent: Bool, roomId: String) -> Bool {
        roomId != "hermes" && isParent && !m.deleted
    }
}

// MARK: - One message row (bubbles + reply + stickers + swipe-to-reply + actions)

struct ChatMessageRow: View, Equatable {
    @Environment(AppStore.self) private var store
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let message: ChatMessage
    let isMine: Bool
    let senderName: String
    var onTapCard: (ChatCard) -> Void
    var roomId: String = familyRoomId
    var canReply: Bool = true
    var onReply: (ChatMessage) -> Void = { _ in }
    var canAddToCalendar: Bool = true
    var onAddToCalendar: (ChatMessage) -> Void = { _ in }
    var canAddToShopping: Bool = false
    var onAddToShopping: (ChatMessage) -> Void = { _ in }
    var onPinToNotes: (ChatMessage) -> Void = { _ in }
    var canImportMealPlan: Bool = false
    var onImportMealPlan: (ChatMessage) -> Void = { _ in }
    var canImportTripItinerary: Bool = false
    var onImportTripItinerary: (ChatMessage) -> Void = { _ in }
    var companionProfile: KidCompanionProfile? = nil

    @State private var pendingNudgeActionIds: Set<String> = []
    @State private var showReportDialog = false
    @State private var showDeleteDialog = false
    @State private var showReportedThanks = false
    @State private var showMessageActions = false
    @State private var bubbleFrame = ChatBubbleFrame()
    @State private var menuAnchor: CGRect = .zero
    @State private var shareItem: ChatShareText?
    @State private var swipeOffset: CGFloat = 0
    @State private var swipeHapticFired = false

    static func == (lhs: ChatMessageRow, rhs: ChatMessageRow) -> Bool {
        lhs.message == rhs.message
            && lhs.isMine == rhs.isMine
            && lhs.senderName == rhs.senderName
            && lhs.roomId == rhs.roomId
            && lhs.canReply == rhs.canReply
            && lhs.canAddToCalendar == rhs.canAddToCalendar
            && lhs.canAddToShopping == rhs.canAddToShopping
            && lhs.canImportMealPlan == rhs.canImportMealPlan
            && lhs.canImportTripItinerary == rhs.canImportTripItinerary
            && lhs.companionProfile == rhs.companionProfile
    }

    private var senderKid: Kid? {
        message.senderType == "kid" ? store.kids.first { $0.id == message.senderId } : nil
    }
    private var senderColor: Color {
        companionProfile?.color.tint ?? senderKid?.profileColor ?? famChatSenderColor(id: message.senderId, name: senderName, isMine: isMine)
    }
    private var senderTextColor: Color { senderKid == nil && companionProfile == nil ? senderColor : Palette.sdInk }

    var body: some View {
        Group {
            if message.isBuzz {
                bubbleRow
            } else if message.deleted || message.card?.type == "news" || message.card?.type == "meal-plan-draft" || message.card?.type == "trip-itinerary-draft" {
                bubbleRow
            } else if message.card?.type == "hermes-nudge" {
                hermesNudgeRow
            } else if message.card != nil {
                SystemCardRow(message: message, senderName: senderName, onTapCard: onTapCard)
            } else {
                bubbleRow
            }
        }
        .offset(x: swipeOffset)
        .overlay(alignment: .leading) {
            if swipeOffset > 12 {
                Image(systemName: "arrowshape.turn.up.left.fill")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(Palette.sdAction)
                    .opacity(min(1, Double(swipeOffset) / 55.0))
                    .padding(.leading, 4)
                    .accessibilityHidden(true)
            }
        }
        .gesture(replySwipeGesture)
    }

    private var replySwipeGesture: some Gesture {
        DragGesture(minimumDistance: 16, coordinateSpace: .local)
            .onChanged { value in
                guard canReply, !message.deleted else { return }
                guard ChatSwipeReplyRule.isPredominantlyHorizontal(value.translation) else {
                    if swipeOffset != 0 { swipeOffset = 0 }
                    return
                }
                swipeOffset = min(72, value.translation.width * 0.65)
                if ChatSwipeReplyRule.shouldTrigger(value.translation), !swipeHapticFired {
                    swipeHapticFired = true
                    Haptics.selection()
                }
            }
            .onEnded { value in
                let shouldReply = canReply && !message.deleted && ChatSwipeReplyRule.shouldTrigger(value.translation)
                swipeHapticFired = false
                if reduceMotion {
                    swipeOffset = 0
                } else {
                    withAnimation(.spring(response: 0.25, dampingFraction: 0.85)) {
                        swipeOffset = 0
                    }
                }
                if shouldReply {
                    onReply(message)
                }
            }
    }

    private var bubbleRow: some View {
        HStack(alignment: .bottom, spacing: Space.sm) {
            if isMine { Spacer(minLength: typeSize.isAccessibilitySize ? 8 : 36) }
            if !isMine || senderKid != nil { avatar }
            VStack(alignment: isMine ? .trailing : .leading, spacing: 3) {
                if !isMine {
                    HStack(spacing: 4) {
                        Text(senderName).font(Typography.caption.weight(.bold)).foregroundStyle(senderTextColor)
                        if message.senderType == "agent" { HelperTag() }
                    }
                    .padding(.horizontal, 6)
                    .accessibilityElement(children: .combine)
                }
                bubble
                    .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { bubbleFrame.rect = $0 }
                    .onTapGesture {
                        if hasMessageActions { presentMessageActions(haptic: false) }
                    }
                    .onLongPressGesture(minimumDuration: 0.35) {
                        if hasMessageActions { presentMessageActions(haptic: true) }
                    }
                    .accessibilityAction(named: "Message options") {
                        if hasMessageActions { presentMessageActions(haptic: false) }
                    }
                    .accessibilityAction(named: "Reply") {
                        if canReply, !message.deleted { onReply(message) }
                    }
                if canReact, let reactions = message.reactions, !reactions.isEmpty {
                    reactionChips(reactions)
                }
                if canImportMealPlan {
                    mealPlanAction
                } else if canImportTripItinerary {
                    tripItineraryAction
                }
                Text(ChatTime.short(message.createdAt)).font(Typography.mono(10.5)).foregroundStyle(Palette.sdMuted).padding(.horizontal, 6)
            }
            if !isMine { Spacer(minLength: typeSize.isAccessibilitySize ? 8 : 36) }
        }
        .confirmationDialog("Report this message?", isPresented: $showReportDialog, titleVisibility: .visible) {
            ForEach(["Unkind or bullying", "Inappropriate", "Something else"], id: \.self) { reason in
                Button(reason) {
                    Task {
                        await store.flagMessage(message.id, reason: reason, roomId: roomId)
                        if store.messagesByRoom[roomId]?.first(where: { $0.id == message.id })?.flagged == true {
                            showReportedThanks = true
                        }
                    }
                }
            }
            Button("Cancel", role: .cancel) {}
        }
        .confirmationDialog("Delete this message for everyone?", isPresented: $showDeleteDialog, titleVisibility: .visible) {
            Button("Delete", role: .destructive) {
                Task { await store.deleteMessage(message.id, roomId: roomId) }
            }
            Button("Cancel", role: .cancel) {}
        }
        .alert("Reported", isPresented: $showReportedThanks) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Thanks — a parent can review it.")
        }
        .fullScreenCover(isPresented: $showMessageActions) {
            ChatMessageActionsOverlay(canReact: canReact,
                                      selectedReactions: myReactionKeys,
                                      alignTrailing: isMine,
                                      anchor: menuAnchor,
                                      actions: menuActions,
                                      onReact: { key in
                                          react(key)
                                          dismissMessageActions()
                                      },
                                      onSelect: { action in dismissMessageActions(then: action.perform) },
                                      onDismiss: { dismissMessageActions() },
                                      preview: actionPreview)
                .presentationBackground(.clear)
        }
        .sheet(item: $shareItem) { item in
            ChatShareSheet(items: [item.text])
                .presentationDetents([.medium, .large])
        }
    }

    // MARK: Message actions

    private var hasMessageActions: Bool {
        !message.deleted && (canReact || !menuActions.isEmpty)
    }

    private var myReactionKeys: Set<String> {
        let me = store.me?.id ?? ""
        return Set((message.reactions ?? []).filter { $0.userIds.contains(me) }.map(\.key))
    }

    private func presentMessageActions(haptic: Bool) {
        if haptic { Haptics.impact(.medium) }
        menuAnchor = bubbleFrame.rect
        var transaction = Transaction()
        transaction.disablesAnimations = true
        withTransaction(transaction) { showMessageActions = true }
    }

    private func dismissMessageActions(then work: (() -> Void)? = nil) {
        var transaction = Transaction()
        transaction.disablesAnimations = true
        withTransaction(transaction) { showMessageActions = false }
        if let work {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { work() }
        }
    }

    private var actionPreview: some View {
        Text(message.previewText)
            .font(.body)
            .foregroundStyle(senderTextColor)
            .lineLimit(12)
            .multilineTextAlignment(.leading)
            .padding(.horizontal, 16).padding(.vertical, 11)
            .background(bubbleShape.fill(AnyShapeStyle(bubbleFill)))
            .overlay(bubbleShape.strokeBorder(senderColor.opacity(0.25), lineWidth: 1))
    }

    private var menuActions: [ChatMessageMenuAction] {
        guard !message.deleted else { return [] }
        var items: [ChatMessageMenuAction] = []
        let hasText = !message.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let isNews = message.card?.type == "news"
        let isGif = message.media?.type == "gif"
        let isPlainText = !message.isBuzz && message.media == nil && !isNews
        let text = message.text

        if canReply {
            items.append(ChatMessageMenuAction(id: "reply", title: "Reply", systemImage: "arrowshape.turn.up.left") {
                onReply(message)
            })
        }

        let canConvert = hasText && ((isPlainText && message.card == nil) || isGif)
        if canAddToCalendar && canConvert {
            items.append(ChatMessageMenuAction(id: "calendar", title: "Add to calendar", systemImage: "calendar.badge.plus") {
                onAddToCalendar(message)
            })
        }

        if ChatModeration.canReport(message, isMine: isMine, roomId: roomId) {
            if message.flagged {
                items.append(ChatMessageMenuAction(id: "reported", title: "Reported", systemImage: "flag.fill", isDisabled: true) {})
            } else {
                items.append(ChatMessageMenuAction(id: "report", title: "Flag", systemImage: "flag") {
                    showReportDialog = true
                })
            }
        }

        if hasText {
            items.append(ChatMessageMenuAction(id: "copy", title: "Copy", systemImage: "doc.on.doc") {
                UIPasteboard.general.string = text
            })
            if !isNews {
                items.append(ChatMessageMenuAction(id: "share", title: "Share Message", systemImage: "square.and.arrow.up") {
                    shareItem = ChatShareText(text: text)
                })
            }
        }
        if isPlainText && canImportMealPlan {
            items.append(ChatMessageMenuAction(id: "meals", title: "Review & add to Meals", systemImage: "fork.knife") {
                onImportMealPlan(message)
            })
        }
        if isPlainText && canImportTripItinerary {
            items.append(ChatMessageMenuAction(id: "itinerary", title: "Review & add to Itinerary", systemImage: "airplane") {
                onImportTripItinerary(message)
            })
        }
        if canAddToShopping && canConvert {
            items.append(ChatMessageMenuAction(id: "shopping", title: "Add to Shopping", systemImage: "cart.badge.plus") {
                onAddToShopping(message)
            })
        }
        if isPlainText {
            items.append(ChatMessageMenuAction(id: "pin", title: "Pin to Notes", systemImage: "pin") {
                onPinToNotes(message)
            })
        }
        if ChatModeration.canDelete(message, isParent: store.isParent, roomId: roomId) {
            items.append(ChatMessageMenuAction(id: "delete", title: "Delete", systemImage: "trash", isDestructive: true) {
                showDeleteDialog = true
            })
        }
        return items
    }

    private var canReact: Bool {
        roomId != "hermes" && message.senderType != "agent" && !message.deleted
    }

    private func react(_ key: String) {
        Haptics.impact(.light)
        Task { await store.toggleReaction(key, on: message.id, roomId: roomId) }
    }

    private func reactionChips(_ reactions: [ChatReaction]) -> some View {
        HStack(spacing: 4) {
            ForEach(reactions.filter { ChatReaction.emoji(for: $0.key) != nil && !$0.userIds.isEmpty }, id: \.key) { reaction in
                let mine = reaction.userIds.contains(store.me?.id ?? "")
                let emoji = ChatReaction.emoji(for: reaction.key) ?? ""
                Button { react(reaction.key) } label: {
                    HStack(spacing: 3) {
                        Text(emoji).font(.system(size: 16))
                        if reaction.userIds.count > 1 {
                            Text(reaction.userIds.count, format: .number)
                                .font(Typography.caption.weight(.semibold)).monospacedDigit()
                        }
                    }
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    .frame(minHeight: 28)
                    .foregroundStyle(mine ? Palette.sdAction : Palette.sdMuted)
                    .background(mine ? Palette.sdWash : Palette.sdCard, in: Capsule())
                    .overlay(Capsule().strokeBorder(mine ? Palette.sdViolet.opacity(0.5) : Palette.sdRule, lineWidth: 1))
                }
                .buttonStyle(PressableStyle())
                .transition(reduceMotion ? .identity : .scale(scale: 0.3).combined(with: .opacity))
                .accessibilityLabel("\(emoji) \(reaction.userIds.count): \((reaction.names ?? []).joined(separator: ", "))")
                .accessibilityAddTraits(mine ? .isSelected : [])
                .accessibilityHint(mine ? "Removes your reaction" : "Adds your reaction")
            }
        }
        .padding(.horizontal, 4)
        .animation(reduceMotion ? nil : .spring(response: 0.3, dampingFraction: 0.5), value: reactions)
    }

    @ViewBuilder private var avatar: some View {
        if let profile = companionProfile {
            KidCompanionAvatarView(avatar: profile.avatar, color: profile.color, size: 38)
        } else if let kid = senderKid {
            KidProfileAvatar(kid: kid, size: 38)
        } else {
            Group {
                if message.senderType == "agent" {
                    Image(systemName: "sparkles").font(.system(size: 20, weight: .semibold)).foregroundStyle(Palette.sdViolet)
                } else {
                    Text(famAvatar(senderType: message.senderType, id: message.senderId)).font(.system(size: 24))
                }
            }
            .frame(width: 38, height: 38)
            .background(senderColor.opacity(0.14).gradient, in: Circle())
            .overlay(Circle().strokeBorder(senderColor.opacity(0.25), lineWidth: 1))
            .accessibilityHidden(true)
        }
    }

    private var bubbleShape: UnevenRoundedRectangle {
        UnevenRoundedRectangle(topLeadingRadius: 22, bottomLeadingRadius: isMine ? 22 : 6,
                               bottomTrailingRadius: isMine ? 6 : 22, topTrailingRadius: 22)
    }
    private var bubbleFill: Color { isMine ? senderColor.opacity(0.12) : Palette.sdCard }

    private var mealPlanAction: some View {
        Button {
            onImportMealPlan(message)
        } label: {
            HStack(alignment: .center, spacing: Space.sm) {
                Image(systemName: "fork.knife")
                Text("Review & add to Meals")
                    .font(Typography.body.weight(.semibold))
                    .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
            }
            .foregroundStyle(Palette.sdAction)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .padding(.horizontal, Space.md)
            .background(Palette.sdWash, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                    .strokeBorder(Palette.sdViolet.opacity(0.35), lineWidth: 1)
            )
        }
        .buttonStyle(PressableStyle())
        .accessibilityLabel("Review and add meal plan to Meals")
        .accessibilityHint("Opens a preview before adding meals")
    }

    private var tripItineraryAction: some View {
        Button {
            onImportTripItinerary(message)
        } label: {
            HStack(alignment: .center, spacing: Space.sm) {
                Image(systemName: "airplane")
                Text("Review & add to Itinerary")
                    .font(Typography.body.weight(.semibold))
                    .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
            }
            .foregroundStyle(Palette.sdAction)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .padding(.horizontal, Space.md)
            .background(Palette.sdWash, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: Radius.field, style: .continuous)
                    .strokeBorder(Palette.sdViolet.opacity(0.35), lineWidth: 1)
            )
        }
        .buttonStyle(PressableStyle())
        .accessibilityLabel("Review and add to Itinerary")
        .accessibilityHint("Opens a preview before adding new activities to this Trip")
    }

    // MARK: Cuety nudge

    @ViewBuilder
    private var hermesNudgeRow: some View {
        if let card = message.card {
            HStack(alignment: .bottom, spacing: Space.sm) {
                avatar
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 4) {
                        Text(senderName).font(Typography.caption.weight(.bold)).foregroundStyle(senderTextColor)
                        HelperTag()
                    }
                    .padding(.horizontal, 6)
                    .accessibilityElement(children: .combine)
                    nudgeBubble(card)
                    Text(ChatTime.short(message.createdAt)).font(Typography.mono(10.5)).foregroundStyle(Palette.sdMuted).padding(.horizontal, 6)
                }
                Spacer(minLength: typeSize.isAccessibilitySize ? 8 : 36)
            }
        }
    }

    @ViewBuilder
    private func nudgeBubble(_ card: ChatCard) -> some View {
        VStack(alignment: .leading, spacing: Space.md) {
            VStack(alignment: .leading, spacing: 4) {
                if !message.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    Text(ChatLinkText.attributed(message.text))
                        .font(.body)
                        .foregroundStyle(Palette.sdInk)
                        .fixedSize(horizontal: false, vertical: true)
                }
                if let title = card.title, !title.isEmpty {
                    Text(title).font(Theme.display(18, weight: .bold, relativeTo: .headline)).foregroundStyle(Palette.sdInk)
                }
                ForEach(Array((card.lines ?? []).prefix(7).enumerated()), id: \.offset) { _, line in
                    Text(line)
                        .font(Typography.body)
                        .foregroundStyle(Palette.sdMuted)
                        .lineLimit(1)
                        .truncationMode(.tail)
                }
            }
            .accessibilityElement(children: .combine)

            if card.state?.status == "open", let actions = card.actions, !actions.isEmpty {
                nudgeActionsRow(actions)
            } else if let label = card.state?.label, !label.isEmpty {
                Text(label)
                    .font(Typography.caption.weight(.semibold))
                    .foregroundStyle(Palette.sdMuted)
                    .padding(.horizontal, 10).padding(.vertical, 5)
                    .background(Palette.sdCard2, in: Capsule())
            }
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
        .background(bubbleShape.fill(AnyShapeStyle(Palette.sdCard)))
        .overlay(bubbleShape.strokeBorder(Palette.sdRule, lineWidth: 1))
        .cardShadow()
    }

    private func nudgeActionsRow(_ actions: [HermesNudgeAction]) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: Space.sm) { ForEach(actions) { nudgeActionButton($0) } }
            VStack(alignment: .leading, spacing: Space.sm) { ForEach(actions) { nudgeActionButton($0) } }
        }
    }

    @ViewBuilder
    private func nudgeActionButton(_ action: HermesNudgeAction) -> some View {
        let isDone = action.done == true
        let isPending = pendingNudgeActionIds.contains(action.id)
        let isPrimary = action.style == "primary"
        let isReject = action.id == "reject" && !isPrimary
        let doneText = (action.doneLabel?.isEmpty == false) ? action.doneLabel! : action.label + " ✓"
        Button {
            performNudgeAction(action)
        } label: {
            HStack(spacing: 6) {
                if isPending {
                    ProgressView().tint(isPrimary ? Palette.sdOnViolet : Palette.sdViolet).controlSize(.small)
                }
                Text(isDone ? doneText : action.label)
                    .font(Typography.body.weight(.semibold))
                    .lineLimit(1)
            }
            .frame(minHeight: 44)
            .padding(.horizontal, Space.lg)
            .foregroundStyle(isDone ? Palette.sdMuted : (isPrimary ? Palette.sdOnViolet : (isReject ? Palette.frDanger : Palette.sdAction)))
            .background {
                Capsule().fill(isDone ? AnyShapeStyle(Palette.sdCard2) : (isPrimary ? AnyShapeStyle(Palette.sdViolet) : AnyShapeStyle(Color.clear)))
            }
            .overlay {
                Capsule().strokeBorder(isDone ? Palette.sdRule : (isPrimary ? Color.clear : (isReject ? Palette.frDanger : Palette.sdViolet)), lineWidth: isPrimary ? 0 : 1.5)
            }
        }
        .buttonStyle(.plain)
        .disabled(isDone || isPending)
        .accessibilityLabel(isDone ? doneText : action.label)
    }

    private func performNudgeAction(_ action: HermesNudgeAction) {
        Haptics.selection()
        if let open = action.open {
            store.pendingHermesOpen = HermesNudgeOpenTarget(rawValue: open)
            return
        }
        guard !pendingNudgeActionIds.contains(action.id) else { return }
        pendingNudgeActionIds.insert(action.id)
        let messageId = message.id
        let roomId = message.roomId ?? "hermes"
        Task {
            await store.performHermesNudgeAction(messageId, action: action.id, roomId: roomId)
            pendingNudgeActionIds.remove(action.id)
        }
    }

    @ViewBuilder private var bubble: some View {
        if message.deleted {
            Text(roomId.hasPrefix("trip:") ? "Message removed" : "Message removed by a parent")
                .font(Typography.body.italic()).foregroundStyle(Palette.sdMuted)
                .padding(.horizontal, 16).padding(.vertical, 11)
                .background(bubbleShape.fill(AnyShapeStyle(Palette.sdCard)))
                .overlay(bubbleShape.strokeBorder(Palette.sdRule, lineWidth: 1))
        } else if let card = message.card, card.type == "news", !message.isBuzz {
            ChatNewsCard(card: card, note: message.text)
        } else if message.isBuzz {
            VStack(alignment: isMine ? .trailing : .leading, spacing: 5) {
                Label("BUZZ", systemImage: "wave.3.right")
                    .font(.system(size: 11, weight: .heavy))
                    .foregroundStyle(senderTextColor)
                Text(ChatLinkText.attributed(message.text))
                    .font(.body)
                    .foregroundStyle(senderTextColor)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(.horizontal, 16).padding(.vertical, 11)
            .background(bubbleShape.fill(AnyShapeStyle(bubbleFill)))
            .overlay(bubbleShape.strokeBorder(senderColor.opacity(0.25), lineWidth: 1))
            .accessibilityElement(children: .combine)
            .accessibilityLabel("BUZZ message from \(senderName): \(message.text)")
            .accessibilityHint("Time Sensitive alert")
        } else if let media = message.media, media.isVoiceMessage {
            ChatVoiceBubble(media: media,
                            messageId: message.id,
                            isMine: isMine,
                            fill: bubbleFill,
                            stroke: senderColor.opacity(0.25),
                            canReact: canReact,
                            onReact: react)
        } else if let media = message.media, media.isChatAttachment {
            ChatAttachmentBubble(media: media)
        } else if let media = message.media, media.type == "gif",
                  let url = URL(string: media.previewUrl ?? media.url ?? "") {
            AnimatedGIFView(url: url)
                .frame(maxWidth: 240, maxHeight: 240)
                .background(Palette.sdCard)
                .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        } else {
            VStack(alignment: isMine ? .trailing : .leading, spacing: 6) {
                if let reply = message.replyTo {
                    QuotedReplyBubbleHeader(reply: reply, isMine: false)
                }
                if let sticker = message.sticker {
                    if let asset = sticker.assetName, UIImage(named: asset) != nil {
                        Image(asset)
                            .resizable()
                            .scaledToFit()
                            .frame(width: 112, height: 112)
                            .accessibilityLabel(sticker.accessibilityLabel)
                    } else {
                        Text(sticker.accessibilityLabel)
                            .font(Typography.body.weight(.semibold))
                            .foregroundStyle(Palette.sdAction)
                    }
                }
                if !message.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || message.sticker == nil {
                    Text(ChatLinkText.attributed(message.text))
                        .font(.body)
                        .foregroundStyle(senderTextColor)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding(.horizontal, message.sticker != nil && message.text.isEmpty ? 8 : 16)
            .padding(.vertical, message.sticker != nil && message.text.isEmpty ? 8 : 11)
            .background(bubbleShape.fill(AnyShapeStyle(message.sticker != nil && message.text.isEmpty ? Color.clear : bubbleFill)))
            .overlay(
                bubbleShape.strokeBorder(
                    message.sticker != nil && message.text.isEmpty ? Color.clear : senderColor.opacity(0.25),
                    lineWidth: 1
                )
            )
        }
    }
}

private struct ChatNewsCard: View {
    let card: ChatCard
    let note: String

    private var articleURL: URL? {
        guard let raw = card.url,
              let components = URLComponents(string: raw),
              components.scheme?.lowercased() == "https",
              let host = components.host, !host.isEmpty,
              components.user == nil, components.password == nil else { return nil }
        return components.url
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let url = articleURL {
                Link(destination: url) { articleLabel(hasLink: true) }
                    .buttonStyle(PressableStyle())
                    .accessibilityLabel("Read article: \(card.title ?? "Shared article")")
                    .accessibilityHint("Opens the original article")
            } else {
                articleLabel(hasLink: false)
            }
            if !note.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                Divider().overlay(Palette.sdRule)
                Text(ChatLinkText.attributed(note))
                    .font(.body).foregroundStyle(Palette.sdInk)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(16)
        .frame(maxWidth: 380, alignment: .leading)
        .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: 20))
        .overlay(RoundedRectangle(cornerRadius: 20).strokeBorder(Palette.sdViolet.opacity(0.3), lineWidth: 1))
        .accessibilityIdentifier("chat.news.\(card.id)")
    }

    private func articleLabel(hasLink: Bool) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Label(card.source?.isEmpty == false ? card.source! : "In the news", systemImage: "newspaper.fill")
                .font(.caption.weight(.semibold)).foregroundStyle(Palette.sdAction)
            Text(card.title ?? "Shared article")
                .font(.headline).foregroundStyle(Palette.sdInk)
                .fixedSize(horizontal: false, vertical: true)
                .multilineTextAlignment(.leading)
            if hasLink {
                Label("Read article", systemImage: "arrow.up.right")
                    .font(.subheadline.weight(.semibold)).foregroundStyle(Palette.sdAction)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

enum ChatLinkText {
    private final class CachedAttributedText {
        let value: AttributedString
        init(_ value: AttributedString) { self.value = value }
    }

    private static let cache: NSCache<NSString, CachedAttributedText> = {
        let cache = NSCache<NSString, CachedAttributedText>()
        cache.countLimit = 300
        return cache
    }()
    private static let detector = try? NSDataDetector(
        types: NSTextCheckingResult.CheckingType.link.rawValue
    )

    static func attributed(_ text: String) -> AttributedString {
        let key = text as NSString
        if let cached = cache.object(forKey: key) { return cached.value }
        var output = AttributedString(text)
        guard let detector else { return output }

        let fullRange = NSRange(text.startIndex..<text.endIndex, in: text)
        for match in detector.matches(in: text, range: fullRange) {
            guard let url = match.url,
                  let scheme = url.scheme?.lowercased(),
                  ["http", "https", "mailto"].contains(scheme),
                  let sourceRange = Range(match.range, in: text),
                  let lower = AttributedString.Index(sourceRange.lowerBound, within: output),
                  let upper = AttributedString.Index(sourceRange.upperBound, within: output)
            else { continue }

            output[lower..<upper].link = url
            output[lower..<upper].underlineStyle = .single
        }
        cache.setObject(CachedAttributedText(output), forKey: key)
        return output
    }
}

// MARK: - Time formatting

enum ChatTime {
    private static let iso: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f
    }()
    private static let isoNoFrac = ISO8601DateFormatter()
    private static let time: DateFormatter = { let f = DateFormatter(); f.dateFormat = "h:mm a"; return f }()

    private static let dateLabel: DateFormatter = {
        let f = DateFormatter(); f.dateStyle = .medium; f.doesRelativeDateFormatting = true; return f
    }()

    static func day(_ createdAt: String) -> String {
        guard let date = iso.date(from: createdAt) ?? isoNoFrac.date(from: createdAt) else { return "Chat" }
        return dateLabel.string(from: date)
    }

    static func short(_ createdAt: String) -> String {
        guard let date = iso.date(from: createdAt) ?? isoNoFrac.date(from: createdAt) else { return "" }
        return time.string(from: date)
    }
}
