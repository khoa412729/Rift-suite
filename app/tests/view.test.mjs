import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data, randomDraft} from './load.mjs';
import {STEPS, sprites, card, banRow, setupBody, teams, buildPage, briefPage, planPage, dataPage} from '../src/view.js';
import {suggestPicks, suggestTurn, suggestBans} from '../src/pick.js';
import {readComp} from '../src/team.js';
import {makeBuild} from '../src/build.js';
import {makePlan, makeBrief, whenFed} from '../src/play.js';
import {itemChange, freshPatches, noUpdates, applyUpdates} from '../src/patch.js';
import {newMatch, setUp} from '../src/draft.js';

const art = sprites(JSON.parse(fs.readFileSync(new URL('../assets/pictures.json', import.meta.url))));
const clean = (html, at) => {
  assert.doesNotMatch(html, /undefined|NaN|\[object|>null</, at);
  for (const t of ['li', 'ul', 'ol', 'div', 'section', 'button', 'p', 'details', 'article']) assert.equal(html.split(new RegExp(`<${t}[ >]`)).length, html.split(`</${t}>`).length, `${at}: thẻ ${t} không đóng đủ`);
};

test('600 đội hình ngẫu nhiên: trang nào cũng dựng ra được, không lòi chữ của máy', () => {
  for (let i = 0; i < 600; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), at = `#${i} ${d.me}`, us = [d.me, ...Object.values(d.allies)], foe = Object.values(d.enemies);
    const page = {name: d.me, lane: d.lane, note: null, change: n => itemChange(data, n), editing: false, mode: 'match'};
    const build = makeBuild(data, d), plan = makePlan(data, d);
    for (const [step] of STEPS.build) clean(buildPage(art, data, {...page, build, step}), `${at} ${step}`);
    clean(briefPage(art, data, {...page, build, plan, brief: makeBrief(data, d, plan)}), `${at} trước trận`);
    for (const [step] of STEPS.plan) clean(planPage(art, data, {...page, plan, red: null, step}), `${at} ${step}`);
    if (foe.length) clean(planPage(art, data, {...page, plan, red: null, step: 'cases', fed: whenFed(data, d, plan, foe[i % foe.length])}), `${at} khu thử`);
    clean(teams(readComp(data, us, {...d.allies, [d.lane]: d.me}), readComp(data, foe, d.enemies)), at);
    if (i % 10) continue;
    const open = {...d, me: null};
    for (const [kind, list] of [['me', suggestPicks(data, open).picks], ['turn', suggestTurn(data, open, 'allies').picks], ['foe', suggestTurn(data, open, 'enemies').picks]]) {
      for (const s of list) {
        const html = card(art, data, s, {kind, first: true, open: true}), said = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(m => m[1]);
        clean(html, at);
        assert.equal(new Set(said).size, said.length, `${at} ${s.name}: mở Chi tiết không nhắc lại lý do đã hiện`);
      }
    }
    for (const s of suggestBans(data, open)) clean(banRow(art, s, 'allies'), at);
    clean(setupBody(art, {match: {...setUp(newMatch({}), {turns: i % 20 === 0, first: i % 40 === 0, slot: i / 10 % 5, lane: d.lane}), plan: d.me}, opt: {meta: 1, only: false}, open: true, pool: i % 20 ? {} : {[d.me]: 2, Vi: 1}}), at);
  }
});

test('tên người dùng tự nhập không chạy được thành mã', () => {
  const evil = '<img src=x onerror=alert(1)>', u = {...noUpdates(), champions: {[evil]: {like: 'Vi', lanes: ['jungle']}}, items: {[evil]: {like: 'Black Cleaver'}}}, now = applyUpdates(data, u);
  const pages = {'trang cập nhật': dataPage(art, now, {updates: u, paste: null, keys: new Set(), fresh: freshPatches(now)}), 'thiết lập': setupBody(art, {match: {...newMatch({}), plan: evil}, opt: {meta: 1, only: false}, open: false, pool: {[evil]: 2}})};
  for (const [at, html] of Object.entries(pages)) { assert.doesNotMatch(html, /<img/, at); assert.match(html, /&lt;img/, at); clean(html, at); }
});
