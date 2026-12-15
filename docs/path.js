function pathView(c) {
  const stages = [
    ['描述寿命', '从出生起算，怎样描述寿命分布？', ['survival', 'force', 'moments', 'laws']],
    ['计算余寿', '已活到某个年龄，余下的人生如何计量？', ['conditional', 'deferred', 'expectation']],
    ['读懂生命表', '如何从一群人的生存经历算出死亡率？', ['cohort', 'table', 'rate']],
    ['应用模型', '遇到非整数年龄或核保选择，怎样估算生存概率？', ['udd', 'cfm', 'balducci', 'select']]
  ];
  const status = new Map(all.map(id => [id, record(id)]));
  const passed = id => status.get(id).streak > 0;
  const title = id => esc(short[all.indexOf(id)]);
  const open = id => `choose('${id}')`;
  const drill = ids => `start(['${ids.join("','")}'])`;
  const links = ids => ids.map(id => btn(title(id), open(id), 'route-link')).join('');
  const count = all.filter(passed).length;

  // 沿先修关系回溯到可以独立开始的节点，练习记录只影响推荐，不锁定路线。
  function firstStep(id) {
    const prior = card(id).needs.find(x => !passed(x));
    return prior ? firstStep(prior) : id;
  }
  const ready = id => !passed(id) && card(id).needs.every(passed);
  const prior = c.needs.find(id => !passed(id));
  const next = c.next.find(ready) || c.next.find(id => !passed(id)) || all.find(ready);
  let suggestion;
  if (prior) {
    const id = firstStep(prior);
    suggestion = btn('先学 · ' + title(id) + ' →', open(id), 'btn primary route-cta');
  } else if (!passed(c.id)) {
    suggestion = btn(status.get(c.id).last ? '换题再练 →' : '练一道题 →', drill([c.id]), 'btn primary route-cta');
  } else if (next) {
    const id = firstStep(next);
    suggestion = btn('接着学 · ' + title(id) + ' →', open(id), 'btn primary route-cta');
  } else {
    suggestion = btn('全章复习 →', drill(all), 'btn primary route-cta');
  }

  function node(id) {
    const current = id === c.id, prerequisite = c.needs.includes(id);
    const tag = passed(id) ? '✓ 独立答对' : status.get(id).last ? '↻ 再练' : '未练习';
    const kind = current ? 'current' : prerequisite ? 'prior' : 'normal';
    const label = current ? '当前' : prerequisite ? '先修' : String(all.indexOf(id) + 1).padStart(2, '0');
    return `<button class="route-node route-${kind}" onclick="${open(id)}" ${current ? 'aria-current="step"' : ''} title="${esc(card(id).title)}">
      <span class="route-line"><span>${label}</span><span class="route-${passed(id) ? 'done' : status.get(id).last ? 'retry' : 'new'}">${tag}</span></span>
      <strong>${title(id)}</strong>
    </button>`;
  }
  function stage([name, objective, ids], i) {
    return `<section class="route-stage${ids.includes(c.id) ? ' route-active' : ''}">
      <span class="route-step" aria-hidden="true">${i + 1}</span>
      <div class="route-head"><h2>${name}</h2><span class="route-objective">${objective}</span>
        ${btn('本组练习 · ' + ids.length + ' 题', drill(ids), 'route-practice')}</div>
      <div class="route-nodes">${ids.map(node).join('')}</div>
    </section>`;
  }
  return `<div class="topline"><span class="over">单生命生存模型</span><span class="sub">独立答对 ${count} / ${all.length} 个知识点</span></div>
    <h1>学习路线</h1>
    <div class="route-focus">
      <div><div class="route-title">${btn(esc(c.title) + ' ↗', open(c.id), 'route-open')}</div>
        <div class="route-rel"><b>先修</b>${links(c.needs) || '本章起点'}</div>
        <div class="route-rel"><b>后续</b>${links(c.next) || '本路线终点'}</div>
      </div>${suggestion}
    </div>
    <div class="route-list">${stages.map(stage).join('')}</div>`;
}
