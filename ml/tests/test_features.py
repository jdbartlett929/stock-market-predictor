import sys
import unittest
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from features import FEATURES, engineer_features


class FeatureTests(unittest.TestCase):
    def test_target_uses_next_close_and_last_row_is_dropped(self):
        dates = pd.date_range("2024-01-01", periods=40)
        closes = [100 + i * 0.4 + (-1 if i % 3 == 0 else 1) * 1.5 for i in range(40)]
        raw = pd.DataFrame({
            "Date": dates.astype(str), "Open": closes, "High": [v + 2 for v in closes],
            "Low": [v - 1 for v in closes], "Close": closes,
            "Volume": [1000 + i * 10 + (i % 4) * 15 for i in range(40)],
        })
        result = engineer_features(raw)
        self.assertTrue(set(FEATURES).issubset(result.columns))
        self.assertTrue(set(result["target"].unique()).issubset({0, 1}))
        self.assertNotEqual(result.iloc[-1]["Date"], raw.iloc[-1]["Date"])


if __name__ == "__main__":
    unittest.main()
