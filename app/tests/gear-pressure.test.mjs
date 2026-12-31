import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, LANES} from './load.mjs';
import {makeBuild} from '../src/build.js';
import {canBuy} from '../src/shop.js';

const pick = names => Object.fromEntries(names.map((n,i) => [LANES[i],n]));
const heavy = ['Ornn','Sion','Galio',"Cho'Gath",'Braum'];
const light = ['Teemo','Lee Sin','Lux','Ezreal','Janna'];
const make = (me,lane,team) => draft({me,lane,enemies:pick(team)});
const items = b => b.items.map(i => i.name).filter(n => !data.items[n].boots);

test('đội nhiều máu và kháng cao cần xuyên trước lúc địch hoàn tất bộ phòng thủ', () => {
  for (const me of ['Ekko','Galio','Mel','Ryze','Swain','Twisted Fate','Veigar']) {
    const b = makeBuild(data,make(me,'mid',heavy));
    assert.ok(items(b).slice(0,3).some(n => data.items[n].group === 'magicPen'),me);
  }
  for (const me of ['Camille','Olaf','Sett']) {
    const b = makeBuild(data,make(me,'baron',heavy));
    assert.ok(items(b).includes('Black Cleaver'),me);
    assert.match(b.items.find(x => x.name === 'Black Cleaver').note,/giảm giáp/i);
    assert.ok(!items(makeBuild(data,make(me,'baron',light))).includes('Black Cleaver'),me);
  }
});

test('nhánh chống áp sát và sát thương hỗn hợp giữ ô đầu, đủ sáu món hợp lệ', () => {
  for (const [me,foes,item,skip] of [
    ['Kennen',['Riven',"Kha'Zix",'Zed','Draven','Pyke'],"Zhonya's Hourglass",'Hextech Rocketbelt'],
    ['Yasuo',['Rumble','Lee Sin','Syndra','Ezreal','Zyra'],"Wit's End",'Maw of Malmortius'],
  ]) for (const lane of ['mid','baron']) {
    const d = make(me,lane,foes), b = makeBuild(data,d);
    assert.ok(b.useAlt && b.why,me);
    assert.ok(items(b).slice(0,3).includes(item),me);
    assert.ok(!items(b).includes(skip));
    for (const mode of ['match','ahead','behind']) {
      const other = makeBuild(data,d,mode), names = other.items.map(i => i.name);
      assert.equal(names.length,6);
      assert.equal(names[0],items(b)[0]);
      assert.ok(names.every((n,i) => canBuy(data.items,lane,names.slice(0,i),n)));
    }
    assert.equal(makeBuild(data,make(me,lane,foes.slice(0,1))).useAlt,false);
    assert.equal(makeBuild(data,make(me,lane,heavy)).useAlt,false);
  }
});

test('chỉ đổi hai ô cuối của địch cũng đổi dự báo kháng, giữ nguyên đội tham chiếu', async () => {
  const {coreOf} = await import('../src/tell.js');
  const {resistancePressure} = await import('../../lab/gear-pressure.js');
  const core = coreOf(data), d = make('Ekko','mid',heavy);
  const builds = structuredClone(core.builds);
  for (const n of heavy) for (const b of Object.values(builds[n])) b.items.splice(3,2,'Ruby Crystal','Amplifying Tome');
  assert.equal(resistancePressure(core,d).key,'mr');
  assert.equal(resistancePressure({...core,builds,yard:core},d),null);
  assert.equal(resistancePressure(core,make('Ekko','mid',heavy.slice(0,4))),null);
});
