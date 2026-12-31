"""Match site photos to survey points. Noumi version 1.0. See LICENSE."""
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


from collections import Counter, defaultdict
from unicodedata import normalize

USAGE = "Run python3 match.py register.json [photo_folder]"
ARG_COUNTS = (2, 3)
POINT = re.compile(r"[A-Za-z]{1,12}-?[0-9]{1,8}")
TYPES = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".dng", ".webp", ".tif", ".tiff"}


def key(s):
    return normalize("NFC", s).casefold()


def photo(name):
    text(name, "Photo name")
    require("/" not in name and "\\" not in name and Path(name).suffix.lower() in TYPES,
            "Supply a supported photo filename without a directory. Check " + name)
    return key(name)


def review(data, folder=None):
    fields(data, ["survey", "points"], ["photos"])
    survey = text(data["survey"], "survey")
    register, claims, refs = {}, defaultdict(list), {}
    for row in rows(data["points"], "points"):
        fields(row, ["id", "location", "references"])
        code = text(row["id"], "point id")
        require(POINT.fullmatch(code), "Check point ID format for " + code)
        code = code.upper()
        require(code not in register, "Ambiguous point ID " + code + ". Give each point a unique ID.")
        register[code] = text(row["location"], "location")
        for ref in rows(row["references"], "references", True):
            target = photo(ref)
            claims[target].append(code)
            refs.setdefault(target, ref)

    if folder is None:
        require("photos" in data, "Supply a photos list or a photo folder.")
        names = rows(data["photos"], "photos", True)
    else:
        directory = Path(folder)
        require(directory.is_dir() and not directory.is_symlink(),
                "Choose a local folder, not a link.")
        names = [item.name for item in directory.iterdir()
                 if not item.is_symlink() and item.is_file() and item.suffix.lower() in TYPES]

    counts = Counter(photo(name) for name in names)
    assigned = defaultdict(list)
    held, missing, matches = [], [], []
    for name in sorted(names, key=lambda n: (key(n), n)):
        target = key(name)
        claim = claims.get(target, [])
        tokens = re.split(r"[_. ]+", Path(name).stem)
        ids = list(dict.fromkeys(t.upper() for t in tokens if POINT.fullmatch(t)))
        uncertain = [t for t in tokens if not POINT.fullmatch(t) and POINT.search(t)]
        issues = []
        if uncertain:
            issues.append("ambiguous ID format in " + ", ".join(uncertain))
        if counts[target] > 1:
            issues.append("duplicate filename")
        if len(claim) > 1:
            issues.append("repeated reference by " + ", ".join(claim))
        if not ids and not uncertain:
            issues.append("no point ID in filename")
        if len(ids) > 1:
            issues.append("ambiguous filename with " + ", ".join(ids))
        unknown = [p for p in ids if p not in register]
        if unknown:
            issues.append("unknown point " + ", ".join(unknown))
        if claim and ids and set(claim) != set(ids) and len(claim) == 1:
            issues.append("register and filename disagree")
        if issues:
            held.append("  " + name + " | " + ". ".join(issues)
                        + " | ID tokens " + (", ".join(ids) or "none")
                        + " | referenced by " + (", ".join(claim) or "none"))
        else:
            code = ids[0]
            assigned[code].append(name)
            reason = "name and register agree" if claim else "name only"
            matches.append(f"  {name} | {code} | {register[code]} | {reason}")
    for target, claim in claims.items():
        if target not in counts:
            suffix = " | repeated reference" if len(claim) > 1 else ""
            missing.append("  " + refs[target] + " | referenced by " + ", ".join(claim) + suffix)

    uncovered = [f"  {code} | {place}" for code, place in register.items() if not assigned[code]]
    output = [survey, f"{len(register)} points | {len(names)} photo entries",
              "A name match still needs a visual check against the field log."]
    for label, items in [("Candidate matches", matches), ("Photos to review", held),
                         ("Referenced files missing from inventory", missing),
                         ("Points without a candidate", uncovered)]:
        output.extend(["", f"{label} ({len(items)})", *(items or ["  None"])])
    output.extend(["", "Check disputed names against the original shots and field notes.",
                   "Ask the survey lead for missing files or a new photo. Keep the originals."])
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
