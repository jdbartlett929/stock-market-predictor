"""Train, evaluate, and export the reproducible AAPL model artifact."""
from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support

from features import FEATURES, engineer_features

ROOT = Path(__file__).resolve().parents[1]


def metric_block(y_true, y_pred):
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average="binary", zero_division=0
    )
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "f1": round(float(f1), 4),
        "confusionMatrix": confusion_matrix(y_true, y_pred, labels=[0, 1]).tolist(),
    }


def main():
    raw = pd.read_csv(ROOT / "data" / "aapl.csv").rename(columns={
        "AAPL.Open": "Open", "AAPL.High": "High", "AAPL.Low": "Low",
        "AAPL.Close": "Close", "AAPL.Volume": "Volume",
    })
    frame = engineer_features(raw[["Date", "Open", "High", "Low", "Close", "Volume"]])
    split = int(len(frame) * 0.80)
    train, test = frame.iloc[:split], frame.iloc[split:]
    model = RandomForestClassifier(
        n_estimators=400, max_depth=8, min_samples_leaf=5,
        class_weight="balanced", random_state=42, n_jobs=-1,
    )
    model.fit(train[FEATURES], train["target"].astype(int))
    prediction = model.predict(test[FEATURES])
    baseline_prediction = (test["daily_return"] > 0).astype(int)
    latest = frame.iloc[-1]
    probability = model.predict_proba(latest[FEATURES].to_frame().T)[0]
    up_probability = float(probability[list(model.classes_).index(1)])
    importances = sorted(
        ({"feature": name, "importance": round(float(value), 4)}
         for name, value in zip(FEATURES, model.feature_importances_)),
        key=lambda item: item["importance"], reverse=True,
    )
    history = raw.tail(120)
    indicators = frame.tail(12)
    payload = {
        "ticker": "AAPL",
        "generatedAt": pd.Timestamp.now(tz="UTC").isoformat(),
        "dataset": {
            "source": "Plotly public datasets: finance-charts-apple.csv",
            "sourceUrl": "https://github.com/plotly/datasets/blob/master/finance-charts-apple.csv",
            "upstream": "Historical Apple OHLCV market data",
            "start": str(raw["Date"].min()), "end": str(raw["Date"].max()),
            "rows": int(len(raw)),
        },
        "split": {
            "strategy": "Chronological 80/20 split; no shuffle",
            "trainSize": int(len(train)), "testSize": int(len(test)),
            "trainStart": str(train["Date"].iloc[0]), "trainEnd": str(train["Date"].iloc[-1]),
            "testStart": str(test["Date"].iloc[0]), "testEnd": str(test["Date"].iloc[-1]),
        },
        "model": metric_block(test["target"].astype(int), prediction),
        "baseline": {
            **metric_block(test["target"].astype(int), baseline_prediction),
            "name": "Tomorrow follows today's direction",
        },
        "prediction": {
            "direction": "UP" if up_probability >= 0.5 else "DOWN",
            "upProbability": round(up_probability, 4),
            "confidence": round(max(up_probability, 1 - up_probability), 4),
            "asOf": str(latest["Date"]),
        },
        "featureImportance": importances,
        "history": [{"date": str(r.Date), "close": round(float(r.Close), 2), "volume": int(r.Volume)}
                    for r in history.itertuples()],
        "recent": [{
            "date": str(r.Date), "close": round(float(r.Close), 2),
            "dailyReturn": round(float(r.daily_return) * 100, 2),
            "sma5": round(float(r.sma_5), 2), "sma20": round(float(r.sma_20), 2),
            "rsi": round(float(r.rsi_14), 1), "volatility": round(float(r.volatility_10) * 100, 2),
        } for r in indicators.itertuples()],
    }
    out = ROOT / "app" / "data" / "model-results.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps({"model": payload["model"], "baseline": payload["baseline"], "split": payload["split"]}, indent=2))


if __name__ == "__main__":
    main()
