import React, { useMemo, useState } from 'react';
import {
  calcSinglePayout,
  formatAmericanOdds,
  type BetSlipPick,
  type BettingGame,
  type BettingSport,
} from '../data/games';

interface GamesExplorerProps {
  games: BettingGame[];
  liveCount: number;
  loadingLive: boolean;
  stake: number;
  slipPicks: BetSlipPick[];
  onRefreshLive: () => void;
  onChangeStake: (stake: number) => void;
  onTogglePick: (pick: BetSlipPick) => void;
  onOpenDfsForGame: (game: BettingGame) => void;
  onOpenSlipModal: () => void;
}

type SportFilter = 'ALL' | 'TONIGHT' | BettingSport | 'VALUE';
type SortMode = 'BEST' | 'TIME' | 'TOTAL';

const SPORT_BADGE: Record<BettingSport, { bg: string; emoji: string }> = {
  NFL: { bg: '#ea580c', emoji: '🏈' },
  NBA: { bg: '#10b981', emoji: '🏀' },
  NHL: { bg: '#0284c7', emoji: '🏒' },
  NCAAF: { bg: '#d97706', emoji: '🏟️' },
  NCAAB: { bg: '#7c3aed', emoji: '🎓' },
};

export const GamesExplorer: React.FC<GamesExplorerProps> = ({
  games,
  liveCount,
  loadingLive,
  stake,
  slipPicks,
  onRefreshLive,
  onChangeStake,
  onTogglePick,
  onOpenDfsForGame,
  onOpenSlipModal,
}) => {
  const [sportFilter, setSportFilter] = useState<SportFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('BEST');
  const [search, setSearch] = useState('');
  const [activePropsGame, setActivePropsGame] = useState<BettingGame | null>(null);

  const slipIds = useMemo(() => new Set(slipPicks.map((p) => p.id)), [slipPicks]);

  const counts = useMemo(() => {
    const c = { ALL: games.length, TONIGHT: 0, NFL: 0, NBA: 0, NHL: 0, NCAAF: 0, NCAAB: 0, VALUE: 0 };
    for (const g of games) {
      c[g.sport] = (c[g.sport] || 0) + 1;
      if (g.isToday) c.TONIGHT++;
      if (g.bestBet.isBestValue) c.VALUE++;
    }
    return c;
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = games.filter((g) => {
      if (sportFilter === 'TONIGHT' && !g.isToday) return false;
      if (sportFilter === 'VALUE' && !g.bestBet.isBestValue) return false;
      if (
        sportFilter !== 'ALL' &&
        sportFilter !== 'TONIGHT' &&
        sportFilter !== 'VALUE' &&
        g.sport !== sportFilter
      ) {
        return false;
      }
      if (
        q &&
        !`${g.matchup} ${g.away} ${g.home} ${g.awayAbbr} ${g.homeAbbr} ${g.bestBet.label}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'TIME') return a.startHour - b.startHour;
      if (sortMode === 'TOTAL') return b.total - a.total;
      if (Boolean(a.isToday) !== Boolean(b.isToday)) return a.isToday ? -1 : 1;
      return b.bestBet.valueScore - a.bestBet.valueScore;
    });
  }, [games, sportFilter, sortMode, search]);

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* TOP FILTER & SEARCH CARD */}
      <section className="card-bright" style={{ padding: 18 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#0f172a' }}>
              🔍 Today&apos;s Live Games — {todayLabel}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569', fontWeight: 600 }}>
              Tap <strong style={{ color: '#047857' }}>⚡ Build Lineup</strong> on ANY game below to load that exact
              game&apos;s live roster, or tap <strong style={{ color: '#b45309' }}>⭐ Add Pick</strong> for your slip.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              onClick={onRefreshLive}
              disabled={loadingLive}
              className="btn-pop"
              style={{
                padding: '9px 14px',
                borderRadius: 12,
                border: '2px solid #bfdbfe',
                background: '#eff6ff',
                color: '#1d4ed8',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              {loadingLive
                ? '⏳ Refreshing Live Odds...'
                : liveCount > 0
                  ? `🟢 Live Feed Active (${liveCount}) • Refresh`
                  : '🔄 Refresh Live Odds'}
            </button>
            <button
              type="button"
              onClick={onOpenSlipModal}
              className="btn-pop"
              style={{
                padding: '9px 16px',
                borderRadius: 12,
                border: '2px solid #ca8a04',
                background: '#facc15',
                color: '#0f172a',
                fontWeight: 900,
                fontSize: 13,
              }}
            >
              🧾 My Bet Slip ({slipPicks.length})
            </button>
          </div>
        </div>

        {/* Sport Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {(
            [
              { id: 'ALL', label: `🔥 All Live (${counts.ALL})`, activeBg: '#2563eb' },
              ...(counts.TONIGHT > 0
                ? [{ id: 'TONIGHT' as const, label: `🌙 Tonight Only (${counts.TONIGHT})`, activeBg: '#0f172a' }]
                : []),
              { id: 'NBA', label: `🏀 NBA (${counts.NBA})`, activeBg: '#10b981' },
              { id: 'NHL', label: `🏒 NHL (${counts.NHL})`, activeBg: '#0284c7' },
              { id: 'NFL', label: `🏈 NFL (${counts.NFL})`, activeBg: '#ea580c' },
              ...(counts.NCAAF > 0
                ? [{ id: 'NCAAF' as const, label: `🏟️ Bowl Games (${counts.NCAAF})`, activeBg: '#d97706' }]
                : []),
              ...(counts.NCAAB > 0
                ? [{ id: 'NCAAB' as const, label: `🎓 College (${counts.NCAAB})`, activeBg: '#7c3aed' }]
                : []),
              { id: 'VALUE', label: `⭐ Best Value (${counts.VALUE})`, activeBg: '#eab308' },
            ] as Array<{ id: SportFilter; label: string; activeBg: string }>
          ).map((f) => {
            const active = sportFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSportFilter(f.id)}
                className="btn-pop"
                style={{
                  padding: '9px 14px',
                  borderRadius: 14,
                  border: active ? '2px solid transparent' : '2px solid #cbd5e1',
                  background: active ? f.activeBg : '#ffffff',
                  color: active ? (f.id === 'VALUE' ? '#0f172a' : '#ffffff') : '#1e293b',
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Sort Buttons + Search */}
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
                { id: 'BEST', label: '🔥 Best Picks First' },
                { id: 'TIME', label: '⏰ Earliest Games' },
                { id: 'TOTAL', label: '💥 Highest Scoring' },
              ] as Array<{ id: SortMode; label: string }>
            ).map((s) => {
              const active = sortMode === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortMode(s.id)}
                  className="btn-pop"
                  style={{
                    padding: '7px 13px',
                    borderRadius: 11,
                    border: active ? '2px solid #1d4ed8' : '1.5px solid #cbd5e1',
                    background: active ? '#2563eb' : '#f8fafc',
                    color: active ? '#ffffff' : '#334155',
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team (e.g. Lakers, Texans, Rockets)..."
            style={{
              width: 280,
              maxWidth: '100%',
              padding: '8px 13px',
              borderRadius: 12,
              border: '2px solid #cbd5e1',
              background: '#f8fafc',
              fontSize: 13,
              fontWeight: 600,
              color: '#0f172a',
            }}
          />
        </div>
      </section>

      {/* GAME CARDS GRID */}
      {filteredGames.length === 0 ? (
        <div className="card-bright" style={{ padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔎</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>No games match that filter</div>
          <button
            type="button"
            onClick={() => {
              setSportFilter('ALL');
              setSearch('');
            }}
            className="btn-pop"
            style={{
              marginTop: 12,
              padding: '9px 18px',
              borderRadius: 12,
              border: 'none',
              background: '#2563eb',
              color: '#ffffff',
              fontWeight: 800,
            }}
          >
            Show All Live Games
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: 14,
          }}
        >
          {filteredGames.map((game) => {
            const badge = SPORT_BADGE[game.sport] || SPORT_BADGE.NBA;
            const bestPickId = `best_${game.id}`;
            const inSlip = slipIds.has(bestPickId);
            const payout = calcSinglePayout(stake, game.bestBet.odds);

            return (
              <article
                key={game.id}
                className="card-bright"
                style={{
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  {/* Card Top Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span
                        style={{
                          background: badge.bg,
                          color: '#ffffff',
                          padding: '4px 10px',
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 900,
                        }}
                      >
                        {badge.emoji} {game.sport}
                      </span>
                      {game.isToday && (
                        <span
                          style={{
                            background: '#dcfce7',
                            color: '#15803d',
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 10,
                            fontWeight: 900,
                          }}
                        >
                          TONIGHT
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: game.isLive ? '#dc2626' : '#475569',
                      }}
                    >
                      {game.isLive ? '🔴 LIVE • ' : '⏰ '}
                      {game.time}
                    </span>
                  </div>

                  {/* Matchup */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: '#0f172a' }}>
                      {game.matchup}
                    </h3>
                    {game.scoreSummary && (
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 900,
                          background: '#fee2e2',
                          color: '#b91c1c',
                          padding: '3px 8px',
                          borderRadius: 8,
                        }}
                      >
                        {game.scoreSummary}
                      </span>
                    )}
                  </div>

                  {/* 3 Quick Odds Pills */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 8,
                      marginBottom: 12,
                    }}
                  >
                    <div className="pill-inset" style={{ padding: '8px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>Spread / Line</div>
                      <div style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
                        {game.spread}
                      </div>
                    </div>
                    <div className="pill-inset" style={{ padding: '8px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>Total</div>
                      <div style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
                        O/U {game.total}
                      </div>
                    </div>
                    <div className="pill-inset" style={{ padding: '8px 6px', textAlign: 'center' }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b' }}>Win Chance</div>
                      <div style={{ fontSize: 12, fontWeight: 900, color: '#059669', marginTop: 2 }}>
                        {game.favTeam.split(' ').slice(-1)[0]} {game.favWinPct}%
                      </div>
                    </div>
                  </div>

                  {/* Highlighted Best Pick Box */}
                  <div
                    style={{
                      background: '#ecfdf5',
                      border: '2px solid #a7f3d0',
                      borderRadius: 14,
                      padding: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 900, color: '#047857' }}>
                        {game.bestBet.tag}
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 900,
                          color: '#1d4ed8',
                          background: '#dbeafe',
                          padding: '2px 8px',
                          borderRadius: 8,
                        }}
                      >
                        {formatAmericanOdds(game.bestBet.odds)}
                      </span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#0f172a' }}>
                      {game.bestBet.label}
                    </div>
                    <div style={{ fontSize: 12, color: '#334155', marginTop: 4, lineHeight: 1.4 }}>
                      {game.bestBet.why}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#059669', marginTop: 6 }}>
                      💵 Bet ${stake} → Pays ${payout.total.toFixed(2)} (+${payout.profit.toFixed(2)} profit)
                    </div>
                  </div>
                </div>

                {/* 3 Bright Action Buttons */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setActivePropsGame(game)}
                    className="btn-pop"
                    style={{
                      flex: 1,
                      minWidth: 100,
                      padding: '10px 10px',
                      borderRadius: 12,
                      border: 'none',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    🎯 Props &amp; Odds
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onTogglePick({
                        id: bestPickId,
                        gameId: game.id,
                        sport: game.sport,
                        matchup: game.matchup,
                        label: game.bestBet.label,
                        odds: game.bestBet.odds,
                      })
                    }
                    className="btn-pop"
                    style={{
                      flex: 1,
                      minWidth: 96,
                      padding: '10px 10px',
                      borderRadius: 12,
                      border: 'none',
                      background: inSlip ? '#10b981' : '#facc15',
                      color: inSlip ? '#ffffff' : '#0f172a',
                      fontWeight: 900,
                      fontSize: 12,
                    }}
                  >
                    {inSlip ? '✓ In Slip' : '⭐ Add Pick'}
                  </button>
                  {(game.sport === 'NBA' || game.sport === 'NHL' || game.sport === 'NFL') && (
                    <button
                      type="button"
                      onClick={() => onOpenDfsForGame(game)}
                      className="btn-pop"
                      style={{
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: 'none',
                        background: '#10b981',
                        color: '#ffffff',
                        fontWeight: 900,
                        fontSize: 12,
                      }}
                    >
                      ⚡ Build Lineup
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* PROPS & ODDS MODAL */}
      {activePropsGame && (
        <div className="modal-backdrop" onClick={() => setActivePropsGame(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                position: 'sticky',
                top: 0,
                background: '#ffffff',
                padding: '14px 18px',
                borderBottom: '2px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0f172a' }}>
                  🎯 {activePropsGame.matchup} — Props &amp; Payouts
                </h3>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginTop: 2 }}>
                  {activePropsGame.time} • {activePropsGame.spread} • O/U {activePropsGame.total}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePropsGame(null)}
                className="btn-pop"
                style={{
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  padding: '8px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 12,
                }}
              >
                ✕ Close
              </button>
            </div>

            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Instant Stake Switcher */}
              <div
                style={{
                  background: '#eff6ff',
                  border: '2px solid #bfdbfe',
                  borderRadius: 14,
                  padding: 12,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 800, color: '#1e40af' }}>
                  💵 Pick your bet size to preview instant payouts:
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[10, 25, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onChangeStake(amt)}
                      className="btn-pop"
                      style={{
                        padding: '6px 12px',
                        borderRadius: 10,
                        border: stake === amt ? '2px solid #1d4ed8' : '1.5px solid #93c5fd',
                        background: stake === amt ? '#2563eb' : '#ffffff',
                        color: stake === amt ? '#ffffff' : '#1e40af',
                        fontWeight: 900,
                        fontSize: 12,
                      }}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Props List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activePropsGame.props.map((prop) => {
                  const pickId = `prop_${prop.id}`;
                  const added = slipIds.has(pickId);
                  const pay = calcSinglePayout(stake, prop.odds);
                  return (
                    <div
                      key={prop.id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: 13,
                        borderRadius: 14,
                        border: added ? '2px solid #10b981' : '1.5px solid #cbd5e1',
                        background: added ? '#ecfdf5' : '#f8fafc',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 900, color: '#0f172a' }}>
                          {prop.label}{' '}
                          <span style={{ color: '#2563eb' }}>({formatAmericanOdds(prop.odds)})</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#475569', fontWeight: 600, marginTop: 3 }}>
                          {prop.edge} • <strong style={{ color: '#059669' }}>Bet ${stake} → Pays ${pay.total.toFixed(2)}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onTogglePick({
                            id: pickId,
                            gameId: activePropsGame.id,
                            sport: activePropsGame.sport,
                            matchup: activePropsGame.matchup,
                            label: prop.label,
                            odds: prop.odds,
                          })
                        }
                        className="btn-pop"
                        style={{
                          padding: '8px 14px',
                          borderRadius: 11,
                          border: 'none',
                          background: added ? '#10b981' : '#facc15',
                          color: added ? '#ffffff' : '#0f172a',
                          fontWeight: 900,
                          fontSize: 12,
                        }}
                      >
                        {added ? '✓ Added to Slip' : '⭐ Add to Slip'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
