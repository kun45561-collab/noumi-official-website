"""Choose the next branch interview. Noumi version 1.0. See LICENSE."""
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

from collections import Counter, defaultdict
from datetime import datetime


def minutes(value):
    raw = text(value, "transaction time")
    require(re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", raw),
            "Enter local transaction times as YYYY-MM-DDTHH:MM.")
    return datetime.fromisoformat(raw)


def code_quote(quote, themes):
    matched = []
    for name, rule in themes.items():
        for term in rule["phrases"]:
            if re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", quote, re.I):
                matched.append((name, term))
                break
    if re.search(r"\b(?:not|never|no|hardly|rarely|isn't|isn’t|doesn't|doesn’t)\b", quote, re.I):
        return None
    return matched[0] if len(matched) == 1 else None


def review(data):
    fields(data, ["study", "late_after_minutes", "branches", "themes", "quotes", "transactions"])
    study = text(data["study"], "study")
    limit = data["late_after_minutes"]
    require(type(limit) is int and limit >= 0, "Choose a nonnegative integer minute threshold.")
    branches = indexed(data["branches"], "branches", ["id", "roles"])
    themes = indexed(data["themes"], "themes", ["id", "role", "phrases"])
    require(set(themes) == {"approval", "dispatch"}, "Define approval and dispatch stages.")
    for stage in themes.values():
        text(stage["role"], "responsible role")
        for phrase in rows(stage["phrases"], "phrases"):
            text(phrase, "phrase")
    for plan in branches.values():
        roles = [text(role, "role") for role in rows(plan["roles"], "roles")]
        require(len(roles) == len(set(roles)), "Remove repeated roles in each branch plan.")

    quotes = indexed(data["quotes"], "quotes", ["id", "branch", "respondent", "role", "quote"], allow_empty=True)
    logs = indexed(data["transactions"], "transactions",
                   ["id", "branch", "received", "approved", "dispatched"], allow_empty=True)
    speakers = defaultdict(set)
    people, present = {}, defaultdict(set)
    entries = defaultdict(list)
    for ref, row in quotes.items():
        branch, role = identifier(row["branch"]), text(row["role"], "role")
        person = identifier(row["respondent"], "respondent")
        require(branch in branches and role in branches[branch]["roles"],
                "Check branch and role against the coverage plan for " + ref)
        require(people.setdefault(person, (branch, role)) == (branch, role),
                "Use one respondent alias per branch and role.")
        present[branch].add(role)
        quote = text(row["quote"], "quote")
        code = code_quote(quote, themes)
        if code:
            theme, phrase = code
            speakers[theme].add(person)
            match = "phrase " + phrase
        else:
            theme, match = "Review by hand", "no single reliable phrase"
        entries[theme].append(f'  {ref} | {branch} | {role} | {person} | "{quote}" | {match}')
    counts = Counter({k: len(v) for k, v in speakers.items()})
    highest = max(counts.values(), default=0)
    leaders = [k for k in counts if counts[k] == highest]
    leading = leaders[0] if len(leaders) == 1 else None
    out = [study, "Interview themes | distinct respondents per theme"]
    for label in [*themes, "Review by hand"]:
        out.append(f"{label} | {counts[label]}" if label in themes else label)
        out.extend(entries[label] or ["  No matching excerpts"])
    out.append("Most frequently cited stage | " + (leading or "No single leader"))

    samples = defaultdict(list)
    late = defaultdict(lambda: defaultdict(list))
    for ref, row in logs.items():
        branch = identifier(row["branch"])
        require(branch in branches, "No branch plan for transaction " + ref)
        raw = [row[k] for k in ("received", "approved", "dispatched")]
        if any(v is None or v == "" for v in raw):
            samples[branch].append(f"  {ref} | Missing time. Exclude from comparison.")
            continue
        a, b, c = map(minutes, raw)
        if not a <= b <= c:
            samples[branch].append(f"  {ref} | Check event order. Exclude from comparison.")
            continue
        first = int((b - a).total_seconds() // 60)
        second = int((c - b).total_seconds() // 60)
        if first + second <= limit:
            label = "within target"
        elif first == second:
            label = "late with equal intervals"
        else:
            longer = "approval" if first > second else "dispatch"
            late[branch][longer].append(ref)
            label = "late, longer in " + longer
            if leading and longer != leading:
                label += " | contrary to leading theme"
        samples[branch].append(f"  {ref} | " + " / ".join(raw)
                               + f" | {first} min to approval | {second} min to dispatch | {label}")

    out.extend(["", f"Transactions | Late when total time exceeds {limit} minutes"])
    candidates = []
    for branch, plan in branches.items():
        gaps = [r for r in plan["roles"] if r not in present[branch]]
        out.append(f"{branch} | Missing roles | " + (", ".join(gaps) or "None"))
        out.extend(samples[branch] or ["  No transaction log supplied"])
        for stage, item in themes.items():
            ids = late[branch][stage]
            if item["role"] in gaps and ids:
                contrary = bool(leading and stage != leading)
                candidates.append(((contrary, len(ids)), branch, item["role"], stage, ids))
    out.append("")
    if candidates:
        best = max(c[0] for c in candidates)
        for rank, branch, role, stage, refs in candidates:
            if rank == best:
                out.append(f"Next interview | {branch} | {role} | " + ", ".join(refs))
                out.append("Ask what happened during the longer " + stage + " interval and request the event record.")
    else:
        out.append("No missing stage owner linked to a late record. Check the logs and coverage plan.")
    out.append("Interview counts and interval lengths guide the next question. Neither establishes cause.")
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
