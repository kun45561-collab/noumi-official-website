"""Check what changed in the weekly report. Noumi version 1.0. See LICENSE."""
import json
import re
import sys
from pathlib import Path


def require(valid, message):
    if not valid:
        raise ValueError(message)


def fields(obj, required, optional=()):
    require(isinstance(obj, dict), "Expected a JSON object.")
    for key in required:
        require(key in obj, "Missing field " + key)
    extra = set(obj).difference(required, optional)
    require(not extra, "Unexpected fields " + ", ".join(sorted(extra)))


def text(value, name):
    require(isinstance(value, str) and value and value == value.strip()
            and value.isprintable(), name + " must be nonempty single-line text without outer spaces.")
    return value


def rows(seq, name, allow_empty=False):
    require(isinstance(seq, list) and (allow_empty or seq), "Check the " + name + " list.")
    return seq


def unique_keys(pairs):
    obj = {}
    for key, value in pairs:
        require(key not in obj, "Duplicate JSON key. Check the input.")
        obj[key] = value
    return obj


def invalid_number(_):
    raise ValueError("Use finite numbers only.")


def identifier(value, name="id"):
    label = text(value, name)
    require(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}", label),
            "Use letters, digits, dots, hyphens or underscores for " + name)
    return label


def indexed(seq, name, keys, optional=(), allow_empty=False):
    index = {}
    for item in rows(seq, name, allow_empty):
        fields(item, keys, optional)
        key = identifier(item["id"])
        require(key not in index, "Duplicate ID " + key + " in " + name)
        index[key] = item
    return index


ARG_COUNTS = (2,)
USAGE = "Run python3 " + Path(sys.argv[0]).name + " input.json"

from datetime import date


def day(value):
    try:
        return date.fromisoformat(text(value, "date"))
    except ValueError:
        raise ValueError("Enter a valid date in YYYY-MM-DD format.") from None


def snapshot(data):
    fields(data, ["as_of", "issues"])
    stamp = day(data["as_of"])
    issues = indexed(data["issues"], "issues", ["id", "summary", "owner", "status", "due"], allow_empty=True)
    for row in issues.values():
        text(row["summary"], "summary")
        text(row["owner"], "owner")
        require(row["status"] in ("open", "blocked", "closed"), "Use open, blocked or closed.")
        if row["due"] is not None:
            day(row["due"])
    return stamp, issues


def review(data):
    fields(data, ["project", "previous", "current", "closures"])
    title = text(data["project"], "project")
    start, before = snapshot(data["previous"])
    end, after = snapshot(data["current"])
    require(start < end, "The current report must follow the previous report.")
    receipts = indexed(data["closures"], "closures", ["id", "date", "reference", "resolution"], allow_empty=True)
    keys = sorted(set(before) | set(after))
    require(set(receipts) <= set(keys), "A closure ID does not occur in either snapshot.")
    out = [title, f"{start} to {end} | Changes by issue ID"]
    open_items = []
    for key in keys:
        past, now = before.get(key), after.get(key)
        item = now or past
        receipt, ref = receipts.get(key), ""
        changes = []
        if receipt:
            when = day(receipt["date"])
            text(receipt["resolution"], "resolution")
            text(receipt["reference"], "reference")
            if when > end or (past and past["status"] != "closed" and when <= start):
                changes.append("Closure date conflicts with the reporting window")
            else:
                ref = f'{receipt["reference"]} on {when} | {receipt["resolution"]}'
        if not now or now["status"] == "closed":
            label = "Absent this week" if not now else "Marked closed"
            if ref:
                changes.append(label + " | Closure cited in " + ref)
            else:
                changes.append(label + " | No usable closure evidence")
                open_items.append(key)
        elif receipt:
            changes.append("Current issue is active despite a closure record. Reconcile the two sources.")
            open_items.append(key)
        if not past:
            changes.append("New issue")
        if now and now["status"] == "blocked" and (not past or past["status"] != "blocked"):
            changes.append("New blocker")
        if past and now:
            if past["status"] != now["status"]:
                changes.append(past["status"] + " to " + now["status"])
            for field in ("owner", "summary"):
                if past[field] != now[field]:
                    changes.append(field.title() + " changed from " + past[field] + " to " + now[field])
            old, new = past["due"], now["due"]
            if old != new:
                if old and new:
                    days = (day(new) - day(old)).days
                    reason = ("Slipped" if days > 0 else "Brought forward") + f" {abs(days)} calendar day" + ("s" if abs(days) != 1 else "")
                else:
                    reason = "Date removed" if old else "Date added"
                changes.append(f"{reason} | {old or 'unset'} to {new or 'unset'}")
        out.append(f'\n{key} | {item["summary"]} | {item["owner"]}')
        for stamp, original in ((start, past), (end, now)):
            detail = original["status"] + " | Due " + (original["due"] or "unset") if original else "absent"
            out.append(f"  {stamp} | {detail}")
        out.extend("  " + msg for msg in (changes or ["No change"]))
    out.append("\nVerify closure or restore to the report | " + (", ".join(open_items) or "None"))
    out.append("A reference identifies where to check. Read the underlying record before signing off.")
    return "\n".join(out)


def main():
    try:
        require(len(sys.argv) in ARG_COUNTS, USAGE)
        source = Path(sys.argv[1])
        require(source.is_file(), "Supply a regular JSON input file.")
        with source.open("rb") as stream:
            data = stream.read(4194305)
        require(len(data) <= 4194304, "Split the input into files of at most 4 MiB.")
        doc = json.loads(data.decode("utf-8-sig"), object_pairs_hook=unique_keys,
                         parse_constant=invalid_number)
        report = review(doc, *sys.argv[2:])
        sys.stdout.buffer.write((report.rstrip() + "\n").encode("utf-8"))
    except (ValueError, OSError, TypeError, ArithmeticError, RecursionError, KeyError) as err:
        print("Input error.", str(err), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
