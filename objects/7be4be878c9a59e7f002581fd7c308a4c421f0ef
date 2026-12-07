// Conservative production-only removal: legacy DOM wiring and reference-free pure declarations.
const fs=require('fs'),ts=require('typescript');
let s=fs.readFileSync(process.argv[2],'utf8');const removed=[];
const parse=()=>ts.createSourceFile('runtime.js',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function edit(ranges){for(const [a,b,v] of ranges.sort((x,y)=>y[0]-x[0]))s=s.slice(0,a)+v+s.slice(b);}
let sf=parse(),ranges=[];
const boundary=s.indexOf('/* PRODUCT_BOUNDARY */');
for(const n of sf.statements){if(n.getStart()>boundary)break;const t=n.getText();
 if(ts.isFunctionDeclaration(n)&&n.name?.text==='render'){ranges.push([n.getStart(),n.end,'function render(){}']);removed.push('legacy render body');continue;}
 if(ts.isExpressionStatement(n)){
 const oldListener=/^(?:document|\$\('loadfile'\))\.addEventListener\(/.test(t);
 const keepListener=/dataset\.(?:purchase104|shop1042|econ|econValue)/.test(t);
 const oldRenderer=/^(?:render|renderCoreCombat10b|renderBuildEvidence|compactData|shortBuild7|renderSettings5)\s*=/.test(t);
 const oldSwitch=/^\$\('labSwitchR3'\)\.onclick=/.test(t);
 if((oldListener&&!keepListener)||oldRenderer||oldSwitch){ranges.push([n.getStart(),n.end,'']);removed.push(t.slice(0,100));}
 }
}
edit(ranges);
// Iterate only function declarations and pure single-variable statements. Keep globals referenced
// by any retained code, including historical research/economy and audit API contracts.
const keep=new Set(['advancedAudit1046','abilityComponent1045','validateFoundation','championCoverage1045','LAB_VERSION_R3','ResearchAPI','LAB_IDENTITY','FOUNDATION','KDB','renderLabR3','render','rwDraft','rwReport','rwCurrent','rwLegacy','rwGo','rwRun','rwRender','rwView']);
// UI/QA contracts are explicitly retained; nontrivial init calls are never auto-removed.
for(let pass=0;pass<25;pass++){
 sf=parse();const count=new Map();function walk(n){if(ts.isIdentifier(n))count.set(n.text,(count.get(n.text)||0)+1);ts.forEachChild(n,walk)}walk(sf);
 ranges=[];
 for(const n of sf.statements){let name,ok=false;
 if(ts.isFunctionDeclaration(n)&&n.name){name=n.name.text;ok=true;}
 else if(ts.isVariableStatement(n)&&n.declarationList.declarations.length===1){const d=n.declarationList.declarations[0];if(!ts.isIdentifier(d.name))continue;name=d.name.text;const x=d.initializer;ok=!x||ts.isIdentifier(x)||ts.isArrowFunction(x)||ts.isFunctionExpression(x)||ts.isStringLiteral(x)||ts.isNumericLiteral(x)||x.kind===ts.SyntaxKind.TrueKeyword||x.kind===ts.SyntaxKind.FalseKeyword||x.kind===ts.SyntaxKind.NullKeyword;}
 if(ok&&!keep.has(name)&&count.get(name)===1){ranges.push([n.getStart(),n.end,'']);removed.push(name);}
 }
 if(!ranges.length)break;edit(ranges);
}
sf=parse();if(sf.parseDiagnostics.length)throw Error(JSON.stringify(sf.parseDiagnostics.map(x=>x.messageText)));
fs.writeFileSync(process.argv[3],s);fs.writeFileSync(process.argv[4],JSON.stringify(removed,null,2));
