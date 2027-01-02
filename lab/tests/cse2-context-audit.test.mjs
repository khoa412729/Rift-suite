import test from 'node:test';
import assert from 'node:assert/strict';
import {available,interactionScore,synergyScore,collisions,rankedBy} from '../research/context-audit.mjs';
test('availability masks actor and target abilities separately',()=>{
 const g={by:['Q'],vs:['R'],w:3};
 assert.equal(available(g,new Set(['R']),new Set()),true);
 assert.equal(available(g,new Set(),new Set(['R'])),false);
 assert.equal(interactionScore({gain:[g],loss:[{by:['Q'],vs:[],w:1}]},new Set(),new Set(['R'])),-1);
});
test('shared setup is diagnostic and directional',()=>{
 const g={who:['A','B'],by:'R',id:'mark',w:3};
 const l=[g,{...g,id:'follow',w:2},{...g,who:['B','A'],w:1}];
 assert.deepEqual(collisions(l),[{key:'A|R',ids:['mark','follow']}]);
 assert.ok(Math.abs(synergyScore(l)-3.9)<1e-9);
});
test('draft counterfactual ranking keeps production score and separates strength',()=>{
 const x={score:4.2,reasons:[{kind:'meta',score:2},{kind:'main',score:1},{kind:'counter',score:3},{kind:'minus',score:-1}]};
 assert.equal(rankedBy(x,'production'),4.2);assert.equal(rankedBy(x,'plain'),5);
 assert.equal(rankedBy(x,'meta'),3);assert.equal(rankedBy(x,'fit'),2);
 assert.equal(rankedBy(x,'meta4'),14);
});
