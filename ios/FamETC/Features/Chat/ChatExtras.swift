import SwiftUI

// MARK: - Per-sender color (stable across launches)

private let famColors: [Color] = [
    Palette.coral, Palette.teal, Palette.amber, Palette.blue, Palette.green, Palette.violet, Palette.orange,
]
/// A stable, launch-independent hash (String.hashValue is randomized per run).
private func stableHash(_ s: String) -> Int {
    s.unicodeScalars.reduce(5381) { ($0 &* 33) &+ Int($1.value) }
}
func famSenderColor(_ id: String) -> Color {
    famColors[abs(stableHash(id)) % famColors.count]
}
func famChatSenderColor(id: String, name: String, isMine: Bool) -> Color {
    if isMine { return Palette.sdAction }
    if name.trimmingCharacters(in: .whitespacesAndNewlines).caseInsensitiveCompare("Arya") == .orderedSame {
        return Palette.green
    }
    return famSenderColor(id)
}
func famInitials(_ name: String) -> String {
    let parts = name.split(separator: " ")
    let first = parts.first?.first.map(String.init) ?? ""
    let second = parts.count > 1 ? (parts[1].first.map(String.init) ?? "") : ""
    return (first + second).uppercased()
}

/// A friendly character avatar per family member (grown-ups get parent faces,
/// kids get kid faces), assigned deterministically so each person keeps theirs.
func famAvatar(senderType: String, id: String) -> String {
    let grownups = ["👩", "👨", "🧑", "🧔", "👩‍🦰", "👨‍🦱", "👱‍♀️"]
    let kids = ["🧒", "👦", "👧", "🧑‍🎓", "🧑‍🚀", "👶"]
    let set = senderType == "kid" ? kids : grownups
    return set[abs(stableHash(id)) % set.count]
}

/// "HELPER" tag shown next to "Cuety" for any senderType == "agent" message,
/// in every room it appears — not just the private Cuety thread
/// (docs/HERMES-THREADS-CONTRACT.md §2).
struct HelperTag: View {
    var body: some View {
        Text("HELPER")
            .font(Typography.caption.weight(.bold))
            .foregroundStyle(Palette.sdAction)
            .padding(.horizontal, Space.sm)
            .padding(.vertical, 2)
            .background(Palette.sdWash, in: Capsule())
    }
}

// MARK: - System card messages

struct SystemCardRow: View {
    let message: ChatMessage
    let senderName: String
    var onTapCard: (ChatCard) -> Void

    private var cardType: String { message.card?.type ?? "" }
    private var isPrivateCard: Bool { message.card?.isPrivate == true }
    private var isTripUpdate: Bool { cardType.hasPrefix("trip-") }
    private var isEvent: Bool { message.card?.type == "event" }
    private var isDone: Bool { !isEvent && message.text.hasPrefix("✅") }
    private var tint: Color { isPrivateCard ? Palette.sdMuted : (isDone ? Palette.sdPlanInk : Palette.sdViolet) }
    private var emoji: String { isPrivateCard ? "🔒" : (isEvent ? "📅" : (isDone ? "✅" : "📚")) }
    private var subLabel: String { isPrivateCard ? "Private homework" : "Homework · tap to view" }

    private var tripStyle: (label: String, icon: String, tint: Color) {
        switch cardType {
        case "trip-flight": return ("Flight", "airplane", Palette.blue)
        case "trip-lodging": return ("Stay", "bed.double.fill", Palette.violet)
        case "trip-itinerary": return ("Itinerary", "map.fill", Palette.teal)
        case "trip-packing": return ("Packing", "suitcase.fill", Palette.amber)
        case "trip-member": return ("Crew", "person.badge.plus", Palette.coral)
        default: return ("Trip update", "sparkles", Palette.accent)
        }
    }

    @ViewBuilder
    var body: some View {
        if isTripUpdate {
            tripUpdateCard
        } else if isPrivateCard {
            privateHomeworkCard
        } else {
            familySystemCard
        }
    }

    private var privateHomeworkCard: some View {
        HStack(spacing: Space.md) {
            Text(emoji).font(.system(size: 24))
            VStack(alignment: .leading, spacing: 3) {
                Text(message.card?.title ?? "Private assignment")
                    .font(Typography.body.weight(.semibold))
                    .foregroundStyle(Palette.sdMuted)
                Text(subLabel)
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Palette.sdMuted)
            }
            Spacer(minLength: 4)
        }
        .padding(Space.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.sdCard2, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
        .padding(.horizontal, Space.xl)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Private assignment")
    }

    private var tripUpdateCard: some View {
        let style = tripStyle
        return HStack(alignment: .top, spacing: Space.md) {
            Image(systemName: style.icon)
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(style.tint)
                .frame(width: 36, height: 36)
                .background(style.tint.opacity(0.12), in: Circle())

            VStack(alignment: .leading, spacing: 4) {
                Text(style.label.uppercased())
                    .font(Typography.mono(9.5, .bold))
                    .tracking(0.7)
                    .foregroundStyle(style.tint)

                Text(message.card?.title ?? message.text)
                    .font(Typography.cardTitle)
                    .foregroundStyle(Palette.sdInk)
                    .fixedSize(horizontal: false, vertical: true)

                if message.card?.title != nil, !message.text.isEmpty {
                    Text(message.text)
                        .font(Typography.caption)
                        .foregroundStyle(Palette.sdMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }

                HStack(spacing: 5) {
                    if cardType != "trip-member" {
                        Text(message.senderName ?? "Trip member")
                        Text("•")
                    }
                    Text(ChatTime.short(message.createdAt))
                }
                .font(Typography.mono(9.5))
                .foregroundStyle(Palette.sdMuted)
                .padding(.top, 2)
            }

            Spacer(minLength: 0)
        }
        .padding(Space.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .strokeBorder(style.tint.opacity(0.38), lineWidth: 1.25)
        }
        .padding(.horizontal, Space.md)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(style.label): \(message.card?.title ?? message.text). \(message.text)")
    }

    private var familySystemCard: some View {
        Button { if let c = message.card { onTapCard(c) } } label: {
            HStack(spacing: Space.md) {
                Text(emoji).font(.system(size: 26))
                VStack(alignment: .leading, spacing: 3) {
                    Text(message.text)
                        .font(Typography.body.weight(.semibold))
                        .foregroundStyle(Palette.sdInk)
                        .fixedSize(horizontal: false, vertical: true)
                        .multilineTextAlignment(.leading)
                    Text(isEvent ? "Added by \(senderName)" : subLabel)
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(tint)
                }
                Spacer(minLength: 4)
                Image(systemName: "chevron.right").font(.system(size: 13, weight: .bold)).foregroundStyle(tint)
            }
            .padding(Space.md)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(tint.opacity(0.10), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(tint.opacity(0.38), lineWidth: 1.5))
        }
        .buttonStyle(.plain)
        .padding(.horizontal, Space.xl)
    }
}

// MARK: - Smile sheet (Emoji + My Corner stickers + GIF picker)

struct ChatSmileSheet: View {
    @Environment(\.dismiss) private var dismiss

    enum Tab: String, CaseIterable, Identifiable {
        case stickers = "Stickers"
        case emoji = "Emoji"
        case gifs = "GIFs"
        var id: String { rawValue }
    }

    let onSelectSticker: (ChatSticker) -> Void
    let onSelectEmoji: (String) -> Void
    let onSelectGif: (GifResult) -> Void

    @State private var tab: Tab = .stickers

    private static let quickEmoji: [String] = [
        "❤️", "😂", "👍", "🎉", "🔥", "😮", "🙏", "😊",
        "🥳", "👏", "🙌", "💪", "📚", "⚽", "🍕", "🚗",
        "🌟", "☀️", "🤗", "😴", "😅", "🤩", "💯", "🫶",
    ]

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                PillSegmentedControl(
                    label: "Expression type",
                    selection: $tab,
                    options: Tab.allCases,
                    title: { $0.rawValue },
                    identifier: "chat.smile.tabs"
                )
                .padding(.horizontal, Space.lg)
                .padding(.vertical, Space.sm)

                switch tab {
                case .stickers:
                    stickersGrid
                case .emoji:
                    emojiGrid
                case .gifs:
                    GifPickerContent { gif in
                        onSelectGif(gif)
                        dismiss()
                    }
                }
            }
            .background(ScreenBackground())
            .navigationTitle("Stickers & Emoji")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                        .frame(minHeight: 44)
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    private var stickersGrid: some View {
        ScrollView {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: Space.md)], spacing: Space.md) {
                ForEach(ChatSticker.allowlist, id: \.id) { entry in
                    Button {
                        Haptics.selection()
                        onSelectSticker(ChatSticker(id: entry.id))
                        dismiss()
                    } label: {
                        VStack(spacing: Space.xs) {
                            if UIImage(named: entry.assetName) != nil {
                                Image(entry.assetName)
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: 68, height: 68)
                            } else {
                                Image(systemName: "sparkles")
                                    .font(.system(size: 32))
                                    .foregroundStyle(Palette.sdViolet)
                                    .frame(width: 68, height: 68)
                            }
                            Text(entry.label)
                                .font(Typography.caption.weight(.semibold))
                                .foregroundStyle(Palette.sdInk)
                                .lineLimit(1)
                        }
                        .padding(Space.sm)
                        .frame(maxWidth: .infinity, minHeight: 100)
                        .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: Radius.field, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
                    }
                    .buttonStyle(PressableStyle())
                    .accessibilityLabel("Send \(entry.label) sticker")
                    .accessibilityIdentifier("chat.sticker.\(entry.id)")
                }
            }
            .padding(Space.lg)
        }
    }

    private var emojiGrid: some View {
        ScrollView {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 56), spacing: Space.sm)], spacing: Space.sm) {
                ForEach(Self.quickEmoji, id: \.self) { emoji in
                    Button {
                        Haptics.selection()
                        onSelectEmoji(emoji)
                        dismiss()
                    } label: {
                        Text(emoji)
                            .font(.system(size: 32))
                            .frame(width: 56, height: 56)
                            .background(Palette.sdCard, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: Radius.field, style: .continuous).strokeBorder(Palette.sdRule, lineWidth: 1))
                    }
                    .buttonStyle(PressableStyle())
                    .accessibilityLabel("Insert \(emoji)")
                }
            }
            .padding(Space.lg)
        }
    }
}

// MARK: - GIF picker sheet

struct GifPickerSheet: View {
    @Environment(\.dismiss) private var dismiss
    var onPick: (GifResult) -> Void

    var body: some View {
        NavigationStack {
            GifPickerContent { gif in
                onPick(gif)
                dismiss()
            }
            .background(ScreenBackground())
            .navigationTitle("GIFs")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } } }
        }
    }
}

struct GifPickerContent: View {
    var onPick: (GifResult) -> Void

    @State private var query = ""
    @State private var gifs: [GifResult] = []
    @State private var loading = true
    @State private var searchTask: Task<Void, Never>?

    private let cols = [GridItem(.adaptive(minimum: 110), spacing: 8)]

    var body: some View {
        ScrollView {
            if loading && gifs.isEmpty {
                ProgressView().tint(Palette.sdViolet).padding(Space.xl)
            }
            LazyVGrid(columns: cols, spacing: 8) {
                ForEach(gifs) { gif in
                    Button {
                        Haptics.selection()
                        onPick(gif)
                    } label: {
                        AnimatedGIFView(url: URL(string: gif.previewUrl.isEmpty ? gif.url : gif.previewUrl))
                            .frame(height: 110)
                            .frame(maxWidth: .infinity)
                            .background(Palette.sdRule)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(Space.md)
        }
        .searchable(text: $query, prompt: "Search GIFs")
        .onChange(of: query) { _, q in debounce(q) }
        .task { await reload() }
    }

    private func reload() async {
        loading = true
        let result: [GifResult]
        if query.trimmingCharacters(in: .whitespaces).isEmpty {
            result = (try? await APIClient.shared.trendingGifs()) ?? []
        } else {
            result = (try? await APIClient.shared.searchGifs(query)) ?? []
        }
        gifs = result
        loading = false
    }
    private func debounce(_ q: String) {
        searchTask?.cancel()
        searchTask = Task {
            try? await Task.sleep(for: .milliseconds(350))
            if Task.isCancelled { return }
            await reload()
        }
    }
}

// MARK: - Homework detail sheet (from tapping a homework card)

struct HomeworkDetailSheet: View {
    @Environment(AppStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    let homeworkId: String

    private var item: HomeworkItem? { store.homework.first { $0.id == homeworkId } }

    var body: some View {
        NavigationStack {
            ZStack {
                ScreenBackground()
                if let hw = item {
                    VStack(alignment: .leading, spacing: Space.lg) {
                        Text(hw.title).font(Typography.title).foregroundStyle(Palette.sdInk)
                            .fixedSize(horizontal: false, vertical: true)
                        if let notes = hw.notes?.trimmingCharacters(in: .whitespacesAndNewlines), !notes.isEmpty {
                            Text(notes)
                                .font(Typography.body)
                                .foregroundStyle(Palette.sdInk)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        detailRow("Subject", (hw.subject?.isEmpty == false) ? hw.subject! : "—")
                        detailRow("Due", Agenda.dayLabel(hw.dueDate) + (hw.dueTime.map { " · \($0)" } ?? ""))
                        detailRow("Status", hw.isDone ? "Done ✅" : "To do")
                        if store.canChangeHomeworkProgress(hw) {
                            Button {
                                let nextDone = !hw.isDone
                                if !nextDone { Haptics.selection() }
                                Task {
                                    let ok = await store.setHomeworkStatus(hw, status: nextDone ? "done" : "todo")
                                    if ok && nextDone { Haptics.notify(.success) }
                                    else if !ok { Haptics.notify(.error) }
                                }
                            } label: {
                                Text(hw.isDone ? "Mark not done" : "Mark as done")
                                    .font(Typography.body.weight(.bold))
                                    .foregroundStyle(Palette.sdOnViolet)
                                    .frame(maxWidth: .infinity, minHeight: 44)
                                    .background(hw.isDone ? Palette.sdMuted : Palette.sdViolet, in: RoundedRectangle(cornerRadius: Radius.field, style: .continuous))
                            }
                            .buttonStyle(.plain)
                        } else {
                            Text("The student updates their own progress. You can review the assignment together.")
                                .font(Typography.body)
                                .foregroundStyle(Palette.sdMuted)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        Spacer()
                    }
                    .padding(Space.xl)
                    .frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    VStack(spacing: Space.md) {
                        Image(systemName: "questionmark.circle").font(.system(size: 34)).foregroundStyle(Palette.sdMuted)
                        Text("This assignment is no longer available.").font(Typography.body).foregroundStyle(Palette.sdMuted)
                    }
                    .padding(Space.xl)
                }
            }
            .navigationTitle("Homework")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } } }
        }
    }

    private func detailRow(_ label: String, _ value: String) -> some View {
        HStack {
            Text(label).font(Typography.caption.weight(.bold)).foregroundStyle(Palette.sdMuted)
            Spacer()
            Text(value).font(Typography.body).foregroundStyle(Palette.sdInk)
        }
        .padding(.vertical, Space.sm)
        .overlay(Divider().overlay(Palette.sdRule), alignment: .bottom)
    }
}
