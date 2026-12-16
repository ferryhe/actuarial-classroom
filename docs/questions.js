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

  // 新章按同一试卷号生成参数，错项优先使用漏折现、漏权重等常见结果。
  function calculation(prompt, value, hint, steps, ...wrong) {
    const rounded = x => String(Number(x.toFixed(5)));
    const answers = [...new Set([value,...wrong,value*2,value/2,value+1,value+2].map(rounded))];
    return make(prompt+'（取最接近的值）',answers.slice(0,4),steps+'，得到 '+rounded(value)+'。',hint);
  }
  function application() {
    const n=2+pick(7), b=100*(5+pick(11)), f=10+pick(20), a=5+pick(6);
    const q=(5+pick(10))/100, p=Number(dec(1-q)), v=(90+pick(9))/100, d=(3+pick(5))/100;
    const calc=calculation;
    switch(id) {
      case 'present':return calc(`一年后以 ${q} 的概率给付 ${b}，否则为零。年折现因子 ${v}，求期望现值。`,b*q*v,'先给付金额折现，再乘触发概率。',`${b} × ${v} × ${q}`,b*q,b*v,b*p*v);
      case 'pure':return calc(`${n} 年后生存给付 ${b}，届时生存概率 ${p}，年折现因子 ${v}。求精算现值。`,b*v**n*p,'只有满期生存才能领取。',`${b} × ${v} 的 ${n} 次方 × ${p}`,b*p,b*v**n,b*q*v**n);
      case 'term':return calc(`两年期死亡险，年末给付 ${b}。每年条件死亡率 ${q}，年折现因子 ${v}。求期望现值。`,b*q*v*(1+p*v),'第二年先要活过第一年。',`${b} × ${q} × ${v} × (1 + ${p} × ${v})`,b*q*v,b*q*v*(1+v),b*q*(1+p));
      case 'instant':return calc(`死亡力恒为 ${q}，利息力恒为 ${d}，一年内死亡即付 1。求精算现值。`,q*(1-Math.exp(-q-d))/(q+d),'将生存和折现的指数相加。',`在 0 到 1 上对 ${q} × exp(−${dec(q+d)}t) 积分`,q,1-Math.exp(-q),q/(q+d));
      case 'whole':return calc(`年末付单位终身险，首年死亡率 ${q}，下一年龄保险现值 0.5，年折现因子 ${v}。求当前精算现值。`,v*(q+p*.5),'死活两条路径都在一年末估值。',`${v} × (${q} + ${p} × 0.5)`,q+p*.5,v*(q+.5),v*q);
      case 'endowment':return calc(`定期死亡给付的精算现值是 ${b}，另有满期生存给付 1000，纯生存因子 ${p}。求合计现值。`,b+1000*p,'两项的现值可以直接相加。',`${b} + 1000 × ${p}`,b+1000,b,1000*p);
      case 'delay':return calc(`等待期的纯生存现值为 ${p}，起保时未来死亡给付的精算现值为 ${b}。求签单时的精算现值。`,p*b,'纯生存现值已经含折现。',`${p} × ${b}`,b,b/p,b*q);
      case 'subyear':return calc(`余寿 ${n}.31 年，死亡所在季末付。签单后几年付款？`,n+.5,'找到 0.31 之后的第一个季末。',`已过 ${n} 年，另加两个季度`,n+.25,n+.31,n+1);
      case 'varying':return calc(`10 年期递增险在第 k 年死亡给付 100 × k 元。整年余寿为 ${n}，给付金额是多少？`,100*(n+1),'整年余寿从零计。',`100 × (${n} + 1)`,100*n,100*(10-n),100);
      case 'uddclaim':return calc(`每一年龄年内死亡均匀，年内保额不变，年有效利率 ${d}，年末付死亡险现值 ${b}。即付现值是多少？`,b*d/Math.log1p(d),'用年有效利率除以利息力。',`${b} × ${d} ÷ ln(1 + ${d})`,b,b*(1+d),b/(1+d));
      case 'stream':return calc(`两次生存给付各 ${b}，对应纯生存现值分别为 0.95 和 0.8。求年金期望现值。`,b*1.75,'将每次的期望现值相加。',`${b} × (0.95 + 0.8)`,2*b,b*.95,b*.95*.8);
      case 'accumulation':return calc(`一年纯生存现值为 ${p}。每人投入 1，精算终值为多少？`,1/p,'单位投入等于终值乘纯生存现值。',`1 ÷ ${p}`,p,q,1+q);
      case 'continuous':return calc(`死亡力 ${q}、利息力 ${d} 都恒定。每年按 1 连续支付，终身年金现值是多少？`,1/(q+d),'对负指数函数从零积分至无穷。',`1 ÷ (${q} + ${d})`,1/q,1/d,q/(q+d));
      case 'twin':return calc(`单位年末付终身寿险现值 0.4，年贴现率 d 为 ${d}。求终身期初年金现值。`,.6/d,'保险现值加上年金现值乘 d 等于 1。',`(1 − 0.4) ÷ ${d}`,.4/d,1/d,.6*d);
      case 'dueann':return calc(`两年期初生存年金每次付 1，一年生存概率 ${p}，年折现因子 ${v}。求现值期望。`,1+p*v,'首笔在签单时。',`1 + ${v} × ${p}`,p*v,1+p,1+v);
      case 'immediate':return calc(`某有限期年金期初型现值 ${a}，期满纯生存现值 0.65。求同期限单位期末型现值。`,a-.35,'去掉首笔，补上满期那笔。',`${a} − 1 + 0.65`,a-1,a,a+.65);
      case 'monthly':return calc(`年额 ${b}，每季期初付，余寿 ${n}.6 年，不计利息共领多少？`,b*(n+.75),'最后一年在 0、0.25 和 0.5 领取。',`${b} × (${n} + 3/4)`,b*n,b*(n+.5),b*(n+1));
      case 'bond':return calc(`一年末贷款结清，另付利息 ${f}，应归还本金 ${b}，年折现因子 ${v}。求该路径现值。`,(b+f)*v,'利息和本金在同一天到账。',`(${b} + ${f}) × ${v}`,b+f,b*v,f*v);
      case 'tablesum':return calc(`期初 1000 人，一年后 ${dec(p*1000)} 人。年折现因子 ${v}，两次期初给付各 100，求人均精算现值。`,100*(1+p*v),'整队给付除以初始人数。',`100 × (1 + ${p} × ${v})`,100*(1+v),100*p*v,200);
      case 'balance':return calc(`给付精算现值 ${b}，单位保费流现值期望 ${a}。平衡年净保费是多少？`,b/a,'令签单损失期望为零。',`${b} ÷ ${a}`,b*a,b,b/(a+1));
      case 'pooling':return calc(`单张损失标准差 ${b}，共 ${a*a} 张独立同分布保单。平均损失的标准差是多少？`,b/a,'求平均时，方差除以张数。',`${b} ÷ √${a*a}`,b,b*a,b/a**2);
      case 'single':return calc(`保额 ${b}，单位保险精算现值 ${q}。求趸缴净保费。`,b*q,'一次收款覆盖期望现值。',`${b} × ${q}`,b,b*p,b/q);
      case 'flowpremium':return calc(`死亡力恒为 ${q}、利息力恒为 ${d}。终身连续缴费，死亡即付 ${b}，求年净保费率（金额/年）。`,b*q,'两项积分含有相同的生存和折现因子。',`约去公共积分后为 ${b} × ${q}`,b*d,b*(q+d),b*q/(q+d));
      case 'lossvar':return calc(`单位连续终身寿险终身缴费，净保费率与正利息力之比为 ${n}，给付现值方差 0.01。求损失方差。`,.01*(1+n)**2,'先把损失写成给付现值的一次函数。',`0.01 × (1 + ${n})²`,.01*n*n,.01,.01*(1+n));
      case 'annualpremium':return calc(`年末付保险的给付精算现值 ${b}，终身期初年金 ${a}。终身年初缴费，年净保费是多少？`,b/a,'第一笔当即收取。',`${b} ÷ ${a}`,b/(a-1),b/(a+1),b*a);
      case 'semi':return calc(`死亡即付的精算现值 ${b}，年末付为 ${b-20}。每年初缴费，期初年金 ${a}，求半连续年净保费。`,b/a,'即付选分子，年初选分母。',`${b} ÷ ${a}`,(b-20)/a,b/(a-1),(b-20)/(a-1));
      case 'gross':return calc(`年净保费 ${b}，全部费用的现值 ${a*f}，缴费因子 ${a}。求年毛保费。`,b+f,'先把总费用换算成每期负担。',`${b} + ${a*f} ÷ ${a}`,b,b+a*f,f);
      case 'expense':return calc(`每单固定费 ${f}，保额 ${b*10} 的 0.1%，首期保费 ${b} 的 5%。求首期费用合计。`,f+.06*b,'分别找出两种比例的基数。',`${f} + ${b*10} × 0.001 + ${b} × 0.05`,f+.05*b,f+.15*b,.06*b);
      case 'renewal':return calc(`首年总费用 80，以后每次续费支出 ${f}。期初缴费年金为 ${a}。求费用现值。`,80+f*(a-1),'首笔已按 80 计算。',`80 + ${f} × (${a} − 1)`,80+f*a,f*a,80+f);
      case 'proportional':return calc(`给付及固定费用现值共 ${b}，每次收取毛保费的 10% 作佣金，缴费年金为 ${a}。求年毛保费。`,b/(.9*a),'只有九成收入能用于支付其余项目。',`${b} ÷ (0.9 × ${a})`,b/a,b*1.1/a,b*.9/a);
      case 'initial':return calc(`首年佣金 30%，续年 5%，缴费年金 ${a}，给付与固定费用现值 ${b}。求年毛保费。`,b/(.95*a-.25),'首年比续年多扣 25 个百分点。',`${b} ÷ (0.95 × ${a} − 0.25)`,b/(.95*a),b/(.7*a),b/(.95*a-.3));
      case 'future':return calc(`估值日某路径未来给付现值 ${b}，未来保费现值 300，已收保费 80。求保险人未来损失。`,b-300,'只计算估值日之后的净支出。',`${b} − 300`,b-380,b+300,300-b);
      case 'conditionalLoss':return calc(`签单 1200 人，估值日仍存续 1000 人，下一年死亡 ${f} 人。求条件死亡率。`,f/1000,'分母选估值日仍生存的人数。',`${f} ÷ 1000`,f/1200,1-f/1000,f/(1000-f));
      case 'pathloss':return calc(`估值后第一年内死亡，年末给付 ${b}，估值时正要收保费 ${f}，年折现因子 ${v}。求路径损失。`,v*b-f,'当期保费不折现。',`${b} × ${v} − ${f}`,b-f,(b-f)*v,v*b+f);
      case 'reserve':return calc(`已知保单有效，未来损失以 ${q} 的概率为 ${b}，否则为 100。求净准备金。`,q*b+p*100,'按条件概率加权。',`${q} × ${b} + ${p} × 100`,p*b+q*100,q*b,(b+100)/2);
      case 'recursion':return calc(`年初准备金 ${b}，年初保费 50，利率 5%，死亡率 10%，死亡年末付 1000，无其他给付。求年末每张生存保单准备金。`,((b+50)*1.05-100)/.9,'年末扣掉期望赔款，剩余由生存者分摊。',`[(${b} + 50) × 1.05 − 100] ÷ 0.9`,(b+50)*1.05-100,(b-50)/.9,b*1.05-100);
      case 'risk':return calc(`年末死亡给付 ${b}，当年初准备金 150，下年初准备金 200。求本年度风险净额。`,b-200,'死亡时释放的是哪一个时点的责任？',`${b} − 200`,b-150,b,b+200);
      case 'hatten':return calc(`只剩一年，风险净额 ${b}，死亡率 ${q}，折现因子 ${v}。求本年死亡损失现值的方差。`,v*v*q*p*b*b,'伯努利变量的方差为死亡率乘生存率。',`(${v} × ${b})² × ${q} × ${p}`,v*q*p*b*b,v*v*q*b*b,q*p*b*b);
      case 'policy':return calc(`剩余给付期望现值 ${b}，原年净保费 ${f}，剩余缴费年金 ${a}。求准备金。`,b-a*f,'保费沿用签单时金额。',`${b} − ${a} × ${f}`,b+a*f,b-f,b);
      case 'limited':return calc(`保障 20 年，年初限缴 10 年。第 ${n} 年末下笔保费收取前，最多还需缴几次？`,10-n,'按缴费期限计数。',`10 − ${n}`,20-n,10-n-1,11-n);
      case 'endreserve':return calc(`为剩余生死合险重新报价，年保费为 80，原年保费 ${f}，两者剩余缴费因子均为 ${a}。按保费差法求准备金。`,(80-f)*a,'新保费恰好支持剩余保障。',`(80 − ${f}) × ${a}`,80-f,(80+f)*a,80*a);
      case 'retrospective':return calc(`保费累积共 ${b*100}，赔款累积 20000，还剩 800 张保单。求每张后溯准备金。`,(b*100-20000)/800,'所有数值已累积到估值日。',`(${b*100} − 20000) ÷ 800`,b/8,(b*100+20000)/800,b-200);
      case 'wholereserve':return calc(`单位终身险已缴费若干年，原费率为当前新费率的 ${q}，当前保险现值 0.6。求终身缴费条件下的准备金。`,p*.6,'先算可缴清比例。',`(1 − ${q}) × 0.6`,q*.6,p,.6);
      case 'inferq':return calc(`年末赔付前每张可用资金 ${dec(200+800*q)}，死亡付 1000，生存准备金 200。求本年死亡率。`,q,'从两种年末责任中先扣掉共同的 200。',`(${dec(200+800*q)} − 200) ÷ 800`,p,(200+800*q)/1000,.8*q);
      case 'fund':return calc(`年末赔付前基金 ${b*100}，死亡 ${n} 人，每人付 1000，无其他支出。求剩余基金总额。`,b*100-n*1000,'本题求总额，无须除以人数。',`${b*100} − ${n} × 1000`,b*100-1000,b*100,n*1000);
      case 'contloss':return calc(`利息力为零，估值后再活 ${n} 年，期间连续缴费每年 ${f}，死亡即付 ${b}。求路径损失。`,b-n*f,'连续缴费总额是速率乘时间。',`${b} − ${f} × ${n}`,b+n*f,b-(n+1)*f,b-f);
      case 'contvalue':return calc(`在保条件下，未来死亡给付现值期望 ${b}，满期金现值期望 100，未来连续保费现值期望 250。求准备金。`,b-150,'满期金也属于未来给付。',`${b} + 100 − 250`,b-250,b+350,b-350);
      case 'thiele':return calc(`当前准备金 200，利息力 0.03，保费流每年 ${f}，死亡力 0.01，死亡给付 1000。求准备金瞬时变化率。`,f-2,'利息加保费，再扣死亡风险成本。',`0.03 × 200 + ${f} − 0.01 × (1000 − 200)`,f-4,f+14,f+6);
      case 'varyingflow':return calc(`死亡后按每年 ${b} 连续补偿至满期，尚余 ${n} 年，利息力 ${d}。死亡时等值保额是多少？`,b*(1-Math.exp(-d*n))/d,'在剩余时间上积分折现给付。',`${b} × [1 − exp(−${d} × ${n})] ÷ ${d}`,b*n,b*n*Math.exp(-d*n),b/d);
      case 'contwhole':return calc(`单位连续终身险，现年龄死亡即付保险现值 0.6，剩余连续年金 ${a}，原年净保费率 0.02。求准备金。`,.6-.02*a,'以原费率估计未来收入。',`0.6 − 0.02 × ${a}`,.6+.02*a,.6,.58);
      case 'timing':return calc(`未来第一年死亡力为 ${d}，第二年为 ${q}，各年内恒定。求两年生存概率。`,Math.exp(-d-q),'先相加两段累计死亡力。',`exp(−${d} − ${q})`,(1-d)*p,1-d-q,1-Math.exp(-d-q));
      default: throw new RangeError("未知知识点 " + id);
    }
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
      return application();
  }
}

if (typeof module !== "undefined" && module.exports) module.exports = { question };

const labs = {
  4: ['保额相同，谁能领到这笔钱？','一年期，保险金额 1,000 元，年有效利率 5%，均在年末给付。','年度死亡率',1,50,10,'%', ['死亡给付现值','生存给付现值','两全给付现值'],
    x=>[10*x,1000-10*x,1000].map(y=>y/1.05),'死亡与生存两条路径互斥且覆盖所有情况。两全险的现值为什么保持不变？'],
  5: ['第一笔提前一年，差多少？','每次给付 100 元，年生存概率恒为 95%，年有效利率 5%。仅生存时领取。','给付年限',1,30,10,' 年',['期初年金现值','期末年金现值','两者之差'],
    n=>{const r=.95/1.05,a=100*(1-r**n)/(1-r);return [a,r*a,a*(1-r)]},'中间各次给付重合。两组现值之差恰好等于首笔减去末笔的精算现值。'],
  8: ['缩短缴费期，年保费怎样变？','给付精算现值固定为 3,000 元。年初生存时缴费，逐年生存概率 98%，年有效利率 4%。','最长缴费期',1,30,10,' 年',['缴费年金因子','年净保费','保费期望现值'],
    n=>{const r=.98/1.04,a=(1-r**n)/(1-r);return [a,3000/a,3000]},'把缴费期调到一年，观察年净保费与趸缴保费的关系。'],
  9: ['每收一笔保费，要扣多少费用？','年净保费 200 元，每期另有固定费用 20 元，比例费用以毛保费为基数。','比例费用率',0,40,10,'%',['年毛保费','比例费用','扣费后净额'],
    x=>{const g=220/(1-x/100);return [g,g*x/100,200]},'毛保费扣掉比例费用和固定费用，必须恰好留下 200 元。'],
  10: ['死亡率如何改变年末分摊？','期初准备金 300 元，当期缴费 50 元，年利率 4%，死亡年末付 1,000 元。','年度死亡率',1,30,5,'%',['年末可用资金','预期赔款','生存者人均准备金'],
    x=>[364,10*x,(364-10*x)/(1-x/100)],'从年末资金扣除预期赔款后，余额只在生存保单间分摊。'],
  11: ['新旧保费差能解释多少准备金？','剩余缴费年金因子为 8，原合同每年缴 50 元。改变同等剩余保障的新合同年保费。','新合同年保费',50,120,75,' 元',['未来给付现值','原保费现值','净准备金'],
    x=>[8*x,400,8*(x-50)],'当新、旧保费相同，未来保费恰好覆盖给付。试着找到这个位置。'],
  12: ['准备金是在增加还是减少？','当前准备金 200 元，死亡给付 1,000 元，利息力 3%，每年连续收取 18 元。下列单位均为元/年。','当前死亡力',0,6,1,'% / 年',['利息与保费','死亡风险成本','瞬时变化率'],
    x=>[24,8*x,24-8*x],'当死亡风险成本等于利息与保费之和，准备金的瞬时变化率为零。']
};
