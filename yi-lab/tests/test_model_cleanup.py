"""Preserve historical model invariants and avoid repeated research validation."""
import unittest
from unittest.mock import patch

from yilab import champion_mapping, champion_research, mechanics
from yilab.combat import Combat, Target
from yilab.profile import q_documented


class ModelCleanupTests(unittest.TestCase):
    def test_historical_q_weights(self):
        for rank in range(1,5):
            for marks in range(1,5):
                base=(20,60,100,140)[rank-1]+.6*123.5
                self.assertEqual(mechanics.q_raw(rank,123.5,marks),base*(1+.25*(marks-1)))
                self.assertEqual(q_documented(rank,123.5,marks),sum((1 if i==0 else .25)*base for i in range(marks)))
        with self.assertRaises(ValueError):
            mechanics.q_raw(1,100,5)

    def test_w_clock_and_guard_invariants(self):
        c=Combat(mechanics.YiState(100,40),{"a":Target(1000)})
        c.cast("W")
        self.assertEqual((c.yi.w_until,c.yi.w_guard_until),(4000,500))
        for i in range(1,9):
            c.advance(i*500)
            self.assertEqual(c.yi.w_ticks,i)
        self.assertFalse(c.yi.channeling)
        c.validate_state()

    def test_research_index_reused_per_report(self):
        data=champion_research.load()
        rules=champion_mapping.load_rules()
        with patch.object(champion_research,"index",wraps=champion_research.index) as idx:
            s=champion_research.summary(*data)
            self.assertEqual(idx.call_count,1)
        with patch.object(champion_mapping,"index",wraps=champion_mapping.index) as idx:
            report=champion_mapping.report(*data,rules)
            self.assertEqual(idx.call_count,1)
        rows=list(champion_research.rows(*data))
        self.assertEqual(s["champion_candidates"],len(rows))
        self.assertEqual(report["pair_denominator"],len(rows))
        self.assertEqual(report["pair_questions"],sum(bool(r["research_question"]) for r in rows))


if __name__ == "__main__":
    unittest.main()
