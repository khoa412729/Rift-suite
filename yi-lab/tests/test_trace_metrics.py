import unittest
from yilab.scenario import run_scenario
from yilab.trace_metrics import extract

def run(actions,**kw):
    s={"schema":1,"game":"Wild Rift","patch":"7.3g","mode":"ranked","profile":"extended",
       "yi":{"total_ad":100,"bonus_ad":40},"targets":{"a":{"max_hp":5000}},"distances":{"a":0},"actions":actions}
    s.update(kw)
    return run_scenario(s)["result"]

def a(at,action,**args): return {"at":at,"action":action,"args":args}

class TraceMetricsTest(unittest.TestCase):
    def test_passive(self):
        r=run([a(i*1000,"attack",target="a") for i in range(4)]+[a(3300,"advance")])
        self.assertEqual(extract(r,"primary_until_double"),4)
        self.assertEqual(extract(r,"secondary_hits"),1)
    def test_q_refund(self):
        r=run([a(0,"cast",slot="Q",marks={"a":4}),a(1000,"attack",target="a"),a(1300,"advance")])
        self.assertEqual(extract(r,"q_refund_ms"),1000)
        with self.assertRaises(ValueError): extract(r,"q_refund_ms",1)
    def test_e_reset(self):
        r=run([a(0,"attack",target="a"),a(300,"cast",slot="E"),a(300,"attack",target="a"),a(600,"advance")])
        self.assertEqual(extract(r,"e_reset_hit_interval_ms"),300)
    def test_r_reduction(self):
        r=run([a(0,"cast",slot="E"),a(0,"cast",slot="W"),a(0,"interrupt_w"),a(0,"cast",slot="Q",marks={"a":4}),a(1000,"takedown")])
        self.assertEqual(extract(r,"q_takedown_refund_ms"),11200)
        self.assertEqual(extract(r,"w_takedown_refund_ms"),21600)
    def test_timing_is_not_final_clock(self):
        r=run([a(0,"attack",target="a"),a(100,"speed",value=2),a(3000,"advance")])
        self.assertEqual(extract(r,"windup_ms"),200)
        self.assertEqual(extract(r,"natural_recovery_ms"),350)
    def test_cancel_not_natural_recovery(self):
        r=run([a(0,"attack",target="a"),a(100,"cancel"),a(2000,"advance")])
        with self.assertRaises(ValueError): extract(r,"natural_recovery_ms")
    def test_sequence_distinguishes_proc_label(self):
        r=run([a(0,"cast",slot="E"),a(0,"attack",target="a"),a(300,"advance")],procs=[{"name":"AA","trigger":"on_hit","damage":{"true":1}}])
        self.assertEqual(extract(r,"damage_sequence"),["AA+E","proc:AA"])
    def test_w_tick(self):
        r=run([a(0,"cast",slot="W"),a(1000,"advance")],self_target={"max_hp":1000,"hp":500})
        self.assertAlmostEqual(extract(r,"w_tick_hp"),30)
        self.assertAlmostEqual(extract(r,"w_tick_hp",1),29.4)
    def test_partition(self):
        actions=[a(0,"attack",target="a"),a(3000,"advance")]
        self.assertEqual(run(actions),run([actions[0],a(299,"advance"),a(300,"advance"),a(999,"advance"),a(1000,"advance"),actions[1]]))
