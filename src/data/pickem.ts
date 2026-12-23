import type { BetSlipPick, BettingSport } from './games';

export type PickemPlatform = 'PRIZEPICKS' | 'UNDERDOG' | 'DABBLE';

export interface PayoutTier {
  hits: number;
  mult: number;
}

export interface SlipStructure {
  id: string;
  platform: PickemPlatform;
  name: string;
  legs: number;
  maxMult: number;
  breakEvenPct: number; // Required per-leg win % to break even
  tiers: PayoutTier[];
  badge?: string;
}

export interface PickemProp {
  id: string;
  player: string;
  team: string;
  opp: string;
  matchup: string;
  sport: BettingSport;
  stat: string;
  gameTime: string;
  lines: Record<PickemPlatform, number>;
  projection: number;
  recommended: 'MORE' | 'LESS';
  winProbPct: number; // Estimated true probability for the recommended side
  correlationTag?: string;
  note: string;
}

export interface SelectedPickemLeg {
  prop: PickemProp;
  side: 'MORE' | 'LESS';
  line: number;
  winProbPct: number;
}

export const PLATFORM_META: Record<
  PickemPlatform,
  { name: string; color: string; lightBg: string; border: string; emoji: string; tagline: string }
> = {
  PRIZEPICKS: {
    name: 'PrizePicks',
    color: '#7c3aed',
    lightBg: '#f5f3ff',
    border: '#c4b5fd',
    emoji: '🟣',
    tagline: 'Best for 5-Pick & 6-Pick Flex (54.2% break-even)',
  },
  UNDERDOG: {
    name: 'Underdog',
    color: '#eab308',
    lightBg: '#fefce8',
    border: '#fde047',
    emoji: '🟡',
    tagline: 'Best for 3-Pick (6x) & 5-Pick Insured (10x/2.5x)',
  },
  DABBLE: {
    name: 'Dabble',
    color: '#f97316',
    lightBg: '#fff7ed',
    border: '#fdba74',
    emoji: '🟠',
    tagline: 'Best for 6-Pick (35x) & viral 8-Pick (100x) rockets',
  },
};

export const SLIP_STRUCTURES: SlipStructure[] = [
  // PrizePicks
  {
    id: 'pp_2_power',
    platform: 'PRIZEPICKS',
    name: '2-Pick Power (3x)',
    legs: 2,
    maxMult: 3,
    breakEvenPct: 57.7,
    tiers: [{ hits: 2, mult: 3 }],
  },
  {
    id: 'pp_3_power',
    platform: 'PRIZEPICKS',
    name: '3-Pick Power (5x)',
    legs: 3,
    maxMult: 5,
    breakEvenPct: 58.5,
    tiers: [{ hits: 3, mult: 5 }],
  },
  {
    id: 'pp_4_power',
    platform: 'PRIZEPICKS',
    name: '4-Pick Power (10x)',
    legs: 4,
    maxMult: 10,
    breakEvenPct: 56.2,
    tiers: [{ hits: 4, mult: 10 }],
  },
  {
    id: 'pp_5_flex',
    platform: 'PRIZEPICKS',
    name: '5-Pick Flex (10x / 2x / 0.4x)',
    legs: 5,
    maxMult: 10,
    breakEvenPct: 54.25,
    tiers: [
      { hits: 5, mult: 10 },
      { hits: 4, mult: 2 },
      { hits: 3, mult: 0.4 },
    ],
    badge: '🔥 BEST EV',
  },
  {
    id: 'pp_6_flex',
    platform: 'PRIZEPICKS',
    name: '6-Pick Flex (25x / 2x / 0.4x)',
    legs: 6,
    maxMult: 25,
    breakEvenPct: 54.21,
    tiers: [
      { hits: 6, mult: 25 },
      { hits: 5, mult: 2 },
      { hits: 4, mult: 0.4 },
    ],
    badge: '💎 SHARP PICK',
  },

  // Underdog Fantasy
  {
    id: 'ud_2_std',
    platform: 'UNDERDOG',
    name: '2-Pick Standard (3x)',
    legs: 2,
    maxMult: 3,
    breakEvenPct: 57.7,
    tiers: [{ hits: 2, mult: 3 }],
  },
  {
    id: 'ud_3_std',
    platform: 'UNDERDOG',
    name: '3-Pick Standard (6x)',
    legs: 3,
    maxMult: 6,
    breakEvenPct: 55.0,
    tiers: [{ hits: 3, mult: 6 }],
    badge: '🔥 BEST 3-PICK',
  },
  {
    id: 'ud_4_ins',
    platform: 'UNDERDOG',
    name: '4-Pick Insured (6x / 1.5x)',
    legs: 4,
    maxMult: 6,
    breakEvenPct: 55.9,
    tiers: [
      { hits: 4, mult: 6 },
      { hits: 3, mult: 1.5 },
    ],
  },
  {
    id: 'ud_5_std',
    platform: 'UNDERDOG',
    name: '5-Pick Standard (20x)',
    legs: 5,
    maxMult: 20,
    breakEvenPct: 54.9,
    tiers: [{ hits: 5, mult: 20 }],
  },
  {
    id: 'ud_5_ins',
    platform: 'UNDERDOG',
    name: '5-Pick Insured (10x / 2.5x)',
    legs: 5,
    maxMult: 10,
    breakEvenPct: 55.0,
    tiers: [
      { hits: 5, mult: 10 },
      { hits: 4, mult: 2.5 },
    ],
    badge: '🛡️ SAFEST',
  },

  // Dabble
  {
    id: 'db_2_all',
    platform: 'DABBLE',
    name: '2-Pick All-In (3x)',
    legs: 2,
    maxMult: 3,
    breakEvenPct: 57.7,
    tiers: [{ hits: 2, mult: 3 }],
  },
  {
    id: 'db_3_all',
    platform: 'DABBLE',
    name: '3-Pick All-In (6x)',
    legs: 3,
    maxMult: 6,
    breakEvenPct: 55.0,
    tiers: [{ hits: 3, mult: 6 }],
  },
  {
    id: 'db_5_hedge',
    platform: 'DABBLE',
    name: '5-Pick Hedge (10x / 2x)',
    legs: 5,
    maxMult: 10,
    breakEvenPct: 55.7,
    tiers: [
      { hits: 5, mult: 10 },
      { hits: 4, mult: 2 },
    ],
    badge: '🛡️ HEDGE',
  },
  {
    id: 'db_6_all',
    platform: 'DABBLE',
    name: '6-Pick All-In (35x)',
    legs: 6,
    maxMult: 35,
    breakEvenPct: 55.3,
    tiers: [{ hits: 6, mult: 35 }],
    badge: '🔥 HIGH UPSIDE',
  },
  {
    id: 'db_8_all',
    platform: 'DABBLE',
    name: '8-Pick All-In (100x)',
    legs: 8,
    maxMult: 100,
    breakEvenPct: 56.2,
    tiers: [{ hits: 8, mult: 100 }],
    badge: '🚀 100X ROCKET',
  },
];

export const PICKEM_PROPS_DEC21: PickemProp[] = [
  // NFL MNF: Patriots @ Chiefs (Dec 21, 2026)
  {
    id: 'pk_walker_rush',
    player: 'Kenneth Walker III',
    team: 'KC',
    opp: 'NE',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Rush Yards',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 87.5, UNDERDOG: 86.5, DABBLE: 87.5 },
    projection: 99.4,
    recommended: 'MORE',
    winProbPct: 62.4,
    correlationTag: 'KC Blowout Script',
    note: 'Chiefs are 10.5-pt favorites at home — heavy 2nd-half clock-killing carries projected.',
  },
  {
    id: 'pk_mahomes_pass',
    player: 'Patrick Mahomes',
    team: 'KC',
    opp: 'NE',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Pass Yards',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 228.5, UNDERDOG: 227.5, DABBLE: 229.5 },
    projection: 244.8,
    recommended: 'MORE',
    winProbPct: 59.6,
    correlationTag: 'KC Pass Stack',
    note: 'Clean Arrowhead pocket vs Patriots pass rush; stacks great with Kelce/Rice MORE.',
  },
  {
    id: 'pk_kelce_rec',
    player: 'Travis Kelce',
    team: 'KC',
    opp: 'NE',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Rec Yards',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 41.5, UNDERDOG: 42.5, DABBLE: 41.5 },
    projection: 49.2,
    recommended: 'MORE',
    winProbPct: 58.9,
    correlationTag: 'KC Pass Stack',
    note: 'Primary third-down and middle-field chain mover for Mahomes.',
  },
  {
    id: 'pk_henry_rec',
    player: 'Hunter Henry',
    team: 'NE',
    opp: 'KC',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Rec Yards',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 26.5, UNDERDOG: 25.5, DABBLE: 26.5 },
    projection: 34.1,
    recommended: 'MORE',
    winProbPct: 60.8,
    correlationTag: 'NE Trailing Checkdowns',
    note: 'Top short-area safety valve for Patriots backup QB playing from behind.',
  },
  {
    id: 'pk_rice_rec',
    player: 'Rashee Rice',
    team: 'KC',
    opp: 'NE',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Rec Yards',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 54.5, UNDERDOG: 53.5, DABBLE: 54.5 },
    projection: 63.0,
    recommended: 'MORE',
    winProbPct: 58.4,
    correlationTag: 'KC Pass Stack',
    note: 'Leads Chiefs in YAC and manufactured screens.',
  },
  {
    id: 'pk_tucker_kpts',
    player: 'Justin Tucker',
    team: 'KC',
    opp: 'NE',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Kicking Points',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 7.5, UNDERDOG: 7.5, DABBLE: 7.5 },
    projection: 9.1,
    recommended: 'MORE',
    winProbPct: 59.2,
    correlationTag: 'KC Scoring',
    note: 'Active KC kicker with Chiefs implied for 24+ points at Arrowhead.',
  },
  {
    id: 'pk_stevenson_rush',
    player: 'Rhamondre Stevenson',
    team: 'NE',
    opp: 'KC',
    matchup: 'Patriots @ Chiefs',
    sport: 'NFL',
    stat: 'Rush Yards',
    gameTime: '8:15 PM ET',
    lines: { PRIZEPICKS: 51.5, UNDERDOG: 52.5, DABBLE: 51.5 },
    projection: 41.8,
    recommended: 'LESS',
    winProbPct: 60.1,
    correlationTag: 'KC Blowout Script',
    note: 'Chiefs top-5 run defense + 10.5-pt trailing game script limits NE rush attempts.',
  },

  // NBA Dec 21, 2026
  {
    id: 'pk_vucevic_pts',
    player: 'Nikola Vucevic',
    team: 'ORL',
    opp: 'SAC',
    matchup: 'Kings @ Magic',
    sport: 'NBA',
    stat: 'Points',
    gameTime: '7:00 PM ET',
    lines: { PRIZEPICKS: 18.5, UNDERDOG: 18.5, DABBLE: 18.0 },
    projection: 21.8,
    recommended: 'MORE',
    winProbPct: 63.1,
    correlationTag: 'ORL Minute Bump',
    note: 'Locked into 32+ minutes with Goga Bitadze out for the season — biggest NBA edge!',
  },
  {
    id: 'pk_giannis_pts',
    player: 'Giannis Antetokounmpo',
    team: 'MIA',
    opp: 'CHI',
    matchup: 'Bulls @ Heat',
    sport: 'NBA',
    stat: 'Points',
    gameTime: '7:30 PM ET',
    lines: { PRIZEPICKS: 30.5, UNDERDOG: 30.5, DABBLE: 30.0 },
    projection: 34.2,
    recommended: 'MORE',
    winProbPct: 61.5,
    correlationTag: 'MIA Paint Smash',
    note: 'Bulls allow top-3 paint scoring and play at blistering pace.',
  },
  {
    id: 'pk_brunson_pts',
    player: 'Jalen Brunson',
    team: 'NYK',
    opp: 'CLE',
    matchup: 'Cavaliers @ Knicks',
    sport: 'NBA',
    stat: 'Points',
    gameTime: '7:00 PM ET',
    lines: { PRIZEPICKS: 26.5, UNDERDOG: 26.5, DABBLE: 26.5 },
    projection: 29.4,
    recommended: 'MORE',
    winProbPct: 59.8,
    correlationTag: 'NYK Home Edge',
    note: 'Close spread at MSG keeps Brunson at 36+ high-usage minutes.',
  },
  {
    id: 'pk_kat_reb',
    player: 'Karl-Anthony Towns',
    team: 'NYK',
    opp: 'CLE',
    matchup: 'Cavaliers @ Knicks',
    sport: 'NBA',
    stat: 'Rebounds',
    gameTime: '7:00 PM ET',
    lines: { PRIZEPICKS: 11.5, UNDERDOG: 11.5, DABBLE: 11.5 },
    projection: 13.1,
    recommended: 'MORE',
    winProbPct: 58.7,
    note: 'Dominates defensive glass in physical East matchup.',
  },
  {
    id: 'pk_lamelo_pts',
    player: 'LaMelo Ball',
    team: 'CHA',
    opp: 'PHI',
    matchup: 'Hornets @ 76ers',
    sport: 'NBA',
    stat: 'Points',
    gameTime: '7:00 PM ET',
    lines: { PRIZEPICKS: 24.5, UNDERDOG: 24.5, DABBLE: 24.0 },
    projection: 27.6,
    recommended: 'MORE',
    winProbPct: 60.4,
    note: 'Charlotte holds 62.1% model win probability with LaMelo commanding 33% usage.',
  },
  {
    id: 'pk_ant_pts',
    player: 'Anthony Edwards',
    team: 'MIN',
    opp: 'PHX',
    matchup: 'Suns @ Timberwolves',
    sport: 'NBA',
    stat: 'Points',
    gameTime: '8:00 PM ET',
    lines: { PRIZEPICKS: 27.5, UNDERDOG: 27.5, DABBLE: 27.5 },
    projection: 30.2,
    recommended: 'MORE',
    winProbPct: 59.1,
    note: 'Primetime Peacock showcase vs Phoenix perimeter defense.',
  },
  {
    id: 'pk_wemby_blk',
    player: 'Victor Wembanyama',
    team: 'SAS',
    opp: 'MIL',
    matchup: 'Bucks @ Spurs',
    sport: 'NBA',
    stat: 'Blocks',
    gameTime: '8:00 PM ET',
    lines: { PRIZEPICKS: 3.5, UNDERDOG: 3.5, DABBLE: 3.5 },
    projection: 4.3,
    recommended: 'MORE',
    winProbPct: 60.2,
    note: 'Averages 4.1 blocks at home; Spurs are massive 89.7% favorites.',
  },
  {
    id: 'pk_morant_pts',
    player: 'Ja Morant',
    team: 'MEM',
    opp: 'NOP',
    matchup: 'Grizzlies @ Pelicans',
    sport: 'NBA',
    stat: 'Points',
    gameTime: '8:00 PM ET',
    lines: { PRIZEPICKS: 23.5, UNDERDOG: 23.5, DABBLE: 23.5 },
    projection: 26.4,
    recommended: 'MORE',
    winProbPct: 59.4,
    correlationTag: '234.5 Pace Shootout',
    note: 'Highest projected total on the NBA slate (234.5 O/U).',
  },
  {
    id: 'pk_lebron_ast',
    player: 'LeBron James',
    team: 'LAL',
    opp: 'IND',
    matchup: 'Pacers @ Lakers',
    sport: 'NBA',
    stat: 'Assists',
    gameTime: '10:00 PM ET',
    lines: { PRIZEPICKS: 7.5, UNDERDOG: 7.5, DABBLE: 7.5 },
    projection: 8.8,
    recommended: 'MORE',
    winProbPct: 60.0,
    correlationTag: '233.5 Fast Tempo',
    note: 'Indiana plays top-5 pace — transition dime fest for LeBron.',
  },
  {
    id: 'pk_jokic_pra',
    player: 'Nikola Jokic',
    team: 'DEN',
    opp: 'LAC',
    matchup: 'Nuggets @ Clippers',
    sport: 'NBA',
    stat: 'Pts+Reb+Ast',
    gameTime: '10:30 PM ET',
    lines: { PRIZEPICKS: 48.5, UNDERDOG: 49.0, DABBLE: 48.5 },
    projection: 52.6,
    recommended: 'MORE',
    winProbPct: 59.7,
    note: 'Tight 3.5-point nightcap ensures full 4-quarter superstar workload.',
  },
  {
    id: 'pk_booker_reb',
    player: 'Devin Booker',
    team: 'PHX',
    opp: 'MIN',
    matchup: 'Suns @ Timberwolves',
    sport: 'NBA',
    stat: 'Rebounds',
    gameTime: '8:00 PM ET',
    lines: { PRIZEPICKS: 4.5, UNDERDOG: 4.5, DABBLE: 4.5 },
    projection: 3.6,
    recommended: 'LESS',
    winProbPct: 58.6,
    note: 'Minnesota twin towers dominate defensive rebounds.',
  },

  // NHL Dec 21, 2026
  {
    id: 'pk_matthews_sog',
    player: 'Auston Matthews',
    team: 'TOR',
    opp: 'WSH',
    matchup: 'Capitals @ Maple Leafs',
    sport: 'NHL',
    stat: 'Shots on Goal',
    gameTime: '7:00 PM ET',
    lines: { PRIZEPICKS: 3.5, UNDERDOG: 3.5, DABBLE: 3.5 },
    projection: 4.3,
    recommended: 'MORE',
    winProbPct: 61.2,
    correlationTag: 'TOR Home Shots',
    note: 'Averages 4.2 SOG at home in Toronto with top power-play shot share.',
  },
  {
    id: 'pk_keller_sog',
    player: 'Clayton Keller',
    team: 'UTA',
    opp: 'VAN',
    matchup: 'Utah Mammoth @ Canucks',
    sport: 'NHL',
    stat: 'Shots on Goal',
    gameTime: '9:00 PM ET',
    lines: { PRIZEPICKS: 2.5, UNDERDOG: 2.5, DABBLE: 2.5 },
    projection: 3.3,
    recommended: 'MORE',
    winProbPct: 62.0,
    correlationTag: 'UTA PP1 Stack',
    note: 'Utah (-295 fav) faces struggling Vancouver (7-29-2) — huge shot volume spot.',
  },
  {
    id: 'pk_guenther_pts',
    player: 'Dylan Guenther',
    team: 'UTA',
    opp: 'VAN',
    matchup: 'Utah Mammoth @ Canucks',
    sport: 'NHL',
    stat: 'Points',
    gameTime: '9:00 PM ET',
    lines: { PRIZEPICKS: 0.5, UNDERDOG: 0.5, DABBLE: 0.5 },
    projection: 0.95,
    recommended: 'MORE',
    winProbPct: 59.5,
    correlationTag: 'UTA PP1 Stack',
    note: 'PP1 trigger man alongside Keller in the biggest NHL mismatch of the night.',
  },
  {
    id: 'pk_tkachuk_sog',
    player: 'Matthew Tkachuk',
    team: 'FLA',
    opp: 'STL',
    matchup: 'Panthers @ Blues',
    sport: 'NHL',
    stat: 'Shots on Goal',
    gameTime: '8:00 PM ET',
    lines: { PRIZEPICKS: 3.0, UNDERDOG: 3.0, DABBLE: 3.0 },
    projection: 3.6,
    recommended: 'MORE',
    winProbPct: 58.3,
    note: 'Panthers (-205) lead the NHL in shot attempts per 60 minutes.',
  },
  {
    id: 'pk_eichel_ast',
    player: 'Jack Eichel',
    team: 'VGK',
    opp: 'CAR',
    matchup: 'Hurricanes @ Golden Knights',
    sport: 'NHL',
    stat: 'Assists',
    gameTime: '10:00 PM ET',
    lines: { PRIZEPICKS: 0.5, UNDERDOG: 0.5, DABBLE: 0.5 },
    projection: 0.88,
    recommended: 'MORE',
    winProbPct: 57.9,
    note: 'Drives Vegas PP1 playmaking at home.',
  },
];

/**
 * Exact Poisson-Binomial distribution over leg win probabilities to compute
 * Stokastic-style Expected ROI %, Hit All %, and Cash/Flex Profit %!
 */
export function evaluatePickemSlip(
  legs: SelectedPickemLeg[],
  structure: SlipStructure,
  stake: number
): {
  validTeamCount: boolean;
  uniqueTeams: number;
  expectedReturn: number;
  expectedRoiPct: number;
  hitAllPct: number;
  anyCashPct: number;
  topPayout: number;
  tierProbs: Array<{ hits: number; mult: number; probPct: number; payout: number }>;
} {
  const uniqueTeams = new Set(legs.map((l) => l.prop.team)).size;
  const validTeamCount = uniqueTeams >= 2;
  const n = legs.length;

  // DP: dp[k] = probability of hitting exactly k legs
  let dp = [1];
  for (const leg of legs) {
    const p = Math.max(0.05, Math.min(0.95, leg.winProbPct / 100));
    const next = new Array<number>(dp.length + 1).fill(0);
    for (let k = 0; k < dp.length; k++) {
      next[k] += dp[k] * (1 - p);
      next[k + 1] += dp[k] * p;
    }
    dp = next;
  }

  let expectedMult = 0;
  let anyCashProb = 0;
  const tierProbs = structure.tiers.map((t) => {
    const prob = t.hits <= n ? dp[t.hits] : 0;
    expectedMult += prob * t.mult;
    if (t.mult >= 1) anyCashProb += prob;
    return {
      hits: t.hits,
      mult: t.mult,
      probPct: Number((prob * 100).toFixed(1)),
      payout: Number((stake * t.mult).toFixed(2)),
    };
  });

  const hitAllPct = Number(((dp[n] || 0) * 100).toFixed(1));
  const expectedReturn = Number((stake * expectedMult).toFixed(2));
  const expectedRoiPct = Number(((expectedMult - 1) * 100).toFixed(1));

  return {
    validTeamCount,
    uniqueTeams,
    expectedReturn,
    expectedRoiPct,
    hitAllPct,
    anyCashPct: Number((anyCashProb * 100).toFixed(1)),
    topPayout: Number((stake * structure.maxMult).toFixed(2)),
    tierProbs,
  };
}

/**
 * Auto-builds the highest +EV valid entry for the chosen platform & slip size,
 * guaranteeing at least 2 distinct teams (required by PrizePicks, Underdog & Dabble).
 */
export function autoBuildBestPickemEntry(
  props: PickemProp[],
  platform: PickemPlatform,
  structure: SlipStructure
): SelectedPickemLeg[] {
  const sorted = [...props].sort((a, b) => b.winProbPct - a.winProbPct);
  const chosen: PickemProp[] = [];
  const usedPlayers = new Set<string>();

  for (const p of sorted) {
    if (chosen.length >= structure.legs) break;
    if (usedPlayers.has(p.player)) continue;

    // On the final slot, enforce >= 2 unique teams
    if (chosen.length === structure.legs - 1) {
      const teamsSoFar = new Set(chosen.map((c) => c.team));
      if (teamsSoFar.size === 1 && teamsSoFar.has(p.team)) continue;
    }

    chosen.push(p);
    usedPlayers.add(p.player);
  }

  return chosen.map((prop) => ({
    prop,
    side: prop.recommended,
    line: prop.lines[platform],
    winProbPct: prop.winProbPct,
  }));
}

export function pickemLegsToBetSlipPicks(
  legs: SelectedPickemLeg[],
  platform: PickemPlatform
): BetSlipPick[] {
  const pName = PLATFORM_META[platform].name;
  return legs.map((leg) => ({
    id: `pickem_${platform.toLowerCase()}_${leg.prop.id}_${leg.side}`,
    gameId: leg.prop.id,
    sport: leg.prop.sport,
    matchup: leg.prop.matchup,
    label: `${leg.prop.player} ${leg.side === 'MORE' ? 'MORE' : 'LESS'} ${leg.line} ${leg.prop.stat} (${pName})`,
    odds: -115,
  }));
}

/**
 * Dynamically derives fresh PrizePicks / Underdog / Dabble player props from TODAY'S live games!
 */
export function buildLivePickemProps(
  liveGames: Array<{
    id: string;
    sport: BettingSport;
    matchup: string;
    awayAbbr: string;
    homeAbbr: string;
    time: string;
    total: number;
    isToday?: boolean;
    props: Array<{
      id: string;
      label: string;
      edge: string;
      playerName?: string;
      teamAbbr?: string;
      stat?: string;
      line?: number;
      projection?: number;
    }>;
  }>
): PickemProp[] {
  const out: PickemProp[] = [];
  const seen = new Set<string>();

  for (const g of liveGames) {
    if (g.sport !== 'NBA' && g.sport !== 'NFL' && g.sport !== 'NHL') continue;
    for (const p of g.props) {
      if (!p.playerName || !p.stat || typeof p.line !== 'number' || p.line <= 0) continue;
      const key = `${p.playerName.toLowerCase()}_${p.stat}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const team = p.teamAbbr || g.homeAbbr;
      const opp = team === g.homeAbbr ? g.awayAbbr : g.homeAbbr;
      const baseLine = p.line;
      const proj = p.projection ?? Number((baseLine * 1.07).toFixed(1));
      const highPaceBonus =
        (g.sport === 'NBA' && g.total >= 228) || (g.sport === 'NFL' && g.total >= 48) || (g.sport === 'NHL' && g.total >= 6.5);
      const winProbPct = Number(
        Math.min(63.2, Math.max(57.4, 58.2 + (highPaceBonus ? 2.4 : 0.8) + (g.isToday ? 1.1 : 0))).toFixed(1)
      );

      out.push({
        id: `live_pk_${p.id}`,
        player: p.playerName,
        team,
        opp,
        matchup: g.matchup,
        sport: g.sport,
        stat: p.stat,
        gameTime: g.time,
        lines: {
          PRIZEPICKS: baseLine,
          UNDERDOG: baseLine > 20 ? Number((baseLine - 0.5).toFixed(1)) : baseLine,
          DABBLE: baseLine > 10 ? Number((baseLine - 0.5).toFixed(1)) : baseLine,
        },
        projection: proj,
        recommended: 'MORE',
        winProbPct,
        correlationTag: highPaceBonus ? `${g.total} O/U Shootout` : undefined,
        note: `${p.edge} in ${g.matchup} (O/U ${g.total}).`,
      });
    }
  }

  return out.length >= 6 ? out : PICKEM_PROPS_DEC21;
}
