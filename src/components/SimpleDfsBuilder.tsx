import React, { useEffect, useMemo, useRef, useState } from 'react';
import { fetchLiveDfsSlate, type BettingGame } from '../data/games';
import { getRosterConfig, SLATES } from '../data/slates';
import { exportLineupsToCSV, parseCustomProjectionsCSV, parseSiteSalariesCSV } from '../engine/csv';
import { CONTEST_PRESETS } from '../engine/math';
import {
  analyzePortfolio,
  runContestFlashback,
  runStructurePreservingLateSwap,
  selectPortfolio,
} from '../engine/portfolio';
import { runFullSimulation } from '../engine/simulator';
import type {
  ContestConfig,
  Player,
  PlayerRule,
  SimSettings,
  SimulatedLineup,
  Site,
  SlateData,
  Sport,
} from '../types/dfs';

interface SimpleDfsBuilderProps {
  sport: Sport;
  site: Site;
  liveGames: BettingGame[];
  selectedGameEventId?: string;
  selectedGameMode: 'FULL' | 'SINGLE';
  isProUnlocked: boolean;
  onChangeSport: (sport: Sport) => void;
  onChangeSite: (site: Site) => void;
  onSelectGame: (eventId: string | undefined, mode: 'FULL' | 'SINGLE') => void;
  onSaveLineup: (lineup: SimulatedLineup, slateLabel: string, contestName: string) => void;
  onOpenProModal: () => void;
  onNotify: (msg: string) => void;
}

const SPORT_OPTIONS: Array<{ id: Sport; label: string; sub: string; color: string }> = [
  { id: 'NBA', label: '🏀 Tonight\'s NBA', sub: 'Live Daily Games & Rosters', color: '#10b981' },
  { id: 'NHL', label: '🏒 Tonight\'s NHL', sub: 'Live Daily Games & Lines', color: '#0284c7' },
  { id: 'NFL_SD', label: '🏈 NFL Single-Game', sub: 'Primetime Showdown (CPT)', color: '#ea580c' },
  { id: 'NFL', label: '🏈 NFL Full Week', sub: 'Classic Main Slate', color: '#2563eb' },
  { id: 'MLB', label: '⚾ MLB Classic', sub: 'Sample / CSV Slate', color: '#7c3aed' },
];

const CONTEST_OPTIONS: Array<{
  preset: ContestConfig['preset'];
  label: string;
  desc: string;
  color: string;
}> = [
  { preset: 'MILLY', label: '🏆 Big Jackpot GPP', desc: 'Go for 1st place ceiling', color: '#f97316' },
  { preset: 'MINI_MAX', label: '🎯 20-Max Tournament', desc: 'Balanced upside + safety', color: '#2563eb' },
  { preset: 'THREE_MAX', label: '🎲 Single Entry / 3-Max', desc: 'High floor + sharp stacks', color: '#7c3aed' },
  { preset: 'CASH_DU', label: '🛡️ Safe Double-Up', desc: 'Top 50% wins cash', color: '#10b981' },
];

const WEIGHTS = { house: 45, market: 30, sharp: 25, custom: 0 };

function computeGrade(lu: SimulatedLineup): { grade: string; bg: string } {
  if (lu.simRoi >= 25 && lu.estDupes <= 5) return { grade: 'A+', bg: '#059669' };
  if (lu.simRoi >= 10) return { grade: 'A', bg: '#10b981' };
  if (lu.simRoi >= 0) return { grade: 'B+', bg: '#2563eb' };
  if (lu.simRoi >= -10) return { grade: 'B', bg: '#f59e0b' };
  return { grade: 'C', bg: '#64748b' };
}

export const SimpleDfsBuilder: React.FC<SimpleDfsBuilderProps> = ({
  sport,
  site,
  liveGames,
  selectedGameEventId,
  selectedGameMode,
  isProUnlocked,
  onChangeSport,
  onChangeSite,
  onSelectGame,
  onSaveLineup,
  onOpenProModal,
  onNotify,
}) => {
  const [contestPreset, setContestPreset] = useState<ContestConfig['preset']>('MINI_MAX');
  const [targetLineups, setTargetLineups] = useState<number>(5);
  const [playerRules, setPlayerRules] = useState<Record<string, PlayerRule>>({});
  const [playerSearch, setPlayerSearch] = useState('');
  const [uploadedSlate, setUploadedSlate] = useState<SlateData | null>(null);
  const [liveSlate, setLiveSlate] = useState<SlateData | null>(null);
  const [loadingRoster, setLoadingRoster] = useState<boolean>(false);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [buildSeed, setBuildSeed] = useState<number>(2026);
  const [showPlayers, setShowPlayers] = useState<boolean>(false);
  const [chartLineup, setChartLineup] = useState<SimulatedLineup | null>(null);
  const [flashbackSeed, setFlashbackSeed] = useState<number | null>(null);
  const [lastSwapMsg, setLastSwapMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const baseSport = sport === 'NFL_SD' ? 'NFL' : sport;

  const availableLiveGamesForSport = useMemo(
    () => liveGames.filter((g) => g.sport === baseSport),
    [liveGames, baseSport]
  );

  // Auto-load LIVE roster for tonight's slate OR the exact game picked by the user!
  const loadLiveRoster = async (
    targetSport: Sport,
    eventId: string | undefined,
    mode: 'FULL' | 'SINGLE',
    announce = false
  ) => {
    if (targetSport === 'MLB') {
      setLiveSlate(null);
      setRosterError(null);
      return;
    }
    setLoadingRoster(true);
    setRosterError(null);
    const res = await fetchLiveDfsSlate({
      sport: targetSport,
      eventId,
      mode: targetSport === 'NFL_SD' ? 'SINGLE' : mode,
    });
    setLoadingRoster(false);
    if (res.ok && res.slate && res.slate.players.length >= 6) {
      setUploadedSlate(null);
      setLiveSlate(res.slate);
      setPlayerRules({});
      setLastSwapMsg(null);
      if (announce) {
        onNotify(`🟢 Loaded live roster: ${res.slate.label} (${res.slate.players.length} players)!`);
      }
    } else {
      setLiveSlate(null);
      if (res.message && res.message !== 'Static host') {
        setRosterError(res.message);
      }
    }
  };

  useEffect(() => {
    if (uploadedSlate) return;
    void loadLiveRoster(sport, selectedGameEventId, selectedGameMode, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sport, selectedGameEventId, selectedGameMode]);

  const slate: SlateData = uploadedSlate || liveSlate || SLATES[sport];
  const effectiveSport: Sport = slate.sport;
  const contest = CONTEST_PRESETS[contestPreset];
  const effectiveLineupCount = isProUnlocked ? targetLineups : Math.min(targetLineups, 3);

  const simSettings: SimSettings = useMemo(
    () => ({
      simCount: 1500,
      correlationWeight: contestPreset === 'CASH_DU' ? 3 : 8,
      simDiversity: contestPreset === 'MILLY' ? 8 : 5,
      ownershipFade: contestPreset === 'CASH_DU' ? 1 : 6,
      minSalaryPct: 92,
      maxEstDupes: contestPreset === 'MILLY' ? 15 : 30,
      minUniques: effectiveSport === 'NFL_SD' ? 1 : 2,
      targetLineups: effectiveLineupCount,
      poolSize: Math.max(45, effectiveLineupCount * 4),
      stackRule: 'AUTO',
      portfolioMode: 'JOINT_PORTFOLIO',
      dupeSensitivity: contestPreset === 'CASH_DU' ? 10 : 75,
    }),
    [contestPreset, effectiveLineupCount, effectiveSport]
  );

  const simRun = useMemo(() => {
    const hasCustom = slate.players.some((p) => p.projCustom !== null);
    const weights = hasCustom ? { house: 20, market: 20, sharp: 10, custom: 50 } : WEIGHTS;
    return runFullSimulation(slate, site, weights, playerRules, contest, simSettings, buildSeed);
  }, [slate, site, playerRules, contest, simSettings, buildSeed]);

  const selectedLineups = useMemo(
    () => selectPortfolio(simRun.pool, simSettings, playerRules),
    [simRun.pool, simSettings, playerRules]
  );

  const portfolioSummary = useMemo(
    () => analyzePortfolio(selectedLineups, slate, contest, simRun, simSettings.dupeSensitivity),
    [selectedLineups, slate, contest, simRun, simSettings.dupeSensitivity]
  );

  const flashbackResult = useMemo(() => {
    if (flashbackSeed === null || selectedLineups.length === 0) return null;
    return runContestFlashback(
      selectedLineups,
      slate,
      site,
      contest,
      simRun,
      simSettings.dupeSensitivity,
      flashbackSeed
    );
  }, [flashbackSeed, selectedLineups, slate, site, contest, simRun, simSettings.dupeSensitivity]);

  const toggleRule = (playerId: string, kind: 'lock' | 'exclude') => {
    setPlayerRules((prev) => {
      const cur = prev[playerId] || {
        lock: false,
        exclude: false,
        minExp: 0,
        maxExp: 100,
        projBoostPct: 0,
      };
      const next: PlayerRule =
        kind === 'lock'
          ? { ...cur, lock: !cur.lock, exclude: false }
          : { ...cur, exclude: !cur.exclude, lock: false };
      return { ...prev, [playerId]: next };
    });
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();

    // First try full official DraftKings / FanDuel Salaries CSV (builds ANY game/slate automatically!)
    const fullParsed = parseSiteSalariesCSV(text, effectiveSport);
    if (fullParsed) {
      setUploadedSlate(fullParsed.slate);
      onChangeSite(fullParsed.detectedSite);
      setPlayerRules({});
      setBuildSeed((s) => s + 11);
      onNotify(
        `✅ Loaded ${fullParsed.playerCount} players from your ${fullParsed.detectedSite} CSV (${fullParsed.slate.label})!`
      );
      e.target.value = '';
      return;
    }

    // Otherwise fall back to custom projections CSV matching current slate
    const parsed = parseCustomProjectionsCSV(text, slate.players);
    if (parsed.matched > 0) {
      const updatedPlayers: Player[] = slate.players.map((p) => {
        const upd = parsed.updates[p.id];
        return upd
          ? {
              ...p,
              projCustom: upd.projCustom,
              ownership: upd.ownership ?? p.ownership,
            }
          : p;
      });
      setUploadedSlate({ ...slate, players: updatedPlayers });
      onNotify(`✅ Updated custom projections for ${parsed.matched} players!`);
    } else {
      onNotify(
        '⚠️ Could not read that CSV. Upload an official DraftKings DKSalaries.csv, FanDuel CSV, or Name,Projection file.'
      );
    }
    e.target.value = '';
  };

  const handleRunLateSwap = () => {
    if (!isProUnlocked) {
      onOpenProModal();
      return;
    }
    const shock = slate.newsShocks[0];
    if (!shock || selectedLineups.length === 0) {
      onNotify('All active players on this live roster are already healthy — no late-swap injury shock right now!');
      return;
    }
    const { updatedSlate, swapResult } = runStructurePreservingLateSwap(
      selectedLineups,
      slate,
      shock,
      site,
      WEIGHTS,
      playerRules,
      contest,
      simSettings
    );
    setUploadedSlate(updatedSlate);
    setLastSwapMsg(
      `🔄 Late Swap Applied (${shock.title}): Updated ${swapResult.swappedLineups} lineups & boosted avg ROI by ${
        swapResult.roiDelta >= 0 ? '+' : ''
      }${swapResult.roiDelta.toFixed(1)}%!`
    );
    onNotify('🔄 1-Click Late Swap complete!');
  };

  const handleDownloadCsv = () => {
    if (!isProUnlocked) {
      onOpenProModal();
      return;
    }
    if (selectedLineups.length === 0) return;
    const csv = exportLineupsToCSV(selectedLineups, effectiveSport, site);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SimForge_${effectiveSport}_${site}_${selectedLineups.length}lineups.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`⬇️ Downloaded ${selectedLineups.length} ${site} lineups CSV!`);
  };

  const visiblePlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    return slate.players
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.team.toLowerCase().includes(q) ||
          p.pos.toLowerCase().includes(q)
      )
      .sort((a, b) => (site === 'DK' ? b.salaryDK - a.salaryDK : b.salaryFD - a.salaryFD));
  }, [slate.players, playerSearch, site]);

  const rosterCfg = getRosterConfig(effectiveSport, site);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* STEP 1: PICK TONIGHT'S SPORT & SPECIFIC GAME */}
      <section className="card-bright" style={{ padding: 18 }}>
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
            <span
              style={{
                background: '#2563eb',
                color: '#ffffff',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              STEP 1 OF 3
            </span>
            <h2 style={{ margin: '6px 0 0', fontSize: 19, fontWeight: 900, color: '#0f172a' }}>
              Pick Tonight&apos;s Sport &amp; Game
            </h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div
              style={{
                display: 'inline-flex',
                background: '#f1f5f9',
                padding: 4,
                borderRadius: 12,
                border: '1.5px solid #cbd5e1',
              }}
            >
              {(['DK', 'FD'] as Site[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSite(s)}
                  className="btn-pop"
                  style={{
                    padding: '7px 14px',
                    borderRadius: 9,
                    border: 'none',
                    background: site === s ? (s === 'DK' ? '#10b981' : '#2563eb') : 'transparent',
                    color: site === s ? '#ffffff' : '#334155',
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  {s === 'DK' ? 'DraftKings' : 'FanDuel'}
                </button>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-pop"
              style={{
                padding: '9px 14px',
                borderRadius: 12,
                border: 'none',
                background: '#0ea5e9',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              📁 Upload DK / FD CSV
            </button>
          </div>
        </div>

        {/* Bright Sport Buttons */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: 10,
            marginBottom: 14,
          }}
        >
          {SPORT_OPTIONS.map((opt) => {
            const active = sport === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setUploadedSlate(null);
                  onChangeSport(opt.id);
                  onSelectGame(undefined, opt.id === 'NFL_SD' ? 'SINGLE' : 'FULL');
                }}
                className="btn-pop"
                style={{
                  textAlign: 'left',
                  padding: '11px 13px',
                  borderRadius: 14,
                  border: active ? `2.5px solid ${opt.color}` : '2px solid #e2e8f0',
                  background: active ? opt.color : '#ffffff',
                  color: active ? '#ffffff' : '#0f172a',
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 900 }}>{opt.label}</div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    opacity: active ? 0.92 : 0.7,
                    marginTop: 2,
                  }}
                >
                  {opt.sub}
                </div>
              </button>
            );
          })}
        </div>

        {/* LIVE GAME PICKER (Full Slate vs Any Specific Game Tonight!) */}
        {availableLiveGamesForSport.length > 0 && (
          <div
            style={{
              background: '#f8fafc',
              border: '2px solid #cbd5e1',
              borderRadius: 16,
              padding: 13,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 900, color: '#0f172a' }}>
                🎯 Which {baseSport} game do you want to build for?
              </div>
              <button
                type="button"
                disabled={loadingRoster}
                onClick={() => {
                  setUploadedSlate(null);
                  void loadLiveRoster(sport, selectedGameEventId, selectedGameMode, true);
                }}
                className="btn-pop"
                style={{
                  padding: '6px 11px',
                  borderRadius: 9,
                  border: '1.5px solid #bfdbfe',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontWeight: 800,
                  fontSize: 11,
                }}
              >
                {loadingRoster ? '⏳ Loading Roster...' : '🔄 Reload Live Roster'}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {sport !== 'NFL_SD' && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadedSlate(null);
                    onSelectGame(undefined, 'FULL');
                  }}
                  className="btn-pop"
                  style={{
                    padding: '8px 13px',
                    borderRadius: 11,
                    border:
                      selectedGameMode === 'FULL' && !selectedGameEventId
                        ? '2px solid #1d4ed8'
                        : '1.5px solid #cbd5e1',
                    background:
                      selectedGameMode === 'FULL' && !selectedGameEventId ? '#2563eb' : '#ffffff',
                    color:
                      selectedGameMode === 'FULL' && !selectedGameEventId ? '#ffffff' : '#0f172a',
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  🌐 All {baseSport} Games (Full Slate)
                </button>
              )}

              {availableLiveGamesForSport.slice(0, 15).map((g) => {
                const isSelected =
                  selectedGameEventId === g.eventId ||
                  (!selectedGameEventId &&
                    sport === 'NFL_SD' &&
                    availableLiveGamesForSport[0]?.eventId === g.eventId);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setUploadedSlate(null);
                      onSelectGame(g.eventId, 'SINGLE');
                    }}
                    className="btn-pop"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 11,
                      border: isSelected ? '2px solid #ea580c' : '1.5px solid #cbd5e1',
                      background: isSelected ? '#f97316' : '#ffffff',
                      color: isSelected ? '#ffffff' : '#1e293b',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    {g.awayAbbr} @ {g.homeAbbr}{' '}
                    <span style={{ opacity: isSelected ? 0.9 : 0.65, fontSize: 11 }}>
                      ({g.isToday ? g.time : g.dateLabel || g.time})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Loaded Slate Status Pill */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '10px 13px',
            borderRadius: 12,
            background: loadingRoster ? '#eff6ff' : '#ecfdf5',
            border: loadingRoster ? '2px solid #93c5fd' : '2px solid #a7f3d0',
            marginBottom: 10,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: loadingRoster ? '#1e40af' : '#065f46' }}>
            {loadingRoster
              ? '⏳ Fetching tonight\'s live active roster & depth charts...'
              : uploadedSlate
                ? `📁 Loaded Custom CSV: ${slate.label} (${slate.players.length} players)`
                : liveSlate
                  ? `🟢 Live Active Roster Loaded: ${slate.label} (${slate.players.length} players • ${slate.subtitle})`
                  : `📋 Loaded Slate: ${slate.label} (${slate.players.length} players)`}
          </div>
          {uploadedSlate && (
            <button
              type="button"
              onClick={() => setUploadedSlate(null)}
              className="btn-pop"
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                border: 'none',
                background: '#0f172a',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 11,
              }}
            >
              Back to Live Roster
            </button>
          )}
        </div>

        {rosterError && (
          <div
            style={{
              marginBottom: 10,
              padding: '9px 12px',
              borderRadius: 11,
              background: '#fef3c7',
              border: '1.5px solid #f59e0b',
              color: '#92400e',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            ⚠️ {rosterError} — You can also upload any DraftKings or FanDuel CSV directly using 📁 Upload DK / FD CSV!
          </div>
        )}

        {/* Optional Pick Favorite / Skip Players Drawer */}
        <div>
          <button
            type="button"
            onClick={() => setShowPlayers((v) => !v)}
            className="btn-pop"
            style={{
              padding: '8px 14px',
              borderRadius: 11,
              border: '1.5px solid #cbd5e1',
              background: '#f8fafc',
              color: '#1e293b',
              fontWeight: 800,
              fontSize: 12,
            }}
          >
            {showPlayers
              ? '▲ Hide Player Pool'
              : `⭐ Optional: Lock Must-Have or Skip Players (${slate.players.length} players)`}
          </button>

          {showPlayers && (
            <div style={{ marginTop: 12 }}>
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Search player name, team, or position..."
                style={{
                  width: '100%',
                  maxWidth: 320,
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '2px solid #cbd5e1',
                  marginBottom: 10,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                  gap: 8,
                  maxHeight: 280,
                  overflowY: 'auto',
                  paddingRight: 4,
                }}
              >
                {visiblePlayers.map((p) => {
                  const rule = playerRules[p.id];
                  const sal = site === 'DK' ? p.salaryDK : p.salaryFD;
                  const metric = simRun.playerMetrics[p.id];
                  return (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 12,
                        border: rule?.lock
                          ? '2px solid #10b981'
                          : rule?.exclude
                            ? '2px solid #ef4444'
                            : '1.5px solid #e2e8f0',
                        background: rule?.lock ? '#ecfdf5' : rule?.exclude ? '#fef2f2' : '#ffffff',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                          {p.name}{' '}
                          <span style={{ color: '#64748b', fontSize: 11 }}>
                            {p.pos} • {p.team}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>
                          ${sal.toLocaleString()} • Proj {metric ? metric.blendedProj.toFixed(1) : p.projHouse}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => toggleRule(p.id, 'lock')}
                          title="Must-Have Player"
                          className="btn-pop"
                          style={{
                            padding: '5px 8px',
                            borderRadius: 8,
                            border: 'none',
                            background: rule?.lock ? '#10b981' : '#e2e8f0',
                            color: rule?.lock ? '#ffffff' : '#334155',
                            fontWeight: 900,
                            fontSize: 11,
                          }}
                        >
                          🔒
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleRule(p.id, 'exclude')}
                          title="Skip Player"
                          className="btn-pop"
                          style={{
                            padding: '5px 8px',
                            borderRadius: 8,
                            border: 'none',
                            background: rule?.exclude ? '#ef4444' : '#e2e8f0',
                            color: rule?.exclude ? '#ffffff' : '#334155',
                            fontWeight: 900,
                            fontSize: 11,
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* STEP 2: PICK CONTEST & BUILD */}
      <section className="card-bright" style={{ padding: 18 }}>
        <span
          style={{
            background: '#10b981',
            color: '#ffffff',
            padding: '3px 10px',
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 900,
          }}
        >
          STEP 2 OF 3
        </span>
        <h2 style={{ margin: '6px 0 12px', fontSize: 19, fontWeight: 900, color: '#0f172a' }}>
          Choose Your Contest &amp; Build Lineups
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 10,
            marginBottom: 14,
          }}
        >
          {CONTEST_OPTIONS.map((c) => {
            const active = contestPreset === c.preset;
            return (
              <button
                key={c.preset}
                type="button"
                onClick={() => setContestPreset(c.preset)}
                className="btn-pop"
                style={{
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 14,
                  border: active ? `2.5px solid ${c.color}` : '2px solid #e2e8f0',
                  background: active ? c.color : '#f8fafc',
                  color: active ? '#ffffff' : '#0f172a',
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 900 }}>{c.label}</div>
                <div style={{ fontSize: 11, fontWeight: 700, opacity: active ? 0.92 : 0.7, marginTop: 2 }}>
                  {c.desc}
                </div>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#334155' }}>How many lineups?</span>
            {[1, 3, 5, 10, 20].map((n) => {
              const lockedByFree = !isProUnlocked && n > 3;
              const active = effectiveLineupCount === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    if (lockedByFree) {
                      onOpenProModal();
                    } else {
                      setTargetLineups(n);
                    }
                  }}
                  className="btn-pop"
                  style={{
                    padding: '8px 13px',
                    borderRadius: 11,
                    border: active ? '2px solid #1d4ed8' : '1.5px solid #cbd5e1',
                    background: active ? '#2563eb' : lockedByFree ? '#fef3c7' : '#ffffff',
                    color: active ? '#ffffff' : '#0f172a',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  {n} {lockedByFree ? '👑' : ''}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {slate.newsShocks.length > 0 && (
              <button
                type="button"
                onClick={handleRunLateSwap}
                className="btn-pop"
                style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  border: '2px solid #f59e0b',
                  background: '#fef3c7',
                  color: '#92400e',
                  fontWeight: 900,
                  fontSize: 13,
                }}
              >
                🚨 1-Click Late Swap {!isProUnlocked ? '👑' : ''}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setBuildSeed((s) => s + 17);
                onNotify(`🚀 Re-simulated 1,500 games & built ${effectiveLineupCount} fresh lineups!`);
              }}
              className="btn-pop"
              style={{
                padding: '12px 22px',
                borderRadius: 14,
                border: 'none',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: 14,
                boxShadow: '0 6px 16px rgba(16, 185, 129, 0.3)',
              }}
            >
              🚀 BUILD MY LINEUPS!
            </button>
          </div>
        </div>

        {lastSwapMsg && (
          <div
            style={{
              marginTop: 12,
              padding: '10px 14px',
              borderRadius: 12,
              background: '#fef3c7',
              border: '2px solid #f59e0b',
              color: '#92400e',
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            {lastSwapMsg}
          </div>
        )}
      </section>

      {/* STEP 3: YOUR WINNING LINEUPS */}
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
            <span
              style={{
                background: '#f97316',
                color: '#ffffff',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 900,
              }}
            >
              STEP 3 OF 3
            </span>
            <h2 style={{ margin: '6px 0 0', fontSize: 19, fontWeight: 900, color: '#0f172a' }}>
              Your Best {selectedLineups.length} {slate.label} Lineups ({site})
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: '#475569', fontWeight: 700 }}>
              Portfolio Mix Grade: <strong style={{ color: '#059669' }}>{portfolioSummary.diversificationGrade}</strong> •
              Salary Cap ${rosterCfg.salaryCap.toLocaleString()} • 1,500 simulated games
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              onClick={() => setFlashbackSeed(Math.floor(Math.random() * 9000) + 100)}
              className="btn-pop"
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                border: 'none',
                background: '#7c3aed',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              🎮 Run Mock Game Test
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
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
              ⬇️ Download {site} CSV {!isProUnlocked ? '👑' : ''}
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: 14,
          }}
        >
          {selectedLineups.map((lu, idx) => {
            const g = computeGrade(lu);
            return (
              <div
                key={lu.id}
                style={{
                  border: '2px solid #e2e8f0',
                  borderRadius: 16,
                  padding: 14,
                  background: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: '#0f172a' }}>Lineup #{idx + 1}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>
                      {lu.stackLabel} • ~{lu.estDupes.toFixed(1)} expected copies
                    </div>
                  </div>
                  <span
                    style={{
                      background: g.bg,
                      color: '#ffffff',
                      padding: '5px 11px',
                      borderRadius: 10,
                      fontWeight: 900,
                      fontSize: 13,
                    }}
                  >
                    Grade {g.grade}
                  </span>
                </div>

                {/* 3 Quick Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      padding: '6px 4px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>Proj Pts</div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#2563eb' }}>
                      {lu.projSum.toFixed(1)}
                    </div>
                  </div>
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      padding: '6px 4px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>Cash Chance</div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#059669' }}>
                      {lu.cashPct.toFixed(1)}%
                    </div>
                  </div>
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      padding: '6px 4px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>Salary Left</div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#0f172a' }}>
                      ${(lu.salaryCap - lu.salary).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Roster Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {lu.slots.map((s, sIdx) => (
                    <div
                      key={`${lu.id}_${sIdx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        padding: '6px 10px',
                        fontSize: 12,
                      }}
                    >
                      <span>
                        <strong
                          style={{
                            color: s.slot === 'CPT' ? '#ea580c' : '#2563eb',
                            marginRight: 6,
                          }}
                        >
                          {s.slot}
                        </strong>
                        <strong>{s.player.name}</strong>{' '}
                        <span style={{ color: '#64748b', fontSize: 11 }}>({s.player.team})</span>
                      </span>
                      <span style={{ fontWeight: 800, color: '#334155' }}>
                        ${s.salary.toLocaleString()} • {s.blendedProj.toFixed(1)}p
                      </span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setChartLineup(lu)}
                    className="btn-pop"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: '1.5px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#1e293b',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    📈 Win Chart
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveLineup(lu, slate.label, contest.name)}
                    className="btn-pop"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#10b981',
                      color: '#ffffff',
                      fontWeight: 900,
                      fontSize: 12,
                    }}
                  >
                    💾 Save Lineup
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* WIN CHART MODAL */}
      {chartLineup && (
        <div className="modal-backdrop" onClick={() => setChartLineup(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '2px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                📈 Lineup Score Range (1,500 Simulated Games)
              </h3>
              <button
                type="button"
                onClick={() => setChartLineup(null)}
                className="btn-pop"
                style={{
                  padding: '7px 14px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 800,
                }}
              >
                ✕ Close
              </button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div className="pill-inset" style={{ padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Bad Day (Floor)</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#ef4444' }}>
                    {chartLineup.p10.toFixed(1)} pts
                  </div>
                </div>
                <div className="pill-inset" style={{ padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Average Day</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#2563eb' }}>
                    {chartLineup.p50.toFixed(1)} pts
                  </div>
                </div>
                <div className="pill-inset" style={{ padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Boom Day (Ceiling)</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#059669' }}>
                    {chartLineup.p90.toFixed(1)} pts
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 4,
                  height: 140,
                  padding: 12,
                  background: '#f8fafc',
                  borderRadius: 14,
                  border: '1.5px solid #e2e8f0',
                }}
              >
                {(() => {
                  const maxC = Math.max(1, ...chartLineup.histogram.map((b) => b.count));
                  return chartLineup.histogram.map((b, i) => (
                    <div
                      key={i}
                      title={`${b.bin} pts (${b.count} sims)`}
                      style={{
                        flex: 1,
                        height: `${Math.max(6, (b.count / maxC) * 100)}%`,
                        borderRadius: '6px 6px 2px 2px',
                        background:
                          b.bin >= chartLineup.firstPlaceLine
                            ? '#f97316'
                            : b.bin >= chartLineup.cashLine
                              ? '#10b981'
                              : '#94a3b8',
                      }}
                    />
                  ));
                })()}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                🟩 Green bars beat the Cash Line ({chartLineup.cashLine.toFixed(1)} pts) • 🟧 Orange bars reach
                1st-Place territory ({chartLineup.firstPlaceLine.toFixed(1)}+ pts).
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MOCK GAME FLASHBACK MODAL */}
      {flashbackResult && (
        <div className="modal-backdrop" onClick={() => setFlashbackSeed(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '2px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                🎮 Practice Mock Game Results ({slate.label})
              </h3>
              <button
                type="button"
                onClick={() => setFlashbackSeed(null)}
                className="btn-pop"
                style={{
                  padding: '7px 14px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 800,
                }}
              >
                ✕ Close
              </button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div className="pill-inset" style={{ padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Your Best Score</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#2563eb' }}>
                    {flashbackResult.userBestLineup.actualScore.toFixed(1)}
                  </div>
                </div>
                <div className="pill-inset" style={{ padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Cash Line</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#059669' }}>
                    {flashbackResult.cashLineActual.toFixed(1)}
                  </div>
                </div>
                <div className="pill-inset" style={{ padding: 12, textAlign: 'center' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Process Grade</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: '#f97316' }}>
                    {flashbackResult.processGrade}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {flashbackResult.diagnostics.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: d.type === 'good' ? '#ecfdf5' : d.type === 'warn' ? '#fef3c7' : '#fef2f2',
                      border: '1.5px solid #e2e8f0',
                      fontSize: 13,
                    }}
                  >
                    <strong>{d.title}:</strong> {d.detail}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setFlashbackSeed(Math.floor(Math.random() * 9000) + 100)}
                className="btn-pop"
                style={{
                  padding: '11px 16px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#7c3aed',
                  color: '#ffffff',
                  fontWeight: 900,
                }}
              >
                🎲 Simulate Another Mock Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
