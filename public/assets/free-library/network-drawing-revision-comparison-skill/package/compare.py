"""Compare network drawing revisions. Noumi version 1.0. See LICENSE."""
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

from collections import defaultdict, Counter


def snapshot(doc):
    fields(doc, ["revision", "complete", "links"])
    revision = text(doc["revision"], "revision")
    require(type(doc["complete"]) is bool, "Set complete to true or false for " + revision)
    links = defaultdict(list)
    by_pair = defaultdict(set)
    for n, link in enumerate(rows(doc["links"], "links", True), 1):
        fields(link, ["id", "a", "b"])
        name = identifier(link["id"]).upper() if link["id"] else ""
        a, b = [text(link[k], k) if link[k] else "?" for k in ("a", "b")]
        pair = tuple(sorted((a, b)))
        links[name].append((n, a, b, pair))
        if "?" not in pair:
            by_pair[pair].add(name)
    return revision, links, by_pair


def review(data):
    fields(data, ["drawing", "before", "after"])
    title = text(data["drawing"], "drawing")
    old, left, old_pairs = snapshot(data["before"])
    new, right, new_pairs = snapshot(data["after"])
    require(old != new, "Give the two exports distinct revision labels.")
    report = [title, f"{old} to {new} | Physical links | Direction ignored"]
    counts = Counter()

    def show(r, items):
        return r + " " + (", ".join(f"row {i} {a} / {b}" for i, a, b, _ in items) or "absent")

    for code in sorted(set(left) | set(right)):
        a, b = left.get(code, []), right.get(code, [])
        problems = []
        if not code:
            problems.append("missing ID")
        if len(a) > 1 or len(b) > 1:
            problems.append("duplicate ID")
        if any("?" in item[3] or item[1] == item[2] for item in a + b):
            problems.append("missing or identical endpoints")
        if not a and not data["before"]["complete"]:
            problems.append("earlier export incomplete")
        if not b and not data["after"]["complete"]:
            problems.append("later export incomplete")
        other = set()
        for _, _, _, pair in a + b:
            other.update(old_pairs.get(pair, set()) | new_pairs.get(pair, set()))
        other.discard(code)
        if other:
            problems.append("same endpoints under " + ", ".join(sorted(x or "(missing ID)" for x in other)))
        if problems:
            status = "Review"
        elif not a:
            status = "Added"
        elif not b:
            status = "Removed"
        elif a[0][3] == b[0][3]:
            status = "Unchanged"
        elif set(a[0][3]).isdisjoint(b[0][3]):
            status = "Review"
            problems.append("both ends changed, check for ID reuse")
        else:
            status = "Moved"
        counts[status] += 1
        report.append(" | ".join([code or "(missing ID)", status, show(old, a), show(new, b), *problems]))
    report.append("")
    report.append("ID groups | " + " | ".join(f"{k} {counts[k]}" for k in
                  ("Moved", "Added", "Removed", "Unchanged", "Review")))
    report.append("Confirm held IDs with the drawing owner before issuing any work order.")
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
