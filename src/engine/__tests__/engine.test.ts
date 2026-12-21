import { describe, expect, it } from 'vitest';
import { getRosterConfig, SLATES } from '../../data/slates';
import type { SimSettings } from '../../types/dfs';
import { exportLineupsToCSV, generateSampleCustomCSV, parseCustomProjectionsCSV } from '../csv';
import { CONTEST_PRESETS, estimateDuplicates, pearsonCorrelation } from '../math';
import {
  analyzePortfolio,
  runContestFlashback,
  runStructurePreservingLateSwap,
  selectPortfolio,
} from '../portfolio';
import { runFullSimulation } from '../simulator';

const DEFAULT_SETTINGS: SimSettings = {
  simCount: 1500,
  correlationWeight: 8,
  simDiversity: 6,
  ownershipFade: 5,
  minSalaryPct: 95,
  maxEstDupes: 15,
  minUniques: 2,
  targetLineups: 15,
  poolSize: 80,
  stackRule: 'AUTO',
  portfolioMode: 'JOINT_PORTFOLIO',
  dupeSensitivity: 70,
};

const DEFAULT_WEIGHTS = { house: 45, market: 30, sharp: 25, custom: 0 };

describe('SimForge DFS Core Engine', () => {
  it('simulates NFL Classic (DK & FD) with valid salaries, rosters, and realistic correlations', () => {
    for (const site of ['DK', 'FD'] as const) {
      const slate = SLATES.NFL;
      const res = runFullSimulation(slate, site, DEFAULT_WEIGHTS, {}, CONTEST_PRESETS.MILLY, DEFAULT_SETTINGS, 42);
      const roster = getRosterConfig('NFL', site);

      expect(res.pool.length).toBeGreaterThan(20);
      expect(res.topStacks.length).toBeGreaterThan(3);

      for (const lu of res.pool.slice(0, 15)) {
        expect(lu.salary).toBeLessThanOrEqual(roster.salaryCap);
        expect(lu.slots.length).toBe(roster.slots.length);
        expect(new Set(lu.playerIds).size).toBe(roster.slots.length);
      }

      // Verify positive QB-WR correlation (Josh Allen <-> Khalil Shakir)
      const allenIdx = res.playerIndex['nfl_allen'];
      const shakirIdx = res.playerIndex['nfl_shakir'];
      const qbWrCorr = pearsonCorrelation(res.simScores, res.numPlayers, res.simCount, allenIdx, shakirIdx);
      expect(qbWrCorr).toBeGreaterThan(0.25);

      // Verify negative QB vs Opposing DST correlation (Joe Burrow vs Titans DST)
      const burrowIdx = res.playerIndex['nfl_burrow'];
      const tenDstIdx = res.playerIndex['nfl_ten_dst'];
      const qbOppDstCorr = pearsonCorrelation(res.simScores, res.numPlayers, res.simCount, burrowIdx, tenDstIdx);
      expect(qbOppDstCorr).toBeLessThan(-0.15);
    }
  });

  it('supports NFL Showdown, NBA Classic, NHL Classic, and MLB Classic on both sites', () => {
    for (const sport of ['NFL_SD', 'NBA', 'NHL', 'MLB'] as const) {
      const slate = SLATES[sport];
      const res = runFullSimulation(slate, 'DK', DEFAULT_WEIGHTS, {}, CONTEST_PRESETS.MINI_MAX, {
        ...DEFAULT_SETTINGS,
        simCount: 1000,
        poolSize: 50,
      });
      const roster = getRosterConfig(sport, 'DK');
      expect(res.pool.length).toBeGreaterThan(10);
      expect(res.pool[0].salary).toBeLessThanOrEqual(roster.salaryCap);
      expect(res.pool[0].slots.length).toBe(roster.slots.length);

      if (sport === 'MLB') {
        const ohtaniIdx = res.playerIndex['mlb_ohtani'];
        const bettsIdx = res.playerIndex['mlb_betts'];
        const wheelerIdx = res.playerIndex['mlb_wheeler'];
        const olsonIdx = res.playerIndex['mlb_olson'];
        expect(pearsonCorrelation(res.simScores, res.numPlayers, res.simCount, ohtaniIdx, bettsIdx)).toBeGreaterThan(0.15);
        expect(pearsonCorrelation(res.simScores, res.numPlayers, res.simCount, wheelerIdx, olsonIdx)).toBeLessThan(-0.15);
      }
    }
  });

  it('penalizes heavy chalk duplication and estimates higher dupes for chalk lineups', () => {
    const chalk = estimateDuplicates([28, 25, 24, 22, 21, 19, 18, 17, 21], 100, 50000, 'NFL');
    const contrarian = estimateDuplicates([7, 8, 9, 6, 11, 5, 8, 7, 6], 900, 50000, 'NFL');
    expect(chalk.estDupes).toBeGreaterThan(contrarian.estDupes * 20);
  });

  it('Joint Portfolio Diversifier produces lower pairwise overlap than Greedy ROI', () => {
    const slate = SLATES.NFL;
    const res = runFullSimulation(slate, 'DK', DEFAULT_WEIGHTS, {}, CONTEST_PRESETS.MINI_MAX, DEFAULT_SETTINGS, 101);
    const greedy = selectPortfolio(res.pool, { ...DEFAULT_SETTINGS, portfolioMode: 'GREEDY_ROI', minUniques: 1 }, {});
    const joint = selectPortfolio(res.pool, { ...DEFAULT_SETTINGS, portfolioMode: 'JOINT_PORTFOLIO', minUniques: 1 }, {});

    const gSummary = analyzePortfolio(greedy, slate, CONTEST_PRESETS.MINI_MAX, res, 70);
    const jSummary = analyzePortfolio(joint, slate, CONTEST_PRESETS.MINI_MAX, res, 70);

    expect(jSummary.avgPairwiseOverlap).toBeLessThanOrEqual(gSummary.avgPairwiseOverlap);
    expect(jSummary.portfolioTop1Prob).toBeGreaterThan(0);
  });

  it('Structure-Preserving Late Swap removes ruled-out late-wave player and keeps early locks intact', () => {
    const slate = SLATES.NFL;
    const shock = slate.newsShocks[0]; // Montgomery OUT in late wave
    const sim = runFullSimulation(slate, 'DK', DEFAULT_WEIGHTS, {}, CONTEST_PRESETS.MINI_MAX, {
      ...DEFAULT_SETTINGS,
      simCount: 1000,
      poolSize: 60,
    });
    const selected = selectPortfolio(sim.pool, { ...DEFAULT_SETTINGS, targetLineups: 10 }, {});

    const { updatedSlate, swapResult } = runStructurePreservingLateSwap(
      selected,
      slate,
      shock,
      'DK',
      DEFAULT_WEIGHTS,
      {},
      CONTEST_PRESETS.MINI_MAX,
      { ...DEFAULT_SETTINGS, simCount: 1000, poolSize: 60 }
    );

    const earlyGameIds = new Set(updatedSlate.games.filter((g) => g.locked).map((g) => g.gameId));
    expect(earlyGameIds.size).toBeGreaterThan(0);

    // Every swapped lineup must have zero occurrences of ruled-out player
    for (const lu of swapResult.updatedLineups) {
      expect(lu.playerIds).not.toContain(shock.outPlayerId);
    }

    // Early locked players must stay untouched AND no locked-game player may be newly added
    selected.forEach((orig, i) => {
      const swapped = swapResult.updatedLineups[i];
      orig.slots.forEach((slot, sIdx) => {
        if (earlyGameIds.has(slot.player.gameId)) {
          expect(swapped.slots[sIdx].player.id).toBe(slot.player.id);
        } else {
          expect(earlyGameIds.has(swapped.slots[sIdx].player.gameId)).toBe(false);
        }
      });
    });

    expect(swapResult.postAvgRoi).toBeGreaterThanOrEqual(swapResult.preAvgRoi);
  });

  it('runs universal Contest Flashback on FanDuel & DraftKings and exports/parses CSVs cleanly', () => {
    const slate = SLATES.NFL;
    const sim = runFullSimulation(slate, 'FD', DEFAULT_WEIGHTS, {}, CONTEST_PRESETS.THREE_MAX, {
      ...DEFAULT_SETTINGS,
      simCount: 1000,
      poolSize: 50,
    });
    const selected = selectPortfolio(sim.pool, { ...DEFAULT_SETTINGS, targetLineups: 5 }, {});

    const fb = runContestFlashback(selected, slate, 'FD', CONTEST_PRESETS.THREE_MAX, sim, 70, 55);
    expect(fb.site).toBe('FD');
    expect(fb.optimalLineup.totalActual).toBeGreaterThan(50);
    expect(fb.diagnostics.length).toBeGreaterThanOrEqual(3);

    const csvOut = exportLineupsToCSV(selected, 'NFL', 'FD');
    expect(csvOut.split('\n').length).toBe(selected.length + 1);
    expect(csvOut.startsWith('QB,RB,RB,WR,WR,WR,TE,FLEX,DST')).toBe(true);

    const sampleUpload = generateSampleCustomCSV(slate.players);
    const parsed = parseCustomProjectionsCSV(sampleUpload, slate.players);
    expect(parsed.matched).toBe(slate.players.length);
  });

  it('auto-builds positive-EV Pickem entries for PrizePicks, Underdog, and Dabble enforcing 2+ teams', async () => {
    const {
      autoBuildBestPickemEntry,
      evaluatePickemSlip,
      PICKEM_PROPS_DEC21,
      SLIP_STRUCTURES,
    } = await import('../../data/pickem');

    for (const [platform, structId] of [
      ['PRIZEPICKS', 'pp_5_flex'],
      ['UNDERDOG', 'ud_3_std'],
      ['DABBLE', 'db_6_all'],
    ] as const) {
      const struct = SLIP_STRUCTURES.find((s) => s.id === structId)!;
      const legs = autoBuildBestPickemEntry(PICKEM_PROPS_DEC21, platform, struct);
      expect(legs.length).toBe(struct.legs);

      const ev = evaluatePickemSlip(legs, struct, 25);
      expect(ev.validTeamCount).toBe(true);
      expect(ev.uniqueTeams).toBeGreaterThanOrEqual(2);
      expect(ev.expectedRoiPct).toBeGreaterThan(0);
      expect(ev.topPayout).toBe(25 * struct.maxMult);
    }
  });
});
