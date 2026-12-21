import type { ContestConfig, Player, PlayerRule, ProjectionWeights, Site, Sport } from '../types/dfs';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createNormalRng(seed: number): () => number {
  const rand = mulberry32(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const val = spare;
      spare = null;
      return val;
    }
    let u = 0;
    let v = 0;
    while (u === 0) u = rand();
    while (v === 0) v = rand();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    const z0 = mag * Math.cos(2.0 * Math.PI * v);
    const z1 = mag * Math.sin(2.0 * Math.PI * v);
    spare = z1;
    return z0;
  };
}

/**
 * Computes blended projection from multiple sources (House, Market, Sharp, Custom CSV)
 * plus optional user per-player boost.
 */
export function computeBlendedProjection(
  player: Player,
  weights: ProjectionWeights,
  rule?: PlayerRule
): number {
  if (player.status === 'OUT') return 0;

  let wHouse = Math.max(0, weights.house);
  let wMarket = Math.max(0, weights.market);
  let wSharp = Math.max(0, weights.sharp);
  let wCustom = player.projCustom !== null ? Math.max(0, weights.custom) : 0;

  let totalW = wHouse + wMarket + wSharp + wCustom;
  if (totalW <= 0) {
    wHouse = 1;
    totalW = 1;
  }

  let base =
    (player.projHouse * wHouse +
      player.projMarket * wMarket +
      player.projSharp * wSharp +
      (player.projCustom ?? 0) * wCustom) /
    totalW;

  if (rule && rule.projBoostPct !== 0) {
    base *= 1 + rule.projBoostPct / 100;
  }

  return Math.max(0, Number(base.toFixed(2)));
}

export function getPlayerSalary(player: Player, site: Site, isCaptain = false): number {
  const base = site === 'DK' ? player.salaryDK : player.salaryFD;
  if (!isCaptain) return base;
  // DraftKings CPT is 1.5x salary rounded to nearest 100; FD MVP is same salary on FD or 1.5x DK style
  return site === 'DK' ? Math.round((base * 1.5) / 100) * 100 : base;
}

export interface PayoutTiers {
  netPrizePool: number;
  minCashPayout: number;
  top10Payout: number;
  top1Payout: number;
  firstPlacePayout: number;
  minCashCutoffPct: number; // e.g. 22%
  top10CutoffPct: number; // e.g. 5%
  top1CutoffPct: number; // e.g. 1%
  firstCutoffPct: number; // e.g. 0.1%
}

/**
 * Derives realistic DFS payout tiers from ContestConfig so users can design
 * Milly Makers, 3-Max SE, 20-Max Mini-Max, Double-Ups, or custom payout curves.
 */
export function buildPayoutTiers(contest: ContestConfig): PayoutTiers {
  const netPrizePool = contest.fieldSize * contest.entryFee * (1 - contest.rakePct / 100);
  const skew = Math.max(0, Math.min(100, contest.topHeavySkew)) / 100;

  if (contest.preset === 'CASH_DU' || skew <= 0.05) {
    const paidRatio = Math.max(0.4, Math.min(0.5, contest.paidPct / 100));
    const flatPay = (contest.entryFee * (1 - contest.rakePct / 100)) / paidRatio;
    return {
      netPrizePool,
      minCashPayout: flatPay,
      top10Payout: flatPay,
      top1Payout: flatPay,
      firstPlacePayout: flatPay,
      minCashCutoffPct: paidRatio * 100,
      top10CutoffPct: 10,
      top1CutoffPct: 1,
      firstCutoffPct: 0.1,
    };
  }

  const paidFrac = Math.max(0.12, Math.min(0.35, contest.paidPct / 100));
  const minCashMult = 1.6 - skew * 0.45; // 1.15x to 1.6x entry fee for min-cash
  const top10Frac = 0.05;
  const top1Frac = 0.01;
  const firstFrac = Math.max(1 / Math.max(50, contest.fieldSize), 0.0012);

  // Allocate remaining pool across top10, top1, and 1st place based on skew
  const minCashCount = Math.max(1, Math.round(contest.fieldSize * Math.max(0.05, paidFrac - top10Frac)));
  const minCashPayout = contest.entryFee * minCashMult;
  const usedByMinCash = minCashCount * minCashPayout;
  const remainingPool = Math.max(contest.entryFee * 5, netPrizePool - usedByMinCash);

  const firstShare = 0.14 + skew * 0.34; // 14% to 48% of remaining pool to top 0.1% / 1st
  const top1Share = 0.32 + skew * 0.12;
  const top10Share = Math.max(0.1, 1 - firstShare - top1Share);

  const top10Count = Math.max(1, Math.round(contest.fieldSize * (top10Frac - top1Frac)));
  const top1Count = Math.max(1, Math.round(contest.fieldSize * (top1Frac - firstFrac)));
  const firstCount = Math.max(1, Math.round(contest.fieldSize * firstFrac));

  const top10Payout = Math.max(minCashPayout * 1.35, (remainingPool * top10Share) / top10Count);
  const top1Payout = Math.max(top10Payout * 2.0, (remainingPool * top1Share) / top1Count);
  // 1st-place headline prize for display; average top-0.1% tier prize scales realistically
  const firstTierAvg = Math.max(top1Payout * 2.6, (remainingPool * firstShare) / firstCount);
  const headlineFirst = Math.min(netPrizePool * 0.25, Math.max(firstTierAvg, netPrizePool * (0.06 + skew * 0.16)));

  return {
    netPrizePool,
    minCashPayout,
    top10Payout,
    top1Payout,
    firstPlacePayout: headlineFirst,
    minCashCutoffPct: paidFrac * 100,
    top10CutoffPct: top10Frac * 100,
    top1CutoffPct: top1Frac * 100,
    firstCutoffPct: firstFrac * 100,
  };
}

/**
 * Estimates expected duplicate entries in a field of size `fieldSize`
 * given player ownerships (in %), salary left on table, and sport.
 * Addresses the #1 complaint about Stokastic & SaberSim: hidden chalk duplication.
 */
export function estimateDuplicates(
  ownershipsPct: number[],
  salaryLeft: number,
  fieldSize: number,
  sport: Sport
): { ownProduct: number; estDupes: number } {
  const probs = ownershipsPct.map((o) => Math.max(0.004, Math.min(0.85, o / 100)));
  let geoLog = 0;
  for (const p of probs) geoLog += Math.log(p);
  const ownProduct = Math.exp(geoLog);

  // Real DFS fields cluster around optimal salary usage (leaving $0-$400 left) and chalk combos.
  // Calibrated multiplier so chalky Showdown lineups get 8-45 dupes in 50K fields,
  // while classic NFL/NBA lineups get 0.1 to 10 dupes depending on ownership & field size.
  const sportClusterFactor =
    sport === 'NFL_SD'
      ? 0.16
      : sport === 'NBA'
        ? 1450
        : sport === 'NFL'
          ? 2800
          : sport === 'NHL'
            ? 1250
            : 1900;
  const salaryPenalty = salaryLeft <= 300 ? 1.35 : salaryLeft <= 800 ? 1.0 : 0.62;

  const rawDupes = fieldSize * ownProduct * sportClusterFactor * salaryPenalty;
  const estDupes = Number(Math.max(0, Math.min(fieldSize * 0.05, rawDupes)).toFixed(2));
  return { ownProduct, estDupes };
}

export function percentileSorted(sorted: Float32Array | number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * (sorted.length - 1))));
  return sorted[idx];
}

export function pearsonCorrelation(
  scores: Float32Array,
  numPlayers: number,
  simCount: number,
  idxA: number,
  idxB: number
): number {
  if (idxA === idxB) return 1;
  let sumA = 0;
  let sumB = 0;
  const step = Math.max(1, Math.floor(simCount / 1000));
  let n = 0;
  for (let s = 0; s < simCount; s += step) {
    const base = s * numPlayers;
    sumA += scores[base + idxA];
    sumB += scores[base + idxB];
    n++;
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let cov = 0;
  let varA = 0;
  let varB = 0;
  for (let s = 0; s < simCount; s += step) {
    const base = s * numPlayers;
    const da = scores[base + idxA] - meanA;
    const db = scores[base + idxB] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }
  const denom = Math.sqrt(varA * varB);
  if (denom <= 1e-6) return 0;
  return Number(Math.max(-0.99, Math.min(0.99, cov / denom)).toFixed(2));
}

export const CONTEST_PRESETS: Record<ContestConfig['preset'], ContestConfig> = {
  MILLY: {
    preset: 'MILLY',
    name: 'Milly Maker (150-Max Top-Heavy)',
    fieldSize: 50000,
    entryFee: 20,
    rakePct: 15,
    paidPct: 21,
    topHeavySkew: 92,
  },
  MINI_MAX: {
    preset: 'MINI_MAX',
    name: 'Mini-Max (20-Max Mid GPP)',
    fieldSize: 10000,
    entryFee: 5,
    rakePct: 15,
    paidPct: 23,
    topHeavySkew: 72,
  },
  THREE_MAX: {
    preset: 'THREE_MAX',
    name: 'Single Entry / 3-Max GPP',
    fieldSize: 1500,
    entryFee: 25,
    rakePct: 13,
    paidPct: 24,
    topHeavySkew: 55,
  },
  CASH_DU: {
    preset: 'CASH_DU',
    name: 'Double-Up / 50-50 Cash',
    fieldSize: 1000,
    entryFee: 10,
    rakePct: 12,
    paidPct: 44,
    topHeavySkew: 0,
  },
  CUSTOM: {
    preset: 'CUSTOM',
    name: 'Custom Payout Curve',
    fieldSize: 5000,
    entryFee: 15,
    rakePct: 14,
    paidPct: 22,
    topHeavySkew: 75,
  },
};
