import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike, grind} from '../score.js';
import {bladeEvent} from '../spellblade.js';

const {core} = loadData();
const wear = (name, hero = 'Vi', rest = [], c = core) => unit(c, hero, [name, ...rest]);
const hit = (u, e = {}) => bladeEvent(core, u, {kind: 'attackHit', target: 'champion', hp: 3000, first: true, sinceCast: 1, readyAtCast: true, ...e});
const close = (x, y) => assert.ok(Math.abs(x-y) < 1e-6, x + ' khác ' + y);

test('Kiếm Phép dùng một lượt, hồi sau đòn và hết cửa sổ sau 10 giây', () => {
  for (const name of core.shop.groups.spellblade) {
    const u = wear(name);
    assert.equal(hit(u, {sinceCast: 9.999}).cooldown, 1.5, name);
    for (const bad of [{kind:'attack'}, {kind:'onHit'}, {first:false}, {readyAtCast:false}, {sinceCast:10}, {sinceCast:-1}, {sinceCast:NaN}, {target:'unknown'}]) assert.equal(hit(u,bad),null,name);
  }
  assert.equal(hit(wear('Sheen','Vi',['Trinity Force'])),null);
});

test('đòn trúng đúng loại sát thương, tách hồi máu và đòn lặp có độ trễ', () => {
  for (const [name, k, mult] of [['Sheen','physical',1],['Trinity Force','physical',2],['Lich Bane','magic',0.75]]) {
    const u=wear(name), v=mult*u.base + (k==='magic' ? 0.5*u.ap : 0);
    close(hit(u)[k],v);
    close(hit(u,{target:'structure'})[k],v*0.5);
  }
  const dusk=wear('Dusk and Dawn'), d=hit(dusk);
  close(d.magic,0.75*dusk.base+0.1*dusk.ap);
  close(d.heal,0.03*dusk.bhp+0.1*dusk.ap);
  assert.deepEqual(d.repeat,{onHit:1,delay:0.2,attack:false});
  const ice=wear('Iceborn Gauntlet'), zone=hit(ice);
  close(zone.physical,ice.base+0.25*ice.bar);
  close(zone.radius,180+0.55*ice.bar);
  assert.deepEqual([zone.damageRadius,zone.slow,zone.seconds],[180,0.3,2]);
});

test('Búa Rìu tách sàn, trần quái, hồi trên tướng và hệ số đánh xa', () => {
  for (const [n, rate, heal, low] of [['Vi',0.1,0.06,0.9],['Jinx',0.07,0.025,0.5]]) {
    const u=wear('Divine Sunderer',n);
    close(hit(u).physical,3000*rate);
    close(hit(u).heal,3000*heal);
    close(hit(u,{hp:100}).physical,1.25*u.base);
    close(hit(u,{hp:100}).heal,low*u.base);
    for (const target of ['epic','monster']) {
      const x=hit(u,{hp:30000,target});
      close(x.physical,2.25*u.base);
      assert.equal(x.heal,0);
    }
    assert.equal(hit(u,{hp:null}),null);
  }
});

test('Lưỡi Hái dùng chí mạng thực, không tự chọn cơ sở hoàn năng lượng', () => {
  for (const [add,flat] of [[0,20],[25,40],[100,80]]) {
    const u=wear('Essence Reaver','Jinx',['=crit'+add]);
    close(hit(u).physical,u.base*1.35+flat);
    assert.equal(hit(u).mana,null);
    close(hit(u,{manaBasis:100}).mana,50);
  }
});

test('đổi riêng hồi nội tại làm đổi cả phép so đồ và đánh quái, không tác động món khác', () => {
  const name='Lich Bane', c={...core,items:{...core.items,[name]:core.items[name].replace('cd1.5','cd60')}};
  const foe={hp:3000,mr:0,armor:0,sum:()=>0};
  for (const fn of [(k,u)=>strike(k,u,foe).m,(k,u)=>grind(k,u,foe)]) {
    assert.ok(fn(core,wear(name,'Ezreal'))>fn(c,wear(name,'Ezreal',[],c)));
    close(fn(core,wear('Sheen')),fn(c,wear('Sheen','Vi',[],c)));
  }
});

test('phần sát thương Búa Rìu phụ thuộc đòn trúng cũng giữ sàn khi máu đích thấp', () => {
  const u = wear('Divine Sunderer');
  const dealt = hp => strike(core, u, {hp, mr:0, armor:0, sum:()=>0}).carried;
  assert.ok(dealt(100) > 0);
  close(dealt(100), dealt(200));
  close(dealt(100) / dealt(3000), u.base * 1.25 / 300);
});
