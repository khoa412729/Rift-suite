import assert from 'node:assert/strict';
import test from 'node:test';
import {mean,median,trimmed,foldFor,referencePool,residual} from '../research/normalization.mjs';
test('robust centers do not mutate evidence',()=>{
 const a=[2,1,99,3,4,5,6,7,8,9], original=[...a];
 assert.equal(mean([]),0);assert.equal(median([1,99,2]),2);assert.equal(trimmed(a),5.5);assert.deepEqual(a,original);
});
test('both test endpoints and group peers are excluded, reverse pair same pool',()=>{
 const a=['A','B','C','D','E','F','G','H'], f=foldFor('A');
 const p=referencePool(a,foldFor,f,'A','B');
 assert.ok(!p.includes('A')&&!p.includes('B'));
 assert.ok(p.every(n=>foldFor(n)!==f));
 assert.deepEqual(referencePool(a,foldFor,f,'B','A'),p);
});
test('centering separates global strength and directed interaction, and reverses sign',()=>{
 const strength={A:10,B:2,C:6,D:5};const raw=(a,b)=>strength[a]-strength[b]+(a==='A'&&b==='B'?3:a==='B'&&b==='A'?-3:0);
 assert.equal(residual(raw,'A','B',['C','D']),3);assert.equal(residual(raw,'B','A',['C','D']),-3);
 assert.equal(residual(raw,'A','B',['C','D'],{shrink:.5}),7);
});
test('role pools preserve direction and remain finite when sparse',()=>{
 const raw=(a,b)=>a.charCodeAt(0)-b.charCodeAt(0), opts={roleA:'baron',roleB:'mid',inRole:(x,l)=>x==='C'&&l==='mid'};
 const v=residual(raw,'A','B',['C','D'],opts);
 const reverse=residual(raw,'B','A',['C','D'],{...opts,roleA:'mid',roleB:'baron'});
 assert.equal(v,-reverse); assert.ok(Number.isFinite(residual(raw,'A','B',[],{scale:true})));
});
