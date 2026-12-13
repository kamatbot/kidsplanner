import XCTest
@testable import FamETC

final class WeekCalendarTests: XCTestCase {
    private var calendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = Locale(identifier: "en_US_POSIX")
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        return calendar
    }

    func testWeekStartsOnLocalMondayAndContainsSevenDates() {
        let date = calendar.date(from: DateComponents(year: 2026, month: 8, day: 26, hour: 15))!
        let monday = WeekCalendarMath.monday(containing: date, calendar: calendar)
        let dates = WeekCalendarMath.weekDates(startingAt: monday, calendar: calendar)

        XCTAssertEqual(calendar.component(.weekday, from: monday), 2)
        XCTAssertEqual(calendar.dateComponents([.year, .month, .day], from: monday),
                       DateComponents(year: 2026, month: 8, day: 24))
        XCTAssertEqual(dates.count, 7)
        XCTAssertEqual(calendar.component(.day, from: dates.last!), 30)
    }

    func testContainerLandscapeAlwaysResolvesToWeekWhilePortraitRetainsChoice() {
        XCTAssertTrue(CalendarMode.isLandscape(width: 1194, height: 834))
        XCTAssertFalse(CalendarMode.isLandscape(width: 834, height: 1194))
        XCTAssertEqual(CalendarMode.month.resolved(isLandscape: CalendarMode.isLandscape(width: 1194, height: 834)), .week)
        XCTAssertEqual(CalendarMode.month.resolved(isLandscape: CalendarMode.isLandscape(width: 834, height: 1194)), .month)
        XCTAssertEqual(CalendarMode.week.resolved(isLandscape: false), .week)
    }

    func testWeekTimelineInitialHourIsEightAM() {
        XCTAssertEqual(WeekCalendarMath.initialHour, 8)
    }

    func testFirstVisibleHourOpensAtEightUnlessTheWeekStartsEarlier() {
        XCTAssertEqual(WeekCalendarMath.firstVisibleHour(startMinutes: []), 8)
        XCTAssertEqual(WeekCalendarMath.firstVisibleHour(startMinutes: [17 * 60 + 30, 19 * 60]), 8)
        XCTAssertEqual(WeekCalendarMath.firstVisibleHour(startMinutes: [6 * 60 + 45, 19 * 60]), 6)
    }

    func testFittedHourHeightFillsTallGridsButNeverShrinksBelowMinimum() {
        // A 13-inch iPad in landscape: about 770pt for 8 AM to midnight.
        XCTAssertEqual(WeekCalendarMath.fittedHourHeight(visibleHeight: 770, firstHour: 8, minimum: 44), 48)
        // A short grid keeps the minimum and scrolls.
        XCTAssertEqual(WeekCalendarMath.fittedHourHeight(visibleHeight: 400, firstHour: 8, minimum: 44), 44)
        // A very tall grid caps the row height.
        XCTAssertEqual(WeekCalendarMath.fittedHourHeight(visibleHeight: 2000, firstHour: 8, minimum: 44), 88)
        XCTAssertEqual(WeekCalendarMath.fittedHourHeight(visibleHeight: 0, firstHour: 8, minimum: 52), 52)
    }

    func testMinuteOffsetRoundTripsAndSnapsToHalfHour() {
        let hourHeight: CGFloat = 60
        let minute = WeekCalendarMath.minute(for: 10.27 * hourHeight, hourHeight: hourHeight)

        XCTAssertEqual(minute, 630)
        XCTAssertEqual(WeekCalendarMath.offset(for: minute, hourHeight: hourHeight), 630)
        XCTAssertEqual(WeekCalendarMath.timeString(for: minute), "10:30")
    }

    func testOverlappingEventsGetDeterministicSideBySideColumns() {
        let placements = WeekCalendarMath.placements(for: [
            WeekTimedInterval(id: "a", startMinute: 9 * 60, endMinute: 11 * 60),
            WeekTimedInterval(id: "b", startMinute: 10 * 60, endMinute: 12 * 60),
            WeekTimedInterval(id: "c", startMinute: 11 * 60, endMinute: 12 * 60),
            WeekTimedInterval(id: "d", startMinute: 13 * 60, endMinute: 14 * 60),
        ])

        XCTAssertEqual(placements["a"], WeekEventPlacement(column: 0, columnCount: 2))
        XCTAssertEqual(placements["b"], WeekEventPlacement(column: 1, columnCount: 2))
        XCTAssertEqual(placements["c"], WeekEventPlacement(column: 0, columnCount: 2))
        XCTAssertEqual(placements["d"], WeekEventPlacement(column: 0, columnCount: 1))
    }

    func testSelectedSlotUsesDisplayedDateAndSnappedLocalTime() {
        let wednesday = calendar.date(from: DateComponents(year: 2026, month: 8, day: 26, hour: 0))!
        let slot = WeekCalendarMath.selectedSlot(
            date: wednesday,
            offset: 16.08 * 60,
            hourHeight: 60,
            calendar: calendar
        )

        XCTAssertEqual(slot.minute, 960)
        XCTAssertEqual(calendar.dateComponents([.year, .month, .day, .hour, .minute], from: slot.date),
                       DateComponents(year: 2026, month: 8, day: 26, hour: 16, minute: 0))
        XCTAssertEqual(WeekCalendarMath.timeString(for: slot.minute), "16:00")
    }

    func testDayModeStaysDayEvenInLandscapeAndModesMatchSchoolDayOrder() {
        XCTAssertEqual(CalendarMode.allCases, [.day, .week, .month])
        XCTAssertEqual(CalendarMode.day.resolved(isLandscape: true), .day)
        XCTAssertEqual(CalendarMode.day.resolved(isLandscape: false), .day)
    }

    func testTimetableModeIsolatesImportedTimetableAndSuppressesHomework() {
        let regularSchoolEvent = CalendarEvent(
            uid: "ev_school",
            feedId: "sta-sport",
            title: "U14 Football Match",
            start: "2026-09-14T15:30:00Z",
            end: "2026-09-14T17:00:00Z",
            allDay: false,
            location: "Main Pitch",
            feedLabel: "Sport",
            kidId: "kid_1",
            isDeadline: false,
            type: "event"
        )
        let timetableKid1 = CalendarEvent(
            uid: "tt_1",
            feedId: "sta-child-timetable",
            title: "Double Maths",
            start: "2026-09-14T09:00:00Z",
            end: "2026-09-14T10:00:00Z",
            allDay: false,
            location: "Room 204",
            feedLabel: "Timetable",
            kidId: "kid_1",
            isDeadline: false,
            type: "event"
        )
        let timetableKid2 = CalendarEvent(
            uid: "tt_2",
            feedId: "sta-child-timetable",
            title: "Art Studio",
            start: "2026-09-14T10:15:00Z",
            end: "2026-09-14T11:15:00Z",
            allDay: false,
            location: "Art Block",
            feedLabel: "Timetable",
            kidId: "kid_2",
            isDeadline: false,
            type: "event"
        )
        let familyAppointment = FamilyEvent(
            id: "fe_1",
            title: "Dentist",
            date: "2026-09-14",
            time: "17:30",
            endTime: "18:00",
            endDate: nil,
            notes: nil,
            location: "High St Dental",
            category: "appointment",
            kidId: "kid_1",
            repeatRule: nil,
            repeatUntil: nil,
            seriesId: nil,
            recurring: nil,
            occurrenceDate: nil,
            canEdit: true
        )
        let hw = HomeworkItem(
            id: "hw_1",
            kidId: "kid_1",
            title: "Algebra Worksheet",
            subject: "Maths",
            dueDate: "2026-09-14",
            dueTime: nil,
            status: "todo",
            effortMin: 25
        )

        let timetableView = CalendarDisplayData.resolve(
            kidFilter: "kid_1",
            isTimetable: true,
            showHomework: true,
            isParent: true,
            events: [regularSchoolEvent, timetableKid1, timetableKid2],
            familyEvents: [familyAppointment],
            homework: [hw],
            kidScope: nil
        )
        XCTAssertEqual(timetableView.events.map(\.uid), ["tt_1"])
        XCTAssertTrue(timetableView.familyEvents.isEmpty)
        XCTAssertTrue(timetableView.homework.isEmpty)

        let regularNoHomework = CalendarDisplayData.resolve(
            kidFilter: "kid_1",
            isTimetable: false,
            showHomework: false,
            isParent: true,
            events: [regularSchoolEvent, timetableKid1, timetableKid2],
            familyEvents: [familyAppointment],
            homework: [hw],
            kidScope: nil
        )
        XCTAssertEqual(regularNoHomework.events.map(\.uid), ["ev_school"])
        XCTAssertEqual(regularNoHomework.familyEvents.map(\.id), ["fe_1"])
        XCTAssertTrue(regularNoHomework.homework.isEmpty)

        let kidRegular = CalendarDisplayData.resolve(
            kidFilter: nil,
            isTimetable: false,
            showHomework: true,
            isParent: false,
            events: [regularSchoolEvent, timetableKid1, timetableKid2],
            familyEvents: [familyAppointment],
            homework: [hw],
            kidScope: "kid_1"
        )
        XCTAssertEqual(kidRegular.events.map(\.uid), ["ev_school"])
        XCTAssertEqual(kidRegular.homework.map(\.id), ["hw_1"])
    }
}
