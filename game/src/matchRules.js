// Match rules, 90-minute broadcast clock, goal scoring, match statistics, and 1974 Cup bracket.

import { CLUBS, STADIUMS, WEATHER_PRESETS } from './clubsData.js';

export const MATCH_REAL_SECONDS = 180; // 3-minute full match mapped cleanly to 90' broadcast clock

export function createCupBracket(homeClubIdx = 0) {
  const home = CLUBS[homeClubIdx % CLUBS.length];
  const others = CLUBS.filter((c) => c.id !== home.id);
  return {
    round: 'SEMI-FINAL', // 'SEMI-FINAL' | 'FINAL' | 'CHAMPION'
    semiA: { home, away: others[0], scoreH: null, scoreA: null, winner: null },
    semiB: { home: others[1], away: others[2], scoreH: 2, scoreA: 1, winner: others[1] },
    final: { home: null, away: others[1], scoreH: null, scoreA: null, winner: null },
  };
}

export function createMatchState(homeClubIdx = 0, awayClubIdx = 1, stadiumIdx = 0, weatherIdx = 0) {
  const homeClub = CLUBS[homeClubIdx % CLUBS.length];
  const awayClub = CLUBS[awayClubIdx % CLUBS.length];
  return {
    phase: 'title', // 'title' | 'kickoff' | 'play' | 'goal' | 'paused' | 'fulltime'
    homeClub,
    awayClub,
    stadium: STADIUMS[stadiumIdx % STADIUMS.length],
    weather: WEATHER_PRESETS[weatherIdx % WEATHER_PRESETS.length],
    cup: createCupBracket(homeClubIdx),
    score: [0, 0],
    clockSec: 0, // 0..MATCH_REAL_SECONDS
    elapsed: 0,
    goalTimer: 0,
    kickoffTimer: 0,
    kickoffTeam: 0,
    slowMoTimer: 0,
    lastGoal: null, // { team, scorer, assist, minute }
    goalLog: [],
    formations: ['build', 'press'],
    controlledId: '0-5',
    secondManPressId: null,
    shotCharge: 0,
    isChargingShot: false,
    stats: {
      shots: [0, 0],
      onTarget: [0, 0],
      passes: [0, 0],
      passSuccess: [0, 0],
      possessionSec: [0, 0],
      pressWins: [0, 0],
    },
  };
}

export function getDisplayMinute(clockSec) {
  return Math.min(90, Math.floor((clockSec / MATCH_REAL_SECONDS) * 90));
}

export function formatBroadcastClock(clockSec) {
  const totalMatchSec = Math.min(90 * 60, Math.floor((clockSec / MATCH_REAL_SECONDS) * 90 * 60));
  const mins = Math.floor(totalMatchSec / 60);
  const secs = totalMatchSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getHalfLabel(clockSec) {
  return clockSec < MATCH_REAL_SECONDS * 0.5 ? '1ST HALF' : '2ND HALF';
}

export function recordGoal(state, scoringTeam, scorer, assist) {
  state.score[scoringTeam] += 1;
  const minute = Math.max(1, getDisplayMinute(state.clockSec));
  const entry = {
    team: scoringTeam,
    scorerNum: scorer?.num ?? 9,
    scorerName: scorer?.name ?? (scoringTeam === 0 ? state.homeClub.squad[5].name : state.awayClub.squad[5].name),
    assistNum: assist && assist.id !== scorer?.id ? assist.num : null,
    assistName: assist && assist.id !== scorer?.id ? assist.name : null,
    minute,
  };
  state.lastGoal = entry;
  state.goalLog.push(entry);
  state.phase = 'goal';
  state.goalTimer = 2.9;
  state.slowMoTimer = 0.24;
  state.kickoffTeam = scoringTeam === 0 ? 1 : 0;
  return entry;
}

export function stepMatchClock(state, dt, possessionTeam) {
  if (state.phase !== 'play') return false;
  state.clockSec = Math.min(MATCH_REAL_SECONDS, state.clockSec + dt);
  if (possessionTeam === 0) state.stats.possessionSec[0] += dt;
  else if (possessionTeam === 1) state.stats.possessionSec[1] += dt;

  if (state.clockSec >= MATCH_REAL_SECONDS) {
    resolveFullTime(state);
    return true;
  }
  return false;
}

export function resolveFullTime(state) {
  state.phase = 'fulltime';
  const [h, a] = state.score;
  const homeWon = h >= a; // On draw in cup, home advances on away-flow tiebreaker or replay
  if (state.cup.round === 'SEMI-FINAL') {
    state.cup.semiA.scoreH = h;
    state.cup.semiA.scoreA = a;
    state.cup.semiA.winner = homeWon ? state.homeClub : state.awayClub;
    state.cup.final.home = state.cup.semiA.winner;
  } else if (state.cup.round === 'FINAL') {
    state.cup.final.scoreH = h;
    state.cup.final.scoreA = a;
    state.cup.final.winner = homeWon ? state.homeClub : state.awayClub;
    if (homeWon) state.cup.round = 'CHAMPION';
  }
}

export function getPossessionPct(stats) {
  const total = stats.possessionSec[0] + stats.possessionSec[1];
  if (total <= 0.1) return [50, 50];
  const home = Math.round((stats.possessionSec[0] / total) * 100);
  return [home, 100 - home];
}
