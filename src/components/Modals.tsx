import React, { useMemo } from 'react';
import {
  calcParlayPayout,
  calcSinglePayout,
  formatAmericanOdds,
  type BetSlipPick,
} from '../data/games';
import type { ProWaitlistDoc } from '../services/firestoreService';
import { buildShareText, renderShareCardDataUrl, type ShareCardPayload } from '../utils/shareCard';

interface BetSlipModalProps {
  open: boolean;
  picks: BetSlipPick[];
  stake: number;
  saving: boolean;
  onClose: () => void;
  onChangeStake: (stake: number) => void;
  onRemovePick: (id: string) => void;
  onClearSlip: () => void;
  onSaveToTracker: (betType: 'STRAIGHT' | 'PARLAY') => void;
  onOpenShareCard: () => void;
  onCopyText: () => void;
}

export const BetSlipModal: React.FC<BetSlipModalProps> = ({
  open,
  picks,
  stake,
  saving,
  onClose,
  onChangeStake,
  onRemovePick,
  onClearSlip,
  onSaveToTracker,
  onOpenShareCard,
  onCopyText,
}) => {
  if (!open) return null;
  const parlay = calcParlayPayout(stake, picks);

  return (
    <div className="modal-backdrop" onClick={onClose}>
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
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: '#0f172a' }}>
            🧾 My Bet Slip ({picks.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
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
          {picks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 26, color: '#475569', fontWeight: 700 }}>
              Your slip is empty! Tap <strong>⭐ Add Pick</strong> on any game card to check single payouts and parlay odds.
            </div>
          ) : (
            <>
              {/* Stake Selector */}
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
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 800, color: '#1e40af' }}>💵 Bet Amount:</span>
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

              {/* Pick List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {picks.map((p) => {
                  const single = calcSinglePayout(stake, p.odds);
                  return (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: 12,
                        borderRadius: 14,
                        border: '1.5px solid #cbd5e1',
                        background: '#f8fafc',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 900, color: '#0f172a' }}>
                          [{p.sport}] {p.label}{' '}
                          <span style={{ color: '#2563eb' }}>({formatAmericanOdds(p.odds)})</span>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#059669', marginTop: 2 }}>
                          Straight Bet ${stake} → Pays ${single.total.toFixed(2)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemovePick(p.id)}
                        className="btn-pop"
                        style={{
                          padding: '6px 10px',
                          borderRadius: 9,
                          border: '1.5px solid #fecaca',
                          background: '#ffffff',
                          color: '#dc2626',
                          fontWeight: 900,
                          fontSize: 12,
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Combined Parlay Box */}
              {picks.length >= 2 && (
                <div
                  style={{
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#ffffff',
                    borderRadius: 16,
                    padding: 16,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 900, opacity: 0.9 }}>
                      🔥 {picks.length}-LEG PARLAY PAYOUT
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900 }}>
                      Combined Odds: {formatAmericanOdds(parlay.combinedOdds)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, fontWeight: 800 }}>Bet ${stake} → Win Total</div>
                    <div style={{ fontSize: 24, fontWeight: 900 }}>${parlay.total.toFixed(2)}</div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSaveToTracker(picks.length >= 2 ? 'PARLAY' : 'STRAIGHT')}
                  className="btn-pop"
                  style={{
                    flex: 1,
                    minWidth: 180,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  {saving ? '⏳ Saving...' : '💾 Save Slip to My Tracker'}
                </button>
                <button
                  type="button"
                  onClick={onOpenShareCard}
                  className="btn-pop"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#7c3aed',
                    color: '#ffffff',
                    fontWeight: 900,
                    fontSize: 13,
                  }}
                >
                  📤 Share Picks Card
                </button>
                <button
                  type="button"
                  onClick={onCopyText}
                  className="btn-pop"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '2px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  📋 Copy Text
                </button>
                <button
                  type="button"
                  onClick={onClearSlip}
                  className="btn-pop"
                  style={{
                    padding: '12px 12px',
                    borderRadius: 12,
                    border: '2px solid #fecaca',
                    background: '#ffffff',
                    color: '#dc2626',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  🗑️ Clear
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ payload, onClose, onNotify }) => {
  const dataUrl = useMemo(() => {
    if (!payload || payload.picks.length === 0) return '';
    return renderShareCardDataUrl(payload);
  }, [payload]);

  if (!payload) return null;

  const text = buildShareText(payload);

  const handleDownloadPng = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'SimForge_My_Picks.png';
    a.click();
    onNotify('🖼️ Pick Card PNG downloaded — ready to text or post!');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('📋 Pick summary copied to clipboard!');
    } catch {
      onNotify('📋 Select and copy the text box below.');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: payload.title, text });
        return;
      } catch {
        // User cancelled share sheet
      }
    }
    await handleCopy();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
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
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>📤 Share Your Pick Card</h3>
          <button
            type="button"
            onClick={onClose}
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
          {dataUrl && (
            <img
              src={dataUrl}
              alt="Shareable SimForge DFS Pick Card"
              style={{
                width: '100%',
                borderRadius: 16,
                border: '2px solid #e2e8f0',
                display: 'block',
              }}
            />
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="btn-pop"
              style={{
                flex: 1,
                padding: '12px 14px',
                borderRadius: 12,
                border: 'none',
                background: '#10b981',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: 13,
              }}
            >
              ⬇️ Download Card Image (PNG)
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="btn-pop"
              style={{
                flex: 1,
                padding: '12px 14px',
                borderRadius: 12,
                border: 'none',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: 13,
              }}
            >
              📋 Copy Text for Friends
            </button>
            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="btn-pop"
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#7c3aed',
                  color: '#ffffff',
                  fontWeight: 900,
                  fontSize: 13,
                }}
              >
                📱 Share
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ProModalProps {
  open: boolean;
  isProUnlocked: boolean;
  savedPlan: ProWaitlistDoc | null;
  onTogglePreviewPaywall: () => void;
  onSelectPlan: (tier: 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL') => void;
  onClose: () => void;
}

export const ProModal: React.FC<ProModalProps> = ({
  open,
  isProUnlocked,
  savedPlan,
  onTogglePreviewPaywall,
  onSelectPlan,
  onClose,
}) => {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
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
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>👑 Simple Free vs. Pro Plans</h3>
          <button
            type="button"
            onClick={onClose}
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
          <div
            style={{
              background: '#fef3c7',
              border: '2px solid #f59e0b',
              borderRadius: 14,
              padding: 12,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 800, color: '#92400e' }}>
              🎁 <strong>Owner Preview Mode:</strong>{' '}
              {isProUnlocked
                ? 'All Pro tools are currently UNLOCKED for you.'
                : 'Simulating Free User limits (3 lineups max, CSV & Late Swap gated).'}
            </div>
            <button
              type="button"
              onClick={onTogglePreviewPaywall}
              className="btn-pop"
              style={{
                padding: '7px 12px',
                borderRadius: 10,
                border: 'none',
                background: '#0f172a',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              {isProUnlocked ? 'Switch to Free User View' : 'Unlock All Pro Features'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            {/* FREE */}
            <div className="pill-inset" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 900, color: '#475569' }}>FREE STARTER</div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#0f172a' }}>
                $0<span style={{ fontSize: 14, fontWeight: 700 }}>/mo</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, fontWeight: 600, color: '#334155', lineHeight: 1.7 }}>
                <li>Browse all daily NFL, NBA, NHL &amp; College games</li>
                <li>Bet Slip &amp; Parlay Payout Calculator</li>
                <li>Build up to 3 DFS Lineups per slate</li>
                <li>1-Click Shareable Pick Cards</li>
              </ul>
              <button
                type="button"
                onClick={() => onSelectPlan('FREE')}
                className="btn-pop"
                style={{
                  marginTop: 'auto',
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: '2px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontWeight: 900,
                }}
              >
                {savedPlan?.planTier === 'FREE' ? '✓ Current Preference' : 'Choose Free Plan'}
              </button>
            </div>

            {/* PRO */}
            <div
              style={{
                padding: 16,
                borderRadius: 16,
                border: '2.5px solid #2563eb',
                background: '#eff6ff',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 900, color: '#1d4ed8' }}>
                👑 SIMFORGE PRO (Save 75% vs. SaberSim/Stokastic)
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#0f172a' }}>
                $14<span style={{ fontSize: 14, fontWeight: 700 }}>/mo</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, fontWeight: 700, color: '#1e293b', lineHeight: 1.7 }}>
                <li>Unlimited DFS Lineups (NFL, NBA, NHL, MLB)</li>
                <li>1-Click DraftKings &amp; FanDuel CSV Export</li>
                <li>1-Click Injury Late Swap &amp; Mock Game Tester</li>
                <li>Unlimited Cloud Bet Tracker &amp; Profit Analytics</li>
              </ul>
              <button
                type="button"
                onClick={() => onSelectPlan('PRO_MONTHLY')}
                className="btn-pop"
                style={{
                  marginTop: 'auto',
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: '#2563eb',
                  color: '#ffffff',
                  fontWeight: 900,
                }}
              >
                {savedPlan?.planTier === 'PRO_MONTHLY'
                  ? '✓ Saved on Pro Early Access!'
                  : '🚀 Join Pro Early Access ($14/mo)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface LegalModalProps {
  open: boolean;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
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
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>📜 Terms, Privacy &amp; Responsible Gaming</h3>
          <button
            type="button"
            onClick={onClose}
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
        <div style={{ padding: 18, fontSize: 13, color: '#334155', lineHeight: 1.65 }}>
          <p>
            <strong>Informational &amp; Entertainment Use Only (21+):</strong> SimForge DFS is an independent sports
            analytics, simulation, and pick-tracking tool. We are not a licensed sportsbook or fantasy operator and do
            not accept wagers or real-money deposits.
          </p>
          <p>
            <strong>Odds &amp; Projections Accuracy:</strong> Sportsbook lines, injury statuses, and player projections
            move rapidly before game time. Always verify final odds and active lineups directly with your licensed
            sportsbook or DFS platform before entering any contest.
          </p>
          <p>
            <strong>Your Privacy:</strong> When you sign in with Google, only your saved bet slips, saved DFS lineups,
            and plan preference are stored under your private account. You can delete any saved item at any time.
          </p>
          <p>
            <strong>Responsible Gaming:</strong> Must be 21+ (or legal age in your jurisdiction). If you or someone you
            know has a gambling problem, crisis counseling and referral services are available 24/7 by calling or
            texting <strong>1-800-GAMBLER</strong> (1-800-426-2537) or visiting <strong>ncpgambling.org</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
