import test from 'node:test';
import assert from 'node:assert/strict';
import {YI_LIVE, YUUMI_LIVE} from '../live.mjs';
import {gradeLive} from '../run.mjs';
import {loadData} from '../../../app/build.mjs';

/** Những tình hình giữa trận mà Strat hiện chưa trả lời được. Làm được câu nào thì xóa câu đó khỏi đây; không được thêm câu mới vào. */
const OPEN = [];

test('bộ đề giữa trận hợp lệ: mã không trùng, tướng có thật, người được ghi là mạnh hay vắng mặt có trong trận', () => {
  const {champions, items} = loadData();
  for (const cases of [YI_LIVE, YUUMI_LIVE]) {
    assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
    for (const c of cases) for (const {foe, ally, away = [], bought = []} of c.each ?? [c.live]) {
      const us = Object.values(c.d.allies), them = Object.values(c.d.enemies), names = [c.d.me, ...us, ...them];
      assert.ok(names.every(n => champions[n]) && new Set(names).size === 10, c.id);
      assert.ok((!foe || them.includes(foe)) && (!ally || us.includes(ally)) && away.every(n => names.includes(n) && n !== c.d.me) && bought.every(n => items[n]), `${c.id} ${JSON.stringify({foe, ally, away, bought})}`);
    }
  }
});

test('giữa trận: Master Yi và Yuumi được trả lời theo tình hình vừa ghi', () => {
  for (const cases of [YI_LIVE, YUUMI_LIVE]) assert.deepEqual(gradeLive(cases).filter(c => !c.ok).map(c => `${c.group} ${c.id}`), OPEN);
});
