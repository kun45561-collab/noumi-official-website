"""Read usage caps from software plans. Noumi version 1.0. See LICENSE."""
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

PERIODS = ("day", "week", "month", "year", "calendar month", "calendar year", "billing cycle")
INCLUDE = re.compile(r"^(?:includes|up to) ([0-9]{1,12}|[0-9]{1,3}(?:,[0-9]{3}){1,3}) "
                     r"([a-zA-Z][a-zA-Z -]*?)(?: per (user|person|workspace|seat|account))?"
                     r"(?: per (day|week|month|year|calendar month|calendar year|billing cycle))?$", re.I)
BILL = re.compile(r"billed (monthly|annually|yearly|quarterly|weekly)$", re.I)
EXTRA = re.compile(r"extra (.+?) cost ([A-Z]{3}) ([0-9]{1,9}(?:\.[0-9]{1,4})?) each$")


def review(data):
    fields(data, ["comparison", "usage", "plans"])
    title = text(data["comparison"], "comparison")
    use = data["usage"]
    fields(use, ["metric", "period", "users"])
    metric = text(use["metric"], "metric").casefold()
    period = text(use["period"], "period").casefold()
    require(period in PERIODS, "Use the same published period for the usage sample.")
    users = use["users"]
    require(isinstance(users, dict) and users, "Enter user aliases and counts for one workspace.")
    for alias, count in users.items():
        identifier(alias, "user alias")
        require(type(count) is int and 0 <= count <= 1000000000, "Use whole nonnegative counts up to one billion.")
    plans = indexed(data["plans"], "plans", ["id", "source", "description"])
    total = sum(users.values())
    result = [title, f"One workspace | {total} {metric} per {period}",
              "Usage | " + ", ".join(f"{key} {n}" for key, n in users.items())]
    for plan, entry in plans.items():
        source = text(entry["source"], "source")
        line = text(entry["description"], "description")
        result.extend(["", f"{plan} | {source}", "  " + line])
        pieces = re.split(r"(?<=\.)\s+", line.rstrip("."))
        pieces = [s.rstrip(".") for s in pieces]
        billing, caps, rest = [], [], []
        for sentence in pieces:
            cycle = BILL.fullmatch(sentence)
            cap = INCLUDE.fullmatch(sentence)
            if cycle:
                billing.append(cycle[1].lower())
            elif cap and " per " not in cap[2].lower():
                caps.append(cap.groups())
            else:
                rest.append(sentence)
        result.append("  Billing | " + (billing[0] if len(billing) == 1 else "unknown"))
        if len(caps) != 1 or any(re.match(r"^(includes|up to)\b", s, re.I) for s in rest):
            result.append("  Hold | Verify the allowance. Supply one cap per description.")
            continue
        quantity, unit, scope, reset = caps[0]
        cap = int(quantity.replace(",", ""))
        unit, scope, reset = unit.lower(), (scope or "unknown").lower(), (reset or "unknown").lower()
        result.append(f"  Limit | {cap} {unit} | scope {scope} | reset {reset}")
        behavior, rate, cur = "unknown", None, ""
        if len(rest) == 1:
            sentence = rest[0]
            price = EXTRA.fullmatch(sentence[:1].lower() + sentence[1:])
            if price and price[1].lower() == unit:
                cur, rate = price[2], Decimal(price[3])
                behavior = f"{cur} {rate} per additional unit"
            elif sentence.lower() == unit + " stop at the cap":
                behavior = "usage stops at cap"
        result.append("  Overage | " + behavior)
        if scope not in ("workspace", "user", "person") or metric != unit or period != reset:
            result.append("  Hold | Verify scope, unit and reset before comparing usage.")
            continue
        if scope == "workspace":
            excess = max(0, total - cap)
        else:
            excess = sum(max(0, count - cap) for count in users.values())
            result.append("  Unused per person | " + ", ".join(
                f"{name} {max(0, cap - count)}" for name, count in users.items()))
        result.append(f"  Above allowance | {excess} {metric}")
        if excess and rate is not None:
            result.append(f"  Additional usage charge | {cur} {rate * excess}")
        elif excess and behavior == "unknown":
            result.append("  Ask what happens at the cap. No charge estimated.")
        elif excess:
            result.append("  Volume exceeds the stated hard cap.")
    result.append("\nConfirm the published terms before budgeting. Base subscriptions are excluded.")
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
