// 로컬 RAG: 문서 조각(chunk)을 글자 2-gram BM25로 검색한다. 외부 호출 없음.
// ponytail: 의미 검색(임베딩)이 아니라 어휘 일치 검색. 말바꿈에 약하면 embed 점수를 합치는 식으로 확장.
const grams = text => {
  const s = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ');
  const out = [];
  for (const w of s){ if (w.length === 1) out.push(w); for (let i = 0; i < w.length - 1; i++) out.push(w.slice(i,i + 2)); }
  return out;
};

export function buildIndex(chunks){
  const docs = chunks.map(chunk => {
    const tf = new Map();
    for (const g of grams(chunk.title + ' ' + chunk.text)) tf.set(g,(tf.get(g) || 0) + 1);
    return {chunk, tf, len:[...tf.values()].reduce((a,b) => a + b,0)};
  });
  const df = new Map();
  for (const d of docs) for (const g of d.tf.keys()) df.set(g,(df.get(g) || 0) + 1);
  return {docs, df, avg:docs.reduce((a,d) => a + d.len,0) / (docs.length || 1)};
}

// 질문과 겹치는 2-gram이 충분한 조각만 돌려준다. 근거가 없으면 빈 배열(= "확인할 수 없어요").
export function search(index, query, {k = 3, minScore = 3, minHits = 2} = {}){
  const q = [...new Set(grams(query))], n = index.docs.length;
  return index.docs.map(({chunk, tf, len}) => {
    let score = 0, hits = 0;
    for (const g of q){
      const f = tf.get(g); if (!f) continue;
      hits++;
      const idf = Math.log(1 + (n - index.df.get(g) + .5) / (index.df.get(g) + .5));
      score += idf * f * 2.2 / (f + 1.2 * (.5 + .5 * len / index.avg));
    }
    return {chunk, score, hits};
  }).filter(r => r.hits >= minHits && r.score >= minScore).sort((a,b) => b.score - a.score).slice(0,k);
}

// 마크다운을 제목 단위로 나누고, 불릿·표 행·번호 줄·문단 하나를 조각으로 만든다.
export function chunkMarkdown(md, include = () => true){
  const chunks = [];
  let section = '';
  for (const raw of md.split('\n')){
    const head = /^#{2,3}\s+(.+)/.exec(raw);
    if (head){ section = head[1].trim(); continue; }
    if (!section || !include(section)) continue;
    const line = raw.trim();
    if (!line || /^\|[-\s|]+\|$/.test(line) || /^\|\s*(범위|수준)\s*\|/.test(line)) continue;
    const text = line.replace(/^(?:[-*]|\d+\.)\s+/,'').replace(/^\||\|$/g,'').split('|').map(c => c.trim()).join(' · ');
    if (text.length >= 12) chunks.push({title:'PRD ' + section, text:text.slice(0,600)});
  }
  return chunks;
}
