'use strict';
// POCO local read-only resource identifier census. No asset export or decoding.
const fs=require('node:fs'), path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const args=process.argv.slice(2), opt=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const mode=args[0]||'status', dir=path.resolve(__dirname,opt('--out','results'));
const root=opt('--root','/sdcard/Android/data/com.riotgames.league.wildriftvn/files/DynamicDownload/Res');
const scope=opt('--scope','ab'), limit=Number(opt('--limit','Infinity'));
const terminal=process.env.POCO_TERMINAL||process.env.NOVA_TERMINAL;
const q=s=>"'"+String(s).replace(/'/g,"'\\''")+"'";
const shell=cmd=>execFileSync(process.execPath,[terminal,'-c',cmd],{encoding:'utf8',timeout:90000,maxBuffer:32*1024*1024});
fs.mkdirSync(dir,{recursive:true});
const statusFile=path.join(dir,'status.json'), journal=path.join(dir,'records.ndjson'), lock=path.join(dir,'pid');
const atomic=(f,o)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(o,null,2));fs.renameSync(f+'.tmp',f)};
const alive=p=>{try{process.kill(Number(p),0);return Number(p)>1}catch{return false}};
const running=()=>fs.existsSync(lock)&&alive(fs.readFileSync(lock,'utf8'));
if(mode==='status'){console.log(JSON.stringify({running:running(),...(fs.existsSync(statusFile)?JSON.parse(fs.readFileSync(statusFile)): {state:'not started'})},null,2));process.exit(0)}
if(mode!=='run')throw Error('Usage: scan.cjs run|status [--scope ab|all] [--out folder] [--limit number] [--root path]');
if(!terminal)throw Error('Embedded Shell not available');
if(!['ab','all'].includes(scope))throw Error('Invalid scope');
if(running())throw Error('A scan already runs in '+dir);
if(fs.existsSync(lock))fs.unlinkSync(lock);
fs.writeFileSync(lock,String(process.pid),{flag:'wx'});
const release=()=>{try{if(fs.readFileSync(lock,'utf8')===String(process.pid))fs.unlinkSync(lock)}catch{}};
process.on('exit',release);process.on('SIGTERM',()=>process.exit(143));process.on('SIGINT',()=>process.exit(130));
const keys=['actors/h_','_skill','_spell','HeroData','SkillData','ItemData','SpellData','HeroAttr','Cooldown','Hitbox','AttackDamage','AbilityPower','MagicResistance','CastTime','ManaCost','BaseDamage','DamageType','MoveSpeed','AttackSpeed','ArmorPenetration'];
const patterns=[...new Set(keys.flatMap(k=>[k,k.toLowerCase(),k.toUpperCase()]))];
const roster=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'roster.json'),'utf8')).map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,'')));
const aliases={jarvan:'jarvaniv',mundo:'drmundo',monkeyking:'wukong',nunu:'nunuandwillump',kong:'wukong'};
const lookup=s=>{let k=s.replace(/[^a-z0-9]/g,'');return roster.has(k)?k:roster.has(aliases[k])?aliases[k]:null};
const awk="BEGIN{OFS=\"\\t\";split(\"herodata skilldata itemdata spelldata heroattr cooldown hitbox attackdamage abilitypower magicresistance casttime manacost basedamage damagetype movespeed attackspeed armorpenetration\",keys,\" \")} {f=$1;sub(/:$/,\"\",f);t=tolower($0);if(index(t,\"actors/h_\")){s=t;while(match(s,/actors\\/h_[a-z0-9_]+/)){print \"a\",f,substr(s,RSTART+9,RLENGTH-9);s=substr(s,RSTART+RLENGTH)}}if(index(t,\"_skill\")||index(t,\"_spell\")){s=t;while(match(s,/[a-z]{2,32}_(skill|spell)[a-z0-9_]{1,64}/)){print \"s\",f,substr(s,RSTART,RLENGTH);s=substr(s,RSTART+RLENGTH)}}for(i in keys)if(index(t,keys[i]))print \"k\",f,keys[i]}";
console.log('INVENTORY',scope,root);
const find=scope==='ab'?'find '+q(root+'/AB')+" -type f -name '*.bytes'":'find '+q(root)+' -type f';
const files=shell(find+" -printf '%s %T@ %p\\n'").trim().split('\n').filter(Boolean).map(s=>{
 const m=s.match(/^(\d+) ([^ ]+) (.+)$/);if(!m)throw Error('Invalid inventory: '+s.slice(0,100));
 return {n:Number(m[1]),m:m[2],p:m[3],id:createHash('sha256').update(s).digest('hex')};
}).sort((a,b)=>a.n-b.n||a.p.localeCompare(b.p)).slice(0,limit);
const records=new Map();
if(fs.existsSync(journal))for(const line of fs.readFileSync(journal,'utf8').split('\n')){try{const r=JSON.parse(line);records.set(r.id,r)}catch{}}
const write=batch=>{fs.appendFileSync(journal,'\n'+batch.map(x=>JSON.stringify(x)).join('\n')+'\n');for(const r of batch)records.set(r.id,r)};
const total=files.reduce((s,x)=>s+x.n,0);let started=Date.now();
function snapshot(phase,full=false){
 let searched=0,searchedBytes=0,candidates=0,extracted=0,errors=0;const champions=new Map(),kcounts={};
 for(const f of files){const r=records.get(f.id);if(!r)continue;
 if(r.search==='error'||r.extract==='error')errors++;
 if(r.search==='ok'){searched++;searchedBytes+=f.n;if(r.match)candidates++}
 if(r.extract==='ok'){extracted++;for(const k of r.k||[])kcounts[k]=(kcounts[k]||0)+1;
 for(const t of r.s||[]){const k=lookup(t.split(/_(?:skill|spell)/)[0]);if(!k)continue;let a=champions.get(k);if(!a)champions.set(k,a={files:0,tokens:new Set()});a.tokens.add(t)}
 for(const k of new Set((r.s||[]).map(t=>lookup(t.split(/_(?:skill|spell)/)[0])).filter(Boolean)))champions.get(k).files++;
 }}
 const st={phase,scope,root,pid:process.pid,files:files.length,totalBytes:total,searched,searchedBytes,candidates,extracted,errors,champions:champions.size,referenceRoster:roster.size,elapsedSeconds:Math.round((Date.now()-started)/1000),updated:new Date().toISOString()};
 atomic(statusFile,st);
 if(full)atomic(path.join(dir,'summary.json'),{...st,keywords:kcounts,championIdentifiers:Object.fromEntries([...champions].sort().map(([k,v])=>[k,{files:v.files,tokens:[...v.tokens].sort()}])),note:'Identifier evidence only; not decoded gameplay stats. searchedBytes refers to sizes of searched files.'});
 console.log('PROGRESS',JSON.stringify(st));
}
function batches(list,fn,cap=128*1024*1024,max=180){let b=[],n=0;for(const f of list){if(b.length&&(n+f.n>cap||b.length>=max)){fn(b);b=[];n=0}b.push(f);n+=f.n;}if(b.length)fn(b)}
function search(b){
 try{
 const out=shell('grep -aFl '+patterns.map(k=>'-e '+q(k)).join(' ')+' -- '+b.map(x=>q(x.p)).join(' ')+'; rc=$?; [ "$rc" -le 1 ]');
 const matched=new Set(out.trim().split('\n'));write(b.map(f=>({...f,search:'ok',match:matched.has(f.p)})));
 }catch(e){if(b.length>1){let m=Math.ceil(b.length/2);search(b.slice(0,m));search(b.slice(m));return}write([{...b[0],search:'error',error:String(e.message).slice(0,200)}]);}
 snapshot('search');
}
function extract(b){
 try{
 const out=shell('set -o pipefail; strings -f -n 8 '+b.map(x=>q(x.p)).join(' ')+' | awk '+q(awk));
 const found=new Map(b.map(f=>[f.p,{s:new Set(),a:new Set(),k:new Set()}]));
 for(const l of out.split('\n')){const [kind,p,t]=l.split('\t');const r=found.get(p);if(r&&r[kind]&&t)r[kind].add(t)}
 write(b.map(f=>{const r=found.get(f.p);return {...f,search:'ok',match:true,extract:'ok',s:[...r.s],a:[...r.a],k:[...r.k]}}));
 }catch(e){if(b.length>1){let m=Math.ceil(b.length/2);extract(b.slice(0,m));extract(b.slice(m));return}write([{...b[0],search:'ok',match:true,extract:'error',error:String(e.message).slice(0,200)}]);}
 snapshot('extract',true);
}
snapshot('search');
batches(files.filter(f=>records.get(f.id)?.search!=='ok'),search);
snapshot('extract',true);
batches(files.filter(f=>{const r=records.get(f.id);return r?.match&&r.extract!=='ok'}),extract,64*1024*1024,80);
const incomplete=files.some(f=>{const r=records.get(f.id);return r?.search!=='ok'||(r.match&&r.extract!=='ok')});
snapshot(incomplete?'incomplete':'complete',true);
