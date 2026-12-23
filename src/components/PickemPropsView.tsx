import React, { useEffect, useMemo, useState } from 'react';
import { decimalToAmerican, type BettingGame, type BettingSport } from '../data/games';
import {
  autoBuildBestPickemEntry,
  buildLivePickemProps,
  evaluatePickemSlip,
  pickemLegsToBetSlipPicks,
  PLATFORM_META,
  SLIP_STRUCTURES,
  type PickemPlatform,
  type PickemProp,
  type SelectedPickemLeg,
} from '../data/pickem';
import type { ShareCardPayload } from '../utils/shareCard';

interface PickemPropsViewProps {
  liveGames: BettingGame[];
  stake: number;
  onChangeStake: (stake: number) => void;
  onSaveEntryToTracker: (input: {
    title: string;
    stake: number;
    combinedOdds: number;
    potentialPayout: number;
    picks: ReturnType<typeof pickemLegsToBetSlipPicks>;
  }) => Promise<void>;
  onShareEntry: (payload: ShareCardPayload) => void;
  onNotify: (msg: string) => void;
}

type SportTab = 'ALL' | BettingSport;

export const PickemPropsView: React.FC<PickemPropsViewProps> = ({
  liveGames,
  stake,
  onChangeStake,
  onSaveEntryToTracker,
  onShareEntry,
  onNotify,
}) => {
  const activePropsPool = useMemo(() => buildLivePickemProps(liveGames), [liveGames]);
  const [platform, setPlatform] = useState<PickemPlatform>('PRIZEPICKS');
  const [sportTab, setSportTab] = useState<SportTab>('ALL');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const platformStructures = useMemo(
    () => SLIP_STRUCTURES.filter((s) => s.platform === platform),
    [platform]
  );

  const [structureId, setStructureId] = useState<string>('pp_5_flex');
  const structure = useMemo(
    () => platformStructures.find((s) => s.id === structureId) || platformStructures[0],
    [platformStructures, structureId]
  );

  const [selectedLegs, setSelectedLegs] = useState<SelectedPickemLeg[]>(() =>
    autoBuildBestPickemEntry(activePropsPool, 'PRIZEPICKS', SLIP_STRUCTURES.find((s) => s.id === 'pp_5_flex')!)
  );

  // Refresh default auto-built legs when live games finish loading
  useEffect(() => {
    setSelectedLegs(autoBuildBestPickemEntry(activePropsPool, platform, structure));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePropsPool]);

  const handleSwitchPlatform = (nextPlatform: PickemPlatform) => {
    setPlatform(nextPlatform);
    const defaultStruct =
      nextPlatform === 'PRIZEPICKS'
        ? SLIP_STRUCTURES.find((s) => s.id === 'pp_5_flex')!
        : nextPlatform === 'UNDERDOG'
          ? SLIP_STRUCTURES.find((s) => s.id === 'ud_3_std')!
          : SLIP_STRUCTURES.find((s) => s.id === 'db_6_all')!;
    setStructureId(defaultStruct.id);
    setSelectedLegs(autoBuildBestPickemEntry(activePropsPool, nextPlatform, defaultStruct));
    onNotify(`${PLATFORM_META[nextPlatform].emoji} Switched to ${PLATFORM_META[nextPlatform].name} (${defaultStruct.name})!`);
  };

  const handleSwitchStructure = (nextId: string) => {
    const nextStruct = platformStructures.find((s) => s.id === nextId);
    if (!nextStruct) return;
    setStructureId(nextId);
    if (selectedLegs.length > nextStruct.legs) {
      setSelectedLegs((prev) => prev.slice(0, nextStruct.legs));
    }
  };

  const handleAutoBuild = () => {
    const pool =
      sportTab === 'ALL'
        ? activePropsPool
        : activePropsPool.filter((p) => p.sport === sportTab);
    const source = pool.length >= structure.legs ? pool : activePropsPool;
    const built = autoBuildBestPickemEntry(source, platform, structure);
    setSelectedLegs(built);
    onNotify(`🚀 Auto-built top +EV ${PLATFORM_META[platform].name} ${structure.name}!`);
  };

  const handleSelectPropSide = (prop: PickemProp, side: 'MORE' | 'LESS') => {
    const line = prop.lines[platform];
    const winProbPct = side === prop.recommended ? prop.winProbPct : Number((100 - prop.winProbPct).toFixed(1));

    setSelectedLegs((prev) => {
      const idx = prev.findIndex((l) => l.prop.id === prop.id);
      if (idx >= 0) {
        if (prev[idx].side === side) {
          return prev.filter((l) => l.prop.id !== prop.id);
        }
        const copy = [...prev];
        copy[idx] = { prop, side, line, winProbPct };
        return copy;
      }
      if (prev.length >= structure.legs) {
        onNotify(`Slip is full (${structure.legs} picks). Remove a pick or pick a bigger slip size!`);
        return prev;
      }
      return [...prev, { prop, side, line, winProbPct }];
    });
  };

  const filteredProps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activePropsPool.filter((p) => {
      if (sportTab !== 'ALL' && p.sport !== sportTab) return false;
      if (
        q &&
        !`${p.player} ${p.team} ${p.opp} ${p.stat} ${p.matchup}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    }).sort((a, b) => b.winProbPct - a.winProbPct);
  }, [sportTab, search]);

  const evalRes = useMemo(
    () => evaluatePickemSlip(selectedLegs, structure, stake),
    [selectedLegs, structure, stake]
  );

  const meta = PLATFORM_META[platform];
  const isEntryComplete = selectedLegs.length === structure.legs && evalRes.validTeamCount;

  const handleSaveEntry = async () => {
    if (!isEntryComplete) {
      onNotify(`Pick ${structure.legs} players from at least 2 teams first!`);
      return;
    }
    setSaving(true);
    try {
      await onSaveEntryToTracker({
        title: `${meta.name} ${structure.name}`,
        stake,
        combinedOdds: decimalToAmerican(structure.maxMult),
        potentialPayout: evalRes.topPayout,
        picks: pickemLegsToBetSlipPicks(selectedLegs, platform),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleShare = () => {
    if (selectedLegs.length === 0) return;
    onShareEntry({
      title: `${meta.name} ${structure.name}`,
      subtitle: `Est. ROI: ${evalRes.expectedRoiPct >= 0 ? '+' : ''}${evalRes.expectedRoiPct}% • Top Payout: $${evalRes.topPayout.toFixed(0)}`,
      picks: pickemLegsToBetSlipPicks(selectedLegs, platform),
      stake,
      siteUrl: window.location.host,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* STEP 1: CHOOSE PICK'EM APP & SLIP TYPE */}
      <section className="card-bright" style={{ padding: 18 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 21, fontWeight: 900, color: '#0f172a' }}>
              🎯 Pick&apos;em Prop Builder — PrizePicks, Underdog &amp; Dabble
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569', fontWeight: 600 }}>
              Pick your app below, tap <strong>🚀 Auto-Build Best +EV Entry</strong>, or click{' '}
              <strong style={{ color: '#059669' }}>⬆️ MORE</strong> /{' '}
              <strong style={{ color: '#dc2626' }}>⬇️ LESS</strong> on any player!
            </p>
          </div>
          <button
            type="button"
            onClick={handleAutoBuild}
            className="btn-pop"
            style={{
              padding: '12px 18px',
              borderRadius: 14,
              border: 'none',
              background: 'linear-gradient(135deg, #7c3aed, #2563eb)',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 13,
              boxShadow: '0 6px 16px rgba(124, 58, 237, 0.3)',
            }}
          >
            🚀 AUTO-BUILD BEST +EV ENTRY
          </button>
        </div>

        {/* 3 Giant Bright Platform Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 10,
            marginBottom: 14,
          }}
        >
          {(['PRIZEPICKS', 'UNDERDOG', 'DABBLE'] as PickemPlatform[]).map((pId) => {
            const m = PLATFORM_META[pId];
            const active = platform === pId;
            return (
              <button
                key={pId}
                type="button"
                onClick={() => handleSwitchPlatform(pId)}
                className="btn-pop"
                style={{
                  textAlign: 'left',
                  padding: '13px 15px',
                  borderRadius: 15,
                  border: active ? `2.5px solid ${m.color}` : `2px solid ${m.border}`,
                  background: active ? m.color : m.lightBg,
                  color: active ? (pId === 'UNDERDOG' ? '#0f172a' : '#ffffff') : '#0f172a',
                }}
              >
                <div style={{ fontSize: 16, fontWeight: 900 }}>
                  {m.emoji} {m.name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    opacity: active ? 0.92 : 0.78,
                    marginTop: 3,
                  }}
                >
                  {m.tagline}
                </div>
              </button>
            );
          })}
        </div>

        {/* Slip Type Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: '#334155', marginRight: 4 }}>
            Entry Type:
          </span>
          {platformStructures.map((s) => {
            const active = structure.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSwitchStructure(s.id)}
                className="btn-pop"
                style={{
                  padding: '8px 13px',
                  borderRadius: 12,
                  border: active ? `2px solid ${meta.color}` : '1.5px solid #cbd5e1',
                  background: active ? meta.color : '#ffffff',
                  color: active ? (platform === 'UNDERDOG' ? '#0f172a' : '#ffffff') : '#1e293b',
                  fontWeight: 800,
                  fontSize: 12,
                }}
              >
                {s.name} {s.badge ? `• ${s.badge}` : ''}
              </button>
            );
          })}
        </div>
      </section>

      {/* LIVE ENTRY SLIP + EV CALCULATOR CARD */}
      <section
        className="card-bright"
        style={{
          padding: 18,
          borderColor: meta.border,
          background: meta.lightBg,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 900, color: '#0f172a' }}>
              {meta.emoji} Your {meta.name} Entry ({selectedLegs.length} / {structure.legs} Picks)
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginTop: 2 }}>
              Break-even needed per pick: <strong>{structure.breakEvenPct}%</strong> •{' '}
              {evalRes.validTeamCount ? (
                <span style={{ color: '#059669' }}>✓ Valid ({evalRes.uniqueTeams} teams)</span>
              ) : (
                <span style={{ color: '#dc2626' }}>⚠️ Must pick players from at least 2 teams</span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: '#334155' }}>Entry $:</span>
            {[10, 25, 50, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => onChangeStake(amt)}
                className="btn-pop"
                style={{
                  padding: '6px 11px',
                  borderRadius: 9,
                  border: stake === amt ? '2px solid #0f172a' : '1.5px solid #cbd5e1',
                  background: stake === amt ? '#0f172a' : '#ffffff',
                  color: stake === amt ? '#ffffff' : '#0f172a',
                  fontWeight: 900,
                  fontSize: 12,
                }}
              >
                ${amt}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Picks Chips */}
        {selectedLegs.length === 0 ? (
          <div
            style={{
              background: '#ffffff',
              border: '2px dashed #cbd5e1',
              borderRadius: 14,
              padding: 18,
              textAlign: 'center',
              fontSize: 13,
              fontWeight: 700,
              color: '#64748b',
            }}
          >
            Tap <strong>⬆️ MORE</strong> or <strong>⬇️ LESS</strong> on {structure.legs} players below, or click{' '}
            <strong>🚀 AUTO-BUILD BEST +EV ENTRY</strong> above!
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 8,
              marginBottom: 14,
            }}
          >
            {selectedLegs.map((leg) => {
              const edge = Number((leg.winProbPct - structure.breakEvenPct).toFixed(1));
              return (
                <div
                  key={leg.prop.id}
                  style={{
                    background: '#ffffff',
                    border: '2px solid #e2e8f0',
                    borderRadius: 12,
                    padding: '10px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: '#0f172a' }}>
                      {leg.prop.player} <span style={{ color: '#64748b', fontSize: 11 }}>({leg.prop.team})</span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 900,
                        color: leg.side === 'MORE' ? '#059669' : '#dc2626',
                      }}
                    >
                      {leg.side === 'MORE' ? '⬆️ MORE' : '⬇️ LESS'} {leg.line} {leg.prop.stat}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: edge >= 0 ? '#059669' : '#dc2626' }}>
                      Win: {leg.winProbPct}% ({edge >= 0 ? `+${edge}%` : `${edge}%`} edge)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLegs((prev) => prev.filter((l) => l.prop.id !== leg.prop.id))}
                    className="btn-pop"
                    style={{
                      padding: '5px 8px',
                      borderRadius: 8,
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      fontWeight: 900,
                      fontSize: 11,
                    }}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Stokastic-style EV & Payout Summary Bar */}
        {selectedLegs.length > 0 && (
          <div
            style={{
              background: '#ffffff',
              border: '2px solid #e2e8f0',
              borderRadius: 15,
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: 8,
              }}
            >
              <div className="pill-inset" style={{ padding: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>TOP PAYOUT ({structure.maxMult}x)</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#059669' }}>
                  ${evalRes.topPayout.toFixed(0)}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                  On ${stake} entry
                </div>
              </div>

              <div className="pill-inset" style={{ padding: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>SIMULATED EV ROI</div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 900,
                    color: evalRes.expectedRoiPct >= 0 ? '#059669' : '#dc2626',
                  }}
                >
                  {evalRes.expectedRoiPct >= 0 ? '+' : ''}
                  {evalRes.expectedRoiPct.toFixed(1)}%
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                  Avg return ${evalRes.expectedReturn.toFixed(2)}
                </div>
              </div>

              <div className="pill-inset" style={{ padding: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>PROFIT / CASH CHANCE</div>
                <div style={{ fontSize: 20, fontWeight: 900, color: '#2563eb' }}>
                  {evalRes.anyCashPct.toFixed(1)}%
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
                  Sweep All: {evalRes.hitAllPct.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Tier Breakdown + Buttons */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {evalRes.tierProbs.map((t) => (
                  <span
                    key={t.hits}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      borderRadius: 9,
                      padding: '5px 9px',
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#334155',
                    }}
                  >
                    {t.hits}/{structure.legs} Correct → <strong>${t.payout.toFixed(0)}</strong> ({t.mult}x • {t.probPct}%)
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  disabled={!isEntryComplete || saving}
                  onClick={() => void handleSaveEntry()}
                  className="btn-pop"
                  style={{
                    padding: '10px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  {saving ? '⏳ Saving...' : '💾 Save Entry to My Tracker'}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="btn-pop"
                  style={{
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#7c3aed',
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  📤 Share Pick&apos;em Card
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLegs([])}
                  className="btn-pop"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1.5px solid #fecaca',
                    background: '#ffffff',
                    color: '#dc2626',
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                >
                  🗑️ Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* FILTER BAR FOR PROP BOARD */}
      <section className="card-bright" style={{ padding: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(
              [
                { id: 'ALL', label: `🔥 All Props (${activePropsPool.length})`, bg: '#2563eb' },
                {
                  id: 'NBA',
                  label: `🏀 NBA (${activePropsPool.filter((p) => p.sport === 'NBA').length})`,
                  bg: '#10b981',
                },
                {
                  id: 'NHL',
                  label: `🏒 NHL (${activePropsPool.filter((p) => p.sport === 'NHL').length})`,
                  bg: '#0284c7',
                },
                {
                  id: 'NFL',
                  label: `🏈 NFL (${activePropsPool.filter((p) => p.sport === 'NFL').length})`,
                  bg: '#ea580c',
                },
              ] as Array<{ id: SportTab; label: string; bg: string }>
            ).map((t) => {
              const active = sportTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSportTab(t.id)}
                  className="btn-pop"
                  style={{
                    padding: '8px 14px',
                    borderRadius: 12,
                    border: active ? '2px solid transparent' : '1.5px solid #cbd5e1',
                    background: active ? t.bg : '#ffffff',
                    color: active ? '#ffffff' : '#1e293b',
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player, team, or stat..."
            style={{
              width: 260,
              maxWidth: '100%',
              padding: '8px 13px',
              borderRadius: 12,
              border: '2px solid #cbd5e1',
              background: '#f8fafc',
              fontSize: 13,
              fontWeight: 600,
            }}
          />
        </div>
      </section>

      {/* PLAYER PROP CARDS GRID */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
          gap: 12,
        }}
      >
        {filteredProps.map((prop) => {
          const line = prop.lines[platform];
          const edge = Number((prop.winProbPct - structure.breakEvenPct).toFixed(1));
          const sel = selectedLegs.find((l) => l.prop.id === prop.id);
          const sportColor =
            prop.sport === 'NFL' ? '#ea580c' : prop.sport === 'NBA' ? '#10b981' : '#0284c7';

          return (
            <article
              key={prop.id}
              className="card-bright"
              style={{
                padding: 15,
                borderColor: sel ? meta.color : '#e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 8,
                  }}
                >
                  <span
                    style={{
                      background: sportColor,
                      color: '#ffffff',
                      padding: '3px 9px',
                      borderRadius: 999,
                      fontSize: 10,
                      fontWeight: 900,
                    }}
                  >
                    {prop.sport} • {prop.team} vs {prop.opp}
                  </span>
                  <span
                    style={{
                      background: edge >= 4 ? '#d1fae5' : '#eff6ff',
                      color: edge >= 4 ? '#047857' : '#1d4ed8',
                      padding: '3px 9px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 900,
                    }}
                  >
                    {edge >= 0 ? `+${edge}% Edge` : `${edge}%`}
                  </span>
                </div>

                <div style={{ fontSize: 17, fontWeight: 900, color: '#0f172a' }}>{prop.player}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 10 }}>
                  {prop.matchup} • {prop.gameTime}
                </div>

                {/* Big Center Prop Line Box */}
                <div
                  className="pill-inset"
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b' }}>
                      {meta.name} Line
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#0f172a' }}>
                      {line}{' '}
                      <span style={{ fontSize: 13, fontWeight: 800, color: '#475569' }}>
                        {prop.stat}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b' }}>OUR PROJ</div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: '#2563eb' }}>
                      {prop.projection}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#059669' }}>
                      {prop.winProbPct}% {prop.recommended}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.4 }}>
                  {prop.correlationTag && (
                    <span
                      style={{
                        display: 'inline-block',
                        background: '#fef3c7',
                        color: '#92400e',
                        fontWeight: 800,
                        fontSize: 10,
                        padding: '2px 7px',
                        borderRadius: 6,
                        marginRight: 6,
                      }}
                    >
                      🔗 {prop.correlationTag}
                    </span>
                  )}
                  {prop.note}
                </div>
              </div>

              {/* Bright MORE / LESS Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => handleSelectPropSide(prop, 'MORE')}
                  className="btn-pop"
                  style={{
                    padding: '10px 8px',
                    borderRadius: 12,
                    border:
                      sel?.side === 'MORE'
                        ? '2.5px solid #047857'
                        : prop.recommended === 'MORE'
                          ? '2px solid #10b981'
                          : '1.5px solid #cbd5e1',
                    background:
                      sel?.side === 'MORE'
                        ? '#059669'
                        : prop.recommended === 'MORE'
                          ? '#ecfdf5'
                          : '#ffffff',
                    color: sel?.side === 'MORE' ? '#ffffff' : '#047857',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  {sel?.side === 'MORE' ? '✓ MORE' : '⬆️ MORE'}{' '}
                  {prop.recommended === 'MORE' ? '⭐' : ''}
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPropSide(prop, 'LESS')}
                  className="btn-pop"
                  style={{
                    padding: '10px 8px',
                    borderRadius: 12,
                    border:
                      sel?.side === 'LESS'
                        ? '2.5px solid #b91c1c'
                        : prop.recommended === 'LESS'
                          ? '2px solid #ef4444'
                          : '1.5px solid #cbd5e1',
                    background:
                      sel?.side === 'LESS'
                        ? '#dc2626'
                        : prop.recommended === 'LESS'
                          ? '#fef2f2'
                          : '#ffffff',
                    color: sel?.side === 'LESS' ? '#ffffff' : '#b91c1c',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  {sel?.side === 'LESS' ? '✓ LESS' : '⬇️ LESS'}{' '}
                  {prop.recommended === 'LESS' ? '⭐' : ''}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
