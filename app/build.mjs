import fs from 'node:fs';

const at = p => new URL(p, import.meta.url);
const TABLES = ['champions', 'builds', 'items', 'runes', 'spells', 'counters', 'synergies', 'meta'];

export const loadData = () => Object.fromEntries(TABLES.map(t => [t, JSON.parse(fs.readFileSync(at(`data/${t}.json`), 'utf8'))]));
