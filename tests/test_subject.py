"""A generated subject may share card IDs with life, never its calculations."""

from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import Mock, patch

import build_course
import tutor
from backend import subject
import test_tutor


class SubjectTests(TestCase):
    setUp = test_tutor.TutorTests.setUp
    call = test_tutor.TutorTests.call

    def setUpSubject(self):
        card = dict(
            id="udd",
            title="整数加法",
            chapter=1,
            course="arithmetic",
            aliases=["加法"],
            needs=[],
            idea="合并两组数",
            proof="按单位计数",
            example="一加一",
            formula="a+b",
            pitfall="同一单位",
            ask="加法的零元是什么？",
            answer="零",
        )
        concept = dict(
            english="Addition",
            unit="one",
            condition="整数",
            timeline="一次",
            boundary="可为负",
            variables=["a"],
            related=[],
            calculator=dict(unit="one", places=0, focus="整数", fallback="合并两组数"),
        )
        registry = dict(
            course=card["course"],
            title="算术",
            version=1,
            units={"one": "个"},
            variables={"a": dict(unit="one", domain="整数", name="加数", symbol="a")},
            concepts={"udd": concept},
            derivations=[],
        )
        cards = build_course.parse_cards([card], registry, "arithmetic")
        self.rules = SimpleNamespace(
            solve=Mock(return_value=(5, 5, "相加", "反向检验", "合计五个")), guard_text=Mock(return_value="")
        )
        self.server.subjects = {"arithmetic": (cards, self.rules)}

    def test_route_and_unknown_course(self):
        self.setUpSubject()
        q = dict(course="arithmetic", topic="udd", question="整数加法，二加三是多少？")
        with patch.object(tutor, "complete", side_effect=TimeoutError) as model:
            for bad in ({**q, "course": "unknown"}, {**q, "course": []}, {**q, "topic": "survival"}):
                self.assertEqual(self.call(bad)[0], 400)
            self.assertFalse(self.server.database.exists())
            status, reply = self.call(q)
            self.assertEqual(status, 200)
            self.assertEqual(reply["calculation"]["result"], "5")
            self.assertIn("整数加法", model.call_args.args[1][0]["content"])
            self.assertNotIn("死亡均匀分布", model.call_args.args[1][0]["content"])
            self.assertEqual(self.call({**q, "question": "明天天气如何"})[1]["review"]["status"], "restricted")
            self.assertEqual(model.call_count, 1)
            for extra in ({}, {"course": "life"}):
                life = dict(
                    topic="udd",
                    question="死亡均匀分布假设下，年度死亡概率 36%，半年生存概率是多少？请用小数表示。",
                    **extra,
                )
                self.assertAlmostEqual(float(self.call(life)[1]["calculation"]["result"]), 0.82)
        self.assertEqual(self.rules.solve.call_count, 2)

    def test_non_matching_verification(self):
        self.setUpSubject()
        self.rules.solve.return_value = (5, 6, "相加", "验算", "结论")
        self.assertEqual(self.call(dict(course="arithmetic", topic="udd", question="整数加法"))[0], 422)
        self.assertFalse(self.server.database.exists())

    def test_registered_banks(self):
        root = Path(__file__).resolve().parents[1]

        def offline(*args):
            raise TimeoutError

        for key, (cards, rules) in subject.load_subjects(root / "docs").items():
            with self.subTest(course=key):
                bank = build_course.read(root / "courses" / key / "questions.json")
                computed = set()
                for q in bank:
                    topic, text = q["topic"], q["question"]
                    card = cards[topic]
                    turns = tutor.messages(dict(topic=topic, question=text), cards, subject.PROMPT)
                    calc = subject.calculate(topic, text, card, rules)
                    if calc:
                        computed.add(topic)
                    if q["kind"] == "计算":
                        self.assertIsNotNone(calc, q["id"])
                    result = subject.tutor_reply("", turns, calc, topic, card, rules=rules, complete=offline)
                    self.assertEqual(result["review"]["status"], "fallback", q["id"])
                    self.assertTrue(result["answer"].strip())
                self.assertEqual(computed, {k for k, c in cards.items() if c.get("calculator")})
