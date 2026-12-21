import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { BetSlipPick } from '../data/games';
import type { Site, Sport } from '../types/dfs';

export type SlipStatus = 'PENDING' | 'WON' | 'LOST' | 'PUSH';

export interface StoredBetSlip {
  id: string;
  ownerId: string;
  title: string;
  betType: 'STRAIGHT' | 'PARLAY';
  stake: number;
  combinedOdds: number;
  potentialPayout: number;
  status: SlipStatus;
  netProfit: number;
  picks: BetSlipPick[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredLineupPlayer {
  slot: string;
  name: string;
  pos: string;
  team: string;
  salary: number;
  proj: number;
}

export interface StoredLineup {
  id: string;
  ownerId: string;
  sport: Sport;
  site: Site;
  slateLabel: string;
  contestName: string;
  projPoints: number;
  salary: number;
  salaryCap: number;
  grade: string;
  winPct: number;
  players: StoredLineupPlayer[];
  createdAt: string;
}

export interface ProWaitlistDoc {
  id: string;
  ownerId: string;
  email: string;
  planTier: 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL';
  createdAt: string;
}

export function subscribeUserBetSlips(
  uid: string,
  onChange: (slips: StoredBetSlip[]) => void
): Unsubscribe {
  const q = query(collection(db, 'bet_slips'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StoredBetSlip[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<StoredBetSlip, 'id'>) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onChange(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'bet_slips')
  );
}

export async function createBetSlipRecord(
  uid: string,
  input: {
    title: string;
    betType: 'STRAIGHT' | 'PARLAY';
    stake: number;
    combinedOdds: number;
    potentialPayout: number;
    picks: BetSlipPick[];
  }
): Promise<string> {
  const now = new Date().toISOString();
  const payload = {
    ownerId: uid,
    title: input.title.slice(0, 160),
    betType: input.betType,
    stake: Math.max(1, Math.min(100000, Number(input.stake))),
    combinedOdds: Math.round(input.combinedOdds),
    potentialPayout: Number(input.potentialPayout.toFixed(2)),
    status: 'PENDING' as SlipStatus,
    netProfit: 0,
    picks: input.picks.slice(0, 12).map((p) => ({
      id: String(p.id).slice(0, 64),
      gameId: String(p.gameId).slice(0, 64),
      sport: p.sport,
      matchup: String(p.matchup).slice(0, 80),
      label: String(p.label).slice(0, 120),
      odds: Math.round(p.odds),
    })),
    createdAt: now,
    updatedAt: now,
  };
  try {
    const ref = await addDoc(collection(db, 'bet_slips'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'bet_slips');
  }
}

export async function updateBetSlipStatus(
  slip: StoredBetSlip,
  status: SlipStatus
): Promise<void> {
  const netProfit =
    status === 'WON'
      ? Number((slip.potentialPayout - slip.stake).toFixed(2))
      : status === 'LOST'
        ? Number((-slip.stake).toFixed(2))
        : 0;
  try {
    await updateDoc(doc(db, 'bet_slips', slip.id), {
      status,
      netProfit,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bet_slips/${slip.id}`);
  }
}

export async function deleteBetSlipRecord(slipId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bet_slips', slipId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `bet_slips/${slipId}`);
  }
}

export function subscribeUserLineups(
  uid: string,
  onChange: (lineups: StoredLineup[]) => void
): Unsubscribe {
  const q = query(collection(db, 'saved_lineups'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StoredLineup[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<StoredLineup, 'id'>) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onChange(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'saved_lineups')
  );
}

export async function createSavedLineupRecord(
  uid: string,
  input: Omit<StoredLineup, 'id' | 'ownerId' | 'createdAt'>
): Promise<string> {
  const payload = {
    ownerId: uid,
    sport: input.sport,
    site: input.site,
    slateLabel: input.slateLabel.slice(0, 120),
    contestName: input.contestName.slice(0, 80),
    projPoints: Number(input.projPoints.toFixed(2)),
    salary: Math.round(input.salary),
    salaryCap: Math.round(input.salaryCap),
    grade: input.grade.slice(0, 8),
    winPct: Number(input.winPct.toFixed(2)),
    players: input.players.slice(0, 12).map((p) => ({
      slot: p.slot.slice(0, 12),
      name: p.name.slice(0, 80),
      pos: p.pos.slice(0, 12),
      team: p.team.slice(0, 12),
      salary: Math.round(p.salary),
      proj: Number(p.proj.toFixed(2)),
    })),
    createdAt: new Date().toISOString(),
  };
  try {
    const ref = await addDoc(collection(db, 'saved_lineups'), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'saved_lineups');
  }
}

export async function deleteSavedLineupRecord(lineupId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'saved_lineups', lineupId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `saved_lineups/${lineupId}`);
  }
}

export function subscribeUserProPlan(
  uid: string,
  onChange: (entry: ProWaitlistDoc | null) => void
): Unsubscribe {
  const q = query(collection(db, 'pro_waitlist'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const docs = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ProWaitlistDoc, 'id'>) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onChange(docs[0] || null);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'pro_waitlist')
  );
}

export async function saveProWaitlistPreference(
  uid: string,
  email: string,
  planTier: 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL'
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'pro_waitlist'), {
      ownerId: uid,
      email: (email || 'member@simforge.app').slice(0, 160),
      planTier,
      createdAt: new Date().toISOString(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'pro_waitlist');
  }
}
