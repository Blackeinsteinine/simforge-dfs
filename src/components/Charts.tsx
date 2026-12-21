import React from 'react';
import { buildPayoutTiers } from '../engine/math';
import type { ContestConfig, SimulatedLineup } from '../types/dfs';

export const ScoreHistogram: React.FC<{ lineup: SimulatedLineup }> = ({ lineup }) => {
  const hist = lineup.histogram;
  if (!hist.length) return null;

  const width = 460;
  const height = 160;
  const padL = 26;
  const padR = 12;
  const padT = 18;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxCount = Math.max(...hist.map((h) => h.count), 1);
  const minX = hist[0].bin;
  const maxX = Math.max(hist[hist.length - 1].bin, lineup.firstPlaceLine + 4);
  const xPos = (val: number) =>
    padL + Math.max(0, Math.min(1, (val - minX) / Math.max(1, maxX - minX))) * plotW;

  const barW = Math.max(6, plotW / hist.length - 3);
  const cashX = xPos(lineup.cashLine);
  const firstX = xPos(lineup.firstPlaceLine);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {/* Baseline */}
      <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="var(--border)" strokeWidth="1" />

      {/* Histogram bars */}
      {hist.map((h, i) => {
        const bx = xPos(h.bin) - barW / 2;
        const bh = (h.count / maxCount) * plotH;
        const isFirstTail = h.bin >= lineup.firstPlaceLine;
        const isCash = h.bin >= lineup.cashLine;
        const fill = isFirstTail
          ? 'var(--positive)'
          : isCash
          ? 'var(--accent)'
          : 'var(--border)';
        return (
          <rect
            key={i}
            x={Math.max(padL, bx)}
            y={padT + plotH - bh}
            width={barW}
            height={Math.max(2, bh)}
            rx="2"
            fill={fill}
            opacity={isFirstTail ? 0.95 : isCash ? 0.8 : 0.7}
          />
        );
      })}

      {/* Cash line marker */}
      <line
        x1={cashX}
        y1={padT}
        x2={cashX}
        y2={padT + plotH}
        stroke="var(--warning-text)"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <text x={cashX + 3} y={padT + 10} fill="var(--warning-text)" fontSize="10" fontFamily="JetBrains Mono, monospace">
        Cash {lineup.cashLine}
      </text>

      {/* 1st Place line marker */}
      <line
        x1={firstX}
        y1={padT}
        x2={firstX}
        y2={padT + plotH}
        stroke="var(--positive-text)"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <text
        x={Math.min(width - 78, firstX - 2)}
        y={padT + 23}
        fill="var(--positive-text)"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        textAnchor={firstX > width - 85 ? 'end' : 'start'}
      >
        1st {lineup.firstPlaceLine}
      </text>

      {/* Axis labels */}
      <text x={padL} y={height - 6} fill="var(--text-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">
        P10: {lineup.p10}
      </text>
      <text
        x={padL + plotW / 2}
        y={height - 6}
        fill="var(--text-secondary)"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        textAnchor="middle"
      >
        Median: {lineup.p50}
      </text>
      <text
        x={width - padR}
        y={height - 6}
        fill="var(--positive-text)"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        textAnchor="end"
      >
        P99: {lineup.p99}
      </text>
    </svg>
  );
};

export const PayoutCurveChart: React.FC<{ contest: ContestConfig }> = ({ contest }) => {
  const tiers = buildPayoutTiers(contest);
  const points = [
    { label: '1st', val: tiers.firstPlacePayout },
    { label: 'Top 1%', val: tiers.top1Payout },
    { label: 'Top 5%', val: tiers.top10Payout },
    { label: 'Min-Cash', val: tiers.minCashPayout },
  ];
  const maxVal = Math.max(...points.map((p) => p.val), 1);

  return (
    <div style={{ marginTop: 8, padding: '8px 10px', background: 'var(--surface-elevated)', borderRadius: 6, border: '1px solid var(--border-subtle)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
        <span>Payout Curve Preview</span>
        <span className="mono">Net Pool: ${Math.round(tiers.netPrizePool).toLocaleString()}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, alignItems: 'end', height: 52 }}>
        {points.map((pt) => {
          const pct = Math.max(12, Math.round((Math.log10(pt.val + 1) / Math.log10(maxVal + 1)) * 100));
          return (
            <div key={pt.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, height: '100%', justifyContent: 'flex-end' }}>
              <span className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                ${pt.val >= 1000 ? `${(pt.val / 1000).toFixed(1)}k` : Math.round(pt.val)}
              </span>
              <div
                style={{
                  width: '100%',
                  height: `${pct * 0.55}%`,
                  minHeight: 5,
                  background: pt.label === '1st' ? 'var(--positive)' : 'var(--accent)',
                  borderRadius: 3,
                  opacity: pt.label === 'Min-Cash' ? 0.55 : 0.9,
                }}
              />
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{pt.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const EvAttributionBar: React.FC<{ breakdown: SimulatedLineup['evBreakdown'] }> = ({ breakdown }) => {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 5 }}>
        <span className="text-muted">EV Source Attribution</span>
        <span className="mono" style={{ fontSize: 11 }}>
          Cash {breakdown.minCashShare}% · Top10 {breakdown.top10Share}% · Top1% {breakdown.top1Share}%
        </span>
      </div>
      <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', background: 'var(--surface-elevated)' }}>
        <div style={{ width: `${breakdown.minCashShare}%`, background: 'var(--text-muted)' }} title="Min-Cash EV Share" />
        <div style={{ width: `${breakdown.top10Share}%`, background: 'var(--accent)' }} title="Top 10% EV Share" />
        <div style={{ width: `${breakdown.top1Share}%`, background: 'var(--positive)' }} title="Top 1% / 1st Place EV Share" />
      </div>
    </div>
  );
};

export const OverlapHeatmap: React.FC<{ matrix: number[][]; rosterSize: number }> = ({ matrix, rosterSize }) => {
  if (!matrix.length) return null;
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'inline-grid', gridTemplateColumns: `36px repeat(${matrix.length}, 30px)`, gap: 3, alignItems: 'center' }}>
        <div />
        {matrix.map((_, c) => (
          <div key={c} className="mono text-muted" style={{ fontSize: 10, textAlign: 'center' }}>
            L{c + 1}
          </div>
        ))}
        {matrix.map((row, r) => (
          <React.Fragment key={r}>
            <div className="mono text-muted" style={{ fontSize: 10 }}>
              L{r + 1}
            </div>
            {row.map((val, c) => {
              const isDiag = r === c;
              const ratio = val / Math.max(1, rosterSize);
              const bg = isDiag
                ? 'var(--surface-elevated)'
                : ratio >= 0.65
                ? 'var(--danger-soft)'
                : ratio >= 0.45
                ? 'var(--warning-soft)'
                : 'var(--positive-soft)';
              const color = isDiag
                ? 'var(--text-muted)'
                : ratio >= 0.65
                ? 'var(--danger-text)'
                : ratio >= 0.45
                ? 'var(--warning-text)'
                : 'var(--positive-text)';
              return (
                <div
                  key={c}
                  className="heatmap-cell"
                  style={{ background: bg, color }}
                  title={`Lineup ${r + 1} vs Lineup ${c + 1}: ${val} shared players`}
                >
                  {val}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
