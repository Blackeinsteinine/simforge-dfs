import type { SlateData, Sport } from '../types/dfs';

export type BettingSport = 'NFL' | 'NBA' | 'NHL' | 'NCAAF' | 'NCAAB';

export interface GameProp {
  id: string;
  label: string;
  odds: number;
  edge: string;
  playerName?: string;
  teamAbbr?: string;
  stat?: string;
  line?: number;
  projection?: number;
}

export interface LiveLeader {
  teamAbbr: string;
  teamName: string;
  statKey: string;
  statLabel: string;
  playerName: string;
  athleteId?: string;
  pos?: string;
  value: number;
  displayValue: string;
}

export interface BettingGame {
  id: string;
  eventId?: string;
  sport: BettingSport;
  away: string;
  home: string;
  awayAbbr: string;
  homeAbbr: string;
  awayTeamId?: string;
  homeTeamId?: string;
  matchup: string;
  time: string;
  dateLabel?: string;
  isToday?: boolean;
  startHour: number;
  tv: string;
  scoreSummary?: string;
  isLive?: boolean;
  spread: string;
  total: number;
  homeMl: number;
  awayMl: number;
  favTeam: string;
  favWinPct: number;
  leaders?: LiveLeader[];
  bestBet: {
    label: string;
    odds: number;
    tag: string;
    valueScore: number;
    isBestValue: boolean;
    why: string;
  };
  props: GameProp[];
  dfsSlate: Sport;
  source?: 'live' | 'featured';
}

export interface BetSlipPick {
  id: string;
  gameId: string;
  sport: BettingSport;
  matchup: string;
  label: string;
  odds: number;
}

export function formatAmericanOdds(odds: number): string {
  const rounded = Math.round(odds);
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

export function americanToDecimal(odds: number): number {
  if (!odds || odds === 0) return 1.91;
  return odds > 0 ? 1 + odds / 100 : 1 + 100 / Math.abs(odds);
}

export function decimalToAmerican(dec: number): number {
  if (dec <= 1.01) return -10000;
  if (dec >= 2) return Math.round((dec - 1) * 100);
  return Math.round(-100 / (dec - 1));
}

export function calcSinglePayout(stake: number, odds: number): { total: number; profit: number } {
  const total = stake * americanToDecimal(odds);
  return { total: Number(total.toFixed(2)), profit: Number((total - stake).toFixed(2)) };
}

export function calcParlayPayout(stake: number, picks: BetSlipPick[]): {
  combinedOdds: number;
  total: number;
  profit: number;
} {
  if (picks.length === 0) return { combinedOdds: -110, total: 0, profit: 0 };
  const combinedDec = picks.reduce((acc, p) => acc * americanToDecimal(p.odds), 1);
  const total = stake * combinedDec;
  return {
    combinedOdds: decimalToAmerican(combinedDec),
    total: Number(total.toFixed(2)),
    profit: Number((total - stake).toFixed(2)),
  };
}

// Offline/static fallback sample if both live server and ESPN direct feeds are unreachable
export const FALLBACK_GAMES: BettingGame[] = [
  {
    id: 'fallback_nba_den_lal',
    sport: 'NBA',
    away: 'Nuggets',
    home: 'Lakers',
    awayAbbr: 'DEN',
    homeAbbr: 'LAL',
    matchup: 'Nuggets @ Lakers',
    time: '10:00 PM ET',
    dateLabel: 'Tonight',
    isToday: true,
    startHour: 22,
    tv: 'ESPN',
    spread: 'LAL -3.5',
    total: 234.5,
    homeMl: -165,
    awayMl: 140,
    favTeam: 'Lakers',
    favWinPct: 60.0,
    bestBet: {
      label: 'Over 234.5 Total Points',
      odds: -110,
      tag: '💥 HIGH-TOTAL SHOOTOUT',
      valueScore: 91,
      isBestValue: true,
      why: 'Two top-10 offenses collide in primetime with a 234.5 Over/Under.',
    },
    props: [
      { id: 'fb_den_lal_1', label: 'Nuggets @ Lakers Over 234.5', odds: -110, edge: 'High-pace primetime total' },
      { id: 'fb_den_lal_2', label: 'Lakers -3.5 Spread', odds: -110, edge: '60% implied win chance' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'fallback_nfl_hou_phi',
    sport: 'NFL',
    away: 'Texans',
    home: 'Eagles',
    awayAbbr: 'HOU',
    homeAbbr: 'PHI',
    matchup: 'Texans @ Eagles',
    time: '8:15 PM ET',
    dateLabel: 'Upcoming',
    isToday: false,
    startHour: 20.25,
    tv: 'Prime Video',
    spread: 'HOU -7',
    total: 36.5,
    homeMl: 255,
    awayMl: -315,
    favTeam: 'Texans',
    favWinPct: 73.4,
    bestBet: {
      label: 'HOU -7',
      odds: -110,
      tag: '🔒 STRONG FAVORITE',
      valueScore: 86,
      isBestValue: true,
      why: 'Texans enter as 7-point road favorites in primetime.',
    },
    props: [
      { id: 'fb_hou_phi_1', label: 'Texans -7 Spread', odds: -110, edge: '73.4% implied win chance' },
      { id: 'fb_hou_phi_2', label: 'Texans @ Eagles Over 36.5', odds: -110, edge: 'Primetime total' },
    ],
    dfsSlate: 'NFL_SD',
    source: 'featured',
  },
];

/**
 * Fetches TODAY'S REAL LIVE GAMES from `/api/games` (Cloud Run) and uses them directly
 * so stale dates never clutter the top of the app!
 */
export async function loadTodayGames(forceRefresh = false): Promise<{
  games: BettingGame[];
  liveCount: number;
  updatedAt: string;
}> {
  try {
    const resp = await fetch(`/api/games${forceRefresh ? '?refresh=1' : ''}`, {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error('Static host fallback');
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new Error('Non-JSON response');

    const payload = (await resp.json()) as {
      ok?: boolean;
      games?: BettingGame[];
      updatedAt?: string;
    };
    const liveGames = Array.isArray(payload.games) ? payload.games : [];
    if (liveGames.length > 0) {
      // Put tonight's games first, then upcoming games
      const sorted = [...liveGames].sort((a, b) => {
        if (Boolean(a.isToday) !== Boolean(b.isToday)) return a.isToday ? -1 : 1;
        return b.bestBet.valueScore - a.bestBet.valueScore;
      });
      return {
        games: sorted,
        liveCount: liveGames.length,
        updatedAt: payload.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // Fallback below
  }

  return {
    games: FALLBACK_GAMES,
    liveCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export interface LiveDfsSlateResponse {
  ok: boolean;
  slate?: SlateData & { sourceSport?: string; isSingleGame?: boolean; eventId?: string };
  updatedAt?: string;
  message?: string;
}

/**
 * Fetches a live active roster SlateData for tonight's full slate OR any single specific game!
 */
export async function fetchLiveDfsSlate(params: {
  sport: Sport;
  eventId?: string;
  mode?: 'FULL' | 'SINGLE';
}): Promise<LiveDfsSlateResponse> {
  try {
    const qs = new URLSearchParams();
    qs.set('sport', params.sport);
    if (params.eventId) qs.set('eventId', params.eventId);
    if (params.mode) qs.set('mode', params.mode);

    const resp = await fetch(`/api/dfs-slate?${qs.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return { ok: false, message: 'Live roster server unavailable' };
    const ct = resp.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { ok: false, message: 'Static host' };
    return (await resp.json()) as LiveDfsSlateResponse;
  } catch {
    return { ok: false, message: 'Could not reach live roster feed' };
  }
}
