// Cách hoạt động của từng chiêu, đối chiếu với phần mô tả trong game (ảnh của chủ dự án, bản 7.3h) và trang Projectile của League of Legends Wiki.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from '../../lab/read.js';

const champions = JSON.parse(fs.readFileSync(new URL('../champions.json', import.meta.url), 'utf8'));
const kit = Object.entries(champions).flatMap(([n, r]) => 'PQWER'.split('').map(k => ({at: `${n} ${k}`, f: read(r[k])}))), of = at => kit.find(k => k.at === at).f, all = w => kit.filter(k => k.f.has.has(w)).map(k => k.at);
const every = (list, w, yes = true) => { for (const at of list) assert.equal(of(at).has.has(w), yes, `${at}: ${yes ? 'thiếu' : 'thừa'} ${w}`); };

test('phải bắn trúng mới lướt được thì ghi needshit; tự lướt được thì không', () => {
  every(['Amumu Q', 'Lee Sin Q', 'Leona E', 'Thresh Q', 'Vex R', 'Jayce Q'], 'needshit');
  // Mỏ neo của Nautilus móc vào địa hình cũng kéo tới được.
  every(['Nautilus Q'], 'needshit'); every(['Nautilus Q'], 'terrain');
  // Akali E và Caitlyn E bật lùi ngay khi dùng, Sylas E lướt trước rồi mới quăng xích.
  every(['Akali E', 'Caitlyn E', 'Sylas E', 'Galio E', 'Vi Q'], 'needshit', false);
});

test('chiêu dừng ở đơn vị đầu tiên thì lính chắn được; dừng ở tướng đầu tiên thì đi xuyên lính', () => {
  every(['Ahri E', 'Morgana Q', 'Blitzcrank Q', 'Thresh Q', 'Nautilus Q', 'Amumu Q', 'Lee Sin Q', 'Karma Q', 'Jinx W', 'Ezreal Q', 'Corki R', 'Lucian W', 'Kayle Q', 'Rakan Q', 'Samira Q'], 'first');
  every(['Ashe R', 'Jhin W', 'Jhin R', 'Varus R', 'Urgot R', 'Urgot E', 'Vex R', 'Fizz R', 'Jinx R', 'Graves R', 'Ezreal W', 'Vi Q'], 'firstc');
  every(['Lux Q', 'Lux R', 'Caitlyn Q', 'Ezreal R', 'Sivir Q', 'Ahri Q', 'Seraphine R'], 'first', false);
  for (const {at, f} of kit) {
    assert.ok(!(f.has.has('first') && f.has.has('firstc')), at);
    if (f.has.has('first') || f.has.has('firstc')) assert.ok(f.has.has('shot') || f.has.has('aimed'), `${at}: dừng ở mục tiêu đầu tiên thì phải là chiêu bắn đi`);
  }
});

test('đạn bay thì tường gió và khiên chắn đạn chặn được; tia sáng, cú lướt và mặt đất nứt thì không', () => {
  every(['Ahri E', 'Annie Q', 'Caitlyn R', 'Veigar R', 'Vayne E', 'Tristana R', 'Ezreal R', 'Ashe R', 'Leona E', 'Thresh Q', 'Miss Fortune R', 'Katarina Q', 'Akali E', 'Lux Q', 'Jinx R', 'Sylas E'], 'bolt');
  // Danh sách ngoại lệ của wiki, và những cú lướt bằng chính thân mình.
  every(['Alistar E', 'Annie W', 'Aurora E', 'Bard R', "Cho'Gath W", 'Corki E', 'Ekko W', 'Jarvan IV Q', 'Kassadin E', 'Kennen W', 'Lucian Q', 'Lux R', 'Mordekaiser E', 'Nautilus R', 'Nilah Q', 'Ornn W', 'Pantheon R', 'Rell Q', 'Rumble Q', 'Senna Q', 'Sett W', 'Singed W', 'Swain Q', 'Syndra W', 'Twitch E', "Vel'Koz R", 'Volibear E', 'Wukong E', 'Xin Zhao W', 'Yunara W', 'Ziggs R', 'Vi Q', 'Galio E', 'Gragas E', 'Urgot E'], 'bolt', false);
  assert.ok(all('bolt').length > 100);
});

test('chọn thẳng mục tiêu thì ghi aimed', () => every(['Brand R', 'Camille R', 'Akshan R', 'Akali R', 'Caitlyn R', "Rek'Sai E", 'Fiora R', 'Darius R', 'Mordekaiser R'], 'aimed'));

test('chiêu phải nhắm hướng hoặc nhắm điểm từ xa đều ghi shot, kể cả khi xuyên qua nhiều mục tiêu', () => {
  every(['Caitlyn Q', 'Ezreal R', 'Lux R', 'Sivir Q', 'Lucian R', 'Kayle Q', 'Graves Q', 'Nami Q', "Cho'Gath Q", 'Syndra Q', 'Seraphine R', 'Ambessa R', 'Olaf Q', 'Gwen R', 'Irelia R', 'Brand W'], 'shot');
  // Tác dụng quanh chính mình hoặc chọn thẳng mục tiêu thì không phải nhắm.
  every(['Amumu R', 'Riven W', 'Annie Q', 'Darius R', 'Garen E'], 'shot', false);
  for (const {at, f} of kit) if (f.has.has('aimed')) assert.ok(!f.has.has('shot'), `${at}: vừa chọn thẳng mục tiêu vừa phải nhắm hướng`);
});

test('từng dữ kiện trước đây ghi thiếu hoặc ghi sai', () => {
  // Quả cầu lăn và quả cầu tuyết là chạy nhanh lên, không phải cú lướt; đổi chỗ với bóng là dịch chuyển tức thời.
  every(['Rammus Q', 'Nunu & Willump W', 'Zed W'], 'dash', false);
  every(['Katarina R', 'Singed R', 'Varus E'], 'grievous');
  every(['Ashe W', 'Kalista E', 'Nunu & Willump E'], 'slow');
  every(['Ryze R'], 'channel');
  every(['Zoe R'], 'back');
  every(['Mordekaiser R'], 'cond', false);
  every(['Evelynn P'], 'sneak');
  every(['Ashe Q', 'Shyvana R', 'Yunara Q', 'Zoe W'], 'nocd');
});

test('không chiêu hay nội tại nào để trống', () => {
  assert.deepEqual(Object.entries(champions).flatMap(([n, r]) => 'PQWER'.split('').filter(k => !r[k].trim()).map(k => `${n} ${k}`)), []);
  // Đủ số lần dùng chiêu, đủ đòn đánh hoặc đủ nộ thì chiêu kế tiếp mạnh lên; phần mạnh lên đã ghi ở từng chiêu.
  every(['Karma P', 'Pantheon P', 'Renekton P'], 'boost');
  every(['Vladimir P'], 'hpfromap'); every(['Vladimir P'], 'apfromhp');
  every(['Garen W'], 'ten'); every(['Akshan W'], 'avenge'); every(["Kai'Sa R"], 'marked');
});
