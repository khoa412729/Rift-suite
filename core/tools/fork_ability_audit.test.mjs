import test from 'node:test';
import assert from 'node:assert/strict';
import { auditDepth, readRepos, sourceFiles } from './fork_ability_audit.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const fixture=()=>({
  statsAbilities:{champions:[{heroId:1,abilities:[{slot:'1',cooldown:[8,7]},{slot:'2',cooldown:[10]},{slot:'3',cooldown:[2]},{slot:'ultimate',cooldown:null}]},{heroId:2,abilities:[]}]},
  statsRoster:{champions:[{heroId:1,slug:'alpha'},{heroId:2,slug:'beta'}]},
  forge:[{id:'alpha',abilities:{q:{slot:'q',cooldown:[8,7],confidence:'high'}},extraAbilities:[],parseWarnings:[]}],
  forgePatch:{changes:[]},forgeBaseline:{_meta:{status_counts:{}}},forgeValidation:{errorCount:0,warningCount:0},
  active:[{cnHeroId:'1',abilities:[{id:'alpha_q',cooldown:[8,7.5],source:'test'},{id:'alpha_w',cooldown:[10,10]},{id:'alpha_e',cooldown:[2]},{id:'alpha_e_2',cooldown:[2]}]},{cnHeroId:'2',abilities:[]},{cnHeroId:'2',abilities:[]}],
  legacy:[],activeItems:[{id:'one',tier:'completed'}],legacyItems:[{id:'two',tier:'component'}],
  activeRunes:[],legacyRunes:[],activeOverrides:{patch:'test'},matchups:{roles:{Solo:{alpha:{hardCounters:[{}]}}}},
  snapshots:[{date:'test',brackets:{legendary:{baron:[{heroId:1}]}}}],snapshotPaths:['x']
});
test('separates fractional disagreement, rank shape, multiform and missing evidence',()=>{
 const out=auditDepth(fixture());const c=out.cooldowns[0];
 assert.equal(c.matchedChampions,1);assert.equal(c.ambiguousChampions,1);
 assert.equal(c.valueDifferent,1);assert.equal(c.floorPattern,1);assert.equal(c.shapeDifferent,1);assert.equal(c.ambiguousCandidate,1);assert.equal(c.missingReference,1);
 assert.equal(out.stats.cooldownScalars,4);assert.equal(out.stats.fractionalCooldownScalars,0);
});
test('does not conflate active item catalogue or hard-counter rows with declared totals',()=>{
 const out=auditDepth(fixture());assert.equal(out.engine.activeOnlyItems,1);assert.equal(out.engine.legacyOnlyItems,1);
 assert.equal(out.engine.matchup.roleProfiles,1);assert.equal(out.engine.matchup.hardCounterRows,1);assert.equal(out.stats.samples[0].legendaryRows,1);
});

test('reads sibling local forks and runs the CLI without copying their data into the repository',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'rift-fork-audit-'));
  try{
    const input=fixture();
    for(const [key,parts] of Object.entries(sourceFiles)){
      const dest=path.join(root,...parts);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(input[key]));
    }
    const dir=path.join(root,'wildrift-stats','data','snapshots');fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'2026-12-21.json'),JSON.stringify(input.snapshots[0]));
    assert.equal(readRepos(root).snapshotPaths.length,1);
    const output=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('./fork_ability_audit.mjs',import.meta.url)),'--repos',root],{encoding:'utf8'}));
    assert.equal(output.cooldowns[0].floorPattern,1);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
});
