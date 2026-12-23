import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ESPN_FEEDS = [
  { sport: 'NBA', path: 'basketball/nba', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard' },
  { sport: 'NHL', path: 'hockey/nhl', url: 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard' },
  { sport: 'NFL', path: 'football/nfl', url: 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard' },
  { sport: 'NCAAF', path: 'football/college-football', url: 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard' },
  { sport: 'NCAAB', path: 'basketball/mens-college-basketball', url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?limit=20' },
];

const SPORT_PATH_MAP = {
  NFL: 'football/nfl',
  NFL_SD: 'football/nfl',
  NBA: 'basketball/nba',
  NHL: 'hockey/nhl',
  NCAAF: 'football/college-football',
  NCAAB: 'basketball/mens-college-basketball',
};

let gamesCache = { fetchedAt: 0, games: [], rawBySport: {} };
const rosterCache = new Map(); // key -> { fetchedAt, data }
const CACHE_TTL_MS = 5 * 60 * 1000;
const ROSTER_TTL_MS = 15 * 60 * 1000;

async function fetchJsonSafe(url, timeoutMs = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SimForgeDFS/2.0' },
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function getTodayEtDateStr() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

function formatDateTimeET(isoString) {
  try {
    const dt = new Date(isoString);
    const eventDateStr = dt.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    const todayStr = getTodayEtDateStr();
    const timePart = dt.toLocaleTimeString('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) + ' ET';
    if (eventDateStr === todayStr) {
      return { time: timePart, dateLabel: 'Tonight', isToday: true };
    }
    const dayLabel = dt.toLocaleDateString('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    return { time: `${dayLabel} • ${timePart}`, dateLabel: dayLabel, isToday: false };
  } catch {
    return { time: 'TBD', dateLabel: 'Upcoming', isToday: false };
  }
}

function getEtSortHour(isoString) {
  try {
    const dt = new Date(isoString);
    const etParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(dt);
    const get = (t) => Number(etParts.find((p) => p.type === t)?.value || 0);
    return get('month') * 10000 + get('day') * 100 + get('hour') + get('minute') / 60;
  } catch {
    return 999999;
  }
}

function parseAmericanOdds(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw !== 0) return Math.round(raw);
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/^EVEN$/i, '100');
    const n = parseInt(cleaned, 10);
    if (Number.isFinite(n) && n !== 0) return n;
  }
  return null;
}

function spreadToWinProb(spreadMag, sport) {
  if (!Number.isFinite(spreadMag) || spreadMag <= 0) return 50;
  // Calibrated logistic win probability from Vegas point spread
  const scale = sport === 'NFL' || sport === 'NCAAF' ? 0.145 : 0.115;
  const prob = 1 / (1 + Math.exp(-scale * spreadMag));
  return Number((Math.min(0.92, Math.max(0.5, prob)) * 100).toFixed(1));
}

function winProbToAmerican(probPct) {
  const p = Math.min(0.92, Math.max(0.08, probPct / 100));
  if (p >= 0.5) return Math.round((-100 * p) / (1 - p));
  return Math.round((100 * (1 - p)) / p);
}

function oddsToImpliedPct(odds) {
  if (!odds) return 50;
  return odds > 0 ? (100 / (odds + 100)) * 100 : (Math.abs(odds) / (Math.abs(odds) + 100)) * 100;
}

function extractTeamLeaders(comp) {
  const out = [];
  for (const c of comp.competitors || []) {
    const teamAbbr = c?.team?.abbreviation || '';
    const teamName = c?.team?.shortDisplayName || teamAbbr;
    const leaders = Array.isArray(c?.leaders) ? c.leaders : [];
    for (const l of leaders) {
      const top = l?.leaders?.[0];
      if (!top?.athlete?.displayName) continue;
      out.push({
        teamAbbr,
        teamName,
        statKey: l.name || l.shortDisplayName || '',
        statLabel: l.shortDisplayName || l.displayName || l.name || '',
        playerName: top.athlete.displayName,
        athleteId: String(top.athlete.id || ''),
        pos: top.athlete.position?.abbreviation || '',
        value: Number(top.value) || 0,
        displayValue: top.displayValue || String(top.value || ''),
      });
    }
  }
  return out;
}

function parseEspnEvents(sport, payload) {
  const events = Array.isArray(payload?.events) ? payload.events : [];
  const results = [];

  for (const ev of events) {
    const comp = ev?.competitions?.[0];
    if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) continue;

    const statusType = ev?.status?.type || {};
    // Skip games that finished more than a day ago
    if (statusType.completed && Date.now() - Date.parse(ev.date || '') > 18 * 3600 * 1000) continue;

    const homeComp = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0];
    const awayComp = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1];

    const homeTeam = homeComp?.team?.shortDisplayName || homeComp?.team?.displayName || 'Home';
    const awayTeam = awayComp?.team?.shortDisplayName || awayComp?.team?.displayName || 'Away';
    const homeAbbr = homeComp?.team?.abbreviation || 'HOM';
    const awayAbbr = awayComp?.team?.abbreviation || 'AWY';
    const homeTeamId = String(homeComp?.team?.id || '');
    const awayTeamId = String(awayComp?.team?.id || '');

    const oddsObj = Array.isArray(comp.odds) && comp.odds.length > 0 ? comp.odds[0] : null;
    const spreadText = oddsObj?.details || 'Line Pending';
    const totalNum =
      typeof oddsObj?.overUnder === 'number' && oddsObj.overUnder > 0
        ? oddsObj.overUnder
        : sport === 'NFL' || sport === 'NCAAF'
          ? 44.5
          : sport === 'NBA'
            ? 224.5
            : sport === 'NHL'
              ? 6.0
              : 145.5;

    // Derive accurate favorite, win probability, and moneylines from moneyLine OR spread details
    let homeMl = parseAmericanOdds(oddsObj?.homeTeamOdds?.moneyLine);
    let awayMl = parseAmericanOdds(oddsObj?.awayTeamOdds?.moneyLine);
    let homeWinPct = 52;
    let awayWinPct = 48;

    if (homeMl !== null && awayMl !== null) {
      const hImp = oddsToImpliedPct(homeMl);
      const aImp = oddsToImpliedPct(awayMl);
      const sum = hImp + aImp || 100;
      homeWinPct = Number(((hImp / sum) * 100).toFixed(1));
      awayWinPct = Number((100 - homeWinPct).toFixed(1));
    } else if (spreadText && spreadText !== 'Line Pending') {
      // Examples: "HOU -7", "LAL -3.5", "FLA -118" (NHL ML in details), "EVEN"
      const m = spreadText.trim().match(/^([A-Z0-9]+)\s+(-?\d+(?:\.\d+)?)$/i);
      if (m) {
        const favCode = m[1].toUpperCase();
        const rawNum = parseFloat(m[2]);
        const favIsHome =
          favCode === homeAbbr.toUpperCase() ||
          homeTeam.toUpperCase().startsWith(favCode) ||
          (favCode !== awayAbbr.toUpperCase() && !awayTeam.toUpperCase().startsWith(favCode));

        if (sport === 'NHL' && Math.abs(rawNum) >= 100) {
          // NHL details frequently contain the favorite's moneyline (e.g. "CAR -298")
          const favMl = Math.round(rawNum);
          const imp = oddsToImpliedPct(favMl);
          const dogPct = Number(Math.max(15, 100 - imp + 2.2).toFixed(1));
          const favPct = Number((100 - dogPct).toFixed(1));
          const dogMl = winProbToAmerican(dogPct);
          if (favIsHome) {
            homeMl = favMl;
            awayMl = dogMl;
            homeWinPct = favPct;
            awayWinPct = dogPct;
          } else {
            awayMl = favMl;
            homeMl = dogMl;
            awayWinPct = favPct;
            homeWinPct = dogPct;
          }
        } else {
          const favPct = spreadToWinProb(Math.abs(rawNum), sport);
          const dogPct = Number((100 - favPct).toFixed(1));
          if (favIsHome) {
            homeWinPct = favPct;
            awayWinPct = dogPct;
          } else {
            awayWinPct = favPct;
            homeWinPct = dogPct;
          }
          homeMl = winProbToAmerican(homeWinPct);
          awayMl = winProbToAmerican(awayWinPct);
        }
      }
    }

    homeMl = homeMl ?? -115;
    awayMl = awayMl ?? -105;

    const favIsHome = homeWinPct >= awayWinPct;
    const favTeam = favIsHome ? homeTeam : awayTeam;
    const favWinPct = favIsHome ? homeWinPct : awayWinPct;
    const dogTeam = favIsHome ? awayTeam : homeTeam;
    const dogMl = favIsHome ? awayMl : homeMl;

    const dtInfo = formatDateTimeET(ev.date);
    const statusText = statusType.completed
      ? 'Final'
      : statusType.state === 'in'
        ? statusType.shortDetail || 'LIVE'
        : dtInfo.time;

    const broadcast =
      comp.broadcasts?.[0]?.names?.[0] || comp.geoBroadcasts?.[0]?.media?.shortName || 'TV / Stream';
    const scoreSummary =
      statusType.state === 'in' || statusType.completed
        ? `${awayAbbr} ${awayComp.score ?? 0} - ${homeAbbr} ${homeComp.score ?? 0}`
        : '';

    const leaders = extractTeamLeaders(comp);

    // Build real player props from live team leaders + game totals
    const props = [];
    const seenPropPlayers = new Set();
    for (const l of leaders) {
      if (seenPropPlayers.has(l.playerName) || l.value <= 0) continue;
      if (sport === 'NBA' && l.statKey === 'pointsPerGame') {
        const line = Math.floor(l.value) + 0.5;
        props.push({
          id: `live_${ev.id}_pts_${props.length}`,
          label: `${l.playerName} Over ${line} Points`,
          odds: -112,
          edge: `Avg ${l.value.toFixed(1)} PPG (${l.teamAbbr})`,
          playerName: l.playerName,
          teamAbbr: l.teamAbbr,
          stat: 'Points',
          line,
          projection: Number((l.value * 1.04).toFixed(1)),
        });
        seenPropPlayers.add(l.playerName);
      } else if (sport === 'NBA' && l.statKey === 'reboundsPerGame') {
        const line = Math.max(4.5, Math.floor(l.value) - 0.5);
        props.push({
          id: `live_${ev.id}_reb_${props.length}`,
          label: `${l.playerName} Over ${line} Rebounds`,
          odds: -110,
          edge: `Avg ${l.value.toFixed(1)} RPG (${l.teamAbbr})`,
          playerName: l.playerName,
          teamAbbr: l.teamAbbr,
          stat: 'Rebounds',
          line,
          projection: Number((l.value * 1.05).toFixed(1)),
        });
        seenPropPlayers.add(l.playerName);
      } else if (sport === 'NFL' && (l.statKey === 'passingYards' || l.statKey === 'passingLeader')) {
        const perGame = l.value > 500 ? l.value / 15 : l.value;
        const line = Math.max(185.5, Math.round(perGame) - 0.5);
        props.push({
          id: `live_${ev.id}_pass_${props.length}`,
          label: `${l.playerName} Over ${line} Pass Yds`,
          odds: -112,
          edge: `${l.teamAbbr} Passing Leader`,
          playerName: l.playerName,
          teamAbbr: l.teamAbbr,
          stat: 'Pass Yards',
          line,
          projection: Number((line + 14.5).toFixed(1)),
        });
        seenPropPlayers.add(l.playerName);
      } else if (sport === 'NFL' && (l.statKey === 'rushingYards' || l.statKey === 'rushingLeader')) {
        const perGame = l.value > 250 ? l.value / 15 : l.value;
        const line = Math.max(48.5, Math.round(perGame) - 0.5);
        props.push({
          id: `live_${ev.id}_rush_${props.length}`,
          label: `${l.playerName} Over ${line} Rush Yds`,
          odds: -114,
          edge: `${l.teamAbbr} Rushing Leader`,
          playerName: l.playerName,
          teamAbbr: l.teamAbbr,
          stat: 'Rush Yards',
          line,
          projection: Number((line + 8.5).toFixed(1)),
        });
        seenPropPlayers.add(l.playerName);
      } else if (sport === 'NHL' && (l.statKey === 'goals' || l.statKey === 'points')) {
        const line = 0.5;
        props.push({
          id: `live_${ev.id}_nhl_${props.length}`,
          label: `${l.playerName} Over 0.5 Points`,
          odds: -130,
          edge: `${l.teamAbbr} Scoring Leader (${l.displayValue})`,
          playerName: l.playerName,
          teamAbbr: l.teamAbbr,
          stat: 'Points',
          line,
          projection: 0.92,
        });
        seenPropPlayers.add(l.playerName);
      }
      if (props.length >= 4) break;
    }

    // Always append game total & moneylines to props
    props.push(
      {
        id: `live_${ev.id}_ou`,
        label: `${awayTeam} @ ${homeTeam} Over ${totalNum} Total`,
        odds: -110,
        edge:
          totalNum >= (sport === 'NBA' ? 228 : sport === 'NFL' ? 47 : sport === 'NHL' ? 6.5 : 148)
            ? 'High-scoring shootout'
            : 'Balanced total',
      },
      {
        id: `live_${ev.id}_hml`,
        label: `${homeTeam} Moneyline (${homeMl > 0 ? '+' + homeMl : homeMl})`,
        odds: homeMl,
        edge: `${homeWinPct}% implied win chance`,
      },
      {
        id: `live_${ev.id}_aml`,
        label: `${awayTeam} Moneyline (${awayMl > 0 ? '+' + awayMl : awayMl})`,
        odds: awayMl,
        edge: `${awayWinPct}% implied win chance`,
      }
    );

    const isCloseDog = dogMl >= 105 && dogMl <= 175 && Math.abs(homeWinPct - awayWinPct) <= 12;
    const isHighTotal =
      (sport === 'NBA' && totalNum >= 230) ||
      ((sport === 'NFL' || sport === 'NCAAF') && totalNum >= 49) ||
      (sport === 'NHL' && totalNum >= 6.5);

    const pickLabel = isCloseDog
      ? `${dogTeam} Moneyline (${dogMl > 0 ? '+' + dogMl : dogMl})`
      : isHighTotal
        ? `Over ${totalNum} Total Points`
        : spreadText !== 'Line Pending'
          ? spreadText
          : `${favTeam} Moneyline (${(favIsHome ? homeMl : awayMl) > 0 ? '+' + (favIsHome ? homeMl : awayMl) : favIsHome ? homeMl : awayMl})`;
    const pickOdds = isCloseDog
      ? dogMl
      : isHighTotal || spreadText !== 'Line Pending'
        ? -110
        : favIsHome
          ? homeMl
          : awayMl;

    const valueScore = isCloseDog
      ? 91
      : isHighTotal
        ? 89
        : Math.min(93, Math.round(70 + (favWinPct - 50) * 0.65 + (dtInfo.isToday ? 5 : 0)));

    results.push({
      id: `live_${sport.toLowerCase()}_${ev.id}`,
      eventId: String(ev.id),
      sport,
      away: awayTeam,
      home: homeTeam,
      awayAbbr,
      homeAbbr,
      awayTeamId,
      homeTeamId,
      matchup: `${awayTeam} @ ${homeTeam}`,
      time: statusText,
      dateLabel: dtInfo.dateLabel,
      isToday: dtInfo.isToday,
      startHour: getEtSortHour(ev.date),
      tv: broadcast,
      scoreSummary,
      isLive: statusType.state === 'in',
      spread: spreadText,
      total: totalNum,
      homeMl,
      awayMl,
      favTeam,
      favWinPct,
      leaders,
      bestBet: {
        label: pickLabel,
        odds: pickOdds,
        tag: isCloseDog
          ? '💎 LIVE UPSET VALUE'
          : isHighTotal
            ? '💥 HIGH-TOTAL SHOOTOUT'
            : favWinPct >= 66
              ? '🔒 STRONG FAVORITE'
              : '🎯 LIVE MARKET LINE',
        valueScore,
        isBestValue: isCloseDog || isHighTotal || favWinPct >= 64,
        why: scoreSummary
          ? `Live update (${scoreSummary}). Current line is ${spreadText} with an Over/Under of ${totalNum}.`
          : `${favTeam} carries a ${favWinPct}% implied win chance (${spreadText}) with a ${totalNum} game total.`,
      },
      props,
      dfsSlate: sport === 'NFL' ? 'NFL_SD' : sport === 'NBA' ? 'NBA' : sport === 'NHL' ? 'NHL' : 'NBA',
      source: 'live',
    });
  }

  return results;
}

async function fetchLiveGames(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && gamesCache.games.length > 0 && now - gamesCache.fetchedAt < CACHE_TTL_MS) {
    return {
      games: gamesCache.games,
      rawBySport: gamesCache.rawBySport,
      cached: true,
      updatedAt: new Date(gamesCache.fetchedAt).toISOString(),
    };
  }

  const settled = await Promise.allSettled(
    ESPN_FEEDS.map(async (feed) => {
      const json = await fetchJsonSafe(feed.url, 5500);
      if (!json) return { sport: feed.sport, games: [], raw: null };
      return { sport: feed.sport, games: parseEspnEvents(feed.sport, json), raw: json };
    })
  );

  const liveGames = [];
  const rawBySport = {};
  for (const item of settled) {
    if (item.status === 'fulfilled' && item.value) {
      rawBySport[item.value.sport] = item.value.raw;
      liveGames.push(...item.value.games);
    }
  }

  if (liveGames.length > 0) {
    gamesCache = { fetchedAt: now, games: liveGames, rawBySport };
  }

  return {
    games: gamesCache.games,
    rawBySport: gamesCache.rawBySport,
    cached: false,
    updatedAt: new Date(gamesCache.fetchedAt || now).toISOString(),
  };
}

async function fetchTeamRosterAndDepth(sportKey, teamId) {
  const cacheKey = `${sportKey}:${teamId}`;
  const cached = rosterCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < ROSTER_TTL_MS) {
    return cached.data;
  }

  const espnPath = SPORT_PATH_MAP[sportKey] || 'basketball/nba';
  const [depthJson, rosterJson] = await Promise.all([
    sportKey === 'NBA' || sportKey === 'NFL' || sportKey === 'NFL_SD'
      ? fetchJsonSafe(`https://site.api.espn.com/apis/site/v2/sports/${espnPath}/teams/${teamId}/depthcharts`, 4500)
      : Promise.resolve(null),
    fetchJsonSafe(`https://site.api.espn.com/apis/site/v2/sports/${espnPath}/teams/${teamId}/roster`, 4500),
  ]);

  const data = { depthJson, rosterJson };
  rosterCache.set(cacheKey, { fetchedAt: Date.now(), data });
  return data;
}

function roundSalary(val, minVal, maxVal) {
  const clamped = Math.max(minVal, Math.min(maxVal, val));
  return Math.round(clamped / 100) * 100;
}

function buildTeamPlayersFromEspn(sportKey, teamInfo, gameInfo, teamData, isSingleGameShowdown) {
  const { teamAbbr, oppAbbr, teamName, leaders = [] } = teamInfo;
  const leaderBoost = new Map();
  for (const l of leaders) {
    if (l.teamAbbr === teamAbbr) {
      leaderBoost.set(l.playerName.toLowerCase(), Math.max(leaderBoost.get(l.playerName.toLowerCase()) || 0, l.value));
    }
  }

  const players = [];
  const addedNames = new Set();
  const gameTotal = gameInfo.vegasTotal || (sportKey === 'NBA' ? 224 : sportKey === 'NHL' ? 6.0 : 44);
  const paceMult =
    sportKey === 'NBA'
      ? gameTotal / 224
      : sportKey === 'NHL'
        ? gameTotal / 6.0
        : gameTotal / 44;

  const pushPlayer = (idSuffix, name, pos, eligiblePositions, dkSal, fdSal, proj, own, stdDev, usage, newsNote) => {
    if (!name || addedNames.has(name.toLowerCase())) return;
    addedNames.add(name.toLowerCase());
    const cleanId = `${sportKey.toLowerCase()}_${teamAbbr.toLowerCase()}_${idSuffix}`.replace(/[^a-z0-9_]/g, '');
    players.push({
      id: cleanId,
      name,
      pos,
      eligiblePositions: isSingleGameShowdown ? ['CPT', 'FLEX'] : eligiblePositions,
      team: teamAbbr,
      opp: oppAbbr,
      gameId: gameInfo.gameId,
      salaryDK: dkSal,
      salaryFD: fdSal,
      projHouse: Number(proj.toFixed(1)),
      projMarket: Number((proj * 0.99).toFixed(1)),
      projSharp: Number((proj * 1.03).toFixed(1)),
      projCustom: null,
      ownership: Number(Math.max(2, Math.min(58, own)).toFixed(1)),
      stdDev: Number(stdDev.toFixed(1)),
      usage: Math.round(usage),
      status: 'ACTIVE',
      ...(newsNote ? { newsNote } : {}),
    });
  };

  if (sportKey === 'NBA') {
    const dc = teamData?.depthJson?.depthchart?.[0]?.positions || {};
    const posSlots = [
      { key: 'pg', pos: 'PG', elig: ['PG', 'G', 'UTIL'] },
      { key: 'sg', pos: 'SG', elig: ['SG', 'G', 'UTIL'] },
      { key: 'sf', pos: 'SF', elig: ['SF', 'F', 'UTIL'] },
      { key: 'pf', pos: 'PF', elig: ['PF', 'F', 'UTIL'] },
      { key: 'c', pos: 'C', elig: ['C', 'UTIL'] },
    ];
    const maxDepth = isSingleGameShowdown ? 3 : 2;
    for (const slot of posSlots) {
      const athletes = dc?.[slot.key]?.athletes || [];
      athletes.slice(0, maxDepth).forEach((ath, rank) => {
        const name = ath.displayName || ath.fullName;
        const lVal = leaderBoost.get((name || '').toLowerCase()) || 0;
        const isStar = lVal >= 18;
        const baseProj =
          rank === 0
            ? (isStar ? Math.min(56, Math.max(38, lVal * 1.65)) : 31.5 - (slot.key === 'sf' ? 1.5 : 0))
            : rank === 1
              ? 19.5
              : 12.5;
        const proj = baseProj * paceMult;
        const dkSal = isSingleGameShowdown
          ? roundSalary(proj * 205, 2200, 12200)
          : roundSalary(proj * 185, 3400, 11400);
        const fdSal = roundSalary(dkSal * 1.06, 3800, 12000);
        const own = rank === 0 ? (isStar ? 28 : 16) : rank === 1 ? 8.5 : 4;
        pushPlayer(
          `${slot.key}_${rank}`,
          name,
          slot.pos,
          slot.elig,
          dkSal,
          fdSal,
          proj,
          own,
          proj * 0.23,
          rank === 0 ? (isStar ? 31 : 21) : 15,
          isStar ? `Team leader (${lVal.toFixed(1)} avg)` : rank === 0 ? 'Projected Starter' : 'Bench Rotation'
        );
      });
    }

    // Fallback to flat roster if depth chart was sparse
    if (players.length < 7 && Array.isArray(teamData?.rosterJson?.athletes)) {
      const active = teamData.rosterJson.athletes.filter((a) => a?.status?.type === 'active');
      active.slice(0, 10).forEach((a, idx) => {
        const rawPos = a?.position?.abbreviation || 'G';
        const pos =
          rawPos === 'G' ? (idx % 2 === 0 ? 'PG' : 'SG') : rawPos === 'F' ? (idx % 2 === 0 ? 'SF' : 'PF') : rawPos;
        const elig =
          pos === 'PG' || pos === 'SG'
            ? [pos, 'G', 'UTIL']
            : pos === 'SF' || pos === 'PF'
              ? [pos, 'F', 'UTIL']
              : ['C', 'UTIL'];
        const proj = Math.max(14, (36 - idx * 2.3) * paceMult);
        const dkSal = roundSalary(proj * 185, 3400, 10600);
        pushPlayer(`r_${idx}`, a.fullName, pos, elig, dkSal, roundSalary(dkSal * 1.06, 3800, 11400), proj, 18 - idx, proj * 0.24, 24 - idx);
      });
    }
  } else if (sportKey === 'NFL' || sportKey === 'NFL_SD') {
    const charts = Array.isArray(teamData?.depthJson?.depthchart) ? teamData.depthJson.depthchart : [];
    const offChart = charts.find((c) => c?.positions?.qb) || { positions: {} };
    const stChart = charts.find((c) => c?.positions?.pk) || { positions: {} };
    const posGroups = [
      { keys: ['qb'], pos: 'QB', elig: ['QB'], count: isSingleGameShowdown ? 1 : 1, base: [19.8], sal: [6800], sd: 6.4 },
      { keys: ['rb'], pos: 'RB', elig: ['RB', 'FLEX'], count: 2, base: [15.4, 7.6], sal: [6900, 4600], sd: 5.8 },
      { keys: ['wr1', 'wr2', 'wr3', 'lwr', 'rwr', 'swr', 'wr'], pos: 'WR', elig: ['WR', 'FLEX'], count: 4, base: [16.2, 12.1, 8.8, 5.9], sal: [7400, 5800, 4400, 3500], sd: 6.2 },
      { keys: ['te'], pos: 'TE', elig: ['TE', 'FLEX'], count: 2, base: [10.6, 5.4], sal: [4700, 3100], sd: 4.8 },
    ];

    for (const grp of posGroups) {
      const gathered = [];
      for (const k of grp.keys) {
        const list = offChart.positions?.[k]?.athletes || [];
        for (const ath of list) {
          const n = ath.displayName || ath.fullName;
          if (n && !gathered.includes(n)) gathered.push(n);
        }
      }
      gathered.slice(0, grp.count).forEach((name, rank) => {
        const hasLeader = leaderBoost.has(name.toLowerCase());
        const baseP = (grp.base[rank] || 6.0) * (hasLeader ? 1.12 : 1.0) * paceMult;
        const baseSal = (grp.sal[rank] || 3600) * (hasLeader ? 1.12 : 1.0);
        const dkSal = isSingleGameShowdown
          ? roundSalary(baseSal * 1.38, 1600, 11800)
          : roundSalary(baseSal, 3000, 8800);
        const fdSal = isSingleGameShowdown
          ? roundSalary(dkSal * 1.22, 5000, 15500)
          : roundSalary(dkSal * 1.14, 4500, 9600);
        const own = rank === 0 ? (hasLeader ? 24 : 16) : rank === 1 ? 11 : 6;
        pushPlayer(
          `${grp.pos.toLowerCase()}_${rank}`,
          name,
          grp.pos,
          grp.elig,
          dkSal,
          fdSal,
          baseP,
          own,
          grp.sd,
          rank === 0 ? 28 : 16,
          hasLeader ? 'Team Stat Leader' : rank === 0 ? 'Starter' : 'Depth'
        );
      });
    }

    // Add Kicker for Showdown
    const kickers = stChart.positions?.pk?.athletes || [];
    if (isSingleGameShowdown && kickers[0]?.displayName) {
      pushPlayer(
        'k_0',
        kickers[0].displayName,
        'K',
        ['CPT', 'FLEX'],
        4800,
        8500,
        8.2 * paceMult,
        18,
        3.6,
        12,
        'Starting Kicker'
      );
    }

    // Always add Team DST
    pushPlayer(
      'dst',
      `${teamName} DST`,
      'DST',
      ['DST'],
      isSingleGameShowdown ? 4400 : 3100,
      isSingleGameShowdown ? 8000 : 4100,
      7.4,
      14,
      4.7,
      10,
      'Team Defense'
    );
  } else if (sportKey === 'NHL') {
    const groups = Array.isArray(teamData?.rosterJson?.athletes) ? teamData.rosterJson.athletes : [];
    const byBucket = { C: [], W: [], D: [], G: [] };
    for (const g of groups) {
      const label = (g.position || '').toLowerCase();
      const bucket = label.includes('center')
        ? 'C'
        : label.includes('wing')
          ? 'W'
          : label.includes('defense')
            ? 'D'
            : label.includes('goal')
              ? 'G'
              : null;
      if (!bucket) continue;
      for (const a of g.items || []) {
        if (a?.status?.type === 'active' && a.fullName) {
          byBucket[bucket].push(a.fullName);
        }
      }
    }

    // Sort leaders to front
    for (const key of ['C', 'W', 'D', 'G']) {
      byBucket[key].sort((a, b) => (leaderBoost.get(b.toLowerCase()) || 0) - (leaderBoost.get(a.toLowerCase()) || 0));
    }

    const limits = isSingleGameShowdown
      ? { C: 3, W: 5, D: 3, G: 1 }
      : { C: 2, W: 4, D: 2, G: 1 };

    const cfg = {
      C: { elig: ['C', 'UTIL'], baseP: [15.4, 11.8, 8.8], baseSal: [7400, 5200, 3800] },
      W: { elig: ['W', 'UTIL'], baseP: [15.8, 13.4, 10.6, 8.6, 7.2], baseSal: [7600, 6100, 4800, 3900, 3200] },
      D: { elig: ['D', 'UTIL'], baseP: [12.4, 9.8, 7.6], baseSal: [5600, 4400, 3300] },
      G: { elig: ['G'], baseP: [16.8], baseSal: [7900] },
    };

    for (const key of ['C', 'W', 'D', 'G']) {
      byBucket[key].slice(0, limits[key]).forEach((name, idx) => {
        const hasLeader = leaderBoost.has(name.toLowerCase());
        const proj = (cfg[key].baseP[idx] || 7.5) * (hasLeader ? 1.12 : 1.0) * paceMult;
        const baseSal = (cfg[key].baseSal[idx] || 3600) * (hasLeader ? 1.1 : 1.0);
        const dkSal = isSingleGameShowdown
          ? roundSalary(baseSal * 1.25, 2400, 11400)
          : roundSalary(baseSal, 2800, 8800);
        const fdSal = roundSalary(dkSal * 1.07, 3600, 9200);
        pushPlayer(
          `${key.toLowerCase()}_${idx}`,
          name,
          key,
          cfg[key].elig,
          dkSal,
          fdSal,
          proj,
          idx === 0 ? 22 : 12 - idx,
          proj * 0.42,
          idx === 0 ? 28 : 19,
          hasLeader ? 'Team Scoring Leader' : idx === 0 ? 'Top Line / Starter' : 'Depth'
        );
      });
    }
  }

  return players;
}

async function buildLiveDfsSlate({ sportParam, eventId, mode }) {
  const { games: allLive } = await fetchLiveGames(false);
  const baseSport = sportParam === 'NFL_SD' ? 'NFL' : sportParam;
  const sportGames = allLive.filter((g) => g.sport === baseSport);
  if (sportGames.length === 0) return null;

  const isSingleGame = mode === 'SINGLE' || sportParam === 'NFL_SD' || Boolean(eventId);
  let targetGames = [];

  if (eventId) {
    const found = sportGames.find((g) => g.eventId === eventId || g.id === eventId);
    targetGames = found ? [found] : [sportGames[0]];
  } else if (isSingleGame) {
    // Pick the first today/upcoming primetime game
    const todayOnes = sportGames.filter((g) => g.isToday);
    targetGames = [todayOnes[0] || sportGames[0]];
  } else {
    // Full slate: prefer today's games (up to 8 games for fast crisp simulations)
    const todayOnes = sportGames.filter((g) => g.isToday);
    targetGames = (todayOnes.length >= 2 ? todayOnes : sportGames).slice(0, 8);
  }

  // Fetch all needed team rosters in parallel
  const teamRequests = [];
  const seenTeams = new Set();
  for (const g of targetGames) {
    if (g.awayTeamId && !seenTeams.has(`${baseSport}:${g.awayTeamId}`)) {
      seenTeams.add(`${baseSport}:${g.awayTeamId}`);
      teamRequests.push({ teamId: g.awayTeamId, abbr: g.awayAbbr });
    }
    if (g.homeTeamId && !seenTeams.has(`${baseSport}:${g.homeTeamId}`)) {
      seenTeams.add(`${baseSport}:${g.homeTeamId}`);
      teamRequests.push({ teamId: g.homeTeamId, abbr: g.homeAbbr });
    }
  }

  const fetched = await Promise.all(
    teamRequests.map(async (req) => ({
      teamId: req.teamId,
      data: await fetchTeamRosterAndDepth(baseSport, req.teamId),
    }))
  );
  const rosterByTeamId = new Map(fetched.map((f) => [f.teamId, f.data]));

  const dfsGames = [];
  const dfsPlayers = [];

  targetGames.forEach((g, idx) => {
    const gameId = `${g.awayAbbr}_${g.homeAbbr}`;
    const gameInfo = {
      gameId,
      away: g.awayAbbr,
      home: g.homeAbbr,
      vegasTotal: g.total,
      spread: g.favTeam === g.home ? -Math.max(1.5, Math.round((g.favWinPct - 50) / 3)) : Math.max(1.5, Math.round((g.favWinPct - 50) / 3)),
      startTime: g.time,
      wave: idx < 3 ? 'EARLY' : idx < 6 ? 'MID' : 'LATE',
      locked: false,
      venueNote: `${g.spread} • O/U ${g.total}`,
    };
    dfsGames.push(gameInfo);

    const awayData = rosterByTeamId.get(g.awayTeamId);
    const homeData = rosterByTeamId.get(g.homeTeamId);

    dfsPlayers.push(
      ...buildTeamPlayersFromEspn(
        baseSport,
        { teamAbbr: g.awayAbbr, oppAbbr: g.homeAbbr, teamName: g.away, leaders: g.leaders || [] },
        gameInfo,
        awayData,
        isSingleGame
      ),
      ...buildTeamPlayersFromEspn(
        baseSport,
        { teamAbbr: g.homeAbbr, oppAbbr: g.awayAbbr, teamName: g.home, leaders: g.leaders || [] },
        gameInfo,
        homeData,
        isSingleGame
      )
    );
  });

  if (dfsPlayers.length < 8) return null;

  const first = targetGames[0];
  const slateSport = isSingleGame ? 'NFL_SD' : baseSport;

  return {
    sport: slateSport,
    sourceSport: baseSport,
    isSingleGame,
    eventId: isSingleGame ? first.eventId : undefined,
    label: isSingleGame
      ? `${first.matchup} (Showdown)`
      : `${baseSport} Live Slate (${targetGames.length} Games • ${first.dateLabel || 'Today'})`,
    subtitle: isSingleGame
      ? `${first.time} • ${first.spread} • O/U ${first.total} • Live Active Roster`
      : `${targetGames.map((g) => `${g.awayAbbr}@${g.homeAbbr}`).join(' • ')}`,
    games: dfsGames,
    players: dfsPlayers,
    newsShocks: [],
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

app.get('/api/dfs-slate', async (req, res) => {
  try {
    const sportParam = String(req.query.sport || 'NBA').toUpperCase();
    const eventId = req.query.eventId ? String(req.query.eventId) : undefined;
    const mode = String(req.query.mode || (sportParam === 'NFL_SD' || eventId ? 'SINGLE' : 'FULL')).toUpperCase();
    const slate = await buildLiveDfsSlate({ sportParam, eventId, mode });
    if (!slate) {
      res.status(200).json({ ok: false, message: 'No active games found for that sport right now.' });
      return;
    }
    res.json({ ok: true, updatedAt: new Date().toISOString(), slate });
  } catch (err) {
    res.status(200).json({
      ok: false,
      message: err instanceof Error ? err.message : 'Could not load live roster right now.',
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
