import React from 'react';
import { ArrowRight, CheckCircle2, Lock, RotateCcw, Zap } from 'lucide-react';
import type { LateSwapResult, NewsShockScenario, SlateData } from '../types/dfs';

interface Props {
  slate: SlateData;
  swapResult: LateSwapResult | null;
  onTriggerShock: (shock: NewsShockScenario) => void;
  onResetSlateNews: () => void;
  selectedCount: number;
}

export const LateSwapTab: React.FC<Props> = ({
  slate,
  swapResult,
  onTriggerShock,
  onResetSlateNews,
  selectedCount,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Zap size={15} /> Structure-Preserving Late Swap &amp; Live News Shock Engine
            </h2>
            <div className="panel-subtitle">
              Locks started waves, redistributes injury usage &amp; live ownership, and swaps ONLY unlocked slots while preserving stack correlations
            </div>
          </div>
          {swapResult && (
            <button type="button" className="btn btn-sm" onClick={onResetSlateNews}>
              <RotateCcw size={13} /> Reset Pre-Lock Slate
            </button>
          )}
        </div>
        <div className="panel-body">
          {/* Lock Wave Status Strip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {slate.games.map((g) => (
              <div
                key={g.gameId}
                style={{
                  padding: '7px 11px',
                  borderRadius: 7,
                  border: '1px solid var(--border)',
                  background: g.locked ? 'var(--danger-soft)' : 'var(--surface-elevated)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12,
                }}
              >
                {g.locked && <Lock size={12} className="text-danger" />}
                <span style={{ fontWeight: 700 }}>
                  {g.away} @ {g.home}
                </span>
                <span className="text-muted">{g.startTime}</span>
                <span className={`badge ${g.locked ? 'badge-danger' : 'badge-pos'}`}>
                  {g.locked ? 'LOCKED' : 'OPEN'}
                </span>
              </div>
            ))}
          </div>

          {/* Breaking News Scenarios */}
          <div className="split-equal">
            {slate.newsShocks.map((shock) => (
              <div
                key={shock.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 14,
                  background: 'var(--surface-elevated)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                    <span className="badge badge-warn">{shock.wave} WAVE NEWS</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 5 }}>{shock.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 10 }}>
                    {shock.description}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {shock.beneficiaries.map((b) => {
                      const p = slate.players.find((x) => x.id === b.playerId);
                      return (
                        <span key={b.playerId} className="badge badge-pos mono">
                          {p?.name.split(' ').slice(-1)[0]} +{b.projDelta}pt / +{b.ownDelta}% own
                        </span>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onTriggerShock(shock)}
                >
                  <Zap size={14} /> Trigger News &amp; Late-Swap {selectedCount} Lineups
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Swap Results Comparison */}
      {swapResult && (
        <>
          <div className="kpi-strip" style={{ marginBottom: 0 }}>
            <div className="kpi-card">
              <div className="kpi-label">Sim ROI Delta (Pre → Post Swap)</div>
              <div className={`kpi-value ${swapResult.roiDelta >= 0 ? 'text-pos' : 'text-danger'}`}>
                {swapResult.roiDelta >= 0 ? '+' : ''}
                {swapResult.roiDelta}%
              </div>
              <div className="kpi-meta mono">
                {swapResult.preAvgRoi}% → {swapResult.postAvgRoi}%
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Portfolio Top-1% Hit Prob</div>
              <div className="kpi-value text-pos">
                {swapResult.preTop1Prob}% → {swapResult.postTop1Prob}%
              </div>
              <div className="kpi-meta">Live-news adjusted field</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Stack Structure Preserved</div>
              <div className="kpi-value">{swapResult.stackPreservedPct}%</div>
              <div className="kpi-meta">Maintained correlated stacks across swaps</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Lineups Swapped</div>
              <div className="kpi-value">
                {swapResult.swappedLineups}{' '}
                <span className="text-muted" style={{ fontSize: 13 }}>
                  ({swapResult.lockedCount} locked games)
                </span>
              </div>
              <div className="kpi-meta">Zero ruled-out players left in entries</div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <CheckCircle2 size={15} className="text-pos" /> Lineup-by-Lineup Late Swap Diff
              </h3>
              <span className="panel-subtitle">Unlocked slots updated cleanly; locked early-wave players untouched</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lineup</th>
                    <th>Removed (Unlocked / OUT)</th>
                    <th></th>
                    <th>Added (Post-News Optimal)</th>
                    <th className="num">Pre-Swap ROI</th>
                    <th className="num">Post-Swap ROI</th>
                    <th>Stack Preserved</th>
                  </tr>
                </thead>
                <tbody>
                  {swapResult.beforeAfter.map((row) => (
                    <tr key={row.lineupId}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {row.lineupId}
                      </td>
                      <td className="text-danger">{row.removedPlayers.join(', ')}</td>
                      <td>
                        <ArrowRight size={13} className="text-muted" />
                      </td>
                      <td className="text-pos" style={{ fontWeight: 600 }}>
                        {row.addedPlayers.join(', ')}
                      </td>
                      <td className="num">{row.preRoi.toFixed(1)}%</td>
                      <td className="num text-pos" style={{ fontWeight: 700 }}>
                        {row.postRoi >= 0 ? '+' : ''}
                        {row.postRoi.toFixed(1)}%
                      </td>
                      <td>
                        <span className={`badge ${row.stackKept ? 'badge-pos' : 'badge-warn'}`}>
                          {row.stackKept ? 'Preserved' : 'Adjusted'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
