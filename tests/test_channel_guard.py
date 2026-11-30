import unittest
from yilab.combat import Combat,Target,Policy
from yilab.mechanics import YiState

class ChannelGuardTest(unittest.TestCase):
    def make(self):
        c=Combat(YiState(100,40),{"a":Target(1000)},Policy(extended_yi=True))
        c.cast("W"); c.advance(700)
        return c
    def test_bad_tick_counter(self):
        c=self.make(); c.yi.w_ticks=0
        with self.assertRaises(ValueError): c.advance(1000)
        self.assertEqual(c.yi.now,700)
    def test_bad_channel_end(self):
        c=self.make(); c.yi.w_until=3000
        with self.assertRaises(ValueError): c.advance(1000)
        self.assertEqual(c.yi.now,700)
    def test_pause_requires_channel(self):
        c=self.make(); c.interrupt_w(); c.yi.w_pause_effects=True
        with self.assertRaises(ValueError): c.advance(1000)
    def test_valid_channel_resume(self):
        c=self.make(); c.advance(4000); c.advance(5000)
        self.assertFalse(c.yi.channeling)
        self.assertEqual(c.yi.now,5000)
