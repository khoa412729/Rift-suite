// Lưu trên máy của người chơi. Trình duyệt chặn lưu thì mọi thứ vẫn dùng được, chỉ không giữ lại sau khi đóng.
export const KEY = {match: 'rift-suite-tran', pool: 'rift-suite-tuong-tu', updates: 'rift-suite-cap-nhat', ai: 'rift-suite-ai'};
export const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
export const readJson = key => { try { return JSON.parse(read(key)); } catch { return null; } };
export const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };
export const drop = key => { try { localStorage.removeItem(key); } catch { /* không có gì để xóa */ } };
export const works = () => write('rift-suite-thu', 1) && (drop('rift-suite-thu'), true);
/** Danh sách tướng thường dùng của bản cũ: {tên: mức} hoặc [tên]. */
export const oldPool = raw => Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.keys(raw).sort((a, b) => raw[b] - raw[a]) : null;
