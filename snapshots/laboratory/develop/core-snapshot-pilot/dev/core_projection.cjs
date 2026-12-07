'use strict';
// Deterministic legacy compatibility projection. No network, evaluation or runtime fetch.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'), own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const marker='/*__R2_FOUNDATION_PROJECTION__*/';
function requireOK(ok,msg){if(!ok)throw Error(msg);}
function object(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function digest(b,alg='sha256'){return crypto.createHash(alg).update(b).digest('hex');}
function blob(b){return digest(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');}
function apply(base,d){
  if(d===null)return base;
  requireOK(object(d),'invalid projection');
  if(own(d,'replace')){requireOK(Object.keys(d).length===1,'invalid replacement');return d.replace;}
  requireOK(Object.keys(d).length===2&&Array.isArray(d.keys)&&object(d.changes)&&object(base),'invalid object projection');
  requireOK(d.keys.every(k=>typeof k==='string')&&new Set(d.keys).size===d.keys.length&&Object.keys(d.changes).every(k=>d.keys.includes(k)),'invalid projected keys');
  const out=Object.create(null);
  for(const k of d.keys){
    requireOK(own(base,k)||own(d.changes,k),'missing projection key');
    out[k]=own(d.changes,k)?apply(own(base,k)?base[k]:undefined,d.changes[k]):base[k];
  }
  return out;
}
function render(template,source,overlay,pins){
  requireOK(overlay.schema===1&&overlay.kind==='legacy_lab_projection_only'&&overlay.baseline==='R2'&&overlay.patch==='7.3g','unsupported projection');
  requireOK(overlay.source_path==='core/Rift_Data_Pack_7_3g_v10_4_5_R2.json','unexpected source path');
  requireOK(pins.core==='R2'&&pins.patch==='7.3g'&&pins.sha256[overlay.source_path]===overlay.source_sha256&&digest(source)===overlay.source_sha256,'R2 source hash mismatch');
  const base=JSON.parse(source.toString('utf8'));
  requireOK(base.targetPatch==='7.3g','wrong source patch');
  const data=apply(base,overlay.delta);
  let literal=JSON.stringify(data);
  const fix=overlay.format_fix;
  requireOK(typeof fix.from==='string'&&fix.from.length>0&&typeof fix.to==='string'&&literal.split(fix.from).length===2,'format fix mismatch');
  literal=literal.replace(fix.from,fix.to);
  requireOK(JSON.stringify(JSON.parse(literal))===JSON.stringify(data),'format changed JSON semantics');
  requireOK(template.split(marker).length===2,'template marker count');
  const rendered=template.replace(marker,()=>literal);
  requireOK(blob(Buffer.from(rendered,'utf8'))===overlay.original_engine_blob,'legacy engine reconstruction mismatch');
  return rendered;
}
function load(){
  const overlay=JSON.parse(fs.readFileSync(path.join(root,'quality/core_projection.json'),'utf8'));
  const source=fs.readFileSync(path.join(root,'core/Rift_Data_Pack_7_3g_v10_4_5_R2.json'));
  const pins=JSON.parse(fs.readFileSync(path.join(root,'quality/pins.json'),'utf8'));
  const template=fs.readFileSync(path.join(root,'dev/engine_part2.js'),'utf8');
  return {template,source,overlay,pins};
}
module.exports={apply,render,load,blob};
if(require.main===module){const x=load();process.stdout.write(render(x.template,x.source,x.overlay,x.pins));}
