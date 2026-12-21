import type {
  ContestConfig,
  FlashbackResult,
  LateSwapResult,
  NewsShockScenario,
  Player,
  PlayerRule,
  PortfolioSummary,
  ProjectionWeights,
  SimRunResult,
  SimSettings,
  SimulatedLineup,
  Site,
  SlateData,
} from '../types/dfs';
import { buildPayoutTiers, computeBlendedProjection, mulberry32, percentileSorted } from './math';
import { buildSingleValidLineup, evaluateLineupInContest, runFullSimulation } from './simulator';

function countSharedPlayers(a: SimulatedLineup, b: SimulatedLineup): number {
  const setA = new Set(a.playerIds);
  let shared = 0;
  for (const id of b.playerIds) {
    if (setA.has(id)) shared++;
  }
  return shared;
}

/**
 * Instant Post-Build Portfolio Selector (zero full rebuild required).
 * Enforces:
 * - Anti-Dupe cap (`maxEstDupes`)
 * - Min Uniques (`minUniques`)
 * - Per-player Max Exposure caps (`rules[id].maxExp`)
 * - Joint Portfolio Diversification (`JOINT_PORTFOLIO` vs `GREEDY_ROI`)
 */
export function selectPortfolio(
  pool: SimulatedLineup[],
  settings: SimSettings,
  rules: Record<string, PlayerRule>,
  sortBy: 'simRoi' | 'saberScore' | 'top1Pct' | 'cashPct' | 'projSum' = 'simRoi'
): SimulatedLineup[] {
  const target = Math.min(settings.targetLineups, pool.length);
  if (target <= 0) return [];

  // Filter by Anti-Dupe threshold (relax gracefully if too strict to hit target)
  let eligible = pool.filter((lu) => lu.estDupes <= settings.maxEstDupes);
  if (eligible.length < target) {
    eligible = [...pool].sort((a, b) => a.estDupes - b.estDupes).slice(0, Math.max(target * 2, eligible.length));
  }

  // Sort eligible pool by active sort metric
  const sorted = [...eligible].sort((a, b) => b[sortBy] - a[sortBy]);
  const selected: SimulatedLineup[] = [];
  const expCounts: Record<string, number> = {};
  const gameCounts: Record<string, number> = {};
  const rosterSize = sorted[0]?.playerIds.length ?? 9;

  // Greedy or Joint-Portfolio selection
  for (let pass = 0; pass < 2 && selected.length < target; pass++) {
    const strictPass = pass === 0;

    while (selected.length < target) {
      let bestCand: SimulatedLineup | null = null;
      let bestScore = -1e9;

      for (const cand of sorted) {
        if (selected.includes(cand)) continue;

        // Enforce Min Uniques against all already selected lineups
        let violatesUniques = false;
        let maxShared = 0;
        let totalShared = 0;
        for (const existing of selected) {
          const shared = countSharedPlayers(cand, existing);
          if (shared > maxShared) maxShared = shared;
          totalShared += shared;
          const uniques = rosterSize - shared;
          if (strictPass && uniques < settings.minUniques) {
            violatesUniques = true;
            break;
          }
        }
        if (violatesUniques) continue;

        // Enforce per-player Max Exposure rules
        let violatesExp = false;
        if (strictPass) {
          for (const pid of cand.playerIds) {
            const rule = rules[pid];
            if (rule && rule.maxExp < 100) {
              const nextPct = (((expCounts[pid] ?? 0) + 1) / target) * 100;
              if (nextPct > rule.maxExp + 0.01) {
                violatesExp = true;
                break;
              }
            }
          }
        }
        if (violatesExp) continue;

        let score = cand[sortBy];

        if (settings.portfolioMode === 'JOINT_PORTFOLIO' && selected.length > 0) {
          // Penalize player overlap AND game-environment over-concentration so portfolio maximizes joint Top-1% equity
          const avgShared = totalShared / selected.length;
          let gamePenalty = 0;
          const candGames = new Set(cand.slots.map((s) => s.player.gameId));
          for (const gid of candGames) {
            const gRate = (gameCounts[gid] ?? 0) / selected.length;
            if (gRate > 0.55) gamePenalty += (gRate - 0.55) * 14;
          }
          // Reward hitting under-represented Min-Exposure targets
          let minExpBonus = 0;
          for (const pid of cand.playerIds) {
            const rule = rules[pid];
            if (rule && rule.minExp > 0) {
              const curPct = ((expCounts[pid] ?? 0) / target) * 100;
              if (curPct < rule.minExp) minExpBonus += 12;
            }
          }
          score = score - avgShared * 2.8 - maxShared * 1.1 - gamePenalty + minExpBonus;
        } else if (selected.length > 0) {
          // Even in Greedy mode, respect Min Exposure targets gently
          for (const pid of cand.playerIds) {
            const rule = rules[pid];
            if (rule && rule.minExp > 0) {
              const curPct = ((expCounts[pid] ?? 0) / target) * 100;
              if (curPct < rule.minExp) score += 10;
            }
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestCand = cand;
        }
      }

      if (!bestCand) break;
      selected.push(bestCand);
      for (const pid of bestCand.playerIds) {
        expCounts[pid] = (expCounts[pid] ?? 0) + 1;
      }
      const gSet = new Set(bestCand.slots.map((s) => s.player.gameId));
      for (const gid of gSet) {
        gameCounts[gid] = (gameCounts[gid] ?? 0) + 1;
      }
    }
  }

  return selected;
}

/**
 * True Portfolio Simulator: evaluates all selected lineups SIMULTANEOUSLY
 * across every simulated slate to detect hidden correlated risk ("Fake Diversification").
 */
export function analyzePortfolio(
  selected: SimulatedLineup[],
  slate: SlateData,
  contest: ContestConfig,
  simResult: SimRunResult,
  dupeSensitivity: number
): PortfolioSummary {
  const count = selected.length;
  const totalCost = Number((count * contest.entryFee).toFixed(2));
  if (count === 0) {
    return {
      count: 0,
      totalCost: 0,
      expectedReturn: 0,
      expectedProfit: 0,
      portfolioRoi: 0,
      portfolioTop1Prob: 0,
      portfolioWinProb: 0,
      portfolioCashProb: 0,
      bankrollVar95: 0,
      avgPairwiseOverlap: 0,
      maxGameConcentrationPct: 0,
      topGameLabel: '-',
      gameExposure: [],
      playerExposure: [],
      overlapSample: [],
      diversificationGrade: 'D',
    };
  }

  const tiers = buildPayoutTiers(contest);
  const { simScores, numPlayers, simCount, playerIndex, fieldCashThresholds, fieldTop10Thresholds, fieldTop1Thresholds, fieldFirstThresholds } =
    simResult;
  const dupeScale = dupeSensitivity / 100;

  const luMeta = selected.map((lu) => ({
    idxs: lu.slots.map((s) => playerIndex[s.player.id]),
    mults: lu.slots.map((s) => (s.slot === 'CPT' ? 1.5 : 1)),
    topDiv: 1 + lu.estDupes * 0.42 * dupeScale,
    firstDiv: 1 + lu.estDupes * 0.85 * dupeScale,
  }));

  const slateProfits = new Float32Array(simCount);
  let top1Hits = 0;
  let winHits = 0;
  let positiveSlates = 0;
  let totalReturnAcc = 0;

  // Evaluate joint portfolio across up to 2500 sims for sub-25ms reactivity
  const evalSims = Math.min(simCount, 2500);
  for (let s = 0; s < evalSims; s++) {
    const base = s * numPlayers;
    const cLine = fieldCashThresholds[s];
    const t10Line = fieldTop10Thresholds[s];
    const t1Line = fieldTop1Thresholds[s];
    const fLine = fieldFirstThresholds[s];

    let slateReturn = 0;
    let hitTop1 = false;
    let hitWin = false;

    for (let l = 0; l < count; l++) {
      const m = luMeta[l];
      let sc = 0;
      for (let k = 0; k < m.idxs.length; k++) {
        sc += simScores[base + m.idxs[k]] * m.mults[k];
      }
      if (sc >= fLine) {
        slateReturn += tiers.firstPlacePayout / m.firstDiv;
        hitWin = true;
        hitTop1 = true;
      } else if (sc >= t1Line) {
        slateReturn += tiers.top1Payout / m.topDiv;
        hitTop1 = true;
      } else if (sc >= t10Line) {
        slateReturn += tiers.top10Payout;
      } else if (sc >= cLine) {
        slateReturn += tiers.minCashPayout;
      }
    }

    if (hitTop1) top1Hits++;
    if (hitWin) winHits++;
    if (slateReturn >= totalCost) positiveSlates++;
    totalReturnAcc += slateReturn;
    slateProfits[s] = slateReturn - totalCost;
  }

  const profitSlice = slateProfits.subarray(0, evalSims).sort();
  const var95Dollar = Math.abs(Math.min(0, percentileSorted(profitSlice, 5)));
  const bankrollVar95 = Number(((var95Dollar / Math.max(1, totalCost)) * 100).toFixed(1));

  const expectedReturn = Number((totalReturnAcc / evalSims).toFixed(2));
  const expectedProfit = Number((expectedReturn - totalCost).toFixed(2));
  const portfolioRoi = Number(((expectedProfit / Math.max(1, totalCost)) * 100).toFixed(1));

  // Pairwise Overlap & Sample Heatmap (up to 10x10)
  let overlapSum = 0;
  let pairCount = 0;
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      overlapSum += countSharedPlayers(selected[i], selected[j]);
      pairCount++;
    }
  }
  const avgPairwiseOverlap = pairCount > 0 ? Number((overlapSum / pairCount).toFixed(2)) : 0;

  const sampleSize = Math.min(10, count);
  const overlapSample: number[][] = [];
  for (let i = 0; i < sampleSize; i++) {
    const row: number[] = [];
    for (let j = 0; j < sampleSize; j++) {
      row.push(i === j ? selected[i].playerIds.length : countSharedPlayers(selected[i], selected[j]));
    }
    overlapSample.push(row);
  }

  // Player & Game Exposures
  const pCounts: Record<string, number> = {};
  const gCounts: Record<string, number> = {};
  for (const lu of selected) {
    const seenG = new Set<string>();
    for (const s of lu.slots) {
      pCounts[s.player.id] = (pCounts[s.player.id] ?? 0) + 1;
      seenG.add(s.player.gameId);
    }
    for (const gid of seenG) gCounts[gid] = (gCounts[gid] ?? 0) + 1;
  }

  const playerExposure = Object.entries(pCounts)
    .map(([pid, c]) => {
      const p = slate.players.find((x) => x.id === pid)!;
      const myExp = Number(((c / count) * 100).toFixed(1));
      const fieldOwn = p?.ownership ?? 0;
      return {
        playerId: pid,
        name: p?.name ?? pid,
        pos: p?.pos ?? '',
        team: p?.team ?? '',
        myExp,
        fieldOwn,
        leverage: Number((myExp - fieldOwn).toFixed(1)),
      };
    })
    .sort((a, b) => b.myExp - a.myExp);

  const gameExposure = slate.games
    .map((g) => ({
      gameId: g.gameId,
      label: `${g.away} @ ${g.home}`,
      exposurePct: Number((((gCounts[g.gameId] ?? 0) / count) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.exposurePct - a.exposurePct);

  const topGame = gameExposure[0] ?? { label: '-', exposurePct: 0 };

  // Grade Diversification
  const rosterLen = selected[0].playerIds.length;
  const overlapRatio = count === 1 ? 0.3 : avgPairwiseOverlap / rosterLen;
  let diversificationGrade: PortfolioSummary['diversificationGrade'] = 'B';
  if (count === 1) {
    diversificationGrade = selected[0].estDupes < 1.5 ? 'A' : 'B';
  } else if (overlapRatio <= 0.34 && topGame.exposurePct <= 72) {
    diversificationGrade = 'A+';
  } else if (overlapRatio <= 0.44 && topGame.exposurePct <= 82) {
    diversificationGrade = 'A';
  } else if (overlapRatio <= 0.54) {
    diversificationGrade = 'B+';
  } else if (overlapRatio <= 0.64) {
    diversificationGrade = 'B';
  } else if (overlapRatio <= 0.74) {
    diversificationGrade = 'C';
  } else {
    diversificationGrade = 'D';
  }

  return {
    count,
    totalCost,
    expectedReturn,
    expectedProfit,
    portfolioRoi,
    portfolioTop1Prob: Number(((top1Hits / evalSims) * 100).toFixed(1)),
    portfolioWinProb: Number(((winHits / evalSims) * 100).toFixed(2)),
    portfolioCashProb: Number(((positiveSlates / evalSims) * 100).toFixed(1)),
    bankrollVar95,
    avgPairwiseOverlap,
    maxGameConcentrationPct: topGame.exposurePct,
    topGameLabel: topGame.label,
    gameExposure,
    playerExposure,
    overlapSample,
    diversificationGrade,
  };
}

/**
 * Structure-Preserving Late Swap & Live News Shock Engine.
 * Locks all games in locked waves, applies an injury/weather shock to the slate,
 * re-simulates the updated environment, and swaps ONLY unlocked slots while
 * preserving QB-WR / game stack structure and reporting exact EV delta.
 */
export function runStructurePreservingLateSwap(
  currentLineups: SimulatedLineup[],
  slate: SlateData,
  shock: NewsShockScenario,
  site: Site,
  weights: ProjectionWeights,
  rules: Record<string, PlayerRule>,
  contest: ContestConfig,
  settings: SimSettings
): { updatedSlate: SlateData; updatedSim: SimRunResult; swapResult: LateSwapResult } {
  // 1. Apply news shock and lock earlier waves
  const updatedGames = slate.games.map((g) => ({
    ...g,
    locked: g.wave === 'EARLY' || (shock.wave === 'LATE' && g.wave === 'MID'),
  }));
  const lockedGameIds = new Set(updatedGames.filter((g) => g.locked).map((g) => g.gameId));

  const updatedPlayers: Player[] = slate.players.map((p) => {
    if (p.id === shock.outPlayerId) {
      return { ...p, status: 'OUT', ownership: 0, newsNote: 'RULED OUT (Late News)' };
    }
    const ben = shock.beneficiaries.find((b) => b.playerId === p.id);
    if (ben) {
      return {
        ...p,
        projHouse: Number((p.projHouse + ben.projDelta).toFixed(1)),
        projMarket: Number((p.projMarket + ben.projDelta * 0.92).toFixed(1)),
        projSharp: Number((p.projSharp + ben.projDelta * 1.08).toFixed(1)),
        ownership: Number(Math.min(82, p.ownership + ben.ownDelta).toFixed(1)),
        usage: Math.min(45, p.usage + ben.usageDelta),
        newsNote: ben.note,
      };
    }
    return { ...p };
  });

  const updatedSlate: SlateData = {
    ...slate,
    games: updatedGames,
    players: updatedPlayers,
  };

  // 2. Re-run correlated sim with post-news reality
  const updatedSim = runFullSimulation(updatedSlate, site, weights, rules, contest, settings, 99123);

  const blendedProjs: Record<string, number> = {};
  for (const p of updatedPlayers) {
    blendedProjs[p.id] = computeBlendedProjection(p, weights, rules[p.id]);
  }

  // 3. Re-evaluate pre-swap lineups under the NEW post-news reality (showing the hit of keeping an OUT player or stale chalk)
  const rng = mulberry32(4421);
  const preEvals = currentLineups.map((lu) => {
    const refreshedSlots = lu.slots.map((s) => {
      const pNew = updatedPlayers.find((x) => x.id === s.player.id) ?? s.player;
      const mult = s.slot === 'CPT' ? 1.5 : 1;
      return {
        ...s,
        player: s.slot === 'CPT' ? { ...pNew, isCaptain: true } : pNew,
        blendedProj: Number(((blendedProjs[pNew.id] ?? 0) * mult).toFixed(2)),
        effectiveOwn: pNew.ownership,
      };
    });
    return evaluateLineupInContest(
      lu.id,
      refreshedSlots,
      updatedSlate.sport,
      site,
      contest,
      updatedSim.simScores,
      updatedSim.playerIndex,
      updatedSim.numPlayers,
      updatedSim.simCount,
      updatedSim.fieldCashThresholds,
      updatedSim.fieldTop10Thresholds,
      updatedSim.fieldTop1Thresholds,
      updatedSim.fieldFirstThresholds,
      settings.dupeSensitivity
    );
  });

  // 4. Perform Structure-Preserving Late Swap on each lineup (only replacing unlocked slots)
  const updatedLineups: SimulatedLineup[] = [];
  const beforeAfter: LateSwapResult['beforeAfter'] = [];
  let swappedCount = 0;
  let stackPreservedCount = 0;

  const targetVec = new Float32Array(updatedSim.numPlayers);
  for (let i = 0; i < updatedPlayers.length; i++) {
    targetVec[i] = blendedProjs[updatedPlayers[i].id] ?? 0;
  }

  for (let i = 0; i < currentLineups.length; i++) {
    const pre = preEvals[i];
    const lockedMap: Record<number, { player: Player; isCaptain: boolean }> = {};
    let hasUnlockedOrOut = false;

    pre.slots.forEach((s, slotIdx) => {
      const isLocked = lockedGameIds.has(s.player.gameId);
      if (isLocked) {
        lockedMap[slotIdx] = { player: s.player, isCaptain: s.slot === 'CPT' };
      } else {
        hasUnlockedOrOut = true;
      }
    });

    const hasOutPlayer = pre.slots.some((s) => s.player.status === 'OUT');

    if (!hasUnlockedOrOut) {
      updatedLineups.push(pre);
      continue;
    }

    // Try 4 correlated swap candidates and keep the highest Post-Swap Sim ROI that preserves stack structure
    let bestPost = pre;
    for (let t = 0; t < 4; t++) {
      const simPick = Math.floor(rng() * updatedSim.simCount);
      const base = simPick * updatedSim.numPlayers;
      for (let pIdx = 0; pIdx < updatedSim.numPlayers; pIdx++) {
        targetVec[pIdx] = 0.65 * (blendedProjs[updatedPlayers[pIdx].id] ?? 0) + 0.35 * updatedSim.simScores[base + pIdx];
      }

      const candSlots = buildSingleValidLineup(
        updatedSlate,
        site,
        blendedProjs,
        targetVec,
        updatedSim.playerIndex,
        rules,
        { ...settings, correlationWeight: Math.max(7, settings.correlationWeight) },
        rng,
        lockedMap,
        lockedGameIds
      );

      if (candSlots) {
        const evalCand = evaluateLineupInContest(
          pre.id,
          candSlots,
          updatedSlate.sport,
          site,
          contest,
          updatedSim.simScores,
          updatedSim.playerIndex,
          updatedSim.numPlayers,
          updatedSim.simCount,
          updatedSim.fieldCashThresholds,
          updatedSim.fieldTop10Thresholds,
          updatedSim.fieldTop1Thresholds,
          updatedSim.fieldFirstThresholds,
          settings.dupeSensitivity
        );
        if (hasOutPlayer || evalCand.simRoi > bestPost.simRoi + 0.5) {
          if (bestPost === pre || evalCand.simRoi > bestPost.simRoi) {
            bestPost = evalCand;
          }
        }
      }
    }

    const oldIds = new Set(pre.playerIds);
    const newIds = new Set(bestPost.playerIds);
    const removedPlayers = pre.slots.filter((s) => !newIds.has(s.player.id)).map((s) => s.player.name);
    const addedPlayers = bestPost.slots.filter((s) => !oldIds.has(s.player.id)).map((s) => s.player.name);

    const changed = removedPlayers.length > 0;
    const stackKept = bestPost.avgCorrelation >= pre.avgCorrelation - 0.03;
    if (changed) swappedCount++;
    if (stackKept) stackPreservedCount++;

    beforeAfter.push({
      lineupId: pre.id,
      preRoi: pre.simRoi,
      postRoi: bestPost.simRoi,
      removedPlayers,
      addedPlayers,
      stackKept,
    });
    updatedLineups.push({ ...bestPost, selected: true });
  }

  const preAvgRoi = Number(
    (preEvals.reduce((a, b) => a + b.simRoi, 0) / Math.max(1, preEvals.length)).toFixed(1)
  );
  const postAvgRoi = Number(
    (updatedLineups.reduce((a, b) => a + b.simRoi, 0) / Math.max(1, updatedLineups.length)).toFixed(1)
  );
  const prePort = analyzePortfolio(preEvals, updatedSlate, contest, updatedSim, settings.dupeSensitivity);
  const postPort = analyzePortfolio(updatedLineups, updatedSlate, contest, updatedSim, settings.dupeSensitivity);

  return {
    updatedSlate,
    updatedSim,
    swapResult: {
      newsTitle: shock.title,
      lockedCount: lockedGameIds.size,
      swappedLineups: swappedCount,
      preAvgRoi,
      postAvgRoi,
      roiDelta: Number((postAvgRoi - preAvgRoi).toFixed(1)),
      preTop1Prob: prePort.portfolioTop1Prob,
      postTop1Prob: postPort.portfolioTop1Prob,
      stackPreservedPct: Math.round((stackPreservedCount / Math.max(1, currentLineups.length)) * 100),
      beforeAfter: beforeAfter.filter((b) => b.removedPlayers.length > 0).slice(0, 12),
      updatedLineups,
    },
  };
}

/**
 * Universal Post-Slate Contest Flashback (supports BOTH DraftKings & FanDuel!).
 * Draws a realized correlated slate outcome, grades your pre-lock process vs luck,
 * computes the Slate Optimal Lineup vs Your Best Lineup, and diagnoses process leaks.
 */
export function runContestFlashback(
  selected: SimulatedLineup[],
  slate: SlateData,
  site: Site,
  contest: ContestConfig,
  simResult: SimRunResult,
  dupeSensitivity: number,
  slateSeed = 777
): FlashbackResult {
  const { simScores, numPlayers, simCount, playerIndex, fieldCashThresholds, fieldTop10Thresholds, fieldTop1Thresholds, fieldFirstThresholds } =
    simResult;
  const simIdx = Math.abs(slateSeed * 97) % simCount;
  const base = simIdx * numPlayers;

  const actualScores: Record<string, number> = {};
  slate.players.forEach((p, idx) => {
    actualScores[p.id] = Number(simScores[base + idx].toFixed(1));
  });

  const cashLineActual = Number(fieldCashThresholds[simIdx].toFixed(1));
  const top10Actual = fieldTop10Thresholds[simIdx];
  const top1Actual = fieldTop1Thresholds[simIdx];
  const winningScoreActual = Number(fieldFirstThresholds[simIdx].toFixed(1));

  const tiers = buildPayoutTiers(contest);
  const dupeScale = dupeSensitivity / 100;

  let totalCost = selected.length * contest.entryFee;
  let totalActualReturn = 0;
  let preExpectedRoiSum = 0;
  let bestLu = selected[0];
  let bestActualScore = -1e9;
  let bestPayout = 0;

  for (const lu of selected) {
    let sc = 0;
    for (const s of lu.slots) {
      const mult = s.slot === 'CPT' ? 1.5 : 1;
      sc += (actualScores[s.player.id] ?? 0) * mult;
    }
    let pay = 0;
    if (sc >= winningScoreActual) pay = tiers.firstPlacePayout / (1 + lu.estDupes * 0.85 * dupeScale);
    else if (sc >= top1Actual) pay = tiers.top1Payout / (1 + lu.estDupes * 0.42 * dupeScale);
    else if (sc >= top10Actual) pay = tiers.top10Payout;
    else if (sc >= cashLineActual) pay = tiers.minCashPayout;

    totalActualReturn += pay;
    preExpectedRoiSum += lu.simRoi;

    if (sc > bestActualScore) {
      bestActualScore = sc;
      bestLu = lu;
      bestPayout = pay;
    }
  }

  const portfolioPreExpectedRoi = Number((preExpectedRoiSum / Math.max(1, selected.length)).toFixed(1));
  const portfolioActualRoi = Number(
    (((totalActualReturn - totalCost) / Math.max(1, totalCost)) * 100).toFixed(1)
  );
  const luckDelta = Number((portfolioActualRoi - portfolioPreExpectedRoi).toFixed(1));

  // Find Slate Optimal Lineup for this realized sim
  const optTarget = new Float32Array(numPlayers);
  for (let i = 0; i < numPlayers; i++) optTarget[i] = simScores[base + i];
  const optSlots = buildSingleValidLineup(
    slate,
    site,
    actualScores,
    optTarget,
    playerIndex,
    {},
    {
      simCount: 100,
      correlationWeight: 0,
      simDiversity: 0,
      ownershipFade: 0,
      minSalaryPct: 90,
      maxEstDupes: 999,
      minUniques: 1,
      targetLineups: 1,
      poolSize: 1,
      stackRule: 'NONE',
      portfolioMode: 'GREEDY_ROI',
      dupeSensitivity: 0,
    },
    mulberry32(slateSeed + 19)
  );

  const optimalPlayers = (optSlots ?? []).map((s) => ({
    name: s.slot === 'CPT' ? `${s.player.name} (CPT)` : s.player.name,
    pos: s.slot,
    team: s.player.team,
    actual: Number(((actualScores[s.player.id] ?? 0) * (s.slot === 'CPT' ? 1.5 : 1)).toFixed(1)),
    own: s.player.ownership,
    salary: s.salary,
  }));
  const optimalTotal = Number(optimalPlayers.reduce((a, b) => a + b.actual, 0).toFixed(1));
  const optimalSal = optimalPlayers.reduce((a, b) => a + b.salary, 0);

  // Process Grade independent of single-slate outcome!
  const avgDupes = selected.reduce((a, b) => a + b.estDupes, 0) / Math.max(1, selected.length);
  const avgCorr = selected.reduce((a, b) => a + b.avgCorrelation, 0) / Math.max(1, selected.length);
  const processScore = Math.max(
    25,
    Math.min(
      99,
      Math.round(
        68 +
          Math.max(-25, Math.min(25, portfolioPreExpectedRoi * 0.7)) +
          (avgDupes < 2.2 ? 8 : avgDupes > 6 ? -10 : 0) +
          (avgCorr >= 0.06 ? 7 : -4)
      )
    )
  );

  const processGrade: FlashbackResult['processGrade'] =
    processScore >= 92
      ? 'A+'
      : processScore >= 84
      ? 'A'
      : processScore >= 77
      ? 'B+'
      : processScore >= 68
      ? 'B'
      : processScore >= 58
      ? 'C'
      : processScore >= 46
      ? 'D'
      : 'F';

  const diagnostics: FlashbackResult['diagnostics'] = [];
  if (portfolioPreExpectedRoi >= 8) {
    diagnostics.push({
      type: 'good',
      title: `Strong Pre-Lock Process (+${portfolioPreExpectedRoi}% Sim ROI)`,
      detail:
        portfolioActualRoi < 0
          ? `Negative realized result (${portfolioActualRoi}%) is normal single-slate GPP variance — keep your process.`
          : `Positive process aligned with a +${portfolioActualRoi}% realized slate return.`,
    });
  } else {
    diagnostics.push({
      type: 'leak',
      title: `Negative Pre-Lock EV (${portfolioPreExpectedRoi}% Sim ROI)`,
      detail:
        portfolioActualRoi > 0
          ? `You ran hot (+${luckDelta}% above EV), but long-term entries with negative pre-lock ROI lose to rake.`
          : `Both process and outcome lagged — increase Ownership Fade or tighten Anti-Dupe filter.`,
    });
  }

  if (avgDupes > 4.5) {
    diagnostics.push({
      type: 'leak',
      title: `Heavy Chalk Duplication (${avgDupes.toFixed(1)} avg est. dupes)`,
      detail: `Chalk-heavy builds split top payouts. Blend Sharp/Market projections or raise Anti-Dupe filter.`,
    });
  } else {
    diagnostics.push({
      type: 'good',
      title: `Controlled Dupe Risk (${avgDupes.toFixed(2)} avg est. dupes)`,
      detail: `Your lineups preserved standalone first-place equity against the ${contest.fieldSize.toLocaleString()}-entry field.`,
    });
  }

  if (avgCorr < 0.04 && contest.topHeavySkew > 30) {
    diagnostics.push({
      type: 'warn',
      title: `Under-Stacked for Top-Heavy GPP (avg r = ${avgCorr.toFixed(2)})`,
      detail: `Raise the Correlation Slider to 7+ to capture correlated ceiling outcomes.`,
    });
  } else {
    diagnostics.push({
      type: 'good',
      title: `Healthy Stack Correlation (avg r = +${avgCorr.toFixed(2)})`,
      detail: `Correlated teammates/bring-backs properly targeted the 99th-percentile winning tail.`,
    });
  }

  const estPercentile =
    bestActualScore >= winningScoreActual
      ? 99.9
      : bestActualScore >= top1Actual
      ? 99.2
      : bestActualScore >= top10Actual
      ? 95.5
      : bestActualScore >= cashLineActual
      ? 81.0
      : Math.max(5, Math.min(77, Number(((bestActualScore / Math.max(1, cashLineActual)) * 75).toFixed(1))));

  return {
    slateSeed,
    site,
    sport: slate.sport,
    actualScores,
    cashLineActual,
    winningScoreActual,
    optimalLineup: {
      players: optimalPlayers,
      totalActual: optimalTotal,
      totalSalary: optimalSal,
    },
    userBestLineup: {
      id: bestLu?.id ?? '-',
      actualScore: Number(bestActualScore.toFixed(1)),
      preSimRoi: bestLu?.simRoi ?? 0,
      actualPayout: Number(bestPayout.toFixed(2)),
      percentile: estPercentile,
      players: (bestLu?.slots ?? []).map((s) => ({
        name: s.slot === 'CPT' ? `${s.player.name} (CPT)` : s.player.name,
        pos: s.slot,
        team: s.player.team,
        actual: Number(((actualScores[s.player.id] ?? 0) * (s.slot === 'CPT' ? 1.5 : 1)).toFixed(1)),
        proj: s.blendedProj,
      })),
    },
    portfolioPreExpectedRoi,
    portfolioActualRoi,
    luckDelta,
    processScore,
    processGrade,
    diagnostics,
  };
}
