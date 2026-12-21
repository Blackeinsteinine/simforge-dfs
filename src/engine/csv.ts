import { getRosterConfig } from '../data/slates';
import type { Player, SimulatedLineup, Site, Sport } from '../types/dfs';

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

  const header = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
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
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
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
    // Contrarian sharp skew to illustrate differentiating from consensus
    const delta = idx % 3 === 0 ? 1.8 : idx % 3 === 1 ? -1.1 : 0.7;
    const proj = Math.max(1, p.projSharp + delta).toFixed(1);
    const own = Math.max(0.5, p.ownership + (idx % 2 === 0 ? -1.4 : 1.1)).toFixed(1);
    rows.push(`"${p.name}",${proj},${own}`);
  });
  return rows.join('\n');
}
