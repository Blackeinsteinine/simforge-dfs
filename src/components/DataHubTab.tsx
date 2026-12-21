import React, { useMemo, useRef, useState } from 'react';
import { Ban, FileUp, Layers, Lock, RotateCcw, Search, Sparkles } from 'lucide-react';
import { generateSampleCustomCSV, parseCustomProjectionsCSV } from '../engine/csv';
import type {
  PlayerRule,
  PlayerSimMetrics,
  ProjectionWeights,
  SimRunResult,
  Site,
  SlateData,
} from '../types/dfs';

interface Props {
  slate: SlateData;
  site: Site;
  weights: ProjectionWeights;
  onChangeWeights: (w: ProjectionWeights) => void;
  rules: Record<string, PlayerRule>;
  onUpdateRule: (playerId: string, patch: Partial<PlayerRule>) => void;
  onResetRules: () => void;
  onApplyCustomCSV: (updates: Record<string, { projCustom: number; ownership?: number }>, matched: number) => void;
  simResult: SimRunResult;
}

type SortKey =
  | 'salary'
  | 'blendedProj'
  | 'valuePerK'
  | 'effectiveOwn'
  | 'boomPct'
  | 'bustPct'
  | 'optimalPct'
  | 'leverage'
  | 'ceilingP90';

export const DataHubTab: React.FC<Props> = ({
  slate,
  weights,
  onChangeWeights,
  rules,
  onUpdateRule,
  onResetRules,
  onApplyCustomCSV,
  simResult,
}) => {
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [gameFilter, setGameFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('leverage');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const fileRef = useRef<HTMLInputElement>(null);

  const positions = useMemo(() => {
    const set = Array.from(new Set(slate.players.map((p) => p.pos)));
    return ['ALL', ...set];
  }, [slate.players]);

  const hasCustomLoaded = useMemo(() => slate.players.some((p) => p.projCustom !== null), [slate.players]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return slate.players
      .filter((p) => {
        if (posFilter !== 'ALL' && p.pos !== posFilter) return false;
        if (gameFilter !== 'ALL' && p.gameId !== gameFilter) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.team.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((p) => {
        const m: PlayerSimMetrics = simResult.playerMetrics[p.id] ?? {
          playerId: p.id,
          blendedProj: p.projHouse,
          effectiveOwn: p.ownership,
          salary: p.salaryDK,
          valuePerK: 0,
          boomPct: 0,
          bustPct: 0,
          optimalPct: 0,
          leverage: 0,
          floorP10: 0,
          medianP50: 0,
          ceilingP90: 0,
          simMean: 0,
        };
        return { p, m };
      })
      .sort((a, b) => {
        const av = a.m[sortKey];
        const bv = b.m[sortKey];
        return sortDir === 'desc' ? bv - av : av - bv;
      });
  }, [slate.players, posFilter, gameFilter, search, sortKey, sortDir, simResult.playerMetrics]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseCustomProjectionsCSV(text, slate.players);
      onApplyCustomCSV(parsed.updates, parsed.matched);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadSampleCustom = () => {
    const csv = generateSampleCustomCSV(slate.players);
    const parsed = parseCustomProjectionsCSV(csv, slate.players);
    onApplyCustomCSV(parsed.updates, parsed.matched);
  };

  const totalW = weights.house + weights.market + weights.sharp + (hasCustomLoaded ? weights.custom : 0);
  const pct = (w: number) => (totalW > 0 ? Math.round((w / totalW) * 100) : 0);

  return (
    <div>
      {/* Game Environment Strip */}
      <div className="game-strip">
        <button
          type="button"
          className={`game-chip ${gameFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => setGameFilter('ALL')}
        >
          <div className="game-chip-top">
            <span>All Games ({slate.games.length})</span>
          </div>
          <div className="game-chip-meta">
            <span>{slate.players.length} Players</span>
            <span>{slate.games.filter((g) => g.locked).length} Locked</span>
          </div>
        </button>
        {slate.games.map((g) => (
          <button
            type="button"
            key={g.gameId}
            className={`game-chip ${gameFilter === g.gameId ? 'active' : ''}`}
            onClick={() => setGameFilter(gameFilter === g.gameId ? 'ALL' : g.gameId)}
          >
            <div className="game-chip-top">
              <span>
                {g.away} @ {g.home}
              </span>
              <span className="mono" style={{ color: 'var(--accent)', fontSize: 11.5 }}>
                O/U {g.vegasTotal}
              </span>
            </div>
            <div className="game-chip-meta">
              <span>{g.startTime}</span>
              <span className={g.locked ? 'text-danger' : 'text-pos'}>
                {g.locked ? 'LOCKED' : g.wave}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Multi-Source Projection Blender (Solves Complaint #1: Everyone using same default numbers) */}
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Sparkles size={15} /> Multi-Source Projection Blender
            </h2>
            <div className="panel-subtitle">
              Break free from Stokastic/SaberSim consensus chalk by blending House, Vegas Market, Sharp Ceiling, and Custom CSV models
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt"
              style={{ display: 'none' }}
              onChange={handleCSVUpload}
            />
            <button type="button" className="btn btn-sm" onClick={() => fileRef.current?.click()}>
              <FileUp size={13} /> Upload Custom CSV
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleLoadSampleCustom}>
              Load Contrarian CSV Model
            </button>
          </div>
        </div>
        <div className="blender-bar">
          <div className="slider-field" style={{ marginBottom: 0 }}>
            <div className="slider-top">
              <span className="slider-label">House Sim Model</span>
              <span className="slider-val">{pct(weights.house)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={weights.house}
              onChange={(e) => onChangeWeights({ ...weights, house: Number(e.target.value) })}
            />
          </div>
          <div className="slider-field" style={{ marginBottom: 0 }}>
            <div className="slider-top">
              <span className="slider-label">Vegas / Market Implied</span>
              <span className="slider-val">{pct(weights.market)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={weights.market}
              onChange={(e) => onChangeWeights({ ...weights, market: Number(e.target.value) })}
            />
          </div>
          <div className="slider-field" style={{ marginBottom: 0 }}>
            <div className="slider-top">
              <span className="slider-label">Sharp Ceiling Skew</span>
              <span className="slider-val">{pct(weights.sharp)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={weights.sharp}
              onChange={(e) => onChangeWeights({ ...weights, sharp: Number(e.target.value) })}
            />
          </div>
          <div className="slider-field" style={{ marginBottom: 0, opacity: hasCustomLoaded ? 1 : 0.55 }}>
            <div className="slider-top">
              <span className="slider-label">
                Custom CSV {hasCustomLoaded ? '(Active)' : '(None)'}
              </span>
              <span className="slider-val">{hasCustomLoaded ? `${pct(weights.custom)}%` : '—'}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!hasCustomLoaded}
              value={weights.custom}
              onChange={(e) => onChangeWeights({ ...weights, custom: Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      {/* Main DataHub Grid: Player Pool + Top Stacks */}
      <div className="split-wide-right">
        <div className="panel">
          <div className="panel-header">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <div className="segmented">
                {positions.map((pos) => (
                  <button
                    type="button"
                    key={pos}
                    className={posFilter === pos ? 'active' : ''}
                    onClick={() => setPosFilter(pos)}
                  >
                    {pos}
                  </button>
                ))}
              </div>
              <div style={{ position: 'relative' }}>
                <Search
                  size={13}
                  style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  className="input"
                  placeholder="Search player or team..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ paddingLeft: 28, width: 190 }}
                />
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={onResetRules}>
              <RotateCcw size={12} /> Reset Locks/Caps
            </button>
          </div>

          <div className="table-wrap" style={{ maxHeight: 540, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Player</th>
                  <th className="num sortable" onClick={() => toggleSort('salary')}>
                    Sal
                  </th>
                  <th className="num sortable" onClick={() => toggleSort('blendedProj')}>
                    Proj
                  </th>
                  <th className="num sortable" onClick={() => toggleSort('effectiveOwn')}>
                    Own%
                  </th>
                  <th className="num sortable" onClick={() => toggleSort('boomPct')}>
                    Boom%
                  </th>
                  <th className="num sortable" onClick={() => toggleSort('optimalPct')}>
                    Opt%
                  </th>
                  <th className="num sortable" onClick={() => toggleSort('leverage')}>
                    Leverage
                  </th>
                  <th className="num sortable" onClick={() => toggleSort('ceilingP90')}>
                    P10 / P90
                  </th>
                  <th className="num">Max Exp%</th>
                  <th className="num">Boost%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, m }) => {
                  const rule = rules[p.id] ?? { lock: false, exclude: false, minExp: 0, maxExp: 100, projBoostPct: 0 };
                  const levPos = m.leverage >= 0;
                  const levWidth = Math.min(100, Math.abs(m.leverage) * 4);
                  return (
                    <tr key={p.id} className={p.status === 'OUT' || rule.exclude ? 'row-out' : ''}>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className={`lock-btn ${rule.lock ? 'locked' : ''}`}
                            title="Lock player into lineups"
                            onClick={() => onUpdateRule(p.id, { lock: !rule.lock, exclude: false })}
                          >
                            <Lock size={12} />
                          </button>
                          <button
                            type="button"
                            className={`lock-btn ${rule.exclude ? 'excluded' : ''}`}
                            title="Exclude player"
                            onClick={() => onUpdateRule(p.id, { exclude: !rule.exclude, lock: false })}
                          >
                            <Ban size={12} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span className="pos-pill">{p.pos}</span>
                          <div>
                            <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                              {p.name}
                              {p.status === 'Q' && <span className="badge badge-warn">Q</span>}
                              {p.status === 'OUT' && <span className="badge badge-danger">OUT</span>}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {p.team} vs {p.opp}
                              {p.newsNote ? ` · ${p.newsNote}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="num">${m.salary.toLocaleString()}</td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {m.blendedProj.toFixed(1)}
                      </td>
                      <td className="num">{m.effectiveOwn.toFixed(1)}%</td>
                      <td className="num text-pos">{m.boomPct.toFixed(1)}%</td>
                      <td className="num">{m.optimalPct.toFixed(1)}%</td>
                      <td className="num">
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span className={levPos ? 'text-pos' : 'text-danger'} style={{ minWidth: 44 }}>
                            {levPos ? '+' : ''}
                            {m.leverage.toFixed(1)}%
                          </span>
                          <span className="lev-bar-track">
                            <span
                              className="lev-bar-fill"
                              style={{
                                width: `${levWidth}%`,
                                background: levPos ? 'var(--positive)' : 'var(--danger)',
                                display: 'block',
                              }}
                            />
                          </span>
                        </div>
                      </td>
                      <td className="num text-muted">
                        {m.floorP10.toFixed(0)} / <span style={{ color: 'var(--text)' }}>{m.ceilingP90.toFixed(0)}</span>
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          className="input input-sm"
                          min={0}
                          max={100}
                          step={5}
                          value={rule.maxExp}
                          onChange={(e) =>
                            onUpdateRule(p.id, { maxExp: Math.max(0, Math.min(100, Number(e.target.value))) })
                          }
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          className="input input-sm"
                          min={-30}
                          max={30}
                          step={2}
                          value={rule.projBoostPct}
                          onChange={(e) =>
                            onUpdateRule(p.id, {
                              projBoostPct: Math.max(-30, Math.min(30, Number(e.target.value))),
                            })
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

        {/* Stokastic-Style Top Stacks Panel */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">
                <Layers size={15} /> Top Correlated Stacks
              </h3>
              <div className="panel-subtitle">Simulated Top-Stack% &amp; Stack Leverage (Included — no MAX paywall)</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team / Stack</th>
                  <th className="num">Top%</th>
                  <th className="num">Lev</th>
                  <th className="num">Corr r</th>
                  <th className="num">Proj</th>
                </tr>
              </thead>
              <tbody>
                {simResult.topStacks.slice(0, 10).map((st) => (
                  <tr key={`${st.team}_${st.stackType}`}>
                    <td>
                      <div style={{ fontWeight: 700 }}>
                        {st.team} <span className="text-muted" style={{ fontWeight: 500 }}>vs {st.opp}</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {st.stackType} · {st.playerNames.join(', ')}
                      </div>
                    </td>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {st.topStackPct.toFixed(1)}%
                    </td>
                    <td className={`num ${st.leverage >= 0 ? 'text-pos' : 'text-danger'}`}>
                      {st.leverage >= 0 ? '+' : ''}
                      {st.leverage.toFixed(1)}%
                    </td>
                    <td className="num">
                      <span className={`badge ${st.avgCorr >= 0.2 ? 'badge-pos' : 'badge-neutral'}`}>
                        {st.avgCorr >= 0 ? '+' : ''}
                        {st.avgCorr.toFixed(2)}
                      </span>
                    </td>
                    <td className="num">{st.projSum.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
