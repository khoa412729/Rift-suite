"""D3 slice 01: native Lab event timing fixture, no gameplay certification.
T02-LAB is a new diagnostic, not a rewrite of the historical T02 disposition.
No simulated event constructed by this adapter; use actual mechanism1044 trace.
"""
import json,hashlib,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
LAB=ROOT/"laboratory";OUT=Path("/tmp/d3-metadata");OUT.mkdir(exist_ok=True)
BASE="6f613fe2d074fe2b5a9391d58fd5acefa55d5038"
D2="cc7f1adbc086125d62d0f51bc25274db0597932c"
FILES={"Rift_Laboratory_v1_1_preview.html":"2c347d7a22e2440bebba6f6349834ee1d0abed37b4a5881b941472d9195a5b36","qa/v11/legacy_compat.html":"8fe4b0ff420420880f2c697de47f11a019b381ebc4fdba5333e6f987611197b9"}
def git(*args):return subprocess.check_output(["git",*args],cwd=ROOT)
def need(ok,msg):
    if not ok:raise AssertionError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
PROBE=r"""()=> {
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},near=(a,b)=>Math.abs(a-b)<1e-7;
 const target={hp:100000,armor:0,mr:0},cases=[];
 const fresh=()=>labInventoryR3('Lux',[],15,target,100000);
 const snap=fresh(),original=JSON.stringify(FOUNDATION);
 const raw=40*(1+snap.s.armor/100);
 const opts={level:15,seconds:2,uptime:100,castInterval:0,allowTemplate:true,manualAttacks:[1]};
 function run(label,events,expected,manual=[1]){
   const o={...opts,manualAttacks:manual,defense:{events}};
   const r=mechanism1044(fresh(),target,[],{...o,traceEvents:true}),plain=mechanism1044(fresh(),target,[],o);
   const copy=JSON.parse(JSON.stringify(r));delete copy.traceEvents;delete copy.options.traceEvents;
   ck(JSON.stringify(copy)===JSON.stringify(plain),'trace-on/off '+label);
   ck(JSON.stringify(r)===JSON.stringify(mechanism1044(fresh(),target,[],{...o,traceEvents:true})),'repeatability '+label);
   const a=ResearchAPI.auditLedger({result:r});ck(a.status==='RECORDED','ledger audit '+label);
   const d=r.defense,trace=r.traceEvents;
   ck(near(d.startHP-d.hp,expected.hpLoss),'HP loss '+label);
   ck(near(d.totals.shieldAbsorbed,expected.absorbed),'shield absorption '+label);
   ck(r.attacks===expected.attacks,'actual auto count '+label);
   const phaseRows=trace.filter(e=>e.t===1&&(e.kind==='real-auto'||(e.kind==='packet'&&e.source==='Basic attack')||(e.kind==='defense-log'&&['shield-expire','incoming','death'].includes(e.values.defenseKind)))).map(e=>({id:e.id,kind:e.kind==='defense-log'?e.values.defenseKind:e.kind,t:e.t,source:e.source}));
   const actual=phaseRows.map(e=>e.kind);
   if(expected.order)ck(JSON.stringify(actual)===JSON.stringify(expected.order),'native phase order '+label+' '+actual.join(','));
   if(expected.attacks)ck(trace.some(e=>e.kind==='packet'&&e.source==='Basic attack'),'native AA packet');
   else ck(!trace.some(e=>e.kind==='real-auto'||e.kind==='packet'&&e.source==='Basic attack'),'death short circuit');
   cases.push({label,order:actual,trace:phaseRows,hpLoss:d.startHP-d.hp,absorbed:d.totals.shieldAbsorbed,attacks:r.attacks,
     deathTime:d.deathTime,trace_parity:true,ledger_audit:a.status});
 }
 const shield={t:0,kind:'shield',amount:30,arg:'1'};
 const hit=t=>({t,kind:'physical',amount:raw});
 run('same_tick',[shield,hit(1)],{hpLoss:40,absorbed:0,attacks:1,order:['shield-expire','incoming','real-auto','packet']});
 run('prior_tick',[shield,hit(.95)],{hpLoss:10,absorbed:30,attacks:1,order:['real-auto','packet']});
 run('later_tick',[shield,hit(1.05)],{hpLoss:40,absorbed:0,attacks:1,order:['shield-expire','real-auto','packet']});
 run('lethal_same_tick',[shield,{t:1,kind:'true',amount:snap.s.hp+100}],{hpLoss:snap.s.hp,absorbed:0,attacks:0});
 const s=resolveResistancePair(-100,-50,50,15,50,15,'signed'),c=resolveResistancePair(-100,-50,50,15,50,15,'legacy-clamp');
 ck(s.armor===-100&&s.mr===-50&&c.armor===0&&c.mr===0,'signed vs legacy policy');
 const speed=attackSpeed10('Master Yi',15,10000,FOUNDATION);
 ck(speed&&speed.uncapped>speed.value&&speed.value===FOUNDATION.combat.asFormula.cap,'AS cap policy');
 const v=resolveLegacyValuationContext(snap,target,{physical:100,magic:0,hits:1,rawAD:100,rawAP:0,rawTrue:0});
 ck(v.critMult===2&&v.resistancePolicy==='clamp-negative-target-before-penetration','legacy static policy');
 ck(original===JSON.stringify(FOUNDATION)&&KDB===FOUNDATION&&Object.isFrozen(FOUNDATION),'R2 unchanged');
 return {cases,policy_controls:{signed_resistance:s,legacy_clamp:c,as_cap:speed.value,legacy_crit_multiplier:v.critMult},client_verified:false};
}"""
def main():
    # D3 first slice is additive audit/test-only.
    original=git("ls-tree","-r",BASE).splitlines()
    head=set(git("ls-tree","-r","HEAD").splitlines())
    need(len(original)==622 and all(x in head for x in original),"baseline blobs")
    git("merge-base","--is-ancestor",D2,"HEAD")
    pins=json.loads((LAB/"quality/pins.json").read_text())["sha256"]
    need(len(pins)==6 and all(sha(LAB/p)==h for p,h in pins.items()),"pins")
    reports=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=["--no-sandbox"])
        for name,h in FILES.items():
            f=LAB/name;need(sha(f)==h,"artifact identity "+name)
            ctx=b.new_context(offline=True,service_workers="block");page=ctx.new_page();errors=[];network=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("request",lambda r:network.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
            page.goto(f.as_uri(),wait_until="load")
            result=page.evaluate(PROBE)
            need(not errors and not network,"offline smoke")
            ctx.close()
            reports.append({"file":name,**result})
        b.close()
    need({k:v for k,v in reports[0].items() if k!="file"}=={k:v for k,v in reports[1].items() if k!="file"},"primary/compat native trace parity")
    summary={"tested_commit":git("rev-parse","HEAD").decode().strip(),"fixtures":4,"policy_controls":3,
      "reports":reports,"primary_compat_parity":True,"protected_blobs":622,"pins":6,
      "historical_T02":"UNSUPPORTED_UNCHANGED","new_fixture":"T02-LAB-NATIVE-DISPATCH",
      "scope":"actual Lab native auto packet at scheduler tick; not Yi delayed impact equivalence",
      "client_verified":False,"activation_allowed":False,"release":"BLOCKED","d3_acceptance":"PARTIAL_CHARACTERIZATION_ONLY"}
    (OUT/"native_phase.json").write_text(json.dumps(summary,indent=2)+"\n")
    print("D3_NATIVE "+json.dumps(summary,separators=(",",":")),flush=True)
if __name__=="__main__":main()
