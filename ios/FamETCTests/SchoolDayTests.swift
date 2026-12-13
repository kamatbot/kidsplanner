import XCTest
@testable import FamETC

final class SchoolDayTests: XCTestCase {
    func testPrimaryTabsUseSchoolDayOrderAndKidSchoolLabel() {
        XCTAssertEqual(Tab.allCases, [.today, .calendar, .homework, .school, .chat])
        XCTAssertEqual(Tab.allCases.map(\.label), ["Today", "Calendar", "Homework", "School", "Chat"])
        XCTAssertEqual(Tab.school.displayLabel(isParent: true), "School")
        XCTAssertEqual(Tab.school.displayLabel(isParent: false), "My school")
        XCTAssertEqual(Tab.today.displayLabel(isParent: false), "Today")
    }

    func testTodayDecisionPriorityRanking() {
        let today = "2026-09-14"
        let movedEvent = CalendarEvent(
            uid: "ev_moved",
            feedId: "sta-sport",
            title: "Rugby Practice Moved",
            start: "\(today)T15:30:00Z",
            end: "\(today)T16:30:00Z",
            allDay: false,
            location: "Top Pitch",
            feedLabel: "Sport",
            kidId: "kid_1",
            isDeadline: false,
            type: "event",
            previousStart: "\(today)T15:00:00Z",
            movedAt: "\(today)T08:00:00Z"
        )
        let unclaimedPickup = makeFamilyEvent(
            id: "fe_pickup",
            title: "Swim pickup",
            date: today,
            time: "17:15",
            driverMemberId: nil
        )
        let claimedPickup = makeFamilyEvent(
            id: "fe_claimed",
            title: "Piano pickup",
            date: today,
            time: "16:30",
            driverMemberId: "par_1",
            driverName: "Alex"
        )
        let commitment = makeAction(
            id: "act_1",
            title: "Sign science trip consent form",
            dueDate: today,
            sourceType: "manual"
        )
        let homework = HomeworkItem(
            id: "hw_1",
            kidId: "kid_1",
            title: "French vocab",
            subject: "French",
            dueDate: today,
            dueTime: nil,
            status: "todo",
            effortMin: 20
        )

        // 1. Urgent change outranks everything else
        let topUrgent = TodayDecisionPriority.select(
            events: [movedEvent],
            familyEvents: [unclaimedPickup],
            actions: [commitment],
            homework: [homework],
            isParent: true,
            kidId: nil,
            today: today
        )
        XCTAssertEqual(topUrgent, .urgentChange(movedEvent))

        // 2. Unclaimed pickup beats unhandled commitment and homework (while already-claimed pickup is skipped)
        let topPickup = TodayDecisionPriority.select(
            events: [],
            familyEvents: [claimedPickup, unclaimedPickup],
            actions: [commitment],
            homework: [homework],
            isParent: true,
            kidId: nil,
            today: today
        )
        XCTAssertEqual(topPickup, .unclaimedPickup(unclaimedPickup))

        // 3. Unhandled non-homework commitment beats unfinished homework
        let topCommitment = TodayDecisionPriority.select(
            events: [],
            familyEvents: [claimedPickup],
            actions: [commitment],
            homework: [homework],
            isParent: true,
            kidId: nil,
            today: today
        )
        XCTAssertEqual(topCommitment, .unhandledCommitment(commitment))

        // 4. Unfinished homework appears when no urgent change / pickup / commitment exists
        let topHomework = TodayDecisionPriority.select(
            events: [],
            familyEvents: [claimedPickup],
            actions: [],
            homework: [homework],
            isParent: true,
            kidId: nil,
            today: today
        )
        XCTAssertEqual(topHomework, .unfinishedAssignment(homework))

        // 5. All clear when empty
        let empty = TodayDecisionPriority.select(
            events: [],
            familyEvents: [],
            actions: [],
            homework: [],
            isParent: true,
            kidId: nil,
            today: today
        )
        XCTAssertEqual(empty, .allClear)
    }

    func testTodaySchoolStatusEvaluation() {
        let now = Date(timeIntervalSince1970: 1_789_000_000)
        let freshISO = ISO8601DateFormatter().string(from: now.addingTimeInterval(-1800))
        let staleISO = ISO8601DateFormatter().string(from: now.addingTimeInterval(-20 * 3600))

        XCTAssertEqual(
            TodaySchoolStatus.evaluate(summary: nil, error: "Network down", isLoading: false, now: now),
            .needsAttention(label: "Check school", isAmber: true)
        )

        let disconnectedSummary = SchoolSummaryResponse(
            children: [
                SchoolChildSummary(kidId: "kid_1", name: "Maya", connected: false, status: "disconnected")
            ]
        )
        XCTAssertTrue(
            TodaySchoolStatus.evaluate(summary: disconnectedSummary, error: nil, isLoading: false, now: now).isAmber
        )

        let staleSummary = SchoolSummaryResponse(
            children: [
                SchoolChildSummary(kidId: "kid_1", name: "Maya", connected: true, lastSuccessAt: staleISO, status: "connected")
            ]
        )
        XCTAssertEqual(
            TodaySchoolStatus.evaluate(summary: staleSummary, error: nil, isLoading: false, now: now),
            .needsAttention(label: "School stale", isAmber: true)
        )

        let healthySummary = SchoolSummaryResponse(
            children: [
                SchoolChildSummary(kidId: "kid_1", name: "Maya", connected: true, lastSuccessAt: freshISO, status: "connected")
            ]
        )
        XCTAssertEqual(
            TodaySchoolStatus.evaluate(summary: healthySummary, error: nil, isLoading: false, now: now),
            .quiet(label: "School synced")
        )
    }

    func testHomeworkGroupingByDueBucketAndCompletedToggle() {
        let today = "2026-09-14"
        let tomorrow = "2026-09-15"
        let items = [
            HomeworkItem(id: "hw_late", kidId: "kid_1", title: "Late Essay", subject: "English", dueDate: "2026-09-12", dueTime: nil, status: "todo", effortMin: 30),
            HomeworkItem(id: "hw_today", kidId: "kid_1", title: "Maths Sheet", subject: "Maths", dueDate: today, dueTime: "16:00", status: "in_progress", effortMin: 20),
            HomeworkItem(id: "hw_tom", kidId: "kid_1", title: "History Reading", subject: "History", dueDate: tomorrow, dueTime: nil, status: "todo", effortMin: 15),
            HomeworkItem(id: "hw_later", kidId: "kid_1", title: "Art Project", subject: "Art", dueDate: "2026-09-20", dueTime: nil, status: "todo", effortMin: 45),
            HomeworkItem(id: "hw_done", kidId: "kid_1", title: "Spelling List", subject: "English", dueDate: "2026-09-13", dueTime: nil, status: "done", effortMin: 10),
        ]

        let openSections = HomeworkGrouping.sections(from: items, showCompleted: false, todayKey: today, tomorrowKey: tomorrow)
        XCTAssertEqual(openSections.map(\.bucket), [.overdue, .today, .tomorrow, .upcoming])
        XCTAssertEqual(openSections.flatMap(\.items).map(\.id), ["hw_late", "hw_today", "hw_tom", "hw_later"])

        let doneSections = HomeworkGrouping.sections(from: items, showCompleted: true, todayKey: today, tomorrowKey: tomorrow)
        XCTAssertEqual(doneSections.map(\.bucket), [.completed])
        XCTAssertEqual(doneSections.first?.items.map(\.id), ["hw_done"])
    }

    func testChatSwipeReplyRuleAndSixReactions() {
        XCTAssertEqual(ChatReactionBarOptions.keys, ["heart", "laugh", "wow", "party", "fire", "thumbsup"])
        XCTAssertEqual(ChatReactionBarOptions.options.count, 6)

        // Too short (< 55pt)
        XCTAssertFalse(ChatSwipeReplyRule.shouldTrigger(CGSize(width: 54, height: 0)))
        // Exactly 55pt horizontal rightward triggers
        XCTAssertTrue(ChatSwipeReplyRule.shouldTrigger(CGSize(width: 55, height: 8)))
        // Leftward swipe does not trigger
        XCTAssertFalse(ChatSwipeReplyRule.shouldTrigger(CGSize(width: -70, height: 0)))
        // Predominantly vertical scroll does not trigger
        XCTAssertFalse(ChatSwipeReplyRule.shouldTrigger(CGSize(width: 60, height: 55)))
    }

    @MainActor
    func testSignOutClearsChatQueueMessagesAndPendingSchoolDayRoutes() {
        let store = AppStore()
        store.me = User(id: "par_1", email: "alex@example.com", name: "Alex", role: "parent", kidId: nil)
        store.messagesByRoom[familyRoomId] = [
            ChatMessage(
                id: "msg_1",
                familyId: "fam_1",
                senderType: "parent",
                senderId: "par_1",
                text: "Hello",
                createdAt: "2026-09-14T08:00:00Z",
                deleted: false,
                flagged: false
            )
        ]
        store.schoolSummary = SchoolSummaryResponse(children: [])
        store.pendingTab = .calendar
        store.pendingCalendarMode = .day
        store.pendingCalendarDayKey = "2026-09-14"
        store.pendingTimetableKidId = "kid_1"
        store.pendingEventDraftFromChat = ChatEventDraft(title: "Pickup", date: "2026-09-14", time: "15:30")

        store.signedOut()

        XCTAssertTrue(store.needsAuth)
        XCTAssertNil(store.me)
        XCTAssertNil(store.family)
        XCTAssertNil(store.schoolSummary)
        XCTAssertTrue(store.messagesByRoom.isEmpty)
        XCTAssertTrue(store.optimisticMessages(in: familyRoomId).isEmpty)
        XCTAssertNil(store.pendingTab)
        XCTAssertNil(store.pendingCalendarMode)
        XCTAssertNil(store.pendingCalendarDayKey)
        XCTAssertNil(store.pendingTimetableKidId)
        XCTAssertNil(store.pendingEventDraftFromChat)
    }

    private func makeFamilyEvent(
        id: String,
        title: String,
        date: String,
        time: String?,
        driverMemberId: String? = nil,
        driverName: String? = nil
    ) -> FamilyEvent {
        FamilyEvent(
            id: id,
            title: title,
            date: date,
            time: time,
            endTime: nil,
            endDate: nil,
            notes: nil,
            location: nil,
            category: nil,
            kidId: "kid_1",
            driverMemberId: driverMemberId,
            driverName: driverName,
            repeatRule: nil,
            repeatUntil: nil,
            seriesId: nil,
            recurring: nil,
            occurrenceDate: nil,
            canEdit: true
        )
    }

    private func makeAction(id: String, title: String, dueDate: String, sourceType: String) -> FamilyAction {
        FamilyAction(
            id: id,
            familyId: "fam_1",
            title: title,
            notes: nil,
            status: "open",
            dueDate: dueDate,
            dueTime: nil,
            assigneeType: "parent",
            assigneeId: "par_1",
            kidId: "kid_1",
            sourceType: sourceType,
            sourceId: nil,
            createdBy: "par_1",
            createdAt: "2026-09-14T07:00:00Z"
        )
    }
}
