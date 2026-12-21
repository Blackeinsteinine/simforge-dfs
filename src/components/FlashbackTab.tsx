import React from 'react';
import { Award, Dices, RefreshCw, TrendingUp } from 'lucide-react';
import type { FlashbackResult, Site } from '../types/dfs';

interface Props {
  site: Site;
  flashback: FlashbackResult | null;
  onRunFlashback: (nextSeed?: number) => void;
}

export const FlashbackTab: React.FC<Props> = ({ site, flashback, onRunFlashback }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Award size={15} /> Universal Post-Slate Contest Flashback ({site === 'DK' ? 'DraftKings' : 'FanDuel'})
            </h2>
            <div className="panel-subtitle">
              Works on BOTH DraftKings &amp; FanDuel — separates repeatable pre-lock process from single-slate GPP variance
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              id="run-flashback-btn"
              className="btn btn-primary"
              onClick={() => onRunFlashback(Math.floor(Math.random() * 9000) + 100)}
            >
              <Dices size={14} /> {flashback ? 'Simulate Another Realized Slate' : 'Run Post-Slate Flashback'}
            </button>
          </div>
        </div>
      </div>

      {flashback && (
        <>
          <div className="kpi-strip" style={{ marginBottom: 0 }}>
            <div className="kpi-card">
              <div className="kpi-label">Process Grade (Skill)</div>
              <div
                className={`kpi-value ${
                  flashback.processGrade.startsWith('A')
                    ? 'text-pos'
                    : flashback.processGrade.startsWith('B')
                    ? ''
                    : 'text-warn'
                }`}
              >
                {flashback.processGrade}{' '}
                <span className="text-muted" style={{ fontSize: 13 }}>
                  ({flashback.processScore}/100)
                </span>
              </div>
              <div className="kpi-meta">Independent of single-slate runout</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Pre-Lock Expected ROI</div>
              <div className={`kpi-value ${flashback.portfolioPreExpectedRoi >= 0 ? 'text-pos' : 'text-danger'}`}>
                {flashback.portfolioPreExpectedRoi >= 0 ? '+' : ''}
                {flashback.portfolioPreExpectedRoi}%
              </div>
              <div className="kpi-meta">True long-term process expectation</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Realized Actual ROI</div>
              <div className={`kpi-value ${flashback.portfolioActualRoi >= 0 ? 'text-pos' : 'text-danger'}`}>
                {flashback.portfolioActualRoi >= 0 ? '+' : ''}
                {flashback.portfolioActualRoi}%
              </div>
              <div className="kpi-meta">
                Luck Delta: {flashback.luckDelta >= 0 ? '+' : ''}
                {flashback.luckDelta}% variance
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Your Best vs Winning Score</div>
              <div className="kpi-value">
                {flashback.userBestLineup.actualScore}{' '}
                <span className="text-muted" style={{ fontSize: 13 }}>
                  / {flashback.winningScoreActual}
                </span>
              </div>
              <div className="kpi-meta">
                {(() => {
                  const p = flashback.userBestLineup.percentile;
                  const r = Math.floor(p);
                  const mod100 = r % 100;
                  const suf =
                    mod100 >= 11 && mod100 <= 13
                      ? 'th'
                      : r % 10 === 1
                      ? 'st'
                      : r % 10 === 2
                      ? 'nd'
                      : r % 10 === 3
                      ? 'rd'
                      : 'th';
                  return `${p}${suf} pct`;
                })()}{' '}
                · Cash Line: {flashback.cashLineActual}
              </div>
            </div>
          </div>

          {/* Diagnostics */}
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <TrendingUp size={15} /> Skill vs. Luck Process Diagnostics
              </h3>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onRunFlashback(flashback.slateSeed + 17)}
              >
                <RefreshCw size={12} /> Re-Roll Variance
              </button>
            </div>
            <div className="panel-body">
              <div className="diag-list">
                {flashback.diagnostics.map((d, i) => (
                  <div key={i} className={`diag-item ${d.type}`}>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>{d.title}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{d.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side-by-Side: Your Best Lineup vs Slate Optimal */}
          <div className="split-equal">
            <div className="panel">
              <div className="panel-header">
                <h3 className="panel-title">
                  Your Top Performing Lineup ({flashback.userBestLineup.id})
                </h3>
                <span className="badge badge-accent mono">
                  {flashback.userBestLineup.actualScore} pts · Won ${flashback.userBestLineup.actualPayout}
                </span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Slot</th>
                      <th>Player</th>
                      <th className="num">Pre-Lock Proj</th>
                      <th className="num">Actual</th>
                      <th className="num">Diff</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flashback.userBestLineup.players.map((p, idx) => {
                      const diff = Number((p.actual - p.proj).toFixed(1));
                      return (
                        <tr key={idx}>
                          <td>
                            <span className="pos-pill">{p.pos}</span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {p.name} <span className="text-muted">({p.team})</span>
                          </td>
                          <td className="num">{p.proj.toFixed(1)}</td>
                          <td className="num" style={{ fontWeight: 700 }}>
                            {p.actual.toFixed(1)}
                          </td>
                          <td className={`num ${diff >= 0 ? 'text-pos' : 'text-danger'}`}>
                            {diff >= 0 ? '+' : ''}
                            {diff.toFixed(1)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3 className="panel-title">Realized Slate Optimal Lineup</h3>
                <span className="badge badge-pos mono">
                  {flashback.optimalLineup.totalActual} pts · ${flashback.optimalLineup.totalSalary.toLocaleString()}
                </span>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Slot</th>
                      <th>Player</th>
                      <th className="num">Own%</th>
                      <th className="num">Salary</th>
                      <th className="num">Actual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flashback.optimalLineup.players.map((p, idx) => (
                      <tr key={idx}>
                        <td>
                          <span className="pos-pill">{p.pos}</span>
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          {p.name} <span className="text-muted">({p.team})</span>
                        </td>
                        <td className="num">{p.own.toFixed(1)}%</td>
                        <td className="num">${p.salary.toLocaleString()}</td>
                        <td className="num text-pos" style={{ fontWeight: 700 }}>
                          {p.actual.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
