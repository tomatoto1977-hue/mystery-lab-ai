"""Create a local iCalendar draft for a weekly YouTube publishing plan.

Example:
  python scripts/youtube_schedule.py 2027-01-05 19:00 "Video one" "Video two"

Times are interpreted as Japan Standard Time (UTC+09:00) and serialized as UTC.
This tool only writes an .ics file; it does not create remote events or publish videos.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import uuid4

# Japan has used a fixed UTC+09:00 offset since 1951; no timezone database is needed.
JST = timezone(timedelta(hours=9), name="JST")


def escape_ical_text(value: str) -> str:
    """Escape RFC 5545 TEXT values and normalize line breaks."""
    return (
        value.replace("\\", "\\\\")
        .replace("\r\n", "\\n")
        .replace("\r", "\\n")
        .replace("\n", "\\n")
        .replace(",", "\\,")
        .replace(";", "\\;")
    )


def fold_ical_line(line: str, limit: int = 75) -> str:
    """Fold a content line at <=75 UTF-8 octets without splitting a character."""
    parts: list[str] = []
    current = ""
    current_bytes = 0
    first_line = True
    for char in line:
        size = len(char.encode("utf-8"))
        capacity = limit if first_line else limit - 1
        if current and current_bytes + size > capacity:
            parts.append(current)
            current = char
            current_bytes = size
            first_line = False
        else:
            current += char
            current_bytes += size
    parts.append(current)
    return "\r\n ".join(parts)


def build_calendar(date_text: str, time_text: str, titles: list[str]) -> str:
    if not titles or any(not title.strip() for title in titles):
        raise ValueError("タイトルを1件以上指定してください。")
    local_start = datetime.strptime(
        f"{date_text} {time_text}", "%Y-%m-%d %H:%M"
    ).replace(tzinfo=JST)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Mystery Lab AI//YouTube Schedule JA//EN",
        "CALSCALE:GREGORIAN",
    ]
    for index, title in enumerate(titles):
        start = (local_start + timedelta(weeks=index)).astimezone(timezone.utc)
        end = start + timedelta(minutes=30)
        lines.extend([
            "BEGIN:VEVENT",
            f"UID:{uuid4()}@mystery-lab-ai",
            f"DTSTAMP:{stamp}",
            f"DTSTART:{start:%Y%m%dT%H%M%SZ}",
            f"DTEND:{end:%Y%m%dT%H%M%SZ}",
            f"SUMMARY:{escape_ical_text('投稿予定: ' + title)}",
            "END:VEVENT",
        ])
    lines.append("END:VCALENDAR")
    return "\r\n".join(fold_ical_line(line) for line in lines) + "\r\n"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("date", help="初回予定日 YYYY-MM-DD")
    parser.add_argument("time", help="予定時刻 HH:MM（日本時間）")
    parser.add_argument("titles", nargs="+", help="週ごとの動画タイトル")
    parser.add_argument("--output", default="youtube-schedule.ics", help="出力先")
    args = parser.parse_args()
    calendar = build_calendar(args.date, args.time, args.titles)
    output = Path(args.output)
    output.write_bytes(calendar.encode("utf-8"))
    print(f"カレンダー下書きを保存しました: {output}")


if __name__ == "__main__":
    main()
