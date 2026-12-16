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

  return exercise(id, seed, pick, make);
}
