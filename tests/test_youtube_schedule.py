import unittest

from scripts.youtube_schedule import build_calendar, escape_ical_text, fold_ical_line


class YouTubeScheduleTests(unittest.TestCase):
    def test_weekly_events_are_written_in_utc_from_japan_time(self):
        result = build_calendar("2027-01-05", "19:00", ["第1話", "第2話"])
        starts = [line for line in result.splitlines() if line.startswith("DTSTART:")]
        self.assertEqual(starts, ["DTSTART:20270105T100000Z", "DTSTART:20270112T100000Z"])

    def test_text_escaping(self):
        self.assertEqual(escape_ical_text("A,B;C\\D\nE"), "A\\,B\\;C\\\\D\\nE")

    def test_utf8_line_folding_never_exceeds_75_octets(self):
        folded = fold_ical_line("SUMMARY:" + "日本語" * 40)
        for line in folded.split("\r\n"):
            self.assertLessEqual(len(line.encode("utf-8")), 75)

    def test_empty_title_is_rejected(self):
        with self.assertRaises(ValueError):
            build_calendar("2027-01-05", "19:00", ["  "])

    def test_invalid_date_is_rejected(self):
        with self.assertRaises(ValueError):
            build_calendar("2027-02-30", "19:00", ["タイトル"])


if __name__ == "__main__":
    unittest.main()
