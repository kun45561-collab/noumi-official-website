"""Compare vendor answers by requirement. Noumi version 1.0. See LICENSE."""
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

from collections import defaultdict

LABEL = re.compile(r"^([A-Za-z0-9_-]+)[.:]\s*(.*)$")
CITATION = re.compile(r"\[([A-Za-z0-9_-]+)\]")
EMPTY = re.compile(r"(?:tbd|pending|to be confirmed|no response|n/?a|unknown|tbc)?[.]?", re.I)
QUALIFIER = re.compile(r"\b(?:no|not|never|cannot|can't|won't|doesn't|unavailable|"
                       r"without|excluding|except|only|subject to|planned|roadmap|future|"
                       r"additional cost|optional|requires|unsupported|limited to)\b", re.I)


def omissions(terms, value):
    haystack = value.casefold()
    return [term for term in terms if not re.search(r"(?<!\w)" + re.escape(term.casefold()) + r"(?!\w)", haystack)]


def assess(code, requirement, responses, exhibits):
    if not responses:
        return ["Unanswered | No labeled reply"]
    originals = [f'  {where} | "{quote}"' for where, quote in responses]
    if len(responses) > 1:
        return ["Review | Multiple replies under this ID", *originals]
    _, line = responses[0]
    reply = CITATION.sub("", line).strip()
    if EMPTY.fullmatch(reply):
        return ["Unanswered | No substantive reply", *originals]
    terms = requirement["terms"]
    reasons = []
    missing = omissions(terms, reply)
    if missing:
        reasons.append("Missing in reply | " + ", ".join(missing))
    citations = list(dict.fromkeys(CITATION.findall(line)))
    valid = []
    for ref in citations:
        item = exhibits.get(ref)
        if not item or item["requirement"] != code:
            reasons.append("Missing or misdirected exhibit " + ref)
        else:
            valid.append(item["excerpt"])
            originals.append(f'  [{ref}] {item["page"]} | "{item["excerpt"]}"')
    supported = " ".join(valid)
    missing_evidence = omissions(terms, supported)
    if not citations:
        reasons.append("No exhibit cited")
    elif missing_evidence:
        reasons.append("Missing in linked evidence | " + ", ".join(missing_evidence))
    caveat = QUALIFIER.search(reply + " " + supported)
    if caveat:
        reasons.append("Check qualification | " + caveat.group())
        label = "Qualified"
    elif missing:
        label = "Partial wording"
    elif reasons:
        label = "Unsupported"
    else:
        label = "Terms and citation present"
    return [label, *originals, *("  " + x for x in reasons)]


def review(data):
    fields(data, ["tender", "requirements", "bids"])
    title = text(data["tender"], "tender")
    reqs = indexed(data["requirements"], "requirements", ["id", "question", "terms"])
    for key, row in reqs.items():
        require("." not in key, "Use letters, digits, underscores or hyphens in question IDs.")
        text(row["question"], "question")
        for term in rows(row["terms"], "terms"):
            text(term, "term")
    bids = indexed(data["bids"], "bids", ["id", "pages", "exhibits"])
    require(len(bids) >= 2, "Supply at least two vendors.")
    matrix = {}
    aside = []
    for vendor, row in bids.items():
        replies = defaultdict(list)
        for page in rows(row["pages"], "pages", True):
            fields(page, ["page", "lines"])
            page_id = text(page["page"], "page")
            for i, line in enumerate(rows(page["lines"], "lines", True), 1):
                match = LABEL.match(text(line, "response line"))
                loc = f"{page_id} line {i}"
                if match and match[1] in reqs:
                    replies[match[1]].append((loc, match[2]))
                else:
                    aside.append(f"{vendor} | {loc} | {line}")
        docs = indexed(row["exhibits"], "exhibits", ["id", "page", "requirement", "excerpt"], allow_empty=True)
        for ref, exhibit in docs.items():
            require("." not in ref, "Use simple exhibit IDs without dots.")
            for key in ("page", "requirement", "excerpt"):
                text(exhibit[key], key)
        matrix[vendor] = (replies, docs)
    output = [title, "Text and citation coverage. Read cited passages before scoring."]
    for code, req in reqs.items():
        output.extend(["", code + " | " + req["question"], "Expected terms | " + ", ".join(req["terms"])])
        for vendor, (answers, docs) in matrix.items():
            finding = assess(code, req, answers[code], docs)
            output.extend([vendor + " | " + finding[0], *finding[1:]])
    output.extend(["", "Unmapped lines", *(aside or ["None"])])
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
