// Dữ kiện của một thành phần cụ thể. Không nội suy bậc giữa từ trung bình Lab dùng cho giao tranh.
export function rankFact(core, name, key, field) {
  if (typeof key !== 'string' || !/^(?:[QWER]|(?:Cannon|Hammer|Human)_[QWE])$/.test(key)) return null;
  const slot = key.at(-1), table = core?.ranks, champion = core?.champions?.[name], move = champion?.[slot];
  if (!table || core.version !== table.asOf || typeof move !== 'string') return null;
  // Dán patch chỉ thay chuỗi tóm tắt. Không ghép dãy chi tiết cũ với mô tả mới.
  if (core.yard) {
    const old = core.yard.champions?.[name];
    if (old?.[slot] !== move || champion.forms !== old.forms) return null;
  }
  const row = table.champions[name]?.[key]?.[field];
  if (!Array.isArray(row)) return null;
  const [id, ...values] = row, patch = Object.keys(table.riot).find(v => table.riot[v].includes(id));
  const status = table.unresolved.includes(id) ? 'conflict' : patch ? 'official' : 'sourced';
  return {id, values, patch: patch ?? table.capture, status};
}

/** Bậc tính từ 1. null khác chi phí bằng 0 ở bậc cuối. */
export function rankValue(core, name, key, field, rank) {
  if (!Number.isInteger(rank) || rank < 1) return null;
  const fact = rankFact(core, name, key, field);
  if (!fact || fact.status === 'conflict') return null;
  const value = fact.values[rank - 1];
  return Number.isFinite(value) ? value : null;
}
