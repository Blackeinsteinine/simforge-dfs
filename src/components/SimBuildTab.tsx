import React, { useMemo, useState } from 'react';
import { Download, Eye, Play, ShieldAlert, Sliders } from 'lucide-react';
import { CONTEST_PRESETS } from '../engine/math';
import type { ContestConfig, SimRunResult, SimSettings, SimulatedLineup, Sport } from '../types/dfs';
import { EvAttributionBar, PayoutCurveChart, ScoreHistogram } from './Charts';

interface Props {
  sport: Sport;
  contest: ContestConfig;
  onChangeContest: (c: ContestConfig) => void;
  settings: SimSettings;
  onChangeSettings: (s: SimSettings) => void;
  simResult: SimRunResult;
  selectedLineups: SimulatedLineup[];
  sortBy: 'simRoi' | 'saberScore' | 'top1Pct' | 'cashPct' | 'projSum';
  onChangeSortBy: (k: 'simRoi' | 'saberScore' | 'top1Pct' | 'cashPct' | 'projSum') => void;
  onRunSim: () => void;
  onExportCSV: () => void;
  isRunning: boolean;
}

export const SimBuildTab: React.FC<Props> = ({
  sport,
  contest,
  onChangeContest,
  settings,
  onChangeSettings,
  simResult,
  selectedLineups,
  sortBy,
  onChangeSortBy,
  onRunSim,
  onExportCSV,
  isRunning,
}) => {
  const [viewMode, setViewMode] = useState<'SELECTED' | 'POOL'>('SELECTED');
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  const displayed = useMemo(() => {
    const base = viewMode === 'SELECTED' ? selectedLineups : simResult.pool;
    return [...base].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [viewMode, selectedLineups, simResult.pool, sortBy]);

  const inspected = useMemo(() => {
    if (inspectedId) {
      const found = simResult.pool.find((l) => l.id === inspectedId);
      if (found) return found;
    }
    return displayed[0] ?? simResult.pool[0] ?? null;
  }, [inspectedId, displayed, simResult.pool]);

  const selectedIds = useMemo(() => new Set(selectedLineups.map((l) => l.id)), [selectedLineups]);

  const avgRoi = selectedLineups.length
    ? (selectedLineups.reduce((a, b) => a + b.simRoi, 0) / selectedLineups.length).toFixed(1)
    : '0.0';
  const avgDupes = selectedLineups.length
    ? (selectedLineups.reduce((a, b) => a + b.estDupes, 0) / selectedLineups.length).toFixed(2)
    : '0.00';

  return (
    <div className="split-2col">
      {/* Left Control Rail: Contest Payout Designer + SaberSim Sliders + Instant Anti-Dupe Portfolio */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <Sliders size={14} /> Contest Payout Designer
            </h3>
          </div>
          <div className="panel-body">
            <div style={{ marginBottom: 10 }}>
              <label className="slider-label" style={{ display: 'block', marginBottom: 4, fontSize: 11.5 }}>
                Contest Structure Preset
              </label>
              <select
                className="select"
                style={{ width: '100%' }}
                value={contest.preset}
                onChange={(e) => {
                  const preset = e.target.value as ContestConfig['preset'];
                  onChangeContest({ ...CONTEST_PRESETS[preset] });
                }}
              >
                <option value="MILLY">Milly Maker (50K • Ultra Top-Heavy)</option>
                <option value="MINI_MAX">Mini-Max (10K • 20-Max GPP)</option>
                <option value="THREE_MAX">Single Entry / 3-Max (1.5K)</option>
                <option value="CASH_DU">Double-Up / 50-50 Cash</option>
                <option value="CUSTOM">Custom Payout Curve</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              <div>
                <label className="slider-label" style={{ fontSize: 11, display: 'block', marginBottom: 3 }}>
                  Field Size
                </label>
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%' }}
                  min={20}
                  max={250000}
                  step={500}
                  value={contest.fieldSize}
                  onChange={(e) =>
                    onChangeContest({ ...contest, preset: 'CUSTOM', fieldSize: Math.max(20, Number(e.target.value)) })
                  }
                />
              </div>
              <div>
                <label className="slider-label" style={{ fontSize: 11, display: 'block', marginBottom: 3 }}>
                  Entry Fee ($)
                </label>
                <input
                  type="number"
                  className="input"
                  style={{ width: '100%' }}
                  min={1}
                  max={5000}
                  value={contest.entryFee}
                  onChange={(e) =>
                    onChangeContest({ ...contest, preset: 'CUSTOM', entryFee: Math.max(1, Number(e.target.value)) })
                  }
                />
              </div>
            </div>

            <div className="slider-field">
              <div className="slider-top">
                <span className="slider-label">Top-Heavy Payout Skew</span>
                <span className="slider-val">{contest.topHeavySkew}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={contest.topHeavySkew}
                onChange={(e) =>
                  onChangeContest({ ...contest, preset: 'CUSTOM', topHeavySkew: Number(e.target.value) })
                }
              />
            </div>

            <PayoutCurveChart contest={contest} />
          </div>
        </div>

        {/* SaberSim Game-Sim Sliders + Stokastic Contest Sim Depth */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Game-Sim &amp; Builder Sliders</h3>
            <span className="badge badge-accent mono">{simResult.durationMs}ms</span>
          </div>
          <div className="panel-body">
            <div className="slider-field">
              <div className="slider-top">
                <span className="slider-label">Correlation Slider (SaberSim)</span>
                <span className="slider-val">{settings.correlationWeight} / 10</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={settings.correlationWeight}
                onChange={(e) => onChangeSettings({ ...settings, correlationWeight: Number(e.target.value) })}
              />
            </div>

            <div className="slider-field">
              <div className="slider-top">
                <span className="slider-label">Sim Diversity (Bucket Variance)</span>
                <span className="slider-val">{settings.simDiversity} / 10</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={settings.simDiversity}
                onChange={(e) => onChangeSettings({ ...settings, simDiversity: Number(e.target.value) })}
              />
            </div>

            <div className="slider-field">
              <div className="slider-top">
                <span className="slider-label">Ownership Fade (Leverage)</span>
                <span className="slider-val">{settings.ownershipFade} / 10</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={settings.ownershipFade}
                onChange={(e) => onChangeSettings({ ...settings, ownershipFade: Number(e.target.value) })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              <div>
                <label className="slider-label" style={{ fontSize: 11, display: 'block', marginBottom: 3 }}>
                  Monte Carlo Sims
                </label>
                <select
                  className="select"
                  style={{ width: '100%' }}
                  value={settings.simCount}
                  onChange={(e) => onChangeSettings({ ...settings, simCount: Number(e.target.value) })}
                >
                  <option value={2000}>2,000 Sims</option>
                  <option value={5000}>5,000 Sims</option>
                  <option value={10000}>10,000 Sims</option>
                </select>
              </div>
              <div>
                <label className="slider-label" style={{ fontSize: 11, display: 'block', marginBottom: 3 }}>
                  Stack Rule
                </label>
                <select
                  className="select"
                  style={{ width: '100%' }}
                  value={settings.stackRule}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, stackRule: e.target.value as SimSettings['stackRule'] })
                  }
                >
                  <option value="AUTO">Auto Correlated</option>
                  {(sport === 'NFL' || sport === 'NFL_SD') && (
                    <>
                      <option value="QB_2_BRINGBACK">QB + 2 + Bring-Back</option>
                      <option value="QB_1_BRINGBACK">QB + 1 + Bring-Back</option>
                    </>
                  )}
                  {sport === 'NBA' && (
                    <>
                      <option value="QB_2_BRINGBACK">Pace Game Stack (3+)</option>
                      <option value="QB_1_BRINGBACK">Mini Game Stack (2)</option>
                    </>
                  )}
                  {sport === 'MLB' && <option value="TEAM_4_STACK">4-Man Bat Stack</option>}
                  <option value="NONE">Unrestricted</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              id="run-sim-btn"
              className="btn btn-primary"
              style={{ width: '100%', padding: '9px 14px' }}
              onClick={onRunSim}
              disabled={isRunning}
            >
              <Play size={14} /> {isRunning ? 'Simulating Contest...' : 'Run Correlated Contest Sim'}
            </button>
          </div>
        </div>

        {/* Instant Post-Build Filter & Anti-Dupe Controls (Zero rebuild required) */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <ShieldAlert size={14} /> Instant Post-Build &amp; Anti-Dupe
            </h3>
            <span className="badge badge-pos">Live</span>
          </div>
          <div className="panel-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
              <div>
                <label className="slider-label" style={{ fontSize: 11, display: 'block', marginBottom: 3 }}>
                  Lineups to Enter
                </label>
                <select
                  className="select"
                  style={{ width: '100%' }}
                  value={settings.targetLineups}
                  onChange={(e) => onChangeSettings({ ...settings, targetLineups: Number(e.target.value) })}
                >
                  <option value={1}>1 (Single Entry)</option>
                  <option value={3}>3 (3-Max)</option>
                  <option value={10}>10 Lineups</option>
                  <option value={20}>20 (Mini-Max)</option>
                  <option value={50}>50 Lineups</option>
                  <option value={150}>150 (MME Max)</option>
                </select>
              </div>
              <div>
                <label className="slider-label" style={{ fontSize: 11, display: 'block', marginBottom: 3 }}>
                  Portfolio Mode
                </label>
                <select
                  className="select"
                  style={{ width: '100%' }}
                  value={settings.portfolioMode}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      portfolioMode: e.target.value as SimSettings['portfolioMode'],
                    })
                  }
                >
                  <option value="JOINT_PORTFOLIO">Joint Diversifier</option>
                  <option value="GREEDY_ROI">Greedy Top ROI</option>
                </select>
              </div>
            </div>

            <div className="slider-field">
              <div className="slider-top">
                <span className="slider-label">Max Est. Dupes (Anti-Dupe Cap)</span>
                <span className="slider-val">≤ {settings.maxEstDupes}</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={25}
                step={0.5}
                value={settings.maxEstDupes}
                onChange={(e) => onChangeSettings({ ...settings, maxEstDupes: Number(e.target.value) })}
              />
            </div>

            <div className="slider-field" style={{ marginBottom: 6 }}>
              <div className="slider-top">
                <span className="slider-label">Min Unique Players</span>
                <span className="slider-val">{settings.minUniques}</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={settings.minUniques}
                onChange={(e) => onChangeSettings({ ...settings, minUniques: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right Workspace: Lineups Table + Glass-Box Lineup X-Ray */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="kpi-strip" style={{ marginBottom: 0 }}>
          <div className="kpi-card">
            <div className="kpi-label">Selected Avg Sim ROI</div>
            <div className={`kpi-value ${Number(avgRoi) >= 0 ? 'text-pos' : 'text-danger'}`}>
              {Number(avgRoi) >= 0 ? '+' : ''}
              {avgRoi}%
            </div>
            <div className="kpi-meta">Dupe-split adjusted EV</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Avg Est. Dupes</div>
            <div className={`kpi-value ${Number(avgDupes) > 4 ? 'text-warn' : 'text-pos'}`}>{avgDupes}</div>
            <div className="kpi-meta">In {contest.fieldSize.toLocaleString()}-entry field</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Sim Cash / 1st Line</div>
            <div className="kpi-value">
              {simResult.cashLineAvg} <span className="text-muted" style={{ fontSize: 13 }}>/ {simResult.firstPlaceLineAvg}</span>
            </div>
            <div className="kpi-meta">{simResult.simCount.toLocaleString()} correlated slates</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Selected / Pool</div>
            <div className="kpi-value">
              {selectedLineups.length} <span className="text-muted" style={{ fontSize: 13 }}>/ {simResult.pool.length}</span>
            </div>
            <div className="kpi-meta">{settings.portfolioMode === 'JOINT_PORTFOLIO' ? 'Joint Diversified' : 'Greedy Sorted'}</div>
          </div>
        </div>

        {/* Glass-Box Lineup X-Ray Panel (Solves Black-Box Complaint #3) */}
        {inspected && (
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">
                  <Eye size={15} /> Glass-Box Lineup X-Ray — {inspected.id}
                  <span className="badge badge-accent">{inspected.stackLabel}</span>
                </h3>
                <div className="panel-subtitle">
                  Full score tail distribution, EV attribution, pairwise correlations, and plain-English edge diagnostics
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span className={`badge ${inspected.simRoi >= 0 ? 'badge-pos' : 'badge-danger'} mono`}>
                  ROI {inspected.simRoi >= 0 ? '+' : ''}
                  {inspected.simRoi}%
                </span>
                <span className="badge badge-neutral mono">Abs SaberScore {inspected.saberScore}</span>
              </div>
            </div>
            <div className="panel-body">
              <div className="split-equal" style={{ marginBottom: 14 }}>
                <div>
                  <ScoreHistogram lineup={inspected} />
                  <div style={{ marginTop: 10 }}>
                    <EvAttributionBar breakdown={inspected.evBreakdown} />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="diag-list">
                    {inspected.diagnostics.map((d, i) => (
                      <div key={i} className={`diag-item ${d.includes('Warning') || d.includes('Negative') ? 'warn' : 'good'}`}>
                        {d}
                      </div>
                    ))}
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
                      Strongest Internal Correlations (Pearson r)
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {[...inspected.pairwiseCorrs]
                        .sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
                        .slice(0, 8)
                        .map((pc, idx) => (
                          <span
                            key={idx}
                            className={`badge mono ${
                              pc.r >= 0.2 ? 'badge-pos' : pc.r <= -0.1 ? 'badge-danger' : 'badge-neutral'
                            }`}
                          >
                            {pc.p1}↔{pc.p2}: {pc.r >= 0 ? '+' : ''}
                            {pc.r.toFixed(2)}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="slot-grid">
                {inspected.slots.map((s, idx) => (
                  <div key={idx} className="slot-item">
                    <div className="slot-item-top">
                      <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {s.slot}
                      </span>
                      <span>
                        {s.player.team} vs {s.player.opp}
                      </span>
                    </div>
                    <div className="slot-item-name">{s.player.name}</div>
                    <div className="slot-item-stats">
                      <span>${s.salary.toLocaleString()}</span>
                      <span>{s.blendedProj.toFixed(1)} pt</span>
                      <span>{s.effectiveOwn.toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Lineups Pool / Selected Table */}
        <div className="panel">
          <div className="panel-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="segmented">
                <button
                  type="button"
                  className={viewMode === 'SELECTED' ? 'active' : ''}
                  onClick={() => setViewMode('SELECTED')}
                >
                  Selected Portfolio ({selectedLineups.length})
                </button>
                <button
                  type="button"
                  className={viewMode === 'POOL' ? 'active' : ''}
                  onClick={() => setViewMode('POOL')}
                >
                  Full Pool ({simResult.pool.length})
                </button>
              </div>
              <select
                className="select"
                value={sortBy}
                onChange={(e) => onChangeSortBy(e.target.value as typeof sortBy)}
              >
                <option value="simRoi">Sort: Sim ROI %</option>
                <option value="saberScore">Sort: Abs SaberScore</option>
                <option value="top1Pct">Sort: Top 1% Equity</option>
                <option value="cashPct">Sort: Cash Rate %</option>
                <option value="projSum">Sort: Blended Proj</option>
              </select>
            </div>
            <button type="button" id="export-csv-btn" className="btn btn-positive btn-sm" onClick={onExportCSV}>
              <Download size={13} /> Export DK/FD CSV ({selectedLineups.length})
            </button>
          </div>
          <div className="table-wrap" style={{ maxHeight: 420, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Stack / Construction</th>
                  <th className="num">Sim ROI</th>
                  <th className="num">Top 1%</th>
                  <th className="num">Cash%</th>
                  <th className="num">Est Dupes</th>
                  <th className="num">Corr r</th>
                  <th className="num">Proj</th>
                  <th className="num">Own%</th>
                  <th className="num">Salary</th>
                </tr>
              </thead>
              <tbody>
                {displayed.slice(0, 100).map((lu) => {
                  const isInsp = inspected?.id === lu.id;
                  const inSel = selectedIds.has(lu.id);
                  return (
                    <tr
                      key={lu.id}
                      className={isInsp ? 'row-selected' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setInspectedId(lu.id)}
                    >
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {lu.id}{' '}
                        {viewMode === 'POOL' && inSel && (
                          <span className="badge badge-pos" style={{ marginLeft: 4 }}>
                            IN
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{lu.stackLabel}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {lu.slots.map((s) => s.player.name.split(' ').slice(-1)[0]).join(', ')}
                        </div>
                      </td>
                      <td className={`num ${lu.simRoi >= 0 ? 'text-pos' : 'text-danger'}`} style={{ fontWeight: 700 }}>
                        {lu.simRoi >= 0 ? '+' : ''}
                        {lu.simRoi.toFixed(1)}%
                      </td>
                      <td className="num">{lu.top1Pct.toFixed(2)}%</td>
                      <td className="num">{lu.cashPct.toFixed(1)}%</td>
                      <td className="num">
                        <span
                          className={`badge ${
                            lu.estDupes <= 1.2 ? 'badge-pos' : lu.estDupes <= 4.5 ? 'badge-warn' : 'badge-danger'
                          }`}
                        >
                          {lu.estDupes.toFixed(2)}
                        </span>
                      </td>
                      <td className="num">
                        {lu.avgCorrelation >= 0 ? '+' : ''}
                        {lu.avgCorrelation.toFixed(2)}
                      </td>
                      <td className="num">{lu.projSum.toFixed(1)}</td>
                      <td className="num">{lu.ownSum.toFixed(0)}%</td>
                      <td className="num">${lu.salary.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
