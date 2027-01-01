"""Compile the public course bundle for the static website and the tutor."""

import argparse
import json
from pathlib import Path
import re

from backend import subject
from backend.course import parse_cards, in_scope


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "courses" / "life"
TARGET = ROOT / "docs" / "cards.js"


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def compile_course(source):
    key = source.name
    life = key == "life"
    course = read(source / "course.json")
    ontology = read(source / "ontology.json")
    if not life:
        if set(course) - {"id", "title", "about", "chapters", "origin"} or set(ontology) != {
            "version",
            "units",
            "variables",
            "derivations",
        }:
            raise ValueError(f"Unexpected public fields for {key}")
        course.pop("origin", None)
        ontology.update(course=key, title=course["title"])
    if course["id"] != key or key != ontology["course"]:
        raise ValueError("Different course and ontology IDs")
    numbers = course["chapters"]
    if not numbers or numbers != sorted(set(numbers)) or any(type(n) is not int or n <= 0 for n in numbers):
        raise ValueError(f"Invalid chapter numbers: {key}")
    if {p.name for p in (source / "chapters").glob("*.json")} != {f"{n:02}.json" for n in numbers}:
        raise ValueError(f"Unexpected or missing chapter files: {key}")
    cards, chapters, concepts = [], [], {}
    for n in course["chapters"]:
        ch = read(source / "chapters" / f"{n:02}.json")
        group = ch.pop("cards")
        info = ch.pop("concepts")
        if not life:
            if set(ch) != {"title", "about", "stages"}:
                raise ValueError(f"Unexpected chapter fields in {key}/{n}")
            ch["number"] = n
            for card in group:
                if set(card) != set(
                    "id title aliases needs idea formula proof example pitfall ask answer".split()
                ) or not SLUG.fullmatch(card["id"]):
                    raise ValueError(f"Invalid public card: {key}/{n}")
                card.update(course=key, chapter=n)
            previous = 0
            for end, title, goal in ch["stages"]:
                if type(end) is not int or end <= previous or not title.strip() or not goal.strip():
                    raise ValueError(f"Invalid stage in {key}/{n}")
                previous = end
        if (
            ch["number"] != n
            or not group
            or ch["stages"][-1][0] != len(group)
            or len(ch.get("shortTitles", group)) != len(group)
            or {c["id"] for c in group} != info.keys()
            or any(c.get("chapter", 1) != n for c in group)
        ):
            raise ValueError(f"Invalid chapter {n}, card ownership or concept list")
        cards.extend(group)
        concepts.update(info)
        chapters.append(ch)
    course["chapters"] = chapters
    ontology["concepts"] = concepts
    lookup = parse_cards(cards, ontology, key)
    scope = in_scope if life else subject.in_scope
    code_pattern = re.compile(r"[A-Z][A-Z0-9]{2,11}") if life else SLUG
    questions = read(source / "questions.json")
    seen = set()
    for item in questions:
        if set(item) != {"id", "topic", "kind", "level", "question"}:
            raise ValueError("Only public question fields are allowed")
        code, topic, text = item["id"], item["topic"], item["question"]
        if (
            not code_pattern.fullmatch(code)
            or code in seen
            or topic not in lookup
            or item["level"] not in ("基础", "进阶", "挑战")
            or not item["kind"].strip()
            or not text.strip()
            or len(text) > 500
            or not scope(lookup[topic], text)
        ):
            raise ValueError(f"Invalid, duplicate or out-of-scope question {code}")
        seen.add(code)
    if not life and {q["topic"] for q in questions} != lookup.keys():
        raise ValueError(f"Incomplete question bank: {key}")
    return {"CARDS": cards, "ONTOLOGY": ontology, "courses": [course], "BANK": questions}


SLUG = re.compile(r"[a-zA-Z][a-zA-Z0-9_-]*")


def bundle(data):
    return (
        "\n\n".join(
            f"const {name} = " + json.dumps(value, ensure_ascii=False, indent=2).replace("</", r"<\/") + ";"
            for name, value in data.items()
        )
        + "\n"
    )


def build(source=SOURCE):
    return bundle(compile_course(source))


def course_page():
    page = (ROOT / "docs/index.html").read_text("utf8")
    page = page.replace('="./', '="../../')
    for name in ("cards.js", "questions.js"):
        page = page.replace(f'="../../{name}"', f'="./{name}"')
    return (
        page.replace('href="#course/life"', 'href="../../index.html#courses"')
        .replace('href="#courses"', 'href="../../index.html#courses"')
        .replace(
            "从生存模型到准备金，通过互动实验、知识卡与随堂练习学习寿险精算。",
            "通过互动实验、知识卡与随堂练习学习本课程。",
        )
        .replace("精算课堂", "互动课堂")
    )


def outputs():
    public = TARGET.parent
    files, catalog, ids = {}, [], set()
    for source in [SOURCE, *sorted(p for p in SOURCE.parent.iterdir() if p.is_dir() and p != SOURCE)]:
        key = source.name
        if not SLUG.fullmatch(key) or key.lower() in ids:
            raise ValueError(f"Invalid or duplicate course: {key}")
        ids.add(key.lower())
        data = compile_course(source)
        book = data["courses"][0]
        catalog.append(dict(id=key, title=book["title"], chapters=[{"title": ch["title"]} for ch in book["chapters"]]))
        if key == "life":
            files[TARGET] = bundle(data)
            continue
        dest = public / "c" / key
        files[dest / "cards.js"] = bundle(data)
        files[dest / "questions.js"] = (
            (SOURCE.parent / "quiz.js").read_text("utf8") + "\n" + (source / "practice.js").read_text("utf-8-sig")
        )
        files[dest / "index.html"] = course_page()
        if not (ROOT / "backend" / f"rules_{key}.py").is_file():
            raise ValueError(f"Missing calculator rules for {key}")
    expected = {f"rules_{book['id']}.py" for book in catalog[1:]}
    if {path.name for path in (ROOT / "backend").glob("rules_*.py")} != expected:
        raise ValueError("Course and rule files disagree")
    files[public / "catalog.js"] = "const CATALOG = " + json.dumps(catalog, ensure_ascii=False) + ";\n"
    stale = [p for p in (public / "c").rglob("*") if p.is_file() and p not in files]
    if stale:
        raise ValueError(f"Unexpected files in course output: {stale}")
    return files


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true", help="fail if any generated course file is stale")
    args = cli.parse_args()
    files = outputs()
    for path, content in files.items():
        if args.check:
            if not path.is_file() or path.read_bytes() != content.encode("utf8"):
                raise SystemExit(f"Stale {path}. Run uv run python -B build_course.py")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content.encode("utf8"))
    print(f"Course bundles validated: {len(files)} files")
