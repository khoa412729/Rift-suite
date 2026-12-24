'use strict';
// Read-only header census of installed Wild Rift external bundles. No decoding or gameplay-value inference.
// RIFT_ROSTER_JSON is a JSON array of roster names. Optional arguments: max/min file size in bytes.
const {execFileSync}=require('node:child_process');
const root='/sdcard/Android/data/com.riotgames.league.wildriftvn/files/DynamicDownload/Res/AB';
const terminal=process.env.POCO_TERMINAL||process.env.NOVA_TERMINAL;
if(!terminal)throw Error('No embedded terminal');
const shell=cmd=>execFileSync(process.execPath,[terminal,'-c',cmd],{encoding:'utf8',timeout:90000,maxBuffer:32*1024*1024});
const quote=s=>"'"+s.replace(/'/g,"'\\''")+"'";
// Supply a JSON array of reference champion names or slugs.
const roster=new Set(JSON.parse(process.env.RIFT_ROSTER_JSON || '[]').map(x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'')));
if(!roster.size)throw Error('RIFT_ROSTER_JSON must contain the reference roster');
const aliases={jarvan:'jarvaniv',mundo:'drmundo',monkeyking:'wukong',nunu:'nunuandwillump',drmundo:'drmundo',masteryi:'masteryi',cho_gath:'chogath',kong:'wukong'};
const lookup=raw=>{const k=raw.replace(/_/g,'').toLowerCase();return roster.has(k)?k:aliases[raw]||aliases[k]||null};
const awk='BEGIN{split("herodata skilldata itemdata spelldata cooldown hitbox attackdamage abilitypower magicresistance",keys," ")} {if(substr($0,1,4)=="==> " && substr($0,length($0)-3)==" <=="){f=substr($0,5,length($0)-8); print "H",f,0,"header";next} if(!f)next; z=0; t=tolower($0); if(index(t,"actors/h_")){s=t;while(match(s,/actors\\/h_[a-z0-9_]+/)){print "A",f,z,substr(s,RSTART+9,RLENGTH-9);s=substr(s,RSTART+RLENGTH)}} if(index(t,"_skill")||index(t,"_spell")){s=t;while(match(s,/[a-z]{2,22}_(skill|spell)[a-z0-9_]{1,45}/)){print "S",f,z,substr(s,RSTART,RLENGTH);s=substr(s,RSTART+RLENGTH)}} for(i in keys)if(index(t,keys[i]))print "K",f,z,keys[i]}';
const list=shell("find "+quote(root)+" -type f -name '*.bytes' -printf '%s %p\\n'").trim().split('\n').map(s=>{const m=s.match(/^(\d+) (.*)$/);if(!m||!m[2].startsWith(root+'/')||!m[2].endsWith('.bytes'))throw Error('Invalid inventory line');return {n:+m[1],p:m[2]};}).sort((a,b)=>a.n-b.n||a.p.localeCompare(b.p));
const cap=Number(process.argv[2]||Number.MAX_SAFE_INTEGER), min=Number(process.argv[3]||0);
const selected=list.filter(x=>x.n<=cap&&x.n>=min);
let total=selected.reduce((a,b)=>a+Math.min(b.n,65536),0), done=0,bytes=0,err=0,attempted=0,actor=new Map(),skill=new Map(),key=new Map(),other=new Map();
function add(map,k,f,t){let e=map.get(k);if(!e)map.set(k,e={files:new Set(),tokens:new Set(),sample:[f.split('/').pop(),t]});e.files.add(f);e.tokens.add(t);}
function scan(batch){
 const cmd='set -o pipefail; head -v -c 65536 '+batch.map(x=>quote(x.p)).join(' ')+' | strings -n 8 | awk '+quote(awk);
 attempted+=batch.length;
 try{
  const out=shell(cmd); const headers=new Set();const expected=new Set(batch.map(x=>x.p));
  for(const row of out.split('\n')) {
    const [kind,f,z,t]=row.trim().split(/\s+/);
    if(!t||!expected.has(f))continue; if(kind==='H'){headers.add(f);continue;}
    if(kind==='K'){add(key,t,f,t);continue;}
    const n=lookup(kind==='S'?t.split(/_(?:skill|spell)/)[0]:t);
    if(n)add(kind==='S'?skill:actor,n,f,t);else if(kind==='A')add(other,t,f,t);
  }
  if(headers.size!==batch.length)throw Error('Incomplete headers '+headers.size); done+=batch.length;bytes+=batch.reduce((a,b)=>a+Math.min(b.n,65536),0);
 }catch(e){err+=batch.length;console.log('BATCH_ERROR',batch.length,e.code||e.signal||e.message.slice(0,80));}
}
let batch=[],size=0,prev=Date.now(),start=prev;
console.log('START',JSON.stringify({inventory:list.length,selected:selected.length,total,cap,min}));
for(const x of selected){
 if(batch.length&&(batch.length>=350||size+Math.min(x.n,65536)>96*1024*1024)){
  scan(batch);batch=[];size=0;
  if(Date.now()-prev>6000){console.log('PROGRESS',JSON.stringify({done,attempted,err,bytes,actors:actor.size,skills:skill.size,seconds:Math.round((Date.now()-start)/1000)}));prev=Date.now();}
 }
 batch.push(x);size+=Math.min(x.n,65536);
}
if(batch.length)scan(batch);
const summary=m=>Object.fromEntries([...m].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>[k,[v.files.size,v.tokens.size,...v.sample]]));
console.log('RESULT',JSON.stringify({inventory:list.length,selected:selected.length,total,done,err,bytes,seconds:(Date.now()-start)/1000,actor:summary(actor),skill:summary(skill),keywords:summary(key),actorUnmatched:summary(new Map([...other].sort((a,b)=>b[1].files.size-a[1].files.size).slice(0,40)))}));
