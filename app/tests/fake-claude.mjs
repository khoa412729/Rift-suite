// Claude giả để thử bản dùng với AI: nhớ lại mọi lần gọi, trả lời từng dòng một, có thể chậm, hỏng hoặc bị từ chối.
// Chạy trong trang (addInitScript) nên không dùng được thứ gì bên ngoài hàm này.
export function fakeClaude({fail = {}, slow = 0, images = true, missing = false, reading = null} = {}) {
  const calls = window.calls = [], hold = window.hold = {fail, slow};
  const PLAN = `## thang
Giữ Jinx sống sót tới cuối giao tranh. Bạn mở giao tranh rồi quay lại chặn Kha'Zix.
## duong
Bắt đầu từ bùa phía Baron, gank đường Rồng trước: Ziggs không có chiêu cơ động.
Giữ E cho Kha'Zix khi gặp trong rừng.
## giao-tranh
Lăn tới Ziggs, dùng E rồi W khi Orianna đã đặt quả cầu lên bạn.
Không đuổi theo Ahri sau khi Ahri dùng R.
## doi-thu
Kha'Zix | Đi cùng đồng đội, dùng E ngay khi Kha'Zix nhảy vào Jinx.
Ahri | Đứng sau lính để chặn E.
Mordekaiser | Khi bị R tách ra, lăn vòng quanh cho hết thời gian.
Thresh | Giữ Q để né móc.
Ziggs | Áp sát ngay sau khi Ziggs dùng W.
## trang-bi
[[Áo Choàng Hắc Quang]] | dọn rừng và chống ba nguồn sát thương phép
[[Giày Thủy Ngân]] | rút ngắn mê hoặc của Ahri
[[Giáp Thiên Nhiên]] | chịu được Ziggs cấu rỉa
[[Giáp Gai]] | phản sát thương của Kha'Zix
[[Vòng Sắt Cổ Tự]] | thêm lá chắn phép
[[Chiến Giáp Rực Đỏ]] | cân bằng hai loại kháng
## loi-the
[[Giáp Thiên Nhiên]] [[Trái Tim Khổng Thần]]
Xâm nhập rừng Kha'Zix cùng Lulu.
## bat-loi
[[Dây Chuyền Iron Solari]] [[Lời Thề Hiệp Sĩ]]
Ở cạnh Jinx, chỉ mở giao tranh khi địch vào trước.
## doi-do
[[Khiên Băng Randuin]] | [[Chiến Giáp Rực Đỏ]] | Kha'Zix có nhiều mạng hạ gục.
## dau-tran
Dọn đủ sáu bãi rồi gank đường Rồng.
## giua-tran
Đi cùng Lulu khi kiểm soát tầm nhìn quanh Rồng.
## cuoi-tran
Chỉ mở giao tranh khi Jinx đã ở sau lưng.
## muc-tieu
Phút 6 | Tranh Rồng cùng Jinx và Lulu, chặn lối vào của Kha'Zix.
Cắm mắt | Đặt mắt ở lối vào rừng địch phía Rồng.`;
  const PICK = "## nen-chon\nRammus | E giữ chân Kha'Zix và Ahri, Orianna nối R | W ít tác dụng trước sát thương phép\nVi | R bám theo Ahri dù Ahri lướt | Dễ bị Thresh chặn\nTướng Lạ | không có thật\nAmumu | Khống chế cả nhóm cho Orianna\n## nen-tranh\nEvelynn | Lulu và Thresh bảo vệ mục tiêu quá tốt";
  const BAN = '## nen-cam\nZed | Jinx không có chiêu cơ động\nNocturne | Bay thẳng vào Jinx\nMaster Yi | Dọn cả đội khi thiếu khống chế';
  const ASK = 'Ở gần Jinx và bỏ ý định xâm nhập rừng.\n- Mua [[Dây Chuyền Iron Solari]] ngay sau trang bị đầu.\n- Nhường **bùa** khi Kha\'Zix lộ diện phía đối diện.';
  const READ = reading ?? {allies: [{name: 'Garen', lane: 'baron'}, {name: 'Rammus', lane: 'jungle'}, {name: 'Orianna', lane: 'mid'}, {name: 'Jinx', lane: 'dragon'}, {name: 'Lulu', lane: 'support'}], enemies: [{name: 'Mordekaiser', lane: 'baron'}, {name: "Kha'Zix", lane: 'jungle'}, {name: 'Ahri', lane: 'mid'}, {name: 'Ziggs', lane: 'dragon'}, {name: 'Thresh', lane: 'support'}], bans: {allies: ['Zed'], enemies: ['Vayne']}, me: 'Rammus', unsure: ['Ziggs']};
  const kindOf = input => Array.isArray(input) ? 'ask' : input.includes('## nen-chon') ? 'pick' : input.includes('## nen-cam') ? 'ban' : input.includes('## thang') ? 'analysis' : 'read';
  async function answer(input, opt = {}) {
    const kind = kindOf(input), text = {ask: ASK, pick: PICK, ban: BAN, analysis: PLAN, read: JSON.stringify(READ)}[kind], stopped = () => { if (opt.signal?.aborted) throw {code: 'cancelled', message: 'aborted'}; };
    calls.push({kind, input: typeof input === 'string' ? input : JSON.stringify(input), images: opt.images ? [...opt.images].length : 0, cache: opt.cache, tier: opt.modelTier ?? null});
    await new Promise(r => setTimeout(r, 5));
    if (hold.fail[kind]) throw {message: 'x', ...hold.fail[kind]};
    let done = '';
    for (const line of text.split('\n')) {
      if (hold.slow) await new Promise(r => setTimeout(r, hold.slow));
      while (hold.stuck && !opt.signal?.aborted) await new Promise(r => setTimeout(r, 10));
      stopped();
      const delta = (done ? '\n' : '') + line;
      done += delta;
      opt.onText?.({text: done, delta});
    }
    return done;
  }
  const sample = async (input, opt) => ({text: await answer(input, opt), truncated: false, modelTierApplied: 'default'});
  sample.json = async (input, opt) => JSON.parse(await answer(input, opt));
  sample.limits = async () => ({maxPromptBytes: 262144, ...images ? {images: {maxCount: 5, maxInputBytes: 2e7, mediaTypes: ['image/png', 'image/jpeg']}} : {}});
  window.claude = {use: async name => name === 'sample' && !missing ? sample : null};
}
