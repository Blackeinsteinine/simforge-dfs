import React from 'react';
import { Activity, AlertTriangle, Layers, ShieldCheck } from 'lucide-react';
import type { PlayerRule, PortfolioSummary, SimSettings } from '../types/dfs';
import { OverlapHeatmap } from './Charts';

interface Props {
  summary: PortfolioSummary;
  settings: SimSettings;
  onChangeSettings: (s: SimSettings) => void;
  rules: Record<string, PlayerRule>;
  onUpdateRule: (playerId: string, patch: Partial<PlayerRule>) => void;
  rosterSize: number;
}

export const PortfolioTab: React.FC<Props> = ({
  summary,
  settings,
  onChangeSettings,
  rules,
  onUpdateRule,
  rosterSize,
}) => {
  return (
    <div>
      {/* Mode Switch Banner */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <ShieldCheck size={15} /> Joint Portfolio Risk &amp; Diversification Engine
            </h2>
            <div className="panel-subtitle">
              Exposes &ldquo;fake diversification&rdquo; where Min Uniques still leaves 75%+ of your bankroll riding on 1–2 correlated games
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="segmented">
              <button
                type="button"
                className={settings.portfolioMode === 'JOINT_PORTFOLIO' ? 'active' : ''}
                onClick={() => onChangeSettings({ ...settings, portfolioMode: 'JOINT_PORTFOLIO' })}
              >
                Joint Diversifier (Recommended)
              </button>
              <button
                type="button"
                className={settings.portfolioMode === 'GREEDY_ROI' ? 'active' : ''}
                onClick={() => onChangeSettings({ ...settings, portfolioMode: 'GREEDY_ROI' })}
              >
                Greedy Top-ROI
              </button>
            </div>
            <span
              className={`badge mono ${
                summary.diversificationGrade.startsWith('A')
                  ? 'badge-pos'
                  : summary.diversificationGrade.startsWith('B')
                  ? 'badge-accent'
                  : 'badge-warn'
              }`}
              style={{ fontSize: 12.5, padding: '4px 9px' }}
            >
              Diversification Grade: {summary.diversificationGrade}
            </span>
          </div>
        </div>
      </div>

      {/* Portfolio KPI Strip */}
      <div className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">Portfolio Sim ROI</div>
          <div className={`kpi-value ${summary.portfolioRoi >= 0 ? 'text-pos' : 'text-danger'}`}>
            {summary.portfolioRoi >= 0 ? '+' : ''}
            {summary.portfolioRoi}%
          </div>
          <div className="kpi-meta">
            Est. Profit: {summary.expectedProfit >= 0 ? '+' : '-'}${Math.abs(summary.expectedProfit).toLocaleString()} on $
            {summary.totalCost.toLocaleString()}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Portfolio Top-1% Hit Prob</div>
          <div className="kpi-value text-pos">{summary.portfolioTop1Prob.toFixed(1)}%</div>
          <div className="kpi-meta">P(≥1 lineup hits Top 1%) · Win: {summary.portfolioWinProb.toFixed(2)}%</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">95% Bankroll VaR Drawdown</div>
          <div className={`kpi-value ${summary.bankrollVar95 > 88 ? 'text-warn' : ''}`}>-{summary.bankrollVar95}%</div>
          <div className="kpi-meta">Profitable Slates: {summary.portfolioCashProb.toFixed(1)}%</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Avg Pairwise Overlap</div>
          <div className="kpi-value">
            {summary.avgPairwiseOverlap.toFixed(2)}{' '}
            <span className="text-muted" style={{ fontSize: 13 }}>
              / {rosterSize}
            </span>
          </div>
          <div className="kpi-meta">Max Game Conc: {summary.topGameLabel} ({summary.maxGameConcentrationPct}%)</div>
        </div>
      </div>

      <div className="split-equal" style={{ marginBottom: 16 }}>
        {/* Overlap Heatmap */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">
                <Activity size={14} /> Lineup Overlap Matrix (Top {summary.overlapSample.length})
              </h3>
              <div className="panel-subtitle">Shared players between lineup pairs — red cells signal correlated wipeout risk</div>
            </div>
          </div>
          <div className="panel-body">
            <OverlapHeatmap matrix={summary.overlapSample} rosterSize={rosterSize} />
          </div>
        </div>

        {/* Game Concentration */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">
                <Layers size={14} /> Game-Environment Concentration
              </h3>
              <div className="panel-subtitle">% of your portfolio with exposure to each game</div>
            </div>
            {summary.maxGameConcentrationPct >= 85 && (
              <span className="badge badge-warn">
                <AlertTriangle size={11} /> High Game Risk
              </span>
            )}
          </div>
          <div className="panel-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {summary.gameExposure.map((g) => (
                <div key={g.gameId}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{g.label}</span>
                    <span className="mono">{g.exposurePct.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 8, background: 'var(--surface-elevated)', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, g.exposurePct)}%`,
                        height: '100%',
                        background:
                          g.exposurePct >= 85
                            ? 'var(--warning)'
                            : g.exposurePct >= 50
                            ? 'var(--accent)'
                            : 'var(--positive)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Exposure & Leverage Manager (No full rebuild needed) */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Live Portfolio Exposure &amp; Field Leverage Manager</h3>
            <div className="panel-subtitle">
              Adjust Max Exposure caps inline — portfolio updates instantly from your simulated pool without rebuilding
            </div>
          </div>
        </div>
        <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Pos</th>
                <th>Team</th>
                <th className="num">My Exposure</th>
                <th className="num">Field Own%</th>
                <th className="num">Net Leverage</th>
                <th className="num">Live Max Cap %</th>
              </tr>
            </thead>
            <tbody>
              {summary.playerExposure.slice(0, 35).map((row) => {
                const cap = rules[row.playerId]?.maxExp ?? 100;
                return (
                  <tr key={row.playerId}>
                    <td style={{ fontWeight: 600 }}>{row.name}</td>
                    <td>
                      <span className="pos-pill">{row.pos}</span>
                    </td>
                    <td>{row.team}</td>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {row.myExp.toFixed(1)}%
                    </td>
                    <td className="num">{row.fieldOwn.toFixed(1)}%</td>
                    <td className={`num ${row.leverage >= 0 ? 'text-pos' : 'text-danger'}`}>
                      {row.leverage >= 0 ? '+' : ''}
                      {row.leverage.toFixed(1)}%
                    </td>
                    <td className="num">
                      <input
                        type="number"
                        className="input input-sm"
                        min={0}
                        max={100}
                        step={5}
                        value={cap}
                        onChange={(e) =>
                          onUpdateRule(row.playerId, { maxExp: Math.max(0, Math.min(100, Number(e.target.value))) })
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
