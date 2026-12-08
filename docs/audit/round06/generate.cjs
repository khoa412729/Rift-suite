'use strict';
// Generate a consumer-local legacy delta, not a canonical fact store.
// Run only inside disposable Laboratory checkout; no network.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const lab=path.resolve(process.argv[2]),baseCommit=process.argv[3],old=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));
const src=path.join(lab,'dev/engine_part2.js'),source=fs.readFileSync(path.join(lab,old.source_path)),pins=JSON.parse(fs.readFileSync(path.join(lab,'quality/pins.json')));
const projector=require(path.join(lab,'dev/core_projection.cjs'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const assert=require('node:assert/strict'),own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const raw=fs.readFileSync(src,'utf8'), marker='/*__R2_FOUNDATION_PROJECTION__*/';
assert(!raw.includes(marker));const matches=[...raw.matchAll(/^const FOUNDATION = (\{[^\r\n]*\});$/gm)];assert.equal(matches.length,1);
const literal=matches[0][1], target=JSON.parse(literal),data=JSON.parse(source);
assert.equal(hash(source),old.source_sha256);assert.equal(pins.sha256[old.source_path],old.source_sha256);
function delta(a,b){
 if(JSON.stringify(a)===JSON.stringify(b))return null;
 if(object(a)&&object(b)){const keys=Object.keys(b),changes=Object.create(null);for(const k of keys){const d=delta(own(a,k)?a[k]:undefined,b[k]);if(d!==null)changes[k]=d;}return {keys,changes};}
 return {replace:b};
}
const d=delta(data,target),reconstructed=projector.apply(data,d);
assert.equal(JSON.stringify(reconstructed),JSON.stringify(target));
const normalized=JSON.stringify(reconstructed);
// Retain the historical harmless lexical correction only if exact current literal proves it.
assert.equal(normalized.split(old.format_fix.from).length,2);
assert.equal(normalized.replace(old.format_fix.from,old.format_fix.to),literal);
const original=projector.blob(Buffer.from(raw,'utf8')),template=raw.replace(matches[0][0],()=> 'const FOUNDATION = '+marker+';');
const overlay={schema:1,kind:'legacy_lab_projection_only',baseline:'R2',patch:'7.3g',source_path:old.source_path,source_sha256:hash(source),original_engine_blob:original,source_commit:baseCommit,format_fix:old.format_fix,delta:d};
assert.equal(projector.render(template,source,overlay,pins),raw);
fs.writeFileSync(src,template);fs.writeFileSync(path.join(lab,'quality/core_projection.json'),JSON.stringify(overlay)+'\n');
const sections={};
for(const k of Object.keys(target)){if(!object(target[k])||!object(data[k]))continue;let keys=Object.keys(target[k]);sections[k]={embedded:keys.length,pinned:Object.keys(data[k]).length,changed_shared:keys.filter(x=>own(data[k],x)&&JSON.stringify(data[k][x])!==JSON.stringify(target[k][x])).length,pinned_only:Object.keys(data[k]).filter(x=>!own(target[k],x)).length};}
const summary={schema:1,base_commit:baseCommit,source_sha256:hash(source),original_engine_blob:original,template_sha256:hash(template),overlay_sha256:hash(JSON.stringify(overlay)+'\n'),raw_engine_bytes:Buffer.byteLength(raw),template_bytes:Buffer.byteLength(template),literal_utf16_units:literal.length,delta_bytes:Buffer.byteLength(JSON.stringify(d)),overlay_bytes:Buffer.byteLength(JSON.stringify(overlay)+'\n'),sections,exact_reconstruction:true,authority:'consumer-local legacy compatibility only'};
console.log('R06_PROJECTION '+JSON.stringify(summary));
