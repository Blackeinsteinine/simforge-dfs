import { getRosterConfig } from '../data/slates';
import type {
  ContestConfig,
  LineupSlot,
  PairwiseCorr,
  Player,
  PlayerRule,
  PlayerSimMetrics,
  ProjectionWeights,
  SimRunResult,
  SimSettings,
  SimulatedLineup,
  Site,
  SlateData,
  Sport,
  TopStackRow,
} from '../types/dfs';
import {
  buildPayoutTiers,
  computeBlendedProjection,
  createNormalRng,
  estimateDuplicates,
  getPlayerSalary,
  mulberry32,
  pearsonCorrelation,
  percentileSorted,
} from './math';

/**
 * Generates correlated Monte Carlo player scores across `simCount` slates.
 * Models game-environment pace/totals, team offensive outbursts, passing vs rushing
 * script correlation (NFL), pitcher-vs-opposing-batters negative correlation (MLB),
 * and teammate usage friction (NBA) with realistic right-tail fantasy skewness.
 */
export function simulateCorrelatedScores(
  slate: SlateData,
  blendedProjs: Record<string, number>,
  simCount: number,
  seed = 1337
): {
  playerIndex: Record<string, number>;
  simScores: Float32Array;
  numPlayers: number;
} {
  const players = slate.players;
  const numPlayers = players.length;
  const playerIndex: Record<string, number> = {};
  players.forEach((p, idx) => {
    playerIndex[p.id] = idx;
  });

  const gameIds = Array.from(new Set(slate.games.map((g) => g.gameId)));
  const gameIdxMap: Record<string, number> = {};
  gameIds.forEach((id, i) => (gameIdxMap[id] = i));

  const teams = Array.from(new Set(players.map((p) => p.team)));
  const teamIdxMap: Record<string, number> = {};
  teams.forEach((t, i) => (teamIdxMap[t] = i));

  const pGameIdx = players.map((p) => gameIdxMap[p.gameId] ?? 0);
  const pTeamIdx = players.map((p) => teamIdxMap[p.team] ?? 0);
  const pOppIdx = players.map((p) => teamIdxMap[p.opp] ?? 0);
  const pMean = players.map((p) => blendedProjs[p.id] ?? 0);
  const pStd = players.map((p) => (pMean[players.indexOf(p)] <= 0 ? 0 : p.stdDev));

  const simScores = new Float32Array(simCount * numPlayers);
  const randN = createNormalRng(seed);

  const gShocks = new Float32Array(gameIds.length);
  const tShocks = new Float32Array(teams.length);
  const passShocks = new Float32Array(teams.length);

  for (let s = 0; s < simCount; s++) {
    for (let g = 0; g < gameIds.length; g++) gShocks[g] = randN();
    for (let t = 0; t < teams.length; t++) {
      tShocks[t] = randN();
      passShocks[t] = randN();
    }

    const rowOffset = s * numPlayers;

    for (let i = 0; i < numPlayers; i++) {
      const mean = pMean[i];
      if (mean <= 0) {
        simScores[rowOffset + i] = 0;
        continue;
      }

      const p = players[i];
      const gZ = gShocks[pGameIdx[i]];
      const tZ = tShocks[pTeamIdx[i]];
      const oppZ = tShocks[pOppIdx[i]];
      const passZ = passShocks[pTeamIdx[i]];
      const eps = randN();

      let z = 0;

      if (slate.sport === 'NFL' || slate.sport === 'NFL_SD') {
        if (p.pos === 'QB') {
          // Strong positive with game total, team score, and team pass script
          z = 0.36 * gZ + 0.44 * tZ + 0.56 * passZ + 0.59 * eps;
        } else if (p.pos === 'WR') {
          z = 0.34 * gZ + 0.32 * tZ + 0.54 * passZ + 0.70 * eps;
        } else if (p.pos === 'TE') {
          z = 0.28 * gZ + 0.28 * tZ + 0.44 * passZ + 0.81 * eps;
        } else if (p.pos === 'RB') {
          // RBs benefit from team TDs and positive script (negative pass script)
          z = 0.22 * gZ + 0.40 * tZ - 0.22 * passZ + 0.86 * eps;
        } else if (p.pos === 'DST') {
          // Strongly anti-correlated with opponent offense & game shootout
          z = -0.35 * gZ - 0.58 * oppZ + 0.73 * eps;
        } else {
          // Kicker
          z = 0.30 * gZ + 0.45 * tZ + 0.84 * eps;
        }
      } else if (slate.sport === 'NBA') {
        // NBA: Positive game pace/OT correlation; slight negative teammate usage friction
        const starWeight = p.usage >= 28 ? 0.24 : -0.18;
        z = 0.44 * gZ + 0.22 * tZ + starWeight * passZ + 0.83 * eps;
      } else if (slate.sport === 'NHL') {
        // NHL: Skaters correlate strongly with same-team line/power-play; Goalies anti-correlate with opponent
        if (p.pos === 'G') {
          z = -0.32 * gZ - 0.62 * oppZ + 0.71 * eps;
        } else {
          z = 0.36 * gZ + 0.54 * tZ + 0.76 * eps;
        }
      } else {
        // MLB: Pitchers anti-correlate with opponent bats; same-team bats correlate strongly
        if (p.pos === 'P') {
          z = -0.28 * gZ - 0.62 * oppZ + 0.73 * eps;
        } else {
          z = 0.35 * gZ + 0.56 * tZ + 0.75 * eps;
        }
      }

      // Apply realistic right-tail fantasy skewness (TDs, HRs, goals, 3PT/OT spikes)
      const skewFactor = slate.sport === 'NBA' ? 0.08 : 0.16;
      const skewedZ = z + skewFactor * (z * z - 1);
      const rawScore = mean + pStd[i] * skewedZ;
      simScores[rowOffset + i] = Math.max(p.pos === 'DST' || p.pos === 'P' || p.pos === 'G' ? -4 : 0, rawScore);
    }
  }

  return { playerIndex, simScores, numPlayers };
}

function getBoomThreshold(player: Player, salary: number, sport: Sport, site: Site): number {
  const k = salary / 1000;
  if (sport === 'NBA') return site === 'DK' ? k * 6.0 + 4 : k * 5.6 + 4;
  if (sport === 'NHL') {
    if (player.pos === 'G') return k * 2.8 + 4;
    return k * 2.5 + 3.5;
  }
  if (sport === 'MLB') {
    if (player.pos === 'P') return site === 'DK' ? k * 2.8 + 4 : k * 3.8 + 4;
    return site === 'DK' ? k * 3.2 + 4 : k * 4.4 + 4;
  }
  // NFL / Showdown
  if (sport === 'NFL_SD') return k * 2.4 + 6;
  return site === 'DK' ? k * 3.1 + 5 : k * 2.7 + 4;
}

/**
 * Computes Stokastic-grade DataHub metrics (Boom%, Bust%, Optimal%, Leverage, Floor/Ceiling)
 * and Top Stacks directly from the simulated correlated slate matrix.
 */
function computeDataHubMetrics(
  slate: SlateData,
  site: Site,
  blendedProjs: Record<string, number>,
  simScores: Float32Array,
  simCount: number
): {
  playerMetrics: Record<string, PlayerSimMetrics>;
  topStacks: TopStackRow[];
} {
  const players = slate.players;
  const numPlayers = players.length;
  const playerMetrics: Record<string, PlayerSimMetrics> = {};

  // Approximate optimal% by counting how often each player is in the top value-adjusted performers per sim
  const optCounts = new Float32Array(numPlayers);
  const posGroups: Record<string, number[]> = {};
  players.forEach((p, idx) => {
    const key = p.pos;
    if (!posGroups[key]) posGroups[key] = [];
    posGroups[key].push(idx);
  });

  const posQuota: Record<string, number> =
    slate.sport === 'NFL'
      ? { QB: 1, RB: 2, WR: 3, TE: 1, DST: 1 }
      : slate.sport === 'NFL_SD'
      ? { QB: 1, RB: 2, WR: 2, TE: 1, K: 0, DST: 0 }
      : slate.sport === 'NBA'
      ? { PG: 2, SG: 2, SF: 2, PF: 1, C: 1 }
      : { P: 2, C: 1, '1B': 1, '2B': 1, '3B': 1, SS: 1, OF: 3 };

  const salaries = players.map((p) => getPlayerSalary(p, site, false));

  // Sample up to 1500 sims for super-fast optimal% estimation
  const optSample = Math.min(simCount, 1500);
  for (let s = 0; s < optSample; s++) {
    const base = s * numPlayers;
    for (const [pos, idxs] of Object.entries(posGroups)) {
      const q = posQuota[pos] ?? 1;
      if (q <= 0) continue;
      // Rank by salary-adjusted score (score - salary*0.0016) to reflect true DFS optimal selection
      const ranked = idxs
        .map((idx) => ({
          idx,
          val: simScores[base + idx] - salaries[idx] * (slate.sport === 'NBA' ? 0.0034 : 0.0014),
        }))
        .sort((a, b) => b.val - a.val);
      for (let k = 0; k < Math.min(q, ranked.length); k++) {
        if (blendedProjs[players[ranked[k].idx].id] > 0) {
          optCounts[ranked[k].idx] += 1;
        }
      }
    }
  }

  const colBuf = new Float32Array(simCount);

  for (let i = 0; i < numPlayers; i++) {
    const p = players[i];
    const sal = salaries[i];
    const proj = blendedProjs[p.id] ?? 0;
    const boomLine = getBoomThreshold(p, sal, slate.sport, site);
    const bustLine = proj * 0.55;

    let sum = 0;
    let booms = 0;
    let busts = 0;
    for (let s = 0; s < simCount; s++) {
      const sc = simScores[s * numPlayers + i];
      colBuf[s] = sc;
      sum += sc;
      if (sc >= boomLine) booms++;
      if (sc <= bustLine) busts++;
    }
    colBuf.sort();

    const optimalPct = Number(((optCounts[i] / optSample) * 100).toFixed(1));
    const effectiveOwn = p.status === 'OUT' ? 0 : p.ownership;
    playerMetrics[p.id] = {
      playerId: p.id,
      blendedProj: proj,
      effectiveOwn,
      salary: sal,
      valuePerK: sal > 0 ? Number(((proj / sal) * 1000).toFixed(2)) : 0,
      boomPct: proj > 0 ? Number(((booms / simCount) * 100).toFixed(1)) : 0,
      bustPct: proj > 0 ? Number(((busts / simCount) * 100).toFixed(1)) : 100,
      optimalPct,
      leverage: Number((optimalPct - effectiveOwn).toFixed(1)),
      floorP10: Number(percentileSorted(colBuf, 10).toFixed(1)),
      medianP50: Number(percentileSorted(colBuf, 50).toFixed(1)),
      ceilingP90: Number(percentileSorted(colBuf, 90).toFixed(1)),
      simMean: Number((sum / simCount).toFixed(1)),
    };
  }

  // Compute Top Stacks (Stokastic-style Top Stacks tool!)
  const teams = Array.from(new Set(players.map((p) => p.team)));
  const stackDefs: Array<{
    team: string;
    opp: string;
    gameId: string;
    stackType: string;
    idxs: number[];
    names: string[];
    projSum: number;
    ownSum: number;
  }> = [];

  for (const team of teams) {
    const teamPlayers = players
      .map((p, idx) => ({ p, idx, proj: blendedProjs[p.id] ?? 0 }))
      .filter((x) => x.p.team === team && x.proj > 0);
    if (teamPlayers.length < 2) continue;

    const opp = teamPlayers[0].p.opp;
    const gameId = teamPlayers[0].p.gameId;

    if (slate.sport === 'NFL' || slate.sport === 'NFL_SD') {
      const qb = teamPlayers.find((x) => x.p.pos === 'QB');
      const passCatchers = teamPlayers
        .filter((x) => x.p.pos === 'WR' || x.p.pos === 'TE')
        .sort((a, b) => b.proj - a.proj)
        .slice(0, 2);
      const bringBack = players
        .map((p, idx) => ({ p, idx, proj: blendedProjs[p.id] ?? 0 }))
        .filter((x) => x.p.team === opp && (x.p.pos === 'WR' || x.p.pos === 'RB' || x.p.pos === 'TE') && x.proj > 0)
        .sort((a, b) => b.proj - a.proj)[0];

      if (qb && passCatchers.length >= 1) {
        const members = [qb, ...passCatchers, ...(bringBack ? [bringBack] : [])];
        stackDefs.push({
          team,
          opp,
          gameId,
          stackType: `QB + ${passCatchers.length}${bringBack ? ' + 1 BB' : ''}`,
          idxs: members.map((m) => m.idx),
          names: members.map((m) => `${m.p.name.split(' ').slice(-1)[0]} (${m.p.pos})`),
          projSum: Number(members.reduce((a, b) => a + b.proj, 0).toFixed(1)),
          ownSum: Number(members.reduce((a, b) => a + b.p.ownership, 0).toFixed(1)),
        });
      }
    } else if (slate.sport === 'MLB') {
      const bats = teamPlayers
        .filter((x) => x.p.pos !== 'P')
        .sort((a, b) => b.proj - a.proj)
        .slice(0, 4);
      if (bats.length >= 3) {
        stackDefs.push({
          team,
          opp,
          gameId,
          stackType: `${bats.length}-Man Bat Stack`,
          idxs: bats.map((m) => m.idx),
          names: bats.map((m) => m.p.name.split(' ').slice(-1)[0]),
          projSum: Number(bats.reduce((a, b) => a + b.proj, 0).toFixed(1)),
          ownSum: Number(bats.reduce((a, b) => a + b.p.ownership, 0).toFixed(1)),
        });
      }
    } else {
      // NBA Game Stack (top 2 team + top 1 opp)
      const core = teamPlayers.sort((a, b) => b.proj - a.proj).slice(0, 2);
      const oppTop = players
        .map((p, idx) => ({ p, idx, proj: blendedProjs[p.id] ?? 0 }))
        .filter((x) => x.p.team === opp && x.proj > 0)
        .sort((a, b) => b.proj - a.proj)[0];
      const members = [...core, ...(oppTop ? [oppTop] : [])];
      stackDefs.push({
        team,
        opp,
        gameId,
        stackType: '2+1 Pace Stack',
        idxs: members.map((m) => m.idx),
        names: members.map((m) => m.p.name.split(' ').slice(-1)[0]),
        projSum: Number(members.reduce((a, b) => a + b.proj, 0).toFixed(1)),
        ownSum: Number(members.reduce((a, b) => a + b.p.ownership, 0).toFixed(1)),
      });
    }
  }

  const stackWins = new Float32Array(stackDefs.length);
  const stackSample = Math.min(simCount, 2000);
  for (let s = 0; s < stackSample; s++) {
    const base = s * numPlayers;
    let bestIdx = -1;
    let bestScore = -1e9;
    for (let k = 0; k < stackDefs.length; k++) {
      let sc = 0;
      for (const pIdx of stackDefs[k].idxs) sc += simScores[base + pIdx];
      // normalize slightly per player count
      const adj = sc / stackDefs[k].idxs.length;
      if (adj > bestScore) {
        bestScore = adj;
        bestIdx = k;
      }
    }
    if (bestIdx >= 0) stackWins[bestIdx] += 1;
  }

  const topStacks: TopStackRow[] = stackDefs
    .map((def, k) => {
      const topStackPct = Number(((stackWins[k] / stackSample) * 100).toFixed(1));
      const avgOwn = def.ownSum / Math.max(1, def.idxs.length);
      let corrSum = 0;
      let pairs = 0;
      for (let a = 0; a < def.idxs.length; a++) {
        for (let b = a + 1; b < def.idxs.length; b++) {
          corrSum += pearsonCorrelation(simScores, numPlayers, simCount, def.idxs[a], def.idxs[b]);
          pairs++;
        }
      }
      return {
        team: def.team,
        opp: def.opp,
        gameId: def.gameId,
        stackType: def.stackType,
        playerNames: def.names,
        projSum: def.projSum,
        ownSum: def.ownSum,
        topStackPct,
        leverage: Number((topStackPct - avgOwn * 0.75).toFixed(1)),
        avgCorr: pairs > 0 ? Number((corrSum / pairs).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.topStackPct - a.topStackPct);

  return { playerMetrics, topStacks };
}

/**
 * Checks whether a candidate player can fill a specific roster slot.
 */
function canFillSlot(player: Player, slot: string, sport: Sport): boolean {
  if (sport === 'NFL_SD') return slot === 'CPT' || slot === 'FLEX';
  if (slot === 'UTIL') return sport === 'NHL' ? player.pos !== 'G' : true;
  if (slot === 'FLEX') return player.pos === 'RB' || player.pos === 'WR' || player.pos === 'TE';
  if (slot === 'G') {
    return sport === 'NBA'
      ? player.eligiblePositions.includes('PG') || player.eligiblePositions.includes('SG')
      : player.eligiblePositions.includes('G') || player.pos === 'G';
  }
  if (slot === 'F') return player.eligiblePositions.includes('SF') || player.eligiblePositions.includes('PF');
  return player.eligiblePositions.includes(slot) || player.pos === slot;
}

/**
 * Builds a single valid, salary-compliant, correlated lineup from a target score vector
 * (derived from SaberSim-style sim bucket sampling + correlation + ownership fade).
 */
export function buildSingleValidLineup(
  slate: SlateData,
  site: Site,
  blendedProjs: Record<string, number>,
  targetScores: Float32Array,
  playerIndex: Record<string, number>,
  rules: Record<string, PlayerRule>,
  settings: SimSettings,
  rng: () => number,
  lockedSlotAssignments?: Record<number, { player: Player; isCaptain: boolean }>,
  lockedGameIds?: Set<string>
): LineupSlot[] | null {
  const roster = getRosterConfig(slate.sport, site);
  const salaryCap = roster.salaryCap;
  const minSalary = Math.floor(salaryCap * (settings.minSalaryPct / 100));
  const numSlots = roster.slots.length;

  const activePlayers = slate.players.filter((p) => {
    const rule = rules[p.id];
    if (p.status === 'OUT') return false;
    if (rule?.exclude) return false;
    if (lockedGameIds && lockedGameIds.has(p.gameId)) return false;
    return (blendedProjs[p.id] ?? 0) > 0;
  });

  // Pre-compute effective objective value for each player
  const objVal: Record<string, number> = {};
  for (const p of activePlayers) {
    const idx = playerIndex[p.id];
    const simTarget = targetScores[idx] ?? blendedProjs[p.id] ?? 0;
    const ownPenalty = (settings.ownershipFade / 10) * (p.ownership * (slate.sport === 'NBA' ? 0.16 : 0.08));
    objVal[p.id] = simTarget - ownPenalty + (rng() - 0.5) * (settings.simDiversity * 0.45);
  }

  // Order slots from most constrained to least constrained
  const slotOrder = roster.slots
    .map((slot, slotIdx) => ({
      slot,
      slotIdx,
      count: activePlayers.filter((p) => canFillSlot(p, slot, slate.sport)).length,
    }))
    .sort((a, b) => {
      if (a.slot === 'CPT') return -1;
      if (b.slot === 'CPT') return 1;
      return a.count - b.count;
    });

  // Pre-compute minimum available salary for each slot type
  const slotMinSal: Record<string, number> = {};
  for (const slot of roster.slots) {
    if (slotMinSal[slot] !== undefined) continue;
    const isCpt = slot === 'CPT';
    const eligibleSals = activePlayers
      .filter((p) => canFillSlot(p, slot, slate.sport))
      .map((p) => getPlayerSalary(p, site, isCpt));
    slotMinSal[slot] = eligibleSals.length > 0 ? Math.min(...eligibleSals) : 3000;
  }

  // Try up to 24 randomized greedy-with-backtrack attempts to find a crisp salary-compliant lineup
  for (let attempt = 0; attempt < 24; attempt++) {
    const chosen: Array<LineupSlot | null> = new Array(numSlots).fill(null);
    const usedIds = new Set<string>();
    let usedSalary = 0;

    // 1. Place locked late-swap slots first (if provided)
    if (lockedSlotAssignments) {
      for (const [sIdxStr, assignment] of Object.entries(lockedSlotAssignments)) {
        const sIdx = Number(sIdxStr);
        const sal = getPlayerSalary(assignment.player, site, assignment.isCaptain);
        const mult = assignment.isCaptain ? 1.5 : 1;
        chosen[sIdx] = {
          slot: roster.slots[sIdx],
          player: assignment.isCaptain ? { ...assignment.player, isCaptain: true } : assignment.player,
          blendedProj: Number(((blendedProjs[assignment.player.id] ?? 0) * mult).toFixed(2)),
          effectiveOwn: assignment.player.ownership,
          salary: sal,
        };
        usedIds.add(assignment.player.id);
        usedSalary += sal;
      }
    }

    // 2. Place user-locked players
    const userLocked = activePlayers.filter((p) => rules[p.id]?.lock && !usedIds.has(p.id));
    for (const lp of userLocked) {
      const openSlot = slotOrder.find(
        (s) => chosen[s.slotIdx] === null && canFillSlot(lp, s.slot, slate.sport)
      );
      if (openSlot) {
        const isCpt = openSlot.slot === 'CPT';
        const sal = getPlayerSalary(lp, site, isCpt);
        const mult = isCpt ? 1.5 : 1;
        chosen[openSlot.slotIdx] = {
          slot: openSlot.slot,
          player: isCpt ? { ...lp, isCaptain: true } : lp,
          blendedProj: Number(((blendedProjs[lp.id] ?? 0) * mult).toFixed(2)),
          effectiveOwn: lp.ownership,
          salary: sal,
        };
        usedIds.add(lp.id);
        usedSalary += sal;
      }
    }

    // Determine anchor team/game for correlation boost (SaberSim Correlation Slider + Stack Rule)
    let anchorTeam: string | null = null;
    let anchorOpp: string | null = null;
    let anchorGame: string | null = null;
    let failed = false;

    for (let step = 0; step < slotOrder.length; step++) {
      const { slot, slotIdx } = slotOrder[step];
      if (chosen[slotIdx] !== null) {
        if (!anchorTeam && (slot === 'QB' || slot === 'CPT')) {
          anchorTeam = chosen[slotIdx]!.player.team;
          anchorOpp = chosen[slotIdx]!.player.opp;
          anchorGame = chosen[slotIdx]!.player.gameId;
        }
        continue;
      }

      const remainingUnfilled = slotOrder
        .slice(step + 1)
        .filter((s) => chosen[s.slotIdx] === null);
      const remainingSlotsAfter = remainingUnfilled.length;

      // Exact minimum salary reserve needed for the remaining unfilled slots (+ small cushion on early attempts)
      const exactMinReserve = remainingUnfilled.reduce(
        (acc, s) => acc + (slotMinSal[s.slot] ?? 3000) + (attempt < 10 ? 250 : 50),
        0
      );
      const maxAllowedSal = salaryCap - usedSalary - exactMinReserve;

      const isCpt = slot === 'CPT';
      let candidates = activePlayers.filter((p) => {
        if (usedIds.has(p.id)) return false;
        if (!canFillSlot(p, slot, slate.sport)) return false;
        const sal = getPlayerSalary(p, site, isCpt);
        if (sal > maxAllowedSal) return false;
        // Avoid opposing DST vs QB in NFL (on first 14 attempts)
        if (attempt < 14 && slate.sport === 'NFL' && slot === 'DST' && anchorTeam && p.opp === anchorTeam) {
          return false;
        }
        // Avoid MLB batter vs own chosen pitcher (on first 14 attempts)
        if (attempt < 14 && slate.sport === 'MLB' && slot !== 'P') {
          const chosenPitcherOpps = chosen
            .filter((c) => c && c.slot === 'P')
            .map((c) => c!.player.opp);
          if (chosenPitcherOpps.includes(p.team)) return false;
        }
        return true;
      });

      // Fallback if strict cushion was slightly too tight: retry with exact zero-cushion cap
      if (candidates.length === 0) {
        const hardReserve = remainingUnfilled.reduce((acc, s) => acc + (slotMinSal[s.slot] ?? 3000), 0);
        const hardMax = salaryCap - usedSalary - hardReserve;
        candidates = activePlayers.filter(
          (p) => !usedIds.has(p.id) && canFillSlot(p, slot, slate.sport) && getPlayerSalary(p, site, isCpt) <= hardMax
        );
      }

      if (candidates.length === 0) {
        failed = true;
        break;
      }

      const corrBoostScale = settings.correlationWeight / 10;

      // Score candidates with correlation & stack awareness
      const scored = candidates.map((p) => {
        const sal = getPlayerSalary(p, site, isCpt);
        const mult = isCpt ? 1.5 : 1;
        let score = objVal[p.id] * mult;

        // Value-per-dollar guidance so lineups naturally use cap cleanly
        const avgRemSal = (salaryCap - usedSalary) / (remainingSlotsAfter + 1);
        const salRatioPenalty = Math.abs(sal - avgRemSal) / salaryCap;
        score -= salRatioPenalty * (slate.sport === 'NBA' ? 6.5 : 3.2);

        // Apply Correlation & Stacking boosts
        if (anchorTeam) {
          if (slate.sport === 'NFL' || slate.sport === 'NFL_SD') {
            if (p.team === anchorTeam && (p.pos === 'WR' || p.pos === 'TE')) {
              const stackBonus =
                settings.stackRule === 'QB_2_BRINGBACK' || settings.stackRule === 'AUTO'
                  ? 5.2
                  : settings.stackRule === 'QB_1_BRINGBACK'
                  ? 3.6
                  : 1.5;
              score += stackBonus * corrBoostScale;
            } else if (p.team === anchorOpp && (p.pos === 'WR' || p.pos === 'RB' || p.pos === 'TE')) {
              const bbBonus = settings.stackRule !== 'NONE' ? 3.4 : 1.0;
              score += bbBonus * corrBoostScale;
            }
          } else if (slate.sport === 'MLB' && slot !== 'P') {
            if (p.team === anchorTeam) {
              const mlbBonus = settings.stackRule === 'TEAM_4_STACK' || settings.stackRule === 'AUTO' ? 4.4 : 1.5;
              score += mlbBonus * corrBoostScale;
            }
          } else if (slate.sport === 'NBA') {
            if (p.gameId === anchorGame) {
              score += 2.8 * corrBoostScale;
            }
          }
        }

        // Small stochastic tie-breaker across top candidates for pool richness
        score += rng() * (1.8 + settings.simDiversity * 0.35);
        return { p, sal, mult, score };
      });

      scored.sort((a, b) => b.score - a.score);
      // Pick from top-3 weighted by rank to prevent identical lineups
      const topN = Math.min(attempt === 0 ? 2 : 4, scored.length);
      const pickIdx = Math.floor(Math.pow(rng(), 1.8) * topN);
      const pick = scored[pickIdx];

      chosen[slotIdx] = {
        slot,
        player: isCpt ? { ...pick.p, isCaptain: true } : pick.p,
        blendedProj: Number(((blendedProjs[pick.p.id] ?? 0) * pick.mult).toFixed(2)),
        effectiveOwn: pick.p.ownership,
        salary: pick.sal,
      };
      usedIds.add(pick.p.id);
      usedSalary += pick.sal;

      if (!anchorTeam) {
        if (slate.sport === 'NFL' && slot === 'QB') {
          anchorTeam = pick.p.team;
          anchorOpp = pick.p.opp;
          anchorGame = pick.p.gameId;
        } else if (slate.sport === 'NFL_SD' && slot === 'CPT') {
          anchorTeam = pick.p.team;
          anchorOpp = pick.p.opp;
          anchorGame = pick.p.gameId;
        } else if (slate.sport === 'MLB' && slot !== 'P') {
          anchorTeam = pick.p.team;
          anchorOpp = pick.p.opp;
          anchorGame = pick.p.gameId;
        } else if (slate.sport === 'NBA' && step === 0) {
          anchorTeam = pick.p.team;
          anchorOpp = pick.p.opp;
          anchorGame = pick.p.gameId;
        }
      }
    }

    if (failed || chosen.some((c) => c === null)) continue;

    // 3. Local upgrade pass: try upgrading slots with leftover salary to get >= minSalary and max objective
    const finalSlots = chosen as LineupSlot[];
    for (let pass = 0; pass < 3; pass++) {
      let improved = false;
      for (let sIdx = 0; sIdx < finalSlots.length; sIdx++) {
        if (lockedSlotAssignments && lockedSlotAssignments[sIdx]) continue;
        const cur = finalSlots[sIdx];
        if (rules[cur.player.id]?.lock) continue;

        const isCpt = cur.slot === 'CPT';
        const remCap = salaryCap - (usedSalary - cur.salary);
        let bestSwap: { p: Player; sal: number; gain: number } | null = null;

        for (const cand of activePlayers) {
          if (usedIds.has(cand.id)) continue;
          if (!canFillSlot(cand, cur.slot, slate.sport)) continue;
          const sal = getPlayerSalary(cand, site, isCpt);
          if (sal > remCap) continue;
          if (usedSalary < minSalary && sal <= cur.salary) continue;
          const mult = isCpt ? 1.5 : 1;
          const curVal = objVal[cur.player.id] * mult;
          const candVal = objVal[cand.id] * mult;
          const gain = candVal - curVal;
          if (gain > 0.25 && (!bestSwap || gain > bestSwap.gain)) {
            bestSwap = { p: cand, sal, gain };
          }
        }

        if (bestSwap) {
          usedIds.delete(cur.player.id);
          usedIds.add(bestSwap.p.id);
          usedSalary = usedSalary - cur.salary + bestSwap.sal;
          const mult = isCpt ? 1.5 : 1;
          finalSlots[sIdx] = {
            slot: cur.slot,
            player: isCpt ? { ...bestSwap.p, isCaptain: true } : bestSwap.p,
            blendedProj: Number(((blendedProjs[bestSwap.p.id] ?? 0) * mult).toFixed(2)),
            effectiveOwn: bestSwap.p.ownership,
            salary: bestSwap.sal,
          };
          improved = true;
        }
      }
      if (!improved) break;
    }

    if (usedSalary <= salaryCap && usedSalary >= minSalary * 0.94) {
      return finalSlots;
    }
  }

  return null;
}

function detectStackLabel(slots: LineupSlot[], sport: Sport): string {
  if (sport === 'NFL_SD') {
    const cpt = slots.find((s) => s.slot === 'CPT');
    const sameTeam = slots.filter((s) => s.slot !== 'CPT' && s.player.team === cpt?.player.team).length;
    const oppTeam = slots.length - 1 - sameTeam;
    return `${cpt?.player.team ?? ''} CPT • ${sameTeam + 1}-${oppTeam} Onslaught`;
  }
  if (sport === 'NFL') {
    const qb = slots.find((s) => s.slot === 'QB');
    if (!qb) return 'Unstacked';
    const teammates = slots.filter(
      (s) => s.slot !== 'QB' && s.slot !== 'DST' && s.player.team === qb.player.team
    ).length;
    const bringBacks = slots.filter(
      (s) => s.slot !== 'DST' && s.player.team === qb.player.opp
    ).length;
    return `${qb.player.team} QB+${teammates}${bringBacks > 0 ? `+${bringBacks} BB` : ''}`;
  }
  const teamCounts: Record<string, number> = {};
  for (const s of slots) {
    if (sport === 'MLB' && s.slot === 'P') continue;
    teamCounts[s.player.team] = (teamCounts[s.player.team] ?? 0) + 1;
  }
  const sorted = Object.entries(teamCounts).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) return 'Balanced';
  const [t1, c1] = sorted[0];
  const [t2, c2] = sorted[1] ?? ['', 0];
  if (sport === 'MLB') {
    return c1 >= 3 ? `${t1} ${c1}-Stack${c2 >= 2 ? ` / ${t2} ${c2}` : ''}` : 'Mini-Stack';
  }
  // NBA game stack check
  const gameCounts: Record<string, number> = {};
  for (const s of slots) gameCounts[s.player.gameId] = (gameCounts[s.player.gameId] ?? 0) + 1;
  const topG = Object.entries(gameCounts).sort((a, b) => b[1] - a[1])[0];
  return topG && topG[1] >= 3 ? `${topG[0].replace('_', '@')} (${topG[1]}x Game)` : `${t1} ${c1}-Stack`;
}

/**
 * Evaluates a single lineup (from pool OR hand-built single-lineup tester)
 * against the simulated contest field across all `simCount` realizations.
 * Produces full Glass-Box X-Ray metrics: Sim ROI, Win%, Top1%, Cash%,
 * Dupe-Adjusted EV, Histogram, Pairwise Correlation Matrix, and EV Attribution.
 */
export function evaluateLineupInContest(
  id: string,
  slots: LineupSlot[],
  sport: Sport,
  site: Site,
  contest: ContestConfig,
  simScores: Float32Array,
  playerIndex: Record<string, number>,
  numPlayers: number,
  simCount: number,
  fieldCash: Float32Array,
  fieldTop10: Float32Array,
  fieldTop1: Float32Array,
  fieldFirst: Float32Array,
  dupeSensitivity: number,
  isHandBuilt = false
): SimulatedLineup {
  const roster = getRosterConfig(sport, site);
  const salary = slots.reduce((acc, s) => acc + s.salary, 0);
  const projSum = Number(slots.reduce((acc, s) => acc + s.blendedProj, 0).toFixed(1));
  const ownSum = Number(slots.reduce((acc, s) => acc + s.effectiveOwn, 0).toFixed(1));
  const { ownProduct, estDupes } = estimateDuplicates(
    slots.map((s) => s.effectiveOwn),
    roster.salaryCap - salary,
    contest.fieldSize,
    sport
  );

  const tiers = buildPayoutTiers(contest);
  const idxs = slots.map((s) => playerIndex[s.player.id]);
  const mults = slots.map((s) => (s.slot === 'CPT' ? 1.5 : 1.0));

  // Dupe-split divisor for top finishes (configurable via dupeSensitivity 0..100)
  const dupeScale = dupeSensitivity / 100;
  const topSplitDivisor = 1 + estDupes * 0.42 * dupeScale;
  const firstSplitDivisor = 1 + estDupes * 0.85 * dupeScale;
  const top01TierPay = Math.min(tiers.firstPlacePayout, tiers.top1Payout * 3.5);

  const scores = new Float32Array(simCount);
  let cashCount = 0;
  let top1Count = 0;
  let winCount = 0;

  let evMinCash = 0;
  let evTop10 = 0;
  let evTop1 = 0;

  let cashLineSum = 0;
  let firstLineSum = 0;

  for (let s = 0; s < simCount; s++) {
    const base = s * numPlayers;
    let total = 0;
    for (let k = 0; k < idxs.length; k++) {
      total += simScores[base + idxs[k]] * mults[k];
    }
    scores[s] = total;

    const cLine = fieldCash[s];
    const t10Line = fieldTop10[s];
    const t1Line = fieldTop1[s];
    const fLine = fieldFirst[s];
    cashLineSum += cLine;
    firstLineSum += fLine;

    if (total >= fLine) {
      winCount++;
      top1Count++;
      cashCount++;
      evTop1 += top01TierPay / firstSplitDivisor;
    } else if (total >= t1Line) {
      top1Count++;
      cashCount++;
      evTop1 += tiers.top1Payout / topSplitDivisor;
    } else if (total >= t10Line) {
      cashCount++;
      evTop10 += tiers.top10Payout;
    } else if (total >= cLine) {
      cashCount++;
      evMinCash += tiers.minCashPayout;
    }
  }

  const totalEv = (evMinCash + evTop10 + evTop1) / simCount;
  const simRoi = Number((((totalEv - contest.entryFee) / Math.max(0.01, contest.entryFee)) * 100).toFixed(1));
  const winPct = Number(((winCount / simCount) * 100).toFixed(2));
  const top1Pct = Number(((top1Count / simCount) * 100).toFixed(2));
  const cashPct = Number(((cashCount / simCount) * 100).toFixed(1));

  const sorted = Float32Array.from(scores).sort();
  const p10 = Number(percentileSorted(sorted, 10).toFixed(1));
  const p50 = Number(percentileSorted(sorted, 50).toFixed(1));
  const p90 = Number(percentileSorted(sorted, 90).toFixed(1));
  const p99 = Number(percentileSorted(sorted, 99).toFixed(1));

  // Build 18-bin histogram for Glass-Box X-Ray visualization
  const minBin = sorted[Math.floor(simCount * 0.01)];
  const maxBin = sorted[Math.floor(simCount * 0.995)];
  const bins = 18;
  const width = Math.max(1, (maxBin - minBin) / bins);
  const histCounts = new Array(bins).fill(0);
  for (let s = 0; s < simCount; s++) {
    const b = Math.min(bins - 1, Math.max(0, Math.floor((scores[s] - minBin) / width)));
    histCounts[b]++;
  }
  const histogram = histCounts.map((count, i) => ({
    bin: Number((minBin + (i + 0.5) * width).toFixed(1)),
    count,
  }));

  // Compute Pairwise Correlation Matrix
  const pairwiseCorrs: PairwiseCorr[] = [];
  let corrSum = 0;
  for (let a = 0; a < idxs.length; a++) {
    for (let b = a + 1; b < idxs.length; b++) {
      const r = pearsonCorrelation(simScores, numPlayers, simCount, idxs[a], idxs[b]);
      corrSum += r;
      pairwiseCorrs.push({
        p1: slots[a].player.name.split(' ').slice(-1)[0],
        p2: slots[b].player.name.split(' ').slice(-1)[0],
        r,
      });
    }
  }
  const avgCorrelation =
    pairwiseCorrs.length > 0 ? Number((corrSum / pairwiseCorrs.length).toFixed(3)) : 0;

  const evDenom = Math.max(0.0001, evMinCash + evTop10 + evTop1);
  const evBreakdown = {
    minCashShare: Math.round((evMinCash / evDenom) * 100),
    top10Share: Math.round((evTop10 / evDenom) * 100),
    top1Share: Math.max(
      0,
      100 - Math.round((evMinCash / evDenom) * 100) - Math.round((evTop10 / evDenom) * 100)
    ),
  };

  // Absolute Cross-Build SaberScore (NOT reset to 100 per build!)
  const saberScore = Number(
    Math.max(10, Math.min(140, 72 + simRoi * 0.36 + top1Pct * 2.4 + avgCorrelation * 35)).toFixed(1)
  );

  // Plain-English Glass-Box Diagnostics
  const diagnostics: string[] = [];
  if (simRoi >= 18) {
    diagnostics.push(`Strong +${simRoi}% simulated ROI driven by ${evBreakdown.top1Share}% top-1% equity share.`);
  } else if (simRoi >= 0) {
    diagnostics.push(`Positive +${simRoi}% EV with balanced ${cashPct}% cash rate and ${top1Pct}% top-1% upside.`);
  } else {
    diagnostics.push(`Negative ${simRoi}% EV — high rake or chalk duplication eats into ceiling payouts.`);
  }

  if (estDupes >= 4) {
    diagnostics.push(`Dupe Warning: ~${estDupes.toFixed(1)} expected field duplicates reduce 1st-place equity by ${Math.round((1 - 1 / firstSplitDivisor) * 100)}%.`);
  } else if (estDupes <= 0.8) {
    diagnostics.push(`Clean Differentiation: ~${estDupes.toFixed(2)} est. dupes preserves near-solo top-prize equity.`);
  }

  if (avgCorrelation >= 0.08) {
    diagnostics.push(`Positive Stack Synergy (avg r = +${avgCorrelation.toFixed(2)}) lifts 99th-percentile tail to ${p99} pts.`);
  } else if (avgCorrelation < 0) {
    diagnostics.push(`Negative internal correlation (avg r = ${avgCorrelation.toFixed(2)}) suppresses tournament ceiling.`);
  }

  return {
    id,
    slots,
    playerIds: slots.map((s) => s.player.id),
    salary,
    salaryCap: roster.salaryCap,
    projSum,
    ownSum,
    ownProduct,
    estDupes,
    saberScore,
    simRoi,
    expectedPayout: Number(totalEv.toFixed(2)),
    winPct,
    top1Pct,
    cashPct,
    p10,
    p50,
    p90,
    p99,
    avgCorrelation,
    stackLabel: detectStackLabel(slots, sport),
    evBreakdown,
    histogram,
    cashLine: Number((cashLineSum / simCount).toFixed(1)),
    firstPlaceLine: Number((firstLineSum / simCount).toFixed(1)),
    pairwiseCorrs,
    diagnostics,
    selected: false,
    isHandBuilt,
  };
}

/**
 * Full end-to-end simulation pipeline:
 * 1. Correlated Game Simulations (SaberSim engine)
 * 2. DataHub Metrics & Top Stacks (Stokastic engine)
 * 3. Realistic Opponent Field Generation (field thresholds per sim)
 * 4. Correlated Candidate Lineup Pool Generation
 * 5. Contest-Level Monte Carlo Evaluation with Dupe-Split & Glass-Box X-Ray
 */
export function runFullSimulation(
  slate: SlateData,
  site: Site,
  weights: ProjectionWeights,
  rules: Record<string, PlayerRule>,
  contest: ContestConfig,
  settings: SimSettings,
  seed = 202612
): SimRunResult {
  const t0 = performance.now();

  const blendedProjs: Record<string, number> = {};
  for (const p of slate.players) {
    blendedProjs[p.id] = computeBlendedProjection(p, weights, rules[p.id]);
  }

  // 1. Correlated Game Sims
  const { playerIndex, simScores, numPlayers } = simulateCorrelatedScores(
    slate,
    blendedProjs,
    settings.simCount,
    seed
  );

  // 2. DataHub Metrics & Top Stacks
  const { playerMetrics, topStacks } = computeDataHubMetrics(
    slate,
    site,
    blendedProjs,
    simScores,
    settings.simCount
  );

  // 3. Build Realistic Opponent Field (160 field lineups weighted by projected ownership)
  const rng = mulberry32(seed + 7919);
  const fieldLineups: Array<{ idxs: number[]; mults: number[] }> = [];
  const fieldSettings: SimSettings = {
    ...settings,
    correlationWeight: 6,
    simDiversity: 7,
    ownershipFade: -4, // The field chases chalk!
    minSalaryPct: 95,
  };
  const fieldTarget = new Float32Array(numPlayers);

  for (let f = 0; f < 140; f++) {
    // Field builds from noisy projections + ownership attraction
    for (let i = 0; i < numPlayers; i++) {
      const p = slate.players[i];
      const base = blendedProjs[p.id] ?? 0;
      fieldTarget[i] = base * (0.86 + rng() * 0.28) + p.ownership * (slate.sport === 'NBA' ? 0.14 : 0.08);
    }
    const slots = buildSingleValidLineup(
      slate,
      site,
      blendedProjs,
      fieldTarget,
      playerIndex,
      {},
      fieldSettings,
      rng
    );
    if (slots) {
      fieldLineups.push({
        idxs: slots.map((s) => playerIndex[s.player.id]),
        mults: slots.map((s) => (s.slot === 'CPT' ? 1.5 : 1)),
      });
    }
  }

  // Compute Contest Field Thresholds (Cash, Top 10%, Top 1%, 1st Place) across EVERY simulation
  const tiers = buildPayoutTiers(contest);
  const fieldCashThresholds = new Float32Array(settings.simCount);
  const fieldTop10Thresholds = new Float32Array(settings.simCount);
  const fieldTop1Thresholds = new Float32Array(settings.simCount);
  const fieldFirstThresholds = new Float32Array(settings.simCount);

  const fCount = Math.max(1, fieldLineups.length);
  const fScores = new Float32Array(fCount);
  // Larger fields push the 1st-place extreme value tail higher (Extreme Value Theory log scaling)
  const fieldSizeScale = Math.log10(Math.max(100, contest.fieldSize)) - 2; // 0 at 100, 2.7 at 50k

  let cashAvgAcc = 0;
  let top1AvgAcc = 0;
  let firstAvgAcc = 0;

  for (let s = 0; s < settings.simCount; s++) {
    const base = s * numPlayers;
    for (let f = 0; f < fCount; f++) {
      const fl = fieldLineups[f];
      let sc = 0;
      for (let k = 0; k < fl.idxs.length; k++) {
        sc += simScores[base + fl.idxs[k]] * fl.mults[k];
      }
      fScores[f] = sc;
    }
    fScores.sort();

    const cashPctile = 100 - tiers.minCashCutoffPct;
    const cashScore = percentileSorted(fScores, cashPctile);
    const p90Score = percentileSorted(fScores, 90);
    const p95Score = percentileSorted(fScores, 95);
    const p99Score = percentileSorted(fScores, 99);
    const tailSpread = Math.max(3, p99Score - p90Score);

    // Extrapolate Top 1% and 1st-Place thresholds accurately for sharp large fields
    const top1Score = p99Score + tailSpread * (0.28 + 0.14 * fieldSizeScale);
    const firstScore = p99Score + tailSpread * (0.85 + 0.34 * fieldSizeScale);

    fieldCashThresholds[s] = cashScore;
    fieldTop10Thresholds[s] = p95Score;
    fieldTop1Thresholds[s] = top1Score;
    fieldFirstThresholds[s] = firstScore;

    cashAvgAcc += cashScore;
    top1AvgAcc += top1Score;
    firstAvgAcc += firstScore;
  }

  // 4. Generate Correlated Candidate Lineup Pool (SaberSim Bucket Sampling)
  const poolMap = new Map<string, LineupSlot[]>();
  const bucketSize = Math.max(1, Math.round(Math.pow(11 - settings.simDiversity, 1.55)));
  const targetVec = new Float32Array(numPlayers);

  const maxAttempts = settings.poolSize * 3;
  for (let a = 0; a < maxAttempts && poolMap.size < settings.poolSize; a++) {
    targetVec.fill(0);
    // Sample `bucketSize` correlated game simulations and average them
    for (let b = 0; b < bucketSize; b++) {
      const simIdx = Math.floor(rng() * settings.simCount);
      const base = simIdx * numPlayers;
      for (let i = 0; i < numPlayers; i++) {
        targetVec[i] += simScores[base + i];
      }
    }
    for (let i = 0; i < numPlayers; i++) {
      targetVec[i] /= bucketSize;
    }

    const slots = buildSingleValidLineup(
      slate,
      site,
      blendedProjs,
      targetVec,
      playerIndex,
      rules,
      settings,
      rng
    );

    if (slots) {
      const sig = slots
        .map((s) => `${s.slot === 'CPT' ? 'C:' : ''}${s.player.id}`)
        .sort()
        .join('|');
      if (!poolMap.has(sig)) {
        poolMap.set(sig, slots);
      }
    }
  }

  // 5. Evaluate Every Candidate Lineup in the Contest Simulator
  const pool: SimulatedLineup[] = [];
  let idx = 1;
  for (const slots of poolMap.values()) {
    const evaluated = evaluateLineupInContest(
      `LU-${String(idx).padStart(3, '0')}`,
      slots,
      slate.sport,
      site,
      contest,
      simScores,
      playerIndex,
      numPlayers,
      settings.simCount,
      fieldCashThresholds,
      fieldTop10Thresholds,
      fieldTop1Thresholds,
      fieldFirstThresholds,
      settings.dupeSensitivity
    );
    pool.push(evaluated);
    idx++;
  }

  pool.sort((a, b) => b.simRoi - a.simRoi);

  const durationMs = Math.max(1, Math.round(performance.now() - t0));

  return {
    simCount: settings.simCount,
    durationMs,
    playerMetrics,
    topStacks,
    pool,
    cashLineAvg: Number((cashAvgAcc / settings.simCount).toFixed(1)),
    top1LineAvg: Number((top1AvgAcc / settings.simCount).toFixed(1)),
    firstPlaceLineAvg: Number((firstAvgAcc / settings.simCount).toFixed(1)),
    playerIndex,
    simScores,
    fieldCashThresholds,
    fieldTop10Thresholds,
    fieldTop1Thresholds,
    fieldFirstThresholds,
    numPlayers,
  };
}
