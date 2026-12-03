// 검색 품질 평가셋: 질문 → 상위 3개 안에 있어야 할 출처. 범위 밖 질문은 빈 결과여야 한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildIndex, chunkMarkdown, search} from './rag.mjs';

const md = readFileSync(new URL('../docs/prd/FINO_PRD_v1.0.md', import.meta.url), 'utf8');
const curated = [
  {title:'사용 가능 생활비', text:'현금성 잔액에서 남은 필수 지출, 보호 자금, 목표 예약액, 비정기 예산, 반영된 예정 지출을 차감해 계산합니다.'},
  {title:'보호 자금', text:'보호 자금과 비정기 지출 예산은 별개입니다. 보호 자금 변경에는 별도 승인이 필요합니다.'},
  {title:'계획 승인', text:'예산·목표·업무는 확인 화면의 명시적 승인 후에만 저장합니다. FINO는 실제 송금이나 결제를 수행하지 않습니다.'},
];
const index = buildIndex([...curated, ...chunkMarkdown(md, s => /^(5\.|8\.|9\.|14\.)/.test(s))]);
const titles = q => search(index, q).map(r => r.chunk.title);

const evalSet = [
  ['보호 자금 기준이 뭐야?', '보호 자금'],
  ['사용 가능 생활비는 어떻게 계산해?', '사용 가능 생활비'],
  ['하루 평균 생활비는 어떻게 구해?', 'PRD 8. 금융 계산 정책'],
  ['입금 전 월급도 잔액에 더해져?', 'PRD 8. 금융 계산 정책'],
  ['승인은 언제 만료돼?', 'PRD 9. AI 권한 및 상태 정책'],
  ['AI가 송금이나 결제를 해줘?', '계획 승인'],
  ['외부 금융 실행은 가능해?', 'PRD 9. AI 권한 및 상태 정책'],
  ['경조사 비용은 제목만 보고 정해?', 'PRD 5.1 대표: 경조사 발생 → 예산 재설계 → 정산'],
  ['재원이 부족하면 어떻게 보여줘?', 'PRD 5.1 대표: 경조사 발생 → 예산 재설계 → 정산'],
  ['반복 업무는 뭘 자동으로 해?', 'PRD 5.4 업무 위임'],
  ['이미지 가격이 잘못 읽히면?', 'PRD 14. Edge Case 및 운영 정책'],
  ['API 요청이 429로 실패하면?', 'PRD 14. Edge Case 및 운영 정책'],
];
const misses = evalSet.filter(([q, want]) => !titles(q).includes(want));
console.log(`recall@3 ${evalSet.length - misses.length}/${evalSet.length}`, misses.map(m => m[0]));
assert.ok(evalSet.length - misses.length >= evalSet.length - 1, '검색 품질이 기준 아래예요'); // 12문항 중 11개 이상

// 범위 밖 질문엔 근거를 억지로 붙이지 않는다
for (const q of ['오늘 날씨 어때?', '비트코인 사도 돼?', '맛집 추천해 줘']) assert.deepEqual(titles(q), [], q);
console.log('rag ok');
