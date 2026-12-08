// D1 static graph: scope-resolved identifier calls, syntactic property/dynamic candidates.
// No execution or raw literal payloads. Not a complete JavaScript call graph.
const fs=require('fs'), path=require('path'), ts=require('typescript');
const [lab,out]=process.argv.slice(2);
const files=['Rift_Laboratory_v1_1_preview.html','qa/v11/legacy_compat.html'];
const fn=n=>ts.isFunctionLike(n);
function analyze(name){
 const html=fs.readFileSync(path.join(lab,name),'utf8');
 const start=html.lastIndexOf('<script>')+8,end=html.lastIndexOf('</script>');
 if(start<8||end<start)throw Error('script boundary');
 const source=html.slice(start,end), file=path.resolve(out,name.replaceAll('/','_')+'.js');
 const opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.ESNext};
 const host=ts.createCompilerHost(opts);
 const orig=host.getSourceFile.bind(host);
 host.getSourceFile=(f,...a)=>f===file?ts.createSourceFile(f,source,opts.target,true,ts.ScriptKind.JS):orig(f,...a);
 const prog=ts.createProgram([file],opts,host), sf=prog.getSourceFile(file), checker=prog.getTypeChecker();
 if(sf.parseDiagnostics.length)throw Error('parse errors');
 const line=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
 const loc=n=>({line:line(n),offset:n.getStart(sf)});
 const label=n=>n?.name&&ts.isIdentifier(n.name)?n.name.text:
   n?.parent&&ts.isVariableDeclaration(n.parent)&&ts.isIdentifier(n.parent.name)?n.parent.name.text:
   n?.parent&&ts.isBinaryExpression(n.parent)&&ts.isIdentifier(n.parent.left)?n.parent.left.text+'@assignment':
   '<anonymous>';
 const id=n=>label(n)+'@'+line(n)+':'+n.getStart(sf);
 const roots=new Map();
 for(const s of sf.statements)if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)
  if(ts.isIdentifier(d.name)&&['FOUNDATION','KDB'].includes(d.name.text))roots.set(checker.getSymbolAtLocation(d.name),d.name.text);
 if(roots.size!==2)throw Error('root bindings');
 const rootKind=n=>ts.isIdentifier(n)?roots.get(checker.getSymbolAtLocation(n)):undefined;
 const nodes=[], calls=[], accesses=[], initializers=[], rootRefs=[];
 function directTarget(e){
  if(!ts.isIdentifier(e))return null;
  const sym=checker.getSymbolAtLocation(e);
  for(const d of sym?.declarations||[]){
   if(ts.isFunctionDeclaration(d))return id(d);
   if(ts.isVariableDeclaration(d)&&d.initializer&&fn(d.initializer))return id(d.initializer);
  }
  return null;
 }
 function refRoot(n){
  let x=n, parts=[];
  while(ts.isPropertyAccessExpression(x)||ts.isElementAccessExpression(x)){
   parts.unshift(ts.isPropertyAccessExpression(x)?x.name.text:ts.isStringLiteral(x.argumentExpression)?x.argumentExpression.text:'<dynamic>');
   x=x.expression;
  }
  const root=rootKind(x);
  return root?{root,selector:parts.slice(0,2).join('.')}:null;
 }
 function accessKind(n){
  const p=n.parent;
  if(ts.isBinaryExpression(p)&&p.left===n&&p.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&p.operatorToken.kind<=ts.SyntaxKind.LastAssignment)
   return p.operatorToken.kind===ts.SyntaxKind.EqualsToken?'WRITE_CANDIDATE':'READ_WRITE_CANDIDATE';
  if(ts.isDeleteExpression(p))return 'DELETE_CANDIDATE';
  if(ts.isPostfixUnaryExpression(p)||ts.isPrefixUnaryExpression(p))return 'UNARY_REVIEW';
  return 'READ_OR_RECEIVER_CANDIDATE';
 }
 const freeze=sf.statements.find(n=>ts.isExpressionStatement(n)&&ts.isCallExpression(n.expression)&&ts.isIdentifier(n.expression.expression)&&n.expression.expression.text==='freezeCore'&&rootKind(n.expression.arguments[0])==='FOUNDATION');
 if(!freeze)throw Error('freeze boundary');
 function walk(n,owner,top){
  if(fn(n)){owner=id(n);nodes.push({id:owner,name:label(n),...loc(n)});}
  if(ts.isCallExpression(n)||ts.isNewExpression(n)){
   const e=n.expression,target=directTarget(e);
   calls.push({owner:owner||'<top-level>',target,kind:target?'DIRECT_DECLARATION_CANDIDATE':ts.isIdentifier(e)?'UNRESOLVED_IDENTIFIER':ts.isPropertyAccessExpression(e)?'METHOD_OR_DYNAMIC':'OTHER_DYNAMIC',callee:ts.isIdentifier(e)?e.text:ts.isPropertyAccessExpression(e)?e.name.text:null,...loc(n)});
  }
  if(ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n)){
   const r=refRoot(n);
   if(r&&!( (ts.isPropertyAccessExpression(n.parent)||ts.isElementAccessExpression(n.parent))&&n.parent.expression===n))
    accesses.push({owner:owner||'<top-level>',...r,kind:accessKind(n),...loc(n)});
  }
  if(ts.isIdentifier(n)&&rootKind(n)&&!(ts.isVariableDeclaration(n.parent)&&n.parent.name===n))
   rootRefs.push({owner:owner||'<top-level>',root:rootKind(n),...loc(n)});
  ts.forEachChild(n,c=>walk(c,owner,top));
 }
 for(const s of sf.statements){
  walk(s,null,s);
  if(s.getStart(sf)<freeze.getStart(sf)){
   const a=accesses.filter(x=>x.owner==='<top-level>'&&x.offset>=s.getStart(sf)&&x.offset<s.end);
   const r=rootRefs.filter(x=>x.owner==='<top-level>'&&x.offset>=s.getStart(sf)&&x.offset<s.end);
   const c=calls.filter(x=>x.owner==='<top-level>'&&x.offset>=s.getStart(sf)&&x.offset<s.end);
   if(a.length||r.length||c.length)initializers.push({...loc(s),kind:ts.SyntaxKind[s.kind],direct_accesses:a,root_references:r,calls:c});
  }
 }
 const edges=calls.filter(x=>x.target);
 const seen=new Set(),queue=initializers.flatMap(x=>x.calls.map(c=>c.target).filter(Boolean));
 while(queue.length){const t=queue.pop();if(seen.has(t))continue;seen.add(t);for(const e of edges)if(e.owner===t)queue.push(e.target);}
 const reachableAccess=accesses.filter(x=>seen.has(x.owner));
 return {file:name,freeze_line:line(freeze),functions:nodes,calls,root_accesses:accesses,root_references:rootRefs,
  pre_freeze_initializers:initializers,pre_freeze_direct_reachable:[...seen].sort(),pre_freeze_reachable_root_accesses:reachableAccess,
  summary:{functions:nodes.length,call_sites:calls.length,direct_call_candidates:edges.length,unresolved_call_sites:calls.length-edges.length,
   root_accesses:accesses.length,pre_freeze_top_level_candidates:initializers.length,pre_freeze_direct_reachable:seen.size,
   pre_freeze_reachable_root_accesses:reachableAccess.length},
  limitations:'Direct declaration candidates, not runtime dispatch; mutable wrappers, callbacks, indirect aliases and dynamic keys remain unresolved. Top-level excludes function bodies including callbacks/IIFEs; reachable set is conservative and incomplete.'};
}
const reports=files.map(analyze);
fs.writeFileSync(path.join(out,'dependency_graph.json'),JSON.stringify(reports,null,2)+'\n');
console.log('D1_AST '+JSON.stringify(reports.map(r=>({file:r.file,...r.summary}))));
