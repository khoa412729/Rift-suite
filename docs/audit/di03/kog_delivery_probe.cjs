/* Research-only component probe; not a second simulator or client validation.
 * Reuse the exact pinned Laboratory on-hit helper. Supplied calls are already
 * eligible landed attacks; no attack scheduler, defense, kill, or movement model.
 * W raw magic damage only. Equal mitigation would preserve comparisons.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../../..');
const source = fs.readFileSync(path.join(root, 'laboratory/dev/combat_onhit.js'));
const blob = crypto.createHash('sha1').update(`blob ${source.length}\0`).update(source).digest('hex');
assert.equal(blob, 'bb8c9179f1e99cbffcf8bf237d828003c9ddb297');
const create = vm.runInNewContext(source.toString('utf8') + '\ncreateOnHitEffects', {});
const inputs = [
  {id:'higher_hp_two_hits',hp:4000,ap:0,times:[1,2],expected:360},
  {id:'lower_hp_six_hits',hp:2000,ap:0,times:[1,2,3,4,5,6],expected:540},
  {id:'lower_hp_four_hits',hp:2000,ap:0,times:[1,2,3,4],expected:360},
  {id:'higher_hp_two_hits_ap100',hp:4000,ap:100,times:[1,2],expected:440},
  {id:'lower_hp_six_hits_ap100',hp:2000,ap:100,times:[1,2,3,4,5,6],expected:660},
  {id:'no_eligible_hits',hp:4000,ap:0,times:[],expected:0},
  {id:'expiry_boundary',hp:4000,ap:0,times:[7.999,8,8.001],expected:180},
];
function probe(input) {
  const packets = [], state = {hp:input.hp,t:0};
  const effects = create({state,dyn:{n:"Kog'Maw",r8:{wRank:4,wUntil:8}},yi:false,
    o:{},has:()=>false,base:{},s:{},target:{hp:input.hp},stats:()=>({ap:input.ap}),
    dmg:(name,kind,raw)=>{assert.equal(name,"Kog'Maw · Bio-Arcane Barrage");assert.equal(kind,'magic');packets.push({t:state.t,raw});},
  });
  for (const time of input.times) {state.t=time;effects.onhit();}
  const raw = packets.reduce((sum,p)=>sum+p.raw,0);
  assert.ok(Math.abs(raw-input.expected)<1e-9, input.id);
  return {...input,observed:Math.round(raw*1e9)/1e9,packets};
}
const rows=inputs.map(input=>{const result=probe(input);assert.deepEqual(probe(input),result);return result;});
console.log(JSON.stringify({status:'PASS_COMPONENT_ONLY',sourceBlob:blob,node:process.version,clientVerified:false,scope:'W rank 4; supplied landed-hit times, raw magic damage only; no full combat simulation',rows},null,2));
