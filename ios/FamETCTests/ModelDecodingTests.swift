import XCTest
@testable import FamETC

/// Guards the hand-written Codable layer against drift from server.js's actual
/// response shapes (lib/family.js publicFamily, lib/chat.js sendMessage/listMessages).
final class ModelDecodingTests: XCTestCase {

    func testNewsChatCardDecodesArticleAndLegacyCardsRemainCompatible() throws {
        let card = try JSONDecoder().decode(ChatCard.self, from: Data(#"{"type":"news","id":"nt_news","title":"A cleaner future","url":"https://example.test/news","source":"Example News"}"#.utf8))
        XCTAssertEqual(card.url, "https://example.test/news")
        XCTAssertEqual(card.source, "Example News")
        let restored = try JSONDecoder().decode(ChatCard.self, from: JSONEncoder().encode(card))
        XCTAssertEqual(restored, card)
        let legacy = try JSONDecoder().decode(ChatCard.self, from: Data(#"{"type":"event","id":"e_1","title":"Soccer"}"#.utf8))
        XCTAssertNil(legacy.url)
        XCTAssertNil(legacy.source)
        // A card from before the Hermes nudge fields shipped (or any non-nudge
        // card type) must keep decoding with all of them nil.
        XCTAssertNil(legacy.kind)
        XCTAssertNil(legacy.lines)
        XCTAssertNil(legacy.actions)
        XCTAssertNil(legacy.state)
    }

    // MARK: - Hermes private thread + nudges (docs/HERMES-THREADS-CONTRACT.md)

    func testDecodesHermesNudgeCardWithActionsAndState() throws {
        let payload = """
        {
          "messages": [{
            "id": "m_hermes_1", "familyId": "f_1", "senderType": "agent", "senderId": "hermes",
            "senderName": "Hermes", "text": "Ryshi's school ended now. Arya finishes in 30 min.",
            "card": {
              "type": "hermes-nudge", "id": "home-kid:2026-09-26", "kind": "home-kid", "title": null,
              "lines": ["Paneer wraps · 20 min · you have 7 of 9"],
              "actions": [
                { "id": "open-homework", "label": "Open homework", "style": "primary", "open": "homework" },
                { "id": "later", "label": "In 30 min", "style": "secondary", "done": false, "doneLabel": null }
              ],
              "state": { "status": "open", "label": null, "at": null, "by": null, "until": null }
            },
            "createdAt": "2026-09-26T08:10:00.000Z", "deleted": false, "deletedBy": null,
            "flagged": false, "flagReason": null, "flaggedBy": null, "roomId": "hermes"
          }]
        }
        """
        let r = try JSONDecoder().decode(MessagesResponse.self, from: Data(payload.utf8))
        let message = try XCTUnwrap(r.messages.first)
        XCTAssertEqual(message.senderType, "agent")
        XCTAssertEqual(message.senderId, "hermes")
        XCTAssertEqual(message.roomId, "hermes")
        XCTAssertEqual(message.card?.type, "hermes-nudge")
        XCTAssertEqual(message.card?.kind, "home-kid")
        XCTAssertEqual(message.card?.lines, ["Paneer wraps · 20 min · you have 7 of 9"])
        XCTAssertEqual(message.card?.actions?.count, 2)
        XCTAssertEqual(message.card?.actions?.first?.id, "open-homework")
        XCTAssertEqual(message.card?.actions?.first?.style, "primary")
        XCTAssertEqual(message.card?.actions?.first?.open, "homework")
        XCTAssertEqual(message.card?.actions?.last?.id, "later")
        XCTAssertEqual(message.card?.actions?.last?.done, false)
        XCTAssertEqual(message.card?.state?.status, "open")

        // Round-trips through Encodable too (local cache persistence).
        let restored = try JSONDecoder().decode(ChatMessage.self, from: JSONEncoder().encode(message))
        XCTAssertEqual(restored, message)
    }

    /// A resolved nudge (state.status != "open") is what a card looks like
    /// once its buttons are gone and it just shows a quiet chip.
    func testDecodesResolvedHermesNudgeState() throws {
        let card = try JSONDecoder().decode(ChatCard.self, from: Data(#"{"type":"hermes-nudge","id":"n_1","kind":"kid-reminder","lines":[],"actions":[],"state":{"status":"done","label":"Done","at":"2026-09-26T09:00:00.000Z","by":"u_1"}}"#.utf8))
        XCTAssertEqual(card.state?.status, "done")
        XCTAssertEqual(card.state?.label, "Done")
        XCTAssertNil(card.state?.until)
    }

    func testDailyNewsEditionDecodesMissingCategoryAndLegacyResponse() throws {
        let current = Data(#"{"items":[],"maxAgeDays":14,"editionDate":"2026-09-07","choices":[{"category":"regional","label":"Local/Regional","article":null}]}"#.utf8)
        let news = try JSONDecoder().decode(RecentNewsResponse.self, from: current)
        XCTAssertEqual(news.editionDate, "2026-09-07")
        XCTAssertEqual(news.choices?.first?.category, "regional")
        XCTAssertNil(news.choices?.first?.article)
        let legacy = try JSONDecoder().decode(RecentNewsResponse.self, from: Data(#"{"items":[],"maxAgeDays":14}"#.utf8))
        XCTAssertNil(legacy.choices)
    }

    func testSharedVocabularyContextContractDecodesRationales() throws {
        let payload = #"{"date":"2026-09-07","weekStart":"2026-09-07","word":{"word":"Pragmatic","pos":"adjective","def":"Practical.","example":"A pragmatic plan."},"weekWords":[],"challenge":{"id":"vocabulary-v1-2026-09-07","prompt":"Pick the misuse.","options":[{"text":"First context","explanation":"Practical choice"},{"text":"Second context","explanation":"Practical response"},{"text":"Third context","explanation":"Dogmatic, not practical"}],"answerIndex":2}}"#
        let value = try JSONDecoder().decode(DailyVocabularyResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(value.word.word, "Pragmatic")
        XCTAssertEqual(value.challenge.options.count, 3)
        XCTAssertEqual(value.challenge.options[value.challenge.answerIndex].explanation, "Dogmatic, not practical")
    }

    func testWeeklyLearningAndQuestionPuzzleRemainAdditive() throws {
        let vocabulary = try JSONDecoder().decode(DailyVocabularyResponse.self, from: Data(#"{"date":"2026-09-24","weekStart":"2026-09-21","word":{"word":"Pragmatic","pos":"adjective","def":"Practical.","example":"A pragmatic plan."},"weekWords":[],"challenge":{"id":"v1","prompt":"Pick.","options":[{"text":"A","explanation":"Why"}],"answerIndex":0},"theme":"Evidence","root":{"form":"prag","meaning":"do","origin":"Greek"},"quote":{"text":"Observe.","author":"Fam ETC","theme":"Evidence","weekStart":"2026-09-21"},"lesson":{"title":"Use evidence","focus":"Precision","explanation":"Say what the data supports.","examples":["The chart rises."],"grammar":{"title":"Claim","explanation":"Use a verb.","example":"The values increase."}}}"#.utf8))
        XCTAssertEqual(vocabulary.quote?.author, "Fam ETC")
        XCTAssertEqual(vocabulary.root?.form, "prag")
        XCTAssertEqual(vocabulary.lesson?.grammar?.title, "Claim")

        let puzzle = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(#"{"date":"2026-09-24","available":true,"type":"news-analysis","chart":{"title":"Rainfall","unit":"mm","labels":["Mon"],"values":[12.0],"source":{"title":"Meteorological Department","url":"https://example.test/rain","publishedAt":"2026-09-24"}},"question":{"id":"rain-1","passage":"Read the chart.","prompt":"Which day?","options":["Mon","Tue","Wed","Thu"],"answerIndex":0,"explanations":["Correct","No","No","No"]}}"#.utf8))
        XCTAssertEqual(puzzle.chart?.unit, "mm")
        XCTAssertEqual(puzzle.question?.options.count, 4)

        let friday = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(#"{"date":"2026-09-25","available":true,"type":"sat","question":{"id":"sat-1","passage":"A short passage.","prompt":"Which claim follows?","options":["A","B","C","D"],"answerIndex":1,"explanations":["No","Yes","No","No"],"attribution":"Fam ETC original SAT-style question"}}"#.utf8))
        XCTAssertNil(friday.chart)
        XCTAssertEqual(friday.question?.answerIndex, 1)
        XCTAssertEqual(friday.question?.attribution, "Fam ETC original SAT-style question")

        let wednesday = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(#"{"date":"2026-09-23","available":true,"type":"sudoku","sudoku":{"puzzle":"530070000600195000098000060800060003400803001700020006060000280000419005000080079","solution":"534678912672195348198342567859761423426853791713924856961537284287419635345286179","size":9,"difficulty":"Easy"},"mentalMath":{"title":"Shortcut","prompt":"25 × 16","answer":"400","explanation":"Quarter 100 then multiply by 16."}}"#.utf8))
        XCTAssertEqual(wednesday.mentalMath?.answer, "400")

        let legacy = try JSONDecoder().decode(DailyVocabularyResponse.self, from: Data(#"{"date":"2026-09-07","weekStart":"2026-09-07","word":{"word":"Pragmatic","pos":"adjective","def":"Practical.","example":"A pragmatic plan."},"weekWords":[],"challenge":{"id":"v1","prompt":"Pick.","options":[{"text":"A","explanation":"Why"}],"answerIndex":0}}"#.utf8))
        XCTAssertNil(legacy.quote)
        XCTAssertNil(legacy.lesson)
    }

    func testCrosswordPracticeWordsAreOptionalAndDecodePerPlayerReviewDetails() throws {
        let legacy = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(#"{"date":"2026-09-24","available":true}"#.utf8))
        XCTAssertNil(legacy.practiceWords)

        let puzzle = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(#"{"date":"2026-09-24","available":true,"practiceWords":[{"word":"pragmatic","definition":"Practical and sensible.","example":"A pragmatic plan.","reason":"Missed last week"}]}"#.utf8))
        XCTAssertEqual(puzzle.practiceWords?.first?.word, "pragmatic")
        XCTAssertEqual(puzzle.practiceWords?.first?.reason, "Missed last week")
    }

    func testKidPhotoRemainsCompatibleWithLegacyProfiles() throws {
        let data = ##"{"id":"k1","name":"Maya","grade":"6","color":"#123456","createdAt":"2026-09-07"}"##.data(using: .utf8)!
        var kid = try JSONDecoder().decode(Kid.self, from: data)
        XCTAssertNil(kid.photo)
        kid.photo = "data:image/jpeg;base64,AAAA"
        let restored = try JSONDecoder().decode(Kid.self, from: JSONEncoder().encode(kid))
        XCTAssertEqual(restored.photo, kid.photo)
        XCTAssertEqual(restored.color, "#123456")
    }


    func testDecodesPrivateFeedTimetableMarker() throws {
        let payload = """
        {
          "uid": "lesson-1",
          "feedId": "sta-child-timetable",
          "title": "Maths",
          "start": "2026-09-07T08:00:00+07:00",
          "kidId": "arya"
        }
        """
        let event = try JSONDecoder().decode(CalendarEvent.self, from: Data(payload.utf8))
        XCTAssertEqual(event.feedId, "sta-child-timetable")
        XCTAssertTrue(event.isImportedTimetable)
    }

    private let chatPayload = """
    {
      "messages": [
        {
          "id": "m_1",
          "familyId": "f_1",
          "senderType": "parent",
          "senderId": "u_1",
          "postedByUserId": "u_1",
          "text": "Don't forget soccer practice at 5!",
          "card": null,
          "createdAt": "2026-07-03T12:00:00.000Z",
          "deleted": false,
          "deletedBy": null,
          "flagged": false,
          "flagReason": null,
          "flaggedBy": null
        },
        {
          "id": "m_2",
          "familyId": "f_1",
          "senderType": "kid",
          "senderId": "k_1",
          "postedByUserId": "u_1",
          "text": "Ok!",
          "card": { "type": "event", "id": "e_1", "title": "Soccer practice" },
          "createdAt": "2026-07-03T12:05:00.000Z",
          "deleted": false,
          "deletedBy": null,
          "flagged": false,
          "flagReason": null,
          "flaggedBy": null
        }
      ]
    }
    """

    func testDecodesMessagesResponse() throws {
        let r = try JSONDecoder().decode(MessagesResponse.self, from: Data(chatPayload.utf8))
        XCTAssertEqual(r.messages.count, 2)
        XCTAssertEqual(r.messages[0].senderType, "parent")
        XCTAssertEqual(r.messages[1].senderType, "kid")
        XCTAssertEqual(r.messages[1].card?.type, "event")
        XCTAssertEqual(r.messages[1].card?.title, "Soccer practice")
        XCTAssertNil(r.messages[0].card)
        XCTAssertFalse(r.messages[0].deleted)
    }

    func testChatMessageEncodeDecodeRoundTrip() throws {
        let original = ChatMessage(
            id: "m_99",
            familyId: "f_1",
            senderType: "parent",
            senderId: "u_1",
            postedByUserId: "u_1",
            text: "Round trip test",
            card: ChatCard(type: "homework", id: "h_1", title: "Math worksheet"),
            createdAt: "2026-07-03T12:00:00.000Z",
            deleted: false,
            deletedBy: nil,
            flagged: false,
            flagReason: nil,
            flaggedBy: nil
        )
        let data = try JSONEncoder().encode(original)
        let decoded = try JSONDecoder().decode(ChatMessage.self, from: data)
        XCTAssertEqual(decoded.id, original.id)
        XCTAssertEqual(decoded.text, original.text)
        XCTAssertEqual(decoded.card?.id, original.card?.id)
        XCTAssertEqual(decoded.card?.title, original.card?.title)
    }

    func testDecodesMessageWithGifMedia() throws {
        let payload = """
        {
          "message": {
            "id": "m_3", "familyId": "f_1", "senderType": "parent", "senderId": "u_1",
            "postedByUserId": "u_1", "text": "", "card": null,
            "media": { "type": "gif", "url": "https://giphy.com/x.gif", "previewUrl": "https://giphy.com/x-preview.gif", "width": 200, "height": 150 },
            "createdAt": "2026-07-04T09:00:00.000Z",
            "deleted": false, "deletedBy": null, "flagged": false, "flagReason": null, "flaggedBy": null
          }
        }
        """
        let r = try JSONDecoder().decode(MessageResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.message.media?.type, "gif")
        XCTAssertEqual(r.message.media?.previewUrl, "https://giphy.com/x-preview.gif")
        XCTAssertEqual(r.message.media?.width, 200)
    }

    // MARK: - Voice messages (docs/VOICE-MESSAGES.md)

    func testDecodesVoiceMessageAudioMedia() throws {
        let payload = """
        {
          "messages": [{
            "id": "m_v1", "familyId": "f_1", "senderType": "kid", "senderId": "k_1",
            "postedByUserId": "u_kid", "text": "",
            "media": { "type": "attachment", "attachmentId": "a_0123456789abcdef0123456789abcdef0123",
                       "url": "/api/chat/attachments/a_0123456789abcdef0123456789abcdef0123",
                       "filename": "voice.m4a", "mimeType": "audio/mp4", "size": 48213,
                       "kind": "audio", "durationMs": 6200 },
            "createdAt": "2026-10-27T09:00:00.000Z",
            "deleted": false, "deletedBy": null, "flagged": false, "flagReason": null, "flaggedBy": null,
            "roomId": "family"
          }]
        }
        """
        let r = try JSONDecoder().decode(MessagesResponse.self, from: Data(payload.utf8))
        let media = try XCTUnwrap(r.messages.first?.media)
        XCTAssertEqual(media.type, "attachment")
        XCTAssertEqual(media.kind, "audio")
        XCTAssertEqual(media.durationMs, 6200)
        XCTAssertEqual(media.mimeType, "audio/mp4")
        XCTAssertEqual(media.attachmentKind, "audio")
        XCTAssertTrue(media.isVoiceMessage)
        XCTAssertEqual(r.messages.first?.previewText, "🎤 Voice message")

        // The disk cache round-trips through JSONEncoder: durationMs must survive.
        let restored = try JSONDecoder().decode(ChatMessage.self, from: JSONEncoder().encode(r.messages[0]))
        XCTAssertEqual(restored.media?.durationMs, 6200)
        XCTAssertEqual(restored, r.messages[0])
    }

    func testPhotoAttachmentWithoutDurationStillDecodesAndIsNotVoice() throws {
        let payload = """
        {
          "message": {
            "id": "m_p1", "familyId": "f_1", "senderType": "parent", "senderId": "u_1",
            "postedByUserId": "u_1", "text": "",
            "media": { "type": "attachment", "attachmentId": "a_1", "url": "/api/chat/attachments/a_1",
                       "filename": "beach.jpg", "mimeType": "image/jpeg", "size": 1200, "kind": "photo" },
            "createdAt": "2026-10-27T09:00:00.000Z",
            "deleted": false, "deletedBy": null, "flagged": false, "flagReason": null, "flaggedBy": null
          }
        }
        """
        let r = try JSONDecoder().decode(MessageResponse.self, from: Data(payload.utf8))
        XCTAssertNil(r.message.media?.durationMs)
        XCTAssertEqual(r.message.media?.attachmentKind, "photo")
        XCTAssertEqual(r.message.media?.isVoiceMessage, false)
        XCTAssertEqual(r.message.previewText, "Sent a photo")
    }

    func testAudioKindFallsBackToMimeTypeWhenKindMissing() throws {
        let media = try JSONDecoder().decode(ChatMedia.self, from: Data(#"{"type":"attachment","attachmentId":"a_2","url":"/api/chat/attachments/a_2","mimeType":"audio/mp4","durationMs":1500}"#.utf8))
        XCTAssertEqual(media.attachmentKind, "audio")
        XCTAssertTrue(media.isVoiceMessage)
        XCTAssertEqual(media.durationMs, 1500)
    }

    func testDecodesAudioUploadDescriptorWithAndWithoutDuration() throws {
        let audio = try JSONDecoder().decode(ChatAttachmentDescriptor.self, from: Data(#"{"type":"attachment","attachmentId":"a_3","url":"/api/chat/attachments/a_3","filename":"voice.m4a","mimeType":"audio/mp4","size":48213,"kind":"audio","durationMs":6200}"#.utf8))
        XCTAssertEqual(audio.kind, "audio")
        XCTAssertEqual(audio.durationMs, 6200)
        // Photo/video/file descriptors predate durationMs and must keep decoding.
        let photo = try JSONDecoder().decode(ChatAttachmentDescriptor.self, from: Data(#"{"type":"attachment","attachmentId":"a_4","url":"/api/chat/attachments/a_4","filename":"a.jpg","mimeType":"image/jpeg","size":10,"kind":"photo"}"#.utf8))
        XCTAssertNil(photo.durationMs)
    }

    func testDecodesFamilyWithParentsNames() throws {
        let payload = """
        {
          "family": {
            "id": "f_1", "name": "The Smiths", "inviteCode": "ABC123",
            "parentIds": ["u_1", "u_2"],
            "parents": [ { "id": "u_1", "name": "Mona" }, { "id": "u_2", "name": null } ],
            "kids": [], "createdAt": "2026-07-01T00:00:00.000Z"
          }
        }
        """
        let r = try JSONDecoder().decode(FamilyResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.family.parents?.count, 2)
        XCTAssertEqual(r.family.parents?.first?.name, "Mona")
        XCTAssertNil(r.family.parents?[1].name)
    }

    func testDecodesMeWithRoleAndKidId() throws {
        let payload = """
        { "user": { "id": "u_kid", "email": "", "name": "Arya", "role": "kid", "kidId": "k_9" } }
        """
        let r = try JSONDecoder().decode(MeResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.user?.role, "kid")
        XCTAssertEqual(r.user?.kidId, "k_9")
    }

    func testDecodesFamilyResponseWithKidsNoEmailField() throws {
        let payload = """
        {
          "family": {
            "id": "f_1",
            "name": "The Smiths",
            "inviteCode": "ABC123",
            "parentIds": ["u_1"],
            "kids": [
              { "id": "k_1", "name": "Ava", "grade": "3", "color": "#6C63FF", "createdAt": "2026-07-01T00:00:00.000Z" }
            ],
            "createdAt": "2026-07-01T00:00:00.000Z"
          }
        }
        """
        let r = try JSONDecoder().decode(FamilyResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.family.kids.count, 1)
        XCTAssertEqual(r.family.kids[0].name, "Ava")
        XCTAssertEqual(r.family.inviteCode, "ABC123")
    }

    func testDecodesKidFamilyResponseWithRedactedInviteCode() throws {
        let payload = """
        {
          "families": [{
            "id": "f_1",
            "name": "The Smiths",
            "parentIds": ["u_parent"],
            "parents": [{ "id": "u_parent", "name": "Mona" }],
            "kids": [
              { "id": "k_9", "name": "Arya", "grade": "7", "color": "#6C63FF", "createdAt": "2026-07-01T00:00:00.000Z" }
            ],
            "createdAt": "2026-07-01T00:00:00.000Z"
          }]
        }
        """

        let response = try JSONDecoder().decode(FamiliesResponse.self, from: Data(payload.utf8))

        XCTAssertEqual(response.families.first?.id, "f_1")
        XCTAssertEqual(response.families.first?.kids.first?.id, "k_9")
        XCTAssertNil(response.families.first?.inviteCode)
    }

    /// Mirrors an expanded occurrence from lib/events.js `expandRecurring`: the
    /// `repeat` JSON key (a Swift keyword) maps to `repeatRule`, and the
    /// recurrence-only fields (seriesId/recurring/occurrenceDate/endDate) decode.
    func testDecodesFamilyEventRecurringOccurrence() throws {
        let payload = """
        {
          "event": {
            "id": "ev_1", "title": "Soccer camp", "date": "2026-07-13",
            "endDate": "2026-07-14", "time": "09:00", "endTime": null,
            "notes": null, "category": "sports", "kidId": null,
            "repeat": "weekly", "repeatUntil": "2026-08-30",
            "seriesId": "ev_1", "recurring": true, "occurrenceDate": "2026-07-13"
          }
        }
        """
        let r = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.event.repeatRule, "weekly")
        XCTAssertTrue(r.event.isRecurring)
        XCTAssertEqual(r.event.endDate, "2026-07-14")
        XCTAssertEqual(r.event.seriesId, "ev_1")
        XCTAssertEqual(r.event.occurrenceDate, "2026-07-13")
    }

    func testDecodesPlainFamilyEventWithNoRecurrenceExtras() throws {
        let payload = """
        {
          "event": {
            "id": "ev_2", "title": "Dentist", "date": "2026-07-15",
            "time": "14:00", "notes": null, "category": "other", "kidId": null
          }
        }
        """
        let r = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(payload.utf8))
        XCTAssertNil(r.event.repeatRule)
        XCTAssertNil(r.event.endDate)
        XCTAssertNil(r.event.seriesId)
        XCTAssertFalse(r.event.isRecurring)
    }

    func testDecodesChatSourceAndIdempotentCreationFlag() throws {
        let payload = """
        {
          "event": {
            "id": "ev_chat_1", "title": "Pick up Ava", "date": "2026-07-15",
            "time": "17:00", "notes": null, "category": "other", "kidId": null,
            "sourceType": "chat", "sourceId": "m_family_1"
          },
          "existing": true
        }
        """
        let r = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.event.sourceType, "chat")
        XCTAssertEqual(r.event.sourceId, "m_family_1")
        XCTAssertEqual(r.existing, true)
    }

    /// `canEdit` (GET /api/calendar/events) is true when this user created the
    /// event or is a parent; a kid-created event another kid can't touch omits
    /// it as false. Missing entirely (back-compat/cache) must decode to nil,
    /// which the UI treats as not-editable.
    func testDecodesFamilyEventCanEdit() throws {
        let payload = """
        {
          "event": {
            "id": "ev_3", "title": "Piano lesson", "date": "2026-07-16",
            "time": null, "notes": null, "category": "other", "kidId": null,
            "canEdit": true
          }
        }
        """
        let r = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.event.canEdit, true)
    }

    func testDecodesFamilyEventMissingCanEditAsNil() throws {
        let payload = """
        {
          "event": {
            "id": "ev_4", "title": "Someone else's event", "date": "2026-07-17",
            "time": null, "notes": null, "category": "other", "kidId": null
          }
        }
        """
        let r = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(payload.utf8))
        XCTAssertNil(r.event.canEdit)
    }

    func testDecodesFamilyEventDriverFields() throws {
        let withDriver = """
        {
          "event": {
            "id": "ev_drive_1", "title": "Soccer practice", "date": "2026-07-20",
            "driverMemberId": "u_parent_1", "driverName": "Sam"
          }
        }
        """
        let r1 = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(withDriver.utf8))
        XCTAssertEqual(r1.event.driverMemberId, "u_parent_1")
        XCTAssertEqual(r1.event.driverName, "Sam")

        let oldPayload = """
        {
          "event": {
            "id": "ev_drive_2", "title": "Swim meet", "date": "2026-07-21"
          }
        }
        """
        let r2 = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(oldPayload.utf8))
        XCTAssertNil(r2.event.driverMemberId)
        XCTAssertNil(r2.event.driverName)
    }

    func testDecodesLegacyHomeworkWithoutChecklist() throws {
        let payload = """
        {
          "id": "hw_legacy", "kidId": "k_1", "title": "Math worksheet",
          "subject": "Math", "dueDate": "2026-09-01", "dueTime": null,
          "status": "todo", "effortMin": 25
        }
        """

        let item = try JSONDecoder().decode(HomeworkItem.self, from: Data(payload.utf8))

        XCTAssertNil(item.notes)
        XCTAssertNil(item.checklist)
        XCTAssertTrue(item.checklistItems.isEmpty)
        XCTAssertEqual(item.completedChecklistCount, 0)
        XCTAssertEqual(item.remainingChecklistCount, 0)
        XCTAssertNil(item.firstIncompleteChecklistIndex)
        XCTAssertNil(item.firstIncompleteChecklistItem)
    }

    func testDecodesHomeworkChecklistProgressAndNextStep() throws {
        let payload = """
        {
          "id": "hw_steps", "kidId": "k_1", "title": "History essay",
          "subject": "History", "dueDate": "2026-09-03", "dueTime": "16:00",
          "status": "in_progress", "effortMin": 60, "notes": "Use two sources",
          "checklist": [
            { "text": "Choose a topic", "done": true },
            { "text": "Draft an outline", "done": false },
            { "text": "Write the introduction", "done": false }
          ]
        }
        """

        let item = try JSONDecoder().decode(HomeworkItem.self, from: Data(payload.utf8))

        XCTAssertEqual(item.notes, "Use two sources")
        XCTAssertEqual(item.checklistItems.count, 3)
        XCTAssertEqual(item.completedChecklistCount, 1)
        XCTAssertEqual(item.remainingChecklistCount, 2)
        XCTAssertEqual(item.firstIncompleteChecklistIndex, 1)
        XCTAssertEqual(item.firstIncompleteChecklistItem?.text, "Draft an outline")
        XCTAssertFalse(item.firstIncompleteChecklistItem?.done ?? true)
    }

    func testHomeworkMemberwiseInitializerKeepsChecklistFieldsOptional() {
        let item = HomeworkItem(
            id: "hw_memberwise",
            kidId: nil,
            title: "Read chapter 4",
            subject: nil,
            dueDate: "2026-09-04",
            dueTime: nil,
            status: "todo",
            effortMin: nil
        )

        XCTAssertNil(item.notes)
        XCTAssertTrue(item.checklistItems.isEmpty)
    }

    // MARK: - Trips (docs/TRIPS-PLAN.md)

    /// A trip chat message carries `roomId`/`senderName` (server can't resolve
    /// a guest's name via `family.parents`, so it's sent pre-resolved).
    func testDecodesChatMessageWithRoomIdAndSenderName() throws {
        let payload = """
        {
          "message": {
            "id": "m_5", "familyId": "f_1", "senderType": "parent", "senderId": "u_9",
            "postedByUserId": "u_9", "text": "See you at the gate!", "card": null,
            "createdAt": "2026-07-04T09:00:00.000Z",
            "deleted": false, "deletedBy": null, "flagged": false, "flagReason": null, "flaggedBy": null,
            "roomId": "trip:t_1", "senderName": "Jamie (guest)"
          }
        }
        """
        let r = try JSONDecoder().decode(MessageResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.message.roomId, "trip:t_1")
        XCTAssertEqual(r.message.senderName, "Jamie (guest)")
    }

    /// A message from a pre-Trips server (or old cache) omits `roomId`/
    /// `senderName` entirely — both must decode to nil, never fail decoding.
    func testDecodesChatMessageMissingRoomIdAndSenderNameAsNil() throws {
        let r = try JSONDecoder().decode(MessagesResponse.self, from: Data(chatPayload.utf8))
        XCTAssertNil(r.messages[0].roomId)
        XCTAssertNil(r.messages[0].senderName)
    }

    /// `GET /api/chat/rooms` is a bare array (no wrapper object); the family
    /// entry has no `tripId`/`memberCount`, the trip entry has both.
    func testDecodesChatRoomsArray() throws {
        let payload = """
        [
          { "roomId": "family", "title": "The Smiths" },
          { "roomId": "trip:t_1", "tripId": "t_1", "title": "Lisbon 2026", "memberCount": 4 }
        ]
        """
        let rooms = try JSONDecoder().decode([ChatRoom].self, from: Data(payload.utf8))
        XCTAssertEqual(rooms.count, 2)
        XCTAssertEqual(rooms[0].roomId, "family")
        XCTAssertNil(rooms[0].tripId)
        XCTAssertEqual(rooms[1].tripId, "t_1")
        XCTAssertEqual(rooms[1].memberCount, 4)
        XCTAssertEqual(rooms[1].id, "trip:t_1")
        // Pre-Hermes payload — `kind` must decode to nil, not fail.
        XCTAssertNil(rooms[0].kind)
        XCTAssertNil(rooms[1].kind)
    }

    /// docs/HERMES-THREADS-CONTRACT.md §1: the private Hermes thread room, with
    /// `kind` tagging every room ("family" | "assistant" | "trip").
    func testDecodesChatRoomsArrayWithHermesAndKind() throws {
        let payload = """
        [
          { "roomId": "family", "title": "The Smiths", "kind": "family" },
          { "roomId": "hermes", "title": "Hermes", "kind": "assistant" },
          { "roomId": "trip:t_1", "tripId": "t_1", "title": "Lisbon 2026", "memberCount": 4, "kind": "trip" }
        ]
        """
        let rooms = try JSONDecoder().decode([ChatRoom].self, from: Data(payload.utf8))
        XCTAssertEqual(rooms.count, 3)
        XCTAssertEqual(rooms[0].kind, "family")
        XCTAssertEqual(rooms[1].roomId, "hermes")
        XCTAssertEqual(rooms[1].title, "Hermes")
        XCTAssertEqual(rooms[1].kind, "assistant")
        XCTAssertNil(rooms[1].tripId)
        XCTAssertEqual(rooms[2].kind, "trip")
    }

    /// Pure-logic guard for the room→endpoint mapping (`APIClient.chatBasePath`,
    /// `static` like `chatBuzzPath` specifically so it's testable without a
    /// live client/network): family and trip behavior must stay unchanged
    /// while "hermes" routes to the private thread endpoint
    /// (docs/HERMES-THREADS-CONTRACT.md §2).
    func testChatBasePathMapsHermesFamilyAndTripRooms() {
        XCTAssertEqual(APIClient.chatBasePath("hermes"), "/api/hermes/thread/messages")
        XCTAssertEqual(APIClient.chatBasePath(familyRoomId), "/api/chat/messages")
        XCTAssertEqual(APIClient.chatBasePath("trip:t_1"), "/api/trips/t_1/chat/messages")
    }

    // MARK: - Meals (parent composite + family shopping projection)

    /// `GET /api/meals` — pantry/menu/shopping/prefs, per the Meals feature's
    /// server contract. `pantryEvents` is present in the real payload but
    /// undeclared on `MealsState` (server-internal audit data the app doesn't
    /// render) — Codable must ignore it rather than fail decoding.
    func testDecodesMealsState() throws {
        let payload = """
        {
          "pantry": [
            { "id": "p_1", "name": "Milk", "category": "dairy", "level": "low", "unitHint": "1 gallon", "expiresOn": "2026-08-10", "updatedAt": "2026-08-01T00:00:00.000Z", "updatedBy": "u_1" }
          ],
          "pantryEvents": [ { "type": "restock", "pantryId": "p_1" } ],
          "menu": [
            { "id": "m_1", "date": "2026-08-05", "slot": "dinner", "title": "Tacos", "note": "Kid-friendly", "createdAt": "2026-08-01T00:00:00.000Z" }
          ],
          "shopping": [
            { "id": "s_1", "name": "Eggs", "category": "dairy", "checked": false }
          ],
          "prefs": {
            "dinnerTime": "18:30",
            "cuisines": ["mexican", "italian"],
            "avoid": ["peanuts"],
            "diets": [],
            "targets": { "proteinGPerMeal": 25, "fiberGPerMeal": 8 }
          }
        }
        """
        let state = try JSONDecoder().decode(MealsState.self, from: Data(payload.utf8))
        XCTAssertEqual(state.pantry.count, 1)
        XCTAssertEqual(state.pantry[0].level, "low")
        XCTAssertEqual(state.pantry[0].unitHint, "1 gallon")
        XCTAssertEqual(state.menu.count, 1)
        XCTAssertEqual(state.menu[0].title, "Tacos")
        XCTAssertFalse(state.menu[0].isCooked)
        XCTAssertEqual(state.shopping.count, 1)
        XCTAssertFalse(state.shopping[0].checked)
        XCTAssertEqual(state.prefs?.dinnerTime, "18:30")
        XCTAssertEqual(state.prefs?.targets?.proteinGPerMeal, 25)
    }

    /// A minimal payload (empty arrays, no prefs) — the shape a brand-new family
    /// gets before adding anything — must decode without any optional exploding.
    func testDecodesEmptyMealsState() throws {
        let payload = """
        { "pantry": [], "menu": [], "shopping": [] }
        """
        let state = try JSONDecoder().decode(MealsState.self, from: Data(payload.utf8))
        XCTAssertTrue(state.pantry.isEmpty)
        XCTAssertTrue(state.menu.isEmpty)
        XCTAssertTrue(state.shopping.isEmpty)
        XCTAssertNil(state.prefs)
    }

    func testDecodesCanonicalFamilyShoppingProjection() throws {
        let payload = """
        {
          "shopping": [
            { "id": "si_1", "text": "Mangoes", "category": "produce", "assigneeUserId": "kid_1", "done": true,
              "doneBy": "kid_user_1", "doneAt": "2026-08-08T12:00:00.000Z", "addedBy": "parent_1",
              "createdAt": "2026-08-08T11:00:00.000Z", "sourceType": "chat", "sourceId": "m_chat_1" }
          ]
        }
        """
        let response = try JSONDecoder().decode(ShoppingItemsResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(response.shopping.count, 1)
        XCTAssertEqual(response.shopping[0].text, "Mangoes")
        XCTAssertTrue(response.shopping[0].done)
        XCTAssertEqual(response.shopping[0].doneBy, "kid_user_1")
        XCTAssertEqual(response.shopping[0].sourceType, "chat")
        XCTAssertEqual(response.shopping[0].sourceId, "m_chat_1")

        let encoded = try JSONEncoder().encode(response.shopping[0])
        let json = try XCTUnwrap(String(data: encoded, encoding: .utf8))
        XCTAssertTrue(json.contains("\"text\""))
        XCTAssertTrue(json.contains("\"done\""))
        XCTAssertFalse(json.contains("\"name\""))
        XCTAssertFalse(json.contains("\"checked\""))
    }

    /// `POST /api/ai/parse` (kind:"pantry") response — the AI-detected items
    /// shown in the pantry-scan review list before the user confirms/bulk-adds.
    func testDecodesAIParsePantryResponse() throws {
        let payload = """
        {
          "items": [
            { "name": "Carrots", "category": "produce", "levelGuess": "plenty", "unitHint": "1 bag" },
            { "name": "Chicken breast", "category": "protein", "levelGuess": "some" }
          ]
        }
        """
        let r = try JSONDecoder().decode(AIParsePantryResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(r.items.count, 2)
        XCTAssertEqual(r.items[0].name, "Carrots")
        XCTAssertEqual(r.items[0].levelGuess, "plenty")
        XCTAssertEqual(r.items[1].unitHint, nil)
    }

    /// A cooked menu entry carries `cookedAt`; `isCooked` must reflect it.
    func testDecodesCookedMenuEntry() throws {
        let payload = """
        {
          "entry": {
            "id": "m_2", "date": "2026-08-06", "slot": "dinner", "title": "Pasta",
            "createdAt": "2026-08-01T00:00:00.000Z", "cookedAt": "2026-08-06T19:00:00.000Z"
          }
        }
        """
        let r = try JSONDecoder().decode(MenuEntryResponse.self, from: Data(payload.utf8))
        XCTAssertTrue(r.entry.isCooked)
    }

    func testDecodesRecipeLibraryWithPantryCoverage() throws {
        let payload = """
        {
          "recipes": [{
            "id": "rc_dal_tadka", "title": "Dal Tadka", "cuisine": "indian", "region": "north-indian",
            "slots": ["lunch", "dinner"], "veg": true, "spice": 1, "kidFriendly": true, "timeMins": 35,
            "prep": [{ "label": "Soak toor dal", "leadHours": 2 }],
            "ingredients": [
              { "name": "toor dal", "category": "protein", "core": true, "qtyHint": "1 cup" },
              { "name": "turmeric", "category": "spice", "core": true, "qtyHint": "1/2 tsp" }
            ],
            "steps": ["Cook the dal.", "Add the tempering."],
            "proteinGPerPortion": 12, "fiberGPerPortion": 8,
            "allergens": ["dairy"], "tags": ["weeknight"],
            "coverage": { "have": ["toor dal"], "missing": ["turmeric"], "coreMissing": ["turmeric"], "ratio": 0.5 }
          }]
        }
        """
        let response = try JSONDecoder().decode(RecipeListResponse.self, from: Data(payload.utf8))
        let recipe = try XCTUnwrap(response.recipes.first)
        XCTAssertEqual(recipe.title, "Dal Tadka")
        XCTAssertEqual(recipe.ingredients.first?.qtyHint, "1 cup")
        XCTAssertEqual(recipe.prep.first?.leadHours, 2)
        XCTAssertEqual(recipe.coverage?.have, ["toor dal"])
        XCTAssertEqual(recipe.coverage?.coreMissing, ["turmeric"])
        XCTAssertEqual(recipe.coverage?.ratio, 0.5)
    }

    func testPantryScanMergerCombinesOverlappingPhotos() {
        let first = [ScannedPantryItem(name: "Coconut Milk", category: "other", levelGuess: "some")]
        let second = [
            ScannedPantryItem(name: " coconut-milk ", category: "pantry", levelGuess: "plenty", unitHint: "2 cans"),
            ScannedPantryItem(name: "Carrots", category: "produce", levelGuess: "some")
        ]
        let merged = PantryScanMerger.merge(existing: first, incoming: second)
        XCTAssertEqual(merged.count, 2)
        XCTAssertEqual(merged[0].name, "Coconut Milk")
        XCTAssertEqual(merged[0].category, "pantry")
        XCTAssertEqual(merged[0].unitHint, "2 cans")
        XCTAssertEqual(merged[1].name, "Carrots")
    }

    func testDecodesRecentNewsWithThinkingQuestion() throws {
        let payload = """
        {
          "items": [{
            "id": "nasa-1", "cat": "🚀 Space", "headline": "A new view of Mars",
            "summary": "Scientists compared fresh images of the surface.",
            "url": "https://www.nasa.gov/example/", "publishedAt": "2026-08-12T08:00:00.000Z",
            "source": "NASA", "question": "What should scientists investigate next, and why?"
          }],
          "maxAgeDays": 14
        }
        """
        let response = try JSONDecoder().decode(RecentNewsResponse.self, from: Data(payload.utf8))
        XCTAssertEqual(response.maxAgeDays, 14)
        XCTAssertEqual(response.items.first?.source, "NASA")
        XCTAssertEqual(response.items.first?.question, "What should scientists investigate next, and why?")
    }

    func testDecodesWeekendCrosswordAndWednesdaySudoku() throws {
        let crosswordPayload = """
        {
          "date": "2026-08-15", "available": true, "type": "crossword",
          "title": "Weekend crossword", "instructions": "Solve all ten clues.",
          "crossword": {
            "rows": 3, "cols": 3, "solution": ["SUN", ".S.", ".A."],
            "entries": [
              { "number": 1, "direction": "across", "clue": "The star nearest Earth", "answer": "SUN", "row": 0, "col": 0 },
              { "number": 2, "direction": "down", "clue": "A space agency", "answer": "USA", "row": 0, "col": 1 }
            ]
          }
        }
        """
        let crossword = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(crosswordPayload.utf8))
        XCTAssertEqual(crossword.type, "crossword")
        XCTAssertEqual(crossword.crossword?.entries.count, 2)
        XCTAssertEqual(crossword.crossword?.entries.first?.id, "1-across")

        let sudokuPayload = """
        {
          "date": "2026-08-12", "available": true, "type": "sudoku",
          "title": "Wednesday Sudoku", "instructions": "Fill every row, column, and box.",
          "sudoku": {
            "puzzle": "530070000600195000098000060800060003400803001700020006060000280000419005000080079",
            "solution": "534678912672195348198342567859761423426853791713924856961537284287419635345286179",
            "size": 9, "difficulty": "Easy"
          }
        }
        """
        let sudoku = try JSONDecoder().decode(DailyPuzzleResponse.self, from: Data(sudokuPayload.utf8))
        XCTAssertEqual(sudoku.type, "sudoku")
        XCTAssertEqual(sudoku.sudoku?.size, 9)
        XCTAssertEqual(sudoku.sudoku?.puzzle.count, 81)
    }

    // MARK: - iPad study planning

    func testStudyStartPriorityOrdersByOverdueDateTimeThenProgress() {
        let today = "2026-09-10"
        let overdue = homeworkItem(
            id: "overdue",
            dueDate: "2026-09-09",
            dueTime: "23:00"
        )
        let dueTodayStarted = homeworkItem(
            id: "today-started",
            dueDate: today,
            dueTime: "08:00",
            status: "in_progress"
        )
        XCTAssertEqual(
            StudyStartPriority.select(from: [dueTodayStarted, overdue], today: today)?.id,
            "overdue"
        )

        let dueTomorrow = homeworkItem(
            id: "tomorrow",
            dueDate: "2026-09-11"
        )
        let dueLaterStarted = homeworkItem(
            id: "later-date-started",
            dueDate: "2026-09-12",
            status: "in_progress"
        )
        XCTAssertEqual(
            StudyStartPriority.select(from: [dueLaterStarted, dueTomorrow], today: today)?.id,
            "tomorrow"
        )

        let earlier = homeworkItem(
            id: "earlier",
            dueDate: today,
            dueTime: "08:00"
        )
        let laterStarted = homeworkItem(
            id: "later-started",
            dueDate: today,
            dueTime: "17:00",
            status: "in_progress"
        )
        XCTAssertEqual(
            StudyStartPriority.select(from: [laterStarted, earlier], today: today)?.id,
            "earlier"
        )

        let tiedTodo = homeworkItem(
            id: "tied-todo",
            dueDate: today,
            dueTime: "12:00"
        )
        let tiedStarted = homeworkItem(
            id: "tied-started",
            dueDate: today,
            dueTime: "12:00",
            status: "in_progress"
        )
        XCTAssertEqual(
            StudyStartPriority.select(from: [tiedTodo, tiedStarted], today: today)?.id,
            "tied-started"
        )
    }

    func testStudyStartPriorityExcludesCompletedAssignments() {
        let completedOverdue = homeworkItem(
            id: "completed-overdue",
            dueDate: "2026-09-01",
            status: "done"
        )
        let open = homeworkItem(id: "open", dueDate: "2026-09-10")

        XCTAssertEqual(
            StudyStartPriority.select(from: [completedOverdue, open], today: "2026-09-10")?.id,
            "open"
        )
        XCTAssertNil(StudyStartPriority.select(from: [completedOverdue], today: "2026-09-10"))
    }

    func testHomeworkWorkloadIncludesOnlyOpenAssignmentsInNextSevenLocalDays() throws {
        let start = try XCTUnwrap(DateFmt.ymd.date(from: "2026-09-01"))
        let homework = [
            homeworkItem(id: "before", dueDate: "2026-08-31"),
            homeworkItem(id: "today", dueDate: "2026-09-01", dueTime: "16:00"),
            homeworkItem(id: "today-early", dueDate: "2026-09-01", dueTime: "08:00"),
            homeworkItem(id: "completed", dueDate: "2026-09-02", status: "done"),
            homeworkItem(id: "last-day", dueDate: "2026-09-07"),
            homeworkItem(id: "eighth-day", dueDate: "2026-09-08"),
        ]

        let buckets = HomeworkWorkload.buckets(
            from: homework,
            startingAt: start,
            calendar: Calendar.current
        )

        XCTAssertEqual(buckets.map(\.dayKey), ["2026-09-01", "2026-09-07"])
        XCTAssertEqual(buckets[0].assignments.map(\.id), ["today-early", "today"])
        XCTAssertEqual(buckets[1].assignments.map(\.id), ["last-day"])
    }

    func testHomeworkWorkloadPreservesAudienceSuppliedHomeworkScope() throws {
        let start = try XCTUnwrap(DateFmt.ymd.date(from: "2026-09-01"))
        let homework = [
            homeworkItem(id: "shared", kidID: nil, dueDate: "2026-09-01"),
            homeworkItem(id: "arya", kidID: "arya", dueDate: "2026-09-02"),
            homeworkItem(id: "ryshi", kidID: "ryshi", dueDate: "2026-09-03"),
        ]
        let visible = CalendarDisplayData.resolve(
            audience: .kid("arya"),
            isParent: true,
            events: [],
            familyEvents: [],
            homework: homework,
            kidScope: nil
        )

        let buckets = HomeworkWorkload.buckets(
            from: visible.homework,
            startingAt: start,
            calendar: Calendar.current
        )

        XCTAssertEqual(buckets.flatMap(\.assignments).map(\.id), ["shared", "arya"])
    }

    func testCalendarDisplayDataKidSessionWithoutScopeFailsClosed() {
        let visible = CalendarDisplayData.resolve(
            audience: .parents,
            isParent: false,
            events: [
                CalendarEvent(
                    uid: "school-event",
                    title: "School event",
                    start: "2026-09-01",
                    end: nil,
                    allDay: true,
                    location: nil,
                    feedLabel: "School",
                    kidId: nil,
                    isDeadline: false,
                    type: "event"
                )
            ],
            familyEvents: [
                FamilyEvent(
                    id: "family-event",
                    title: "Family event",
                    date: "2026-09-01",
                    time: nil,
                    endTime: nil,
                    endDate: nil,
                    notes: nil,
                    category: nil,
                    kidId: nil,
                    repeatRule: nil,
                    repeatUntil: nil,
                    seriesId: nil,
                    recurring: nil,
                    occurrenceDate: nil,
                    canEdit: nil
                )
            ],
            homework: [homeworkItem(id: "homework", dueDate: "2026-09-01")],
            kidScope: nil
        )

        XCTAssertTrue(visible.events.isEmpty)
        XCTAssertTrue(visible.familyEvents.isEmpty)
        XCTAssertTrue(visible.homework.isEmpty)
    }

    func testHomeworkWorkloadTotalsKnownEffortAndUsesExactHeavyDayThresholds() {
        let mixed = HomeworkWorkloadBucket(
            dayKey: "2026-09-01",
            date: Date(timeIntervalSince1970: 0),
            assignments: [
                homeworkItem(id: "known", dueDate: "2026-09-01", effortMin: 35),
                homeworkItem(id: "unknown", dueDate: "2026-09-01", effortMin: nil),
            ]
        )
        XCTAssertEqual(mixed.knownEffortMinutes, 35)
        XCTAssertEqual(mixed.knownEffortCount, 1)
        XCTAssertFalse(mixed.hasCompleteEffortCoverage)
        XCTAssertTrue(mixed.isHeavy, "two assignments is a heavy day even with partial estimates")

        let eightyNineMinutes = HomeworkWorkloadBucket(
            dayKey: "2026-09-02",
            date: Date(timeIntervalSince1970: 0),
            assignments: [homeworkItem(id: "89-minutes", dueDate: "2026-09-02", effortMin: 89)]
        )
        XCTAssertFalse(eightyNineMinutes.isHeavy)

        let ninetyMinutes = HomeworkWorkloadBucket(
            dayKey: "2026-09-03",
            date: Date(timeIntervalSince1970: 0),
            assignments: [homeworkItem(id: "90-minutes", dueDate: "2026-09-03", effortMin: 90)]
        )
        XCTAssertTrue(ninetyMinutes.hasCompleteEffortCoverage)
        XCTAssertTrue(ninetyMinutes.isHeavy)
    }

    func testHomeworkWorkloadRanksByAssignmentCountWhenAnyCandidateLacksCoverage() {
        let partialEstimate = HomeworkWorkloadBucket(
            dayKey: "2026-09-01",
            date: Date(timeIntervalSince1970: 0),
            assignments: [
                homeworkItem(id: "known-long", dueDate: "2026-09-01", effortMin: 180),
                homeworkItem(id: "unknown", dueDate: "2026-09-01"),
            ]
        )
        let largerUnknownWorkload = HomeworkWorkloadBucket(
            dayKey: "2026-09-02",
            date: Date(timeIntervalSince1970: 86_400),
            assignments: [
                homeworkItem(id: "unknown-1", dueDate: "2026-09-02"),
                homeworkItem(id: "unknown-2", dueDate: "2026-09-02"),
                homeworkItem(id: "unknown-3", dueDate: "2026-09-02"),
            ]
        )

        let ranking = HomeworkWorkload.heaviest(in: [partialEstimate, largerUnknownWorkload])

        XCTAssertEqual(ranking?.bucket.dayKey, "2026-09-02")
        XCTAssertEqual(ranking?.basis, .assignmentCount)
    }

    func testHomeworkWorkloadRanksByEffortOnlyWithCompleteCandidateCoverage() {
        let moreAssignments = HomeworkWorkloadBucket(
            dayKey: "2026-09-02",
            date: Date(timeIntervalSince1970: 86_400),
            assignments: [
                homeworkItem(id: "short-1", dueDate: "2026-09-02", effortMin: 20),
                homeworkItem(id: "short-2", dueDate: "2026-09-02", effortMin: 20),
                homeworkItem(id: "short-3", dueDate: "2026-09-02", effortMin: 20),
            ]
        )
        let moreKnownEffort = HomeworkWorkloadBucket(
            dayKey: "2026-09-03",
            date: Date(timeIntervalSince1970: 172_800),
            assignments: [
                homeworkItem(id: "long-1", dueDate: "2026-09-03", effortMin: 70),
                homeworkItem(id: "long-2", dueDate: "2026-09-03", effortMin: 70),
            ]
        )

        let ranking = HomeworkWorkload.heaviest(in: [moreAssignments, moreKnownEffort])

        XCTAssertEqual(ranking?.bucket.dayKey, "2026-09-03")
        XCTAssertEqual(ranking?.basis, .completeEffortEstimates)
    }

    func testHomeworkWorkloadUsesEarliestDayAsDeterministicCountTieBreak() {
        let later = HomeworkWorkloadBucket(
            dayKey: "2026-09-03",
            date: Date(timeIntervalSince1970: 172_800),
            assignments: [
                homeworkItem(id: "later-known", dueDate: "2026-09-03", effortMin: 120),
                homeworkItem(id: "later-unknown", dueDate: "2026-09-03"),
            ]
        )
        let earlier = HomeworkWorkloadBucket(
            dayKey: "2026-09-02",
            date: Date(timeIntervalSince1970: 86_400),
            assignments: [
                homeworkItem(id: "earlier-1", dueDate: "2026-09-02"),
                homeworkItem(id: "earlier-2", dueDate: "2026-09-02"),
            ]
        )

        let ranking = HomeworkWorkload.heaviest(in: [later, earlier])

        XCTAssertEqual(ranking?.bucket.dayKey, "2026-09-02")
        XCTAssertEqual(ranking?.basis, .assignmentCount)
    }

    private func homeworkItem(
        id: String,
        kidID: String? = nil,
        dueDate: String,
        dueTime: String? = nil,
        status: String = "todo",
        effortMin: Int? = nil
    ) -> HomeworkItem {
        HomeworkItem(
            id: id,
            kidId: kidID,
            title: id,
            subject: nil,
            dueDate: dueDate,
            dueTime: dueTime,
            status: status,
            effortMin: effortMin
        )
    }
}

extension ModelDecodingTests {
    func testGoalNullChecksAndMissingProgress() throws {
        let response = try JSONDecoder().decode(GoalsResponse.self, from: Data(#"{"goals":[{"id":"g1","kidId":"k1","title":"Read","type":"habit","target":7,"checks":null},{"id":"g2","kidId":"k1","title":"Finish","type":"milestone","target":5,"checks":null,"progress":null}]}"#.utf8))
        XCTAssertEqual(response.goals.count, 2)
        XCTAssertNil(response.goals[0].checks)
        XCTAssertNil(response.goals[0].progress)
        XCTAssertNil(response.goals[1].progress)
    }

    func testLegacyActionWithoutCompletedAtDecodes() throws {
        let action = try JSONDecoder().decode(FamilyAction.self, from: Data(#"{"id":"a1","familyId":"f1","title":"Legacy","status":"done","assigneeType":"family","sourceType":"manual","createdAt":"2026-09-01T00:00:00Z","updatedAt":"2026-09-23T00:00:00Z"}"#.utf8))
        XCTAssertNil(action.completedAt)
        XCTAssertTrue(action.isDone)
    }
}

// MARK: - Family decoding (the removed Screen Time plan fields are ignored)

extension ModelDecodingTests {
    private func decodeFamily(_ extra: String) throws -> Family {
        let json = #"{"id":"f1","name":"Test","inviteCode":null,"parentIds":["p1"],"kids":[],"createdAt":"2026-10-01T00:00:00.000Z"\#(extra)}"#
        return try JSONDecoder().decode(Family.self, from: Data(json.utf8))
    }

    func testFamilyDecodesWithOrWithoutTheOldPlanFields() throws {
        XCTAssertNil(try decodeFamily("").timezone)
        let legacy = try decodeFamily(#","plan":"screen_time","features":["screen_time"],"timezone":"Asia/Singapore""#)
        XCTAssertEqual(legacy.timezone, "Asia/Singapore")
        let full = try decodeFamily(#","plan":"full","features":["hub"],"timezone":null"#)
        XCTAssertNil(full.timezone)
    }

    func testKidSetupCodeDecodesIsoAndEpochExpiry() throws {
        let iso = try JSONDecoder().decode(KidSetupCode.self, from: Data(#"{"code":"ABCD23","expiresAt":"2026-10-01T10:30:00.000Z","kidId":"k1"}"#.utf8))
        XCTAssertEqual(iso.code, "ABCD23")
        XCTAssertEqual(iso.kidId, "k1")
        XCTAssertNotNil(iso.expiresAtDate)
        let epoch = try JSONDecoder().decode(KidSetupCode.self, from: Data(#"{"code":"ABCD23","expiresAt":1790850600000,"kidId":"k1"}"#.utf8))
        XCTAssertEqual(epoch.expiresAtDate?.timeIntervalSince1970 ?? 0, 1_790_850_600, accuracy: 1)
    }
}

// MARK: - School Day contracts

extension ModelDecodingTests {
    func testDecodesChildScopedFamilyWithoutInviteCodeAndParentWithInviteCode() throws {
        let childJSON = """
        {
          "families": [{
            "id": "f_kid",
            "name": "The Smiths",
            "parentIds": ["u_1"],
            "parents": [{ "id": "u_1", "name": "Kate" }],
            "kids": [{ "id": "k_1", "name": "Leo", "grade": "4", "color": "#4B7BF5", "createdAt": "2026-10-01T00:00:00.000Z" }],
            "createdAt": "2026-10-01T00:00:00.000Z"
          }]
        }
        """
        let childFamilies = try JSONDecoder().decode(FamiliesResponse.self, from: Data(childJSON.utf8))
        XCTAssertNil(childFamilies.families.first?.inviteCode)
        XCTAssertEqual(childFamilies.families.first?.kids.first?.name, "Leo")

        let parentJSON = """
        {
          "families": [{
            "id": "f_kid",
            "name": "The Smiths",
            "inviteCode": "JOIN42",
            "parentIds": ["u_1"],
            "kids": [],
            "createdAt": "2026-10-01T00:00:00.000Z"
          }]
        }
        """
        let parentFamilies = try JSONDecoder().decode(FamiliesResponse.self, from: Data(parentJSON.utf8))
        XCTAssertEqual(parentFamilies.families.first?.inviteCode, "JOIN42")
    }

    func testDecodesChatMessageWithAndWithoutReplyStickerAndClientId() throws {
        let richPayload = """
        {
          "message": {
            "id": "m_sd_1",
            "familyId": "f_1",
            "senderType": "parent",
            "senderId": "u_1",
            "postedByUserId": "u_1",
            "senderName": "Kate",
            "text": "On my way!",
            "card": { "type": "homework", "id": "hw_other", "private": true, "title": "Private assignment" },
            "replyTo": { "messageId": "m_0", "senderName": "Leo", "snippet": "Can someone pick me up?" },
            "sticker": { "id": "dancing-dino" },
            "clientMessageId": "cid-123",
            "createdAt": "2026-10-14T08:00:00.000Z",
            "deleted": false,
            "deletedBy": null,
            "flagged": false,
            "flagReason": null,
            "flaggedBy": null,
            "roomId": "family"
          }
        }
        """
        let decoded = try JSONDecoder().decode(MessageResponse.self, from: Data(richPayload.utf8)).message
        XCTAssertEqual(decoded.replyTo?.messageId, "m_0")
        XCTAssertEqual(decoded.replyTo?.senderName, "Leo")
        XCTAssertEqual(decoded.replyTo?.snippet, "Can someone pick me up?")
        XCTAssertEqual(decoded.sticker?.id, "dancing-dino")
        XCTAssertEqual(decoded.sticker?.assetName, "Corner-dancing-dino")
        XCTAssertEqual(decoded.clientMessageId, "cid-123")
        XCTAssertEqual(decoded.card?.isPrivate, true)
        XCTAssertEqual(decoded.card?.title, "Private assignment")

        let roundTripped = try JSONDecoder().decode(ChatMessage.self, from: JSONEncoder().encode(decoded))
        XCTAssertEqual(roundTripped, decoded)

        let plainPayload = """
        {
          "id": "m_sd_2",
          "familyId": "f_1",
          "senderType": "kid",
          "senderId": "k_1",
          "text": "Hi",
          "createdAt": "2026-10-14T08:01:00.000Z",
          "deleted": false,
          "flagged": false
        }
        """
        let plain = try JSONDecoder().decode(ChatMessage.self, from: Data(plainPayload.utf8))
        XCTAssertNil(plain.replyTo)
        XCTAssertNil(plain.sticker)
        XCTAssertNil(plain.clientMessageId)
        XCTAssertNil(plain.card)
    }

    func testDecodesFamilyEventLocationAndOptionalOmission() throws {
        let withLocation = """
        {
          "event": {
            "id": "ev_loc_1",
            "title": "Football pickup",
            "date": "2026-10-14",
            "time": "16:30",
            "location": "North gate",
            "kidId": "k_2"
          }
        }
        """
        let r1 = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(withLocation.utf8))
        XCTAssertEqual(r1.event.location, "North gate")

        let withoutLocation = """
        {
          "event": {
            "id": "ev_loc_2",
            "title": "Reading",
            "date": "2026-10-14"
          }
        }
        """
        let r2 = try JSONDecoder().decode(FamilyEventResponse.self, from: Data(withoutLocation.utf8))
        XCTAssertNil(r2.event.location)
    }

    func testDecodesSchoolSummaryForParentAndKid() throws {
        let parentPayload = """
        {
          "children": [
            {
              "kidId": "k_1",
              "name": "Mia",
              "connected": true,
              "lastSuccessAt": "2026-10-14T07:00:00.000Z",
              "status": "synced",
              "calendars": ["Primary Sport"],
              "counts": { "homework": 3, "timetable": 25 }
            },
            {
              "kidId": "k_2",
              "name": "Leo",
              "connected": false,
              "lastSuccessAt": null,
              "status": "disconnected",
              "calendars": [],
              "counts": { "homework": 0, "timetable": 0 }
            }
          ],
          "calendars": ["Primary Sport"]
        }
        """
        let parentSummary = try JSONDecoder().decode(SchoolSummaryResponse.self, from: Data(parentPayload.utf8))
        XCTAssertEqual(parentSummary.children.count, 2)
        XCTAssertEqual(parentSummary.children[0].status, "synced")
        XCTAssertEqual(parentSummary.children[0].counts?.homework, 3)
        XCTAssertEqual(parentSummary.children[0].counts?.timetable, 25)
        XCTAssertFalse(parentSummary.children[1].connected)
        XCTAssertEqual(parentSummary.calendars, ["Primary Sport"])

        let kidPayload = """
        {
          "children": [
            {
              "kidId": "k_1",
              "name": "Mia",
              "connected": true,
              "lastSuccessAt": "2026-10-14T07:00:00.000Z",
              "status": "synced",
              "calendars": ["Primary Sport"]
            }
          ],
          "calendars": ["Primary Sport"]
        }
        """
        let kidSummary = try JSONDecoder().decode(SchoolSummaryResponse.self, from: Data(kidPayload.utf8))
        XCTAssertEqual(kidSummary.children.count, 1)
        XCTAssertNil(kidSummary.children[0].counts)
        XCTAssertEqual(kidSummary.children[0].calendars, ["Primary Sport"])
    }
}
