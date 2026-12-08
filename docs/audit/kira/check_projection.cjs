#!/usr/bin/env node
"use strict";
// Audit-only: no edits, no generation, no source/authority transfer.
// Run from any directory: node docs/audit/kira/check_projection.cjs [--self-test]
// Conservative parser for the three existing JSON const literals, not a general JS parser.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const PAIRS = [
  {
    "name": "FOUNDATION",
    "source": "strategy/v1c/src/core_engine.js",
    "data": "strategy/data/Rift_Strat_Data_Pack_7_3g_v11_0_6.json"
  },
  {
    "name": "KN115",
    "source": "strategy/v1c/src/app_knowledge_legacy.js",
    "data": "strategy/data/Rift_Strategic_Knowledge_7_3g_v11_0_6.json"
  },
  {
    "name": "EVIDENCE113",
    "source": "strategy/v1c/src/app_decision.js",
    "data": "strategy/data/Rift_Strategic_Evidence_7_3g_v11_0_4.json"
  }
];
function requireCheck(ok,msg){if(!ok)throw new Error(msg);}

function strictObject(raw){
  requireCheck(typeof raw==="string","missing JSON input");
  let i=0;
  const ws=()=>{while(/[ \t\r\n]/.test(raw[i]||"")&&i<raw.length)i++;};
  const take=c=>{ws();requireCheck(raw[i]===c,"malformed JSON: expected "+c);i++;};
  function str(){
    ws();requireCheck(raw[i]==='"',"malformed JSON: expected string");
    const start=i++;
    while(i<raw.length){const c=raw[i++];if(c==="\\"){i++;continue;}if(c==='"')return JSON.parse(raw.slice(start,i));}
    throw Error("malformed JSON: unterminated string");
  }
  function val(){
    ws();const c=raw[i];
    if(c==="{"){
      i++;ws();const keys=new Set();
      if(raw[i]==="}"){i++;return;}
      while(true){const k=str();requireCheck(!keys.has(k),"duplicate JSON key: "+k);keys.add(k);take(":");val();ws();if(raw[i]==="}"){i++;return;}take(",");}
    }
    if(c==="["){
      i++;ws();if(raw[i]==="]"){i++;return;}
      while(true){val();ws();if(raw[i]==="]"){i++;return;}take(",");}
    }
    if(c==='"'){str();return;}
    const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(raw.slice(i));
    requireCheck(!!m,"malformed JSON: invalid value");
    if(!/^(true|false|null)$/.test(m[0]))requireCheck(Number.isFinite(Number(m[0])),"nonfinite JSON number");
    i+=m[0].length;
  }
  ws();requireCheck(raw[i]==="{","JSON root must be object");val();ws();requireCheck(i===raw.length,"malformed JSON: trailing content");
  return JSON.parse(raw);
}

function findLiteral(source,name){
  requireCheck(typeof source==="string","missing source input");
  requireCheck(/^[A-Za-z_$][\w$]*$/.test(name),"invalid constant name");
  // Deliberately conservative: extra declaration-shaped text (even comments) is ambiguity, not permission to edit.
  const all=[...source.matchAll(new RegExp("\\b(?:const|let|var)\\s+"+name+"\\b","g"))];
  requireCheck(all.length===1,"expected exactly one declaration of "+name);
  const m=new RegExp("^const\\s+"+name+"\\s*=\\s*\\{").exec(source.slice(all[0].index));
  requireCheck(!!m,"expected const JSON object for "+name);
  const start=all[0].index+m[0].length-1;
  let depth=0,quoted=false,escape=false;
  for(let j=start;j<source.length;j++){
    const c=source[j];
    if(quoted){if(escape)escape=false;else if(c==="\\")escape=true;else if(c==='"')quoted=false;continue;}
    if(c==='"')quoted=true;
    else if(c==="{")depth++;
    else if(c==="}"&&--depth===0){
      requireCheck(/^\s*;/.test(source.slice(j+1)),"missing literal terminator for "+name);
      return {start,end:j+1,raw:source.slice(start,j+1)};
    }
  }
  throw Error("unterminated object for "+name);
}

function auditOne(name,source,data){
  const value=strictObject(data),literal=findLiteral(source,name),existing=strictObject(literal.raw);
  const compact=JSON.stringify(value);
  requireCheck(JSON.stringify(existing)===compact,"value or property order drift: "+name);
  requireCheck(literal.raw===compact,"literal serialization drift: "+name);
  requireCheck(source.slice(0,literal.start)+compact+source.slice(literal.end)===source,"source reconstruction drift: "+name);
  return {name,status:"PASS",literalCharacters:literal.raw.length};
}

function runSelfTests(){
  const good='{"a":1,"b":{"x":"brace } and quote \\"","n":[true,null,2]}}';
  const source="const SAMPLE = "+good+";\nconst other=2;\n";
  let results=[];
  function pass(name,fn){fn();results.push({name,status:"PASS"});}
  function reject(name,fn,expected){let err;try{fn();}catch(e){err=e;}requireCheck(err&&String(err.message).includes(expected),"negative control did not reject as expected: "+name+" / "+err);results.push({name,status:"PASS"});}
  pass("exact reconstruction and escaped braces",()=>auditOne("SAMPLE",source,good));
  pass("formatted dataset is equivalent",()=>auditOne("SAMPLE",source,JSON.stringify(JSON.parse(good),null,2)));
  reject("changed dataset value",()=>auditOne("SAMPLE",source,good.replace('"a":1','"a":9')),"value or property order drift");
  reject("changed source value",()=>auditOne("SAMPLE",source.replace('"a":1','"a":2'),good),"value or property order drift");
  reject("changed key order",()=>auditOne("SAMPLE",source,JSON.stringify({b:JSON.parse(good).b,a:1})),"value or property order drift");
  reject("noncompact literal",()=>auditOne("SAMPLE",source.replace('"a":1','"a": 1'),good),"literal serialization drift");
  reject("missing dataset",()=>auditOne("SAMPLE",source,undefined),"missing JSON input");
  reject("missing source",()=>auditOne("SAMPLE",undefined,good),"missing source input");
  reject("missing declaration",()=>auditOne("SAMPLE","const OTHER={};",good),"exactly one declaration");
  reject("duplicate declaration",()=>auditOne("SAMPLE",source+source,good),"exactly one declaration");
  reject("duplicate dataset key",()=>auditOne("SAMPLE",source,'{"a":1,"a":2}'),"duplicate JSON key");
  reject("escaped duplicate nested key",()=>strictObject('{"b":{"x":1,"\\u0078":2}}'),"duplicate JSON key");
  reject("duplicate literal key",()=>auditOne("SAMPLE",source.replace('"a":1','"a":1,"a":1'),good),"duplicate JSON key");
  reject("malformed JSON",()=>strictObject('{"x":[1,]}'),"malformed JSON");
  reject("non-object root",()=>strictObject('[1]'),"root must be object");
  reject("trailing input",()=>strictObject('{"x":1}{}'),"trailing content");
  reject("missing terminator",()=>auditOne("SAMPLE",source.replace("};","}"),good),"missing literal terminator");
  reject("nonfinite number",()=>strictObject('{"x":1e999}'),"nonfinite JSON number");
  reject("ambiguous comment declaration",()=>auditOne("SAMPLE",source+"// const SAMPLE = {}",good),"exactly one declaration");
  return results;
}
function main(){
  const args=process.argv.slice(2);
  requireCheck(args.length===0||(args.length===1&&args[0]==="--self-test"),"usage: check_projection.cjs [--self-test]");
  const tests=runSelfTests();
  if(args.length){console.log(JSON.stringify({scope:"synthetic parser controls only",tests},null,2));return;}
  const root=path.resolve(__dirname,"../../..");
  const read=relative=>{
    const file=path.join(root,relative);
    requireCheck(fs.realpathSync(file)===file,"symlinked input: "+relative);
    return new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(fs.readFileSync(file));
  };
  // Reuse the existing protected SHA-256 gate; never update its expectations.
  const gate=spawnSync("python3",[path.join(root,"strategy/scripts/verify_foundation.py")],{encoding:"utf8"});
  requireCheck(!gate.error&&gate.status===0,"existing protected foundation gate failed: "+(gate.error||gate.stderr||gate.stdout));
  const records=PAIRS.map(p=>auditOne(p.name,read(p.source),read(p.data)));
  console.log(JSON.stringify({scope:"representation parity only; not gameplay truth, rights, release or canonical approval",protectedGate:gate.stdout.trim(),records,tests},null,2));
}
module.exports={strictObject,findLiteral,auditOne,runSelfTests};
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
