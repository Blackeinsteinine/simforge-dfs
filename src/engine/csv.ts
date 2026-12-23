import { getRosterConfig } from '../data/slates';
import type { GameInfo, Player, SimulatedLineup, Site, SlateData, Sport } from '../types/dfs';

/**
 * Generates an upload-ready DraftKings or FanDuel mass-entry CSV string.
 */
export function exportLineupsToCSV(
  lineups: SimulatedLineup[],
  sport: Sport,
  site: Site
): string {
  const roster = getRosterConfig(sport, site);
  const headers = [...roster.slots, 'Salary', 'Proj', 'Own%', 'EstDupes', 'SimROI%'];

  const rows = lineups.map((lu) => {
    const slotCols = lu.slots.map((s) => {
      const cleanName = s.player.name.replace(/"/g, '""');
      const fakeSiteId = `${site === 'DK' ? '3' : '9'}${Math.abs(hashStr(s.player.id)) % 900000 + 100000}`;
      return `"${cleanName} (${fakeSiteId})"`;
    });
    return [
      ...slotCols,
      String(lu.salary),
      lu.projSum.toFixed(1),
      lu.ownSum.toFixed(1),
      lu.estDupes.toFixed(2),
      `${lu.simRoi.toFixed(1)}%`,
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function splitCsvRow(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Parses an official DraftKings (`DKSalaries.csv`) or FanDuel (`FanDuel-players-list.csv`)
 * file and constructs a complete, ready-to-build SlateData for ANY game or sport!
 */
export function parseSiteSalariesCSV(
  csvText: string,
  fallbackSport: Sport
): { slate: SlateData; detectedSite: Site; detectedSport: Sport; playerCount: number } | null {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 7) return null;

  const header = splitCsvRow(lines[0]).map((h) => h.toLowerCase());
  const nameIdx = header.findIndex((h) => h === 'name' || h === 'nickname' || h.includes('player'));
  const salIdx = header.findIndex((h) => h === 'salary');
  const posIdx = header.findIndex((h) => h === 'position' || h === 'pos');
  const rosterPosIdx = header.findIndex((h) => h === 'roster position');
  const teamIdx = header.findIndex((h) => h === 'teamabbrev' || h === 'team');
  const oppIdx = header.findIndex((h) => h === 'opponent' || h === 'opp');
  const gameIdx = header.findIndex((h) => h.includes('game info') || h === 'game');
  const avgIdx = header.findIndex(
    (h) => h.includes('avgpointspergame') || h === 'fppg' || h.includes('proj') || h.includes('fpts')
  );
  const injIdx = header.findIndex((h) => h.includes('injury') || h === 'status');

  if (nameIdx === -1 || salIdx === -1) return null;

  const isFD = header.includes('fppg') || header.includes('nickname');
  const detectedSite: Site = isFD ? 'FD' : 'DK';

  const rawRows: Array<{
    name: string;
    pos: string;
    rosterPos: string;
    salary: number;
    team: string;
    opp: string;
    gameStr: string;
    fppg: number;
    isOut: boolean;
  }> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvRow(lines[i]);
    const name = cols[nameIdx] || '';
    const salary = parseInt((cols[salIdx] || '').replace(/[^0-9]/g, ''), 10);
    if (!name || !Number.isFinite(salary) || salary < 500) continue;

    const pos = (posIdx >= 0 ? cols[posIdx] : 'FLEX').toUpperCase();
    const rosterPos = (rosterPosIdx >= 0 ? cols[rosterPosIdx] : pos).toUpperCase();
    const team = (teamIdx >= 0 ? cols[teamIdx] : 'TM').toUpperCase();
    const gameStr = gameIdx >= 0 ? cols[gameIdx] : '';
    let opp = oppIdx >= 0 ? cols[oppIdx].toUpperCase() : '';
    if (!opp && gameStr.includes('@')) {
      const m = gameStr.match(/([A-Z]{2,4})@([A-Z]{2,4})/i);
      if (m) {
        opp = m[1].toUpperCase() === team ? m[2].toUpperCase() : m[1].toUpperCase();
      }
    }
    const fppgRaw = avgIdx >= 0 ? parseFloat(cols[avgIdx] || '') : NaN;
    const fppg = Number.isFinite(fppgRaw) && fppgRaw > 0 ? fppgRaw : Math.max(4, salary / 500);
    const injText = injIdx >= 0 ? (cols[injIdx] || '').toUpperCase() : '';
    const isOut = injText === 'O' || injText === 'OUT' || injText === 'IR';

    rawRows.push({ name, pos, rosterPos, salary, team, opp: opp || 'OPP', gameStr, fppg, isOut });
  }

  if (rawRows.length < 6) return null;

  // Detect Showdown (CPT/MVP present) vs Sport
  const hasCpt = rawRows.some((r) => r.rosterPos.includes('CPT') || r.rosterPos.includes('MVP'));
  const allPos = new Set(rawRows.map((r) => r.pos.split('/')[0]));
  let detectedSport: Sport = fallbackSport;
  if (hasCpt) {
    detectedSport = 'NFL_SD';
  } else if (allPos.has('PG') || allPos.has('SG') || allPos.has('PF')) {
    detectedSport = 'NBA';
  } else if (allPos.has('G') && (allPos.has('LW') || allPos.has('RW') || allPos.has('W') || allPos.has('D'))) {
    detectedSport = 'NHL';
  } else if (allPos.has('QB') && allPos.has('RB')) {
    detectedSport = 'NFL';
  } else if (allPos.has('SP') || allPos.has('P') || allPos.has('OF')) {
    detectedSport = 'MLB';
  }

  // Deduplicate Showdown CPT rows (keep base FLEX row; simulator automatically generates CPT 1.5x!)
  const deduped = hasCpt
    ? rawRows.filter((r) => !r.rosterPos.includes('CPT'))
    : rawRows;
  const usableRows = deduped.length >= 6 ? deduped : rawRows;

  const gameMap = new Map<string, GameInfo>();
  const players: Player[] = [];
  const seenPlayerKey = new Set<string>();

  usableRows.forEach((r, idx) => {
    const key = `${r.name.toLowerCase()}_${r.team}`;
    if (seenPlayerKey.has(key)) return;
    seenPlayerKey.add(key);

    const gameId = r.gameStr.includes('@')
      ? r.gameStr.split(' ')[0].replace('@', '_').toUpperCase()
      : [r.team, r.opp].sort().join('_');

    if (!gameMap.has(gameId)) {
      const parts = gameId.split('_');
      gameMap.set(gameId, {
        gameId,
        away: parts[0] || r.team,
        home: parts[1] || r.opp,
        vegasTotal: detectedSport === 'NBA' ? 225 : detectedSport === 'NHL' ? 6.0 : 44.5,
        spread: -2.5,
        startTime: r.gameStr.split(' ').slice(1).join(' ') || 'Tonight',
        wave: 'EARLY',
        locked: false,
      });
    }

    const basePos =
      r.pos === 'LW' || r.pos === 'RW' ? 'W' : r.pos === 'SP' || r.pos === 'RP' ? 'P' : r.pos.split('/')[0];
    const eligSet = new Set<string>();
    if (detectedSport === 'NFL_SD') {
      eligSet.add('CPT');
      eligSet.add('FLEX');
    } else {
      for (const token of r.rosterPos.split('/')) {
        if (token) eligSet.add(token === 'LW' || token === 'RW' ? 'W' : token);
      }
      eligSet.add(basePos);
      if (detectedSport === 'NBA') {
        if (basePos === 'PG' || basePos === 'SG') eligSet.add('G');
        if (basePos === 'SF' || basePos === 'PF') eligSet.add('F');
        eligSet.add('UTIL');
      } else if (detectedSport === 'NHL' && basePos !== 'G') {
        eligSet.add('UTIL');
      } else if (detectedSport === 'NFL' && (basePos === 'RB' || basePos === 'WR' || basePos === 'TE')) {
        eligSet.add('FLEX');
      }
    }

    const salaryDK = detectedSite === 'DK' ? r.salary : Math.round((r.salary * 0.88) / 100) * 100;
    const salaryFD = detectedSite === 'FD' ? r.salary : Math.round((r.salary * 1.12) / 100) * 100;
    const own = Math.max(2, Math.min(48, (r.fppg / Math.max(1, r.salary / 1000)) * 5.2));

    players.push({
      id: `csv_${idx}_${r.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}`,
      name: r.name,
      pos: basePos,
      eligiblePositions: Array.from(eligSet),
      team: r.team,
      opp: r.opp,
      gameId,
      salaryDK,
      salaryFD,
      projHouse: Number(r.fppg.toFixed(1)),
      projMarket: Number((r.fppg * 0.99).toFixed(1)),
      projSharp: Number((r.fppg * 1.03).toFixed(1)),
      projCustom: Number(r.fppg.toFixed(1)),
      ownership: Number(own.toFixed(1)),
      stdDev: Number(Math.max(3, r.fppg * 0.28).toFixed(1)),
      usage: Math.min(35, Math.max(12, Math.round(r.fppg * 0.7))),
      status: r.isOut ? 'OUT' : 'ACTIVE',
    });
  });

  if (players.length < 6) return null;

  const games = Array.from(gameMap.values());
  const label =
    games.length === 1
      ? `${games[0].away} @ ${games[0].home} (Uploaded ${detectedSite} CSV)`
      : `Uploaded ${detectedSite} ${detectedSport} Slate (${games.length} Games)`;

  return {
    slate: {
      sport: detectedSport,
      label,
      subtitle: `${players.length} players loaded directly from your ${detectedSite} CSV`,
      games,
      players,
      newsShocks: [],
    },
    detectedSite,
    detectedSport,
    playerCount: players.length,
  };
}

/**
 * Parses a user-uploaded custom projection CSV (`Name,Proj,Own` or `Player,Projection,Ownership`)
 * and returns matched updates for the current slate so users can break free from consensus chalk.
 */
export function parseCustomProjectionsCSV(
  csvText: string,
  players: Player[]
): {
  matched: number;
  updates: Record<string, { projCustom: number; ownership?: number }>;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { matched: 0, updates: {} };

  const header = splitCsvRow(lines[0]).map((h) => h.toLowerCase());
  const nameIdx = header.findIndex((h) => h.includes('name') || h.includes('player'));
  const projIdx = header.findIndex((h) => h.includes('proj') || h.includes('fpts') || h.includes('pts'));
  const ownIdx = header.findIndex((h) => h.includes('own'));

  if (nameIdx === -1 || projIdx === -1) return { matched: 0, updates: {} };

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const byNormName = new Map<string, Player>();
  for (const p of players) {
    byNormName.set(norm(p.name), p);
  }

  const updates: Record<string, { projCustom: number; ownership?: number }> = {};
  let matched = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvRow(lines[i]);
    const rawName = cols[nameIdx] ?? '';
    const projVal = parseFloat(cols[projIdx] ?? '');
    if (!rawName || Number.isNaN(projVal)) continue;

    const p = byNormName.get(norm(rawName));
    if (p) {
      const ownVal = ownIdx >= 0 ? parseFloat(cols[ownIdx] ?? '') : NaN;
      updates[p.id] = {
        projCustom: Number(Math.max(0, projVal).toFixed(2)),
        ...(Number.isNaN(ownVal) ? {} : { ownership: Number(Math.max(0, Math.min(100, ownVal)).toFixed(1)) }),
      };
      matched++;
    }
  }

  return { matched, updates };
}

/**
 * Generates a realistic sample custom projections CSV for one-click user testing.
 */
export function generateSampleCustomCSV(players: Player[]): string {
  const rows = ['Player,Projection,Ownership'];
  players.forEach((p, idx) => {
    const delta = idx % 3 === 0 ? 1.8 : idx % 3 === 1 ? -1.1 : 0.7;
    const proj = Math.max(1, p.projSharp + delta).toFixed(1);
    const own = Math.max(0.5, p.ownership + (idx % 2 === 0 ? -1.4 : 1.1)).toFixed(1);
    rows.push(`"${p.name}",${proj},${own}`);
  });
  return rows.join('\n');
}
