// Canonical inventory stat aggregation and ordered conversions. No UI or persistence.
const INVENTORY_STAT_KEYS=['hp','ad','ap','armor','mr','mana','haste','as','crit','armorPenPct','flatArmorPen','magicPenPct','flatMagicPen','healShield','ms'];
function collectInventoryStats(items,db=KDB){const bonuses={},itemRows=new Map();
 for(const name of items)for(const [key,value] of Object.entries(db.items[name]?.stats??{})){if(!Number.isFinite(value)||['adaptiveAD','adaptiveAP'].includes(key))continue;bonuses[key]=(bonuses[key]||0)+value;if(value!==0){if(!itemRows.has(key))itemRows.set(key,[]);itemRows.get(key).push({name,value});}}
 return {bonuses,itemRows};}
function inventoryContext6(b){return {model:'shared-inventory',archetype:b.k,greavesAdaptive:['mage','control','apfighter','apassassin','magesp','enchanter'].includes(b.k)?'ap':'ad',questAdaptive:!['senna','pyke','adassassin','crit','skilladc','onhit','fighter','duelist'].includes(b.k)?'ap':'ad'};}
function resolveInventoryStats(n,b,items,level,db=KDB){const base=championStatsAt(n,level,db);if(!base)return null;const s={...base},adjustments=[],context=inventoryContext6(b),{bonuses,itemRows}=collectInventoryStats(items,db);
 for(const k of INVENTORY_STAT_KEYS)s[k]=stat6(base,k)+(bonuses[k]??0);
 const adjust=(source,key,value)=>{s[key]+=value;adjustments.push({source,key,value});};
 if(items.includes('Gluttonous Greaves')){const key=context.greavesAdaptive;adjust('Gluttonous Greaves',key,key==='ap'?20:12);}
 for(const q of ['Spectral Sickle','Black Mist Scythe'])if(items.includes(q)){const key=context.questAdaptive,magic=key==='ap';adjust(q,key,q==='Black Mist Scythe'?(magic?28:14):stat6(db.items[q]?.stats,magic?'adaptiveAP':'adaptiveAD'));}
 for(const [name,k,factor] of [['Manamune','ad',.02],["Archangel's Staff",'ap',.01],["Winter's Approach",'hp',.15]])if(items.includes(name)&&Number.isFinite(base.mana))adjust(name,k,s.mana*factor);
 if(n==='Pyke'){adjust('Pyke HP conversion','ad',Math.max(0,s.hp-base.hp)/14);const before=s.hp;s.hp=base.hp;adjustments.push({source:'Pyke HP conversion',key:'hp',value:s.hp-before});}
 const contributions=INVENTORY_STAT_KEYS.map(key=>{const rows=itemRows.get(key)??[],changes=adjustments.filter(x=>x.key===key);const baseKnown=Number.isFinite(base[key]),baseMissing=Object.hasOwn(base,key)&&!baseKnown,modeledTotal=Number.isFinite(s[key])?s[key]:null;return {key,base:baseKnown?base[key]:baseMissing?null:0,baseStatus:baseKnown?'reference':baseMissing?'unresolved':'model-zero',items:rows,raw:bonuses[key]??0,resolverAdjustment:modeledTotal===null?null:changes.reduce((v,x)=>v+x.value,0),adjustments:changes,modeledTotal,total:baseMissing?null:modeledTotal};});
 const extraItemStats=[...itemRows].filter(([key])=>!INVENTORY_STAT_KEYS.includes(key)).map(([key,items])=>({key,items,raw:bonuses[key]}));
 return {base,s,adjustments,bonuses,itemRows,contributions,extraItemStats,context,missing:items.filter(name=>!db.items[name]?.stats||!Object.keys(db.items[name].stats).length||db.items[name].status!=='reference')};}

function resolveInventoryForPolicy(n,items,level,budget,db,policy){
 if(!policy.hasChampion(n)||!Array.isArray(items)||items.length>6||new Set(items).size!==items.length||!Number.isInteger(level)||level<1||level>15||!Number.isFinite(budget)||budget<0||budget>100000)throw Error('Inventory: champion/level/budget/slots không hợp lệ.');
 if(items.some(x=>!Object.hasOwn(db.items,x)||!Number.isFinite(db.items[x].gold)||db.items[x].gold<=0))throw Error('Inventory: tên hoặc giá item không có trong data pack.');
 if(items.filter(x=>db.items[x].category==='boots').length>1||policy.exclusiveGroups.some(g=>items.filter(x=>g.has(x)).length>1))throw Error('Inventory: trùng nhóm item độc quyền hoặc giày.');
 const cost=items.reduce((s,x)=>s+db.items[x].gold,0);if(cost>budget)throw Error('Inventory: '+cost+'g vượt budget '+budget+'g.');
 const role=policy.roleFor(n),b={k:policy.archetypeFor(n,role)},q=resolveInventoryStats(n,b,items,level,db);if(!q)throw Error('Thiếu stat snapshot.');return {snap:{n,base:q.base,s:q.s,items:[...items],partials:q.missing,cost,role,archetype:b.k},resolution:q};
}
function labResolveInventoryR3(n,items,level,target,budget,db=KDB){return resolveInventoryForPolicy(n,items,level,budget,db,legacyInventoryPolicy());}
function labInventoryR3(n,items,level,target,budget,db=KDB){return labResolveInventoryR3(n,items,level,target,budget,db).snap;}
