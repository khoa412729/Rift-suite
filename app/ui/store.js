// Lưu trên máy của người chơi. Trình duyệt chặn lưu thì mọi thứ vẫn dùng được, chỉ không giữ lại sau khi đóng.
export const KEY = {match: 'rift-suite-tran', pool: 'rift-suite-tuong-tu', updates: 'rift-suite-cap-nhat', ai: 'rift-suite-ai'};
/** Bản sao trong tên của thẻ đang mở, còn nguyên khi tải lại trang. Trình duyệt đôi khi đưa bộ nhớ trống cho tệp HTML vừa tải lại, nhất là lúc máy tải nặng;
 *  không có bản sao này thì trận trống ghi đè trận đang chơi. Trang nằm trong khung của nơi khác thì tên khung không phải của mình nên không dùng. */
const TAB = 'rift-suite ', top = () => { try { return window.self === window.top; } catch { return false; } };
const copy = () => { try { return top() && window.name.startsWith(TAB) ? JSON.parse(window.name.slice(TAB.length)) : {}; } catch { return {}; } };
const mirror = (key, v) => { try { if (!top()) return; const {[key]: _, ...rest} = copy(); window.name = TAB + JSON.stringify(v === null ? rest : {...rest, [key]: v}); } catch { /* không có bản sao thì vẫn còn bộ nhớ chính */ } };
/** Bộ nhớ trống mà bản sao còn thì ghi trả ngay, không thì đóng thẻ là mất. */
export const read = key => {
  let v = null;
  try { v = localStorage.getItem(key); } catch { /* trình duyệt chặn lưu */ }
  if (v !== null) return v;
  v = copy()[key] ?? null;
  if (v !== null) try { localStorage.setItem(key, v); } catch { /* vẫn còn bản sao trong thẻ */ }
  return v;
};
export const readJson = key => { try { return JSON.parse(read(key)); } catch { return null; } };
export const write = (key, v) => { const raw = JSON.stringify(v); mirror(key, raw); try { localStorage.setItem(key, raw); return true; } catch { return false; } };
export const drop = key => { mirror(key, null); try { localStorage.removeItem(key); } catch { /* không có gì để xóa */ } };
export const works = () => { try { localStorage.setItem('rift-suite-thu', '1'); localStorage.removeItem('rift-suite-thu'); return true; } catch { return false; } };
/** Danh sách tướng thường dùng của bản cũ: {tên: mức} hoặc [tên]. */
export const oldPool = raw => Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.keys(raw).sort((a, b) => raw[b] - raw[a]) : null;
