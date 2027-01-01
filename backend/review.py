"""Review verdicts, text checks and deterministic course explanations."""

import json
import re

from .calculator import NUMBER, number
from .course import HINT, chapters, mentions


OMIT = {
    "udd": r"死亡(?:人数|数|比例|在一年内按人数)?(?:随时间|逐渐|线性|逐年)*(?:减少|下降|递减)",
    "term": r"逐年后移|(?:第一年|首年|第一个保单年度)[^，。]{0,22}(?:活过|生存至|活到|生存到)(?:这一年|当年末|年末|首年末|第一年末)",
    "annualpremium": (
        r"等额死亡率|贴现后的死亡与生存比例|与死亡给付相等|(?:两者|二者|保费积累值)(?:都|均|也)?按死亡概率加权"
        r"|(?:保费|年金|给付现值)[^，。]{0,18}(?:取决于|相除|约去|抵消|比值求)|保费(?:便|就)?(?:等于|为)"
    ),
    "initial": r"佣金(?:比例|率)随.{0,12}(?:增加|提高|上升|下降|递减)|按实际续期次数|因子(?:就是|等于)实际(?:缴费|续期)次数",
    "hatten": (
        r"死亡(?:事件)?(?:均|都|只)?发生[在于](?:本|当|该)?年(?:度)?末|死亡时点(?:固定在|为|是)年末"
        r"|准备金(?:本身|自身)?(?:仍有|存在|的|会)?(?:随机)?(?:波动|不确定性|方差)"
    ),
    "thiele": (
        r"(?:准备金|变化率|导数)(?:的)?(?:在此刻|此时|此刻|当前|瞬时|将|会|正在|因此|总体|净|处于|呈|为)*"
        r"(?:上升|下降|为正|为负|持平|不变|增加|减少|[大小等]于零)"
        r"|(?:利息|保费|风险成本|死亡成本|风险项|净成本|减少|增加)[^，。；]{0,16}"
        r"(?:大于|小于|高于|低于|超过|超出|多于|少于|等于)(?:了)?(?:利息|保费|死亡|风险|收入|支出|两者之和)"
    ),
}

# Extract only claims actually made, including claims in prose. The server checks the
# normalized relation even when the reviewer votes to pass the answer.
RELATIONS = {
    "timing": (
        "若把死亡密度写作生存函数对时间的导数乘一个符号，提取该符号为字符串 +1 或 -1。"
        "文字称其为生存概率的导数且没有取负也算 +1。",
        "-1",
        "生存概率 S(t) 随死亡而减少。死亡密度 f(t)=μ(t)S(t)=−S′(t)，积分为起点生存率减终点生存率。",
    ),
    "pure": (
        "若对非零定额纯生存给付一般性断言二阶矩等于均值平方的全部概率取值，"
        "按升序提取为字符串 0、1、0,1 或 none。仅在题设开区间内否定相等时不提取。",
        "0,1",
        "令 A=Bvⁿ，I 为生存指示量。给付现值 AI 的均值为 Ap，二阶矩为 A²p，方差为 A²p(1−p)。"
        "仅均值用一次折现因子，方差和二阶矩都要平方。A 非零时，二阶矩和均值平方仅在 p=0 或 1 时相等。",
    ),
    "risk": (
        "若说明一般情形下计算实际年度损失值需要哪些输入，含死亡指示量或等价事件写 indicator，"
        "声称只需分布参数、风险净额与折现信息写 parameters。只谈方差或分布时不提取。",
        "indicator",
        "风险净额在年末比较。折回年初的年度损失 vR(I−q) 的实现值通常还需知道死亡指示量 I；方差 v²R²q(1−q) 不依赖观察到的 I。",
    ),
}


def review_feedback(raw, topic=None):
    verdict = json.loads(raw)
    relation = RELATIONS.get(topic)
    fields = {"passed", "feedback", "claim"} if relation else {"passed", "feedback"}
    if not isinstance(verdict, dict) or set(verdict) != fields:
        raise ValueError("Invalid review")
    passed, feedback = verdict["passed"], verdict["feedback"]
    if type(passed) is not bool or not isinstance(feedback, str) or len(feedback) > 500:
        raise ValueError("Invalid verdict")
    if (passed and feedback.strip()) or (not passed and not feedback.strip()):
        raise ValueError("Inconsistent verdict")
    if relation and verdict["claim"] is not None:
        if not isinstance(verdict["claim"], str):
            raise ValueError("Invalid claim")
        if verdict["claim"] != relation[1]:
            return (feedback.strip() + "\n" + relation[2]).strip()
    return feedback.strip()


ANNUITY_TIMING = (
    "从签单起，时刻从 0 起算，保单年度从 1 起算。第 j 个保单年度初为时刻 j−1，"
    "年度末为时刻 j。列出给付日期时用“时刻”标明经过的年数，不能把时刻编号直接当作年度编号。"
)
SURVIVAL_PV = (
    "区分给付现值和期望现值。令 I 为生存至给付时点 n 的指示量，p 为生存概率。"
    "给付现值为 BvⁿI，若已知生存则为 Bvⁿ；从签单时看，Bvⁿp 必须称为期望现值，不能说是已生存时的现值。"
)


def prose_feedback(topic, draft):
    # Backstop explicit contradictions even if the auditor omitted the claim.
    text = re.sub(r"[\s$]", "", re.sub(r"“[^”]*”|「[^」]*」", "", draft))
    if topic in ("pure", "dueann", "immediate"):
        for clause in re.split(r"[。！？；]", text):
            if re.search(r"(?:生存至|活到)[^，]{1,16}[，则时]", clause) and re.search(
                r"(?<!期望)(?<!预期)(?<!精算)现值(?:为|是|等于|=)[^，]{0,30}v\^[^，]{1,18}p(?![a-z])", clause
            ):
                return SURVIVAL_PV
    if topic == "pure" and re.search(r"方差|二阶矩|\\(?:operatorname|mathrm)\{Var\}", text):
        for clause in re.split(r"[。！？；]", text):
            once = re.search(r"折现(?:因子)?(?:各|只|仅)(?:计入|乘|用)一次", clause)
            if once:
                scope = re.findall(r"期望现值|现值期望|均值|一阶矩|方差|二阶矩", clause[: once.start()])
                if not scope or scope[-1] in ("方差", "二阶矩"):
                    return RELATIONS[topic][2]
    if re.search(r"第[0零〇](?:(?:至|到|[-~～—–])第?(?:\d+|[一二三四五六七八九十]+|n[-−]1))?个?(?:保单)?年", text):
        return ANNUITY_TIMING
    for timepoint, year, edge in re.findall(
        r"时[刻点](\d{1,4})(?:即为|对应|为|是|即|[（(=])第(\d{1,4})个?(?:保单)?年度?(初|末|开始|结束)", text
    ):
        if int(year) != int(timepoint) + (edge in ("初", "开始")):
            return ANNUITY_TIMING
    if topic == "immediate":
        for clause in re.split(r"[。！？；]", text):
            for target, action in re.findall(
                r"(?:改为|改成|改作|改至|转为|换成)(期[初末])付?[^。；]{0,14}?"
                r"(删去|去掉|减去|移除|补入|补上|加入|增加|加上)(?:了)?(?:时刻|时点)?[0零](?!\d)",
                clause,
            ):
                if (target == "期初") != (action in ("补入", "补上", "加入", "增加", "加上")):
                    return "改付方向与零时点现金流矛盾。按卡片 timeline 逐笔核对新增和删去的给付，再写新减旧。"
    if topic == "timing" and re.search(
        r"(?:被积函数|死亡密度|死亡概率密度)(?:即|就是|等于|化为|为|是)生存(?:函数|概率|率)的导数(?!的负|取负|再取|乘)"
        r"|(?<![-−])f\(t\)=S['′]\(t\)(?=[，。；,.;]|$)",
        text,
    ):
        return RELATIONS[topic][2]
    if (
        topic == "pure"
        and re.search("二阶矩|均值平方|期望的平方", text)
        and re.search(r"(?<!非)仅当p=[01]时(?:二者|两者)?才?相等", text)
        and not re.search(r"(?:已知|限定|假设|若|当|在)(?:0<p|p>0|p<1|p为正)", text)
    ):
        return RELATIONS[topic][2]
    if topic == "risk" and re.search(
        r"(?:年度|实际)(?:随机)?损失(?:或方差)?(?:值)?只需(?:知道)?风险净额[、和与](?:死亡率|死亡概率)[、和与]折现率[，。；]",
        text,
    ):
        return RELATIONS[topic][2]
    return ""


SWITCH = re.compile(r"(期[初末])(?:付|给付|支付)?(?:改[为成作至]?|转[为成]|换成)(期[初末])")


def payment_change(card, question):
    if card["id"] not in ("immediate", "dueann") or re.search("终身|变额|递增|递减|分次|月付", question):
        return None
    switches = SWITCH.findall(re.sub(r"\s+", "", question))
    if len(switches) != 1:
        return None
    old, new = switches[0]
    direction = card["_offsets"][old] - card["_offsets"][new]
    if not direction:
        return None
    add, remove = ("0", "n") if direction > 0 else ("n", "0")
    delta = "1-{}_nE_x" if direction > 0 else "{}_nE_x-1"
    return (
        add,
        remove,
        f"等额定期年金由{old}改为{new}，新增时刻 ${add}$ 的给付，"
        f"删去时刻 ${remove}$ 的给付。每期 $B$ 元，签单时期望现值新减旧为 $B({delta})$。"
        "其中 ${}_nE_x=v^n{}_np_x$。",
    )


def remaining_payments(card, question):
    """Only extract explicit term and valuation time for level annual premiums in advance."""
    if (
        card["id"] != "limited"
        or not re.search(r"年初|期初", question)
        or re.search("分次|月缴|季缴|已收|收取后", question)
    ):
        return None
    terms = re.findall(r"(?:限缴|前)\s*(\d{1,3})\s*年", question)
    times = re.findall(r"时刻\s*(\d{1,3})(?![\d.、])", question)
    if len(terms) != 1 or not times or len(set(times)) != 1 or not int(terms[0]):
        return None
    return max(int(terms[0]) - int(times[0]), 0)


def rule_feedback(card, question, draft):
    """Check explicit assertions, not quoted counterexamples or a student's question."""
    text = re.sub(r"[\s$]", "", re.sub(r"“[^”]*”|「[^」]*」", "", draft))
    text = re.sub(r"元\^\{?2\}?", "元²", text)
    remaining = remaining_payments(card, question)
    if remaining is not None:
        if not remaining and re.search("尚未收当期保费|当期仍[需应]缴费|本期保费确定收取", text):
            return card["boundary"]
        if remaining and re.search("当期保费(?:也|还)?(?:需要|须)生存加权|当期还要折现一年", text):
            return card["boundary"]
    change = payment_change(card, question)
    if change and len(SWITCH.findall(text)) <= 1:
        add, remove, explanation = change
        for verb, point in re.findall(
            r"(?<!不)(新增|补入|补上|加入|删去|去掉|移除)(?:了)?(?:时刻|时点)([0零n]|\d+)(?!\d)", text
        ):
            expected = add if verb in ("新增", "补入", "补上", "加入") else remove
            if (point in ("0", "零")) != (expected == "0"):
                return explanation
    for name, unit in card["_units"].items():
        if name not in text or (name in ("方差", "标准差") and card["chapter"] == 1):
            continue
        for actual in re.findall(
            re.escape(name) + r"(?:的)?(?:单位(?:为|是)?|以)(元平方|元²|元/年|元/期|元|年⁻¹|人年|无量纲)(?![²/每平])",
            text,
        ):
            if unit.startswith("概率"):
                unit = "无量纲"
            if actual.replace("元平方", "元²") != unit:
                return f"核对量纲，{name}按{unit}计。区分金额、每期金额、变化率和方差。"
    if card["id"] in ("limited", "policy", "reserve") and re.search(
        r"(?:B(?:_\{?[^，。]{1,12}\}?)?(?:是|表示|为)|准备金等于)(?:在[^，。]{0,12})?"
        r"(?:未来|剩余)给付(?:在时刻[^，。期望]{1,10})?的?现值(?!期望)",
        text,
    ):
        return "前瞻准备金取在保条件下的期望。给付项必须称为剩余给付的条件期望现值。"
    if card["id"] == "pooling":
        for clause in re.split("[。；]", text):
            if (
                "同分布" in clause
                and re.search(r"(?:故|因此|即可|推出|所以|就).{0,80}(?:协方差|Cov|相关系数)", clause)
                and not re.search("不能|不可|由相关|根据相关|已知相关|题给|题设|两两不相关|独立", clause)
            ):
                return "同分布只保证边际分布相同，不能推出两两相关系数。写出不同保单的相关条件，区分对角项和非对角项。"
    if card["id"] == "initial" and re.search(r"年金(?:现值)?因子(?:就是|表示|是|为)后续各期保费折现", text):
        return "年金因子是单位保费流按在保条件加权的期望现值，不等于实际保费现值总额。"
    if card["id"] == "proportional" and re.search(
        r"以上均为每期毛保费|必须(?:按|为|是)?期初缴费|若.{0,6}另有所指.{0,8}不能直接判断", text
    ):
        return card["boundary"] + "只有 G 表示每期毛保费，不能混称所有量。"
    if (
        card["id"] == "limited"
        and re.search(r"缴费已结束|未来已无保费|剩余缴费期数为零", text)
        and re.search(r"尚未收当期保费|当期仍[需应]缴费", text)
    ):
        return card["boundary"]
    if card["id"] == "pooling" and re.search(r"区间(?:是|为).{0,12}平均损失", draft):
        return "平均损失是随机变量，区分标准差和方差。"
    if re.search("不代算|不要代入数字|不代入数值", question) and re.search(r"\d+(?:\\cdot|×|\*)[A-Za-z]+=\d+", text):
        return "学生要求不代算，仅说明系数为零、右侧为正等条件及其含义。"
    return ""


def fixed_reasoning(card, question):
    """Derive only what the stated inputs determine. Keep these facts out of rewrites."""
    if HINT.search(question):
        return ""
    topic = card["id"]
    text = re.sub(r"\s+", "", question).replace("％", "%")
    if topic == "pooling" and "相关系数" in text and "平均" in text and "方差" in text:
        return (
            r"设 $N\ge2$ 张保单的损失方差均为 $\sigma^2>0$，不同保单的两两相关系数均为 $\rho$。"
            r"只有在 $i\ne j$ 时用 $\mathrm{Cov}(L_i,L_j)=\rho\sigma^2$，这取决于相关系数，不能仅从同分布推出。"
            "\n"
            r"总损失方差包含 $N$ 个对角项和 $N(N-1)$ 个有序非对角项。除以 $N^2$ 得"
            r" $\mathrm{Var}(\bar L)=\sigma^2[1+(N-1)\rho]/N$。"
        )
    if (
        topic == "risk"
        and "风险净额" in text
        and "年末" in text
        and not re.search("另有|生存给付|退保|红利|即付", text)
    ):
        benefits = re.findall(r"(?:身故|死亡)(?:时在|在)?年末给付(" + NUMBER + r")元", text)
        reserves = re.findall(r"生存者年末准备金(?:为)?(" + NUMBER + r")元", text)
        if len(benefits) == len(reserves) == 1 and "%" not in benefits[0] + reserves[0]:
            b, reserve = number(benefits[0]), number(reserves[0])
            sign = "小于" if b < reserve else "大于" if b > reserve else "等于"
            result = "为负" if b < reserve else "为正" if b > reserve else "为零"
            return (
                f"本题年末死亡给付{sign}生存准备金，故年末风险净额 $R=b-V_{{h+1}}$ {result}，单位元。"
                "\n"
                r"年度随机损失 $\Lambda_h=vR(I-q)$ 的方差为 $v^2R^2q(1-q)$，单位元²。"
                "因风险净额被平方且死亡概率在零与一之间，方差总是非负的。"
            )
    if topic != "timing" or not all(
        re.search(pattern, text) for pattern in ("(?:两|2)年定期", "死亡力分年恒定", "(?:身故|死亡)即付固定保额")
    ):
        return ""
    rates = re.findall(r"利息力(?:为)?(" + NUMBER + r"|零)(?=[，,。；;])", text)
    paths = re.findall(r"([甲乙])先(" + NUMBER + r")后(" + NUMBER + r")(?=[，,。；;])", text)
    if len(rates) != 1 or len(paths) != 2 or {x[0] for x in paths} != {"甲", "乙"} or "另有" in text:
        return ""
    segments = {label: (number(x), number(y)) for label, x, y in paths}
    a, b = segments["甲"], segments["乙"]
    if sum(a) != sum(b):
        return ""
    same = r"两年的累计死亡力相等，由 $S(t)=\exp(-\int_0^t\mu_{x+s}\,ds)$ 得两组满期生存概率相等。"
    if not number(rates[0]):
        return same + r"利息力为零，固定保额 $B$ 的给付期望现值均为 $B[1-S(2)]$，与死亡先后无关。"
    if a == b:
        return same + "两段死亡力分别相同，给付期望现值也相同。"
    early, late = ("甲", "乙") if a[0] > b[0] else ("乙", "甲")
    return (
        same + f"在 $0<t<2$ 内，{early}组累计死亡力严格高于{late}组，故{early}组生存概率更低。"
        "\n"
        r"对单位身故即付，分部积分得 $1-e^{-2\delta}S(2)-\delta\int_0^2e^{-\delta t}S(t)\,dt$。"
        f"利息力为正，{early}组给付更早，给付期望现值严格大于{late}组。"
    )


def course_steps(card, question):
    """Only use a direct link named in this turn. Never import a linked example."""
    if HINT.search(question):
        return ""
    requested = chapters(question) - {card["chapter"]}
    for link in sorted(card["_links"], key=lambda c: not mentions(c, question)):
        if link["chapter"] == card["chapter"]:
            continue
        if requested and link["chapter"] not in requested:
            continue
        if link["chapter"] not in requested and link["title"] not in question:
            continue
        if (
            link["chapter"] in requested
            and not mentions(link, question)
            and any(c["chapter"] == link["chapter"] and mentions(c, question) for c in card["_links"])
        ):
            continue
        steps = card["_derivations"].get(link["id"])
        if steps:
            return f"**课程推导 · 第{card['chapter']}章与第{link['chapter']}章**\n" + "\n".join(
                f"{i}. {s}" for i, s in enumerate(steps, 1)
            )
    return ""


def course_fallback(card, question):
    if HINT.search(question):
        names = "、".join(v["name"] for v in card["variables"][:3])
        return f"**知识卡提示**　先在题目中标出「{card['title']}」涉及的量，如{names}。哪一项是已知条件，哪一项是要求的量？"
    change = payment_change(card, question)
    if change:
        return "**课程推导**　" + change[2] + "\n" + card["boundary"] + "。"
    remaining = remaining_payments(card, question)
    if remaining is not None:
        fact = (
            "当期已确定收取，其后各期才按生存概率加权。"
            if remaining
            else "当期和后续均无保费可扣，准备金等于剩余给付的条件期望现值。"
        )
        return (
            "**课程推导**　在时刻 $k$ 在保且当期缴费前，若期初共缴 $h$ 年，最多还缴"
            r" $\max(h-k,0)$ 笔。" + fact + "保障是否结束要另看保险期限。"
        )
    if card["id"] == "timing" and "instant" in card["_derivations"] and "给付" in question and "死亡力" in question:
        return "**课程推导**\n" + "\n".join(card["_derivations"]["instant"])
    detail = card["proof"].split("\n\n")[0]
    if card["id"] == "initial" and "不代算" in question:
        return (
            "**课程推导**　令 $a$ 为期初缴费因子，每元毛保费扣佣后的有效因子为"
            r" $D=(1-\beta_0)+(a-1)(1-\beta_r)$。收支平衡要求 $DG=B+F$。"
            "若只有首期且佣金耗尽该期收入，则有效因子为零。给付与固定费用合计为正时无有限解。"
        )
    return (
        f"**知识卡推导 · {card['title']}**\n{card['idea']}\n"
        f"**适用条件**　{card['condition']}。\n$${card['formula']}$$\n{detail}\n"
        f"**边界**　{card['boundary']}。请按题设核对条件，本段未代算具体数值。"
    )
