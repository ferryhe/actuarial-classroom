const CARDS = [
  {
    "id": "survival",
    "title": "生存函数",
    "aliases": [
      "生存分布",
      "生存函数",
      "新生儿寿命",
      "寿命分布",
      "survival function",
      "survivor function",
      "lifetime",
      "s(t)",
      "F_X(t)",
      "f_X(t)"
    ],
    "needs": [],
    "idea": "从出生时起计时，用非负连续随机变量 $X$ 表示寿命。假想同时跟踪一批新生儿，生存函数 $s(t)$ 给出预计能活过年龄 $t$ 的比例。随着年龄增长，这个比例只会下降或保持不变。",
    "formula": "s(t)=P(X>t)=1-F_X(t)=\\int_t^\\infty f_X(u)\\,du,\\quad t\\ge 0",
    "proof": "事件 $X>t$ 与 $X\\le t$ 互补。把密度曲线在 $t$ 右侧的面积相加，正好得到活过 $t$ 的概率。",
    "example": "设 $F_X(60)=0.08$，$F_X(70)=0.18$，则 $s(60)=0.92$，$s(70)=0.82$。从出生看，死于这十年间的概率为 $0.92-0.82=0.10$。",
    "pitfall": "小写 $s(t)$ 表示生存概率。大写 $S(0)=X-\\lfloor X\\rfloor$ 表示寿命的小数部分，单位为年。",
    "ask": "若只知道 $s(60)=s(61)=0.91$，能判断这两个生日之间的生存函数吗？",
    "answer": "能。生存函数单调不增，所以对任意 $60\\le t\\le61$ 都有 $0.91\\ge s(t)\\ge0.91$。这段时间内死亡的概率为零。"
  },
  {
    "id": "force",
    "title": "死亡力与累计死亡力",
    "aliases": [
      "死亡力",
      "风险率",
      "瞬时死亡率",
      "累计死亡力",
      "累积风险",
      "force of mortality",
      "hazard rate",
      "cumulative hazard",
      "μ(t)",
      "mu(t)",
      "\\mu(t)"
    ],
    "needs": [
      "survival"
    ],
    "idea": "在已经活到 $t$ 岁的人群中，观察接下来极短一段时间的死亡风险。死亡力衡量单位时间的瞬时风险，单位通常是每年。只要生存函数为正，就能沿年龄累加死亡力，再还原成生存概率。",
    "formula": "\\begin{aligned}\\mu(t)&=\\frac{f_X(t)}{s(t)}=-\\frac{d}{dt}\\ln s(t)\\\\s(t)&=\\exp\\!\\left(-\\int_0^t\\mu(u)\\,du\\right)\\end{aligned}",
    "proof": "在密度连续处，条件死亡概率 $[s(t)-s(t+h)]/s(t)$ 除以 $h$，令 $h\\downarrow0$ 得 $-s'(t)/s(t)$。对对数导数积分并代入 $s(0)=1$ 即得第二式。",
    "example": "设前两年死亡力为每年 $0.01$，第三年为每年 $0.04$。累计死亡力为 $2\\times0.01+0.04=0.06$，故 $s(3)=e^{-0.06}\\approx0.9418$。",
    "pitfall": "死亡力可以大于 $1$。只有当 $h$ 很小且死亡力在附近连续时，才适合用 $\\mu(t)h$ 近似随后 $h$ 年内的条件死亡概率。",
    "ask": "若两个模型在前十年的累计死亡力相等，两者的五年生存概率也必然相等吗？",
    "answer": "未必。把累计死亡力 $0.1$ 全部放在前五年或后五年，十年生存概率都是 $e^{-0.1}$，五年生存概率却分别为 $e^{-0.1}$ 和 $1$。"
  },
  {
    "id": "moments",
    "title": "完整寿命与整年寿命的矩",
    "aliases": [
      "整年寿命",
      "期望寿命",
      "完整寿命",
      "生存整年数",
      "一阶矩",
      "二阶矩",
      "尾积分",
      "尾和",
      "complete expectation of life",
      "curtate lifetime",
      "moments",
      "K(0)",
      "S(0)",
      "e_0",
      "\\overset{\\circ}{e}_0"
    ],
    "needs": [
      "survival"
    ],
    "idea": "寿命按连续时间记录时，每活过一小段就增加相应时长。若只数过了几次生日，整年寿命 $K(0)=\\lfloor X\\rfloor$ 每逢生日才增加一岁。前者计算生存曲线下的面积，后者累加每个正整数年龄的生存概率。",
    "formula": "\\begin{aligned}\\overset{\\circ}{e}_0&=E[X]=\\int_0^\\infty s(t)\\,dt\\\\e_0&=E[K(0)]=\\sum_{n=1}^\\infty s(n)\\\\E[X^2]&=\\int_0^\\infty 2t\\,s(t)\\,dt\\\\E[K(0)^2]&=\\sum_{n=1}^\\infty(2n-1)s(n)\\end{aligned}",
    "proof": "把 $X^2$ 写成 $\\int_0^X2t\\,dt$，把 $K(0)^2$ 写成 $\\sum_{n=1}^{K(0)}(2n-1)$，再分别取期望。由寿命连续性，$P(K(0)\\ge n)=s(n)$。将权重都换成 $1$ 就得到一阶矩。",
    "example": "若 $X$ 在 $(0,4)$ 上均匀分布，则 $E[X]=2$，$e_0=0.75+0.5+0.25=1.5$，$E[K(0)^2]=0.75+3\\times0.5+5\\times0.25=3.5$，故整年寿命方差为 $3.5-1.5^2=1.25$。",
    "pitfall": "整年寿命的求和从 $n=1$ 开始。从零开始会多计 $s(0)=1$。先取期望再取整通常也会改变答案。",
    "ask": "只要寿命连续且期望有限，完整寿命的期望就一定比整年寿命的期望多半年吗？",
    "answer": "差值是 $E[S(0)]$。例如 $X$ 在 $(0,0.4)$ 上均匀分布时，整年寿命恒为零，差值只有 $0.2$ 年。"
  },
  {
    "id": "laws",
    "title": "四种死亡力模型",
    "aliases": [
      "死亡律",
      "死亡力模型",
      "德莫弗",
      "冈珀茨",
      "梅克汉姆",
      "威布尔",
      "mortality laws",
      "De Moivre",
      "Gompertz",
      "Makeham",
      "Weibull",
      "BC^t",
      "kt^n"
    ],
    "needs": [
      "force"
    ],
    "idea": "比较死亡律时，可以先问寿命有无固定上限，再看死亡力随年龄如何变化。德莫弗模型给出最高年龄，冈珀茨模型按固定倍数变化，梅克汉姆模型在其上增加常数项，威布尔模型采用年龄的幂函数。",
    "formula": "\\mu(t)=\\begin{cases}1/(w-t)&\\text{De Moivre},\\quad 0\\le t<w\\\\BC^t&\\text{Gompertz}\\\\A+BC^t&\\text{Makeham}\\\\kt^n&\\text{Weibull}\\end{cases}",
    "proof": "本例取 $w>0$，冈珀茨模型取 $B>0,C\\ge1$，梅克汉姆模型取 $B>0,C>1,A\\ge-B$，威布尔模型取 $k,n>0$。例如对 $kt^n$ 积分可得 $s(t)=\\exp[-kt^{n+1}/(n+1)]$。",
    "example": "若 $k=0.0002,n=1$，则 $\\mu(50)=0.0002\\times50=0.01$，而 $s(50)=\\exp(-0.0002\\times50^2/2)=e^{-0.25}\\approx0.7788$。",
    "pitfall": "威布尔模型在这里用 $n$ 表示死亡力的幂次，生存函数指数内的年龄幂次为 $n+1$。对照其他教材时先对齐参数。",
    "ask": "冈珀茨模型中令 $C=1$，会得到哪种寿命分布？",
    "answer": "此时 $\\mu(t)=B$，所以 $s(t)=e^{-Bt}$。寿命服从参数为 $B$ 的指数分布。"
  },
  {
    "id": "conditional",
    "title": "余寿的条件分布",
    "aliases": [
      "未来生存时间",
      "余寿",
      "条件生存概率",
      "分数余寿",
      "整年余寿",
      "future lifetime",
      "conditional survival",
      "curtate future lifetime",
      "T(x)",
      "K(x)",
      "S(x)",
      "μ_x(t)",
      "tpx",
      "tqx",
      "p_x",
      "q_x",
      "{}_tp_x",
      "{}_tq_x"
    ],
    "needs": [
      "survival",
      "force"
    ],
    "idea": "已知某人活过 $x$ 岁，且没有额外信息。把计时起点移到这个生日，未来还能活多久就用 $T(x)$ 表示。计算再活 $t$ 年的概率时，只在已活到 $x$ 岁的人中比较，所以必须满足 $s(x)>0$。",
    "formula": "\\begin{aligned}{}_tp_x&=P(T(x)>t)=\\frac{s(x+t)}{s(x)}\\\\{}_tq_x&=1-{}_tp_x\\\\f_{T(x)}(t)&=\\frac{f_X(x+t)}{s(x)},\\quad \\mu_x(t)=\\mu(x+t)\\end{aligned}",
    "proof": "在 $X>x$ 的条件下，$T(x)=X-x$。事件 $X>x+t$ 包含于 $X>x$，据条件概率得到比值。对生存概率取负导数得到密度，再除以正的余寿生存概率得到死亡力。因此 $\\displaystyle {}_tp_x=\\exp\\!\\left(-\\int_x^{x+t}\\mu(u)\\,du\\right)$，$f_{T(x)}(t)={}_tp_x\\,\\mu(x+t)$。",
    "example": "若 $s(60)=0.92$，$s(70)=0.82$，则 $\\,{}_{10}p_{60}=0.82/0.92\\approx0.8913$，相应十年死亡概率为 $1-0.8913=0.1087$。",
    "pitfall": "$T(x)=K(x)+S(x)$，其中 $S(x)$ 是余寿不足一年的尾数。若还知道投保年龄或健康状态，按一般人群的 $s(t)$ 求比值可能失效。",
    "ask": "若 $s(t)=e^{-\\lambda t}$，只知道此人已经活到 $x$ 岁，会怎样改变他再活五年的概率？",
    "answer": "不会改变。代入可得 $\\,{}_5p_x=e^{-\\lambda(x+5)}/e^{-\\lambda x}=e^{-5\\lambda}$，与 $x$ 无关。这是指数分布的无记忆性。"
  },
  {
    "id": "deferred",
    "title": "延期死亡与生存链式法则",
    "aliases": [
      "延期死亡概率",
      "延迟死亡",
      "链式法则",
      "递延死亡",
      "分段生存",
      "乘法公式",
      "deferred mortality",
      "deferred death probability",
      "chain rule",
      "u|tqx",
      "u|t",
      "{}_{u|t}q_x",
      "{}_{u\\mid t}q_x"
    ],
    "needs": [
      "conditional"
    ],
    "idea": "把未来的时间轴划成等待期和观察期。要在观察期内死亡，先要活过等待期，再从新的到达年龄起计算死亡概率。若只有累计生存概率，也可以从等待期末的生存比例中减去观察期末的生存比例。",
    "formula": "\\begin{aligned}{}_{u+t}p_x&={}_up_x\\,{}_tp_{x+u}\\\\{}_{u\\mid t}q_x&=P(u<T(x)\\le u+t)\\\\&={}_up_x\\,{}_tq_{x+u}={}_up_x-{}_{u+t}p_x\\end{aligned}",
    "proof": "将 $s(x+u+t)/s(x)$ 拆成 $s(x+u)/s(x)$ 与 $s(x+u+t)/s(x+u)$ 的乘积，前提是 $s(x+u)>0$。用 $1-{}_tp_{x+u}$ 表示后段死亡概率即可。",
    "example": "若 $\\,{}_3p_{50}=0.97$，$\\,{}_2q_{53}=0.04$，则 $\\,{}_{3\\mid2}q_{50}=0.97\\times0.04=0.0388$。五年生存概率为 $0.97-0.0388=0.9312$。",
    "pitfall": "第二段从 $x+u$ 岁起算。直接用 $\\,{}_tq_x$ 会重复使用起始年龄。乘法来自条件概率，不要求两个时段相互独立。",
    "ask": "整年余寿恰好等于 $k$，对应怎样的延期死亡事件？",
    "answer": "已满 $k$ 年且未满 $k+1$ 年，所以在连续寿命下 $P(K(x)=k)={}_{k\\mid1}q_x={}_kp_xq_{x+k}$。"
  },
  {
    "id": "expectation",
    "title": "余寿的矩与递推",
    "aliases": [
      "平均余寿",
      "预期余寿",
      "整年余寿期望",
      "余寿的二阶矩",
      "期望递推",
      "年龄导数",
      "expectation of life",
      "curtate life expectancy",
      "recursion",
      "e_x",
      "e_{x+1}",
      "\\overset{\\circ}{e}_x"
    ],
    "needs": [
      "moments",
      "deferred"
    ],
    "idea": "在已经活到给定年龄的人群中，用余寿生存概率代替新生儿生存函数，即可求余寿的矩。若只关心整年，按能否活到下个生日拆分。活到的人先得到一年，再按下一年龄的整年余寿继续计算。",
    "formula": "\\begin{aligned}\\overset{\\circ}{e}_x&=\\int_0^\\infty {}_tp_x\\,dt\\\\e_x&=\\sum_{n=1}^\\infty {}_np_x=p_x(1+e_{x+1})\\\\E[T(x)^2]&=\\int_0^\\infty 2t\\,{}_tp_x\\,dt\\\\E[K(x)^2]&=\\sum_{n=1}^\\infty(2n-1){}_np_x\\end{aligned}",
    "proof": "将整年尾和的第一项 $p_x$ 单独取出。对 $n\\ge2$ 用链式法则写成 $\\,{}_np_x=p_x\\,{}_{n-1}p_{x+1}$，所有剩余项相加即为 $p_xe_{x+1}$。",
    "example": "若 $p_{80}=0.94$，$e_{81}=7.5$ 年，则 $e_{80}=0.94\\times(1+7.5)=7.99$ 年。没有活到下个生日的人贡献零个完整年。",
    "pitfall": "完整余寿要计算第一年内实际存活的时间，因此递推首项是 $\\int_0^1{}_tp_x\\,dt$。不能把整年递推里的 $e_x$ 直接换成 $\\overset{\\circ}{e}_x$。",
    "ask": "如果死亡力随年龄递增，同样长的未来 $t$ 年，起始年龄越大，生存概率如何变化？",
    "answer": "在可微处对 $s(x+t)/s(x)$ 求导，得 $\\partial_x({}_tp_x)={}_tp_x[\\mu(x)-\\mu(x+t)]\\le0$。因此固定期限的生存概率随起始年龄不增。"
  },
  {
    "id": "cohort",
    "title": "随机生存群与确定生存群",
    "aliases": [
      "随机生存群",
      "确定生存群",
      "期望生存人数",
      "期望死亡人数",
      "基数",
      "指示变量",
      "二项分布",
      "cohort",
      "deterministic cohort",
      "random survivorship group",
      "radix",
      "l_0",
      "l_x",
      "d_x",
      "{}_td_x",
      "\\mathcal L(x)",
      "正态近似",
      "子群体"
    ],
    "needs": [
      "conditional"
    ],
    "idea": "想象同时跟踪一批同龄新生儿。到达给定年龄时，实际存活人数随样本而变化。把每人还活着的概率相加得到期望人数，便可用一套确定的数字表示这批人随年龄递减的过程，允许出现小数。",
    "formula": "\\begin{aligned}\\mathcal L(x)&=\\sum_{i=1}^{l_0}I_{\\{X_i\\ge x\\}}\\\\l_x&=E[\\mathcal L(x)]=l_0s(x)\\\\{}_td_x&=l_x-l_{x+t}=l_x\\,{}_tq_x\\\\l_{x+1}&=l_x(1-q_x)\\end{aligned}",
    "proof": "在共同的连续寿命分布下，每个存活指示变量的期望都是 $s(x)$。期望可逐项相加。封闭生存群只因死亡减少，两时点的期望人数之差就是期间期望死亡人数。微分给出 $dl_x/dx=-l_x\\mu(x)$。积分可得 $\\displaystyle {}_nd_x=\\int_x^{x+n}l_y\\mu(y)\\,dy$。",
    "example": "基数为 $10000$，若 $s(65)=0.88$，$q_{65}=0.012$，则 $l_{65}=8800$，$d_{65}=8800\\times0.012=105.6$，$l_{66}=8694.4$。",
    "pitfall": "期望死亡人数可以是小数，实际人数只能为整数。同分布足以得到这里的均值公式，若要直接套用二项分布还需独立等条件。",
    "ask": "若同一生存群可能遭遇共同风险，个人边际生存概率保持不变，哪些结果仍然可靠？",
    "answer": "均值 $E[\\mathcal L(x)]=l_0s(x)$ 仍成立。方差会包含个体之间的协方差项，因而不能直接沿用独立时的方差 $l_0s(x)[1-s(x)]$。"
  },
  {
    "id": "table",
    "title": "生命表与生存人年",
    "aliases": [
      "生命表",
      "人年",
      "生存人年",
      "未来总生存人年",
      "暴露量",
      "life table",
      "person-years",
      "exposure",
      "L_x",
      "T_x",
      "Y_x",
      "{}_tL_x"
    ],
    "needs": [
      "cohort",
      "expectation"
    ],
    "idea": "把每个年龄上仍然活着的人数画成曲线。某段年龄内的曲线下面积等于这批人在该段贡献的生存人年。向后一直积到全体退出，再除以起始人数，就得到每人的完整平均余寿。",
    "formula": "\\begin{aligned}{}_tL_x&=\\int_0^t l_{x+u}\\,du=l_xE[\\min(T(x),t)]\\\\T_x&=\\int_0^\\infty l_{x+u}\\,du=l_x\\overset{\\circ}{e}_x\\\\T_x&=L_x+T_{x+1},\\quad L_x={}_1L_x\\end{aligned}",
    "proof": "当 $l_x>0$ 时，$l_{x+u}/l_x={}_up_x$。积分到 $t$ 得截断余寿的期望，积分到无穷得到完整平均余寿。把总面积在下一生日分开即得递推。进一步对 $T_{x+u}$ 积分可得 $Y_x=\\int_0^\\infty T_{x+u}\\,du$。",
    "example": "若 $l_{70}=800$，$L_{70}=790$ 人年，$T_{71}=10010$ 人年，则 $T_{70}=790+10010=10800$ 人年，$\\overset{\\circ}{e}_{70}=10800/800=13.5$ 年。",
    "pitfall": "$T(x)$ 是一个人的随机余寿，单位为年。$T_x$ 是从 $x$ 岁起整个生存群未来的总人年。只知道两个端点人数时，年内面积一般还不能确定。",
    "ask": "若把生命表基数翻倍，同时保留相同的生存概率，每人的平均余寿会怎样变化？",
    "answer": "$l_x$ 和 $T_x$ 都翻倍，故 $\\overset{\\circ}{e}_x=T_x/l_x$ 保持不变。"
  },
  {
    "id": "rate",
    "title": "中心死亡率与年内平均存活时间",
    "aliases": [
      "中心死亡率",
      "中央死亡率",
      "死亡者平均生存时间",
      "死亡者年内平均存活时间",
      "人年死亡率",
      "central death rate",
      "central rate of death",
      "fraction of year lived",
      "m_x",
      "{}_nm_x",
      "a(x)"
    ],
    "needs": [
      "table"
    ],
    "idea": "把区间死亡人数除以总生存人年，就得到每人年对应的死亡率。要从年初人数推算人年，需要知道中途死亡者平均贡献了多少时间。若该年存在死亡，用 $a(x)$ 表示这部分人年内平均活了多久。",
    "formula": "\\begin{aligned}{}_nm_x&=\\frac{{}_nd_x}{{}_nL_x}=\\frac{{}_nq_x}{\\int_0^n{}_tp_x\\,dt}\\\\a(x)&=E[T(x)\\mid T(x)<1]\\\\L_x&=l_{x+1}+a(x)d_x\\\\m_x&=\\frac{q_x}{1-[1-a(x)]q_x}\\end{aligned}",
    "proof": "活到下个生日的 $l_{x+1}$ 人各贡献一年，其余 $d_x$ 人平均各贡献 $a(x)$ 年。代入 $d_x=l_xq_x$ 与 $l_{x+1}=l_x(1-q_x)$，化简 $d_x/L_x$ 即可。",
    "example": "若 $l_x=1000$，$d_x=20$，$a(x)=0.4$，则 $L_x=980+20\\times0.4=988$ 人年，$m_x=20/988\\approx0.02024$ 每年，而 $q_x=20/1000=0.02$。",
    "pitfall": "$m_x$ 按人年计算，$q_x$ 按年初人数计算。若 $q_x=0$，则 $m_x=0$，但死亡者的条件均值 $a(x)$ 无定义。",
    "ask": "年初人数和非零死亡人数都不变，若死亡普遍推迟到年底，中心死亡率会怎样变化？",
    "answer": "死亡者贡献的人年增加，$L_x$ 增加，所以 $m_x=d_x/L_x$ 下降。一年死亡概率 $q_x=d_x/l_x$ 保持不变。"
  },
  {
    "id": "udd",
    "title": "年内死亡均匀分布（UDD）",
    "aliases": [
      "死亡均匀分布",
      "年内均匀",
      "分数年龄",
      "均匀死亡假设",
      "线性插值",
      "UDD",
      "uniform distribution of deaths",
      "linear interpolation",
      "tq_x",
      "tq_x/(1-rq_x)",
      "S(x)均匀"
    ],
    "needs": [
      "rate",
      "deferred"
    ],
    "idea": "整数年龄生命表给出一年内总共会死亡多少人。若假设这些死亡在年内均匀发生，则经过全年时间的几成，就发生全年死亡人数的几成。生存人数沿直线下降，留在群体里的人逐渐减少，只要全年有人死亡，死亡力就会上升。",
    "formula": "\\begin{aligned}l_{x+t}&=(1-t)l_x+t\\,l_{x+1}\\\\{}_tq_x&=tq_x,\\quad\\mu(x+t)=\\frac{q_x}{1-tq_x},\\quad t<1\\\\{}_tq_{x+r}&=\\frac{tq_x}{1-rq_x},\\quad 0\\le r\\le r+t\\le1\\end{aligned}",
    "proof": "线性插值给出 $l_{x+r}-l_{x+r+t}=td_x$，再除以仍存活的 $l_{x+r}=l_x(1-rq_x)>0$。取短时极限得到年内死亡力。若 $q_x>0$，年内死亡者平均存活半年，因此 $m_x=q_x/(1-q_x/2)$。",
    "example": "若 $p_x=0.64$，前半年生存概率为 $1-0.5\\times0.36=0.82$。已经活过半年的人，在后半年死亡的概率为 $0.18/0.82\\approx0.2195$。",
    "pitfall": "将时长直接乘以 $q_x$ 只适用于从整数年龄起算的同一年龄年。跨过生日应当分段，死亡力公式只用于 $0\\le t<1$。从 $x+r$ 起算还须满足 $1-rq_x>0$。",
    "ask": "从整数年龄出发，若以后每个年龄年都满足 UDD，知道整年余寿后还能进一步预测尾数吗？",
    "answer": "不能。对每个概率为正的 $K(x)=k$，都有 $P(S(x)\\le t\\mid K(x)=k)=t$，其中 $0\\le t\\le1$。所以 $S(x)$ 均匀且与 $K(x)$ 独立，期望有限时 $\\overset{\\circ}{e}_x=e_x+1/2$。二阶矩有限时，$\\operatorname{Var}(T(x))=\\operatorname{Var}(K(x))+1/12$。"
  },
  {
    "id": "cfm",
    "title": "年内常数死亡力（CFM）",
    "aliases": [
      "常数死亡力",
      "恒定死亡力",
      "常死亡力假设",
      "对数线性插值",
      "几何插值",
      "CFM",
      "constant force of mortality",
      "constant hazard",
      "log-linear interpolation",
      "p_x^t",
      "-ln p_x",
      "-\\ln p_x"
    ],
    "needs": [
      "force",
      "table",
      "deferred"
    ],
    "idea": "假设两个相邻生日之间的死亡力保持不变，下一年龄年可以重新设定。在同一年内，只要时间长度相同，起点处仍生存的人的条件生存概率就相同。此时对生存人数取对数，再作线性插值。",
    "formula": "\\begin{aligned}\\mu(x+r)&=-\\ln p_x,\\quad 0\\le r<1\\\\l_{x+t}&=l_xp_x^t\\\\{}_tp_{x+r}&=p_x^t,\\quad 0\\le r\\le r+t\\le1\\end{aligned}",
    "proof": "设年内死亡力为常数 $c$，则 $p_x=e^{-c}>0$。取对数得 $c=-\\ln p_x$，在同一年龄年内对长为 $t$ 的任一小段积分，得到 $e^{-ct}=p_x^t$。",
    "example": "若 $p_x=0.64$，则年内死亡力为 $-\\ln0.64\\approx0.4463$ 每年。前后两个半年的条件生存概率都是 $\\sqrt{0.64}=0.80$，连乘为 $0.80^2=0.64$。",
    "pitfall": "相等的是等长区间的条件生存概率。第二个半年开始时存活人数较少，故两段死亡人数通常不同。若 $p_x=0$，有限常数死亡力无法拟合。",
    "ask": "若 $p_x=0.64$ 且 $p_{x+1}=0.81$，从 $x+0.5$ 岁起再活一年的概率是多少？",
    "answer": "在两个年龄年内各经历半年，分别取平方根再连乘，得到 $0.64^{1/2}\\times0.81^{1/2}=0.8\\times0.9=0.72$。"
  },
  {
    "id": "balducci",
    "title": "Balducci 假设与三种插值比较",
    "aliases": [
      "巴尔杜奇",
      "巴尔杜齐",
      "倒数插值",
      "调和插值",
      "三种假设比较",
      "分数年龄比较",
      "Balducci",
      "harmonic interpolation",
      "reciprocal interpolation",
      "1/s(x+t)",
      "1/l_{x+t}"
    ],
    "needs": [
      "udd",
      "cfm"
    ],
    "idea": "若年初和年末均有人存活，可假设生存人数的倒数在这一年龄年内沿直线变化，这就得到调和插值。与前两种假设采用相同的年度端点时，它把更多死亡放在年初，因而年内生存概率较低。",
    "formula": "\\begin{aligned}\\frac1{l_{x+t}}&=\\frac{1-t}{l_x}+\\frac{t}{l_{x+1}}\\\\{}_tp_x&=\\frac{p_x}{p_x+tq_x},\\quad\\mu(x+t)=\\frac{q_x}{p_x+tq_x}\\\\\\frac{p_x}{p_x+tq_x}&\\le p_x^t\\le 1-tq_x\\end{aligned}",
    "proof": "同乘 $l_x$ 再取倒数，得到生存概率。求其对数的负导数得到 $0\\le t<1$ 时的死亡力。取 $1,p_x$ 为端点，$1-t,t$ 为权重，由调和平均、几何平均和算术平均的不等式即得排序。",
    "example": "若 $p_x=0.64$，半年生存概率为 $0.64/(0.64+0.5\\times0.36)=32/41\\approx0.7805$。同样的端点下，常数死亡力给出 $0.80$，UDD 给出 $0.82$。",
    "pitfall": "这里的比较限定在同一年龄年，且 $p_x>0$。当 $0<p_x<1$ 时，Balducci 的死亡力在年内递减，UDD 递增，常数死亡力不变。生存概率的排序不能照搬为每个时点死亡力的排序。",
    "ask": "在 Balducci 假设下，一个人已活过该年的前 $t$ 年，接下来到下个生日前死亡的概率能简化成什么？",
    "answer": "用全年生存概率除以前段生存概率，得到剩余时段的生存概率 $p_x/{}_tp_x=p_x+tq_x$。取补集即 $\\,{}_{1-t}q_{x+t}=(1-t)q_x$。"
  },
  {
    "id": "select",
    "title": "选择生命表与终极生命表",
    "aliases": [
      "选择表",
      "终极表",
      "选择生命表",
      "终极生命表",
      "选择期",
      "核保",
      "投保年龄",
      "到达年龄",
      "select life table",
      "ultimate life table",
      "selection period",
      "attained age",
      "q_[x]+r",
      "q_{[x]+r}",
      "p_{[x]+r}",
      "r_0"
    ],
    "needs": [
      "table",
      "deferred"
    ],
    "idea": "同样是今天满四十岁，刚通过核保的人与已投保多年者的风险可能不同。选择表同时记录投保年龄和已过年数。模型假设选择效应维持一段时期，达到选择期后，就按当前到达年龄查终极表。",
    "formula": "\\begin{aligned}q_{[x]+r}&=q_{x+r},\\quad r\\ge r_0\\\\{}_np_{[x]+r}&=\\prod_{j=0}^{n-1}(1-q_{[x]+r+j})\\\\&=\\frac{l_{[x]+r+n}}{l_{[x]+r}}\\end{aligned}",
    "proof": "方括号中的 $x$ 是投保年龄，$r_0$ 是选择期长度。沿同一次投保逐年增加经过年数 $r$，将各年的条件生存概率连乘。用衔接一致的生命表人数表示各项时，中间人数逐项约去，得到终点与起点之比。",
    "example": "设选择期为两年，某人 $40$ 岁投保，现满 $41$ 岁。若 $q_{[40]+1}=0.002$，$q_{42}=0.004$，再活两年的概率为 $(1-0.002)(1-0.004)=0.994008$。",
    "pitfall": "$q_{[40]+1}$ 与 $q_{[41]}$ 的到达年龄相同，投保时间不同。只要仍处在选择期，两者就不能直接互换。",
    "ask": "选择期为两年时，$q_{[39]+3}$、$q_{[40]+2}$ 和 $q_{[41]+1}$ 中，哪些一定可以合并？",
    "answer": "前两项到达年龄均为 $42$ 岁且已经过至少两年，故都等于 $q_{42}$。第三项投保仅一年，仍需查选择表。"
  }
];

for (const c of CARDS) c.next = CARDS.filter(d => d.needs.includes(c.id)).map(d => d.id);
