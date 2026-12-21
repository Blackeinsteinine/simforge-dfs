import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ESPN_FEEDS = [
  { sport: 'NFL', url: 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard' },
  { sport: 'NBA', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
  { sport: 'NHL', url: 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard' },
  { sport: 'NCAAB', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?limit=25' },
];

let gamesCache = { fetchedAt: 0, games: [] };
const CACHE_TTL_MS = 5 * 60 * 1000;

function formatStartTimeET(isoString) {
  try {
    const dt = new Date(isoString);
    return (
      dt.toLocaleTimeString('en-US', {
        timeZone: 'America/New_York',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }) + ' ET'
    );
  } catch {
    return 'TBD';
  }
}

function parseAmericanOdds(raw, fallback = -110) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw !== 0) return Math.round(raw);
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/^EVEN$/i, '100');
    const n = parseInt(cleaned, 10);
    if (Number.isFinite(n) && n !== 0) return n;
  }
  return fallback;
}

function oddsToImpliedPct(odds) {
  if (!odds) return 50;
  return odds > 0 ? (100 / (odds + 100)) * 100 : (Math.abs(odds) / (Math.abs(odds) + 100)) * 100;
}

function parseEspnEvents(sport, payload) {
  const events = Array.isArray(payload?.events) ? payload.events : [];
  const results = [];

  for (const ev of events) {
    const comp = ev?.competitions?.[0];
    if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) continue;

    const homeComp = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0];
    const awayComp = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1];

    const homeTeam = homeComp?.team?.shortDisplayName || homeComp?.team?.displayName || 'Home';
    const awayTeam = awayComp?.team?.shortDisplayName || awayComp?.team?.displayName || 'Away';
    const homeAbbr = homeComp?.team?.abbreviation || 'HOM';
    const awayAbbr = awayComp?.team?.abbreviation || 'AWY';

    const oddsObj = Array.isArray(comp.odds) && comp.odds.length > 0 ? comp.odds[0] : null;
    const spreadText = oddsObj?.details || 'Line Pending';
    const totalNum = typeof oddsObj?.overUnder === 'number' && oddsObj.overUnder > 0
      ? oddsObj.overUnder
      : sport === 'NFL'
        ? 43.5
        : sport === 'NBA'
          ? 224.5
          : sport === 'NHL'
            ? 6.0
            : 145.5;

    const homeMl = parseAmericanOdds(oddsObj?.homeTeamOdds?.moneyLine, -120);
    const awayMl = parseAmericanOdds(oddsObj?.awayTeamOdds?.moneyLine, 100);
    const homeImp = oddsToImpliedPct(homeMl);
    const awayImp = oddsToImpliedPct(awayMl);
    const totalImp = homeImp + awayImp || 100;
    const homeWinPct = Number(((homeImp / totalImp) * 100).toFixed(1));
    const awayWinPct = Number((100 - homeWinPct).toFixed(1));

    const favIsHome = homeWinPct >= awayWinPct;
    const favTeam = favIsHome ? homeTeam : awayTeam;
    const favWinPct = favIsHome ? homeWinPct : awayWinPct;
    const dogTeam = favIsHome ? awayTeam : homeTeam;
    const dogMl = favIsHome ? awayMl : homeMl;

    const statusType = ev?.status?.type || {};
    const statusText = statusType.completed
      ? 'Final'
      : statusType.state === 'in'
        ? statusType.shortDetail || 'LIVE'
        : formatStartTimeET(ev.date);

    const broadcast = comp.broadcasts?.[0]?.names?.[0] || comp.geoBroadcasts?.[0]?.media?.shortName || 'Live Feed';
    const scoreSummary =
      statusType.state === 'in' || statusType.completed
        ? `${awayAbbr} ${awayComp.score ?? 0} - ${homeAbbr} ${homeComp.score ?? 0}`
        : '';

    const isCloseDog = dogMl >= 105 && dogMl <= 175 && Math.abs(homeWinPct - awayWinPct) <= 12;
    const pickLabel = isCloseDog
      ? `${dogTeam} Moneyline (${dogMl > 0 ? '+' + dogMl : dogMl})`
      : spreadText !== 'Line Pending'
        ? spreadText
        : `${favTeam} Moneyline (${(favIsHome ? homeMl : awayMl) > 0 ? '+' + (favIsHome ? homeMl : awayMl) : (favIsHome ? homeMl : awayMl)})`;
    const pickOdds = isCloseDog ? dogMl : spreadText !== 'Line Pending' ? -110 : favIsHome ? homeMl : awayMl;

    results.push({
      id: `live_${sport.toLowerCase()}_${ev.id}`,
      sport,
      away: awayTeam,
      home: homeTeam,
      awayAbbr,
      homeAbbr,
      matchup: `${awayTeam} @ ${homeTeam}`,
      time: statusText,
      startHour: Number.isFinite(Date.parse(ev.date)) ? new Date(ev.date).getHours() + new Date(ev.date).getMinutes() / 60 : 19,
      tv: broadcast,
      scoreSummary,
      isLive: statusType.state === 'in',
      spread: spreadText,
      total: totalNum,
      homeMl,
      awayMl,
      favTeam,
      favWinPct,
      bestBet: {
        label: pickLabel,
        odds: pickOdds,
        tag: isCloseDog ? '🔥 LIVE UPSET VALUE' : favWinPct >= 66 ? '🔒 STRONG FAVORITE' : '🎯 LIVE MARKET LINE',
        valueScore: isCloseDog ? 88 : Math.min(92, Math.round(68 + (favWinPct - 50) * 0.7)),
        isBestValue: isCloseDog || favWinPct >= 64,
        why: scoreSummary
          ? `Live game update (${scoreSummary}). Sportsbook line sits at ${spreadText} with an Over/Under of ${totalNum}.`
          : `Live daily odds show ${favTeam} at ${favWinPct}% implied win probability with a ${totalNum} game total.`,
      },
      props: [
        {
          id: `live_${ev.id}_p1`,
          label: `${awayTeam} @ ${homeTeam} Over ${totalNum} Total`,
          odds: -110,
          edge: totalNum >= (sport === 'NBA' ? 228 : sport === 'NFL' ? 46 : 6.5) ? 'High-pace total' : 'Balanced total',
        },
        {
          id: `live_${ev.id}_p2`,
          label: `${homeTeam} Moneyline (${homeMl > 0 ? '+' + homeMl : homeMl})`,
          odds: homeMl,
          edge: `${homeWinPct}% implied win chance`,
        },
        {
          id: `live_${ev.id}_p3`,
          label: `${awayTeam} Moneyline (${awayMl > 0 ? '+' + awayMl : awayMl})`,
          odds: awayMl,
          edge: `${awayWinPct}% implied win chance`,
        },
      ],
      dfsSlate: sport === 'NFL' ? 'NFL_SD' : sport === 'NBA' ? 'NBA' : sport === 'NHL' ? 'NHL' : 'NBA',
      source: 'live',
    });
  }

  return results;
}

async function fetchLiveGames(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && gamesCache.games.length > 0 && now - gamesCache.fetchedAt < CACHE_TTL_MS) {
    return { games: gamesCache.games, cached: true, updatedAt: new Date(gamesCache.fetchedAt).toISOString() };
  }

  const settled = await Promise.allSettled(
    ESPN_FEEDS.map(async (feed) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(feed.url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'SimForgeDFS/1.0' },
        });
        if (!resp.ok) return [];
        const json = await resp.json();
        return parseEspnEvents(feed.sport, json);
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const liveGames = [];
  for (const item of settled) {
    if (item.status === 'fulfilled' && Array.isArray(item.value)) {
      liveGames.push(...item.value);
    }
  }

  if (liveGames.length > 0) {
    gamesCache = { fetchedAt: now, games: liveGames };
  }

  return {
    games: gamesCache.games,
    cached: false,
    updatedAt: new Date(gamesCache.fetchedAt || now).toISOString(),
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get('/api/games', async (req, res) => {
  try {
    const force = req.query.refresh === '1';
    const data = await fetchLiveGames(force);
    res.json({ ok: true, count: data.games.length, updatedAt: data.updatedAt, games: data.games });
  } catch (err) {
    res.status(200).json({
      ok: false,
      count: 0,
      updatedAt: new Date().toISOString(),
      games: [],
      message: err instanceof Error ? err.message : 'Live feed temporarily unavailable',
    });
  }
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`SimForge DFS running at http://localhost:${port}`);
});
