// D1 slice 04: instrument temporary HTML, never the product artifact.
// Receiver probes cover identifier receivers; block function entries expose actual dispatch and parameter aliases.
// Coverage excludes non-identifier receivers, expression-bodied functions, parameter initializer reads and async work after freeze.
const fs=require('fs'),path=require('path'),ts=require('typescript');
const [input,output]=process.argv.slice(2);
const html=fs.readFileSync(input,'utf8'), start=html.lastIndexOf('<script>')+8,end=html.lastIndexOf('</script>');
if(start<8||end<start)throw Error('script boundary');
const src=html.slice(start,end), sf=ts.createSourceFile('candidate.js',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
if(sf.parseDiagnostics.length)throw Error('parse');
const line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
const id=n=>(n.name&&ts.isIdentifier(n.name)?n.name.text:n.parent&&ts.isVariableDeclaration(n.parent)&&ts.isIdentifier(n.parent.name)?n.parent.name.text:n.parent&&ts.isBinaryExpression(n.parent)&&ts.isIdentifier(n.parent.left)?n.parent.left.text+'@assignment':'<anonymous>')+'@'+line(n)+':'+n.getStart(sf);
const kdb=sf.statements.find(s=>ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>ts.isIdentifier(d.name)&&d.name.text==='KDB'&&d.initializer?.getText(sf)==='FOUNDATION'));
const freeze=sf.statements.find(s=>ts.isExpressionStatement(s)&&s.expression.getText(sf)==='freezeCore(FOUNDATION)');
if(!kdb||!freeze)throw Error('boundaries');
const stages=['installPurchase104(FOUNDATION)','installPurchase104(FOUNDATION)','install1041(FOUNDATION)','KDB.economy1043=ECON1043','KDB.mechanisms1044=MECH1044','installChampion1045(FOUNDATION)','install1045B(FOUNDATION)'];
const stageIds=['purchase-1','purchase-2','purchase-audit','economy','mechanisms','champion','champion-b'];
const statements=sf.statements.filter(s=>ts.isExpressionStatement(s)&&stages.includes(s.expression.getText(sf)));
if(JSON.stringify(statements.map(s=>s.expression.getText(sf)))!==JSON.stringify(stages))throw Error('ordered sites');
const edits=[]; const add=(pos,text,order=0)=>edits.push({pos,text,order});
const setup=`
function __d1recv(x,key,kind,site){const t=globalThis.__d1RuntimeTrace;if(t&&t.active)t.access(x,key,kind,site);return x;}
function __d1enter(id,params){const t=globalThis.__d1RuntimeTrace;if(t&&t.active)t.enter(id,params);}
globalThis.__d1RuntimeTrace=(()=>{
 let indexed=new WeakMap(),phase='initial-gap',active=true;
 const accessRows=new Map(),entryRows=new Map(),aliasRows=new Map();
 const isObj=x=>x!==null&&typeof x==='object';
 function refresh(){
  const seen=new WeakSet();
  function walk(x,p){if(!isObj(x)||seen.has(x))return;seen.add(x);indexed.set(x,p);
   for(const k of Object.keys(x))walk(x[k],p+'/'+k.replaceAll('~','~0').replaceAll('/','~1'));}
  walk(FOUNDATION,'');
 }
 function bump(m,row){const key=JSON.stringify(row);m.set(key,(m.get(key)||0)+1);}
 function access(x,key,kind,site){if(isObj(x)&&indexed.has(x))bump(accessRows,[phase,indexed.get(x),key,kind,site]);}
 function enter(id,params){bump(entryRows,[phase,id]);for(const [name,x] of params)if(isObj(x)&&indexed.has(x))bump(aliasRows,[phase,id,name,indexed.get(x)]);}
 function rows(m){return [...m].map(([k,count])=>({key:JSON.parse(k),count}));}
 refresh();
 return {get active(){return active},access,enter,stage(p){phase=p;refresh()},stop(){active=false},report(){return {accesses:rows(accessRows),entries:rows(entryRows),parameter_aliases:rows(aliasRows)}}};
})();
`;
add(kdb.end,setup);
statements.forEach((s,i)=>{
 add(s.getStart(sf),'globalThis.__d1RuntimeTrace.stage('+JSON.stringify(stageIds[i])+');',-1);
 add(s.end,'globalThis.__d1RuntimeTrace.stage('+JSON.stringify('gap-after-'+stageIds[i])+');',1);
});
add(freeze.getStart(sf),'globalThis.__d1RuntimeTrace.stop();',-1);
let receiverSites=0,entrySites=0,excludedExpressionBodies=0;
const wrapperAssignments=[];
function walk(n){
 if(ts.isFunctionLike(n)&&n.body){
  if(ts.isBlock(n.body)){
   const params=n.parameters.filter(p=>ts.isIdentifier(p.name)).map(p=>'['+JSON.stringify(p.name.text)+','+p.name.text+']');
   let pos=n.body.getStart(sf)+1;
   for(const st of n.body.statements){if(ts.isExpressionStatement(st)&&ts.isStringLiteral(st.expression))pos=st.end;else break;}
   add(pos,';__d1enter('+JSON.stringify(id(n))+',['+params.join(',')+']);',-2);entrySites++;
  }else excludedExpressionBodies++;
 }
 if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isIdentifier(n.left)&&(ts.isFunctionExpression(n.right)||ts.isArrowFunction(n.right)))wrapperAssignments.push({symbol:n.left.text,line:line(n),function_id:id(n.right)});
 if((ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n))&&ts.isIdentifier(n.expression)){
  const x=n.expression,p=n.parent;
  let kind='READ_OR_RECEIVER';
  if(ts.isBinaryExpression(p)&&p.left===n&&p.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&p.operatorToken.kind<=ts.SyntaxKind.LastAssignment)kind=p.operatorToken.kind===ts.SyntaxKind.EqualsToken?'WRITE':'READ_WRITE';
  if(ts.isDeleteExpression(p))kind='DELETE';
  if(ts.isPostfixUnaryExpression(p)||ts.isPrefixUnaryExpression(p))kind='UNARY_REVIEW';
  // Preserve receiver identity and method this. Never evaluate dynamic keys twice.
  const key=ts.isPropertyAccessExpression(n)?n.name.text:ts.isStringLiteral(n.argumentExpression)?n.argumentExpression.text:'<dynamic>';
  add(x.getStart(sf),'(__d1recv(',2);
  add(x.end,','+JSON.stringify(key)+','+JSON.stringify(kind)+','+JSON.stringify(line(n)+':'+n.getStart(sf))+'))',-2);
  receiverSites++;
 }
 ts.forEachChild(n,walk);
}
for(const s of sf.statements){if(s.getStart(sf)>=freeze.getStart(sf))break;walk(s);}
let instrumented=src;
for(const e of edits.sort((a,b)=>b.pos-a.pos||b.order-a.order))instrumented=instrumented.slice(0,e.pos)+e.text+instrumented.slice(e.pos);
const check=ts.createSourceFile('instrumented.js',instrumented,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
if(check.parseDiagnostics.length)throw Error('instrumentation parse error '+check.parseDiagnostics.map(d=>d.messageText).slice(0,3).join(';'));
fs.writeFileSync(output,html.slice(0,start)+instrumented+html.slice(end));
console.log(JSON.stringify({receiverSites,entrySites,excludedExpressionBodies,wrapperAssignments}));
