import SwiftUI
import UIKit

/// One row in the message action menu.
struct ChatMessageMenuAction: Identifiable {
    let id: String
    let title: String
    let systemImage: String
    var isDestructive = false
    var isDisabled = false
    let perform: () -> Void
}

/// The 6 School Day quick reactions: heart, laugh, wow, party, fire, thumbsup.
enum ChatReactionBarOptions {
    static let keys: [String] = ["heart", "laugh", "wow", "party", "fire", "thumbsup"]

    static var options: [ChatReaction.Option] {
        keys.compactMap { key in ChatReaction.all.first(where: { $0.key == key }) }
    }
}

/// The full-width bar of big reaction emoji. Reactions I already gave are
/// highlighted; tapping one again removes it (the server toggles).
struct ChatReactionBar: View {
    let selected: Set<String>
    let onReact: (String) -> Void

    var body: some View {
        HStack(spacing: 0) {
            ForEach(ChatReactionBarOptions.options, id: \.key) { option in
                let mine = selected.contains(option.key)
                Button { onReact(option.key) } label: {
                    Text(option.emoji)
                        .font(.system(size: 32))
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .background(mine ? Palette.sdWash : Color.clear, in: Circle())
                        .contentShape(Rectangle())
                }
                .buttonStyle(PressableStyle())
                .accessibilityLabel(mine ? "Remove \(option.emoji) reaction" : "React \(option.emoji)")
                .accessibilityAddTraits(mine ? .isSelected : [])
                .accessibilityIdentifier("chat.react.\(option.key)")
            }
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 6)
        .background(.regularMaterial, in: Capsule())
        .overlay(Capsule().strokeBorder(Palette.sdRule, lineWidth: 1))
        .shadow(color: .black.opacity(0.12), radius: 16, y: 6)
    }
}

/// The pressed bubble's on-screen frame. A reference box so a row can record
/// it on every scroll without re-rendering.
final class ChatBubbleFrame {
    var rect: CGRect = .zero
}

/// Full-screen overlay presented on bubble tap or long press (see `ChatMessageRow`).
/// The message stays where it was pressed, with the 6-reaction bar right above it
/// and the actions below, shifted only as far as needed to fit on screen.
struct ChatMessageActionsOverlay<Preview: View>: View {
    let canReact: Bool
    let selectedReactions: Set<String>
    let alignTrailing: Bool
    /// The pressed bubble's frame in global coordinates; `.zero` centres the menu.
    let anchor: CGRect
    let actions: [ChatMessageMenuAction]
    let onReact: (String) -> Void
    let onSelect: (ChatMessageMenuAction) -> Void
    let onDismiss: () -> Void
    let preview: Preview

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var appeared = false
    @State private var contentHeight: CGFloat = 0
    @State private var barHeight: CGFloat = 0
    @State private var previewHeight: CGFloat = 0

    private let spacing: CGFloat = 10
    private let edgeMargin: CGFloat = 8

    var body: some View {
        ZStack(alignment: .top) {
            Rectangle()
                .fill(.ultraThinMaterial)
                .overlay(Color.black.opacity(0.12))
                .ignoresSafeArea()
                .onTapGesture { onDismiss() }
                .accessibilityLabel("Close message options")
                .accessibilityAddTraits(.isButton)

            GeometryReader { proxy in
                VStack(spacing: spacing) {
                    if canReact {
                        ChatReactionBar(selected: selectedReactions, onReact: onReact)
                            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { barHeight = $0 }
                    }
                    preview
                        .frame(maxHeight: 320, alignment: .top)
                        .clipped()
                        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { previewHeight = $0 }
                        .frame(maxWidth: .infinity, alignment: alignTrailing ? .trailing : .leading)
                        .allowsHitTesting(false)
                    if !actions.isEmpty {
                        actionList
                            .frame(maxWidth: 290)
                            .frame(maxWidth: .infinity, alignment: alignTrailing ? .trailing : .leading)
                    }
                }
                .padding(.horizontal, 12)
                .fixedSize(horizontal: false, vertical: true)
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { contentHeight = $0 }
                .offset(y: contentTop(in: proxy))
                .scaleEffect(appeared || reduceMotion ? 1 : 0.94, anchor: .top)
                .opacity(appeared && contentHeight > 0 ? 1 : 0)
            }
        }
        .onAppear {
            if reduceMotion {
                appeared = true
            } else {
                withAnimation(.spring(response: 0.28, dampingFraction: 0.82)) {
                    appeared = true
                }
            }
        }
        .accessibilityAction(.escape) { onDismiss() }
    }

    private func contentTop(in proxy: GeometryProxy) -> CGFloat {
        let available = proxy.size.height
        let barSpace = canReact ? barHeight + spacing : 0
        let bubbleTop = anchor == .zero
            ? (available - previewHeight) / 2
            : anchor.minY - proxy.frame(in: .global).minY
        var top = bubbleTop - barSpace
        top = min(top, available - contentHeight - edgeMargin)
        return max(top, edgeMargin)
    }

    private var actionList: some View {
        VStack(spacing: 0) {
            ForEach(Array(actions.enumerated()), id: \.element.id) { index, action in
                if index > 0 { Divider().padding(.leading, 56) }
                Button { onSelect(action) } label: {
                    HStack(spacing: 14) {
                        Image(systemName: action.systemImage)
                            .font(.system(size: 19, weight: .regular))
                            .frame(width: 24)
                        Text(action.title)
                            .font(.body)
                        Spacer(minLength: 0)
                    }
                    .foregroundStyle(action.isDestructive ? Color.red : Palette.sdInk)
                    .padding(.horizontal, 18)
                    .frame(minHeight: 50)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(action.isDisabled)
                .opacity(action.isDisabled ? 0.5 : 1)
                .accessibilityIdentifier("chat.action.\(action.id)")
            }
        }
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
        .shadow(color: .black.opacity(0.12), radius: 16, y: 6)
    }
}

/// Text handed to the system share sheet from the message menu.
struct ChatShareText: Identifiable {
    let id = UUID()
    let text: String
}

/// UIKit share sheet; SwiftUI's ShareLink can't be triggered from a closure.
struct ChatShareSheet: UIViewControllerRepresentable {
    let items: [Any]

    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }

    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
