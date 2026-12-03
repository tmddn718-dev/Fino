/* FINO A2UI — 허용 카탈로그만 통과시키는 검증기 + 렌더러 (서버·브라우저 공용)
   설계: FINO_DESIGN_SYSTEM_v1.0/A2UI_CATALOG.md 의 부분집합. 모르는 노드·속성·액션은 전부 거부한다. */
(function (root) {
  const LIMIT = {depth: 6, nodes: 60, actions: 8, string: 2000, bytes: 100 * 1024};
  const TONES = ['neutral', 'ok', 'warn', 'err', 'ai'];
  const ALERT_TONES = ['info', 'warning', 'error', 'ok'];
  const AMOUNT_KINDS = ['fact', 'calculated', 'estimated', 'user_entered'];
  // 라우트·흐름은 ID만 받는다(URL 금지). 앱이 실제 이동을 결정한다.
  const TARGETS = {
    navigate_host: ['home', 'ai', 'goal', 'newtask', 'money', 'tasks', 'alerts'],
    submit_simulation: ['life_event_cost', 'purchase_decision'],
    start_task: ['living', 'upcoming', 'goal', 'spike', 'bill'],   // 맡길 일의 종류 ID. 시작은 조건 확인·동의 화면으로만 이어진다
    dismiss: ['offer'],
  };

  // 입력 노드는 앱이 허용한 입력(bind)에만 연결된다. 값은 사용자가 정하고 계산은 앱 엔진이 다시 한다.
  const BINDS = {slider: ['adjusted'], date: ['date']};

  // type → {props: 허용 속성, children: 자식 허용 여부}
  const NODES = {
    'layout.stack': {props: [], children: true},
    'content.text': {props: ['text'], children: false},
    'content.keyValue': {props: ['items'], children: false},
    'core.card': {props: ['title'], children: true},
    'core.badge': {props: ['label', 'tone'], children: false},
    'core.inlineAlert': {props: ['tone', 'title', 'description'], children: false},
    'finance.moneyValue': {props: ['label', 'amount', 'kind'], children: false},
    'finance.comparison': {props: ['title', 'rows'], children: false},
    'agent.analysis': {props: ['text'], children: true},
    'input.slider': {props: ['label', 'bind', 'min', 'max', 'step', 'value'], children: false},
    'input.date': {props: ['label', 'bind', 'min', 'value'], children: false},
    'agent.citation': {props: ['sources'], children: false},
  };

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const isStr = v => typeof v === 'string' && v.length <= LIMIT.string;
  const only = (obj, keys) => Object.keys(obj).every(k => keys.includes(k));

  function validate(doc) {
    const fail = reason => ({ok: false, reason});
    if (!isObj(doc)) return fail('문서 형식이 아니에요.');
    let size;
    try { size = JSON.stringify(doc).length; } catch { return fail('직렬화할 수 없어요.'); }
    if (size > LIMIT.bytes) return fail('문서가 너무 커요.');
    if (!only(doc, ['schemaVersion', 'documentId', 'title', 'body', 'actions'])) return fail('알 수 없는 문서 필드가 있어요.');
    if (doc.schemaVersion !== '1.0') return fail('지원하지 않는 버전이에요.');
    if (!isStr(doc.documentId) || !isStr(doc.title)) return fail('제목이나 ID가 올바르지 않아요.');
    if (!Array.isArray(doc.body) || !doc.body.length) return fail('본문이 비어 있어요.');

    let count = 0, error = '';
    const bad = msg => { error = error || msg; return false; };
    const node = (n, depth) => {
      if (++count > LIMIT.nodes) return bad('노드가 너무 많아요.');
      if (depth > LIMIT.depth) return bad('중첩이 너무 깊어요.');
      if (!isObj(n) || !only(n, ['type', 'props', 'children'])) return bad('노드 형식이 올바르지 않아요.');
      const spec = Object.hasOwn(NODES, n.type) ? NODES[n.type] : null;
      if (!spec) return bad('허용되지 않은 노드: ' + String(n.type).slice(0, 40));
      const props = n.props ?? {};
      if (!isObj(props) || !only(props, spec.props)) return bad('허용되지 않은 속성: ' + n.type);
      if (n.children !== undefined) {
        if (!spec.children || !Array.isArray(n.children)) return bad('자식을 가질 수 없어요: ' + n.type);
        if (!n.children.every(c => node(c, depth + 1))) return false;
      }
      return propsOk(n.type, props) || bad('속성 값이 올바르지 않아요: ' + n.type);
    };
    if (!doc.body.every(n => node(n, 1))) return fail(error);

    const actions = doc.actions ?? [];
    if (!Array.isArray(actions) || actions.length > LIMIT.actions) return fail('액션이 너무 많아요.');
    const ids = new Set();
    for (const a of actions) {
      if (!isObj(a) || !only(a, ['id', 'label', 'kind', 'target']) || !isStr(a.id) || !isStr(a.label) || ids.has(a.id)) return fail('액션 형식이 올바르지 않아요.');
      ids.add(a.id);
      if (!Object.hasOwn(TARGETS, a.kind) || !TARGETS[a.kind].includes(a.target)) return fail('허용되지 않은 액션이에요.');
    }
    return {ok: true};
  }

  function propsOk(type, p) {
    switch (type) {
      case 'content.text': return isStr(p.text);
      case 'content.keyValue': return Array.isArray(p.items) && p.items.length <= 50 &&
        p.items.every(i => isObj(i) && only(i, ['label', 'value']) && isStr(i.label) && isStr(i.value));
      case 'core.card': return p.title === undefined || isStr(p.title);
      case 'core.badge': return isStr(p.label) && (p.tone === undefined || TONES.includes(p.tone));
      case 'core.inlineAlert': return ALERT_TONES.includes(p.tone) && isStr(p.title) && (p.description === undefined || isStr(p.description));
      case 'finance.moneyValue': return isStr(p.label) && Number.isSafeInteger(p.amount) && AMOUNT_KINDS.includes(p.kind);
      case 'finance.comparison': return isStr(p.title) && Array.isArray(p.rows) && p.rows.length <= 50 &&
        p.rows.every(r => isObj(r) && only(r, ['label', 'before', 'after']) && isStr(r.label) && Number.isSafeInteger(r.before) && Number.isSafeInteger(r.after));
      case 'input.slider': return isStr(p.label) && BINDS.slider.includes(p.bind) && [p.min, p.max, p.step, p.value].every(Number.isSafeInteger) &&
        p.step > 0 && p.min <= p.value && p.value <= p.max;
      case 'input.date': return isStr(p.label) && BINDS.date.includes(p.bind) && /^\d{4}-\d{2}-\d{2}$/.test(p.min) && /^\d{4}-\d{2}-\d{2}$/.test(p.value);
      case 'agent.analysis': return isStr(p.text);
      case 'agent.citation': return Array.isArray(p.sources) && p.sources.length <= 10 && p.sources.every(isStr);
      default: return true;
    }
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const won = n => n.toLocaleString('ko-KR') + '원';
  const KIND_LABEL = {fact: '사실', calculated: '계산', estimated: '추정', user_entered: '직접 입력'};

  function renderNode(n) {
    const p = n.props ?? {};
    const kids = (n.children ?? []).map(renderNode).join('');
    switch (n.type) {
      case 'layout.stack': return `<div class="a2ui-stack">${kids}</div>`;
      case 'content.text': return `<p>${esc(p.text)}</p>`;
      case 'content.keyValue': return `<dl>${p.items.map(i => `<dt>${esc(i.label)}</dt><dd>${esc(i.value)}</dd>`).join('')}</dl>`;
      case 'core.card': return `<section class="a2ui-card">${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${kids}</section>`;
      case 'core.badge': return `<span class="badge ${p.tone && p.tone !== 'neutral' ? p.tone : ''}">${esc(p.label)}</span>`;
      case 'core.inlineAlert': return `<div class="alert ${{warning: '', error: 'err', ok: 'ok', info: ''}[p.tone]}" role="status"><strong>${esc(p.title)}</strong>${p.description ? `<br>${esc(p.description)}` : ''}</div>`;
      case 'finance.moneyValue': return `<p class="a2ui-money"><span class="sub">${esc(p.label)} · ${KIND_LABEL[p.kind]}</span><strong>${won(p.amount)}</strong></p>`;
      case 'finance.comparison': return `<div class="a2ui-compare" role="group" aria-label="${esc(p.title)}"><h4>${esc(p.title)}</h4>${p.rows.map(r => {
        const top = Math.max(Math.abs(r.before), Math.abs(r.after), 1), w = v => Math.round(Math.max(0, v) / top * 100);
        const bar = (name, v, cls) => `<div class="cmp"><div class="row"><span>${name}</span><strong>${won(v)}${v < 0 ? ' · 부족' : ''}</strong></div><div class="cmp-track" aria-hidden="true"><i class="${v < 0 ? 'warn' : cls}" style="width:${w(v)}%"></i></div></div>`;
        return `<div class="cmp-group"><p class="sub">${esc(r.label)}</p>${bar('전', r.before, 'before')}${bar('후', r.after, 'after')}</div>`;
      }).join('')}</div>`;
      case 'input.slider': return `<label>${esc(p.label)} · <output>${won(p.value)}</output><input type="range" data-sim="${p.bind}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}"></label>`;
      case 'input.date': return `<label>${esc(p.label)}<input type="date" data-sim="${p.bind}" min="${p.min}" value="${p.value}"></label>`;
      case 'agent.analysis': return `<div class="a2ui-analysis"><span class="badge ai">AI 해석</span><p>${esc(p.text)}</p>${kids}</div>`;
      case 'agent.citation': return p.sources.length ? `<p class="sub">참고 · ${p.sources.map(esc).join(', ')}</p>` : '';
    }
    return '';
  }

  // 검증을 통과한 문서만 HTML로 바꾼다. 실패하면 null → 호출한 쪽이 고정 UI로 대체.
  function render(doc) {
    if (!validate(doc).ok) return null;
    const actions = (doc.actions ?? []).map(a =>
      `<button type="button" class="soft" data-act="a2ui" data-kind="${esc(a.kind)}" data-target="${esc(a.target)}">${esc(a.label)}</button>`).join('');
    return `<div class="a2ui">${doc.body.map(renderNode).join('')}${actions ? `<div class="a2ui-actions">${actions}</div>` : ''}</div>`;
  }

  // 모델은 금액을 직접 쓰지 못한다. 앱이 계산한 facts의 ID(ref)만 가리키고, 여기서 실제 값으로 바꾼다.
  // 모르는 ref, 직접 쓴 금액(amount/before/after 숫자)이 있으면 null.
  function resolve(doc, facts) {
    if (!isObj(doc) || !isObj(facts)) return null;
    const fact = ref => (typeof ref === 'string' && Object.hasOwn(facts, ref)) ? facts[ref] : null;
    const out = JSON.parse(JSON.stringify(doc));
    let bad = false;
    const walk = n => {
      if (!isObj(n)) return;
      const p = n.props;
      if (n.type === 'finance.moneyValue' && isObj(p)) {
        const f = 'amount' in p || 'kind' in p ? null : fact(p.ref);
        if (!f) bad = true; else n.props = {label: p.label ?? f.label, amount: f.amount, kind: f.kind};
      }
      if (n.type === 'finance.comparison' && isObj(p) && Array.isArray(p.rows)) {
        p.rows = p.rows.map(r => {
          const b = isObj(r) ? fact(r.before) : null, a = isObj(r) ? fact(r.after) : null;
          if (!b || !a) { bad = true; return r; }
          return {label: r.label, before: b.amount, after: a.amount};
        });
      }
      if (Array.isArray(n.children)) n.children.forEach(walk);
    };
    if (!Array.isArray(out.body)) return null;
    out.body.forEach(walk);
    return bad ? null : out;
  }

  // 본문 글에 4자리 이상 숫자가 있으면(금액을 직접 쓴 것) 거부한다. 금액은 카드로만 보여준다.
  function textHasNumbers(doc) {
    let found = false;
    const walk = n => {
      const p = n.props ?? {};
      for (const k of ['text', 'title', 'description']) if (typeof p[k] === 'string' && /\d[\d,]{3,}/.test(p[k])) found = true;
      (n.children ?? []).forEach(walk);
    };
    (doc.body ?? []).forEach(walk);
    return found;
  }

  const api = {validate, render, resolve, textHasNumbers, LIMIT, TARGETS, NODE_TYPES: Object.keys(NODES)};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.A2UI = api;
})(globalThis);
