"""Reconcile consulting time before invoicing. Noumi version 1.0. See LICENSE."""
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
from datetime import date
from decimal import Decimal


def value(s, field):
    require(isinstance(s, str) and re.fullmatch(r"[0-9]{1,8}(?:\.[0-9]{1,2})?", s),
            "Enter " + field + " as a nonnegative decimal string with at most two places.")
    return Decimal(s)


def minute(raw):
    require(re.fullmatch(r"(?:[01][0-9]|2[0-3]):(?:00|15|30|45)", text(raw, "time")),
            "Use a same-day 24-hour clock with quarter-hour increments.")
    h, m = raw.split(":")
    return int(h) * 60 + int(m)


def review(data):
    fields(data, ["project", "order", "entries", "approvals"])
    title = text(data["project"], "project")
    order = data["order"]
    fields(order, ["id", "currency", "from", "through", "activities"])
    ref = identifier(order["id"], "order")
    currency = text(order["currency"], "currency")
    require(re.fullmatch("[A-Z]{3}", currency), "Use a three-letter currency code.")
    first, last = (date.fromisoformat(text(order[k], k)) for k in ("from", "through"))
    require(first <= last, "Check the work order dates.")
    acts = indexed(order["activities"], "activities", ["id", "label", "billable", "rate", "max_hours"])
    for code, act in acts.items():
        text(act["label"], "label")
        require(type(act["billable"]) is bool, "Set billable to true or false.")
        rate = value(act["rate"], "rate")
        cap = value(act["max_hours"], "max_hours")
        require(not act["billable"] or (rate > 0 and cap > 0), "Check billable rate and cap for " + code)
    entries = indexed(data["entries"], "entries",
                      ["id", "order", "consultant", "date", "start", "end", "activity", "approval"])
    approvals = indexed(data["approvals"], "approvals",
                        ["id", "order", "entry", "activity", "consultant", "date", "hours", "status", "work_record"],
                        allow_empty=True)
    require(len(entries) <= 2000, "Use at most 2000 rows per review.")
    used = Counter()
    spans = defaultdict(list)
    hours, hold, groups = {}, defaultdict(list), defaultdict(list)
    excluded = set()
    for key, row in entries.items():
        code = identifier(row["activity"], "activity")
        person = identifier(row["consultant"], "consultant")
        day = date.fromisoformat(text(row["date"], "date"))
        begin, end = minute(row["start"]), minute(row["end"])
        require(end > begin, "Check start and end times on " + key)
        spans[person, day].append((begin, end, key))
        hours[key] = Decimal(end - begin) / 60
        approval = identifier(row["approval"], "approval") if row["approval"] else ""
        if approval:
            used[approval] += 1
        if identifier(row["order"], "order") != ref or not first <= day <= last:
            hold[key].append("Outside work order or date range")
        if code not in acts:
            hold[key].append("Activity outside approved list")
            continue
        if not acts[code]["billable"]:
            excluded.add(key)
            continue
        groups[code].append(key)
        receipt = approvals.get(approval)
        if not receipt:
            hold[key].append("No approval record")
            continue
        if receipt["status"] != "signed":
            hold[key].append("Approval is not signed")
        if not receipt["work_record"] or str(receipt["work_record"]).casefold() in ("pending", "tbd", "none"):
            hold[key].append("Missing work record")
        else:
            text(receipt["work_record"], "work record")
        if (receipt["entry"] != key or value(receipt["hours"], "approved hours") != hours[key]
                or any(receipt[field] != row[field] for field in ("activity", "date", "order", "consultant"))):
            hold[key].append("Approval details do not match the time entry")

    for day in spans.values():
        latest_end, latest_id = -1, ""
        for begin, end, key in sorted(day):
            if begin < latest_end:
                for item in (key, latest_id):
                    if "Overlapping time" not in hold[item]:
                        hold[item].append("Overlapping time")
            if end > latest_end:
                latest_end, latest_id = end, key
    for key, row in entries.items():
        if used[row["approval"]] > 1:
            hold[key].append("Approval used more than once")
    for code, keys in groups.items():
        candidates = [key for key in keys if not hold[key]]
        if sum(hours[k] for k in candidates) > Decimal(acts[code]["max_hours"]):
            for key in candidates:
                hold[key].append("Eligible group exceeds activity cap. Resolve the allocation.")

    totals = defaultdict(Decimal)
    balance = Decimal(0)
    report = [title, f"{ref} | {first} through {last} | {currency}", "", "Activity terms"]
    for code, act in acts.items():
        terms = (f'{act["rate"]} per hour | cap {act["max_hours"]} h' if act["billable"] else "Nonbillable")
        report.append(f'  {code} | {act["label"]} | {terms}')
    report.extend(["", "Timesheet reconciliation"])
    for key, row in entries.items():
        receipt = approvals.get(row["approval"], {})
        if key in excluded:
            label, reason = "Nonbillable", "Excluded by the work order"
        elif hold[key]:
            label, reason = "Hold", ". ".join(hold[key])
        else:
            label = "Invoice candidate"
            charge = hours[key] * Decimal(acts[row["activity"]]["rate"])
            require(charge == charge.quantize(Decimal("0.01")),
                    "Confirm rounding for fractional cents before invoicing " + key)
            balance += charge
            reason = f"{currency} {charge:.2f}"
        totals[label] += hours[key]
        report.append(f'{key} | {row["date"]} | {row["consultant"]} | {row["activity"]} | '
                      f'{hours[key]:.2f} h | {label} | {reason}')
        report.append(f'  Approval {row["approval"] or "absent"} | Work record {receipt.get("work_record") or "absent"}')
    report.extend(["", f"Recorded | {sum(hours.values()):.2f} h",
                   f'Draft invoice | {totals["Invoice candidate"]:.2f} h | {currency} {balance:.2f}',
                   f'Hold | {totals["Hold"]:.2f} h', f'Nonbillable | {totals["Nonbillable"]:.2f} h',
                   "Open the approvals and work records before releasing the invoice."])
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
