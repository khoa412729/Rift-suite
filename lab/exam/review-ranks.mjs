// Phân loại 424 hàng bị đánh dấu ở 837ffbb. Căn cứ theo ID bất biến của ảnh tại 64d91ff.
// Giữ nguyên phân loại gốc để không làm mất dấu khi sửa phép so hoặc chuỗi tóm tắt.
const groups = {
  branch: [63, 64, 67, 69, 77, 123, 134, 160, 242, 439, 543, 556, 557, 591, 594, 631, 641, 644, 649, 652, 726, 780, 794, 842, 896, 954, 1029, 1032, 1061, 1153, 1193, 1194, 1195, 1205, 1213, 1274, 1362, 1391, 1431, 1432, 1478, 1510, 1511, 1512, 1513, 1557, 1588, 1641, 1674, 1735, 1748, 1760],
  conflict: [1150],
  equal: [5, 7, 29, 51, 60, 66, 68, 136, 142, 182, 193, 201, 215, 235, 251, 257, 273, 280, 282, 283, 293, 343, 359, 388, 393, 396, 428, 457, 518, 582, 621, 629, 639, 707, 711, 760, 768, 806, 839, 851, 890, 939, 957, 964, 966, 986, 999, 1028, 1041, 1042, 1123, 1162, 1175, 1183, 1232, 1236, 1299, 1300, 1321, 1325, 1332, 1335, 1379, 1448, 1497, 1507, 1521, 1525, 1540, 1559, 1561, 1562, 1575, 1587, 1598, 1630, 1633, 1669, 1677, 1725, 1737, 1739, 1767],
  corrected: [71, 72, 74, 97, 104, 147, 149, 298, 299, 352, 355, 988, 989, 1043, 1129, 1131, 1323, 1518, 1519],
  suspect: [1079, 1172],
  form: [403, 407, 408, 410, 416, 485, 489, 490, 491, 492, 497, 499, 501, 502, 561, 562, 563, 565, 566, 568, 569, 570, 571, 572, 573, 574, 575, 607, 608, 613, 687, 688, 692, 693, 971, 972, 973, 974, 976, 977, 978, 980, 981, 982, 1137, 1142, 1283, 1285, 1287, 1728, 1729, 1730, 1733, 1734],
  missing: [8, 115, 126, 133, 137, 155, 227, 274, 277, 333, 344, 362, 389, 471, 530, 546, 740, 861, 875, 885, 917, 969, 970, 992, 1051, 1159, 1216, 1263, 1303, 1331, 1366, 1372, 1461, 1495, 1501, 1565, 1566, 1626, 1631, 1794, 1802, 1810],
  model: [27, 38, 204, 265, 266, 361, 372, 373, 538, 615, 646, 648, 764, 850, 868, 869, 870, 872, 894, 902, 905, 944, 945, 1068, 1094, 1095, 1154, 1155, 1156, 1158, 1165, 1166, 1191, 1192, 1197, 1198, 1199, 1202, 1203, 1204, 1273, 1312, 1313, 1314, 1315, 1317, 1318, 1330, 1353, 1354, 1396, 1397, 1414, 1437, 1438, 1475, 1479, 1492, 1493, 1547, 1548, 1616, 1617, 1624, 1655, 1718, 1726, 1751, 1752, 1754, 1756, 1806],
  patch: [270, 332, 1246, 1248],
  product: [40, 151, 212, 234, 245, 525, 737, 771, 835, 864, 865, 1006, 1067, 1132, 1400, 1459, 1490, 1554, 1666, 1747],
  sum: [434, 435, 436, 494, 495, 509, 510, 819, 820, 1358, 1359, 1378, 1380, 1393, 1394, 1407, 1408, 1444, 1445, 1593, 1594, 1605, 1606, 1637, 1638, 1707, 1708, 1746, 1749],
  target: [36, 278, 319, 327, 849, 1020, 1025, 1073, 1074, 1157, 1342, 1663, 1681, 1762, 1785, 1823],
  unit: [2, 23, 79, 118, 205, 228, 254, 272, 681, 700, 704, 802, 807, 831, 901, 962, 1107, 1176, 1260, 1272, 1302, 1450, 1456, 1541, 1607, 1709, 1716, 1753, 1759, 1793],
};
const reasons = new Map(Object.entries(groups).flatMap(([reason, ids]) => ids.map(id => [id, reason])));
const changed = {270: 'shield.base_by_rank', 332: 'damage.ap_ratio_by_rank', 1246: 'cooldown.by_rank', 1248: 'damage.base_by_rank'};
// Các nhóm 837ffbb chưa có phép so. Dựa vào nhãn nguồn, độc lập với nội dung Core hôm nay.
const unpaired = new Set(['attack_damage', 'health', 'damage_reduction', 'resource', 'range', 'ability_power', 'count', 'other', 'cooldown_reduction']);
function originalGroup(key, family, label) {
  if (key.includes('_')) return 'form';
  if (unpaired.has(family) || family === 'duration' && !/^Thời Gian (?:Tích Trữ|Mê Hoặc|Hất Tung|Câm Lặng|Hoảng Sợ|Choáng|Trói Chân|Mù|Làm Chậm)$/.test(label.split('|').at(-1))) return 'unpaired';
  return 'paired';
}

const same = (a, b) => a.length === b.length && a.every((n, i) => Math.abs(n - b[i]) < 1e-8);

// Kiểm độc lập với phép so hai đầu. Một dãy khớp bản chép cũ chưa chứng minh đúng cơ chế trong trận.
export function reviewRanks(core, rows, changes, details, mismatches) {
  const index = new Map(), seen = new Set(), counts = {}, review = [], errors = [];
  const table = core.ranks;
  const originalScope = {checked: 0, different: 0, noLongerDifferent: [], newlyDifferent: []};
  for (const [name, moves] of Object.entries(table.champions)) for (const [key, fields] of Object.entries(moves)) {
    for (const [field, [id, ...values]] of Object.entries(fields)) {
      if (index.has(id)) throw new Error('Trùng mã chỉ số ' + id);
      index.set(id, {name, key, field, values});
    }
  }
  for (const {id, name, key, numbers, family, label} of rows) {
    if (seen.has(id)) throw new Error('Trùng hàng nguồn ' + id);
    seen.add(id);
    const reason = reasons.get(id), fact = index.get(id);
    const group = originalGroup(key, family, label);
    if (group === 'paired') {
      originalScope.checked++;
      if (mismatches.has(id)) {
        originalScope.different++;
        if (!reason) originalScope.newlyDifferent.push(id);
      } else if (reason) originalScope.noLongerDifferent.push(id);
    }
    let expected = numbers;
    if (changed[id]) {
      const patch = changes.find(c => c.patch === '7.3i' && c.entity_id === ('ability:' + name + '-' + key).toLowerCase() && c.field === changed[id]);
      const convert = a => a.map(v => v * (patch.unit === 'ratio' ? 100 : 1));
      if (!patch || !same(convert(patch.before), numbers) || !table.riot[patch.patch]?.includes(id)) throw new Error('Sai mốc thay đổi ' + id);
      expected = convert(patch.after);
    }
    const state = !fact ? 'unmapped' : fact.name !== name || fact.key !== key || !same(expected, fact.values) ? 'different'
      : table.unresolved.includes(id) ? 'conflict' : changed[id] ? 'updated' : 'transcribed';
    counts[state] = (counts[state] ?? 0) + 1;
    if (reason && details) review.push({
      id, name, key, family, field: fact?.field ?? label, original: group === 'paired' ? 'different' : group, reason, state,
      expected, values: fact?.values ?? [],
    });
    if (state === 'different' || state === 'unmapped') errors.push(id);
  }
  for (const id of new Set([...index.keys(), ...reasons.keys()])) if (!seen.has(id)) errors.push(id);
  return {counts, errors, originalScope, baseline: Object.fromEntries(Object.entries(groups).map(([key, ids]) => [key, ids.length])), ...(details ? {review} : {})};
}
