import type { Sport } from '../types/dfs';

export type BettingSport = 'NFL' | 'NBA' | 'NHL' | 'NCAAB';

export interface GameProp {
  id: string;
  label: string;
  odds: number;
  edge: string;
}

export interface BettingGame {
  id: string;
  sport: BettingSport;
  away: string;
  home: string;
  awayAbbr: string;
  homeAbbr: string;
  matchup: string;
  time: string;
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

export const FEATURED_DEC21_GAMES: BettingGame[] = [
  {
    id: 'nfl_ne_kc',
    sport: 'NFL',
    away: 'Patriots',
    home: 'Chiefs',
    awayAbbr: 'NE',
    homeAbbr: 'KC',
    matchup: 'Patriots @ Chiefs',
    time: '8:15 PM ET',
    startHour: 20.25,
    tv: 'ESPN / ABC',
    spread: 'Chiefs -10.5',
    total: 37.5,
    homeMl: -667,
    awayMl: 480,
    favTeam: 'Chiefs',
    favWinPct: 86.2,
    bestBet: {
      label: 'Kenneth Walker III Over 87.5 Rush Yds',
      odds: -114,
      tag: '🔥 TOP MNF PROP',
      valueScore: 95,
      isBestValue: true,
      why: 'Chiefs are 10.5-point home favorites against backup Patriots QBs — heavy second-half clock-killing script feeds Walker 20+ carries.',
    },
    props: [
      { id: 'ne_kc_p1', label: 'Kenneth Walker III Over 87.5 Rush Yds', odds: -114, edge: 'Smash script (+10.5 fav)' },
      { id: 'ne_kc_p2', label: 'Patrick Mahomes Over 228.5 Pass Yds', odds: -112, edge: 'Clean Arrowhead pocket' },
      { id: 'ne_kc_p3', label: 'Travis Kelce Over 41.5 Rec Yds', odds: -115, edge: 'Primary middle-field target' },
      { id: 'ne_kc_p4', label: 'Hunter Henry Over 26.5 Rec Yds', odds: -110, edge: 'Safety valve for NE backup QB' },
      { id: 'ne_kc_p5', label: 'Rashee Rice Anytime TD', odds: 260, edge: 'High-upside red-zone value' },
      { id: 'ne_kc_spread', label: 'Chiefs -10.5 Spread', odds: -110, edge: 'KC 86.2% win probability' },
    ],
    dfsSlate: 'NFL_SD',
    source: 'featured',
  },
  {
    id: 'nba_cle_nyk',
    sport: 'NBA',
    away: 'Cavaliers',
    home: 'Knicks',
    awayAbbr: 'CLE',
    homeAbbr: 'NYK',
    matchup: 'Cavaliers @ Knicks',
    time: '7:00 PM ET',
    startHour: 19.0,
    tv: 'Peacock / MSG',
    spread: 'Cavs -2.5',
    total: 219.5,
    homeMl: 110,
    awayMl: -130,
    favTeam: 'Knicks',
    favWinPct: 56.4,
    bestBet: {
      label: 'Knicks Moneyline (+110)',
      odds: 110,
      tag: '💎 #1 UPSET VALUE',
      valueScore: 98,
      isBestValue: true,
      why: 'Sportsbooks have Knicks as +110 underdogs (47.6% implied), while projections give New York a 56.4% home win chance at Madison Square Garden.',
    },
    props: [
      { id: 'cle_nyk_p1', label: 'Knicks Moneyline (+110)', odds: 110, edge: '+8.8% model edge' },
      { id: 'cle_nyk_p2', label: 'Jalen Brunson Over 26.5 Points', odds: -112, edge: 'High usage at MSG' },
      { id: 'cle_nyk_p3', label: 'Donovan Mitchell Over 24.5 Points', odds: -110, edge: 'Cavs primary closer' },
      { id: 'cle_nyk_p4', label: 'Karl-Anthony Towns Over 11.5 Rebounds', odds: -108, edge: 'Heavy paint minutes' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_cha_phi',
    sport: 'NBA',
    away: 'Hornets',
    home: '76ers',
    awayAbbr: 'CHA',
    homeAbbr: 'PHI',
    matchup: 'Hornets @ 76ers',
    time: '7:00 PM ET',
    startHour: 19.0,
    tv: 'NBCS-PH+',
    spread: 'Pick / -1.5',
    total: 212.5,
    homeMl: -112,
    awayMl: -108,
    favTeam: 'Hornets',
    favWinPct: 62.1,
    bestBet: {
      label: 'Hornets Moneyline (-108)',
      odds: -108,
      tag: '💎 BIG MODEL EDGE',
      valueScore: 96,
      isBestValue: true,
      why: 'Priced like a coin flip (-108), but projections give Charlotte a 62.1% win probability against a banged-up Philly lineup.',
    },
    props: [
      { id: 'cha_phi_p1', label: 'Hornets Moneyline (-108)', odds: -108, edge: '+10.2% model edge' },
      { id: 'cha_phi_p2', label: 'LaMelo Ball Over 24.5 Points', odds: -114, edge: '32%+ usage rate' },
      { id: 'cha_phi_p3', label: 'Tyrese Maxey Over 25.5 Points', odds: -110, edge: 'Philly top scorer' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_sac_orl',
    sport: 'NBA',
    away: 'Kings',
    home: 'Magic',
    awayAbbr: 'SAC',
    homeAbbr: 'ORL',
    matchup: 'Kings @ Magic',
    time: '7:00 PM ET',
    startHour: 19.0,
    tv: 'League Pass',
    spread: 'Magic -9.5',
    total: 216.5,
    homeMl: -450,
    awayMl: 340,
    favTeam: 'Magic',
    favWinPct: 86.8,
    bestBet: {
      label: 'Nikola Vucevic Over 18.5 Points',
      odds: -110,
      tag: '🔥 MINUTE BUMP PROP',
      valueScore: 91,
      isBestValue: true,
      why: 'With Goga Bitadze sidelined for the season, Vucevic is locked into 31–33 minutes at center for Orlando in a prime home spot.',
    },
    props: [
      { id: 'sac_orl_p1', label: 'Nikola Vucevic Over 18.5 Points', odds: -110, edge: 'Expanded 32+ min role' },
      { id: 'sac_orl_p2', label: 'Paolo Banchero Over 23.5 Points', odds: -112, edge: 'Magic 86.8% win chance' },
      { id: 'sac_orl_p3', label: 'Magic -9.5 Spread', odds: -110, edge: 'Dominant home defense' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_chi_mia',
    sport: 'NBA',
    away: 'Bulls',
    home: 'Heat',
    awayAbbr: 'CHI',
    homeAbbr: 'MIA',
    matchup: 'Bulls @ Heat',
    time: '7:30 PM ET',
    startHour: 19.5,
    tv: 'FanDuel Sun',
    spread: 'Heat -7.5',
    total: 226.5,
    homeMl: -310,
    awayMl: 250,
    favTeam: 'Heat',
    favWinPct: 76.7,
    bestBet: {
      label: 'Giannis Antetokounmpo Over 30.5 Points',
      odds: -112,
      tag: '⚡ SUPERSTAR SMASH',
      valueScore: 92,
      isBestValue: true,
      why: 'Giannis and Miami draw one of the fastest, softest interior defenses in the East — prime ceiling spot in South Beach.',
    },
    props: [
      { id: 'chi_mia_p1', label: 'Giannis Antetokounmpo Over 30.5 Points', odds: -112, edge: 'Elite paint matchup' },
      { id: 'chi_mia_p2', label: 'Giannis Over 43.5 Pts+Reb+Ast', odds: -115, edge: 'Triple-double threat' },
      { id: 'chi_mia_p3', label: 'Heat -7.5 Spread', odds: -110, edge: '76.7% model win chance' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_por_bkn',
    sport: 'NBA',
    away: 'Trail Blazers',
    home: 'Nets',
    awayAbbr: 'POR',
    homeAbbr: 'BKN',
    matchup: 'Trail Blazers @ Nets',
    time: '7:30 PM ET',
    startHour: 19.5,
    tv: 'YES Network',
    spread: 'Blazers -6.5',
    total: 224.0,
    homeMl: 215,
    awayMl: -265,
    favTeam: 'Trail Blazers',
    favWinPct: 78.2,
    bestBet: {
      label: 'Trail Blazers -6.5 Spread',
      odds: -110,
      tag: '✅ MODEL FAVORITE',
      valueScore: 86,
      isBestValue: true,
      why: 'Portland holds a massive 78.2% projected win rate on the road against Brooklyn.',
    },
    props: [
      { id: 'por_bkn_p1', label: 'Trail Blazers -6.5 Spread', odds: -110, edge: '78.2% win probability' },
      { id: 'por_bkn_p2', label: 'Shaedon Sharpe Over 20.5 Points', odds: -110, edge: 'High volume scorer' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_phx_min',
    sport: 'NBA',
    away: 'Suns',
    home: 'Timberwolves',
    awayAbbr: 'PHX',
    homeAbbr: 'MIN',
    matchup: 'Suns @ Timberwolves',
    time: '8:00 PM ET',
    startHour: 20.0,
    tv: 'Peacock',
    spread: 'Wolves -8.5',
    total: 222.5,
    homeMl: -360,
    awayMl: 285,
    favTeam: 'Timberwolves',
    favWinPct: 80.8,
    bestBet: {
      label: 'Anthony Edwards Over 27.5 Points',
      odds: -112,
      tag: '🔥 PRIMETIME STAR',
      valueScore: 89,
      isBestValue: true,
      why: 'Minnesota is an 8.5-point home favorite (80.8% win chance) with Edwards averaging top-5 fourth-quarter usage.',
    },
    props: [
      { id: 'phx_min_p1', label: 'Anthony Edwards Over 27.5 Points', odds: -112, edge: 'Primetime spotlight' },
      { id: 'phx_min_p2', label: 'Timberwolves -8.5 Spread', odds: -110, edge: '80.8% win probability' },
      { id: 'phx_min_p3', label: 'Devin Booker Over 24.5 Points', odds: -110, edge: 'Suns trailing-script volume' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_mem_nop',
    sport: 'NBA',
    away: 'Grizzlies',
    home: 'Pelicans',
    awayAbbr: 'MEM',
    homeAbbr: 'NOP',
    matchup: 'Grizzlies @ Pelicans',
    time: '8:00 PM ET',
    startHour: 20.0,
    tv: 'League Pass',
    spread: 'Grizzlies -4.0',
    total: 234.5,
    homeMl: 145,
    awayMl: -175,
    favTeam: 'Grizzlies',
    favWinPct: 63.6,
    bestBet: {
      label: 'Over 234.5 Total Points',
      odds: -110,
      tag: '💥 HIGHEST TOTAL',
      valueScore: 88,
      isBestValue: true,
      why: 'Fastest projected pace game on Monday night — both teams rank top-8 in transition frequency.',
    },
    props: [
      { id: 'mem_nop_p1', label: 'Game Total Over 234.5', odds: -110, edge: 'Track-meet pace' },
      { id: 'mem_nop_p2', label: 'Ja Morant Over 23.5 Points', odds: -114, edge: 'Explosive rim attacks' },
      { id: 'mem_nop_p3', label: 'Grizzlies -4.0 Spread', odds: -110, edge: '63.6% win probability' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_mil_sas',
    sport: 'NBA',
    away: 'Bucks',
    home: 'Spurs',
    awayAbbr: 'MIL',
    homeAbbr: 'SAS',
    matchup: 'Bucks @ Spurs',
    time: '8:00 PM ET',
    startHour: 20.0,
    tv: 'League Pass',
    spread: 'Spurs -11.5',
    total: 225.5,
    homeMl: -620,
    awayMl: 450,
    favTeam: 'Spurs',
    favWinPct: 89.7,
    bestBet: {
      label: 'Victor Wembanyama Over 26.5 Points',
      odds: -112,
      tag: '🔒 BIGGEST NBA FAV',
      valueScore: 87,
      isBestValue: true,
      why: 'San Antonio carries the highest win probability on the entire slate (89.7%) with Wemby dominating both ends.',
    },
    props: [
      { id: 'mil_sas_p1', label: 'Victor Wembanyama Over 26.5 Points', odds: -112, edge: 'Mismatch everywhere' },
      { id: 'mil_sas_p2', label: 'Victor Wembanyama Over 3.5 Blocks', odds: -125, edge: 'Elite rim protection' },
      { id: 'mil_sas_p3', label: 'Spurs -11.5 Spread', odds: -110, edge: '89.7% model win rate' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_ind_lal',
    sport: 'NBA',
    away: 'Pacers',
    home: 'Lakers',
    awayAbbr: 'IND',
    homeAbbr: 'LAL',
    matchup: 'Pacers @ Lakers',
    time: '10:00 PM ET',
    startHour: 22.0,
    tv: 'Spectrum SN',
    spread: 'Lakers -9.0',
    total: 233.5,
    homeMl: -410,
    awayMl: 320,
    favTeam: 'Lakers',
    favWinPct: 83.5,
    bestBet: {
      label: 'Lakers -9.0 Spread',
      odds: -110,
      tag: '🌙 LATE-NIGHT HAMMER',
      valueScore: 85,
      isBestValue: true,
      why: 'LA gets an 83.5% win probability in a fast-paced 233.5 total home showcase.',
    },
    props: [
      { id: 'ind_lal_p1', label: 'Lakers -9.0 Spread', odds: -110, edge: '83.5% model win rate' },
      { id: 'ind_lal_p2', label: 'LeBron James Over 7.5 Assists', odds: -115, edge: 'High-tempo Pacers pace' },
      { id: 'ind_lal_p3', label: 'Game Total Over 233.5', odds: -110, edge: 'Second-highest total' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nba_den_lac',
    sport: 'NBA',
    away: 'Nuggets',
    home: 'Clippers',
    awayAbbr: 'DEN',
    homeAbbr: 'LAC',
    matchup: 'Nuggets @ Clippers',
    time: '10:30 PM ET',
    startHour: 22.5,
    tv: 'Peacock',
    spread: 'Nuggets -3.5',
    total: 221.0,
    homeMl: 135,
    awayMl: -160,
    favTeam: 'Nuggets',
    favWinPct: 60.7,
    bestBet: {
      label: 'Nikola Jokic Over 48.5 Pts+Reb+Ast',
      odds: -115,
      tag: '🃏 TRIPLE-DOUBLE KING',
      valueScore: 84,
      isBestValue: false,
      why: 'Tight West Coast nightcap (3.5-point spread) keeps Jokic on the floor for 37+ high-leverage minutes.',
    },
    props: [
      { id: 'den_lac_p1', label: 'Nikola Jokic Over 48.5 Pts+Reb+Ast', odds: -115, edge: 'Full 4-quarter minutes' },
      { id: 'den_lac_p2', label: 'Nuggets -3.5 Spread', odds: -110, edge: '60.7% win probability' },
    ],
    dfsSlate: 'NBA',
    source: 'featured',
  },
  {
    id: 'nhl_uta_van',
    sport: 'NHL',
    away: 'Mammoth',
    home: 'Canucks',
    awayAbbr: 'UTA',
    homeAbbr: 'VAN',
    matchup: 'Utah Mammoth @ Canucks',
    time: '9:00 PM ET',
    startHour: 21.0,
    tv: 'ESPN+',
    spread: 'Mammoth -1.5',
    total: 6.5,
    homeMl: 235,
    awayMl: -295,
    favTeam: 'Utah Mammoth',
    favWinPct: 74.6,
    bestBet: {
      label: 'Utah Mammoth -1.5 Puck Line (+105)',
      odds: 105,
      tag: '🏒 #1 NHL MISMATCH',
      valueScore: 93,
      isBestValue: true,
      why: 'Utah (20-13-5) faces struggling Vancouver (7-29-2). Taking the -1.5 puck line gets plus-money (+105) instead of paying -295.',
    },
    props: [
      { id: 'uta_van_p1', label: 'Utah Mammoth -1.5 Puck Line', odds: 105, edge: 'Plus-money blowout value' },
      { id: 'uta_van_p2', label: 'Clayton Keller Over 2.5 Shots on Goal', odds: -120, edge: 'Top power-play shooter' },
      { id: 'uta_van_p3', label: 'Game Total Over 6.5 Goals', odds: -105, edge: 'High-event mismatch' },
    ],
    dfsSlate: 'NHL',
    source: 'featured',
  },
  {
    id: 'nhl_fla_stl',
    sport: 'NHL',
    away: 'Panthers',
    home: 'Blues',
    awayAbbr: 'FLA',
    homeAbbr: 'STL',
    matchup: 'Panthers @ Blues',
    time: '8:00 PM ET',
    startHour: 20.0,
    tv: 'ESPN+',
    spread: 'Panthers -1.5',
    total: 6.5,
    homeMl: 170,
    awayMl: -205,
    favTeam: 'Panthers',
    favWinPct: 67.2,
    bestBet: {
      label: 'Panthers Moneyline (-205)',
      odds: -205,
      tag: '🏒 PARLAY ANCHOR',
      valueScore: 83,
      isBestValue: false,
      why: 'Florida owns a huge shot-volume and special-teams advantage — strong anchor leg for a 2- or 3-leg parlay.',
    },
    props: [
      { id: 'fla_stl_p1', label: 'Panthers Moneyline (-205)', odds: -205, edge: '67.2% win probability' },
      { id: 'fla_stl_p2', label: 'Matthew Tkachuk Anytime Point', odds: -145, edge: 'Top line + PP1' },
    ],
    dfsSlate: 'NHL',
    source: 'featured',
  },
  {
    id: 'nhl_wsh_tor',
    sport: 'NHL',
    away: 'Capitals',
    home: 'Maple Leafs',
    awayAbbr: 'WSH',
    homeAbbr: 'TOR',
    matchup: 'Capitals @ Maple Leafs',
    time: '7:00 PM ET',
    startHour: 19.0,
    tv: 'NHL Network',
    spread: 'Leafs -1.5',
    total: 6.0,
    homeMl: -145,
    awayMl: 122,
    favTeam: 'Maple Leafs',
    favWinPct: 59.2,
    bestBet: {
      label: 'Auston Matthews Over 3.5 Shots on Goal',
      odds: -115,
      tag: '🎯 SHARP SHOT PROP',
      valueScore: 86,
      isBestValue: true,
      why: 'Matthews averages 4.2 shots at home in Toronto and faces a high-tempo Capitals squad.',
    },
    props: [
      { id: 'wsh_tor_p1', label: 'Auston Matthews Over 3.5 Shots', odds: -115, edge: 'High home shot volume' },
      { id: 'wsh_tor_p2', label: 'Maple Leafs Moneyline (-145)', odds: -145, edge: '59.2% home win chance' },
    ],
    dfsSlate: 'NHL',
    source: 'featured',
  },
  {
    id: 'nhl_car_vgk',
    sport: 'NHL',
    away: 'Hurricanes',
    home: 'Golden Knights',
    awayAbbr: 'CAR',
    homeAbbr: 'VGK',
    matchup: 'Hurricanes @ Golden Knights',
    time: '10:00 PM ET',
    startHour: 22.0,
    tv: 'ESPN+',
    spread: 'Pick / -1.5',
    total: 6.0,
    homeMl: -118,
    awayMl: -102,
    favTeam: 'Golden Knights',
    favWinPct: 54.1,
    bestBet: {
      label: 'Jack Eichel Over 0.5 Assists',
      odds: -110,
      tag: '🌙 LATE ICE PROP',
      valueScore: 81,
      isBestValue: false,
      why: 'Vegas top line drives nearly 60% of their 5v5 scoring chances at T-Mobile Arena.',
    },
    props: [
      { id: 'car_vgk_p1', label: 'Jack Eichel Over 0.5 Assists', odds: -110, edge: 'PP1 playmaker' },
      { id: 'car_vgk_p2', label: 'Golden Knights Moneyline (-118)', odds: -118, edge: 'Strong home ice' },
    ],
    dfsSlate: 'NHL',
    source: 'featured',
  },
];

/**
 * Fetches live daily games from `/api/games` (on Cloud Run / Node server) and merges
 * live scores & extra NCAAB/daily matchups with our rich player-prop cards.
 * Gracefully falls back to `FEATURED_DEC21_GAMES` when running statically (e.g. GitHub Pages).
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
    if (liveGames.length === 0) {
      return { games: FEATURED_DEC21_GAMES, liveCount: 0, updatedAt: new Date().toISOString() };
    }

    // Merge: keep rich props on matching matchups, add live score/time updates, and append extra live games (including NCAAB!)
    const byKey = new Map<string, BettingGame>();
    for (const g of FEATURED_DEC21_GAMES) {
      byKey.set(`${g.sport}:${g.awayAbbr}:${g.homeAbbr}`.toUpperCase(), { ...g });
    }

    const extraLive: BettingGame[] = [];
    for (const lg of liveGames) {
      const key = `${lg.sport}:${lg.awayAbbr}:${lg.homeAbbr}`.toUpperCase();
      const existing = byKey.get(key);
      if (existing) {
        existing.time = lg.time || existing.time;
        existing.scoreSummary = lg.scoreSummary;
        existing.isLive = lg.isLive;
        if (lg.spread && lg.spread !== 'Line Pending') existing.spread = lg.spread;
        if (lg.total && lg.total > 0) existing.total = lg.total;
        existing.source = 'live';
      } else {
        extraLive.push({ ...lg, source: 'live' });
      }
    }

    const merged = [...Array.from(byKey.values()), ...extraLive];
    return {
      games: merged,
      liveCount: liveGames.length,
      updatedAt: payload.updatedAt || new Date().toISOString(),
    };
  } catch {
    return {
      games: FEATURED_DEC21_GAMES,
      liveCount: 0,
      updatedAt: new Date().toISOString(),
    };
  }
}
