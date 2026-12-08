"""D3 Slice 03: targeted direct call sites and actual native branch coverage.
No product changes or release changes. Exact baseline/candidate output comparisons.
"""
import json,os,sys,tempfile,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from verify_candidate import ROOT,BASE,CANDIDATE,CHANGES,EXPECTED,tree,git,need,sha,run
from native_phase import FILES
OUT=Path("/tmp/d3-exit-metadata")
PROBE=r"""()=> {
 const ck=(x,m)=>{if(!x)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-7,results=[];
 const counts=()=>globalThis.__d3Hits?{...globalThis.__d3Hits}:null;
 const target={hp:100000,armor:0,mr:0};
 function test(label,n,items,extra,expected,site){
  const snap=()=>labInventoryR3(n,items,15,target,100000);
  const o={level:15,seconds:8,uptime:100,castInterval:0,allowTemplate:true,manualAttacks:[1,2.5,4,5.5,7],...extra};
  const before=counts(),r=mechanism1044(snap(),target,[],{...o,traceEvents:true}),after=counts();
  const plain=mechanism1044(snap(),target,[],o),copy=JSON.parse(JSON.stringify(r));delete copy.traceEvents;delete copy.options.traceEvents;
  ck(JSON.stringify(copy)===JSON.stringify(plain),'trace parity '+label);
  ck(r.status==='partial'&&ResearchAPI.auditLedger({result:r}).status==='RECORDED','ledger '+label);
  const packets=r.traceEvents.filter(e=>e.kind==='packet'&&e.source===expected);
  ck(packets.length>0,'missing native packet '+label);
  if(after)ck((after[site]||0)>(before[site]||0),'not executed '+site);
  results.push({label,site,packets:packets.length,output:JSON.stringify(r)});
 }
 const seq=(revision,actions)=>({revision,actions:actions.map(([t,name])=>({t,name,rank:1})),allowBaseline:true,manaPct:100,regen:true,ammo:4,corkiCost:20});
 for(const items of [[],['Infinity Edge']]){
  test('basic-'+items.join(),'Lux',items,{},'Basic attack','basic-attack');
  test('legacy-yi-'+items.join(),'Master Yi',items,{championMode:true,championRank:1,championUltRank:0},'Master Yi · Double Strike','legacy-double-strike');
  test('r7-yi-'+items.join(),'Master Yi',items,{sequenceR4:seq(9,[[0,'Q']]),itemOverlay:true,advancedOverlay:true},'Master Yi · Double Strike','r7-double-strike');
  test('lucian-'+items.join(),'Lucian',items,{sequenceR4:seq(8,[[0,'Q']]),itemOverlay:true,advancedOverlay:true},'Lucian · Lightslinger second shot','lightslinger');
 }
 // Grants deliberately out of consumption order: universal earliest, physical
 // late, magic, physical early. The physical hit consumes early typed first,
 // then late typed, then universal. Magic remains for the subsequent magic hit.
 const snap=()=>labInventoryR3('Lux',[],15,target,100000);
 const s=snap(),physical=65*(1+s.s.armor/100),magic=25*(1+s.s.mr/100);
 const events=[{t:0,kind:'shield',amount:20,arg:'2'},{t:0,kind:'physicalshield',amount:30,arg:'4'},{t:0,kind:'magicshield',amount:40,arg:'4'},{t:0,kind:'physicalshield',amount:25,arg:'3'},{t:1,kind:'physical',amount:physical},{t:1.5,kind:'magic',amount:magic},{t:1.75,kind:'true',amount:15}];
 const o={level:15,seconds:2,uptime:0,castInterval:0,allowTemplate:true,defense:{events}};
 const before=counts(),r=mechanism1044(snap(),target,[],{...o,traceEvents:true}),after=counts(),plain=mechanism1044(snap(),target,[],o);
 const copy=JSON.parse(JSON.stringify(r));delete copy.traceEvents;delete copy.options.traceEvents;
 ck(JSON.stringify(copy)===JSON.stringify(plain),'shield trace parity');
 ck(ResearchAPI.auditLedger({result:r}).status==='RECORDED','shield ledger');
 const native=r.traceEvents,grants=native.filter(e=>e.kind==='defense-log'&&e.values.defenseKind==='shield'),hits=native.filter(e=>e.kind==='defense-log'&&e.values.defenseKind==='incoming');
 ck(grants.length===4&&hits.length===3,'native grant/hit counts');
 const idx=new Map(grants.map((g,i)=>[g.id,i]));
 const absorption=hits.map(e=>e.values.shieldAbsorptions.map(a=>({grant:idx.get(a.grantEventId),amount:a.amount})));
 const expected=[[{grant:3,amount:25},{grant:1,amount:30},{grant:0,amount:10}],[{grant:2,amount:25}],[{grant:0,amount:10}]];
 ck(absorption.every((a,i)=>a.length===expected[i].length&&a.every((x,j)=>x.grant===expected[i][j].grant&&near(x.amount,expected[i][j].amount))),'typed shield order '+JSON.stringify(absorption));
 ck(near(r.defense.totals.hpLoss,5)&&near(r.defense.totals.shieldAbsorbed,100),'shield totals');
 ck(hits.every(e=>e.values.shieldAbsorptions.every(a=>idx.has(a.grantEventId)&&native.findIndex(g=>g.id===a.grantEventId)<native.indexOf(e))),'grant ancestry');
 if(after)ck((after.incoming||0)-(before.incoming||0)===3,'incoming helper count');
 const h=counts();
 return {cases:results,shield:{absorption,output:JSON.stringify(r)},hits:h};
}"""
def capture(browser,html):
    ctx=browser.new_context(offline=True,service_workers="block")
    p=ctx.new_page();errors=[];net=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("request",lambda r:net.append(1) if r.url.startswith(("http:","https:","ws:","wss:")) else None)
    p.goto(html.as_uri(),wait_until="load")
    p.evaluate("()=>{if(globalThis.__d3Hits)globalThis.__d3Hits=Object.create(null)}")
    result=p.evaluate(PROBE)
    need(not errors and not net,"offline smoke")
    ctx.close()
    return result
def stripped(x):return {k:v for k,v in x.items() if k!="hits"}
def main():
    OUT.mkdir(exist_ok=True);head=git("rev-parse","HEAD").decode().strip()
    base,cur,accepted=map(tree,(BASE,head,CANDIDATE))
    need(len(base)==622 and {p for p in base if base[p]!=cur.get(p)}==CHANGES,"baseline scope")
    need(all(cur[p]==accepted[p] for p in CHANGES),"candidate blobs")
    need(not git("status","--porcelain","--untracked-files=no"),"checkout dirty")
    with tempfile.TemporaryDirectory(prefix="d3-exit-") as t:
        worktrees=[]
        try:
            for name,ref,hashes in [("base",BASE,FILES),("candidate",head,EXPECTED)]:
                w=Path(t)/name;run(["git","worktree","add","--detach",str(w),ref],ROOT);worktrees.append(w)
                lab=w/"laboratory"
                run([sys.executable,"dev/build.py"],lab)
                need(all(sha(lab/p)==h for p,h in hashes.items()),"artifact identity "+name)
                pins=json.loads((lab/"quality/pins.json").read_text())["sha256"]
                need(len(pins)==6 and all(sha(lab/p)==h for p,h in pins.items()),"pins")
            temp=Path(t)/"probe";temp.mkdir()
            env=dict(os.environ);env["NODE_PATH"]=subprocess.check_output(["npm","root","-g"],text=True).strip()
            subprocess.run(["node",str(Path(__file__).with_name("target_graph.cjs")),str(worktrees[1]/"laboratory"),str(temp)],cwd=ROOT,env=env,check=True)
            graph=json.loads((temp/"target_graph.json").read_text())
            reports=[]
            with sync_playwright() as pw:
                b=pw.chromium.launch(args=["--no-sandbox"])
                for row in graph:
                    name=row["file"]
                    a=capture(b,worktrees[0]/"laboratory"/name)
                    c=capture(b,worktrees[1]/"laboratory"/name)
                    d=capture(b,Path(row["probe"]))
                    need(stripped(a)==stripped(c)==stripped(d),"targeted output drift "+name)
                    need(set(d["hits"])=={"basic-attack","r7-double-strike","legacy-double-strike","lightslinger","incoming","outgoing"} and all(v>0 for v in d["hits"].values()),"site coverage")
                    reports.append({"file":name,"cases":[{k:v for k,v in x.items() if k!="output"} for x in c["cases"]],"shield_absorption":c["shield"]["absorption"],"site_hits":d["hits"],"exact_result_parity":True,"graph":[{k:v for k,v in x.items() if k!="parents"} for x in row["calls"]]})
                b.close()
            need(reports[0]["site_hits"]==reports[1]["site_hits"],"coverage parity")
            need(reports[0]["cases"]==reports[1]["cases"],"case parity")
            need(reports[0]["shield_absorption"]==reports[1]["shield_absorption"],"shield parity")
        finally:
            for w in reversed(worktrees):run(["git","worktree","remove","--force",str(w)],ROOT)
    need(not git("status","--porcelain","--untracked-files=no"),"checkout changed")
    summary={"tested_commit":head,"baseline":BASE,"candidate":CANDIDATE,"candidate_hashes":EXPECTED,"reports":reports,"direct_sites":6,"fixtures_per_artifact":9,"protected_baseline_blobs":617,"pins":6,"product_changes":False,"historical_T02":"UNSUPPORTED_UNCHANGED","release":"BLOCKED","activation_allowed":False,"scope":"targeted direct site execution, not exhaustive dynamic dispatch or empirical certification"}
    (OUT/"summary.json").write_text(json.dumps(summary,indent=2)+"\n")
    print("D3_EXIT "+json.dumps(summary,separators=(",",":")),flush=True)
if __name__=="__main__":main()
