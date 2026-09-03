"""Leakage-safe feature engineering for next-session direction classification."""
from __future__ import annotations

import numpy as np
import pandas as pd

FEATURES = [
    "daily_return", "return_5", "return_10", "price_to_sma_5",
    "price_to_sma_10", "price_to_sma_20", "volatility_10",
    "volume_pct_change", "rsi_14", "high_low_range", "previous_close",
    "lag_return_1", "lag_return_2", "lag_return_3",
]


def engineer_features(raw: pd.DataFrame) -> pd.DataFrame:
    """Build predictors using only information available by each row's close."""
    frame = raw.sort_values("Date").copy()
    close = frame["Close"]
    returns = close.pct_change(fill_method=None)
    frame["daily_return"] = returns
    frame["return_5"] = close.pct_change(5, fill_method=None)
    frame["return_10"] = close.pct_change(10, fill_method=None)
    for window in (5, 10, 20):
        sma = close.rolling(window).mean()
        frame[f"sma_{window}"] = sma
        frame[f"price_to_sma_{window}"] = close / sma - 1
    frame["volatility_10"] = returns.rolling(10).std()
    frame["volume_pct_change"] = frame["Volume"].pct_change(fill_method=None)
    delta = close.diff()
    gain = delta.clip(lower=0).rolling(14).mean()
    loss = -delta.clip(upper=0).rolling(14).mean()
    rs = gain / loss.replace(0, np.nan)
    frame["rsi_14"] = 100 - (100 / (1 + rs))
    frame["high_low_range"] = (frame["High"] - frame["Low"]) / close
    frame["previous_close"] = close.shift(1)
    frame["lag_return_1"] = returns.shift(1)
    frame["lag_return_2"] = returns.shift(2)
    frame["lag_return_3"] = returns.shift(3)
    next_close = close.shift(-1)
    frame["target"] = (next_close > close).astype(int)
    frame.loc[next_close.isna(), "target"] = np.nan
    return frame.dropna(subset=FEATURES + ["target"]).reset_index(drop=True)
