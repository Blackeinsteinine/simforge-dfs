import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Sparkles, Wand2 } from 'lucide-react';
import { getRosterConfig } from '../data/slates';
import { computeBlendedProjection, getPlayerSalary } from '../engine/math';
import { evaluateLineupInContest } from '../engine/simulator';
import type {
  ContestConfig,
  LineupSlot,
  Player,
  PlayerRule,
  ProjectionWeights,
  SimRunResult,
  SimSettings,
  SimulatedLineup,
  Site,
  SlateData,
} from '../types/dfs';
import { EvAttributionBar, ScoreHistogram } from './Charts';

interface Props {
  slate: SlateData;
  site: Site;
  weights: ProjectionWeights;
  rules: Record<string, PlayerRule>;
  contest: ContestConfig;
  settings: SimSettings;
  simResult: SimRunResult;
}

export const SingleLineupTab: React.FC<Props> = ({
  slate,
  site,
  weights,
  rules,
  contest,
  settings,
  simResult,
}) => {
  const roster = useMemo(() => getRosterConfig(slate.sport, site), [slate.sport, site]);
  const [slotIds, setSlotIds] = useState<string[]>([]);
  const [testedLineup, setTestedLineup] = useState<SimulatedLineup | null>(null);

  // Pre-seed hand builder with top pool lineup on sport/site change so user can immediately tweak it
  useEffect(() => {
    const seed = simResult.pool[0];
    if (seed && seed.slots.length === roster.slots.length) {
      setSlotIds(seed.slots.map((s) => s.player.id));
      setTestedLineup(seed);
    } else {
      setSlotIds(roster.slots.map(() => ''));
      setTestedLineup(null);
    }
  }, [slate.sport, site, roster.slots.length, simResult.pool]);

  const getEligibleForSlot = (slot: string): Player[] => {
    return slate.players
      .filter((p) => {
        if (p.status === 'OUT') return false;
        if (slate.sport === 'NFL_SD') return true;
        if (slot === 'UTIL') return true;
        if (slot === 'FLEX') return ['RB', 'WR', 'TE'].includes(p.pos);
        if (slot === 'G') return p.eligiblePositions.includes('PG') || p.eligiblePositions.includes('SG');
        if (slot === 'F') return p.eligiblePositions.includes('SF') || p.eligiblePositions.includes('PF');
        return p.eligiblePositions.includes(slot) || p.pos === slot;
      })
      .sort((a, b) => computeBlendedProjection(b, weights, rules[b.id]) - computeBlendedProjection(a, weights, rules[a.id]));
  };

  const currentSlots = useMemo(() => {
    return roster.slots.map((slot, idx) => {
      const p = slate.players.find((x) => x.id === slotIds[idx]) ?? null;
      const isCpt = slot === 'CPT';
      const sal = p ? getPlayerSalary(p, site, isCpt) : 0;
      const proj = p ? Number((computeBlendedProjection(p, weights, rules[p.id]) * (isCpt ? 1.5 : 1)).toFixed(1)) : 0;
      return { slot, player: p, salary: sal, proj };
    });
  }, [roster.slots, slotIds, slate.players, site, weights, rules]);

  const totalSalary = currentSlots.reduce((a, b) => a + b.salary, 0);
  const remSalary = roster.salaryCap - totalSalary;
  const totalProj = Number(currentSlots.reduce((a, b) => a + b.proj, 0).toFixed(1));
  const duplicatePlayer = useMemo(() => {
    const filled = slotIds.filter(Boolean);
    return new Set(filled).size !== filled.length;
  }, [slotIds]);
  const isComplete = currentSlots.every((s) => s.player !== null) && remSalary >= 0 && !duplicatePlayer;

  const handleSimSingleLineup = () => {
    if (!isComplete) return;
    const builtSlots: LineupSlot[] = currentSlots.map((s) => ({
      slot: s.slot,
      player: s.slot === 'CPT' ? { ...s.player!, isCaptain: true } : s.player!,
      blendedProj: s.proj,
      effectiveOwn: s.player!.ownership,
      salary: s.salary,
    }));
    const evalRes = evaluateLineupInContest(
      'HAND-BUILT',
      builtSlots,
      slate.sport,
      site,
      contest,
      simResult.simScores,
      simResult.playerIndex,
      simResult.numPlayers,
      simResult.simCount,
      simResult.fieldCashThresholds,
      simResult.fieldTop10Thresholds,
      simResult.fieldTop1Thresholds,
      simResult.fieldFirstThresholds,
      settings.dupeSensitivity,
      true
    );
    setTestedLineup(evalRes);
  };

  const poolTop = simResult.pool[0];

  return (
    <div className="split-equal">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Wand2 size={15} /> Single-Lineup Hand-Builder &amp; Contest Tester
            </h2>
            <div className="panel-subtitle">
              Built for Single-Entry &amp; 3-Max players priced out of $300+/mo MME tiers — test any lineup live against {simResult.simCount.toLocaleString()} contest sims
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              if (poolTop) {
                setSlotIds(poolTop.slots.map((s) => s.player.id));
                setTestedLineup(poolTop);
              }
            }}
          >
            Load Top Sim Lineup
          </button>
        </div>

        <div className="panel-body">
          {/* Salary Cap Meter */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 12px',
              background: 'var(--surface-elevated)',
              borderRadius: 7,
              border: '1px solid var(--border-subtle)',
              marginBottom: 12,
            }}
          >
            <div>
              <span className="text-muted" style={{ fontSize: 11.5 }}>
                Salary Remaining
              </span>
              <div className={`mono ${remSalary < 0 ? 'text-danger' : 'text-pos'}`} style={{ fontSize: 18, fontWeight: 700 }}>
                ${remSalary.toLocaleString()}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="text-muted" style={{ fontSize: 11.5 }}>
                Blended Projection
              </span>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>
                {totalProj.toFixed(1)} pts
              </div>
            </div>
          </div>

          {duplicatePlayer && (
            <div className="diag-item leak" style={{ marginBottom: 10 }}>
              Duplicate player selected — each roster slot must contain a unique player.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {roster.slots.map((slot, idx) => {
              const eligible = getEligibleForSlot(slot);
              const cur = currentSlots[idx];
              return (
                <div
                  key={`${slot}_${idx}`}
                  style={{ display: 'grid', gridTemplateColumns: '58px 1fr 74px 58px', gap: 8, alignItems: 'center' }}
                >
                  <span className="pos-pill" style={{ color: slot === 'CPT' ? 'var(--warning-text)' : undefined }}>
                    {slot}
                  </span>
                  <select
                    className="select"
                    value={slotIds[idx] ?? ''}
                    onChange={(e) => {
                      const next = [...slotIds];
                      next[idx] = e.target.value;
                      setSlotIds(next);
                    }}
                  >
                    <option value="">-- Select {slot} --</option>
                    {eligible.map((p) => {
                      const sal = getPlayerSalary(p, site, slot === 'CPT');
                      const pr = (computeBlendedProjection(p, weights, rules[p.id]) * (slot === 'CPT' ? 1.5 : 1)).toFixed(1);
                      return (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.team}) — ${sal.toLocaleString()} · {pr}pt · {p.ownership.toFixed(0)}%
                        </option>
                      );
                    })}
                  </select>
                  <span className="mono" style={{ fontSize: 12, textAlign: 'right' }}>
                    ${cur.salary.toLocaleString()}
                  </span>
                  <span className="mono text-muted" style={{ fontSize: 12, textAlign: 'right' }}>
                    {cur.proj.toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            id="sim-single-btn"
            className="btn btn-primary"
            style={{ width: '100%', padding: '10px 14px' }}
            disabled={!isComplete}
            onClick={handleSimSingleLineup}
          >
            <Sparkles size={14} /> Sim Hand-Built Lineup Against {contest.fieldSize.toLocaleString()}-Entry Field
          </button>
        </div>
      </div>

      {/* Live Single-Lineup Simulation Result + Benchmark vs Pool #1 */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <CheckCircle2 size={15} /> Instant Single-Lineup Sim Readout
            </h2>
            <div className="panel-subtitle">Benchmarked against Pool #1 in {contest.name}</div>
          </div>
          {testedLineup && <span className="badge badge-accent">{testedLineup.stackLabel}</span>}
        </div>
        <div className="panel-body">
          {!testedLineup ? (
            <div className="text-muted" style={{ padding: 24, textAlign: 'center' }}>
              Complete your roster and click &ldquo;Sim Hand-Built Lineup&rdquo; to evaluate its exact tournament ROI and dupe risk.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="kpi-strip" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 0 }}>
                <div className="kpi-card">
                  <div className="kpi-label">Simulated ROI %</div>
                  <div className={`kpi-value ${testedLineup.simRoi >= 0 ? 'text-pos' : 'text-danger'}`}>
                    {testedLineup.simRoi >= 0 ? '+' : ''}
                    {testedLineup.simRoi}%
                  </div>
                  {poolTop && (
                    <div className="kpi-meta">
                      Pool #1 Benchmark: {poolTop.simRoi >= 0 ? '+' : ''}
                      {poolTop.simRoi}%
                    </div>
                  )}
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Top 1% / Win Equity</div>
                  <div className="kpi-value">
                    {testedLineup.top1Pct.toFixed(2)}%{' '}
                    <span className="text-muted" style={{ fontSize: 13 }}>
                      / {testedLineup.winPct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="kpi-meta">Cash Rate: {testedLineup.cashPct.toFixed(1)}%</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Expected Field Dupes</div>
                  <div
                    className={`kpi-value ${
                      testedLineup.estDupes <= 1.2 ? 'text-pos' : testedLineup.estDupes <= 4.5 ? 'text-warn' : 'text-danger'
                    }`}
                  >
                    {testedLineup.estDupes.toFixed(2)}
                  </div>
                  <div className="kpi-meta">Ownership Sum: {testedLineup.ownSum.toFixed(0)}%</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Internal Correlation</div>
                  <div className="kpi-value">
                    {testedLineup.avgCorrelation >= 0 ? '+' : ''}
                    {testedLineup.avgCorrelation.toFixed(2)}
                  </div>
                  <div className="kpi-meta">Abs SaberScore: {testedLineup.saberScore}</div>
                </div>
              </div>

              <ScoreHistogram lineup={testedLineup} />
              <EvAttributionBar breakdown={testedLineup.evBreakdown} />

              <div className="diag-list">
                {testedLineup.diagnostics.map((d, i) => (
                  <div key={i} className={`diag-item ${d.includes('Warning') || d.includes('Negative') ? 'warn' : 'good'}`}>
                    {d}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
