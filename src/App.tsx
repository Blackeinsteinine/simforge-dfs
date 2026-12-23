import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BetTrackerView } from './components/BetTrackerView';
import { GamesExplorer } from './components/GamesExplorer';
import { BetSlipModal, LegalModal, ProModal, ShareCardModal } from './components/Modals';
import { PickemPropsView } from './components/PickemPropsView';
import { SimpleDfsBuilder } from './components/SimpleDfsBuilder';
import {
  calcParlayPayout,
  calcSinglePayout,
  FALLBACK_GAMES,
  loadTodayGames,
  type BetSlipPick,
  type BettingGame,
} from './data/games';
import {
  auth,
  getStandaloneUrl,
  normalizeLocalhostIfNeeded,
  signInWithGooglePopup,
  signOutUser,
} from './firebase';
import {
  createBetSlipRecord,
  createSavedLineupRecord,
  deleteBetSlipRecord,
  deleteSavedLineupRecord,
  saveProWaitlistPreference,
  subscribeUserBetSlips,
  subscribeUserLineups,
  subscribeUserProPlan,
  updateBetSlipStatus,
  type ProWaitlistDoc,
  type SlipStatus,
  type StoredBetSlip,
  type StoredLineup,
} from './services/firestoreService';
import type { SimulatedLineup, Site, Sport } from './types/dfs';
import { buildShareText, type ShareCardPayload } from './utils/shareCard';

type AppTab = 'GAMES' | 'PICKEM' | 'DFS' | 'TRACKER';

export default function App() {
  const [tab, setTab] = useState<AppTab>('GAMES');
  const [user, setUser] = useState<User | null>(null);
  const [authBanner, setAuthBanner] = useState<{ msg: string; showExternalLink: boolean } | null>(null);

  // Live Games state
  const [games, setGames] = useState<BettingGame[]>(FALLBACK_GAMES);
  const [liveCount, setLiveCount] = useState<number>(0);
  const [loadingLive, setLoadingLive] = useState<boolean>(false);

  // DFS state
  const [dfsSport, setDfsSport] = useState<Sport>('NBA');
  const [dfsSite, setDfsSite] = useState<Site>('DK');
  const [selectedDfsEventId, setSelectedDfsEventId] = useState<string | undefined>(undefined);
  const [selectedDfsMode, setSelectedDfsMode] = useState<'FULL' | 'SINGLE'>('FULL');

  // Active Bet Slip state
  const [slipPicks, setSlipPicks] = useState<BetSlipPick[]>([]);
  const [stake, setStake] = useState<number>(25);
  const [slipModalOpen, setSlipModalOpen] = useState<boolean>(false);
  const [savingSlip, setSavingSlip] = useState<boolean>(false);

  // Cloud-synced user data (attached strictly inside onAuthStateChanged)
  const [savedSlips, setSavedSlips] = useState<StoredBetSlip[]>([]);
  const [savedLineups, setSavedLineups] = useState<StoredLineup[]>([]);
  const [savedProPlan, setSavedProPlan] = useState<ProWaitlistDoc | null>(null);

  // Modals & UI feedback
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [proModalOpen, setProModalOpen] = useState<boolean>(false);
  const [legalModalOpen, setLegalModalOpen] = useState<boolean>(false);
  const [isProUnlocked, setIsProUnlocked] = useState<boolean>(true);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  // Normalize 127.0.0.1 -> localhost on load for Firebase Auth compatibility
  useEffect(() => {
    normalizeLocalhostIfNeeded();
  }, []);

  // Load live daily games on mount
  const refreshLiveGames = async (force = false) => {
    setLoadingLive(true);
    const res = await loadTodayGames(force);
    setGames(res.games);
    setLiveCount(res.liveCount);
    setLoadingLive(false);
    if (force) {
      notify(
        res.liveCount > 0
          ? `🟢 Refreshed ${res.liveCount} live daily games & odds!`
          : '✅ Showing curated Dec 21 games & props!'
      );
    }
  };

  useEffect(() => {
    void refreshLiveGames(false);
  }, []);

  // Gate all Firestore real-time listeners inside onAuthStateChanged
  useEffect(() => {
    let unsubSlips: (() => void) | null = null;
    let unsubLineups: (() => void) | null = null;
    let unsubPro: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubSlips?.();
      unsubLineups?.();
      unsubPro?.();
      unsubSlips = null;
      unsubLineups = null;
      unsubPro = null;

      setUser(currentUser);
      if (!currentUser) {
        setSavedSlips([]);
        setSavedLineups([]);
        setSavedProPlan(null);
        return;
      }

      setAuthBanner(null);
      unsubSlips = subscribeUserBetSlips(currentUser.uid, setSavedSlips);
      unsubLineups = subscribeUserLineups(currentUser.uid, setSavedLineups);
      unsubPro = subscribeUserProPlan(currentUser.uid, setSavedProPlan);
    });

    return () => {
      unsubAuth();
      unsubSlips?.();
      unsubLineups?.();
      unsubPro?.();
    };
  }, []);

  const ensureSignedInUser = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    const res = await signInWithGooglePopup();
    if (res.user) {
      setAuthBanner(null);
      notify(`👋 Welcome, ${res.user.displayName || 'Player'}!`);
      return res.user;
    }
    if (res.errorMessage) {
      setAuthBanner({
        msg: res.errorMessage,
        showExternalLink: Boolean(res.needsExternalBrowser),
      });
    }
    return null;
  };

  const handleTogglePick = (pick: BetSlipPick) => {
    setSlipPicks((prev) => {
      const exists = prev.some((p) => p.id === pick.id);
      if (exists) {
        notify(`Removed "${pick.label}" from Bet Slip`);
        return prev.filter((p) => p.id !== pick.id);
      }
      if (prev.length >= 12) {
        notify('Max 12 picks per Bet Slip!');
        return prev;
      }
      notify(`⭐ Added "${pick.label}" to Bet Slip!`);
      return [...prev, pick];
    });
  };

  const handleSaveSlipToTracker = async (betType: 'STRAIGHT' | 'PARLAY') => {
    if (slipPicks.length === 0) return;
    setSavingSlip(true);
    try {
      const signedIn = await ensureSignedInUser();
      if (!signedIn) return;

      const parlay = calcParlayPayout(stake, slipPicks);
      const single = calcSinglePayout(stake, slipPicks[0].odds);
      const isParlay = betType === 'PARLAY' && slipPicks.length >= 2;

      await createBetSlipRecord(signedIn.uid, {
        title: isParlay
          ? `${slipPicks.length}-Leg Parlay (${slipPicks.map((p) => p.sport).join('/')})`
          : slipPicks[0].label,
        betType: isParlay ? 'PARLAY' : 'STRAIGHT',
        stake,
        combinedOdds: isParlay ? parlay.combinedOdds : slipPicks[0].odds,
        potentialPayout: isParlay ? parlay.total : single.total,
        picks: slipPicks,
      });

      setSlipModalOpen(false);
      setSlipPicks([]);
      setTab('TRACKER');
      notify('💾 Bet Slip saved to My Bet Tracker!');
    } catch {
      notify('⚠️ Could not save slip. Please try again.');
    } finally {
      setSavingSlip(false);
    }
  };

  const handleSaveDfsLineup = async (
    lu: SimulatedLineup,
    slateLabel: string,
    contestName: string
  ) => {
    try {
      const signedIn = await ensureSignedInUser();
      if (!signedIn) return;
      const grade =
        lu.simRoi >= 25 && lu.estDupes <= 5
          ? 'A+'
          : lu.simRoi >= 10
            ? 'A'
            : lu.simRoi >= 0
              ? 'B+'
              : 'B';
      await createSavedLineupRecord(signedIn.uid, {
        sport: dfsSport,
        site: dfsSite,
        slateLabel,
        contestName,
        projPoints: lu.projSum,
        salary: lu.salary,
        salaryCap: lu.salaryCap,
        grade,
        winPct: lu.winPct,
        players: lu.slots.map((s) => ({
          slot: s.slot,
          name: s.player.name,
          pos: s.player.pos,
          team: s.player.team,
          salary: s.salary,
          proj: s.blendedProj,
        })),
      });
      notify('💾 Lineup saved to My Bet Tracker!');
    } catch {
      notify('⚠️ Could not save lineup. Please try again.');
    }
  };

  const handleSelectPlan = async (tier: 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL') => {
    const signedIn = await ensureSignedInUser();
    if (!signedIn) return;
    await saveProWaitlistPreference(signedIn.uid, signedIn.email || '', tier);
    notify(
      tier === 'FREE'
        ? '✅ Saved Free plan preference.'
        : '👑 You are on the SimForge Pro Early Access list!'
    );
  };

  const handleDownloadSavedLineupCsv = (lu: StoredLineup) => {
    const headers = [...lu.players.map((p) => p.slot), 'Salary', 'Proj'];
    const row = [
      ...lu.players.map((p) => `"${p.name.replace(/"/g, '""')}"`),
      String(lu.salary),
      lu.projPoints.toFixed(1),
    ];
    const csv = `${headers.join(',')}\n${row.join(',')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SimForge_${lu.sport}_${lu.site}_SavedLineup.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('⬇️ Downloaded saved lineup CSV!');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div
        style={{
          width: '100%',
          maxWidth: 1120,
          margin: '0 auto',
          padding: '16px 14px 90px',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* TOP HEADER CARD */}
        <header className="card-bright" style={{ padding: 16 }}>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                  fontWeight: 900,
                  boxShadow: '0 6px 14px rgba(37, 99, 235, 0.3)',
                }}
              >
                ⚡
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: '#0f172a' }}>
                  SimForge DFS
                </h1>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#2563eb' }}>
                  Easy Sports Picks, Player Props &amp; 3-Step Lineup Builder
                </div>
              </div>
            </div>

            {/* Account & Pro Controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => setProModalOpen(true)}
                className="btn-pop"
                style={{
                  padding: '8px 13px',
                  borderRadius: 12,
                  border: '2px solid #f59e0b',
                  background: '#fef3c7',
                  color: '#92400e',
                  fontWeight: 900,
                  fontSize: 12,
                }}
              >
                👑 {isProUnlocked ? 'Pro Preview' : 'Upgrade to Pro'}
              </button>

              {user ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#0f172a',
                      background: '#f1f5f9',
                      padding: '7px 11px',
                      borderRadius: 10,
                    }}
                  >
                    👤 {user.displayName?.split(' ')[0] || 'Signed In'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutUser();
                      notify('Signed out cleanly.');
                    }}
                    className="btn-pop"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#334155',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void ensureSignedInUser()}
                  className="btn-pop"
                  style={{
                    padding: '9px 14px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#0f172a',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                >
                  🔐 Sign in with Google
                </button>
              )}
            </div>
          </div>

          {/* Auth Fallback Banner for Embedded Previews / Blocked Popups */}
          {authBanner && (
            <div
              role="alert"
              style={{
                marginBottom: 14,
                padding: '10px 14px',
                borderRadius: 12,
                background: '#fef2f2',
                border: '2px solid #fca5a5',
                color: '#991b1b',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <span>⚠️ {authBanner.msg}</span>
              {authBanner.showExternalLink && (
                <a
                  href={getStandaloneUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '7px 12px',
                    borderRadius: 10,
                    background: '#2563eb',
                    color: '#ffffff',
                    textDecoration: 'none',
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  Open in Browser to Sign In ↗
                </a>
              )}
            </div>
          )}

          {/* GIANT BRIGHT 4-BUTTON NAVIGATION */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <button
              type="button"
              onClick={() => setTab('GAMES')}
              className="btn-pop"
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 16,
                border: tab === 'GAMES' ? '2.5px solid #ea580c' : '2px solid #fed7aa',
                background: tab === 'GAMES' ? '#f97316' : '#ffffff',
                color: tab === 'GAMES' ? '#ffffff' : '#0f172a',
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 900 }}>🔍 Today&apos;s Games &amp; Bets</div>
              <div style={{ fontSize: 12, fontWeight: 600, opacity: tab === 'GAMES' ? 0.94 : 0.72, marginTop: 3 }}>
                Browse {games.length} NFL, NBA, NHL &amp; College games &amp; odds
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTab('PICKEM')}
              className="btn-pop"
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 16,
                border: tab === 'PICKEM' ? '2.5px solid #6d28d9' : '2px solid #ddd6fe',
                background: tab === 'PICKEM' ? '#7c3aed' : '#ffffff',
                color: tab === 'PICKEM' ? '#ffffff' : '#0f172a',
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 900 }}>🎯 Pick&apos;em Props (More/Less)</div>
              <div style={{ fontSize: 12, fontWeight: 600, opacity: tab === 'PICKEM' ? 0.94 : 0.72, marginTop: 3 }}>
                PrizePicks, Underdog &amp; Dabble +EV prop slip builder
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTab('DFS')}
              className="btn-pop"
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 16,
                border: tab === 'DFS' ? '2.5px solid #059669' : '2px solid #a7f3d0',
                background: tab === 'DFS' ? '#10b981' : '#ffffff',
                color: tab === 'DFS' ? '#ffffff' : '#0f172a',
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 900 }}>⚡ Build DFS Lineups</div>
              <div style={{ fontSize: 12, fontWeight: 600, opacity: tab === 'DFS' ? 0.94 : 0.72, marginTop: 3 }}>
                3-step DraftKings &amp; FanDuel lineups (NFL, NBA, NHL, MLB)
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTab('TRACKER')}
              className="btn-pop"
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 16,
                border: tab === 'TRACKER' ? '2.5px solid #1d4ed8' : '2px solid #bfdbfe',
                background: tab === 'TRACKER' ? '#2563eb' : '#ffffff',
                color: tab === 'TRACKER' ? '#ffffff' : '#0f172a',
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 900 }}>
                📊 My Bet Tracker {user ? `(${savedSlips.length})` : ''}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, opacity: tab === 'TRACKER' ? 0.94 : 0.72, marginTop: 3 }}>
                Track wins, profit/loss record &amp; saved DFS lineups
              </div>
            </button>
          </div>
        </header>

        {/* ACTIVE TAB VIEW */}
        {tab === 'GAMES' && (
          <GamesExplorer
            games={games}
            liveCount={liveCount}
            loadingLive={loadingLive}
            stake={stake}
            slipPicks={slipPicks}
            onRefreshLive={() => void refreshLiveGames(true)}
            onChangeStake={setStake}
            onTogglePick={handleTogglePick}
            onOpenDfsForGame={(game) => {
              const targetSport: Sport =
                game.sport === 'NFL' ? 'NFL_SD' : game.sport === 'NHL' ? 'NHL' : 'NBA';
              setDfsSport(targetSport);
              setSelectedDfsEventId(game.eventId);
              setSelectedDfsMode('SINGLE');
              setTab('DFS');
              notify(`⚡ Loading live roster for ${game.matchup}...`);
            }}
            onOpenSlipModal={() => setSlipModalOpen(true)}
          />
        )}

        {tab === 'PICKEM' && (
          <PickemPropsView
            liveGames={games}
            stake={stake}
            onChangeStake={setStake}
            onSaveEntryToTracker={async (entry) => {
              try {
                const signedIn = await ensureSignedInUser();
                if (!signedIn) return;
                await createBetSlipRecord(signedIn.uid, {
                  title: entry.title,
                  betType: 'PARLAY',
                  stake: entry.stake,
                  combinedOdds: entry.combinedOdds,
                  potentialPayout: entry.potentialPayout,
                  picks: entry.picks,
                });
                setTab('TRACKER');
                notify(`💾 Saved ${entry.title} to My Bet Tracker!`);
              } catch {
                notify("⚠️ Could not save Pick'em entry. Please try again.");
              }
            }}
            onShareEntry={(payload) => setSharePayload(payload)}
            onNotify={notify}
          />
        )}

        {tab === 'DFS' && (
          <SimpleDfsBuilder
            sport={dfsSport}
            site={dfsSite}
            liveGames={games}
            selectedGameEventId={selectedDfsEventId}
            selectedGameMode={selectedDfsMode}
            isProUnlocked={isProUnlocked}
            onChangeSport={setDfsSport}
            onChangeSite={setDfsSite}
            onSelectGame={(eventId, mode) => {
              setSelectedDfsEventId(eventId);
              setSelectedDfsMode(mode);
            }}
            onSaveLineup={(lu, label, cName) => void handleSaveDfsLineup(lu, label, cName)}
            onOpenProModal={() => setProModalOpen(true)}
            onNotify={notify}
          />
        )}

        {tab === 'TRACKER' && (
          <BetTrackerView
            user={user}
            slips={savedSlips}
            lineups={savedLineups}
            onSignIn={() => void ensureSignedInUser()}
            onUpdateSlipStatus={(slip, status: SlipStatus) => {
              void updateBetSlipStatus(slip, status).then(() =>
                notify(`Updated slip to ${status}!`)
              );
            }}
            onDeleteSlip={(id) => {
              void deleteBetSlipRecord(id).then(() => notify('🗑️ Deleted saved bet slip.'));
            }}
            onShareSlip={(slip) =>
              setSharePayload({
                title: slip.title,
                subtitle: `${slip.betType} • Status: ${slip.status}`,
                picks: slip.picks,
                stake: slip.stake,
                siteUrl: window.location.host,
              })
            }
            onDeleteLineup={(id) => {
              void deleteSavedLineupRecord(id).then(() => notify('🗑️ Deleted saved lineup.'));
            }}
            onDownloadSavedLineupCsv={handleDownloadSavedLineupCsv}
            onGoToGames={() => setTab('GAMES')}
            onGoToDfs={() => setTab('DFS')}
          />
        )}
      </div>

      {/* RESPONSIBLE GAMING & LEGAL FOOTER */}
      <footer
        style={{
          background: '#ffffff',
          borderTop: '2px solid #e2e8f0',
          padding: '16px 18px',
          textAlign: 'center',
          fontSize: 12,
          color: '#475569',
          fontWeight: 600,
        }}
      >
        <div style={{ maxWidth: 960, margin: '0 auto', lineHeight: 1.6 }}>
          <strong>21+ Only • Informational &amp; Entertainment Purposes Only.</strong> SimForge DFS is not a sportsbook
          and does not accept wagers. Odds change rapidly — always verify live lines with your licensed sportsbook.
          Gambling problem? Call or text <strong>1-800-GAMBLER</strong>.{' '}
          <button
            type="button"
            onClick={() => setLegalModalOpen(true)}
            style={{
              background: 'none',
              border: 'none',
              color: '#2563eb',
              fontWeight: 800,
              textDecoration: 'underline',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            Terms &amp; Privacy
          </button>
        </div>
      </footer>

      {/* FLOATING BET SLIP BUTTON (Bottom Right) */}
      {slipPicks.length > 0 && (
        <button
          type="button"
          onClick={() => setSlipModalOpen(true)}
          className="btn-pop"
          style={{
            position: 'fixed',
            bottom: 18,
            right: 18,
            zIndex: 45,
            padding: '13px 18px',
            borderRadius: 16,
            border: '2px solid #ca8a04',
            background: '#facc15',
            color: '#0f172a',
            fontWeight: 900,
            fontSize: 14,
            boxShadow: '0 10px 26px rgba(15, 23, 42, 0.22)',
          }}
        >
          🧾 View My Bet Slip ({slipPicks.length})
        </button>
      )}

      {/* MODALS */}
      <BetSlipModal
        open={slipModalOpen}
        picks={slipPicks}
        stake={stake}
        saving={savingSlip}
        onClose={() => setSlipModalOpen(false)}
        onChangeStake={setStake}
        onRemovePick={(id) => setSlipPicks((prev) => prev.filter((p) => p.id !== id))}
        onClearSlip={() => {
          setSlipPicks([]);
          notify('Cleared Bet Slip.');
        }}
        onSaveToTracker={(betType) => void handleSaveSlipToTracker(betType)}
        onOpenShareCard={() => {
          setSlipModalOpen(false);
          setSharePayload({
            title: slipPicks.length >= 2 ? `My ${slipPicks.length}-Leg Parlay` : "Today's Top Pick",
            subtitle: `${new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} • SimForge DFS`,
            picks: slipPicks,
            stake,
            siteUrl: window.location.host,
          });
        }}
        onCopyText={async () => {
          const txt = buildShareText({
            title: slipPicks.length >= 2 ? `My ${slipPicks.length}-Leg Parlay` : "Today's Pick",
            subtitle: 'SimForge DFS',
            picks: slipPicks,
            stake,
            siteUrl: window.location.host,
          });
          try {
            await navigator.clipboard.writeText(txt);
            notify('📋 Copied your picks to clipboard!');
          } catch {
            notify('📋 Open Share Picks Card to copy or download.');
          }
        }}
      />

      <ShareCardModal payload={sharePayload} onClose={() => setSharePayload(null)} onNotify={notify} />

      <ProModal
        open={proModalOpen}
        isProUnlocked={isProUnlocked}
        savedPlan={savedProPlan}
        onTogglePreviewPaywall={() => setIsProUnlocked((v) => !v)}
        onSelectPlan={(tier) => void handleSelectPlan(tier)}
        onClose={() => setProModalOpen(false)}
      />

      <LegalModal open={legalModalOpen} onClose={() => setLegalModalOpen(false)} />

      {/* TOAST BANNER (Top Right) */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 16,
            right: 16,
            zIndex: 80,
            background: '#10b981',
            color: '#ffffff',
            padding: '11px 16px',
            borderRadius: 14,
            fontWeight: 900,
            fontSize: 13,
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.2)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
