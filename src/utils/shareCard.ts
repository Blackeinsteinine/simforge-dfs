import { calcParlayPayout, calcSinglePayout, formatAmericanOdds, type BetSlipPick } from '../data/games';

export interface ShareCardPayload {
  title: string;
  subtitle: string;
  picks: BetSlipPick[];
  stake: number;
  siteUrl?: string;
}

export function buildShareText(payload: ShareCardPayload): string {
  const { title, picks, stake } = payload;
  const parlay = calcParlayPayout(stake, picks);
  const lines = [
    `⚡ ${title}`,
    `────────────────────`,
    ...picks.map((p, idx) => `${idx + 1}. [${p.sport}] ${p.label} (${formatAmericanOdds(p.odds)})`),
    `────────────────────`,
  ];
  if (picks.length === 1) {
    const single = calcSinglePayout(stake, picks[0].odds);
    lines.push(`💵 Stake: $${stake} → Pays $${single.total.toFixed(2)}`);
  } else if (picks.length > 1) {
    lines.push(`🔥 ${picks.length}-Leg Parlay (${formatAmericanOdds(parlay.combinedOdds)})`);
    lines.push(`💵 Stake: $${stake} → Pays $${parlay.total.toFixed(2)}`);
  }
  lines.push(`Built with SimForge DFS${payload.siteUrl ? ` • ${payload.siteUrl}` : ''}`);
  return lines.join('\n');
}

export function renderShareCardDataUrl(payload: ShareCardPayload): string {
  const { title, subtitle, picks, stake, siteUrl } = payload;
  const width = 900;
  const rowH = 66;
  const height = Math.max(460, 290 + picks.length * rowH);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Bright blue-to-indigo gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#1d4ed8');
  bg.addColorStop(0.55, '#2563eb');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow circles
  ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
  ctx.beginPath();
  ctx.arc(width - 90, 90, 140, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.beginPath();
  ctx.arc(100, height - 70, 150, 0, Math.PI * 2);
  ctx.fill();

  // Outer white card
  const pad = 34;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 26);
  ctx.fill();

  // Header badge
  ctx.fillStyle = '#f97316';
  roundRect(ctx, pad + 28, pad + 24, 195, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('⚡ SIMFORGE DFS', pad + 48, pad + 48);

  // Title & subtitle
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(title.slice(0, 42), pad + 28, pad + 104);

  ctx.fillStyle = '#475569';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle.slice(0, 68), pad + 28, pad + 132);

  // Picks list
  let y = pad + 158;
  picks.slice(0, 8).forEach((p, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#eff6ff';
    roundRect(ctx, pad + 28, y, width - pad * 2 - 56, 54, 14);
    ctx.fill();

    // Sport pill
    ctx.fillStyle = p.sport === 'NFL' ? '#ea580c' : p.sport === 'NBA' ? '#10b981' : p.sport === 'NHL' ? '#0284c7' : '#7c3aed';
    roundRect(ctx, pad + 40, y + 12, 68, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(p.sport, pad + 54, y + 32);

    // Pick text
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(p.label.slice(0, 42), pad + 122, y + 34);

    // Odds pill
    const oddsStr = formatAmericanOdds(p.odds);
    ctx.fillStyle = '#2563eb';
    roundRect(ctx, width - pad - 132, y + 11, 90, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 17px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(oddsStr, width - pad - 87, y + 33);
    ctx.textAlign = 'left';

    y += rowH;
  });

  // Footer payout bar
  const parlay = calcParlayPayout(stake, picks);
  const single = picks.length === 1 ? calcSinglePayout(stake, picks[0].odds) : null;
  const barY = height - pad - 92;

  ctx.fillStyle = '#10b981';
  roundRect(ctx, pad + 28, barY, width - pad * 2 - 56, 66, 18);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  if (picks.length === 1 && single) {
    ctx.fillText(`Straight Bet $${stake}  →  Pays $${single.total.toFixed(2)}`, pad + 52, barY + 41);
  } else {
    ctx.fillText(
      `${picks.length}-Leg Parlay (${formatAmericanOdds(parlay.combinedOdds)})  •  $${stake} → $${parlay.total.toFixed(2)}`,
      pad + 52,
      barY + 41
    );
  }

  // Bottom small footer url
  ctx.fillStyle = '#64748b';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${siteUrl || 'simforge-dfs'}  •  21+ Only • For Informational & Entertainment Purposes`,
    pad + 30,
    height - pad - 8
  );

  return canvas.toDataURL('image/png');
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
