const assert = require('node:assert/strict');
const {speakable, NOTICE} = require('./voice.js');
// 금액이 든 문장은 읽지 않고 화면 안내로 대신한다
assert.equal(speakable('생활비가 줄어요. 710,000원이 남아요. 확인해 주세요.'), '생활비가 줄어요. 확인해 주세요. ' + NOTICE);
assert.equal(speakable('보호 자금은 따로 남겨 두는 돈이에요.'), '보호 자금은 따로 남겨 두는 돈이에요.');
assert.equal(speakable('710000원이에요.'), NOTICE);
assert.equal(speakable('설명이에요.', true), '설명이에요. ' + NOTICE); // 카드가 있으면 항상 화면 안내
assert.ok(!/[*#<>]/.test(speakable('**굵게** <b>태그</b>.')));
assert.ok(speakable('가나다. '.repeat(40)).length <= 140 + NOTICE.length + 1); // 길면 두 문장·140자까지
const {amounts} = require('./voice.js');
assert.deepEqual(amounts('운동화 18만 원 살까'), [180000]);
assert.deepEqual(amounts('180,000원이야'), [180000]);
assert.deepEqual(amounts('십팔만 원'), [180000]);
assert.deepEqual(amounts('오천원 그리고 이십만원'), [5000, 200000]);
assert.deepEqual(amounts('결혼식이 생겼어'), []);
console.log('voice ok');
