import unittest
from collections import Counter
from yilab.__main__ import load_catalog, candidates, summary

class InventoryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = load_catalog()
        cls.rows = list(candidates(cls.catalog))

    def test_scope_and_source(self):
        self.assertEqual(self.catalog["game"], "Wild Rift")
        self.assertEqual(self.catalog["patch"], "7.3g")
        self.assertTrue(all(len(s["blob"]) == 40 for s in self.catalog["sources"]))
        self.assertEqual({a["slot"] for a in self.catalog["champions"]["Master Yi"]}, set("PQWER"))
        for abilities in self.catalog["champions"].values():
            self.assertEqual(len(abilities), len({a["slot"] for a in abilities}))

    def test_unique_deterministic(self):
        ids = [r["id"] for r in self.rows]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(self.rows, list(candidates(self.catalog)))

    def test_cross_product(self):
        c = self.catalog
        n = len(c["champions"]["Master Yi"])
        expected = {"champion_ability": n * (2 * sum(map(len, c["champions"].values())) + n),
                    "item": n * 3 * len(c["items"]), "rune": n * 3 * len(c["runes"])}
        self.assertEqual(dict(Counter(r["kind"] for r in self.rows)), expected)
        self.assertEqual(summary(c)["candidate_count"], sum(expected.values()))

    def test_no_fake_evidence(self):
        self.assertTrue(all(r["status"] == "unreviewed" and r["applicability"] == "unknown" and not r["evidence"] and r["outcome"] is None for r in self.rows))
        self.assertEqual(summary(self.catalog)["client_verified"], 0)

if __name__ == "__main__":
    unittest.main()
