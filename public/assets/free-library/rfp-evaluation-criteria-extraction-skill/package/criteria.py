"""Check lot weights after an RFP amendment. Noumi version 1.0. See LICENSE."""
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

from decimal import Decimal
from collections import defaultdict

ROW = re.compile(r"([A-Z]+(?:\.[1-9][0-9]*)?) (.+)")
WEIGHT = re.compile(r"^(.+?)\s+([0-9]{1,3}(?:\.[0-9]{1,2})?)\s*%$")
NOTE = re.compile(r"(Mandatory|Method) ([A-Z0-9-]+)\. (.+)")


def extract(pages, label):
    result = defaultdict(dict)
    warnings = defaultdict(list)
    evidence = defaultdict(list)
    for page in rows(pages, label, label != "schedule"):
        fields(page, ["lot", "page", "lines"])
        lot = identifier(page["lot"], "lot")
        ref = text(page["page"], "page")
        result[lot]
        for n, original in enumerate(rows(page["lines"], "lines"), 1):
            line = text(original, "line")
            loc = f"{ref} line {n}"
            evidence[lot].append(f"  {label} | {loc} | {line}")
            note = NOTE.fullmatch(line)
            mark = ROW.fullmatch(line)
            if note:
                key = note.group(1) + " " + note.group(2)
                record = (note.group(3), None, loc)
            elif mark:
                key, caption = mark.groups()
                found = WEIGHT.fullmatch(caption)
                if found:
                    title, number = found.groups()
                    record = (title, Decimal(number), loc)
                else:
                    record = (caption, None, loc)
            else:
                warnings[lot].append("Read unparsed text at " + loc)
                continue
            if key in result[lot]:
                warnings[lot].append("Duplicate " + key + " at " + loc)
            else:
                result[lot][key] = record
    return result, warnings, evidence


def amount(value):
    return str(value) + "%" if value is not None else "unknown"


def review(data):
    fields(data, ["procurement", "schedule", "amendment"])
    title = text(data["procurement"], "procurement")
    original, errors, first = extract(data["schedule"], "schedule")
    revision, changes, second = extract(data["amendment"], "amendment")
    report = [title, "Scoring schedule review | All weights are points out of 100."]
    for lot in sorted(set(original) | set(revision)):
        issues = errors[lot] + changes[lot]
        base, updates = original[lot], revision[lot]
        if not base:
            issues.append("No original schedule for this lot")
        effective = dict(base)
        parents = {k.split(".")[0] for k in updates if " " not in k}
        for parent in parents:
            if parent not in updates:
                issues.append("Amendment missing parent " + parent)
            for key in base:
                if key.startswith(parent + ".") and key not in updates:
                    effective[key] = (base[key][0], None, "omitted from replacement")
        effective.update(updates)
        notes = [k for k in effective if " " in k]
        for prefix in ("Mandatory ", "Method "):
            if not any(k.startswith(prefix) for k in notes):
                issues.append("Missing " + prefix.lower().strip() + " clause")
        entries = {k: row for k, row in effective.items() if k not in notes}
        parents = [k for k in entries if "." not in k]
        lines = []
        for key in notes:
            caption, _, page = effective[key]
            lines.append(f"  {key} | {caption} | {page}")
        for key, (caption, value, page) in sorted(entries.items()):
            lines.append(f"  {key} | {caption} | {amount(value)} | {page}")
            if value is None or value > 100:
                issues.append("Confirm weight for " + key)
            if "." in key and key.split(".")[0] not in parents:
                issues.append("Missing parent for " + key)
        overall = [entries[k][1] for k in parents]
        total = sum(overall) if overall and None not in overall else None
        lines.append("  Parent total | " + amount(total))
        if total != 100:
            issues.append("Parent weights must total 100%")
        for key in parents:
            parts = [item[1] for code, item in entries.items() if code.startswith(key + ".")]
            if parts:
                parent = entries[key][1]
                known = sum(v for v in parts if v is not None)
                lines.append(f"  {key} | known components {amount(known)} of {amount(parent)}")
                if None in parts:
                    issues.append(key + " has an unknown component. Do not allocate the remainder.")
                elif known != parent:
                    issues.append(key + " components do not equal the parent weight")
        report.extend(["", f"Lot {lot} | " + ("HOLD" if issues else "READY FOR SCORING"),
                       "Source pages", *first[lot], *second[lot], "Effective schedule", *lines])
        report.extend("  Check | " + item for item in issues)
    report.append("\nApply the mandatory checks to each submission before awarding points.")
    return "\n".join(report)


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
