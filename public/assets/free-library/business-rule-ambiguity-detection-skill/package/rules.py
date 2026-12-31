"""Find ambiguous business rules. Noumi version 1.0. See LICENSE."""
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

from itertools import combinations

PATTERNS = [
    (r"\b(?:many|several|a few|large|small|frequent|significant|high.volume|low.volume)\b",
     "Which quantity, unit and cutoff decide this case?"),
    (r"\b(?:soon|promptly|recently|regularly|as needed|periodically|immediately|normally)\b",
     "Which event starts the clock, and what is the exact deadline or frequency?"),
    (r"\b(?:end of day|close of business|next day|today|tomorrow|within \d+ days?)\b",
     "What start time, calendar and time zone apply?"),
    (r"\b(?:unless|except|excluding)\s+(?:otherwise stated|as appropriate|in special cases)\b",
     "Which exception takes priority, and who approves it?")
]
BOUND = re.compile(r"\b(at least|at most|more than|fewer than|exactly) ([0-9]{1,9}) ([A-Za-z]+)\b", re.I)


def interval(m):
    phrase, n, unit = m.group(1).lower(), int(m.group(2)), m.group(3).lower()
    return unit, {"at least": (n, None), "at most": (0, n), "more than": (n + 1, None),
                  "fewer than": (0, n - 1), "exactly": (n, n)}[phrase]


def review(data):
    fields(data, ["policy", "definitions", "rules"])
    title = text(data["policy"], "policy")
    require(isinstance(data["definitions"], dict), "Supply a definitions object.")
    terms = {}
    for term, meaning in data["definitions"].items():
        key = text(term, "term").casefold()
        require(key not in terms, "Repeated term " + key)
        terms[key] = text(meaning, "definition")
    rules = indexed(data["rules"], "rules", ["id", "decision", "wording", "exceptions"])
    require(len(rules) <= 250, "Split this review by decision into at most 250 rules per file.")
    output, issues, tests = [title, "Wording review"], [], []
    for code, row in rules.items():
        line = text(row["wording"], "wording")
        target = text(row["decision"], "decision").casefold()
        output.extend(["", f"{code} | {line}"])
        for pattern, question in PATTERNS:
            for m in re.finditer(pattern, line, re.I):
                phrase = m.group()
                if phrase.casefold() in terms:
                    output.append(f'  Defined "{phrase}" | ' + terms[phrase.casefold()])
                else:
                    issues.append(f'{code} | "{phrase}" | {question}')
        for case in rows(row["exceptions"], "exceptions", True):
            text(case, "exception")
            if not re.search(r"(?<!\w)" + re.escape(case) + r"(?!\w)", line, re.I):
                issues.append(f'{code} | Missing exception "{case}" | Which rule applies to this case?')
        bounds = list(BOUND.finditer(line))
        if len(bounds) == 1:
            unit, limits = interval(bounds[0])
            tests.append((target, unit, limits, code, bounds[0].group()))
        elif len(bounds) > 1:
            issues.append(code + " | Multiple bounds | Check their order and inclusive endpoints by hand.")
    checked = set()
    for name, unit, bound, _, _ in tests:
        if (name, unit) in checked:
            continue
        checked.add((name, unit))
        peers = [item for item in tests if item[:2] == (name, unit)]
        if len(peers) < 2:
            continue
        samples = set()
        for _, _, (start, end), _, _ in peers:
            for boundary in (start, end):
                if boundary is not None:
                    samples.update(n for n in (boundary-1, boundary, boundary+1) if n >= 0)
        output.extend(["", "Boundary checks | " + name])
        for sample in sorted(samples):
            codes = [code for _, _, (lo, hi), code, _ in peers
                     if sample >= lo and (hi is None or sample <= hi)]
            output.append("  " + unit + " = " + str(sample) + " | " + (", ".join(codes) or "No matching bound"))
    for a, b in combinations(tests, 2):
        if a[:2] != b[:2]:
            continue
        low = max(a[2][0], b[2][0])
        if all(end is None or low <= end for end in (a[2][1], b[2][1])):
            issues.append(f'{a[3]} and {b[3]} | "{a[4]}" overlaps "{b[4]}" | '
                          f"Which rule applies at {low} {a[1]}?")
    output.extend(["", f"Questions ({len(issues)})", *(issues or ["No pattern flagged."])])
    output.append("Test the boundary with the policy owner. Other wording may still be ambiguous.")
    return "\n".join(output)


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
