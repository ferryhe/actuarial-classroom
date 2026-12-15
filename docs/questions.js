// 每题先写正确答案和三项常见误解，最后统一洗牌。题中数值均为教学用合成数据。
function question(id, seed = 0) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError("seed 应为非负安全整数");
  // 只依赖题型和种子，复习时可重放同一道题，不受其他题目的调用顺序影响。
  let state = 2166136261;
  for (const ch of id + "/" + seed) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  function pick(n) {
    state = (state + 0x9e3779b9) | 0;
    let x = Math.imul(state ^ (state >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return ((x ^ (x >>> 15)) >>> 0) % n;
  }
  const raw = String.raw;
  const dec = n => String(Number(n.toFixed(8)));
  const five = n => n.toFixed(5);
  const pair = (a, b) => raw`$(${dec(a)},\,${dec(b)})$`;

  function make(prompt, answers, explain, hint) {
    const options = answers.map(String);
    if (new Set(options).size !== 4) throw new Error("题目选项重复 " + id + "/" + seed);
    const key = options[0];
    for (let i = options.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [options[i], options[j]] = [options[j], options[i]];
    }
    return { prompt, options, correct: options.indexOf(key), explain, hint };
  }

  switch (id) {
    case "survival": {
      const x = 40 + pick(16), y = x + 10;
      const a = (10 + pick(15)) / 100, b = (30 + pick(15)) / 100;
      const later = seed % 2 === 1;
      const t = later ? y : x, f = later ? b : a, g = later ? a : b;
      return make(
        raw`新生儿寿命为 $X$，已知 $F_X(${x})=${a}$、$F_X(${y})=${b}$。活过 ${t} 岁的概率是多少？`,
        [1 - f, f, 1 - g, g].map(dec),
        raw`$F_X(${t})$ 表示在 ${t} 岁或之前死亡的概率。取补集得到 $s(${t})=1-${f}=${dec(1 - f)}$，另一个年龄的数据无需使用。`,
        raw`把“活过”写成 $X$ 的不等式，再找它的补事件。`
      );
    }
    case "force": {
      const t = 2 + pick(5), a = (5 + pick(10)) / 1000, b = (1 + pick(5)) / 1000;
      const h = a * t + b * t * t / 2;
      return make(
        raw`在 $0\le u\le ${t}$ 年内，死亡力为 $\mu(u)=${a}+${b}u$。求 $s(${t})$，保留五位小数。`,
        [Math.exp(-h), 1 - Math.exp(-h), Math.exp(-t * (a + b * t)), Math.exp(-a * t)].map(five),
        raw`累计死亡力为 $\int_0^{${t}}\mu(u)\,du=${a}\times${t}+${b}\times${t}^2/2=${dec(h)}$。故 $s(${t})=e^{-${dec(h)}}\approx${five(Math.exp(-h))}$。用终点死亡力乘年数会高估累计值。`,
        raw`画出死亡力随时间变化的直线，先求曲线下的面积，再想怎样转成生存概率。`
      );
    }
    case "moments": {
      const w = 80 + pick(31), e = w / 2;
      return make(
        raw`寿命 $X$ 在 $(0,${w})$ 上均匀分布，$K(0)=\lfloor X\rfloor$。按完整寿命、整年寿命的顺序，$(E[X],E[K(0)])$ 等于哪一组？`,
        [pair(e, e - 0.5), pair(e - 0.5, e), pair(e, e), pair(e, e - 1)],
        raw`连续均匀分布的均值是 $${w}/2=${e}$。整年寿命等概率取 $0$ 至 $${w - 1}$，均值为 $${w - 1}/2=${e - 0.5}$。这里的半年差来自均匀假设。`,
        raw`若寿命刚好差一天满 ${w} 年，已活满多少个整年？列出整年寿命的最小和最大取值。`
      );
    }
    case "laws": {
      const i = seed % 4;
      const a = (1 + pick(6)) / 1000, b = (1 + pick(9)) / 10000;
      const c = (103 + pick(8)) / 100, w = 90 + pick(26), n = 2 + pick(4);
      const names = ["De Moivre", "Gompertz", "Makeham", "Weibull"];
      const formulas = [
        raw`\frac{1}{${w}-t},\quad 0\le t<${w}`,
        raw`${b}\cdot${c}^{t}`,
        raw`${a}+${b}\cdot${c}^{t}`,
        raw`${b}\,t^{${n}}`
      ];
      const reasons = [
        raw`死亡力等于剩余极限年数的倒数，极限年龄为 ${w} 岁。`,
        raw`死亡力为纯指数项 $BC^t$。它也是 Makeham 在 $A=0$ 时的特例。`,
        raw`指数项 $BC^t$ 外还加上了与年龄无关的正数 $A=${a}$。`,
        raw`年龄在底数位置，死亡力为幂函数 $kt^n$，这里 $n=${n}$。`
      ];
      return make(
        raw`死亡力为 $\mu(t)=${formulas[i]}$。按常用命名，应选哪个模型？若同时符合一般模型和特例，请选特例。`,
        [names[i], ...names.filter((_, j) => j !== i)],
        names[i] + " 模型。" + reasons[i],
        raw`先看 $t$ 出现在分母、指数还是幂的底数，再看有没有单独相加的常数项。`
      );
    }
    case "conditional": {
      const x = 35 + pick(16), t = 10 + pick(11);
      const a = (85 + pick(11)) / 100, b = (60 + pick(16)) / 100;
      return make(
        raw`已知 $s(${x})=${a}$，$s(${x + t})=${b}$。一人已活到 ${x} 岁，再活 ${t} 年的概率是多少？保留五位小数。`,
        [b / a, 1 - b / a, b, a - b].map(five),
        raw`分母只包含已活到 ${x} 岁的人。故 $\;{}_{${t}}p_{${x}}=s(${x + t})/s(${x})=${b}/${a}\approx${five(b / a)}$。直接用 $${b}$ 会把起点放在出生时。`,
        raw`先确定哪些人有资格进入分母。题目已经给出了一个生存条件。`
      );
    }
    case "deferred": {
      const x = 45 + pick(11), u = 2 + pick(6), t = 3 + pick(8);
      const p = (85 + pick(11)) / 100, q = (10 + pick(16)) / 100;
      return make(
        raw`已知 ${x} 岁的人再生存 ${u} 年的概率为 ${p}，${x + u} 岁的人在 ${t} 年内死亡的概率为 ${q}。求 $\;{}_{${u}|${t}}q_{${x}}$。`,
        [p * q, q, 1 - p * (1 - q), p * (1 - q)].map(dec),
        raw`先活 ${u} 年，再从 ${x + u} 岁起算死亡概率。由条件概率乘法得到 $\;{}_{${u}}p_{${x}}\cdot{}_{${t}}q_{${x + u}}=${p}\times${q}=${dec(p * q)}$。直接用 ${q} 会漏掉等待期。`,
        raw`把事件分成两个阶段。第二阶段的死亡概率只适用于谁？`
      );
    }
    case "expectation": {
      const x = 55 + pick(16), p = (91 + pick(8)) / 100, e = 8 + pick(16);
      return make(
        raw`整年余寿期望记作 $e_x$。已知 $p_{${x}}=${p}$，$e_{${x + 1}}=${e}$ 年。求 $e_{${x}}$（年）。`,
        [p * (1 + e), 1 + p * e, p * e, (1 - p) * (1 + e)].map(dec),
        raw`首年内死亡时整年余寿为 0，活过首年才得到这 1 年和后续余寿。因此 $e_{${x}}=p_{${x}}(1+e_{${x + 1}})=${p}\times${1 + e}=${dec(p * (1 + e))}$ 年。`,
        raw`分别考虑第一年内死亡和活过第一年两条路径。第一年一定能计入整年余寿吗？`
      );
    }
    case "cohort": {
      const n = (2 + pick(10)) * 100, p = (70 + pick(21)) / 100;
      const m = n * p, v = m * (1 - p);
      return make(
        raw`随机生存群中有 ${n} 名同龄人，彼此独立，每人活到下一年的概率为 $${p}$。届时的生存人数 $Y$ 的期望与方差 $(E[Y],\operatorname{Var}(Y))$ 为哪一组？`,
        [pair(m, v), pair(n - m, v), pair(m, 0), pair(m, m)],
        raw`$Y$ 是 ${n} 个独立生存指标的和，服从二项分布。$E[Y]=np=${dec(m)}$，$\operatorname{Var}(Y)=np(1-p)=${dec(v)}$。把生存人数固定在均值会丢掉随机波动。`,
        raw`先求一个人“活到下一年”这个 0 或 1 指标的期望和方差，再利用独立性。`
      );
    }
    case "table": {
      const x = 60 + pick(16), n = 1000, d = 20 + 2 * pick(31);
      const L = n - d / 2, next = (9 + pick(11)) * n;
      return make(
        raw`生命表给出 $l_{${x}}=${n}$，$l_{${x + 1}}=${n - d}$，$L_{${x}}=${L}$ 人年，$T_{${x + 1}}=${next}$ 人年。${x} 岁的完整余寿期望是多少年？保留五位小数。`,
        [(L + next) / n, next / n, (L + next) / (n - d), (n + next) / n].map(five),
        raw`先把本年人年加回去，$T_{${x}}=L_{${x}}+T_{${x + 1}}=${L + next}$。再按起始人数平均，$\overset{\circ}{e}_{${x}}=T_{${x}}/l_{${x}}=${five((L + next) / n)}$ 年。`,
        raw`$T_{${x + 1}}$ 从哪一个生日开始累计？分母应取哪一个生日的生存人数？`
      );
    }
    case "rate": {
      const q = (8 + pick(23)) / 100, a = [0.2, 0.3, 0.4, 0.6, 0.7, 0.8][pick(6)];
      const exposure = 1 - q + a * q;
      return make(
        raw`一年死亡概率 $q_x=${q}$，在本年内死亡的人平均活了 $a(x)=${a}$ 年。中心死亡率 $m_x$ 是多少？保留五位小数。`,
        [q / exposure, q, q / (1 - a * q), q / (1 - q)].map(five),
        raw`每位期初生存者平均贡献 $1-q_x+a(x)q_x=${dec(exposure)}$ 人年。以死亡人数除以人年，$m_x=${q}/${dec(exposure)}\approx${five(q / exposure)}$。直接用 $q_x$ 会把每人都算满一年。`,
        raw`活到年末的人各贡献 1 人年。年内死亡者平均贡献多少？`
      );
    }
    case "udd": {
      const s = (2 + pick(3)) / 10, t = (2 + pick(4)) / 10, q = (10 + pick(21)) / 100;
      const answer = t * q / (1 - s * q);
      return make(
        raw`假设死亡在整数年龄间均匀分布（UDD），$q_x=${q}$。已活到 $x+${s}$ 岁的人在随后 ${t} 年内死亡的概率是多少？保留五位小数。`,
        [answer, t * q, t * q / (1 - (1 - s) * q), (s + t) * q].map(five),
        raw`以 $x$ 岁人数为基数，该区间死亡比例为 $${t}q_x$，区间起点生存比例为 $1-${s}q_x$。相除得到 $\frac{${dec(t * q)}}{${dec(1 - s * q)}}\approx${five(answer)}$。`,
        raw`在 UDD 下，死亡人数与区间长度成正比。注意条件概率的分母要移到区间起点。`
      );
    }
    case "cfm":
    case "balducci": {
      // 同一 seed 配对练习，比较三个假设在相同端点下的插值。
      const t = [0.25, 0.5, 0.75][seed % 3], q = (12 + Math.floor(seed / 3) % 31) / 100;
      const p = 1 - q, linear = 1 - t * q, geometric = p ** t, harmonic = p / (p + t * q);
      if (id === "cfm") {
        return make(
          raw`$q_x=${q}$，假设从 $x$ 岁到 $x+1$ 岁死亡力为常数。再生存 ${t} 年的概率是多少？保留五位小数。`,
          [geometric, linear, harmonic, 1 - geometric].map(five),
          raw`常数死亡力下 $\ln({}_{t}p_x)=t\ln p_x$。代入得 $\;{}_{${t}}p_x=${dec(p)}^{${t}}\approx${five(geometric)}$。直接用 $1-tq_x$ 对应 UDD。`,
          raw`死亡力恒定时，随时间线性变化的是生存概率的哪一种变换？`
        );
      }
      return make(
        raw`$q_x=${q}$，假设从 $x$ 岁到 $x+1$ 岁满足 Balducci 假设。前 ${t} 年内死亡的概率是多少？保留五位小数。`,
        [1 - harmonic, 1 - linear, 1 - geometric, q].map(five),
        raw`对生存函数的倒数做线性插值，得到 $\;{}_{t}q_x=\frac{tq_x}{p_x+tq_x}\approx${five(1 - harmonic)}$。同一时点下，常数死亡力给出 ${five(1 - geometric)}，UDD 给出 ${five(1 - linear)}。`,
        raw`先按两个端点的倒数插值，再还原成生存概率。题目要的是死亡概率。`
      );
    }
    case "select": {
      const x = 25 + pick(31), r = 2 + pick(3), y = x + r - 1;
      const selected = k => k ? raw`p_{[${x}]+${k}}` : raw`p_{[${x}]}`;
      const product = (a, b) => raw`$${a}\,${b}$`;
      const first = selected(r - 1), second = raw`p_{${y + 1}}`;
      return make(
        raw`选择期为 ${r} 年。某人 ${x} 岁入选，现在正满 ${y} 岁。从现在起连续生存两年的概率，按选择表和终极表应怎样写？`,
        [product(first, second), product(selected(r - 2), first), product(raw`p_{${y}}`, second), product(first, raw`p_{${y}}`)],
        raw`现在已入选 ${r - 1} 年，第一年仍查选择表，用 $${first}$。下个生日满 ${y + 1} 岁，选择期届满，改用终极表的 $${second}$。两年生存概率为 ${product(first, second)}。`,
        raw`逐年写出年初的到达年龄与已入选年数。在哪个生日切换到终极表？`
      );
    }
    default:
      throw new RangeError("未知知识点 " + id);
  }
}

if (typeof module !== "undefined" && module.exports) module.exports = { question };
