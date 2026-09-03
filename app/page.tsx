"use client";

import { useMemo, useState } from "react";
import results from "./data/model-results.json";

type Prediction = typeof results.prediction;

function pct(value: number) { return `${(value * 100).toFixed(1)}%`; }

function PriceChart() {
  const values = results.history.map((d) => d.close);
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${92 - ((v - min) / (max - min)) * 78}`).join(" ");
  return (
    <div className="chart-shell">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="AAPL closing price history">
        <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#65f5c5" stopOpacity=".42"/><stop offset="1" stopColor="#65f5c5" stopOpacity="0"/></linearGradient></defs>
        <polygon points={`0,100 ${points} 100,100`} fill="url(#area)"/>
        <polyline points={points} fill="none" stroke="#65f5c5" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="chart-legend"><span>{results.history[0].date}</span><strong>${values.at(-1)?.toFixed(2)}</strong><span>{results.history.at(-1)?.date}</span></div>
    </div>
  );
}

export default function Home() {
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const maxImportance = useMemo(() => results.featureImportance[0].importance, []);

  async function runPrediction() {
    setLoading(true); setError("");
    const response = await fetch("/api/predict?ticker=AAPL");
    const data = await response.json();
    if (!response.ok) setError(data.error); else setPrediction(data.prediction);
    setLoading(false);
  }

  return (
    <main>
      <nav><div className="brand"><span className="pulse"/>SIGNAL LAB</div><div className="nav-meta">MODEL RF-01 · RESEARCH MODE</div></nav>
      <section className="hero">
        <div><p className="eyebrow">MARKET DIRECTION / AAPL</p><h1>Evidence before<br/><em>prediction.</em></h1><p className="lede">A time-aware machine learning experiment that asks one focused question: will the next close finish up or down?</p></div>
        <div className="prediction-panel">
          <div className="panel-top"><select aria-label="Ticker"><option>AAPL · Apple Inc.</option></select><span>DATA THROUGH {results.dataset.end}</span></div>
          {prediction ? <div className={`signal ${prediction.direction.toLowerCase()}`}><small>NEXT SESSION SIGNAL</small><strong>{prediction.direction}</strong><p>{pct(prediction.confidence)} model confidence · {pct(prediction.upProbability)} probability of UP</p><span>As of {prediction.asOf}</span></div> : <div className="signal idle"><small>READY FOR INFERENCE</small><strong>—</strong><p>Run the saved Random Forest against the latest feature vector.</p></div>}
          <button onClick={runPrediction} disabled={loading}>{loading ? "RUNNING…" : "RUN PREDICTION"}</button>{error && <p className="error">{error}</p>}
        </div>
      </section>

      <section className="grid metrics">
        <article><span>MODEL ACCURACY</span><strong>{pct(results.model.accuracy)}</strong><small>Random Forest · chronological test</small></article>
        <article><span>BASELINE ACCURACY</span><strong>{pct(results.baseline.accuracy)}</strong><small>Tomorrow follows today</small></article>
        <article><span>TRAIN / TEST</span><strong>{results.split.trainSize} / {results.split.testSize}</strong><small>observations · no shuffle</small></article>
        <article><span>F1 SCORE</span><strong>{results.model.f1.toFixed(3)}</strong><small>P {results.model.precision.toFixed(3)} · R {results.model.recall.toFixed(3)}</small></article>
      </section>

      <section className="two-col">
        <article className="card wide"><header><div><p className="eyebrow">PRICE HISTORY</p><h2>AAPL closing price</h2></div><span className="badge">120 SESSIONS</span></header><PriceChart/></article>
        <article className="card"><header><div><p className="eyebrow">MODEL INTERPRETABILITY</p><h2>Feature importance</h2></div></header><div className="bars">{results.featureImportance.slice(0,8).map(item => <div className="bar" key={item.feature}><div><span>{item.feature.replaceAll("_", " ")}</span><b>{item.importance.toFixed(3)}</b></div><i style={{width:`${(item.importance/maxImportance)*100}%`}}/></div>)}</div></article>
      </section>

      <section className="two-col">
        <article className="card"><header><div><p className="eyebrow">RECENT INDICATORS</p><h2>Feature monitor</h2></div></header><div className="table-wrap"><table><thead><tr><th>Date</th><th>Close</th><th>Return</th><th>RSI</th><th>Vol.</th></tr></thead><tbody>{results.recent.slice(-7).reverse().map(row=><tr key={row.date}><td>{row.date.slice(5)}</td><td>${row.close}</td><td className={row.dailyReturn>=0?"positive":"negative"}>{row.dailyReturn}%</td><td>{row.rsi}</td><td>{row.volatility}%</td></tr>)}</tbody></table></div></article>
        <article className="card"><header><div><p className="eyebrow">EVALUATION</p><h2>Confusion matrix</h2></div><span className="badge">TEST SET</span></header><div className="matrix"><div/><span>Pred ↓</span><span>Pred ↑</span><b>Actual ↓</b><strong>{results.model.confusionMatrix[0][0]}</strong><strong>{results.model.confusionMatrix[0][1]}</strong><b>Actual ↑</b><strong>{results.model.confusionMatrix[1][0]}</strong><strong>{results.model.confusionMatrix[1][1]}</strong></div><p className="fine">Training: {results.split.trainStart} → {results.split.trainEnd}<br/>Testing: {results.split.testStart} → {results.split.testEnd}</p></article>
      </section>

      <section className="method"><p className="eyebrow">METHODOLOGY</p><h2>No shuffled timelines. No tomorrow leaking into yesterday.</h2><div className="method-grid"><p>The target compares each close with the next trading session. Every feature uses data available at or before the current close.</p><p>Signals include lagged returns, moving-average distance, rolling volatility, RSI, volume change, prior close, and intraday range.</p><p>Data source: <a href={results.dataset.sourceUrl} target="_blank" rel="noreferrer">{results.dataset.source}</a> · {results.dataset.rows} rows, {results.dataset.start}–{results.dataset.end}.</p></div></section>
    </main>
  );
}
