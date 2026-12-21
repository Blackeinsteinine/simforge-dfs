import React, { useMemo } from 'react';
import type { User } from 'firebase/auth';
import { formatAmericanOdds } from '../data/games';
import type { SlipStatus, StoredBetSlip, StoredLineup } from '../services/firestoreService';

interface BetTrackerViewProps {
  user: User | null;
  slips: StoredBetSlip[];
  lineups: StoredLineup[];
  onSignIn: () => void;
  onUpdateSlipStatus: (slip: StoredBetSlip, status: SlipStatus) => void;
  onDeleteSlip: (slipId: string) => void;
  onShareSlip: (slip: StoredBetSlip) => void;
  onDeleteLineup: (lineupId: string) => void;
  onDownloadSavedLineupCsv: (lineup: StoredLineup) => void;
  onGoToGames: () => void;
  onGoToDfs: () => void;
}

export const BetTrackerView: React.FC<BetTrackerViewProps> = ({
  user,
  slips,
  lineups,
  onSignIn,
  onUpdateSlipStatus,
  onDeleteSlip,
  onShareSlip,
  onDeleteLineup,
  onDownloadSavedLineupCsv,
  onGoToGames,
  onGoToDfs,
}) => {
  const stats = useMemo(() => {
    let won = 0;
    let lost = 0;
    let push = 0;
    let pending = 0;
    let stakedSettled = 0;
    let netProfit = 0;

    for (const s of slips) {
      if (s.status === 'WON') {
        won++;
        stakedSettled += s.stake;
        netProfit += s.netProfit;
      } else if (s.status === 'LOST') {
        lost++;
        stakedSettled += s.stake;
        netProfit += s.netProfit;
      } else if (s.status === 'PUSH') {
        push++;
      } else {
        pending++;
      }
    }

    const decided = won + lost;
    const winRate = decided > 0 ? (won / decided) * 100 : 0;
    const roi = stakedSettled > 0 ? (netProfit / stakedSettled) * 100 : 0;

    // Streak on most recent decided slips
    let streak = 0;
    let streakType: 'W' | 'L' | '' = '';
    for (const s of slips) {
      if (s.status !== 'WON' && s.status !== 'LOST') continue;
      const t = s.status === 'WON' ? 'W' : 'L';
      if (!streakType) {
        streakType = t;
        streak = 1;
      } else if (streakType === t) {
        streak++;
      } else {
        break;
      }
    }

    return {
      won,
      lost,
      push,
      pending,
      winRate,
      netProfit,
      roi,
      streakLabel: streak > 0 ? `${streak}${streakType}` : '—',
    };
  }, [slips]);

  if (!user) {
    return (
      <section className="card-bright" style={{ padding: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 44, marginBottom: 10 }}>📊</div>
        <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: '#0f172a' }}>
          Track Your Wins, Profit &amp; Saved Lineups
        </h2>
        <p
          style={{
            margin: '10px auto 20px',
            maxWidth: 520,
            fontSize: 14,
            color: '#475569',
            fontWeight: 600,
            lineHeight: 1.5,
          }}
        >
          Sign in with Google to save your Bet Slips across phone and computer, mark picks Won or Lost in 1 click,
          and keep all your favorite DFS lineups in one place.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="btn-pop"
          style={{
            padding: '14px 26px',
            borderRadius: 16,
            border: 'none',
            background: '#2563eb',
            color: '#ffffff',
            fontWeight: 900,
            fontSize: 15,
            boxShadow: '0 8px 20px rgba(37, 99, 235, 0.28)',
          }}
        >
          🔐 Sign in with Google to Open My Tracker
        </button>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* SUMMARY SCORECARD */}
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
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: '#0f172a' }}>
              📊 My Bet Tracker — {user.displayName || user.email}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569', fontWeight: 600 }}>
              Tap <strong>✅ Won</strong> or <strong>❌ Lost</strong> on any saved slip below to automatically update your profit and record.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={onGoToGames}
              className="btn-pop"
              style={{
                padding: '9px 14px',
                borderRadius: 12,
                border: 'none',
                background: '#f97316',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              + Track New Bet
            </button>
            <button
              type="button"
              onClick={onGoToDfs}
              className="btn-pop"
              style={{
                padding: '9px 14px',
                borderRadius: 12,
                border: 'none',
                background: '#10b981',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              + Build DFS Lineup
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10,
          }}
        >
          <div className="pill-inset" style={{ padding: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b' }}>RECORD (W-L-P)</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginTop: 4 }}>
              {stats.won}-{stats.lost}-{stats.push}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
              {stats.pending} Pending
            </div>
          </div>

          <div className="pill-inset" style={{ padding: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b' }}>NET PROFIT / LOSS</div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 900,
                color: stats.netProfit > 0 ? '#059669' : stats.netProfit < 0 ? '#dc2626' : '#0f172a',
                marginTop: 4,
              }}
            >
              {stats.netProfit >= 0 ? `+$${stats.netProfit.toFixed(2)}` : `-$${Math.abs(stats.netProfit).toFixed(2)}`}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
              ROI: {stats.roi >= 0 ? '+' : ''}
              {stats.roi.toFixed(1)}%
            </div>
          </div>

          <div className="pill-inset" style={{ padding: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b' }}>WIN RATE</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#2563eb', marginTop: 4 }}>
              {stats.winRate.toFixed(1)}%
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Streak: {stats.streakLabel}</div>
          </div>

          <div className="pill-inset" style={{ padding: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b' }}>SAVED DFS LINEUPS</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#7c3aed', marginTop: 4 }}>
              {lineups.length}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>Ready for CSV Export</div>
          </div>
        </div>
      </section>

      {/* SAVED BET SLIPS */}
      <section className="card-bright" style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 900, color: '#0f172a' }}>
          🧾 My Saved Bet Slips ({slips.length})
        </h3>
        {slips.length === 0 ? (
          <div className="pill-inset" style={{ padding: 24, textAlign: 'center', color: '#475569', fontWeight: 700 }}>
            No tracked bets yet! Pick any game on <strong>Today&apos;s Games &amp; Bets</strong> and tap{' '}
            <strong>💾 Save Slip to My Tracker</strong>.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {slips.map((slip) => {
              const statusColors: Record<SlipStatus, { bg: string; fg: string; label: string }> = {
                PENDING: { bg: '#fef3c7', fg: '#b45309', label: '⏳ PENDING' },
                WON: { bg: '#d1fae5', fg: '#047857', label: '✅ WON' },
                LOST: { bg: '#fee2e2', fg: '#b91c1c', label: '❌ LOST' },
                PUSH: { bg: '#e2e8f0', fg: '#334155', label: '🤝 PUSH' },
              };
              const st = statusColors[slip.status];
              return (
                <div
                  key={slip.id}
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
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div>
                      <span
                        style={{
                          background: st.bg,
                          color: st.fg,
                          padding: '3px 9px',
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 900,
                          marginRight: 8,
                        }}
                      >
                        {st.label}
                      </span>
                      <strong style={{ fontSize: 15, color: '#0f172a' }}>{slip.title}</strong>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: '#1d4ed8' }}>
                      {slip.betType} ({formatAmericanOdds(slip.combinedOdds)}) • ${slip.stake} → $
                      {slip.potentialPayout.toFixed(2)}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {slip.picks.map((p, i) => (
                      <span
                        key={`${slip.id}_${i}`}
                        style={{
                          background: '#ffffff',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: 10,
                          padding: '5px 10px',
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#1e293b',
                        }}
                      >
                        [{p.sport}] {p.label} ({formatAmericanOdds(p.odds)})
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    {(['WON', 'LOST', 'PUSH', 'PENDING'] as SlipStatus[]).map((target) => (
                      <button
                        key={target}
                        type="button"
                        onClick={() => onUpdateSlipStatus(slip, target)}
                        className="btn-pop"
                        style={{
                          padding: '6px 11px',
                          borderRadius: 10,
                          border: slip.status === target ? '2px solid #0f172a' : '1.5px solid #cbd5e1',
                          background:
                            target === 'WON'
                              ? '#10b981'
                              : target === 'LOST'
                                ? '#ef4444'
                                : target === 'PUSH'
                                  ? '#64748b'
                                  : '#f59e0b',
                          color: '#ffffff',
                          fontWeight: 800,
                          fontSize: 11,
                        }}
                      >
                        {target === 'WON'
                          ? '✅ Mark Won'
                          : target === 'LOST'
                            ? '❌ Mark Lost'
                            : target === 'PUSH'
                              ? '🤝 Push'
                              : '⏳ Pending'}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => onShareSlip(slip)}
                      className="btn-pop"
                      style={{
                        marginLeft: 'auto',
                        padding: '6px 12px',
                        borderRadius: 10,
                        border: 'none',
                        background: '#7c3aed',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: 11,
                      }}
                    >
                      📤 Share Card
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSlip(slip.id)}
                      className="btn-pop"
                      style={{
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: '1.5px solid #fecaca',
                        background: '#ffffff',
                        color: '#dc2626',
                        fontWeight: 800,
                        fontSize: 11,
                      }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SAVED DFS LINEUPS */}
      <section className="card-bright" style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 900, color: '#0f172a' }}>
          ⚡ My Saved DFS Lineups ({lineups.length})
        </h3>
        {lineups.length === 0 ? (
          <div className="pill-inset" style={{ padding: 24, textAlign: 'center', color: '#475569', fontWeight: 700 }}>
            No saved DFS lineups yet! Build lineups in <strong>⚡ Build DFS Lineups</strong> and tap{' '}
            <strong>💾 Save Lineup</strong> on any card.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: 12,
            }}
          >
            {lineups.map((lu) => (
              <div
                key={lu.id}
                style={{
                  border: '2px solid #e2e8f0',
                  borderRadius: 16,
                  padding: 14,
                  background: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 900, color: '#0f172a' }}>
                      {lu.slateLabel} ({lu.site})
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>
                      {lu.projPoints.toFixed(1)} Proj • ${lu.salary.toLocaleString()} / $
                      {lu.salaryCap.toLocaleString()}
                    </div>
                  </div>
                  <span
                    style={{
                      background: '#10b981',
                      color: '#ffffff',
                      padding: '4px 10px',
                      borderRadius: 10,
                      fontWeight: 900,
                      fontSize: 13,
                    }}
                  >
                    Grade {lu.grade}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {lu.players.map((p, idx) => (
                    <div
                      key={`${lu.id}_${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        background: '#ffffff',
                        padding: '5px 9px',
                        borderRadius: 8,
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <span>
                        <strong style={{ color: '#2563eb' }}>{p.slot}</strong> {p.name}{' '}
                        <span style={{ color: '#64748b' }}>({p.team})</span>
                      </span>
                      <span style={{ fontWeight: 800 }}>${p.salary.toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => onDownloadSavedLineupCsv(lu)}
                    className="btn-pop"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    ⬇️ Download CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLineup(lu.id)}
                    className="btn-pop"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #fecaca',
                      background: '#ffffff',
                      color: '#dc2626',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
