// Fail closed on new DOM access in combat modules or the research API, and on legacy global listeners in the primary runtime.
// Assembly ranges describe the unpruned engine, not positions in the optimized HTML.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),ts=require('typescript');
const [runtime,report,dir,...order]=process.argv.slice(2);
const check=(ok,message)=>{if(!ok)throw Error(message);};
const parse=(name,s)=>{const f=ts.createSourceFile(name,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);check(!f.parseDiagnostics.length,name+': syntax errors');return f;};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const banned=new Set(['document','window','localStorage','sessionStorage','HTMLElement','navigator']);
const seen=new Set();let offset=0;const modules=order.map((name,i)=>{check(!seen.has(name),'duplicate module '+name);seen.add(name);const s=fs.readFileSync(path.join(dir,name),'utf8'),f=parse(name,s);const start=offset,end=start+Buffer.byteLength(s);offset=end+1;return {name,sha256:sha(s),byteStart:start,byteEndExclusive:end,topLevelStatements:f.statements.length};});
const core=order.filter(n=>n.startsWith('combat_')).concat('research_api.js');
for(const name of core){const f=parse(name,fs.readFileSync(path.join(dir,name),'utf8'));function walk(n){if(ts.isIdentifier(n)&&banned.has(n.text))throw Error(name+': DOM/storage identifier '+n.text);ts.forEachChild(n,walk);}walk(f);}
const source=fs.readFileSync(runtime,'utf8'),f=parse('primary runtime',source);const globalListeners=f.statements.filter(n=>ts.isExpressionStatement(n)&&/^document\.addEventListener\(/.test(n.getText())).map(n=>n.getText());
check(!globalListeners.some(t=>/legacyPurchaseChange|legacyShopChange|legacyEconomyChange|dataset\.(purchase104|shop1042|econ|econValue)/.test(t)),'legacy listener leaked into primary runtime');
check(!f.statements.some(n=>ts.isExpressionStatement(n)&&/^renderLabR3\s*=/.test(n.getText())),'legacy renderer wrapper leaked into primary runtime');
// Check primary presentation call sites and single ownership of selected engine boundaries.
const entryPoints=['collectInventoryStats','resolveInventoryStats','resolveResistancePair','auditCombatLedger','mechanism1044','labResolveInventoryR3','labRunR3','projectCombatLedger','createCombatEvents'];
for(const n of entryPoints)check(f.statements.filter(x=>ts.isFunctionDeclaration(x)&&x.name?.text===n).length===1,'primary boundary ownership '+n);
const owners={collectInventoryStats:'combat_inventory.js',resolveInventoryStats:'combat_inventory.js',labResolveInventoryR3:'combat_inventory.js',labInventoryR3:'combat_inventory.js',resolveTenacity:'combat_stats.js',resolveHealShieldMultiplier:'combat_stats.js',resolveResistancePair:'combat_stats.js',resolveLegacyValuationContext:'combat_stats.js',resolveLegacyValuationMetrics:'combat_stats.js',labRunR3:'combat_execution.js',mechanism1044:'combat_execution.js',projectCombatLedger:'combat_events.js',auditCombatLedger:'combat_events.js',createCombatEvents:'combat_events.js'};
for(const [symbol,owner] of Object.entries(owners)){const matches=order.filter(name=>parse(name,fs.readFileSync(path.join(dir,name),'utf8')).statements.some(x=>ts.isFunctionDeclaration(x)&&x.name?.text===symbol));check(matches.length===1&&matches[0]===owner,'module ownership '+symbol);}
const presentation=['workspace.js' ,'product.js','product_experience.js'];
for(const name of presentation){const ast=parse(name,fs.readFileSync(path.join(dir,name),'utf8'));function walk(n){if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&entryPoints.includes(n.expression.text))throw Error(name+': direct engine boundary call '+n.expression.text);ts.forEachChild(n,walk);}walk(ast);}
fs.writeFileSync(report,JSON.stringify({schema:1,status:'PASS',entryPointOwnership:entryPoints,moduleOwners:owners,presentationCallSitesChecked:presentation,scope:'direct DOM/storage identifiers in extracted modules; no claim of transitive dependency isolation',assemblyRanges:'UTF-8 bytes in unpruned engine, end exclusive',modules,domFreeChecked:core,legacyGlobalListeners:0,legacyRendererOverrides:0,primaryTopLevelDocumentListeners:globalListeners.length,primaryScriptSHA256:sha(source)},null,2)+'\n');
