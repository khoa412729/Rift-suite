#!/usr/bin/env node
// Research-only inventory of locally supplied ZIP/APK archives.
// No network, mutation, decryption, raw asset export or gameplay inference.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const table = new Uint32Array(256);
for (let n=0;n<256;n++) {
  let c=n;
  for (let i=0;i<8;i++) c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);
  table[n]=c>>>0;
}
function crc32(buf) {
  if (typeof zlib.crc32==='function') return zlib.crc32(buf)>>>0;
  let c=0xffffffff;
  for (const b of buf) c=(c>>>8)^table[(c^b)&255];
  return (~c)>>>0;
}
function inspect(apk) {
  const fd=fs.openSync(apk,'r');
  function read(off,len) {
    const b=Buffer.allocUnsafe(len);
    for(let n=0;n<len;) {
      const k=fs.readSync(fd,b,n,len-n,off+n);
      if(!k) throw Error('unexpected EOF');
      n+=k;
    }
    return b;
  }
  try {
    const size=fs.fstatSync(fd).size;
    const t=read(Math.max(0,size-65557),Math.min(size,65557));
    let e=-1;
    for(let i=t.length-22;i>=0;i--) {
      if(t.readUInt32LE(i)===0x06054b50 && i+22+t.readUInt16LE(i+20)===t.length) {e=i;break;}
    }
    if(e<0) throw Error('ZIP EOCD not found');
    const count=t.readUInt16LE(e+10), len=t.readUInt32LE(e+12), off=t.readUInt32LE(e+16);
    if(count===0xffff || len===0xffffffff || off===0xffffffff) throw Error('ZIP64 is not supported by this research tool');
    if(t.readUInt16LE(e+4)!==0 || t.readUInt16LE(e+6)!==0) throw Error('multi-disk ZIP not supported');
    const cd=read(off,len), entries=[];
    let p=0;
    for(let i=0;i<count;i++){
      if(cd.readUInt32LE(p)!==0x02014b50) throw Error('invalid central directory');
      const nl=cd.readUInt16LE(p+28),xl=cd.readUInt16LE(p+30),cl=cd.readUInt16LE(p+32);
      entries.push({name:cd.toString('utf8',p+46,p+46+nl),method:cd.readUInt16LE(p+10),
        flags:cd.readUInt16LE(p+8),crc:cd.readUInt32LE(p+16),compressed:cd.readUInt32LE(p+20),
        size:cd.readUInt32LE(p+24),offset:cd.readUInt32LE(p+42)});
      p+=46+nl+xl+cl;
    }
    const prefix='assets/assetpack/', byName=new Map(entries.map(x=>[x.name,x]));
    const meta=new Map(), wanted=new Set(['PADSet.json','filelist.bytes','Res/LVDATA.bytes','Res/LCData.bytes','Res/LUAData.bytes'].map(x=>prefix+x));
    const out={apk:path.basename(apk),archiveBytes:size,entries:count,crcPassed:0,uncompressedBytes:0,fbau:0,luaBytecode:0,errors:[],vfsHeaders:[]};
    for(const x of entries){
      try {
        if(x.flags&1) throw Error('ZIP entry encrypted');
        const h=read(x.offset,30);
        if(h.readUInt32LE(0)!==0x04034b50) throw Error('invalid local header');
        const raw=read(x.offset+30+h.readUInt16LE(26)+h.readUInt16LE(28),x.compressed);
        const content=x.method===0?raw:x.method===8?zlib.inflateRawSync(raw):null;
        if(!content) throw Error('unsupported ZIP compression method');
        if(content.length!==x.size || crc32(content)!==x.crc) throw Error('length or CRC mismatch');
        out.crcPassed++;out.uncompressedBytes+=content.length;
        if(content.subarray(0,4).toString()==='FBAU')out.fbau++;
        if(content.subarray(0,4).toString('hex')==='1b4c7561')out.luaBytecode++;
        if(wanted.has(x.name))meta.set(x.name,content.toString('utf8'));
        if(x.name.endsWith('.vfs')&&content.length>=16){
          out.vfsHeaders.push({bytes:content.length,offset4:content.readUInt32LE(4),offset8:content.readUInt32LE(8),
            offset12:content.readUInt32LE(12),sizeFieldMatches:content.readUInt32LE(12)===content.length});
        }
      } catch(err){out.errors.push({entryIndex:out.crcPassed+out.errors.length,error:String(err.message)});}
    }
    const refs=(name,sep)=>new Set((meta.get(prefix+name)??'').split(sep).map(x=>x.trim()).filter(Boolean));
    if(meta.has(prefix+'PADSet.json')){
      const pad=JSON.parse(meta.get(prefix+'PADSet.json'));
      out.padGroups=Object.entries(pad).map(([group,items])=>{
        if(!Array.isArray(items))throw Error('unexpected PAD group');
        const absent=items.filter(x=>typeof x==='string'&&!byName.has(prefix+x));
        return {group,references:items.length,present:items.length-absent.length,missing:absent.length,
          missingAudio:absent.filter(x=>x.startsWith('Audio/')).length};
      });
    }
    if(meta.has(prefix+'filelist.bytes')){
      const list=refs('filelist.bytes',/\r?\n/);
      out.filelist={unique:list.size,present:[...list].filter(x=>byName.has(prefix+x)).length};
    }
    if(meta.has(prefix+'Res/LVDATA.bytes')||meta.has(prefix+'Res/LCData.bytes')){
      const lv=refs('Res/LVDATA.bytes',','),lc=refs('Res/LCData.bytes',','),union=new Set([...lv,...lc]);
      const packaged=new Set(entries.filter(x=>x.name.endsWith('.vfs')).map(x=>path.posix.basename(x.name)));
      out.vfsReferences={lv:lv.size,lc:lc.size,intersection:[...lv].filter(x=>lc.has(x)).length,unique:union.size,
        matchedInArchive:[...union].filter(x=>packaged.has(x)).length};
    }
    if(meta.has(prefix+'Res/LUAData.bytes'))out.luaReferences=refs('Res/LUAData.bytes',',').size;
    return out;
  } finally {fs.closeSync(fd);}
}

const args=process.argv.slice(2);
if(!args.length){console.error('Usage: node native_client_inventory.mjs <local.apk> [additional.apk ...]');process.exitCode=2;}
else {
  const results=[];
  for(const apk of args){
    try{results.push(inspect(apk));}
    catch(e){results.push({apk:path.basename(apk),fatal:String(e.message)});process.exitCode=1;}
  }
  console.log(JSON.stringify(results,null,2));
  if(results.some(x=>x.fatal||x.errors?.length)) process.exitCode=1;
}
