"use client";

import { useState } from "react";
import results from "./data/model-results.json";
type Prediction = typeof results.prediction;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

function PriceChart({ sessions }: { sessions: number }) {
  const history = results.history.slice(-sessions);
  const values = history.map(row => row.close);
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((v, i) => `${i / Math.max(values.length - 1, 1) * 1000},${270 - (v - min) / (max - min || 1) * 240}`).join(" ");
  return <div className="price-chart">
    <div className="price-scale">{[max, (max + min) / 2, min].map((v, i) => <span key={i}>${v.toFixed(2)}</span>)}</div>
    <svg viewBox="0 0 1000 300" preserveAspectRatio="none" role="img" aria-label={`AAPL closing prices over ${history.length} sessions`}>
      <defs><linearGradient id="price-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ef9c59" stopOpacity=".25"/><stop offset="1" stopColor="#ef9c59" stopOpacity="0"/></linearGradient></defs>
      {[30, 150, 270].map(y => <line key={y} x1="0" x2="1000" y1={y} y2={y} stroke="#deded6" strokeDasharray="4 6"/>)}
      <polygon points={`0,300 ${points} 1000,300`} fill="url(#price-fill)"/>
      <polyline points={points} fill="none" stroke="#bb531e" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
    </svg>
    <div className="chart-dates"><span>{history[0].date}</span><span>{history.at(-1)?.date}</span></div>
  </div>;
}

export default function Home() {
  const [sessions, setSessions] = useState(120);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const last = results.history.at(-1)!;
  const selected = results.history.slice(-sessions);
  const change = last.close - selected[0].close;
  const changePercent = change / selected[0].close * 100;
  const maxImportance = Math.max(...results.featureImportance.map(item => item.importance), .001);
  async function runPrediction() {
    if (process.env.NEXT_PUBLIC_PREDICTION_SNAPSHOT === "1") {
      setError("");
      setPrediction(results.prediction);
      return;
    }
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/predict?ticker=AAPL");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Prediction could not be loaded.");
      setPrediction(data.prediction);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Connection failed. Please try again."); }
    finally { setLoading(false); }
  }
  return <main>
    <nav className="masthead" aria-label="Main navigation">
      <a className="brand" href="#overview"><span className="brand-mark">s/</span>signal<span className="brand-light">lab</span></a>
      <div className="nav-links"><a href="#overview">Overview</a><a href="#diagnostics">Model analysis</a><a href="#method">Methodology</a></div>
      <span className="edition">EQUITY RESEARCH <b>01</b></span>
    </nav>
    <div className="dataset-strip"><span><i/>Historical dataset</span><span>{results.dataset.start} — {results.dataset.end}</span><span>Random Forest / AAPL</span></div>
    <div className="workspace" id="overview">
      <section className="market-main">
        <header className="instrument"><div className="ticker-icon">A</div><div><p className="overline">Stock Market Predictor</p><h1>Apple Inc. <span>AAPL</span></h1><p className="muted">NASDAQ · Common stock · USD</p></div><span className="snapshot">Saved market snapshot<br/><b>{results.dataset.end}</b></span></header>
        <section className="chart-panel" aria-labelledby="price-heading">
          <div className="chart-toolbar"><div><p className="overline" id="price-heading">Closing price</p><div className="quote">${last.close.toFixed(2)}</div><p className={change >= 0 ? "positive" : "negative"}>{change >= 0 ? "+" : ""}{change.toFixed(2)} ({changePercent.toFixed(2)}%) <span className="muted">over selected window</span></p></div>
            <div className="range-control" aria-label="Chart time range">{[30, 60, 120].map(range => <button key={range} aria-pressed={sessions === range} onClick={() => setSessions(range)}>{range} sessions</button>)}</div>
          </div>
          <PriceChart sessions={sessions}/>
          <div className="chart-foot"><span><i/>Daily closing price</span><span>{selected.length} trading sessions</span></div>
        </section>
        <section className="model-strip" aria-label="Model evaluation">
          <div><span>Model accuracy</span><strong>{pct(results.model.accuracy)}</strong><small>Chronological holdout</small></div>
          <div><span>Baseline accuracy</span><strong>{pct(results.baseline.accuracy)}</strong><small>Tomorrow follows today</small></div>
          <div><span>F1 score</span><strong>{results.model.f1.toFixed(3)}</strong><small>Precision {results.model.precision.toFixed(3)}</small></div>
          <div><span>Train / test</span><strong>{results.split.trainSize}<em> / {results.split.testSize}</em></strong><small>Observations, no shuffle</small></div>
        </section>
      </section>
      <aside className="research-desk">
        <div className="desk-label"><span>RESEARCH DESK</span><span>↗</span></div><h2>The next<br/>session.</h2><p className="desk-intro">One ticker. One question.<br/>Will the next close move up or down?</p>
        <div className="signal-result" aria-live="polite"><span className="overline">{prediction ? "Model direction" : "Inference ready"}</span><strong className={prediction?.direction.toLowerCase()}>{prediction?.direction ?? "—"}</strong><p>{prediction ? `${pct(prediction.confidence)} model confidence` : "Load the saved model’s latest signal."}</p>
          {prediction && <><div className="probability"><i style={{ width: pct(prediction.upProbability) }}/></div><small>{pct(prediction.upProbability)} probability of UP · as of {prediction.asOf}</small></>}
        </div>
        <button className="run-button" onClick={runPrediction} disabled={loading}>{loading ? "Loading signal…" : prediction ? "Refresh prediction" : "Run prediction"}<span>↗</span></button>{error && <p className="error" role="alert">{error}</p>}
        <dl className="model-facts"><div><dt>Instrument</dt><dd>AAPL</dd></div><div><dt>Forecast horizon</dt><dd>Next close</dd></div><div><dt>Estimator</dt><dd>Random Forest</dd></div><div><dt>Validation</dt><dd>Time ordered</dd></div></dl>
        <a className="desk-link" href="#method">Read the research notes <span>↓</span></a>
      </aside>
    </div>
    <section className="analysis-section" id="diagnostics">
      <div className="section-title"><p className="overline">Behind the signal</p><h2>Model diagnostics<span> / 02</span></h2></div>
      <div className="analysis-grid">
        <article className="importance"><h3>What the model uses</h3><p className="muted">Relative contribution across the forest.</p><div className="bars">{results.featureImportance.slice(0, 8).map((item, index) => <div className="bar" key={item.feature}><span className="bar-index">0{index + 1}</span><div><div className="bar-label"><span>{item.feature.replaceAll("_", " ")}</span><b>{item.importance.toFixed(3)}</b></div><div className="bar-track"><i style={{width: `${item.importance / maxImportance * 100}%`}}/></div></div></div>)}</div></article>
        <article className="matrix-panel"><h3>Prediction vs. reality</h3><p className="muted">Confusion matrix · test observations</p><div className="matrix"><span/><span>Predicted ↓</span><span>Predicted ↑</span><span>Actual ↓</span><b>{results.model.confusionMatrix[0][0]}</b><b>{results.model.confusionMatrix[0][1]}</b><span>Actual ↑</span><b>{results.model.confusionMatrix[1][0]}</b><b>{results.model.confusionMatrix[1][1]}</b></div><p className="matrix-note">Recall {results.model.recall.toFixed(3)}<br/>Test period {results.split.testStart} — {results.split.testEnd}</p></article>
      </div>
      <article className="monitor"><div className="monitor-heading"><h3>Recent trading sessions</h3><span className="overline">Feature monitor</span></div><div className="table-wrap"><table><thead><tr><th>Session</th><th>Close / USD</th><th>Daily return</th><th>RSI</th><th>Volatility</th></tr></thead><tbody>{results.recent.slice(-7).reverse().map(row => <tr key={row.date}><td>{row.date}</td><td>${row.close.toFixed(2)}</td><td className={row.dailyReturn >= 0 ? "positive" : "negative"}>{row.dailyReturn}%</td><td>{row.rsi}</td><td>{row.volatility}%</td></tr>)}</tbody></table></div></article>
    </section>
    <section className="research-notes" id="method"><div><p className="overline">Research notes / 03</p><h2>Keep time<br/>on your side.</h2></div><div><h3>Every feature stops at today’s close.</h3><p>The target compares each close with the next trading session. Lagged returns, moving-average distance, volatility, RSI, volume change, prior close, and intraday range use only data available at or before the current close.</p><p>Training: {results.split.trainStart} — {results.split.trainEnd}. Testing: {results.split.testStart} — {results.split.testEnd}. The timeline is never shuffled.</p><a href={results.dataset.sourceUrl} target="_blank" rel="noreferrer">Source: {results.dataset.source} ↗</a><span className="source-note">{results.dataset.rows} observations · {results.dataset.start} — {results.dataset.end}</span></div></section>
    <footer><a className="brand" href="#overview">signal<span className="brand-light">lab</span></a><span>Stock direction, examined.</span><a href="https://github.com/jdbartlett929/stock-market-predictor" target="_blank" rel="noreferrer">View repository ↗</a></footer>
  </main>;
}
