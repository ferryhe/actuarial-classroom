"""The editable sources and the shipped offline/online data must agree."""

from unittest import TestCase
from unittest.mock import patch

import build_course
from backend.course import load_cards


class CourseTests(TestCase):
    def test_generated_data_and_card_coverage(self):
        self.assertEqual(build_course.TARGET.read_text("utf8"), build_course.build())
        cards = load_cards(build_course.TARGET)
        self.assertEqual(len(cards), 65)
        self.assertEqual(sum("calculator" in c for c in cards.values()), 8)
        self.assertEqual(len(build_course.read(build_course.SOURCE / "questions.json")), 56)

    def test_reject_teacher_data_duplicate_code_and_bad_topic(self):
        read = build_course.read

        def changed(path):
            data = read(path)
            if path.name == "questions.json":
                data[0].update(fields)
            return data

        with patch.object(build_course, "read", changed):
            for fields in (
                {"seed": "private"},
                {"reference": "private"},
                {"id": "B01"},
                {"topic": "missing"},
                {"question": "请推荐一款股票交易软件"},
            ):
                with self.subTest(fields=fields), self.assertRaises(ValueError):
                    build_course.build()
