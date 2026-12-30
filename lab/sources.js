// Giữ địa chỉ của từng bản ghi. Một ảnh của món không xác nhận mọi chỉ số hay tương tác có thể hỏi.
const record = (book, name) => book && Object.hasOwn(book, name) ? book[name] : null;
const parent = (core, name) => Object.entries({...core.shop?.grown, ...core.shop?.support?.start}).find(([, x]) => x.to === name);
const find = (core, name) => record(core.items, name) ?? record(core.shop?.parts, name) ?? parent(core, name)?.[1].facts;
const context = (core, name) => {
  const s = core.shop, from = parent(core, name)?.[0] ?? name;
  return [Object.keys(s?.groups ?? {}).filter(k => s.groups[k].includes(name)), s?.support?.start?.[from] && s.support.growth,
    find(core, name), find(core, from), s?.paths?.[name], s?.effects?.[name], s?.support?.start?.[from],
    s?.grown?.[from], s?.tear?.gain?.[from], s?.tear?.gain?.[from] && s.tear.rule];
};

/** Không nhận nguồn cũ cho giá, công thức hay hiệu ứng vừa đổi. Không biết được đơn vị thì không công nhận. */
export function equipmentSource(core, name, field) {
  const book = core?.itemSources, row = record(book?.items, name), unknown = {status: 'unknown'};
  if (!row || !book.asOf || core.version !== book.asOf || !find(core, name)) return unknown;
  if (core.yard && JSON.stringify(context(core, name)) !== JSON.stringify(context(core.yard, name))) return unknown;
  if (field == null) return {...row, status: 'sourced'};
  if (typeof field !== 'string' || !field) return unknown;
  if (record(row.conflict, field) || field === 'recipe' && row.recipe === 'conflict') return {...row, status: 'conflict'};
  if (field === 'recipe') return {...row, status: !record(core.shop?.paths, name) ? 'notApplicable' : row.recipe === 'official' ? 'official' : 'sourced'};
  for (const [k, status] of [['stats', 'sourced'], ['cross', 'corroborated'], ['official', 'official'], ['derived', 'derived']]) {
    if (row[k]?.split(' ').includes(field)) return {...row, status};
  }
  return unknown;
}
