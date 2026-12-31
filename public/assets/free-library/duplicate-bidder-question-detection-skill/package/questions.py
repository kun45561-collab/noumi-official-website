"""Find bidder questions that can share an answer. Noumi version 1.0. See LICENSE."""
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
from itertools import combinations


def normalize(question):
    sentence = " ".join(question.split()).casefold()
    sentence = re.sub(r"[?.!]$", "", sentence)
    sentence = re.sub(r"^(do we have to|are we required to) ", "must we ", sentence)
    sentence = re.sub(r"^(must we|may we) provide ", r"\1 submit ", sentence)
    return sentence


def review(data):
    fields(data, ["tender", "questions"])
    title = text(data["tender"], "tender")
    records = indexed(data["questions"], "questions", ["id", "bidder", "clause", "lot", "private", "question"])
    require(len(records) <= 250, "Review up to 250 questions at a time.")
    groups, individual = defaultdict(list), []
    report = [title, "Internal review | Do not circulate the raw question log", ""]
    public = {}
    for code, record in records.items():
        identifier(record["bidder"], "bidder alias")
        question = text(record["question"], "question")
        require(len(question) <= 1500, "Separate long submissions into questions of at most 1500 characters.")
        require(type(record["private"]) is bool, "Mark private true or false.")
        if record["private"]:
            individual.append(code + " | Confidentiality review. Text withheld.")
            continue
        if not record["clause"] or not record["lot"]:
            individual.append(code + " | Confirm missing clause or lot.")
            continue
        clause, lot = text(record["clause"], "clause"), text(record["lot"], "lot")
        normal = normalize(question)
        tokens = set(re.findall(r"\b\w+\b", normal))
        if len(tokens) < 4:
            individual.append(code + " | Verify short wording separately.")
            continue
        public[code] = (clause, lot, normal, tokens)
        groups[clause, lot, normal].append(code)
        report.append(f"{code} | Clause {clause} | Lot {lot} | {question}")
    review = []
    for (clause, lot, _), members in groups.items():
        if len(members) > 1:
            review.append(", ".join(members) + f" | Clause {clause} | Lot {lot}")
        else:
            individual.append(members[0] + " | Keep separate")
    near = []
    for a, b in combinations(public, 2):
        x, y = public[a], public[b]
        if x[:3] == y[:3]:
            continue
        similarity = len(x[3] & y[3]) / len(x[3] | y[3])
        if similarity < 0.65:
            continue
        reasons = []
        if x[0] != y[0]:
            reasons.append("clause")
        if x[1] != y[1]:
            reasons.append("lot")
        if x[2] != y[2]:
            reasons.append("wording")
        near.append(f"{a} and {b} | Check " + ", ".join(reasons))
    report.extend(["", f"Possible shared answers ({len(review)})", *(review or ["None"]),
                   "", "Separate handling", *(individual or ["None"]),
                   "", "Similar text to keep apart", *(near or ["None"]),
                   "", "Verify scope and redact supplier details before drafting a common answer."])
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
