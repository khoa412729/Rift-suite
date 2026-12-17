"""Scoped cleanup regression: no changed inventory identity or historical pin behavior."""
import unittest
from collections import Counter
from unittest.mock import patch

from yilab import historical_r2, champion_research, champion_mapping
from yilab.__main__ import candidates, summary


class FinalCleanupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=champion_research.load()
        cls.catalog=cls.data[0]

    def test_champion_only_preserves_default_rows(self):
        rows=list(candidates(self.catalog))
        champion=[r for r in rows if r["kind"]=="champion_ability"]
        self.assertEqual(len(rows),10630)
        self.assertEqual(len(champion),7225)
        self.assertEqual(list(candidates(self.catalog,champion_only=True)),champion)
        # Filtered generation must not need item/rune inventories at all.
        minimal={k:v for k,v in self.catalog.items() if k not in ("items","runes")}
        self.assertEqual(list(candidates(minimal,champion_only=True)),champion)
        report=summary(self.catalog)
        self.assertEqual(report["by_kind"],dict(Counter(r["kind"] for r in rows)))
        self.assertEqual(report["by_status"],dict(Counter(r["status"] for r in rows)))

    def test_research_counts_match_public_rows(self):
        rows=list(champion_research.rows(*self.data))
        s=champion_research.summary(*self.data)
        m=champion_mapping.report(*self.data,champion_mapping.load_rules())
        self.assertEqual(s["research_by_status"],dict(Counter(r["research_status"] for r in rows)))
        self.assertEqual(s["champion_candidates"],len(rows))
        self.assertEqual(m["pair_denominator"],len(rows))
        self.assertEqual(m["pair_questions"],sum(bool(r["research_question"]) for r in rows))

    def test_shared_pinned_pack_reader(self):
        with patch.object(historical_r2,"read_pinned",return_value={"items":{}}) as read:
            self.assertEqual(historical_r2.load_items(),{})
            read.assert_called_once_with(historical_r2.PACK,historical_r2.PIN,"targetPatch")


if __name__=="__main__":
    unittest.main()
