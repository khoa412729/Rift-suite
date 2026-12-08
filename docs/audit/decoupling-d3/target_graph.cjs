'use strict';
// Targeted declaration-resolved graph on exact generated artifacts, not a dynamic whole-program graph.
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),assert=require('node:assert/strict');
const [lab,out]=process.argv.slice(2),names=['genericLiveCritFactor','packetResistanceFactor'];
const files=['Rift_Laboratory_v1_1_preview.html','qa/v11/legacy_compat.html'];
const reports=files.map(name=>{
 const html=fs.readFileSync(path.join(lab,name),'utf8'),start=html.lastIndexOf('<script>')+8,end=html.lastIndexOf('</script>');
 assert(start>=8&&end>start);const source=html.slice(start,end),file=path.resolve(out,name.replaceAll('/','_')+'.js');
 const opts={allowJs:true,noLib:true,noResolve:true,target:ts.ScriptTarget.ESNext};
 const host=ts.createCompilerHost(opts),original=host.getSourceFile.bind(host);
 host.getSourceFile=(f,...a)=>f===file?ts.createSourceFile(f,source,opts.target,true,ts.ScriptKind.JS):original(f,...a);
 const p=ts.createProgram([file],opts,host),sf=p.getSourceFile(file),checker=p.getTypeChecker();
 assert.equal(sf.parseDiagnostics.length,0);
 const defs=new Map(),calls=[];
 for(const s of sf.statements)if(ts.isFunctionDeclaration(s)&&names.includes(s.name?.text)){assert(!defs.has(s.name.text));defs.set(s.name.text,s);}
 assert.equal(defs.size,2);
 const loc=n=>({line:sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1,offset:n.getStart(sf)});
 function walk(n){
  if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&names.includes(n.expression.text)){
   const helper=n.expression.text;assert(checker.getSymbolAtLocation(n.expression)?.declarations?.includes(defs.get(helper)),'unresolved helper');
   const parents=[];let a=n.parent;
   while(a){if(ts.isFunctionDeclaration(a)&&a.name)parents.push(a.name.text);else if(ts.isCallExpression(a)&&ts.isIdentifier(a.expression))parents.push('call:'+a.expression.text);a=a.parent;}
   const context=helper==='packetResistanceFactor'?(parents.includes('resolveCombatDamage')?'outgoing':parents.includes('hit')&&parents.includes('defense1047')?'incoming':'unknown'):
      parents.includes('call:r7Auto')?'r7-double-strike':parents.includes('call:yiAdvance')?'legacy-double-strike':parents.includes('call:r8Auto')?'lightslinger':parents.includes('attack')?'basic-attack':'unknown';
   assert.notEqual(context,'unknown');calls.push({helper,context,parents,...loc(n)});
  }
  ts.forEachChild(n,walk);
 }
 walk(sf);assert.equal(calls.length,6);
 assert.deepEqual(calls.map(x=>x.context).sort(),['basic-attack','incoming','legacy-double-strike','lightslinger','outgoing','r7-double-strike']);
 // Temporary instrumented HTML: comma expression records actual invocation at the
 // unique AST site. No new events, no changed arguments, no instrumentation in tracked artifacts.
 const edits=calls.map(c=>{
  const n=find(sf,c.offset);return {start:n.getStart(sf),end:n.end,context:c.context};
 });
 function find(n,pos){if(ts.isCallExpression(n)&&n.getStart(sf)===pos&&ts.isIdentifier(n.expression)&&names.includes(n.expression.text))return n;let v;ts.forEachChild(n,c=>{if(!v&&c.getFullStart()<=pos&&c.end>pos)v=find(c,pos);});return v;}
 let instrumented=source;
 for(const e of edits.sort((a,b)=>b.start-a.start))instrumented=instrumented.slice(0,e.start)+'(globalThis.__d3Hits['+JSON.stringify(e.context)+']=(globalThis.__d3Hits['+JSON.stringify(e.context)+']||0)+1,'+instrumented.slice(e.start,e.end)+')'+instrumented.slice(e.end);
 const temp=path.join(out,name.replaceAll('/','_')+'.probe.html');
 fs.writeFileSync(temp,html.slice(0,start)+'globalThis.__d3Hits=Object.create(null);\n'+instrumented+html.slice(end));
 return {file:name,definitions:[...defs].map(([helper,n])=>({helper,...loc(n)})),calls,probe:temp};
});
fs.writeFileSync(path.join(out,'target_graph.json'),JSON.stringify(reports,null,2)+'\n');
console.log('D3_GRAPH '+JSON.stringify(reports.map(r=>({file:r.file,definitions:r.definitions.length,calls:r.calls.map(x=>({helper:x.helper,context:x.context,line:x.line}))}))));
