"""Compare equipment quotes per device. Noumi version 1.0. See LICENSE."""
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

from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction


def currency(value):
    require(re.fullmatch("[A-Z]{3}", text(value, "currency")), "Enter a three-letter currency code.")
    return value


def positive(value):
    return type(value) is int and 0 < value <= 1000000000


def review(data):
    fields(data, ["request", "part", "quantity", "currency", "offers"])
    title, part = text(data["request"], "request"), text(data["part"], "part")
    target = currency(data["currency"])
    qty = data["quantity"]
    require(positive(qty), "Quantity must be a positive whole number up to one billion.")
    offers = indexed(data["offers"], "offers",
                     ["id", "vendor", "part", "unit", "price", "currency", "per_pack"])
    output = [title, f"{qty} devices | {part} | {target}", ""]
    accepted = {}
    for code, row in offers.items():
        vendor = text(row["vendor"], "vendor")
        product = text(row["part"], "part")
        unit = text(row["unit"], "unit")
        cur = currency(row["currency"])
        amount, size = row["price"], row["per_pack"]
        if isinstance(amount, str):
            text(amount, "price")
        if isinstance(size, str):
            text(size, "per_pack")
        problems = []
        if product != part:
            problems.append("different part")
        if not positive(size) or (unit.lower() == "each" and size != 1):
            problems.append("confirm devices per pack")
        if cur != target:
            problems.append("currency differs")
        if not (isinstance(amount, str) and re.fullmatch(r"\d{1,12}(?:\.\d{1,2})?", amount)
                and Decimal(amount) > 0):
            problems.append("confirm a positive price with at most two decimal places")
        basis = "each" if unit.lower() == "each" else "per " + unit
        output.append(f"{code} | {vendor} | {product} | {cur} {amount} {basis} | count {size or 'unconfirmed'}")
        if problems:
            output.append("  Hold | " + " | ".join(problems))
            continue
        packs = (qty + size - 1) // size
        price = Decimal(amount)
        each = (price / size).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
        spend = price * packs
        accepted[code] = (Fraction(price) / size, spend)
        output.append(f"  {target} {each} per device | {packs} selling units to order | "
                      f"{packs * size - qty} spare devices | {target} {spend:.2f} total")

    output.extend(["", "Only comparable offers enter the rankings."])
    if accepted:
        for i, label in enumerate(("Lowest unit price", "Lowest whole-pack spend")):
            low = min(a[i] for a in accepted.values())
            winners = [k for k, a in accepted.items() if a[i] == low]
            output.append(label + " | " + ", ".join(winners))
    else:
        output.append("No comparable quotes. Request written confirmation.")
    output.append("Check freight, taxes, minimum orders and delivery terms separately.")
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
