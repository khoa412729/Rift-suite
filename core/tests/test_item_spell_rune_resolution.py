"""Three-domain documentary routing; no inferred gameplay."""
import unittest
from collections import Counter, defaultdict
from tools.check_research_batch import load

class ItemSpellRuneResolutionTests(unittest.TestCase):
    def test_projection(self):
        q=load("knowledge/item_spell_rune_resolution.json")
        p=load("knowledge/item_pair_resolution.json")
        ir=load("knowledge/item_rune_resolution.json")
        sp=load("knowledge/item_spell_resolution.json")
        rs=load("knowledge/rune_spell_resolution.json")
        d=load("knowledge/consumer_demand.json")
        I=set(d["item_rift_scope"]["catalog_ids"])
        R=set(d["rune_pair_resolution"]["catalog"])
        S=set(d["spell_pair_resolution"]["catalog"])
        pools={k:set(v["members"]) for block in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for k,v in p[block]["pools"].items()}
        for v in p["qa_review"]["owner_documentary_precedence"]:
            if "pool" in v: pools[v["pool"]].add(v["entity_id"])
        for v in p["qa_review"]["pool_membership_repairs"]:
            if v["operation"]=="add_reference_membership": pools[v["pool"]].add(v["entity_id"])
            else: pools[v["pool"]].discard(v["entity_id"])
        a,b,c=(defaultdict(set) for _ in range(3))
        x=ir["residual_routing_review"]
        fixes={v["id"]:v for v in x["corrections"]}
        for f in ir["role_expansion"]["families"]+x["additional_families"]:
            fix=fixes.get(f["id"],{})
            ins=(set(f["explicit_items"])-set(fix.get("remove_explicit",[]))).union(*(pools[k] for k in fix.get("replace_pool_ids",f["pool_ids"])))
            for i in ins:
                for r in f["runes"]: a[i,r].add("role:"+f["id"])
        for v in ir["findings"]+x["targeted_documentary_boundaries"]:
            a[v["item"],v["rune"]].add("target:"+v["id"])
        for v in x["stat_coefficient_groups"]:
            for i in pools[v["pool"]]:
                for r in v["runes"]: a[i,r].add("stat:"+v["pool"]+":"+v["field"])
        for v in ir["role_predicate_documentary_review"]["exception_overlays"]+ir["documentary_closure"]["broad_exception_overlays"]:
            for r in v["runes"]: a[v["item"],r].add("overlay:"+v["id"])
        for f in sp["families"]:
            for i in set(f["explicit_items"]).union(*(pools[k] for k in f["pool_ids"])):
                for s in f["spells"]: b[i,s].add("role:"+f["id"])
        for v in sp["targeted_overlays"]+sp["final_documentary_review"]["additional_overlays"]:
            for s in v["spells"]: b[v["item"],s].add("target:"+v["id"])
        for v in sp["coefficient_groups"]:
            for i in pools[v["pool"]]: b[i,"spell:smite"].add("stat:"+v["pool"]+":"+v["field"])
        for v in rs["pairs"]:
            for rule in v["rules"]: c[v["rune"],v["spell"]].add("rule:"+rule)
        m=q["metrics"]
        self.assertEqual((len(I),len(R),len(S)),(175,52,9))
        self.assertTrue(set(a)<={(i,r) for i in I for r in R})
        self.assertTrue(set(b)<={(i,s) for i in I for s in S})
        self.assertTrue(set(c)<={(r,s) for r in R for s in S})
        self.assertEqual(m["pair_route_counts"],{"item_rune":len(a),"item_spell":len(b),"rune_spell":len(c)})
        names=("no_positive_route","one_edge_only","two_edge_candidate","three_edge_candidate")
        total=Counter()
        for s in S:
            count=Counter(names[sum(((i,r) in a,(i,s) in b,(r,s) in c))] for i in I for r in R)
            self.assertEqual(dict(count),m["by_spell"][s])
            total.update(count)
        self.assertEqual(dict(total),m["partition"])
        self.assertEqual(sum(total.values()),m["historical_triples"])
        self.assertEqual(m["historical_triples"],81900)
        seen=set()
        for v in q["mechanism_review"]:
            i,r,s=v["item"],v["rune"],v["spell"]
            self.assertIn(i,I); self.assertIn(r,R); self.assertIn(s,S)
            self.assertNotIn((i,r,s),seen); seen.add((i,r,s))
            self.assertEqual(v["refs"],{"item_rune":sorted(a.get((i,r),[])),"item_spell":sorted(b.get((i,s),[])),"rune_spell":sorted(c.get((r,s),[]))})
            self.assertGreaterEqual(sum(bool(x) for x in v["refs"].values()),2)
            self.assertTrue(v["context"] and v["boundary"] and v["remaining"])
            self.assertIsNone(v["actual_result"]); self.assertFalse(v["current_admission"])
        self.assertEqual(len(seen),m["targeted_contexts"])
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["new_verified_triple_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["metrics"],m)

        # Independent actor mask recomputation from the same exact edge locators.
        review=q["actor_topology_review"]
        bit=lambda v: {"same_owner":1,"ally":2,"opponent":4,"enemy":4}.get(v,8)
        aa={}
        for f in ir["role_expansion"]["families"]+x["additional_families"]:
            aa["role:"+f["id"]]=bit(f.get("context"))
        for v in ir["findings"]+x["targeted_documentary_boundaries"]:
            aa["target:"+v["id"]]=bit(v.get("context"))
        for v in ir["role_predicate_documentary_review"]["exception_overlays"]+ir["documentary_closure"]["broad_exception_overlays"]:
            aa["overlay:"+v["id"]]=bit(v.get("context"))
        bb={"role:"+f["id"]:bit(f.get("context")) for f in sp["families"]}
        for v in sp["targeted_overlays"]+sp["final_documentary_review"]["additional_overlays"]:
            bb["target:"+v["id"]]=bit(v.get("context"))
        cc={}
        for f in rs["rules"]:
            n=0
            for context in f["contexts"]: n|=bit(context)
            cc["rule:"+f["id"]]=n or 8
        def masks(edges, lookup):
            out={}
            for k,refs in edges.items():
                n=0
                for ref in refs: n|=lookup.get(ref,8)
                out[k]=n
            return out
        ma,mb,mc=masks(a,aa),masks(b,bb),masks(c,cc)
        from itertools import product
        topologies=set()
        for i,r,s in product(range(3),repeat=3):
            for teams in product(range(2),repeat=3):
                def rel(x,y):
                    return 1 if x==y else 2 if teams[x]==teams[y] else 4
                topologies.add((rel(i,r),rel(i,s),rel(r,s)))
        def classify(ms):
            def fits(unknown):
                return any(all(not m or bool(m&t) or (unknown and bool(m&8)) for m,t in zip(ms,top)) for top in topologies)
            return "explicit_coarse_topology_possible" if fits(False) else "untyped_context_needed" if fits(True) else "no_compatible_coarse_topology_in_explicit_routes"
        sig=Counter()
        disp=Counter()
        byspell={}
        for s in S:
            sc=Counter()
            for i in I:
                for r in R:
                    ms=(ma.get((i,r),0),mb.get((i,s),0),mc.get((r,s),0))
                    if sum(bool(v) for v in ms)<2: continue
                    label=classify(ms)
                    sig[",".join(map(str,ms))]+=1
                    sc[label]+=1
            byspell[s]=dict(sc)
            disp.update(sc)
        self.assertEqual(review["signatures"],{k:{"count":n,"disposition":classify(tuple(map(int,k.split(","))))} for k,n in sig.items()})
        m2=review["metrics"]
        self.assertEqual(m2["candidate_triples"],sum(sig.values()))
        self.assertEqual(m2["candidate_triples"],35711)
        self.assertEqual(m2["context_signatures"],len(sig))
        self.assertEqual(m2["dispositions"],dict(disp))
        self.assertEqual(m2["by_spell"],byspell)
        self.assertEqual(m2["possible_coarse_topologies"],len(topologies))
        self.assertEqual(classify((1,1,4)),"no_compatible_coarse_topology_in_explicit_routes")
        self.assertEqual(classify((1,1,8)),"untyped_context_needed")
        self.assertEqual(classify((1,1,1)),"explicit_coarse_topology_possible")
        formulas={v["id"]:v for v in rs["conditional_formulas"]}
        for v in review["examples"]:
            self.assertIn((v["item"],v["rune"],v["spell"]),seen)
            claim=formulas[v["formula_id"]]["claims"][0]
            self.assertEqual((v["claim_id"],v["patch"],v["field"],v["coefficient"]),(claim["id"],claim["patch"],claim["field"],claim["value"]))
            self.assertAlmostEqual(v["illustrative_result"],v["coefficient"]*(v["item_delta"]+v["rune_delta"]))
            self.assertIsNone(v["actual_result"])
            self.assertFalse(v["current_admission"])
        self.assertEqual(m2["conditional_examples"],len(review["examples"]))
        self.assertEqual(m2["new_verified_triple_results"],0)
        self.assertEqual(m2["exact_current_admissions"],0)
        self.assertFalse(review["runtime_activation_allowed"])
        self.assertFalse(review["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["actor_topology_metrics"],m2)

        # Semantic channels are routing questions, not inferred common events.
        ev=q["event_channel_review"]
        t=ev["role_channel_tags"]
        bounds=set(ev["channel_boundaries"])
        self.assertEqual(len(bounds),16)
        for v in ev["channel_boundaries"].values():
            self.assertTrue(v["condition"] and v["limit"])
            self.assertFalse(v["current_admission"])
        roots=[ir["role_expansion"]["families"]+x["additional_families"],sp["families"],rs["rules"]]
        for j,k in enumerate(("item_rune","item_spell","rune_spell")):
            prefix="rule:" if j==2 else "role:"
            self.assertEqual({v for v in t[k] if v.startswith(prefix)},{prefix+f["id"] for f in roots[j]})
            self.assertTrue(all(v and len(v)==len(set(v)) and set(v)<=bounds for v in t[k].values()))
        self.assertEqual(set(t["item_rune"])-{"role:"+f["id"] for f in roots[0]},{"stat:"+v["pool"]+":"+v["field"] for v in x["stat_coefficient_groups"]})
        self.assertEqual(set(t["item_spell"])-{"role:"+f["id"] for f in roots[1]},{"stat:"+v["pool"]+":"+v["field"] for v in sp["coefficient_groups"]})
        def project_channels(edges,tags):
            return {k:(set().union(*(set(tags.get(v,[])) for v in refs)),any(v not in tags for v in refs)) for k,refs in edges.items()}
        ca,cb,cr=(project_channels(edges,t[k]) for edges,k in zip((a,b,c),("item_rune","item_spell","rune_spell")))
        counts=Counter(); signatures=Counter(); ac=Counter(); incidence=Counter(); by_spell={}
        for s in S:
            sc=Counter()
            for i in I:
                for r in R:
                    ms=(ma.get((i,r),0),mb.get((i,s),0),mc.get((r,s),0))
                    if sum(bool(v) for v in ms)<2: continue
                    actor=",".join(map(str,ms))
                    ad=classify(ms)
                    ts=(ca.get((i,r),(set(),False)),cb.get((i,s),(set(),False)),cr.get((r,s),(set(),False)))
                    ccnt=Counter(tag for channels,_ in ts for tag in channels)
                    shared=sorted(tag for tag,n in ccnt.items() if n>=2)
                    label=("actor_route_conflict" if ad=="no_compatible_coarse_topology_in_explicit_routes" else
                           "actor_context_untyped" if ad=="untyped_context_needed" else
                           "shared_channel_candidate" if shared else
                           "semantic_reference_untyped" if any(u for _,u in ts) else "no_shared_mapped_channel")
                    sc[label]+=1
                    signatures[label+"|"+"+".join(shared)]+=1
                    ac[actor+"|"+label]+=1
                    incidence.update(shared)
            counts.update(sc); by_spell[s]=dict(sc)
        m3=ev["metrics"]
        self.assertEqual(m3["candidate_triples"],35711)
        self.assertEqual(sum(counts.values()),35711)
        self.assertEqual(m3["actor_signatures_reviewed"],len({k.split("|")[0] for k in ac}))
        self.assertEqual(m3["actor_signatures_reviewed"],453)
        self.assertEqual(m3["semantic_signatures"],len(signatures))
        self.assertEqual(m3["dispositions"],dict(counts))
        self.assertEqual(m3["channel_incidence"],dict(incidence))
        self.assertEqual(m3["by_spell"],by_spell)
        self.assertEqual(m3["typed_role_families"],[len(v) for v in roots])
        self.assertEqual(m3["typed_stat_routes"],[len(x["stat_coefficient_groups"]),len(sp["coefficient_groups"])])
        self.assertEqual(ev["signatures"],dict(signatures))
        self.assertEqual(ev["actor_signature_partition"],dict(ac))
        self.assertEqual(m3["new_verified_triple_results"],0)
        self.assertEqual(m3["exact_current_admissions"],0)
        self.assertFalse(ev["runtime_activation_allowed"])
        self.assertFalse(ev["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["event_channel_metrics"],m3)

        # All named pair exceptions now have channel tags; original metrics are retained.
        ex=q.get("exception_channel_review")
        et=ex["supplemental_tags"]
        ir_target=ir["findings"]+x["targeted_documentary_boundaries"]
        ir_overlay=ir["role_predicate_documentary_review"]["exception_overlays"]+ir["documentary_closure"]["broad_exception_overlays"]
        sp_target=sp["targeted_overlays"]+sp["final_documentary_review"]["additional_overlays"]
        self.assertEqual(set(et["item_rune"]),{"target:"+v["id"] for v in ir_target}|{"overlay:"+v["id"] for v in ir_overlay})
        self.assertEqual(set(et["item_spell"]),{"target:"+v["id"] for v in sp_target})
        self.assertEqual(et["rune_spell"],{})
        for k in et:
            self.assertFalse(set(et[k])&set(t[k]))
            self.assertTrue(all(v and len(v)==len(set(v)) and set(v)<=bounds for v in et[k].values()))
        merged={k:{**t[k],**et[k]} for k in t}
        for k,edges in zip(("item_rune","item_spell","rune_spell"),(a,b,c)):
            self.assertTrue(all(ref in merged[k] for refs in edges.values() for ref in refs))
        na,nb,nc=(project_channels(edges,merged[k]) for edges,k in zip((a,b,c),("item_rune","item_spell","rune_spell")))
        def event_label(ad,shared,untyped):
            return ("actor_route_conflict" if ad=="no_compatible_coarse_topology_in_explicit_routes" else
                    "actor_context_untyped" if ad=="untyped_context_needed" else
                    "shared_channel_candidate" if shared else
                    "semantic_reference_untyped" if untyped else "no_shared_mapped_channel")
        counts2=Counter(); transitions=Counter(); edge_counts=Counter(); by_spell2={}
        for s in S:
            sc=Counter()
            for i in I:
                for r in R:
                    ms=(ma.get((i,r),0),mb.get((i,s),0),mc.get((r,s),0))
                    ne=sum(bool(v) for v in ms)
                    if ne<2: continue
                    ad=classify(ms)
                    oldts=(ca.get((i,r),(set(),False)),cb.get((i,s),(set(),False)),cr.get((r,s),(set(),False)))
                    newts=(na.get((i,r),(set(),False)),nb.get((i,s),(set(),False)),nc.get((r,s),(set(),False)))
                    def get_label(ts):
                        cct=Counter(tag for channels,_ in ts for tag in channels)
                        return event_label(ad,any(n>=2 for n in cct.values()),any(u for _,u in ts))
                    before,after=get_label(oldts),get_label(newts)
                    transitions[before+" -> "+after]+=1
                    sc[after]+=1
                    edge_counts[str(ne)+"|"+after]+=1
            counts2.update(sc)
            by_spell2[s]=dict(sc)
        em=ex["metrics"]
        self.assertEqual(em["candidate_triples"],sum(counts2.values()))
        self.assertEqual(em["candidate_triples"],35711)
        self.assertEqual(em["typed_targeted_and_overlay_refs"],[len(ir_target),len(ir_overlay),len(sp_target)])
        self.assertEqual(em["dispositions"],dict(counts2))
        self.assertEqual(em["transitions"],dict(transitions))
        self.assertEqual(em["by_spell"],by_spell2)
        self.assertEqual(em["edge_count_partition"],dict(edge_counts))
        self.assertNotIn("semantic_reference_untyped",counts2)
        self.assertEqual(em["additional_targeted_contexts"],len(ex["examples"]))
        for v in ex["examples"]:
            i,r,s=v["item"],v["rune"],v["spell"]
            self.assertEqual(v["refs"],{"item_rune":sorted(a.get((i,r),[])),"item_spell":sorted(b.get((i,s),[])),"rune_spell":sorted(c.get((r,s),[]))})
            self.assertGreaterEqual(sum(bool(refs) for refs in v["refs"].values()),2)
            self.assertTrue(v["boundary"] and v["remaining"])
            self.assertIsNone(v["actual_result"]); self.assertFalse(v["current_admission"])
        self.assertEqual(em["new_verified_triple_results"],0)
        self.assertEqual(em["exact_current_admissions"],0)
        self.assertFalse(ex["runtime_activation_allowed"])
        self.assertFalse(ex["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["exception_channel_metrics"],em)

        # A shared channel must come from role-compatible references in one topology,
        # not a union of unrelated role alternatives.
        joint=q["joint_role_channel_review"]
        bridge=joint["bridges"]
        self.assertEqual(len({v["id"] for v in bridge}),len(bridge))
        for v in bridge:
            self.assertIn(v["from"],bounds); self.assertIn(v["to"],bounds)
            self.assertNotEqual(v["from"],v["to"])
            self.assertTrue(v["condition"] and v["refs"])
            for ref in v["refs"]:
                domain,locator=ref.split(":",1)
                self.assertIn(locator,merged[domain])
            self.assertFalse(v["current_admission"])
        def typed_by_relation(edges,lookup,tag):
            return {k:{rel:set().union(*(set(tag[ref]) for ref in refs if lookup.get(ref,8)&rel)) for rel in (1,2,4)} for k,refs in edges.items()}
        da,db,dc=(typed_by_relation(edges,lookup,merged[k]) for edges,lookup,k in zip((a,b,c),(aa,bb,cc),("item_rune","item_spell","rune_spell")))
        def joint_class(ms,channelsets,relation_sets):
            ad=classify(ms)
            cs=Counter(t for ts,_ in channelsets for t in ts)
            before=event_label(ad,any(n>=2 for n in cs.values()),False)
            shared=set(); bridges=set()
            if ad=="explicit_coarse_topology_possible":
                for top in topologies:
                    if not all(not m or m&rel for m,rel in zip(ms,top)): continue
                    sets=[rels.get(rel,set()) for rels,rel in zip(relation_sets,top)]
                    for j in range(3):
                        for l in range(j+1,3):
                            shared.update(sets[j]&sets[l])
                            for v in bridge:
                                if (v["from"] in sets[j] and v["to"] in sets[l]) or (v["from"] in sets[l] and v["to"] in sets[j]):
                                    bridges.add(v["id"])
            label=("actor_route_conflict" if ad=="no_compatible_coarse_topology_in_explicit_routes" else
                   "actor_context_untyped" if ad=="untyped_context_needed" else
                   "joint_role_channel_candidate" if shared else
                   "cross_channel_bridge_question" if bridges else
                   "shared_channel_role_mismatch" if before=="shared_channel_candidate" else
                   "no_joint_channel_or_bridge")
            return before,label,bridges
        jc=Counter(); jt=Counter(); ja=Counter(); je=Counter(); jn=Counter(); ju=Counter(); jb=Counter(); jbs={}
        strict_residual=set()
        example_index={(v["item"],v["rune"],v["spell"]):v for v in joint["examples"]}
        for s in S:
            sc=Counter()
            for i in I:
                for r in R:
                    ms=(ma.get((i,r),0),mb.get((i,s),0),mc.get((r,s),0))
                    ne=sum(bool(v) for v in ms)
                    if ne<2: continue
                    actor=",".join(map(str,ms))
                    channelsets=(na.get((i,r),(set(),False)),nb.get((i,s),(set(),False)),nc.get((r,s),(set(),False)))
                    relsets=(da.get((i,r),{}),db.get((i,s),{}),dc.get((r,s),{}))
                    before,label,br=joint_class(ms,channelsets,relsets)
                    if label=="shared_channel_role_mismatch" or (label=="no_joint_channel_or_bridge" and ne==3): strict_residual.add((i,r,s,label))
                    sc[label]+=1
                    jt[before+" -> "+label]+=1
                    ja[actor+"|"+label]+=1
                    je[str(ne)+"|"+label]+=1
                    if before=="no_shared_mapped_channel": jn[label]+=1
                    if label=="actor_context_untyped": ju[",".join(str(j) for j,m in enumerate(ms) if m&8)]+=1
                    if label=="cross_channel_bridge_question": jb.update(br)
                    v=example_index.get((i,r,s))
                    if v:
                        self.assertEqual((v["prior_disposition"],v["disposition"]),(before,label))
                        self.assertEqual(v["refs"],{"item_rune":sorted(a.get((i,r),[])),"item_spell":sorted(b.get((i,s),[])),"rune_spell":sorted(c.get((r,s),[]))})
                        self.assertTrue(v["boundary"] and v["remaining"])
                        self.assertIsNone(v["actual_result"]); self.assertFalse(v["current_admission"])
            jc.update(sc); jbs[s]=dict(sc)
        jm=joint["metrics"]
        self.assertEqual(jm["candidate_triples"],sum(jc.values()))
        self.assertEqual(jm["candidate_triples"],35711)
        self.assertEqual(jm["actor_signatures_reviewed"],len({k.split("|")[0] for k in ja}))
        self.assertEqual(jm["dispositions"],dict(jc))
        self.assertEqual(jm["transitions"],dict(jt))
        self.assertEqual(jm["by_spell"],jbs)
        self.assertEqual(jm["edge_count_partition"],dict(je))
        self.assertEqual(jm["no_shared_review"],dict(jn))
        self.assertEqual(sum(jn.values()),11374)
        self.assertEqual(jm["untyped_edge_signatures"],dict(ju))
        self.assertEqual(jm["bridge_families"],len(bridge))
        self.assertEqual(jm["bridge_incidence"],dict(jb))
        self.assertEqual(joint["actor_signature_partition"],dict(ja))
        self.assertEqual(jm["additional_targeted_contexts"],len(example_index))
        self.assertEqual(jm["new_verified_triple_results"],0)
        self.assertEqual(jm["exact_current_admissions"],0)
        self.assertFalse(joint["runtime_activation_allowed"])
        self.assertFalse(joint["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["joint_role_channel_metrics"],jm)

        closure=q["bounded_documentary_closure"]
        keys=set()
        for g in closure["groups"]:
            self.assertTrue(g["condition"] and g["remaining"] and g["refs"])
            self.assertIsNone(g["actual_result"]); self.assertFalse(g["current_admission"])
            for ref in g["refs"]:
                domain,locator=ref.split(":",1)
                self.assertIn(locator,merged[domain])
            for i in g["items"]:
                k=(i,g["rune"],g["spell"],g["disposition"])
                self.assertNotIn(k,keys); keys.add(k)
        self.assertEqual(keys,strict_residual)
        cm=closure["metrics"]
        self.assertEqual(cm["priority_residuals_individually_rechecked"],len(keys))
        self.assertEqual(len(keys),35)
        self.assertEqual(cm["priority_residual_groups"],len(closure["groups"]))
        self.assertEqual(cm["priority_mismatch"],sum(v[-1]=="shared_channel_role_mismatch" for v in keys))
        self.assertEqual(cm["priority_three_edge_no_bridge"],sum(v[-1]=="no_joint_channel_or_bridge" for v in keys))
        self.assertEqual(cm["two_edge_no_bridge"],je["2|no_joint_channel_or_bridge"])
        self.assertEqual(cm["joint_channel_or_bridge_questions"],jc["joint_role_channel_candidate"]+jc["cross_channel_bridge_question"])
        self.assertEqual(cm["actor_context_limited"],jc["actor_context_untyped"])
        self.assertEqual(cm["actor_conflict_limited"],jc["actor_route_conflict"])
        self.assertEqual(cm["bounded_candidate_reviewed"],sum(jc.values()))
        self.assertEqual(cm["coarse_actor_signatures"],jm["actor_signatures_reviewed"])
        self.assertEqual(cm["one_edge"],m["partition"]["one_edge_only"])
        self.assertEqual(cm["no_edge"],m["partition"]["no_positive_route"])
        self.assertEqual(cm["historical_triples"],cm["bounded_candidate_reviewed"]+cm["one_edge"]+cm["no_edge"])
        self.assertEqual(cm["unclassified_routing_triples"],0)
        self.assertEqual(cm["active_unreviewed_bounded_route_queue"],0)
        self.assertEqual(cm["exact_current_admissions"],0)
        self.assertEqual(cm["new_verified_triple_results"],0)
        self.assertEqual(cm["source_access_failures"],sum(v["verification_status"]=="not_reviewed" for v in closure["source_rechecks"]))
        self.assertEqual(cm["source_pages_successfully_rechecked"],len(closure["source_rechecks"])-cm["source_access_failures"])
        self.assertFalse(closure["runtime_activation_allowed"]); self.assertFalse(closure["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["bounded_closure_metrics"],cm)

    def test_multi_component_guards(self):
        q=load("knowledge/item_spell_rune_resolution.json")["multi_component_review"]
        p=load("knowledge/item_pair_resolution.json")
        d=load("knowledge/consumer_demand.json")
        rs=load("knowledge/rune_spell_resolution.json")
        cats={"item":set(d["item_rift_scope"]["catalog_ids"]),"rune":set(d["rune_pair_resolution"]["catalog"]),"spell":set(d["spell_pair_resolution"]["catalog"])}
        from itertools import combinations
        rune_pair={tuple(sorted(v["entities"])):v["same_owner_declared_possible"] for v in d["rune_pair_resolution"]["pairs"]}
        spell_pair={tuple(sorted(v["entities"])) for v in d["spell_pair_resolution"]["pairs"]}
        purchase={v["id"]:set(v["members"]) for v in p["purchase_groups"]}
        combat={v["id"] for v in d["combat_resolution"]["rules"]}
        formulas={v["id"]:v for v in rs["conditional_formulas"]}
        scenarios={v["id"]:v for v in q["scenarios"]}
        self.assertEqual(len(scenarios),len(q["scenarios"]))
        for v in scenarios.values():
            parts=v["components"]
            self.assertGreaterEqual(len(parts),4)
            self.assertEqual(len({x["instance_id"] for x in parts}),len(parts))
            self.assertEqual(len({(x["owner"],x["team"]) for x in parts}),len({x["owner"] for x in parts}))
            self.assertEqual({x["domain"] for x in parts},{"item","rune","spell"})
            for x in parts: self.assertIn(x["entity_id"],cats[x["domain"]])
            self.assertTrue(set(v["combat_rule_refs"])<=combat and v["combat_rule_refs"])
            self.assertTrue(set(v["rune_spell_formula_refs"])<=set(formulas))
            actual={"historical_purchase_conflicts":[],"declared_rune_exclusions":[],"duplicate_same_owner_spell_occurrences":[]}
            for a,b in combinations(parts,2):
                if a["owner"]!=b["owner"] or a["domain"]!=b["domain"]: continue
                entities=tuple(sorted((a["entity_id"],b["entity_id"])))
                inst=[a["instance_id"],b["instance_id"]]
                if a["domain"]=="item":
                    for group,members in purchase.items():
                        if entities[0]!=entities[1] and set(entities)<=members: actual["historical_purchase_conflicts"].append({"group":group,"instances":inst})
                elif a["domain"]=="rune":
                    self.assertIn(entities,rune_pair)
                    if rune_pair[entities] is False: actual["declared_rune_exclusions"].append(inst)
                else:
                    self.assertIn(entities,spell_pair)
                    if entities[0]==entities[1]: actual["duplicate_same_owner_spell_occurrences"].append(inst)
            self.assertEqual(v["structural_guards"],actual)
            self.assertTrue(v["condition"])
            self.assertIsNone(v["current_loadout_legal"]); self.assertIsNone(v["current_result"]); self.assertFalse(v["current_admission"])
        self.assertTrue(scenarios["purchase_conflict"]["structural_guards"]["historical_purchase_conflicts"])
        self.assertTrue(scenarios["rune_conflict"]["structural_guards"]["declared_rune_exclusions"])
        self.assertEqual(len(scenarios["repeat_spell"]["structural_guards"]["duplicate_same_owner_spell_occurrences"]),1)
        for v in q["arithmetic"]:
            self.assertIn(v["scenario"],scenarios)
            self.assertTrue(v["condition"]); self.assertIsNone(v["actual_result"]); self.assertFalse(v["current_admission"])
            if "formula_ref" in v: self.assertIn(v["formula_ref"],formulas)
            k=v["kind"]
            if k=="linear_delta":
                self.assertEqual(v["coefficient"],formulas[v["formula_ref"]]["claims"][0]["value"])
                self.assertAlmostEqual(v["result"],sum(v["inputs"])*v["coefficient"])
            elif k=="sequential_clamp":
                rem=v["missing_hp"]; amounts=[]
                for a in v["inputs"]:
                    applied=min(rem,a); amounts.append(applied); rem-=applied
                self.assertEqual(v["per_event"],amounts); self.assertEqual(v["result"],sum(amounts))
            elif k=="shield_capacity":
                self.assertEqual(v["result"],max(0,v["damage"]-sum(v["inputs"])))
            elif k=="reduction_alternatives":
                import math
                expected={"strongest":v["raw"]*(1-max(v["inputs"])),"multiplicative":v["raw"]*math.prod(1-r for r in v["inputs"]),"additive_capped":v["raw"]*max(0,1-sum(v["inputs"]))}
                for name,num in expected.items(): self.assertAlmostEqual(v["result"][name],num)
                self.assertIsNone(v["selected"])
            elif k=="amp_reduction_alternatives":
                self.assertAlmostEqual(v["result"]["multiplicative"],v["raw"]*(1+v["amp"])*(1-v["reduction"]))
                self.assertAlmostEqual(v["result"]["additive"],v["raw"]*(1+v["amp"]-v["reduction"]))
                self.assertIsNone(v["selected"])
            elif k=="defer_partition":
                self.assertAlmostEqual(v["result"]["stored"],v["damage"]*v["ratio"])
                self.assertAlmostEqual(v["result"]["immediate"]+v["result"]["stored"],v["damage"])
            else: self.fail("Unexpected arithmetic kind")
        m=q["metrics"]
        self.assertEqual(m["scenarios"],len(scenarios))
        self.assertEqual(m["component_instances"],sum(len(v["components"]) for v in scenarios.values()))
        self.assertEqual(m["minimum_components"],min(len(v["components"]) for v in scenarios.values()))
        for metric,key in (("historical_purchase_conflict_scenarios","historical_purchase_conflicts"),("declared_rune_exclusion_scenarios","declared_rune_exclusions"),("duplicate_spell_occurrence_scenarios","duplicate_same_owner_spell_occurrences")):
            self.assertEqual(m[metric],sum(bool(v["structural_guards"][key]) for v in scenarios.values()))
        self.assertEqual(m["arithmetic_examples"],len(q["arithmetic"]))
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["verified_multi_component_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["multi_component_metrics"],m)

    def test_consolidated_combat_crosswalk(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        c=load("knowledge/consumer_demand.json")["combat_resolution"]
        q=t["consolidated_combat_review"]
        s={v["id"]:v for v in t["multi_component_review"]["scenarios"]}
        rules={v["id"]:v for v in c["rules"]}
        hypotheses={v["id"]:v for v in c["hypotheses"]}
        reviews={v["rule_id"]:v for v in q["rule_reviews"]}
        hr={v["hypothesis_id"]:v for v in q["hypothesis_reviews"]}
        self.assertEqual(len(reviews),len(q["rule_reviews"]))
        self.assertEqual(len(hr),len(q["hypothesis_reviews"]))
        self.assertEqual(set(reviews),set(rules))
        self.assertEqual(set(hr),set(hypotheses))
        for k,v in reviews.items():
            r=rules[k]
            self.assertEqual((v["family"],v["source_patch"],v["source_locator"]),(r["family"],r["source_patch"],r["source_locator"]))
            self.assertEqual(set(v["scenario_refs"]),{n for n,x in s.items() if k in x["combat_rule_refs"]})
            if v["disposition"]=="scenario_linked_source_limited":
                self.assertTrue(v["scenario_refs"])
                self.assertEqual(v["remaining"],r["open_question"])
            elif v["disposition"]=="champion_phase_deferred":
                self.assertFalse(v["scenario_refs"])
                self.assertTrue(any(e.startswith("ability:") for e in r["entities"]))
            elif v["disposition"]=="catalog_identity_limited":
                self.assertFalse(v["scenario_refs"])
                self.assertIn("Fimbulwinter",v["remaining"])
                self.assertNotIn("item:fimbulwinter",load("knowledge/consumer_demand.json")["item_rift_scope"]["catalog_ids"])
            else:
                self.fail("Unclassified Combat Resolution rule")
            self.assertTrue(v["remaining"])
            self.assertFalse(v["current_admission"])
            self.assertIsNone(v["actual_result"])
        for k,v in hr.items():
            self.assertEqual(v["family"],hypotheses[k]["family"])
            self.assertEqual(v["remaining"],hypotheses[k]["open_question"])
            self.assertTrue(v["scenario_refs"] and set(v["scenario_refs"])<=set(s))
            self.assertIsNone(v["selected_formula"])
            self.assertIsNone(v["actual_result"])
            self.assertFalse(v["current_admission"])
        m=q["metrics"]
        self.assertEqual(m["rules_reviewed"],len(rules))
        self.assertEqual(m["hypotheses_reviewed"],len(hypotheses))
        self.assertEqual(m["rule_dispositions"],dict(Counter(v["disposition"] for v in reviews.values())))
        self.assertEqual(m["unclassified_rules"],0)
        self.assertEqual(m["unlinked_hypotheses"],0)
        self.assertEqual(m["total_scenarios"],len(s))
        self.assertEqual(m["new_scenarios"],len(s)-13)
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["new_verified_results"],0)
        self.assertFalse(q["runtime_activation_allowed"])
        self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["combat_resolution"]["consolidated_review_metrics"],m)

        physical=s["physical_pen"]
        owners={v["entity_id"]:v["owner"] for v in physical["components"]}
        self.assertEqual(len({owners["item:black-cleaver"],owners["item:terminus"],owners["item:mortal-reminder"]}),3)
        self.assertFalse(physical["structural_guards"]["historical_purchase_conflicts"])

    def test_multi_component_depth(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        q=t["multi_component_depth"]
        p=load("knowledge/item_pair_resolution.json")
        ir=load("knowledge/item_rune_resolution.json")
        sp=load("knowledge/item_spell_resolution.json")
        rs=load("knowledge/rune_spell_resolution.json")
        catalog={
            "item_roots":{v["id"] for k in ("root_rule_expansion","scaling_context_expansion","temporal_event_expansion") for v in p[k]["root_rules"]},
            "item_rune_roles":{v["id"] for v in ir["role_expansion"]["families"]+ir["residual_routing_review"]["additional_families"]},
            "item_spell_roles":{v["id"] for v in sp["families"]},
            "rune_spell_rules":{v["id"] for v in rs["rules"]},
            "scenario_refs":{v["id"] for v in t["multi_component_review"]["scenarios"]},
            "source_refs":set(q["sources"])}
        linked={k:set() for k in catalog}
        fam={v["id"]:v for v in q["families"]}
        self.assertEqual(len(fam),len(q["families"]))
        for v in fam.values():
            for k,universe in catalog.items():
                self.assertEqual(len(set(v[k])),len(v[k]))
                self.assertTrue(set(v[k])<=universe)
                linked[k].update(v[k])
            self.assertTrue(v["item_roots"] and v["requires"] and v["prohibits"] and v["composition"])
            self.assertFalse(v["current_admission"])
            self.assertIsNone(v["actual_result"])
        m=q["metrics"]
        for k in ("item_roots","item_rune_roles","item_spell_roles","rune_spell_rules"):
            self.assertEqual(set(q["residual"][k]),catalog[k]-linked[k])
            self.assertEqual(m["reference_coverage"][k],{"linked":len(linked[k]),"total":len(catalog[k])})
        self.assertEqual(m["families"],len(fam))
        self.assertEqual(m["existing_scenarios_linked"],len(linked["scenario_refs"]))
        self.assertEqual(m["source_pages_rechecked"],len(q["sources"]))
        self.assertEqual(m["excluded_mode_pages"],len(q["excluded_sources"]))
        for src in q["sources"].values():
            self.assertEqual(src["source_id"],"riot_global")
            self.assertEqual(src["mode"],"standard_gameplay_section")
            self.assertFalse(src["current_admission"])
            self.assertTrue(src["url"] and src["section"] and src["fields"])
        self.assertEqual(q["sources"]["p52c"]["fields"]["shieldbow_advance_shield"],True)
        self.assertEqual(q["sources"]["p72"]["fields"]["luden_movement_cast_charge_removed"],True)
        self.assertEqual(q["sources"]["p73"]["fields"]["harmonic_fallback_original_target"],True)
        for v in q["conditional_examples"]:
            self.assertIn(v["family"],fam)
            self.assertIn(v["source"],fam[v["family"]]["source_refs"])
            self.assertEqual(v["coefficient"],q["sources"][v["source"]]["fields"][v["field"]])
            self.assertGreaterEqual(v["input"],0)
            expected=v["input"]*v["coefficient"] if v["kind"]=="product" else min(v["input"],v["coefficient"])
            self.assertIn(v["kind"],("product","cap"))
            self.assertAlmostEqual(v["result"],expected)
            self.assertTrue(v["condition"])
            self.assertFalse(v["current_admission"])
            self.assertIsNone(v["actual_result"])
        self.assertEqual(m["conditional_arithmetic"],len(q["conditional_examples"]))
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["verified_results"],0)
        self.assertFalse(q["runtime_activation_allowed"])
        self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["multi_component_depth_metrics"],m)

    def test_multi_component_interfaces(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        d=load("knowledge/consumer_demand.json")
        rs=load("knowledge/rune_spell_resolution.json")
        depth=t["multi_component_depth"]
        q=t["multi_component_interface_review"]
        f={x["id"] for x in depth["families"]}
        roots={v for x in depth["families"] for v in x["item_roots"]}
        rules={x["id"]:x for x in rs["rules"]}
        residual=q["residual_rule_overlays"]
        self.assertEqual({x["rule_id"] for x in residual},set(depth["residual"]["rune_spell_rules"]))
        self.assertEqual(len(residual),len({x["rule_id"] for x in residual}))
        for x in residual:
            r=rules[x["rule_id"]]
            self.assertEqual(x["contexts"],r["contexts"])
            self.assertEqual(x["parameter_reference_ids"],r["parameter_reference_ids"])
            self.assertTrue(x["families"] and set(x["families"])<=f and x["boundary"])
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
        interfaces=q["interfaces"]
        self.assertEqual(len(interfaces),len({x["id"] for x in interfaces}))
        for x in interfaces:
            self.assertIn(x["from"],f); self.assertIn(x["to"],f)
            self.assertNotEqual(x["from"],x["to"])
            self.assertIn(x["relation"],("same_owner","ally","opponent"))
            self.assertTrue(x["join"] and x["boundary"] and x["item_roots"])
            self.assertTrue(set(x["item_roots"])<=roots)
            self.assertTrue(set(x["rune_spell_rules"])<=set(rules))
            self.assertTrue(set(x["source_refs"])<=set(depth["sources"]))
            self.assertIsNone(x["selected_global_order"])
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
        scenarios={x["id"]:x for x in t["multi_component_review"]["scenarios"]}
        prior={v for x in depth["families"] for v in x["scenario_refs"]}
        negatives=q["negative_structural_scenarios"]
        self.assertEqual({x["scenario_ref"] for x in negatives},set(scenarios)-prior)
        for x in negatives:
            s=scenarios[x["scenario_ref"]]
            self.assertEqual(set(x["guard_keys"]),{k for k,v in s["structural_guards"].items() if v})
            self.assertTrue(x["guard_keys"])
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
        rec=q["historical_reconciliation"]
        cr=next(x for x in d["combat_resolution"]["rules"] if x["id"]==rec["combat_rule_ref"])
        pr=next(x for x in d["spell_pair_resolution"]["parameter_references"] if x["id"]==rec["existing_parameter_ref"])
        self.assertEqual(rec["previous_immunity_seconds"],cr["parameters"]["historical_immunity_seconds"])
        self.assertEqual(rec["announced_immunity_seconds"],pr["value"])
        self.assertEqual(rec["source_patch"],pr["source_patch"])
        self.assertEqual(rec["source_locator"],pr["source_locator"])
        self.assertEqual(rec["existing_claim_ids"],pr["claim_ids"])
        self.assertEqual((rec["previous_immunity_seconds"],rec["announced_immunity_seconds"]),(0.75,0.25))
        self.assertEqual((rec["announced_cooldown_previous"],rec["announced_cooldown_after"]),(100,110))
        self.assertFalse(rec["current_admission"]); self.assertIsNone(rec["actual_result"])
        m=q["metrics"]
        self.assertEqual(m["interfaces"],len(interfaces))
        self.assertEqual(m["interface_families"],len({v for x in interfaces for v in (x["from"],x["to"])}))
        self.assertEqual(m["residual_rules_reviewed"],len(residual))
        self.assertEqual(m["rune_spell_rule_coverage"],len({v for x in depth["families"] for v in x["rune_spell_rules"]}|{x["rule_id"] for x in residual}))
        self.assertEqual(m["rune_spell_rule_coverage"],len(rules))
        self.assertEqual(m["rune_spell_rule_total"],len(rules))
        self.assertEqual(m["negative_structural_scenarios_linked"],len(negatives))
        self.assertEqual(m["all_prior_scenarios_addressed"],len(scenarios))
        self.assertEqual(m["historical_discrepancies_reconciled"],1)
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["verified_results"],0)
        self.assertFalse(q["runtime_activation_allowed"])
        self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["multi_component_interface_metrics"],m)

    def test_multi_component_temporal_review(self):
        from itertools import combinations
        t=load("knowledge/item_spell_rune_resolution.json")
        q=t["multi_component_temporal_review"]
        d=load("knowledge/consumer_demand.json")
        p=load("knowledge/item_pair_resolution.json")
        iface={v["id"] for v in t["multi_component_interface_review"]["interfaces"]}
        for c in q["chains"]:
            self.assertTrue(set(c["interfaces"])<=iface)
            self.assertTrue(c["source_refs"] and set(c["source_refs"])<=set(q["sources"]))
            nodes={v["id"] for v in c["nodes"]}
            self.assertEqual(len(nodes),len(c["nodes"]))
            edges={(v["before"],v["after"]) for v in c["precedence"]}
            self.assertEqual(len(edges),len(c["precedence"]))
            self.assertTrue(all(a in nodes and b in nodes and a!=b for a,b in edges))
            remaining=set(nodes)
            while remaining:
                ready={v for v in remaining if not any(b==v and a in remaining for a,b in edges)}
                self.assertTrue(ready,"Source-local precedence must be acyclic")
                remaining-=ready
            self.assertTrue(c["remaining"])
            self.assertIsNone(c["selected_global_order"])
            self.assertFalse(c["current_admission"]); self.assertIsNone(c["actual_result"])
        self.assertEqual(q["sources"]["p73"]["fields"]["luden_cooldown"],9)
        self.assertEqual(q["sources"]["p73g"]["fields"]["censer_attack_speed"],.25)
        self.assertTrue(q["sources"]["p72"]["fields"]["active_effects_class_tied"])
        cats={"items":set(d["item_rift_scope"]["catalog_ids"]),"runes":set(d["rune_pair_resolution"]["catalog"]),"spells":set(d["spell_pair_resolution"]["catalog"])}
        layout={v["entity_id"]:v for v in d["rune_consumer_layout_reconciliation"]["inventory"]}
        rp={tuple(sorted(v["entities"])):v["same_owner_declared_possible"] for v in d["rune_pair_resolution"]["pairs"]}
        examples={v["id"]:v for v in q["loadouts"]}
        self.assertEqual(len(examples),len(q["loadouts"]))
        negative=0
        for v in examples.values():
            for k,n in (("items",6),("runes",5),("spells",2)):
                self.assertEqual(len(v[k]),n)
                self.assertTrue(set(v[k])<=cats[k])
            g=v["guards"]
            self.assertEqual(g["historical_purchase_group_conflicts"],[x["id"] for x in p["purchase_groups"] if len(set(v["items"])&set(x["members"]))>1])
            self.assertEqual(g["historical_duplicate_tier3"],[x for i,x in enumerate(v["items"]) if x in v["items"][:i] and x in q["known_tier3_duplicate_test_identities"]])
            rs=[layout[x] for x in v["runes"]]
            primary=rs[1:4]
            valid=(rs[0]["declared_path"]=="keystone" and all(r["declared_row"]==i+1 and r["declared_path"]==primary[0]["declared_path"] for i,r in enumerate(primary)) and rs[4]["declared_path"] not in ("keystone",primary[0]["declared_path"]) and len(set(v["runes"]))==5)
            self.assertEqual(g["declared_rune_structure_valid"],valid)
            self.assertEqual(g["declared_rune_pair_exclusions"],[[i,j] for i,j in combinations(range(5),2) if rp[tuple(sorted((v["runes"][i],v["runes"][j])))] is False])
            self.assertEqual(g["duplicate_spell_identity"],len(set(v["spells"]))!=2)
            negative+=bool(g["historical_purchase_group_conflicts"] or g["historical_duplicate_tier3"] or not valid or g["declared_rune_pair_exclusions"] or g["duplicate_spell_identity"])
            self.assertIsNone(g["current_legal"]); self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        self.assertTrue(examples["negative"]["guards"]["historical_purchase_group_conflicts"])
        self.assertTrue(examples["negative"]["guards"]["historical_duplicate_tier3"])
        self.assertFalse(examples["negative"]["guards"]["declared_rune_structure_valid"])
        for v in q["cross_owner_contexts"]:
            self.assertTrue(set(v["loadouts"])<=set(examples))
            self.assertTrue(set(v["interfaces"])<=iface)
            self.assertTrue(v["condition"])
            self.assertIsNone(v["stack_policy"]); self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        m=q["metrics"]
        self.assertEqual(m["source_pages_reviewed"],len(q["sources"]))
        self.assertEqual(m["mode_exclusions"],len(q["mode_exclusions"]))
        self.assertEqual(m["partial_order_chains"],len(q["chains"]))
        self.assertEqual(m["conditional_precedence_edges"],sum(len(c["precedence"]) for c in q["chains"]))
        self.assertEqual(m["complete_selection_examples"],len(examples))
        self.assertEqual(m["component_instances"],sum(sum(len(v[k]) for k in cats) for v in examples.values()))
        self.assertEqual(m["structurally_negative_examples"],negative)
        self.assertEqual(m["cross_owner_contexts"],len(q["cross_owner_contexts"]))
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["verified_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["multi_component_temporal_metrics"],m)

    def test_multi_owner_repeated_effect_review(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        d=load("knowledge/consumer_demand.json")
        q=t["multi_owner_repeated_effect_review"]
        ids=set(d["item_rift_scope"]["catalog_ids"])|set(d["rune_pair_resolution"]["catalog"])|set(d["spell_pair_resolution"]["catalog"])
        interfaces={v["id"] for v in t["multi_component_interface_review"]["interfaces"]}
        questions={v["id"]:v for v in q["questions"]}
        self.assertEqual(len(questions),len(q["questions"]))
        for v in q["sources"].values():
            self.assertIn("reddit.com/r/wildrift/",v["url"])
            self.assertTrue(v["mirror_locator"] and v["rights"] and v["author_context_locator"])
            self.assertIsNone(v["source_patch"]); self.assertIsNone(v["mode"])
            self.assertFalse(v["current_admission"])
        for v in questions.values():
            self.assertTrue(set(v["entities"])<=ids)
            self.assertTrue(set(v["refs"])<=set(q["sources"]))
            self.assertTrue(v["existing_interfaces"] and set(v["existing_interfaces"])<=interfaces)
            self.assertTrue(v["finding"] and v["remaining"])
            if v["disposition"]=="historical_candidate_support":
                self.assertTrue(v["refs"] and v["entities"])
            self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        m=q["metrics"]
        self.assertEqual(m["questions_reviewed"],len(questions))
        self.assertEqual(m["dispositions"],dict(Counter(v["disposition"] for v in questions.values())))
        self.assertEqual(m["original_comment_pages"],len(q["sources"]))
        self.assertEqual(m["independent_comment_authors"],len({v["author_handle"] for v in q["sources"].values()}))
        self.assertEqual(m["new_historical_candidate_support"],m["dispositions"]["historical_candidate_support"])
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["verified_results"],0)
        self.assertFalse(q["runtime_activation_allowed"])
        self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["multi_owner_repeated_effect_metrics"],m)
        l=next(v for v in t["multi_component_temporal_review"]["chains"] if v["id"]=="luden_version_chain")
        self.assertEqual(l["nodes"][-1]["kind"],"calculate_primary_and_secondary_payloads")

    def test_final_bounded_multi_component_qa(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        d=load("knowledge/consumer_demand.json")
        q=t["multi_component_final_bounded_qa"]
        tem=t["multi_component_temporal_review"]
        old=t["multi_owner_repeated_effect_review"]
        rows={v["id"]:v for v in q["exception_rows"]}
        self.assertEqual(len(rows),len(q["exception_rows"]))
        cats=set(d["item_rift_scope"]["catalog_ids"])|set(d["rune_pair_resolution"]["catalog"])|set(d["spell_pair_resolution"]["catalog"])
        sources=q["sources"]
        for v in sources.values():
            self.assertTrue(v["url"] and v["section"] and v["scope"] and v["retrieved_at"])
            self.assertFalse(v["current_admission"])
        for v in rows.values():
            self.assertTrue(v["entities"] and set(v["entities"])<=cats)
            self.assertTrue(v["source_refs"] and set(v["source_refs"])<=set(sources))
            self.assertTrue(v["finding"] and v["remaining"])
            self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        prior={v["question_id"]:v for v in q["prior_repeat_dispositions"]}
        self.assertEqual(set(prior),{v["id"] for v in old["questions"]})
        for v in old["questions"]:
            a=prior[v["id"]]
            self.assertEqual(a["prior_disposition"],v["disposition"])
            self.assertEqual(a["remaining"],v["remaining"])
            self.assertTrue(set(a["followup_refs"])<=set(rows))
        self.assertEqual(rows["locket_recipient_window"]["fields"]["window_seconds"],20)
        self.assertEqual(rows["locket_recipient_window"]["fields"]["repeat_multiplier"],.5)
        self.assertEqual(rows["redemption_version_guard"]["disposition"],"legacy_only")
        self.assertEqual(rows["abyssal_duplicate_aura"]["disposition"],"community_candidate_nonstack")
        self.assertEqual(rows["wounds_overlap"]["disposition"],"source_limited")
        self.assertTrue(rows["phantom_dancer_extension_removed"]["fields"]["crit_extension_removed"])
        self.assertTrue(rows["censer_staff_full_health"]["fields"]["full_health_heal_eligible"])
        iface={v["id"] for v in t["multi_component_interface_review"]["interfaces"]}
        chains={v["id"] for v in tem["chains"]}
        loadouts={v["id"]:v for v in tem["loadouts"]}
        scenarios={v["id"] for v in t["multi_component_review"]["scenarios"]}
        cases=q["joint_cases"]
        self.assertEqual(len(cases),len({v["id"] for v in cases}))
        for v in cases:
            self.assertTrue(v["loadouts"] or v["scenarios"])
            self.assertTrue(set(v["loadouts"])<=set(loadouts))
            self.assertTrue(set(v["scenarios"])<=scenarios)
            self.assertTrue(set(v["interfaces"])<=iface and set(v["chains"])<=chains)
            self.assertTrue(set(v["rules"])<=set(rows))
            for lid in v["loadouts"]:
                l=loadouts[lid]
                self.assertEqual(v["actors"][l["owner"]],l["team"])
            self.assertEqual(len(v["events"]),len({e["id"] for e in v["events"]}))
            for e in v["events"]:
                self.assertNotEqual(e["source"],e["target"])
                self.assertIn(e["relation"],("ally","opponent"))
                self.assertEqual(v["actors"][e["source"]]==v["actors"][e["target"]],e["relation"]=="ally")
            self.assertTrue(v["boundary"])
            self.assertIsNone(v["selected_global_order"])
            self.assertFalse(v["current_admission"]); self.assertIsNone(v["actual_result"])
        by_id={v["id"]:v for v in cases}
        reciprocal=by_id["opposed_damage_packets"]["events"]
        self.assertEqual({(e["source"],e["target"]) for e in reciprocal},{("B","C"),("C","B")})
        common=by_id["two_allies_one_enemy"]["events"]
        self.assertEqual({e["target"] for e in common},{"C"})
        self.assertEqual({e["source"] for e in common},{"A","B","D"})
        self.assertEqual(q["topology_correction"]["context_id"],"same_target_distinct_attackers")
        m=q["metrics"]
        self.assertEqual(m["sources_reviewed"],len(sources))
        self.assertEqual(m["publisher_pages"],sum(v["source_id"]=="riot_global" for v in sources.values()))
        self.assertEqual(m["community_pages"],sum(v["source_id"]!="riot_global" for v in sources.values()))
        self.assertEqual(m["exception_rows"],len(rows))
        self.assertEqual(m["prior_repeat_questions_reviewed"],len(prior))
        self.assertEqual(m["conditional_joint_cases"],len(cases))
        self.assertEqual(m["actor_events"],sum(len(v["events"]) for v in cases))
        self.assertEqual(m["existing_chains_rechecked"],len(chains))
        self.assertEqual(m["precedence_edges_rechecked"],sum(len(v["precedence"]) for v in tem["chains"]))
        self.assertEqual(m["complete_selections_rechecked"],len(loadouts))
        self.assertEqual(m["structural_negative_selections"],tem["metrics"]["structurally_negative_examples"])
        self.assertEqual(m["existing_scenarios_rechecked"],len(scenarios))
        self.assertEqual(m["exact_current_admissions"],0)
        self.assertEqual(m["verified_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["multi_component_final_qa_metrics"],m)

    def test_multi_component_residual_source_review(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        q=t["multi_component_residual_source_review"]
        d=load("knowledge/consumer_demand.json")
        intake=load("evidence/owner_client_tooltip_intake_2026-12-10.json")
        ledger={v["id"]:v for v in load("knowledge/research.json")["records"]}
        cats=set(d["item_rift_scope"]["catalog_ids"])|set(d["rune_pair_resolution"]["catalog"])|set(d["spell_pair_resolution"]["catalog"])
        owner=q["owner_font"]
        captures={}
        for folder in intake["folders"]:
            for im in folder["files"]:
                sample=im.get("sample")
                if not sample:
                    continue
                for e in sample.get("entities",[sample]):
                    a=intake["reconciliation"]["identity_aliases"][e["entity_candidate"]]
                    if a["entity_id"]=="rune:font-of-life":
                        facts=e["facts"]
                        captures[im["id"]]=(a["scope"],facts)
        self.assertEqual({x["capture_id"] for x in owner["capture_records"]},set(captures))
        for x in owner["capture_records"]:
            scope,facts=captures[x["capture_id"]]
            self.assertEqual(x["scope"],scope)
            self.assertEqual(x["cooldown_s"],facts["cooldown_s"])
            self.assertEqual(x["does_not_trigger"],facts["does_not_trigger"])
            self.assertEqual(x["targets"],facts.get("targets"))
            self.assertEqual(x["ally_max_hp"],facts["ally_heal_own_max_health_ratio"])
            self.assertEqual(x["ally_ap"],facts["ally_heal_own_ap_ratio"])
            self.assertEqual(x["melee_multiplier"],facts["melee_heal_multiplier"])
            self.assertEqual(x["cooldown_s"],owner["preferred_documentary_seconds"])
        self.assertEqual(owner["historical_seconds"],ledger[owner["historical_cooldown_claim"]]["value"])
        self.assertNotEqual(owner["historical_seconds"],owner["preferred_documentary_seconds"])
        self.assertIsNone(owner["canonical_value"])
        self.assertNotEqual(owner["community_card_seconds"],owner["community_body_seconds"])
        refs=q["sources"]
        exceptions={x["id"]:x for x in q["exceptions"]}
        prior={x["id"]:x for x in t["multi_owner_repeated_effect_review"]["questions"]}
        earlier={x["id"] for x in t["multi_component_final_bounded_qa"]["exception_rows"]}
        for x in exceptions.values():
            self.assertTrue(set(x["entities"])<=cats and x["source_refs"] and set(x["source_refs"])<=set(refs))
            self.assertTrue(set(x["prior_question_refs"])<=set(prior))
            self.assertTrue(set(x["prior_exception_refs"])<=earlier)
            self.assertTrue(x["remaining"] and x["finding"])
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
        for x in refs.values():
            self.assertTrue(x["url"] and x["section"] and x["limit"])
            self.assertFalse(x["current_admission"])
        a=q["active_access"]
        names=set(a["named_item_ids"])
        self.assertEqual(len(names),12)
        self.assertTrue(names<=cats)
        self.assertEqual(a["announced_simultaneous_access_count"],1)
        loadouts={v["id"]:v for v in t["multi_component_temporal_review"]["loadouts"]}
        self.assertEqual({v["loadout_id"] for v in a["previous_loadout_review"]},set(loadouts))
        for v in a["previous_loadout_review"]:
            l=loadouts[v["loadout_id"]]
            ids=[i for i in l["items"] if i in names]
            self.assertEqual(v["owner"],l["owner"])
            self.assertEqual(v["matching_named_active_ids"],ids)
            self.assertEqual(v["more_than_one_named_active"],len(ids)>1)
            self.assertIsNone(v["current_legal"])
        n=a["negative_fixture"]
        self.assertEqual(len(n["items"]),6)
        self.assertEqual(len(set(n["items"])),6)
        self.assertTrue(set(n["items"])<=cats)
        self.assertEqual(n["named_active_items"],[i for i in n["items"] if i in names])
        self.assertEqual(len(n["named_active_items"]),2)
        self.assertTrue(n["exceeds_announced_access_if_both_requested"])
        self.assertIsNone(n["purchase_prohibited"])
        self.assertIsNone(n["current_legal"])
        self.assertIsNone(n["actual_result"])
        self.assertFalse(a["current_admission"])
        for v in q["patch_73h_claim_links"]:
            l=ledger[v["claim_id"]]
            for key in ("entity_id","field","value","patch","mode"):
                self.assertEqual(v[key],l[key])
            self.assertEqual(v["patch"],"7.3h")
            self.assertFalse(v["current_interaction_admitted"])
        p=q["prior_repeat_dispositions"]
        self.assertEqual({x["question_id"] for x in p},set(prior))
        for x in p:
            self.assertEqual(x["remaining"],prior[x["question_id"]]["remaining"])
            self.assertEqual(set(x["followup_refs"]),{v["id"] for v in exceptions.values() if x["question_id"] in v["prior_question_refs"]})
        self.assertTrue(all(not x["used_as_evidence"] for x in q["blocked_sources"]))
        m=q["metrics"]
        self.assertEqual(m["external_pages_reviewed"],len(refs))
        self.assertEqual(m["riot_pages"],sum(x["source_id"]=="riot_global" for x in refs.values()))
        self.assertEqual(m["community_or_press_pages"],sum(x["source_id"]!="riot_global" for x in refs.values()))
        self.assertEqual(m["owner_capture_records_reused"],len(captures))
        self.assertEqual(m["exception_reviews"],len(exceptions))
        self.assertEqual(m["prior_repeated_questions_dispositioned"],len(p))
        self.assertEqual(m["active_item_named_identities"],len(names))
        self.assertEqual(m["prior_complete_selections_active_reviewed"],len(loadouts))
        self.assertEqual(m["existing_73h_claims_reconciled"],len(q["patch_73h_claim_links"]))
        self.assertEqual(m["exact_current_interaction_admissions"],0)
        self.assertEqual(m["verified_gameplay_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["residual_source_review_metrics"],m)

    def test_multi_component_version_boundary_review(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        d=load("knowledge/consumer_demand.json")
        p=load("knowledge/item_pair_resolution.json")
        q=t["multi_component_version_boundary_review"]
        ledger={x["id"]:x for x in load("knowledge/research.json")["records"]}
        cats=set(d["item_rift_scope"]["catalog_ids"])|set(d["rune_pair_resolution"]["catalog"])|set(d["spell_pair_resolution"]["catalog"])
        scenarios={x["id"] for x in t["multi_component_review"]["scenarios"]}
        iface={x["id"] for x in t["multi_component_interface_review"]["interfaces"]}
        rows={x["id"]:x for x in q["rows"]}
        self.assertEqual(len(rows),len(q["rows"]))
        for x in rows.values():
            self.assertTrue(x["entities"] and set(x["entities"])<=cats)
            self.assertTrue(set(x["claims"])<=set(ledger))
            self.assertTrue(x["source_refs"] and set(x["source_refs"])<=set(q["sources"]))
            self.assertTrue(set(x["scenario_refs"])<=scenarios)
            self.assertTrue(x["boundary"] and x["remaining"])
            self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
        for x in q["sources"].values():
            self.assertTrue(x["url"] and x["section"] and x["scope"])
            self.assertFalse(x["current_admission"])
        sg=next(x for x in p["purchase_groups"] if x["id"]=="spellblade")
        self.assertNotIn("item:dusk-and-dawn",sg["members"])
        self.assertTrue(rows["spellblade_series_later_identity"]["fields"]["dusk_named_spellblade_73"])
        self.assertFalse(rows["spellblade_series_later_identity"]["fields"]["explicitly_listed_in_70_group"])
        self.assertTrue(rows["furor_legacy_cross_name"]["fields"]["boots_removed_43"])
        self.assertTrue(rows["sunfire_periodic_rework"]["fields"]["flametouch_removed"])
        self.assertTrue(rows["youmuu_rework_clock"]["fields"]["spectral_haste_removed"])
        self.assertTrue(rows["nashor_dusk_packet_rework"]["fields"]["magic_fang_removed"])
        cases={x["id"]:x for x in q["joint_cases"]}
        for x in cases.values():
            self.assertTrue(set(x["items"])<=cats)
            self.assertTrue(set(x["row_refs"])<=set(rows) and set(x["interface_refs"])<=iface)
            self.assertIsNone(x["current_legal"]); self.assertFalse(x["current_admission"]); self.assertIsNone(x["actual_result"])
            for e in x.get("effect_events",[]):
                self.assertNotEqual(e["source"],e["target"])
                self.assertEqual(x["owner_teams"][e["source"]]==x["owner_teams"][e["target"]],e["relation"]=="ally")
        c=cases["dusk_named_effect_later_version"]
        self.assertEqual(c["historical_group_conflict"],len(set(c["items"])&set(sg["members"]))>1)
        self.assertTrue(c["later_named_conflict_candidate"])
        prev={x["id"]:x for x in t["multi_owner_repeated_effect_review"]["questions"]}
        follow={x["question_id"]:x for x in t["multi_component_residual_source_review"]["prior_repeat_dispositions"]}
        self.assertEqual({x["question_id"] for x in q["prior_repeat_dispositions"]},set(prev))
        for x in q["prior_repeat_dispositions"]:
            k=x["question_id"]
            self.assertEqual(x["remaining"],prev[k]["remaining"])
            self.assertEqual(x["prior_state"],follow[k]["state"])
            self.assertEqual(x["prior_followups"],follow[k]["followup_refs"])
            self.assertTrue(set(x["new_row_refs"])<=set(rows))
            self.assertEqual(x["mechanics_status"],"unresolved_residual_retained")
            self.assertTrue(x["reopen_on"])
        self.assertTrue(all(not x["used_as_evidence"] for x in q["source_path_limits"]))
        m=q["metrics"]
        self.assertEqual(m["source_pages_reviewed"],len(q["sources"]))
        self.assertEqual(m["publisher_pages"],sum(x["source_id"]=="riot_global" for x in q["sources"].values()))
        self.assertEqual(m["community_pages"],sum(x["source_id"]!="riot_global" for x in q["sources"].values()))
        self.assertEqual(m["version_guard_rows"],len(rows))
        self.assertEqual(m["conditional_join_cases"],len(cases))
        self.assertEqual(m["prior_repeat_questions_dispositioned"],len(prev))
        self.assertEqual(m["existing_claim_links"],sum(len(x["claims"]) for x in rows.values()))
        self.assertEqual(m["distinct_existing_claim_links"],len({k for x in rows.values() for k in x["claims"]}))
        self.assertEqual(m["exact_current_interaction_admissions"],0)
        self.assertEqual(m["verified_gameplay_results"],0)
        self.assertFalse(q["runtime_activation_allowed"]); self.assertFalse(q["release_admitted"])
        self.assertEqual(load("management/backlog.json")["active_development"]["item_spell_rune_resolution"]["version_boundary_metrics"],m)

    def test_bounded_nonchampion_acceptance(self):
        t=load("knowledge/item_spell_rune_resolution.json")
        q=t["bounded_nonchampion_acceptance"]
        d=load("knowledge/consumer_demand.json")
        p=load("knowledge/item_pair_resolution.json")
        ir=load("knowledge/item_rune_resolution.json")
        sp=load("knowledge/item_spell_resolution.json")
        rs=load("knowledge/rune_spell_resolution.json")
        rp=load("knowledge/rune_pair_context_review.json")
        I=len(d["item_rift_scope"]["catalog_ids"])
        R=len(d["rune_pair_resolution"]["catalog"])
        S=len(d["spell_pair_resolution"]["catalog"])
        expected={"item_item":I*(I-1)//2,"rune_rune":R*(R+1)//2,"spell_spell":S*(S+1)//2,
                  "item_rune":I*R,"item_spell":I*S,"rune_spell":R*S}
        pairs={v["id"]:v for v in q["pair_domains"]}
        self.assertEqual(set(pairs),set(expected))
        for k,v in pairs.items():
            self.assertEqual(v["universe"],expected[k])
            self.assertEqual(sum(v["partition"].values()),v["universe"])
            self.assertEqual(v["current_admission"],0)
            self.assertIn(v["bounded_queue_remaining"],(0,None))
            self.assertTrue(v["source"] and v["documentary_followup"])
        pm=p["relevance_review"]["metrics"]
        self.assertEqual(pairs["item_item"]["partition"],{k:pm[k] for k in ("existing_reference_or_exclusion","residual_classified")})
        self.assertEqual(pairs["item_item"]["named_residual"]["source_limited_pairs"],p["static_residual_review"]["metrics"]["disjoint_pair_dispositions"]["partial_documentary_source_limited"])
        self.assertEqual(pairs["rune_rune"]["partition"],{"mapped_reference_candidates":rp["stats"]["combined_candidates"],"no_mapped_reference":rp["stats"]["remaining_unmapped"]})
        self.assertEqual(pairs["spell_spell"]["bounded_queue_remaining"],d["spell_pair_resolution"]["stats"]["total_pairs"]-d["spell_pair_resolution"]["stats"]["static_reviewed_pairs"])
        im=ir["documentary_closure"]["metrics"]
        self.assertEqual(pairs["item_rune"]["partition"],{
            "prior_targeted":im["previous_targeted"],"prior_coefficient":im["previous_coefficient"],
            "prior_role_reviewed":im["previous_role_reviewed"],"prior_unlinked":im["previous_unlinked"],
            "broad_reviewed":im["broad_reviewed"],"plant_residual_reviewed":im["plant_residual_reviewed"]})
        self.assertEqual(pairs["item_spell"]["partition"],sp["final_documentary_review"]["metrics"]["partition"])
        self.assertEqual(pairs["rune_spell"]["partition"],rs["final_review"]["classifications"])
        tri=q["triple"]
        self.assertEqual(tri["universe"],I*R*S)
        self.assertEqual(tri["partition"],t["metrics"]["partition"])
        self.assertEqual(sum(tri["partition"].values()),tri["universe"])
        self.assertEqual(sum(tri["final_route_partition"].values()),tri["universe"])
        self.assertEqual(tri["candidate_reviewed"],tri["partition"]["two_edge_candidate"]+tri["partition"]["three_edge_candidate"])
        self.assertEqual(tri["bounded_queue_remaining"],0)
        self.assertEqual(tri["unclassified"],0)
        self.assertEqual(tri["current_admission"],0)
        gap=q["single_item_gap_snapshot"]
        self.assertTrue(gap["documentary_queue_closed"])
        for k in ("active_document_cells","active_named_document_issues","applicability_pending_cells"):
            self.assertEqual(gap[k],0)
        self.assertEqual(sum(gap["dimension_counts"].values()),gap["dimension_cells"])
        self.assertEqual(sum(gap["named_issue_counts"].values()),gap["named_issues"])
        self.assertFalse(gap["current_admission"])
        self.assertEqual(q["core_test_evidence"]["conclusion"],"success")
        self.assertTrue(any(v["name"]=="Suite core QA" and v["id"]==q["core_test_evidence"]["run_id"] and v["conclusion"]=="success" for v in q["baseline_ci"]))
        cr=t["consolidated_combat_review"]
        rem={v["id"]:v for v in q["residual_register"]}
        self.assertEqual(set(rem["repeated_effects"]["refs"]),{v["question_id"] for v in t["multi_component_version_boundary_review"]["prior_repeat_dispositions"]})
        self.assertEqual(set(rem["combat_order"]["refs"]),{v["hypothesis_id"] for v in cr["hypothesis_reviews"]})
        for k,disposition in (("champion_phase","champion_phase_deferred"),("catalog_identity","catalog_identity_limited")):
            self.assertEqual(set(rem[k]["refs"]),{v["rule_id"] for v in cr["rule_reviews"] if v["disposition"]==disposition})
        self.assertTrue(all(v["reopen"] and v["refs"] for v in rem.values()))
        m=q["metrics"]
        self.assertEqual((m["historical_item_identities"],m["historical_rune_identities"],m["historical_spell_identities"]),(I,R,S))
        self.assertEqual(m["single_item_candidate_identities"],gap["catalog_candidates"])
        self.assertEqual(m["pair_domains_reviewed"],len(pairs))
        self.assertEqual(m["triple_routes_classified"],tri["universe"])
        self.assertEqual(m["multi_component_families"],len(t["multi_component_depth"]["families"]))
        self.assertEqual(m["directed_interfaces"],len(t["multi_component_interface_review"]["interfaces"]))
        self.assertEqual(m["existing_scenarios"],len(t["multi_component_review"]["scenarios"]))
        self.assertEqual(m["source_local_chains"],len(t["multi_component_temporal_review"]["chains"]))
        self.assertEqual(m["source_local_edges"],sum(len(v["precedence"]) for v in t["multi_component_temporal_review"]["chains"]))
        self.assertEqual(m["complete_selection_examples"],len(t["multi_component_temporal_review"]["loadouts"]))
        self.assertEqual(m["combat_rules_reviewed"],len(cr["rule_reviews"]))
        self.assertEqual(m["combat_hypotheses_reviewed"],len(cr["hypothesis_reviews"]))
        self.assertEqual(m["repeat_questions_reviewed"],len(rem["repeated_effects"]["refs"]))
        self.assertEqual(m["open_source_limited_topic_groups"],len(rem))
        self.assertEqual(m["exact_current_interaction_admissions"],0)
        self.assertEqual(m["verified_gameplay_results"],0)
        self.assertEqual(q["documentary_disposition"],"bounded_nonchampion_documentary_review_complete")
        self.assertEqual(q["technical_acceptance"],"candidate_requires_four_exact_sha_native_ci_success")
        for k in ("all_possible_external_sources_exhausted","all_current_mechanics_verified","global_event_order_selected","runtime_activation_allowed","release_admitted"):
            self.assertFalse(q[k])
        self.assertTrue(q["empirical_deferred"])
        active=load("management/backlog.json")["active_development"]
        self.assertEqual(active["item_spell_rune_resolution"]["bounded_acceptance_metrics"],m)
        self.assertEqual(active["item_single_review"]["latest_gap_counter_observation"]["dimension_counts"],gap["dimension_counts"])


    def test_owner_capture_followup_preserves_historical_exception_and_scope(self):
        t = load("knowledge/item_spell_rune_resolution.json")
        q = t["multi_component_final_bounded_qa"]
        follow = q["owner_capture_followup"]
        self.assertEqual({x["exception_id"] for x in follow["rows"]}, {x["id"] for x in q["exception_rows"]})
        self.assertEqual(len(follow["rows"]), len({x["exception_id"] for x in follow["rows"]}))
        cache = {}
        rows = {x["exception_id"]: x for x in follow["rows"]}
        fields = {}
        for x in rows.values():
            self.assertFalse(x["current_admission"])
            self.assertIsNone(x["actual_result"])
            for ref in x["owner_refs"]:
                if ref["receipt"] not in cache:
                    cache[ref["receipt"]] = load(ref["receipt"])
                obs = cache[ref["receipt"]]["observations"][int(ref["observation_pointer"].split("/")[-1])]
                self.assertEqual(obs["identity_candidate"]["entity_id"], ref["entity_id"])
                self.assertFalse(obs["identity_candidate"]["canonical_admission"])
                for f in ref["fields"]:
                    group, key = f.split(".", 1)
                    fields[(ref["entity_id"], key)] = obs[group][key]
        self.assertEqual(follow["metrics"]["owner_ref_count"], sum(len(r["owner_refs"]) for r in rows.values()))
        self.assertEqual(follow["metrics"]["owner_linked"], sum(bool(r["owner_refs"]) for r in rows.values()))
        self.assertEqual(rows["heal_repeat_recipient"]["owner_refs"], [])
        self.assertEqual(fields["item:force-of-nature", "trigger"], "take ability damage from enemy champion")
        self.assertEqual(fields["item:force-of-nature", "refresh_trigger"], "deal damage to enemy champion")
        self.assertEqual(fields["item:phantom-dancer", "max_stacks"], 5)
        self.assertFalse(fields["item:abyssal-mask", "amplification_stacks"])
        self.assertTrue(fields["item:oceanid-s-trident", "existing_shields_reduced_on_first_damage_to_unaffected_enemy"])
        self.assertEqual(fields["item:mortal-reminder", "grievous_wounds_fraction"], .5)
        self.assertEqual(fields["item:executioner-s-calling", "grievous_wounds_fraction"], .4)
        self.assertIsNone(follow["selected_global_order"])
        self.assertFalse(follow["runtime_activation_allowed"] or follow["release_admitted"])
