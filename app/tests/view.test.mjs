import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data, randomDraft} from './load.mjs';
import {sprites, card, teams, buildPage, planPage, dataPage} from '../src/view.js';
import {suggestPicks, suggestTurn, suggestBans} from '../src/pick.js';
import {readComp} from '../src/team.js';
import {makeBuild} from '../src/build.js';
import {makePlan} from '../src/play.js';
import {itemChange, freshPatches, noUpdates, applyUpdates} from '../src/patch.js';

const art = sprites(JSON.parse(fs.readFileSync(new URL('../assets/pictures.json', import.meta.url))));
const clean = (html, at) => {
  assert.doesNotMatch(html, /undefined|NaN|\[object|>null</, at);
  for (const t of ['li', 'ul', 'ol', 'div', 'section', 'button', 'p', 'details', 'article']) assert.equal(html.split(new RegExp(`<${t}[ >]`)).length, html.split(`</${t}>`).length, `${at}: thẻ ${t} không đóng đủ`);
};

test('600 đội hình ngẫu nhiên: trang nào cũng dựng ra được, không lòi chữ của máy', () => {
  for (let i = 0; i < 600; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), at = `#${i} ${d.me}`, us = [d.me, ...Object.values(d.allies)], foe = Object.values(d.enemies);
    const page = {name: d.me, lane: d.lane, note: null, change: n => itemChange(data, n), editing: false, mode: 'match'};
    clean(buildPage(art, data, {...page, build: makeBuild(data, d)}), at);
    clean(planPage(art, data, {...page, plan: makePlan(data, d), red: null}), at);
    clean(teams(readComp(data, us, {...d.allies, [d.lane]: d.me}), readComp(data, foe, d.enemies)), at);
    if (i % 10) continue;
    const open = {...d, me: null};
    for (const [kind, list] of [['me', suggestPicks(data, open).picks], ['turn', suggestTurn(data, open, 'allies').picks], ['foe', suggestTurn(data, open, 'enemies').picks], ['ban', suggestBans(data, open)]]) {
      for (const s of list) clean(card(art, data, s, {kind, first: true, open: true, how: kind !== 'ban'}), at);
    }
  }
});

test('tên người dùng tự nhập không chạy được thành mã', () => {
  const evil = '<img src=x onerror=alert(1)>', u = {...noUpdates(), champions: {[evil]: {like: 'Vi', lanes: ['jungle']}}, items: {[evil]: {like: 'Black Cleaver'}}}, now = applyUpdates(data, u);
  const html = dataPage(art, now, {updates: u, pool: {[evil]: 2}, paste: null, opt: {only: false}, keys: new Set(), fresh: freshPatches(now)});
  assert.doesNotMatch(html, /<img/);
  clean(html, 'trang cập nhật');
});
