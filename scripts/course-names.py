#!/usr/bin/env python3
"""Adds the courses that are new in the catalogue to src/courseNames.json; names already there stay.

The catalogue is read from the input as JSON, {"code": "NAME"}:
  python3 scripts/course-names.py < catalogue.json
"""
import json
import re
import sys
from pathlib import Path

FILE = Path(__file__).parent.parent / "src" / "courseNames.json"
# The catalogue is in capitals, where I is ı in Turkish and i in English.
ENGLISH = re.compile(r"\b(AND|OF|TO|FOR|IN|THE|WITH|\w+ING|\w+TIONS?|\w+ITY|\w+ICS|\w+ICAL|\w+IVE|\w+ENCE|\w+IES|\w+MENT|SYSTEMS?|DESIGN|ENGLISH|LOGIC)\b")
SMALL = {"ve", "ile", "için", "veya", "and", "of", "to", "for", "in", "the", "on", "with", "a", "an", "or"}
KEEP = re.compile(r"[IVX]+|UML|MEMS|GNSS|CAD|CAM|UNIX|\d.*")


def readable(name: str) -> str:
    name = re.sub(r"(?<=[^\W\d])[\d¹²³]$", "", " ".join(name.split()))
    english = not re.search("[ÇĞİÖŞÜ]", name) and bool(ENGLISH.search(name))

    def word(match: re.Match) -> str:
        text = match[0]
        if KEEP.fullmatch(text):
            return text
        low = text.lower() if english else text.replace("I", "ı").replace("İ", "i").lower()
        if low in SMALL and match.start():
            return low
        return ("İ" if low[0] == "i" and not english else low[0].upper()) + low[1:]

    return re.sub(r"\w+", word, name)


names = json.loads(FILE.read_text(encoding="utf-8"))
new = {code: readable(name) for code, name in json.load(sys.stdin).items() if code not in names}
FILE.write_text(json.dumps(dict(sorted({**names, **new}.items())), ensure_ascii=False, indent=0, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"{len(new)} yeni ders eklendi; adların yazımını kontrol ediniz.", *(f"{code}: {name}" for code, name in new.items()), sep="\n")
