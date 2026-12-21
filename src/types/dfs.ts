export type Sport = 'NFL' | 'NFL_SD' | 'NBA' | 'NHL' | 'MLB';
export type Site = 'DK' | 'FD';

export interface GameInfo {
  gameId: string;
  away: string;
  home: string;
  vegasTotal: number;
  spread: number; // home spread (negative means home favored)
  startTime: string;
  wave: 'EARLY' | 'MID' | 'LATE';
  locked: boolean;
  venueNote?: string;
}

export interface Player {
  id: string;
  name: string;
  pos: string;
  eligiblePositions: string[];
  team: string;
  opp: string;
  gameId: string;
  salaryDK: number;
  salaryFD: number;
  projHouse: number;
  projMarket: number;
  projSharp: number;
  projCustom: number | null;
  ownership: number; // percentage 0-100
  stdDev: number; // standard deviation of fantasy points
  usage: number; // target share / usage rate / batting order weight (0-45)
  status: 'ACTIVE' | 'Q' | 'OUT';
  newsNote?: string;
  /** Optional captain flag generated dynamically in Showdown */
  isCaptain?: boolean;
  baseId?: string;
}

export interface SlateData {
  sport: Sport;
  label: string;
  subtitle: string;
  games: GameInfo[];
  players: Player[];
  newsShocks: NewsShockScenario[];
}

export interface NewsShockScenario {
  id: string;
  title: string;
  description: string;
  wave: 'MID' | 'LATE';
  outPlayerId: string;
  beneficiaries: Array<{
    playerId: string;
    projDelta: number;
    ownDelta: number;
    usageDelta: number;
    note: string;
  }>;
}

export interface ProjectionWeights {
  house: number;
  market: number;
  sharp: number;
  custom: number;
}

export interface ContestConfig {
  preset: 'MILLY' | 'THREE_MAX' | 'MINI_MAX' | 'CASH_DU' | 'CUSTOM';
  name: string;
  fieldSize: number;
  entryFee: number;
  rakePct: number;
  paidPct: number;
  topHeavySkew: number; // 0 = flat cash, 100 = ultra top-heavy Milly Maker
}

export interface PlayerRule {
  lock: boolean;
  exclude: boolean;
  minExp: number; // 0 - 100
  maxExp: number; // 0 - 100
  projBoostPct: number; // -30 to +30
}

export interface SimSettings {
  simCount: number; // e.g., 2500, 5000, 10000
  correlationWeight: number; // 0 - 10 (SaberSim style)
  simDiversity: number; // 0 - 10 (SaberSim style)
  ownershipFade: number; // 0 - 10 (SaberSim style)
  minSalaryPct: number; // e.g. 94 - 100
  maxEstDupes: number; // Anti-Dupe filter cap
  minUniques: number; // 1 - 5
  targetLineups: number; // 1, 3, 20, 50, 150
  poolSize: number; // 60 - 400 candidate lineups
  stackRule: 'AUTO' | 'QB_2_BRINGBACK' | 'QB_1_BRINGBACK' | 'TEAM_4_STACK' | 'NONE';
  portfolioMode: 'JOINT_PORTFOLIO' | 'GREEDY_ROI';
  dupeSensitivity: number; // 0 - 100
}

export interface PlayerSimMetrics {
  playerId: string;
  blendedProj: number;
  effectiveOwn: number;
  salary: number;
  valuePerK: number;
  boomPct: number;
  bustPct: number;
  optimalPct: number;
  leverage: number; // optimalPct - effectiveOwn
  floorP10: number;
  medianP50: number;
  ceilingP90: number;
  simMean: number;
}

export interface TopStackRow {
  team: string;
  opp: string;
  gameId: string;
  stackType: string;
  playerNames: string[];
  projSum: number;
  ownSum: number;
  topStackPct: number;
  leverage: number;
  avgCorr: number;
}

export interface LineupSlot {
  slot: string;
  player: Player;
  blendedProj: number;
  effectiveOwn: number;
  salary: number;
}

export interface PairwiseCorr {
  p1: string;
  p2: string;
  r: number;
}

export interface SimulatedLineup {
  id: string;
  slots: LineupSlot[];
  playerIds: string[];
  salary: number;
  salaryCap: number;
  projSum: number;
  ownSum: number;
  ownProduct: number;
  estDupes: number;
  saberScore: number; // Cross-build normalized EV index (not capped to 100 per build!)
  simRoi: number; // percentage, e.g. +24.6%
  expectedPayout: number;
  winPct: number; // Top 0.1% / 1st place equity %
  top1Pct: number; // Top 1% finish %
  cashPct: number; // ITM finish %
  p10: number;
  p50: number;
  p90: number;
  p99: number;
  avgCorrelation: number;
  stackLabel: string;
  evBreakdown: {
    minCashShare: number;
    top10Share: number;
    top1Share: number;
  };
  histogram: Array<{ bin: number; count: number }>;
  cashLine: number;
  firstPlaceLine: number;
  pairwiseCorrs: PairwiseCorr[];
  diagnostics: string[];
  selected: boolean;
  isHandBuilt?: boolean;
}

export interface SimRunResult {
  simCount: number;
  durationMs: number;
  playerMetrics: Record<string, PlayerSimMetrics>;
  topStacks: TopStackRow[];
  pool: SimulatedLineup[];
  cashLineAvg: number;
  top1LineAvg: number;
  firstPlaceLineAvg: number;
  /** Compact matrix for portfolio / flashback / single-lineup evaluation */
  playerIndex: Record<string, number>;
  simScores: Float32Array; // length = numPlayers * simCount (row-major by sim)
  fieldCashThresholds: Float32Array;
  fieldTop10Thresholds: Float32Array;
  fieldTop1Thresholds: Float32Array;
  fieldFirstThresholds: Float32Array;
  numPlayers: number;
}

export interface PortfolioSummary {
  count: number;
  totalCost: number;
  expectedReturn: number;
  expectedProfit: number;
  portfolioRoi: number;
  portfolioTop1Prob: number; // P(at least 1 lineup finishes top 1%)
  portfolioWinProb: number; // P(at least 1 lineup finishes top 0.1% / 1st)
  portfolioCashProb: number; // P(portfolio nets positive or cashes)
  bankrollVar95: number; // 95% worst-case drawdown %
  avgPairwiseOverlap: number; // average shared players between lineups
  maxGameConcentrationPct: number;
  topGameLabel: string;
  gameExposure: Array<{ gameId: string; label: string; exposurePct: number }>;
  playerExposure: Array<{
    playerId: string;
    name: string;
    pos: string;
    team: string;
    myExp: number;
    fieldOwn: number;
    leverage: number;
  }>;
  overlapSample: number[][]; // NxN overlap matrix (up to 12x12 for heatmap)
  diversificationGrade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D';
}

export interface LateSwapResult {
  newsTitle: string;
  lockedCount: number;
  swappedLineups: number;
  preAvgRoi: number;
  postAvgRoi: number;
  roiDelta: number;
  preTop1Prob: number;
  postTop1Prob: number;
  stackPreservedPct: number;
  beforeAfter: Array<{
    lineupId: string;
    preRoi: number;
    postRoi: number;
    removedPlayers: string[];
    addedPlayers: string[];
    stackKept: boolean;
  }>;
  updatedLineups: SimulatedLineup[];
}

export interface FlashbackResult {
  slateSeed: number;
  site: Site;
  sport: Sport;
  actualScores: Record<string, number>;
  cashLineActual: number;
  winningScoreActual: number;
  optimalLineup: {
    players: Array<{ name: string; pos: string; team: string; actual: number; own: number; salary: number }>;
    totalActual: number;
    totalSalary: number;
  };
  userBestLineup: {
    id: string;
    actualScore: number;
    preSimRoi: number;
    actualPayout: number;
    percentile: number;
    players: Array<{ name: string; pos: string; team: string; actual: number; proj: number }>;
  };
  portfolioPreExpectedRoi: number;
  portfolioActualRoi: number;
  luckDelta: number; // actual - expected
  processScore: number; // 0-100
  processGrade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';
  diagnostics: Array<{ type: 'good' | 'warn' | 'leak'; title: string; detail: string }>;
}
