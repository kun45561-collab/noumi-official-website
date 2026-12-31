"""Extract commitments from meeting notes. Noumi version 1.0. See LICENSE."""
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

OPENING = re.compile(r"^(I|we)(?: will|['\u2019]ll| agree to| commit to) (.+)$", re.I)
HEDGE = re.compile(r"\b(if|unless|maybe|not|never|might|could|probably|should|possibly|"
                   r"hopefully|provided|assuming|pending|depending|subject to|as long as|"
                   r"try|consider|but|instead|when|except|only after|once|cannot)\b", re.I)
DUE = re.compile(r" (?:by|on) (\d{4}-\d{2}-\d{2}|[a-zA-Z]+ [0-9]{1,2}, [0-9]{4})$", re.I)
MONTHS = "january february march april may june july august september october november december".split()


def deadline(s):
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
        return date.fromisoformat(s)
    month, day, year = s.lower().replace(",", "").split()
    return date(int(year), MONTHS.index(month) + 1, int(day))


def review(data):
    fields(data, ["meeting", "date", "action_verbs", "lines"])
    meeting = text(data["meeting"], "meeting")
    held = date.fromisoformat(text(data["date"], "meeting date"))
    verbs = {text(v, "action verb").lower() for v in rows(data["action_verbs"], "action_verbs")}
    source = indexed(data["lines"], "lines", ["id", "speaker", "quote"])
    accepted, check = [], []
    for line, row in source.items():
        speaker = text(row["speaker"], "speaker") if row["speaker"] else ""
        quote = text(row["quote"], "quote")
        evidence = f'{line} | {speaker or "Unknown speaker"} | "{quote}"'
        statement = quote.rstrip(".!")
        match = OPENING.fullmatch(statement)
        if not match or "?" in quote:
            check.append(evidence + " | No direct first-person commitment")
            continue
        action = match.group(2)
        if HEDGE.search(action) or re.search(r'[.;!"]|\b(?:and|or)\b', action, re.I):
            check.append(evidence + " | Check the condition, polarity or additional clause")
            continue
        if not action.split() or action.split()[0].lower() not in verbs:
            check.append(evidence + " | Action verb outside the agreed list")
            continue
        owner = speaker if match.group(1).lower() == "i" else ""
        if owner.casefold() in {"unknown", "tbd", "unidentified", "team"}:
            owner = ""
        flags = [] if owner else ["Confirm owner"]
        due = ""
        found = DUE.search(action)
        if found:
            try:
                value = deadline(found.group(1))
                if value < held:
                    raise ValueError
                due = value.isoformat()
                action = action[:found.start()]
            except ValueError:
                flags.append("Check date against meeting")
        if not due:
            flags.append("Confirm due date")
        accepted.extend([f"{line} | {action} | {owner} | {due} | " + ", ".join(flags),
                         "  Source " + evidence])
    result = [meeting + " | " + held.isoformat(), "",
              f"Commitments ({len(accepted)//2})", "Line | Action | Owner | Due date | Follow-up",
              *(accepted or ["None"]), "", f"Outside the action list ({len(check)})",
              *(check or ["None"]), "", "Check the source lines for corrections or withdrawals before circulation."]
    return "\n".join(result)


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
