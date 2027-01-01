"""Numerical regression and scope checks. No model or network is used."""

from fractions import Fraction
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import tutor


class CalculatorTests(unittest.TestCase):
    def check(self, topic, question, expected, *fragments):
        calc = tutor.calculate(topic, question)
        self.assertIsNotNone(calc, question)
        self.assertEqual(calc["result"], expected)
        self.assertTrue(calc["conclusion"].strip())
        for text in fragments:
            self.assertIn(text, calc["steps"] + calc["check"] + calc["conclusion"])
        return calc["conclusion"]

    def test_conditional_deaths(self):
        self.check(
            "udd",
            "年死亡概率24%，已活至x+0.25岁，x+0.75岁前死亡概率？",
            "0.1277",
            "0.94",
            "0.82",
            r"\frac{6}{47}",
            "生存人数线性减少",
            "累计死亡人数线性增加",
        )
        self.check("udd", "年死亡率为0.2，x+0.4岁到x+0.6岁死亡的条件概率？保留五位", "0.04348")
        self.check("udd", "年度死亡概率36%，半年生存概率是多少？", "0.8200")

    def test_timing_and_longer_terms(self):
        self.check(
            "term",
            "两年期死亡险，保额1000元，死亡年度末给付，v=0.95，死亡概率分别为0.1和0.2。",
            "257.45",
            "95",
            "162.45",
            "倒推",
        )
        self.check("term", "3年期死亡险，保额200元，死亡年末付，v=0.9，死亡率0、0、100%", "145.80")
        self.check(
            "dueann",
            "三年期期初生存年金，每次生存给付1元，v为0.96，条件生存概率分别为0.9和0.8",
            "2.527552",
            "0.663552",
            "时刻 0 至 2（第 1 至第 3 个保单年度初）",
        )
        self.check("dueann", "4年期期初年金，每期给付3元，v=0.5，生存概率1、1、1", "5.625000")

    def test_premiums(self):
        self.check(
            "annualpremium",
            "终身保额1000元，年初缴费，死亡年末付，年利率5%，各年死亡率3%",
            "28.57",
            "0.375",
            "13.125",
            "30",
            "当年期望死亡给付",
            "只有死亡给付需要按死亡概率加权",
        )
        self.check("annualpremium", "终身保额5000元，每年年初交费，年末赔付，年利率4%，各年死亡概率为2%", "96.15")
        self.check(
            "initial",
            "给付现值850元，固定费用现值70元，年金因子5，首期佣金为毛保费的20%，续期为5%",
            "200.00",
            "5G",
            "1000",
            r"首期佣金率为 $20\%$",
            r"各续期佣金率均为 $5\%$",
        )
        self.check("initial", "毛保费？给付现值360，固定费用现值0，年金因子4，首期佣金10%，续期佣金10%", "100.00")

    def test_reserves(self):
        self.check(
            "hatten",
            "折现因子0.95，死亡概率0.2，年末给付1000元，年末准备金200元，条件方差2500元²",
            "94221.00",
            "92416",
            "1805",
            "二阶矩",
        )
        self.check("hatten", "v=0.8，死亡概率25%，年末给付500，年末准备金500，条件方差100", "48.00")
        self.check(
            "inferq", "年初准备金300，保费20，年利率5%，死亡年末给付1120，年末准备金320", "0.0200", "年末赔付前", "336"
        )
        self.check("inferq", "年初准备金10，保费20，年利率0%，死亡年末给付60，年末准备金0", "0.5000")
        self.check(
            "thiele",
            "准备金300元，死亡即付1200元，利息力0.04，死亡力0.02，连续保费率每年8元，求变化率",
            "2.00",
            "上升",
            "b-V=900",
            "合计 $20$ 元/年，大于死亡风险净成本 $18$ 元/年",
        )
        self.check(
            "thiele",
            "准备金200，死亡即付900，利息力0.03，死亡力0.04，保费率5，求变化率",
            "-17.00",
            "小于死亡风险净成本",
            "下降",
        )
        self.check(
            "thiele",
            "准备金300，死亡即付1200，利息力0.04，死亡力0.02，保费率6，求变化率",
            "0.00",
            "等于死亡风险净成本",
            "瞬时不变",
        )

    def test_unsupported_and_ambiguous(self):
        q = "两年期定期死亡险，保额1000元，死亡年末付，v=0.95，死亡概率0.1和0.2"
        for topic, text in [
            ("term", q + "。先只给提示"),
            ("term", q + "，另给付50元"),
            ("term", q + "，v=0.8"),
            ("term", q.replace("年末付", "即付")),
            ("term", q.replace("0.1和", "")),
            ("term", q.replace("0.2", "120%")),
            ("term", q.replace("1000", "-1000")),
            ("term", q.replace("1000元", "1000万元")),
            ("dueann", q),
            ("initial", "年金因子1，给付现值100，固定费用现值0，首期佣金100%，续期佣金0%，求毛保费"),
            ("inferq", "年初准备金10，净保费20，年利率5%，死亡年末给付100，年末准备金100"),
            ("inferq", "年初准备金10，净保费20，年利率5%，死亡年末给付100，年末准备金80"),
            ("udd", "年死亡概率0.1，x+0.9岁到x+1.1岁的死亡概率"),
            ("udd", "半年生存概率是多少？"),
            ("unknown", q),
        ]:
            with self.subTest(topic=topic, text=text):
                self.assertIsNone(tutor.calculate(topic, text))

    def test_conclusions_follow_parameters_before_rounding(self):
        for topic, text, result, fact in (
            ("udd", "年死亡率0.2，x+0.4岁到x+0.6岁死亡的条件概率？", "0.0435", "分母为 $0.92$"),
            ("term", "3年期死亡险，保额200元，死亡年末付，v=0.9，死亡率0、0、100%", "145.80", "$q_x=0$"),
            ("dueann", "4年期期初年金，每期给付3元，v=0.5，生存概率1、1、0.5", "5.437500", "累计生存概率为 $0.5$"),
            (
                "annualpremium",
                "终身保额5000元，年初缴费，年末赔付，年利率4%，各年死亡概率为2%",
                "96.15",
                r"P=Svq=\frac{Sq}{1+i}=\frac{1250}{13}",
            ),
            ("initial", "毛保费？给付现值360，固定费用现值0，年金因子4，首期佣金10%，续期佣金10%", "100.00", "$3.6$"),
            ("hatten", "v=0.8，死亡概率25%，年末给付500，年末准备金500，条件方差100", "48.00", "0+48=48"),
            ("inferq", "年初准备金10，保费20，年利率0%，死亡年末给付60，年末准备金0", "0.5000", r"q=\frac{30}{60}"),
            ("thiele", "准备金300，死亡即付1200，利息力0.04，死亡力0.02，保费率5.999，求变化率", "0.00", "下降"),
        ):
            with self.subTest(topic=topic):
                self.assertIn(fact, self.check(topic, text, result))

    def test_reject_mismatch_before_rounding(self):
        with self.assertRaises(ArithmeticError):
            tutor.verified(1, 1, Fraction(10001, 10000), "", "", conclusion="不应发布")
        self.assertEqual(tutor.display(Fraction("1.005"), "元", "", "", 2, "")["result"], "1.01")
