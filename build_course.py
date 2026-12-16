"""Compile the public course bundle for the static website and the tutor."""
import argparse
import json
from pathlib import Path
import re

from backend.course import parse_cards, in_scope


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "courses" / "life"
TARGET = ROOT / "docs" / "cards.js"


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def build(source=SOURCE):
    course = read(source / "course.json")
    ontology = read(source / "ontology.json")
    if course["id"] != ontology["course"]:
        raise ValueError("Different course and ontology IDs")
    cards, chapters, concepts = [], [], {}
    for n in course["chapters"]:
        ch = read(source / "chapters" / f"{n:02}.json")
        group = ch.pop("cards")
        info = ch.pop("concepts")
        if (ch["number"] != n or not group or ch["stages"][-1][0] != len(group)
                or len(ch.get("shortTitles", group)) != len(group)
                or {c["id"] for c in group} != info.keys()
                or any(c.get("chapter", 1) != n for c in group)):
            raise ValueError(f"Invalid chapter {n}, card ownership or concept list")
        cards.extend(group)
        concepts.update(info)
        chapters.append(ch)
    course["chapters"] = chapters
    ontology["concepts"] = concepts
    lookup = parse_cards(cards, ontology)
    questions = read(source / "questions.json")
    seen = set()
    for item in questions:
        if set(item) != {"id", "topic", "kind", "level", "question"}:
            raise ValueError("Only public question fields are allowed")
        code, topic, text = item["id"], item["topic"], item["question"]
        if (not re.fullmatch(r"[A-Z][A-Z0-9]{2,11}", code) or code in seen or topic not in lookup
                or item["level"] not in ("基础", "进阶", "挑战") or not item["kind"].strip()
                or not text.strip() or len(text) > 500 or not in_scope(lookup[topic], text)):
            raise ValueError(f"Invalid, duplicate or out-of-scope question {code}")
        seen.add(code)
    data = {"CARDS": cards, "ONTOLOGY": ontology, "courses": [course], "BANK": questions}
    return "\n\n".join(f"const {name} = " + json.dumps(value, ensure_ascii=False, indent=2).replace(
        "</", r"<\/") + ";" for name, value in data.items()) + "\n"


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true", help="fail if docs/cards.js is stale")
    args = cli.parse_args()
    output = build()
    if args.check:
        if TARGET.read_text(encoding="utf8") != output:
            raise SystemExit("Course bundle is stale. Run python -B build_course.py")
    else:
        TARGET.write_bytes(output.encode("utf8"))
    print("Course bundle validated:", TARGET.name)
