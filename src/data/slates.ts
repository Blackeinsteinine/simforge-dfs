import type { SlateData, Sport } from '../types/dfs';

export const SLATES: Record<Sport, SlateData> = {
  NFL: {
    sport: 'NFL',
    label: 'NFL Main Slate',
    subtitle: 'Week 15 Classic • 8 Games • Early (1:00 PM) & Late (4:25 PM) Waves',
    games: [
      { gameId: 'BUF_DET', away: 'BUF', home: 'DET', vegasTotal: 54.5, spread: -2.5, startTime: '4:25 PM ET', wave: 'LATE', locked: false, venueNote: 'Dome • Highest total' },
      { gameId: 'KC_CLE', away: 'KC', home: 'CLE', vegasTotal: 44.5, spread: 4.5, startTime: '1:00 PM ET', wave: 'EARLY', locked: false, venueNote: '14 mph wind' },
      { gameId: 'CIN_TEN', away: 'CIN', home: 'TEN', vegasTotal: 47.0, spread: 5.0, startTime: '1:00 PM ET', wave: 'EARLY', locked: false },
      { gameId: 'BAL_NYG', away: 'BAL', home: 'NYG', vegasTotal: 43.0, spread: 14.5, startTime: '1:00 PM ET', wave: 'EARLY', locked: false },
      { gameId: 'MIA_HOU', away: 'MIA', home: 'HOU', vegasTotal: 47.5, spread: -3.0, startTime: '1:00 PM ET', wave: 'EARLY', locked: false, venueNote: 'Retractable Roof' },
      { gameId: 'PIT_PHI', away: 'PIT', home: 'PHI', vegasTotal: 44.0, spread: -5.5, startTime: '4:25 PM ET', wave: 'LATE', locked: false },
      { gameId: 'TB_LAC', away: 'TB', home: 'LAC', vegasTotal: 46.5, spread: -3.0, startTime: '4:25 PM ET', wave: 'LATE', locked: false, venueNote: 'Dome' },
      { gameId: 'IND_DEN', away: 'IND', home: 'DEN', vegasTotal: 44.5, spread: -4.0, startTime: '4:25 PM ET', wave: 'LATE', locked: false },
    ],
    players: [
      // QBs
      { id: 'nfl_allen', name: 'Josh Allen', pos: 'QB', eligiblePositions: ['QB'], team: 'BUF', opp: 'DET', gameId: 'BUF_DET', salaryDK: 8200, salaryFD: 9100, projHouse: 25.4, projMarket: 24.9, projSharp: 26.2, projCustom: null, ownership: 18.4, stdDev: 7.4, usage: 34, status: 'ACTIVE' },
      { id: 'nfl_goff', name: 'Jared Goff', pos: 'QB', eligiblePositions: ['QB'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 6600, salaryFD: 7800, projHouse: 20.6, projMarket: 21.1, projSharp: 20.2, projCustom: null, ownership: 12.6, stdDev: 6.1, usage: 29, status: 'ACTIVE' },
      { id: 'nfl_burrow', name: 'Joe Burrow', pos: 'QB', eligiblePositions: ['QB'], team: 'CIN', opp: 'TEN', gameId: 'CIN_TEN', salaryDK: 7200, salaryFD: 8300, projHouse: 22.8, projMarket: 22.1, projSharp: 23.4, projCustom: null, ownership: 14.2, stdDev: 6.8, usage: 31, status: 'ACTIVE' },
      { id: 'nfl_lamar', name: 'Lamar Jackson', pos: 'QB', eligiblePositions: ['QB'], team: 'BAL', opp: 'NYG', gameId: 'BAL_NYG', salaryDK: 8000, salaryFD: 8900, projHouse: 24.5, projMarket: 23.8, projSharp: 24.9, projCustom: null, ownership: 11.8, stdDev: 7.1, usage: 33, status: 'ACTIVE' },
      { id: 'nfl_hurts', name: 'Jalen Hurts', pos: 'QB', eligiblePositions: ['QB'], team: 'PHI', opp: 'PIT', gameId: 'PIT_PHI', salaryDK: 7600, salaryFD: 8700, projHouse: 22.4, projMarket: 21.9, projSharp: 23.1, projCustom: null, ownership: 9.5, stdDev: 6.7, usage: 32, status: 'ACTIVE' },
      { id: 'nfl_tua', name: 'Tua Tagovailoa', pos: 'QB', eligiblePositions: ['QB'], team: 'MIA', opp: 'HOU', gameId: 'MIA_HOU', salaryDK: 6100, salaryFD: 7300, projHouse: 18.9, projMarket: 19.3, projSharp: 19.8, projCustom: null, ownership: 6.2, stdDev: 5.9, usage: 27, status: 'ACTIVE' },
      { id: 'nfl_stroud', name: 'C.J. Stroud', pos: 'QB', eligiblePositions: ['QB'], team: 'HOU', opp: 'MIA', gameId: 'MIA_HOU', salaryDK: 6000, salaryFD: 7200, projHouse: 18.6, projMarket: 19.0, projSharp: 19.4, projCustom: null, ownership: 5.8, stdDev: 6.0, usage: 28, status: 'ACTIVE' },
      { id: 'nfl_herbert', name: 'Justin Herbert', pos: 'QB', eligiblePositions: ['QB'], team: 'LAC', opp: 'TB', gameId: 'TB_LAC', salaryDK: 6200, salaryFD: 7500, projHouse: 19.4, projMarket: 19.8, projSharp: 20.5, projCustom: null, ownership: 7.4, stdDev: 6.2, usage: 28, status: 'ACTIVE' },
      { id: 'nfl_baker', name: 'Baker Mayfield', pos: 'QB', eligiblePositions: ['QB'], team: 'TB', opp: 'LAC', gameId: 'TB_LAC', salaryDK: 6300, salaryFD: 7600, projHouse: 19.2, projMarket: 18.9, projSharp: 20.1, projCustom: null, ownership: 6.1, stdDev: 6.3, usage: 29, status: 'ACTIVE' },
      { id: 'nfl_nix', name: 'Bo Nix', pos: 'QB', eligiblePositions: ['QB'], team: 'DEN', opp: 'IND', gameId: 'IND_DEN', salaryDK: 5900, salaryFD: 7100, projHouse: 18.5, projMarket: 18.2, projSharp: 19.3, projCustom: null, ownership: 5.4, stdDev: 5.8, usage: 27, status: 'ACTIVE' },

      // RBs
      { id: 'nfl_gibbs', name: 'Jahmyr Gibbs', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 7800, salaryFD: 8500, projHouse: 20.8, projMarket: 21.4, projSharp: 21.9, projCustom: null, ownership: 24.5, stdDev: 7.2, usage: 29, status: 'ACTIVE' },
      { id: 'nfl_monty', name: 'David Montgomery', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 6500, salaryFD: 7400, projHouse: 16.4, projMarket: 16.9, projSharp: 15.8, projCustom: null, ownership: 13.8, stdDev: 6.1, usage: 23, status: 'Q', newsNote: 'Knee questionable (Late Wave)' },
      { id: 'nfl_cook', name: 'James Cook', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'BUF', opp: 'DET', gameId: 'BUF_DET', salaryDK: 6800, salaryFD: 7600, projHouse: 16.8, projMarket: 16.5, projSharp: 17.5, projCustom: null, ownership: 12.1, stdDev: 6.4, usage: 24, status: 'ACTIVE' },
      { id: 'nfl_henry', name: 'Derrick Henry', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'BAL', opp: 'NYG', gameId: 'BAL_NYG', salaryDK: 8300, salaryFD: 9000, projHouse: 21.6, projMarket: 22.1, projSharp: 21.0, projCustom: null, ownership: 26.8, stdDev: 7.5, usage: 32, status: 'ACTIVE' },
      { id: 'nfl_saquon', name: 'Saquon Barkley', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'PHI', opp: 'PIT', gameId: 'PIT_PHI', salaryDK: 8600, salaryFD: 9400, projHouse: 22.1, projMarket: 21.8, projSharp: 22.6, projCustom: null, ownership: 21.4, stdDev: 7.6, usage: 34, status: 'ACTIVE' },
      { id: 'nfl_achane', name: 'De\'Von Achane', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'MIA', opp: 'HOU', gameId: 'MIA_HOU', salaryDK: 7600, salaryFD: 8200, projHouse: 19.6, projMarket: 19.2, projSharp: 20.8, projCustom: null, ownership: 16.5, stdDev: 7.4, usage: 28, status: 'ACTIVE' },
      { id: 'nfl_mixon', name: 'Joe Mixon', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'HOU', opp: 'MIA', gameId: 'MIA_HOU', salaryDK: 7400, salaryFD: 8100, projHouse: 18.7, projMarket: 19.1, projSharp: 18.4, projCustom: null, ownership: 15.2, stdDev: 6.6, usage: 30, status: 'ACTIVE' },
      { id: 'nfl_chasebrown', name: 'Chase Brown', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'CIN', opp: 'TEN', gameId: 'CIN_TEN', salaryDK: 7000, salaryFD: 7800, projHouse: 18.5, projMarket: 18.9, projSharp: 19.2, projCustom: null, ownership: 22.3, stdDev: 6.4, usage: 29, status: 'ACTIVE' },
      { id: 'nfl_bucky', name: 'Bucky Irving', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'TB', opp: 'LAC', gameId: 'TB_LAC', salaryDK: 6300, salaryFD: 7100, projHouse: 15.9, projMarket: 15.4, projSharp: 16.8, projCustom: null, ownership: 11.4, stdDev: 6.0, usage: 22, status: 'ACTIVE' },
      { id: 'nfl_pollard', name: 'Tony Pollard', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'TEN', opp: 'CIN', gameId: 'CIN_TEN', salaryDK: 6000, salaryFD: 6700, projHouse: 14.8, projMarket: 14.4, projSharp: 15.2, projCustom: null, ownership: 9.8, stdDev: 5.5, usage: 24, status: 'ACTIVE' },
      { id: 'nfl_jt', name: 'Jonathan Taylor', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'IND', opp: 'DEN', gameId: 'IND_DEN', salaryDK: 6900, salaryFD: 7500, projHouse: 16.2, projMarket: 15.8, projSharp: 16.9, projCustom: null, ownership: 8.6, stdDev: 6.3, usage: 28, status: 'ACTIVE' },
      { id: 'nfl_pacheco', name: 'Isiah Pacheco', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'KC', opp: 'CLE', gameId: 'KC_CLE', salaryDK: 5700, salaryFD: 6400, projHouse: 13.7, projMarket: 14.1, projSharp: 13.9, projCustom: null, ownership: 7.5, stdDev: 5.3, usage: 21, status: 'ACTIVE' },
      { id: 'nfl_edwards', name: 'Gus Edwards', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'LAC', opp: 'TB', gameId: 'TB_LAC', salaryDK: 5100, salaryFD: 5900, projHouse: 11.4, projMarket: 11.9, projSharp: 11.1, projCustom: null, ownership: 6.4, stdDev: 4.8, usage: 18, status: 'ACTIVE' },
      { id: 'nfl_tracy', name: 'Tyrone Tracy Jr.', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'NYG', opp: 'BAL', gameId: 'BAL_NYG', salaryDK: 5300, salaryFD: 6100, projHouse: 12.1, projMarket: 11.7, projSharp: 12.8, projCustom: null, ownership: 5.1, stdDev: 5.1, usage: 22, status: 'ACTIVE' },
      { id: 'nfl_craig', name: 'Craig Reynolds', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 4100, salaryFD: 4700, projHouse: 5.2, projMarket: 5.0, projSharp: 5.8, projCustom: null, ownership: 1.2, stdDev: 3.9, usage: 8, status: 'ACTIVE', newsNote: 'Backup to Montgomery' },
      { id: 'nfl_warren', name: 'Jaylen Warren', pos: 'RB', eligiblePositions: ['RB', 'FLEX'], team: 'PIT', opp: 'PHI', gameId: 'PIT_PHI', salaryDK: 5000, salaryFD: 5700, projHouse: 11.6, projMarket: 11.3, projSharp: 12.4, projCustom: null, ownership: 5.7, stdDev: 4.9, usage: 17, status: 'ACTIVE' },

      // WRs
      { id: 'nfl_chase', name: 'Ja\'Marr Chase', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'CIN', opp: 'TEN', gameId: 'CIN_TEN', salaryDK: 8500, salaryFD: 9200, projHouse: 22.9, projMarket: 22.4, projSharp: 23.8, projCustom: null, ownership: 25.1, stdDev: 8.6, usage: 31, status: 'ACTIVE' },
      { id: 'nfl_arsb', name: 'Amon-Ra St. Brown', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 8000, salaryFD: 8600, projHouse: 21.4, projMarket: 21.8, projSharp: 21.9, projCustom: null, ownership: 22.8, stdDev: 7.4, usage: 29, status: 'ACTIVE' },
      { id: 'nfl_nico', name: 'Nico Collins', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'HOU', opp: 'MIA', gameId: 'MIA_HOU', salaryDK: 7900, salaryFD: 8500, projHouse: 20.6, projMarket: 20.1, projSharp: 21.7, projCustom: null, ownership: 17.4, stdDev: 7.9, usage: 28, status: 'ACTIVE' },
      { id: 'nfl_ajb', name: 'A.J. Brown', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'PHI', opp: 'PIT', gameId: 'PIT_PHI', salaryDK: 7500, salaryFD: 8300, projHouse: 18.8, projMarket: 18.4, projSharp: 19.6, projCustom: null, ownership: 13.2, stdDev: 7.6, usage: 29, status: 'ACTIVE' },
      { id: 'nfl_tyreek', name: 'Tyreek Hill', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'MIA', opp: 'HOU', gameId: 'MIA_HOU', salaryDK: 7300, salaryFD: 8000, projHouse: 18.1, projMarket: 17.7, projSharp: 19.3, projCustom: null, ownership: 11.6, stdDev: 8.1, usage: 26, status: 'ACTIVE' },
      { id: 'nfl_evans', name: 'Mike Evans', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'TB', opp: 'LAC', gameId: 'TB_LAC', salaryDK: 7200, salaryFD: 7900, projHouse: 17.9, projMarket: 17.5, projSharp: 18.7, projCustom: null, ownership: 12.4, stdDev: 7.5, usage: 25, status: 'ACTIVE' },
      { id: 'nfl_higgins', name: 'Tee Higgins', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'CIN', opp: 'TEN', gameId: 'CIN_TEN', salaryDK: 6900, salaryFD: 7600, projHouse: 17.2, projMarket: 16.9, projSharp: 18.0, projCustom: null, ownership: 14.1, stdDev: 7.1, usage: 24, status: 'ACTIVE' },
      { id: 'nfl_shakir', name: 'Khalil Shakir', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'BUF', opp: 'DET', gameId: 'BUF_DET', salaryDK: 6200, salaryFD: 6800, projHouse: 15.8, projMarket: 16.1, projSharp: 16.4, projCustom: null, ownership: 16.9, stdDev: 5.9, usage: 24, status: 'ACTIVE' },
      { id: 'nfl_ladd', name: 'Ladd McConkey', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'LAC', opp: 'TB', gameId: 'TB_LAC', salaryDK: 6400, salaryFD: 7100, projHouse: 16.3, projMarket: 16.0, projSharp: 17.4, projCustom: null, ownership: 14.5, stdDev: 6.5, usage: 25, status: 'Q', newsNote: 'Shoulder questionable (Late Wave)' },
      { id: 'nfl_sutton', name: 'Courtland Sutton', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'DEN', opp: 'IND', gameId: 'IND_DEN', salaryDK: 6500, salaryFD: 7200, projHouse: 16.1, projMarket: 15.7, projSharp: 16.8, projCustom: null, ownership: 11.2, stdDev: 6.6, usage: 26, status: 'ACTIVE' },
      { id: 'nfl_flowers', name: 'Zay Flowers', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'BAL', opp: 'NYG', gameId: 'BAL_NYG', salaryDK: 6400, salaryFD: 7000, projHouse: 15.6, projMarket: 15.2, projSharp: 16.5, projCustom: null, ownership: 9.4, stdDev: 6.8, usage: 24, status: 'ACTIVE' },
      { id: 'nfl_jamo', name: 'Jameson Williams', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 5700, salaryFD: 6400, projHouse: 13.8, projMarket: 13.4, projSharp: 15.1, projCustom: null, ownership: 8.7, stdDev: 7.4, usage: 18, status: 'ACTIVE' },
      { id: 'nfl_cooper', name: 'Amari Cooper', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'BUF', opp: 'DET', gameId: 'BUF_DET', salaryDK: 5600, salaryFD: 6300, projHouse: 13.6, projMarket: 13.9, projSharp: 14.6, projCustom: null, ownership: 9.1, stdDev: 6.7, usage: 20, status: 'ACTIVE' },
      { id: 'nfl_waddle', name: 'Jaylen Waddle', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'MIA', opp: 'HOU', gameId: 'MIA_HOU', salaryDK: 5800, salaryFD: 6400, projHouse: 13.9, projMarket: 13.5, projSharp: 14.8, projCustom: null, ownership: 7.9, stdDev: 6.6, usage: 20, status: 'ACTIVE' },
      { id: 'nfl_ridley', name: 'Calvin Ridley', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'TEN', opp: 'CIN', gameId: 'CIN_TEN', salaryDK: 5500, salaryFD: 6200, projHouse: 13.5, projMarket: 13.2, projSharp: 14.4, projCustom: null, ownership: 8.2, stdDev: 6.4, usage: 24, status: 'ACTIVE' },
      { id: 'nfl_jeudy', name: 'Jerry Jeudy', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'CLE', opp: 'KC', gameId: 'KC_CLE', salaryDK: 6100, salaryFD: 6700, projHouse: 14.9, projMarket: 14.4, projSharp: 15.9, projCustom: null, ownership: 10.6, stdDev: 6.7, usage: 26, status: 'ACTIVE' },
      { id: 'nfl_down', name: 'Josh Downs', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'IND', opp: 'DEN', gameId: 'IND_DEN', salaryDK: 5300, salaryFD: 6000, projHouse: 13.1, projMarket: 12.8, projSharp: 13.8, projCustom: null, ownership: 7.1, stdDev: 5.8, usage: 22, status: 'ACTIVE' },
      { id: 'nfl_palmer', name: 'Joshua Palmer', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'LAC', opp: 'TB', gameId: 'TB_LAC', salaryDK: 4200, salaryFD: 5000, projHouse: 9.2, projMarket: 8.9, projSharp: 9.9, projCustom: null, ownership: 2.8, stdDev: 5.1, usage: 15, status: 'ACTIVE', newsNote: 'Next man up if McConkey sits' },
      { id: 'nfl_coleman', name: 'Keon Coleman', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'BUF', opp: 'DET', gameId: 'BUF_DET', salaryDK: 4700, salaryFD: 5500, projHouse: 11.4, projMarket: 11.2, projSharp: 12.5, projCustom: null, ownership: 5.4, stdDev: 6.1, usage: 16, status: 'ACTIVE' },
      { id: 'nfl_mcmillan', name: 'Jalen McMillan', pos: 'WR', eligiblePositions: ['WR', 'FLEX'], team: 'TB', opp: 'LAC', gameId: 'TB_LAC', salaryDK: 4500, salaryFD: 5300, projHouse: 10.8, projMarket: 10.4, projSharp: 11.7, projCustom: null, ownership: 4.9, stdDev: 5.7, usage: 16, status: 'ACTIVE' },

      // TEs
      { id: 'nfl_jonnu', name: 'Jonnu Smith', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'MIA', opp: 'HOU', gameId: 'MIA_HOU', salaryDK: 5400, salaryFD: 6300, projHouse: 13.8, projMarket: 13.5, projSharp: 14.5, projCustom: null, ownership: 16.4, stdDev: 5.8, usage: 21, status: 'ACTIVE' },
      { id: 'nfl_laporta', name: 'Sam LaPorta', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'DET', opp: 'BUF', gameId: 'BUF_DET', salaryDK: 4900, salaryFD: 5900, projHouse: 12.1, projMarket: 12.5, projSharp: 12.9, projCustom: null, ownership: 13.2, stdDev: 5.7, usage: 17, status: 'ACTIVE' },
      { id: 'nfl_kelce', name: 'Travis Kelce', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'KC', opp: 'CLE', gameId: 'KC_CLE', salaryDK: 5600, salaryFD: 6500, projHouse: 13.5, projMarket: 13.9, projSharp: 13.2, projCustom: null, ownership: 11.8, stdDev: 5.6, usage: 23, status: 'ACTIVE' },
      { id: 'nfl_njoku', name: 'David Njoku', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'CLE', opp: 'KC', gameId: 'KC_CLE', salaryDK: 5000, salaryFD: 5800, projHouse: 12.6, projMarket: 12.1, projSharp: 13.4, projCustom: null, ownership: 12.5, stdDev: 5.9, usage: 22, status: 'ACTIVE' },
      { id: 'nfl_andrews', name: 'Mark Andrews', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'BAL', opp: 'NYG', gameId: 'BAL_NYG', salaryDK: 4700, salaryFD: 5700, projHouse: 11.5, projMarket: 11.9, projSharp: 12.1, projCustom: null, ownership: 8.9, stdDev: 5.5, usage: 18, status: 'ACTIVE' },
      { id: 'nfl_kincaid', name: 'Dalton Kincaid', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'BUF', opp: 'DET', gameId: 'BUF_DET', salaryDK: 4300, salaryFD: 5400, projHouse: 10.9, projMarket: 10.6, projSharp: 11.8, projCustom: null, ownership: 7.4, stdDev: 5.4, usage: 16, status: 'ACTIVE' },
      { id: 'nfl_otton', name: 'Cade Otton', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'TB', opp: 'LAC', gameId: 'TB_LAC', salaryDK: 4100, salaryFD: 5200, projHouse: 10.2, projMarket: 9.9, projSharp: 10.8, projCustom: null, ownership: 6.3, stdDev: 5.1, usage: 17, status: 'ACTIVE' },
      { id: 'nfl_gesicki', name: 'Mike Gesicki', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'CIN', opp: 'TEN', gameId: 'CIN_TEN', salaryDK: 3500, salaryFD: 4800, projHouse: 8.6, projMarket: 8.4, projSharp: 9.4, projCustom: null, ownership: 5.2, stdDev: 4.9, usage: 14, status: 'ACTIVE' },
      { id: 'nfl_schultz', name: 'Dalton Schultz', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'HOU', opp: 'MIA', gameId: 'MIA_HOU', salaryDK: 3700, salaryFD: 4900, projHouse: 8.9, projMarket: 9.1, projSharp: 9.3, projCustom: null, ownership: 4.8, stdDev: 4.7, usage: 15, status: 'ACTIVE' },
      { id: 'nfl_smartt', name: 'Stone Smartt', pos: 'TE', eligiblePositions: ['TE', 'FLEX'], team: 'LAC', opp: 'TB', gameId: 'TB_LAC', salaryDK: 3000, salaryFD: 4500, projHouse: 7.4, projMarket: 7.1, projSharp: 8.3, projCustom: null, ownership: 4.2, stdDev: 4.4, usage: 12, status: 'ACTIVE' },

      // DSTs
      { id: 'nfl_bal_dst', name: 'Ravens DST', pos: 'DST', eligiblePositions: ['DST'], team: 'BAL', opp: 'NYG', gameId: 'BAL_NYG', salaryDK: 3900, salaryFD: 5000, projHouse: 10.4, projMarket: 10.8, projSharp: 10.1, projCustom: null, ownership: 21.5, stdDev: 4.9, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_den_dst', name: 'Broncos DST', pos: 'DST', eligiblePositions: ['DST'], team: 'DEN', opp: 'IND', gameId: 'IND_DEN', salaryDK: 3500, salaryFD: 4600, projHouse: 9.2, projMarket: 9.5, projSharp: 9.6, projCustom: null, ownership: 14.8, stdDev: 4.8, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_kc_dst', name: 'Chiefs DST', pos: 'DST', eligiblePositions: ['DST'], team: 'KC', opp: 'CLE', gameId: 'KC_CLE', salaryDK: 3400, salaryFD: 4500, projHouse: 8.9, projMarket: 9.2, projSharp: 9.0, projCustom: null, ownership: 12.1, stdDev: 4.7, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_cin_dst', name: 'Bengals DST', pos: 'DST', eligiblePositions: ['DST'], team: 'CIN', opp: 'TEN', gameId: 'CIN_TEN', salaryDK: 3000, salaryFD: 4100, projHouse: 8.1, projMarket: 8.3, projSharp: 8.6, projCustom: null, ownership: 10.4, stdDev: 4.8, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_phi_dst', name: 'Eagles DST', pos: 'DST', eligiblePositions: ['DST'], team: 'PHI', opp: 'PIT', gameId: 'PIT_PHI', salaryDK: 3300, salaryFD: 4400, projHouse: 8.5, projMarket: 8.7, projSharp: 8.8, projCustom: null, ownership: 9.2, stdDev: 4.6, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_hou_dst', name: 'Texans DST', pos: 'DST', eligiblePositions: ['DST'], team: 'HOU', opp: 'MIA', gameId: 'MIA_HOU', salaryDK: 2900, salaryFD: 4000, projHouse: 7.4, projMarket: 7.6, projSharp: 7.9, projCustom: null, ownership: 6.5, stdDev: 4.5, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_lac_dst', name: 'Chargers DST', pos: 'DST', eligiblePositions: ['DST'], team: 'LAC', opp: 'TB', gameId: 'TB_LAC', salaryDK: 2800, salaryFD: 3900, projHouse: 7.1, projMarket: 7.3, projSharp: 7.5, projCustom: null, ownership: 5.4, stdDev: 4.5, usage: 10, status: 'ACTIVE' },
      { id: 'nfl_ten_dst', name: 'Titans DST', pos: 'DST', eligiblePositions: ['DST'], team: 'TEN', opp: 'CIN', gameId: 'CIN_TEN', salaryDK: 2400, salaryFD: 3500, projHouse: 5.9, projMarket: 5.7, projSharp: 6.5, projCustom: null, ownership: 3.1, stdDev: 4.6, usage: 10, status: 'ACTIVE' },
    ],
    newsShocks: [
      {
        id: 'monty_out',
        title: 'BREAKING: David Montgomery (DET) Ruled OUT — Late Wave',
        description: 'Montgomery sits in the 4:25 PM game. Jahmyr Gibbs gets bell-cow workload (+5.4 proj, +19% live own) and Craig Reynolds becomes a $4.1K value play (+6.8 proj, +11% own).',
        wave: 'LATE',
        outPlayerId: 'nfl_monty',
        beneficiaries: [
          { playerId: 'nfl_gibbs', projDelta: 5.4, ownDelta: 19.0, usageDelta: 11, note: 'Bell-cow workload with Montgomery out' },
          { playerId: 'nfl_craig', projDelta: 6.8, ownDelta: 11.4, usageDelta: 12, note: 'RB2 touches in 54.5 total game' },
          { playerId: 'nfl_laporta', projDelta: 1.4, ownDelta: 3.2, usageDelta: 3, note: 'Extra red-zone targets' },
        ],
      },
      {
        id: 'ladd_out',
        title: 'BREAKING: Ladd McConkey (LAC) Ruled OUT — Late Wave',
        description: 'McConkey inactive at 4:25 PM. Joshua Palmer steps into primary slot/perimeter volume (+5.9 proj, +16% own) and Stone Smartt gains seam targets.',
        wave: 'LATE',
        outPlayerId: 'nfl_ladd',
        beneficiaries: [
          { playerId: 'nfl_palmer', projDelta: 5.9, ownDelta: 16.5, usageDelta: 10, note: 'WR1 target share with McConkey out' },
          { playerId: 'nfl_smartt', projDelta: 3.1, ownDelta: 8.8, usageDelta: 6, note: 'Expanded slot/seam route share' },
        ],
      },
    ],
  },

  NFL_SD: {
    sport: 'NFL_SD',
    label: 'MNF Showdown (NE @ KC)',
    subtitle: 'Mon Dec 21, 2026 • 8:15 PM ET • O/U 37.5 · KC -10.5 (Implied KC 24.0 / NE 13.5)',
    games: [
      { gameId: 'NE_KC', away: 'NE', home: 'KC', vegasTotal: 37.5, spread: -10.5, startTime: '8:15 PM ET', wave: 'LATE', locked: false, venueNote: 'Arrowhead Stadium • MNF Week 15' },
    ],
    players: [
      { id: 'sd_walker', name: 'Kenneth Walker III', pos: 'RB', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 11800, salaryFD: 15500, projHouse: 20.8, projMarket: 20.4, projSharp: 21.8, projCustom: null, ownership: 68.5, stdDev: 7.6, usage: 34, status: 'ACTIVE', newsNote: '87.5 rush / 16.5 rec prop · #1 CPT' },
      { id: 'sd_mahomes', name: 'Patrick Mahomes', pos: 'QB', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 10000, salaryFD: 15000, projHouse: 17.4, projMarket: 17.8, projSharp: 18.2, projCustom: null, ownership: 64.0, stdDev: 5.9, usage: 32, status: 'ACTIVE', newsNote: '228.5 pass / 7.5 rush prop' },
      { id: 'sd_stevenson', name: 'Rhamondre Stevenson', pos: 'RB', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 9800, salaryFD: 13000, projHouse: 12.8, projMarket: 13.1, projSharp: 13.5, projCustom: null, ownership: 44.0, stdDev: 6.4, usage: 28, status: 'ACTIVE', newsNote: '52.5 rush / 18.5 rec prop · 78% snaps' },
      { id: 'sd_devito', name: 'Tommy DeVito', pos: 'QB', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 8800, salaryFD: 12500, projHouse: 11.9, projMarket: 11.5, projSharp: 11.2, projCustom: null, ownership: 36.5, stdDev: 5.2, usage: 29, status: 'Q', newsNote: 'Chest Q · Morton backup if OUT' },
      { id: 'sd_kelce', name: 'Travis Kelce', pos: 'TE', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 8600, salaryFD: 11500, projHouse: 10.8, projMarket: 11.2, projSharp: 11.6, projCustom: null, ownership: 38.0, stdDev: 5.8, usage: 24, status: 'ACTIVE', newsNote: '41.5 rec yds prop · leads KC targets' },
      { id: 'sd_morton', name: 'Behren Morton', pos: 'QB', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 8400, salaryFD: 11500, projHouse: 0.8, projMarket: 0.8, projSharp: 1.0, projCustom: null, ownership: 1.5, stdDev: 3.1, usage: 4, status: 'ACTIVE', newsNote: 'Starts at QB if DeVito sits' },
      { id: 'sd_downs', name: 'Josh Downs', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 7600, salaryFD: 10500, projHouse: 8.9, projMarket: 9.6, projSharp: 9.4, projCustom: null, ownership: 31.0, stdDev: 5.4, usage: 20, status: 'ACTIVE', newsNote: '41.5 rec yds prop · 29 tgts last 5g' },
      { id: 'sd_rice', name: 'Rashee Rice', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 7400, salaryFD: 11000, projHouse: 9.4, projMarket: 9.2, projSharp: 10.4, projCustom: null, ownership: 35.5, stdDev: 5.7, usage: 22, status: 'ACTIVE', newsNote: '34.5 rec yds / +260 ATD prop' },
      { id: 'sd_douglas', name: 'DeMario Douglas', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 6600, salaryFD: 9000, projHouse: 5.9, projMarket: 6.4, projSharp: 6.8, projCustom: null, ownership: 17.5, stdDev: 4.9, usage: 19, status: 'ACTIVE', newsNote: '23.5 rec yds prop · 63 season tgts' },
      { id: 'sd_hollins', name: 'Mack Hollins', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 5800, salaryFD: 8500, projHouse: 7.3, projMarket: 7.5, projSharp: 8.1, projCustom: null, ownership: 24.5, stdDev: 5.1, usage: 20, status: 'ACTIVE', newsNote: '27.5 rec yds prop · 9 tgts last wk' },
      { id: 'sd_henry', name: 'Hunter Henry', pos: 'TE', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 5400, salaryFD: 8500, projHouse: 7.1, projMarket: 7.4, projSharp: 7.9, projCustom: null, ownership: 26.0, stdDev: 4.8, usage: 18, status: 'ACTIVE', newsNote: '26.5 rec yds · KC allows 9th most to TE' },
      { id: 'sd_tucker', name: 'Justin Tucker', pos: 'K', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 5200, salaryFD: 9500, projHouse: 8.4, projMarket: 8.6, projSharp: 8.2, projCustom: null, ownership: 29.0, stdDev: 3.9, usage: 12, status: 'ACTIVE', newsNote: 'Active KC starter (Butker inactive)' },
      { id: 'sd_kc_dst', name: 'Chiefs DST', pos: 'DST', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 5000, salaryFD: 9500, projHouse: 8.9, projMarket: 9.4, projSharp: 9.7, projCustom: null, ownership: 46.5, stdDev: 5.1, usage: 14, status: 'ACTIVE', newsNote: 'KC -10.5 home fav vs DeVito/Morton' },
      { id: 'sd_borregales', name: 'Andy Borregales', pos: 'K', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 4800, salaryFD: 8500, projHouse: 6.6, projMarket: 6.2, projSharp: 6.4, projCustom: null, ownership: 18.0, stdDev: 3.7, usage: 10, status: 'ACTIVE', newsNote: 'NE kicker' },
      { id: 'sd_doubs', name: 'Romeo Doubs', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 4600, salaryFD: 8000, projHouse: 6.6, projMarket: 7.0, projSharp: 7.4, projCustom: null, ownership: 22.0, stdDev: 4.9, usage: 16, status: 'ACTIVE', newsNote: '27.5 rec yds prop · 7 tgts last wk' },
      { id: 'sd_raridon', name: 'Eli Raridon', pos: 'TE', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 4400, salaryFD: 7000, projHouse: 5.1, projMarket: 5.4, projSharp: 5.8, projCustom: null, ownership: 13.5, stdDev: 4.2, usage: 13, status: 'ACTIVE', newsNote: '17.5 rec yds · 58% snaps' },
      { id: 'sd_worthy', name: 'Xavier Worthy', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 4200, salaryFD: 7500, projHouse: 5.6, projMarket: 5.4, projSharp: 6.7, projCustom: null, ownership: 19.5, stdDev: 5.3, usage: 13, status: 'ACTIVE', newsNote: '14.5 rec yds · big-play ceiling' },
      { id: 'sd_emmett', name: 'Emmett Johnson', pos: 'RB', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 4000, salaryFD: 7500, projHouse: 8.5, projMarket: 7.8, projSharp: 8.9, projCustom: null, ownership: 38.5, stdDev: 4.5, usage: 15, status: 'ACTIVE', newsNote: 'Top value pt/$1K · 13.5 rec yds + blowout carries' },
      { id: 'sd_callen', name: 'Cyrus Allen', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 3400, salaryFD: 6500, projHouse: 5.1, projMarket: 5.6, projSharp: 6.1, projCustom: null, ownership: 16.5, stdDev: 4.4, usage: 11, status: 'ACTIVE', newsNote: '19.5 rec yds · RZ target last 2 wks' },
      { id: 'sd_ne_dst', name: 'Patriots DST', pos: 'DST', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 3200, salaryFD: 7000, projHouse: 5.0, projMarket: 4.8, projSharp: 5.8, projCustom: null, ownership: 12.5, stdDev: 4.5, usage: 10, status: 'ACTIVE', newsNote: 'Contrarian low-total bring-back' },
      { id: 'sd_chism', name: 'Efton Chism III', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 3000, salaryFD: 6000, projHouse: 2.7, projMarket: 2.5, projSharp: 3.3, projCustom: null, ownership: 6.0, stdDev: 3.5, usage: 7, status: 'ACTIVE' },
      { id: 'sd_gray', name: 'Noah Gray', pos: 'TE', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 2600, salaryFD: 6000, projHouse: 2.8, projMarket: 3.2, projSharp: 3.8, projCustom: null, ownership: 11.0, stdDev: 3.9, usage: 8, status: 'ACTIVE', newsNote: '10.5 rec yds · TD equity punt' },
      { id: 'sd_kiner', name: 'Corey Kiner', pos: 'RB', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 2400, salaryFD: 5500, projHouse: 2.9, projMarket: 2.7, projSharp: 3.5, projCustom: null, ownership: 7.5, stdDev: 3.4, usage: 7, status: 'ACTIVE' },
      { id: 'sd_larison', name: 'Lan Larison', pos: 'RB', eligiblePositions: ['CPT', 'FLEX'], team: 'NE', opp: 'KC', gameId: 'NE_KC', salaryDK: 2000, salaryFD: 5000, projHouse: 2.2, projMarket: 2.0, projSharp: 2.7, projCustom: null, ownership: 4.8, stdDev: 3.0, usage: 5, status: 'ACTIVE' },
      { id: 'sd_armstrong', name: 'Andrew Armstrong', pos: 'WR', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 1000, salaryFD: 5000, projHouse: 1.7, projMarket: 1.6, projSharp: 2.2, projCustom: null, ownership: 4.2, stdDev: 2.8, usage: 4, status: 'ACTIVE', newsNote: 'Salary-saver punt ($1K)' },
      { id: 'sd_briningstool', name: 'Jake Briningstool', pos: 'TE', eligiblePositions: ['CPT', 'FLEX'], team: 'KC', opp: 'NE', gameId: 'NE_KC', salaryDK: 600, salaryFD: 5000, projHouse: 1.1, projMarket: 1.1, projSharp: 1.6, projCustom: null, ownership: 3.4, stdDev: 2.3, usage: 3, status: 'ACTIVE', newsNote: 'Ultra-punt ($600)' },
    ],
    newsShocks: [
      {
        id: 'sd_devito_out',
        title: 'BREAKING: Tommy DeVito (Chest) Ruled OUT — Behren Morton Starts at QB',
        description: '7th-round rookie Behren Morton ($8,400) gets the start at Arrowhead. Chiefs DST surges (+1.9 proj, +16% own), Kenneth Walker III gains blowout carries (+1.6 proj), and Morton jumps to 10.6 proj.',
        wave: 'LATE',
        outPlayerId: 'sd_devito',
        beneficiaries: [
          { playerId: 'sd_morton', projDelta: 9.8, ownDelta: 24.0, usageDelta: 24, note: 'Starting NE QB at $8,400' },
          { playerId: 'sd_kc_dst', projDelta: 1.9, ownDelta: 16.0, usageDelta: 3, note: 'Smash spot vs 7th-rd rookie QB' },
          { playerId: 'sd_walker', projDelta: 1.6, ownDelta: 8.5, usageDelta: 3, note: 'Heavy positive game script' },
        ],
      },
    ],
  },

  NBA: {
    sport: 'NBA',
    label: 'NBA Main Slate',
    subtitle: '6-Game Night Slate • 7:00 PM / 8:00 PM / 10:00 PM Lock Waves',
    games: [
      { gameId: 'BOS_MIL', away: 'BOS', home: 'MIL', vegasTotal: 233.5, spread: 2.5, startTime: '7:00 PM ET', wave: 'EARLY', locked: false },
      { gameId: 'ATL_NYK', away: 'ATL', home: 'NYK', vegasTotal: 236.0, spread: -5.5, startTime: '7:00 PM ET', wave: 'EARLY', locked: false },
      { gameId: 'DAL_OKC', away: 'DAL', home: 'OKC', vegasTotal: 231.5, spread: -4.0, startTime: '8:00 PM ET', wave: 'MID', locked: false },
      { gameId: 'DEN_MIN', away: 'DEN', home: 'MIN', vegasTotal: 222.0, spread: -1.5, startTime: '8:00 PM ET', wave: 'MID', locked: false },
      { gameId: 'LAL_SAC', away: 'LAL', home: 'SAC', vegasTotal: 238.5, spread: -2.0, startTime: '10:00 PM ET', wave: 'LATE', locked: false, venueNote: 'Highest pace game' },
      { gameId: 'GSW_PHX', away: 'GSW', home: 'PHX', vegasTotal: 234.0, spread: -1.0, startTime: '10:00 PM ET', wave: 'LATE', locked: false },
    ],
    players: [
      // Stars & Core
      { id: 'nba_jokic', name: 'Nikola Jokic', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'DEN', opp: 'MIN', gameId: 'DEN_MIN', salaryDK: 11400, salaryFD: 12000, projHouse: 59.8, projMarket: 59.2, projSharp: 61.1, projCustom: null, ownership: 24.5, stdDev: 11.4, usage: 32, status: 'ACTIVE' },
      { id: 'nba_luka', name: 'Luka Doncic', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'DAL', opp: 'OKC', gameId: 'DAL_OKC', salaryDK: 11000, salaryFD: 11500, projHouse: 57.6, projMarket: 56.9, projSharp: 58.9, projCustom: null, ownership: 22.1, stdDev: 12.1, usage: 36, status: 'ACTIVE' },
      { id: 'nba_giannis', name: 'Giannis Antetokounmpo', pos: 'PF', eligiblePositions: ['PF', 'C', 'F', 'UTIL'], team: 'MIL', opp: 'BOS', gameId: 'BOS_MIL', salaryDK: 10800, salaryFD: 11400, projHouse: 56.4, projMarket: 55.8, projSharp: 57.3, projCustom: null, ownership: 19.8, stdDev: 11.6, usage: 35, status: 'ACTIVE' },
      { id: 'nba_sga', name: 'Shai Gilgeous-Alexander', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'OKC', opp: 'DAL', gameId: 'DAL_OKC', salaryDK: 10200, salaryFD: 10900, projHouse: 52.8, projMarket: 52.4, projSharp: 53.9, projCustom: null, ownership: 21.4, stdDev: 10.3, usage: 33, status: 'ACTIVE' },
      { id: 'nba_ad', name: 'Anthony Davis', pos: 'C', eligiblePositions: ['PF', 'C', 'F', 'UTIL'], team: 'LAL', opp: 'SAC', gameId: 'LAL_SAC', salaryDK: 10400, salaryFD: 11100, projHouse: 54.6, projMarket: 55.2, projSharp: 55.8, projCustom: null, ownership: 27.4, stdDev: 11.2, usage: 30, status: 'Q', newsNote: 'Foot questionable (10 PM wave)' },
      { id: 'nba_tatum', name: 'Jayson Tatum', pos: 'SF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'BOS', opp: 'MIL', gameId: 'BOS_MIL', salaryDK: 9800, salaryFD: 10300, projHouse: 49.5, projMarket: 49.1, projSharp: 50.8, projCustom: null, ownership: 17.6, stdDev: 10.6, usage: 30, status: 'ACTIVE' },
      { id: 'nba_sabonis', name: 'Domantas Sabonis', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'SAC', opp: 'LAL', gameId: 'LAL_SAC', salaryDK: 9500, salaryFD: 9900, projHouse: 49.2, projMarket: 49.8, projSharp: 49.0, projCustom: null, ownership: 18.9, stdDev: 9.8, usage: 25, status: 'ACTIVE' },
      { id: 'nba_lebron', name: 'LeBron James', pos: 'PF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'LAL', opp: 'SAC', gameId: 'LAL_SAC', salaryDK: 9300, salaryFD: 9700, projHouse: 47.4, projMarket: 47.9, projSharp: 48.6, projCustom: null, ownership: 16.2, stdDev: 10.1, usage: 29, status: 'ACTIVE' },
      { id: 'nba_fox', name: 'De\'Aaron Fox', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'SAC', opp: 'LAL', gameId: 'LAL_SAC', salaryDK: 9100, salaryFD: 9400, projHouse: 46.8, projMarket: 47.2, projSharp: 48.1, projCustom: null, ownership: 20.5, stdDev: 10.4, usage: 31, status: 'ACTIVE' },
      { id: 'nba_trae', name: 'Trae Young', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'ATL', opp: 'NYK', gameId: 'ATL_NYK', salaryDK: 9200, salaryFD: 9500, projHouse: 47.1, projMarket: 46.6, projSharp: 48.4, projCustom: null, ownership: 18.1, stdDev: 10.8, usage: 31, status: 'ACTIVE' },
      { id: 'nba_kat', name: 'Karl-Anthony Towns', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'NYK', opp: 'ATL', gameId: 'ATL_NYK', salaryDK: 9400, salaryFD: 9800, projHouse: 48.2, projMarket: 48.7, projSharp: 49.1, projCustom: null, ownership: 19.4, stdDev: 10.2, usage: 28, status: 'ACTIVE' },
      { id: 'nba_kd', name: 'Kevin Durant', pos: 'PF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'PHX', opp: 'GSW', gameId: 'GSW_PHX', salaryDK: 9000, salaryFD: 9400, projHouse: 45.8, projMarket: 45.4, projSharp: 46.9, projCustom: null, ownership: 15.8, stdDev: 9.9, usage: 30, status: 'ACTIVE' },
      { id: 'nba_curry', name: 'Stephen Curry', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'GSW', opp: 'PHX', gameId: 'GSW_PHX', salaryDK: 8900, salaryFD: 9300, projHouse: 45.2, projMarket: 44.8, projSharp: 46.7, projCustom: null, ownership: 14.9, stdDev: 10.7, usage: 31, status: 'ACTIVE' },
      { id: 'nba_ant', name: 'Anthony Edwards', pos: 'SG', eligiblePositions: ['SG', 'SF', 'G', 'F', 'UTIL'], team: 'MIN', opp: 'DEN', gameId: 'DEN_MIN', salaryDK: 8800, salaryFD: 9100, projHouse: 44.1, projMarket: 43.7, projSharp: 45.5, projCustom: null, ownership: 13.7, stdDev: 10.5, usage: 32, status: 'ACTIVE' },
      { id: 'nba_brunson', name: 'Jalen Brunson', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'NYK', opp: 'ATL', gameId: 'ATL_NYK', salaryDK: 8600, salaryFD: 8900, projHouse: 43.9, projMarket: 44.3, projSharp: 44.6, projCustom: null, ownership: 16.8, stdDev: 9.6, usage: 30, status: 'ACTIVE' },
      { id: 'nba_booker', name: 'Devin Booker', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'PHX', opp: 'GSW', gameId: 'GSW_PHX', salaryDK: 8500, salaryFD: 8800, projHouse: 43.2, projMarket: 42.9, projSharp: 44.4, projCustom: null, ownership: 15.1, stdDev: 9.8, usage: 29, status: 'ACTIVE' },
      { id: 'nba_lillard', name: 'Damian Lillard', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'MIL', opp: 'BOS', gameId: 'BOS_MIL', salaryDK: 8400, salaryFD: 8700, projHouse: 42.8, projMarket: 42.4, projSharp: 43.9, projCustom: null, ownership: 14.2, stdDev: 10.1, usage: 29, status: 'ACTIVE' },
      { id: 'nba_kyrie', name: 'Kyrie Irving', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'DAL', opp: 'OKC', gameId: 'DAL_OKC', salaryDK: 8300, salaryFD: 8600, projHouse: 41.9, projMarket: 41.5, projSharp: 42.8, projCustom: null, ownership: 12.6, stdDev: 9.7, usage: 28, status: 'ACTIVE' },
      { id: 'nba_jdub', name: 'Jalen Williams', pos: 'SF', eligiblePositions: ['SG', 'SF', 'PF', 'G', 'F', 'UTIL'], team: 'OKC', opp: 'DAL', gameId: 'DAL_OKC', salaryDK: 8000, salaryFD: 8400, projHouse: 40.8, projMarket: 41.2, projSharp: 41.7, projCustom: null, ownership: 17.3, stdDev: 9.1, usage: 26, status: 'ACTIVE' },
      { id: 'nba_jb', name: 'Jaylen Brown', pos: 'SG', eligiblePositions: ['SG', 'SF', 'G', 'F', 'UTIL'], team: 'BOS', opp: 'MIL', gameId: 'BOS_MIL', salaryDK: 7900, salaryFD: 8200, projHouse: 39.6, projMarket: 39.2, projSharp: 40.5, projCustom: null, ownership: 13.4, stdDev: 9.2, usage: 28, status: 'ACTIVE' },
      { id: 'nba_jj', name: 'Jalen Johnson', pos: 'PF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'ATL', opp: 'NYK', gameId: 'ATL_NYK', salaryDK: 8100, salaryFD: 8500, projHouse: 41.8, projMarket: 42.2, projSharp: 42.9, projCustom: null, ownership: 21.8, stdDev: 9.4, usage: 25, status: 'ACTIVE' },
      { id: 'nba_derozan', name: 'DeMar DeRozan', pos: 'SF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'SAC', opp: 'LAL', gameId: 'LAL_SAC', salaryDK: 7400, salaryFD: 7800, projHouse: 37.2, projMarket: 36.8, projSharp: 38.0, projCustom: null, ownership: 12.9, stdDev: 8.6, usage: 25, status: 'ACTIVE' },
      { id: 'nba_murray', name: 'Jamal Murray', pos: 'PG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'DEN', opp: 'MIN', gameId: 'DEN_MIN', salaryDK: 7300, salaryFD: 7600, projHouse: 36.4, projMarket: 36.0, projSharp: 37.5, projCustom: null, ownership: 11.4, stdDev: 8.9, usage: 26, status: 'ACTIVE' },
      { id: 'nba_randle', name: 'Julius Randle', pos: 'PF', eligiblePositions: ['PF', 'F', 'UTIL'], team: 'MIN', opp: 'DEN', gameId: 'DEN_MIN', salaryDK: 7200, salaryFD: 7500, projHouse: 35.8, projMarket: 35.5, projSharp: 36.6, projCustom: null, ownership: 10.2, stdDev: 8.7, usage: 26, status: 'ACTIVE' },

      // Mid-Tier & Value
      { id: 'nba_reaves', name: 'Austin Reaves', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'LAL', opp: 'SAC', gameId: 'LAL_SAC', salaryDK: 6500, salaryFD: 6800, projHouse: 33.4, projMarket: 33.9, projSharp: 34.6, projCustom: null, ownership: 18.6, stdDev: 8.2, usage: 22, status: 'ACTIVE' },
      { id: 'nba_white', name: 'Derrick White', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'BOS', opp: 'MIL', gameId: 'BOS_MIL', salaryDK: 6600, salaryFD: 6900, projHouse: 33.1, projMarket: 32.8, projSharp: 33.9, projCustom: null, ownership: 14.5, stdDev: 7.9, usage: 20, status: 'ACTIVE' },
      { id: 'nba_hart', name: 'Josh Hart', pos: 'SF', eligiblePositions: ['SG', 'SF', 'PF', 'G', 'F', 'UTIL'], team: 'NYK', opp: 'ATL', gameId: 'ATL_NYK', salaryDK: 6400, salaryFD: 6800, projHouse: 32.8, projMarket: 33.2, projSharp: 33.5, projCustom: null, ownership: 17.2, stdDev: 7.7, usage: 16, status: 'ACTIVE' },
      { id: 'nba_mpj', name: 'Michael Porter Jr.', pos: 'SF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'DEN', opp: 'MIN', gameId: 'DEN_MIN', salaryDK: 6300, salaryFD: 6600, projHouse: 31.6, projMarket: 31.2, projSharp: 32.7, projCustom: null, ownership: 11.8, stdDev: 8.3, usage: 22, status: 'ACTIVE' },
      { id: 'nba_monk', name: 'Malik Monk', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'SAC', opp: 'LAL', gameId: 'LAL_SAC', salaryDK: 6000, salaryFD: 6300, projHouse: 30.8, projMarket: 31.4, projSharp: 32.1, projCustom: null, ownership: 19.3, stdDev: 8.4, usage: 24, status: 'ACTIVE' },
      { id: 'nba_ihart', name: 'Isaiah Hartenstein', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'OKC', opp: 'DAL', gameId: 'DAL_OKC', salaryDK: 6200, salaryFD: 6600, projHouse: 31.4, projMarket: 31.9, projSharp: 32.2, projCustom: null, ownership: 15.9, stdDev: 7.5, usage: 16, status: 'ACTIVE' },
      { id: 'nba_kuminga', name: 'Jonathan Kuminga', pos: 'PF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'GSW', opp: 'PHX', gameId: 'GSW_PHX', salaryDK: 5800, salaryFD: 6100, projHouse: 29.4, projMarket: 29.0, projSharp: 30.8, projCustom: null, ownership: 14.1, stdDev: 8.1, usage: 24, status: 'ACTIVE' },
      { id: 'nba_daniels', name: 'Dyson Daniels', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'ATL', opp: 'NYK', gameId: 'ATL_NYK', salaryDK: 5700, salaryFD: 6000, projHouse: 29.1, projMarket: 29.6, projSharp: 30.2, projCustom: null, ownership: 16.4, stdDev: 7.8, usage: 18, status: 'ACTIVE' },
      { id: 'nba_pj', name: 'P.J. Washington', pos: 'PF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'DAL', opp: 'OKC', gameId: 'DAL_OKC', salaryDK: 5600, salaryFD: 5900, projHouse: 28.6, projMarket: 28.2, projSharp: 29.4, projCustom: null, ownership: 13.8, stdDev: 7.6, usage: 18, status: 'ACTIVE' },
      { id: 'nba_beal', name: 'Bradley Beal', pos: 'SG', eligiblePositions: ['SG', 'SF', 'G', 'F', 'UTIL'], team: 'PHX', opp: 'GSW', gameId: 'GSW_PHX', salaryDK: 5900, salaryFD: 6200, projHouse: 29.5, projMarket: 29.1, projSharp: 30.4, projCustom: null, ownership: 11.2, stdDev: 8.0, usage: 23, status: 'ACTIVE' },
      { id: 'nba_lively', name: 'Dereck Lively II', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'DAL', opp: 'OKC', gameId: 'DAL_OKC', salaryDK: 5200, salaryFD: 5600, projHouse: 26.8, projMarket: 27.2, projSharp: 27.6, projCustom: null, ownership: 14.9, stdDev: 7.1, usage: 15, status: 'ACTIVE' },
      { id: 'nba_rui', name: 'Rui Hachimura', pos: 'PF', eligiblePositions: ['SF', 'PF', 'F', 'UTIL'], team: 'LAL', opp: 'SAC', gameId: 'LAL_SAC', salaryDK: 4900, salaryFD: 5300, projHouse: 24.4, projMarket: 24.8, projSharp: 25.5, projCustom: null, ownership: 12.1, stdDev: 7.2, usage: 17, status: 'ACTIVE', newsNote: 'Huge bump if AD sits' },
      { id: 'nba_portis', name: 'Bobby Portis', pos: 'PF', eligiblePositions: ['PF', 'C', 'F', 'UTIL'], team: 'MIL', opp: 'BOS', gameId: 'BOS_MIL', salaryDK: 5100, salaryFD: 5500, projHouse: 25.6, projMarket: 25.3, projSharp: 26.4, projCustom: null, ownership: 12.7, stdDev: 7.4, usage: 22, status: 'ACTIVE' },
      { id: 'nba_naz', name: 'Naz Reid', pos: 'C', eligiblePositions: ['PF', 'C', 'F', 'UTIL'], team: 'MIN', opp: 'DEN', gameId: 'DEN_MIN', salaryDK: 5300, salaryFD: 5700, projHouse: 26.4, projMarket: 26.0, projSharp: 27.6, projCustom: null, ownership: 13.5, stdDev: 7.8, usage: 22, status: 'ACTIVE' },
      { id: 'nba_braun', name: 'Christian Braun', pos: 'SG', eligiblePositions: ['SG', 'SF', 'G', 'F', 'UTIL'], team: 'DEN', opp: 'MIN', gameId: 'DEN_MIN', salaryDK: 4800, salaryFD: 5200, projHouse: 24.1, projMarket: 24.5, projSharp: 24.9, projCustom: null, ownership: 14.2, stdDev: 6.9, usage: 16, status: 'ACTIVE' },
      { id: 'nba_tyus', name: 'Tyus Jones', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'PHX', opp: 'GSW', gameId: 'GSW_PHX', salaryDK: 4700, salaryFD: 5100, projHouse: 23.8, projMarket: 24.2, projSharp: 24.6, projCustom: null, ownership: 15.6, stdDev: 6.7, usage: 16, status: 'ACTIVE' },
      { id: 'nba_knecht', name: 'Dalton Knecht', pos: 'SF', eligiblePositions: ['SG', 'SF', 'G', 'F', 'UTIL'], team: 'LAL', opp: 'SAC', gameId: 'LAL_SAC', salaryDK: 4200, salaryFD: 4600, projHouse: 21.5, projMarket: 21.9, projSharp: 22.8, projCustom: null, ownership: 11.4, stdDev: 7.4, usage: 18, status: 'ACTIVE' },
      { id: 'nba_hayes', name: 'Jaxson Hayes', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'LAL', opp: 'SAC', gameId: 'LAL_SAC', salaryDK: 3600, salaryFD: 4100, projHouse: 15.4, projMarket: 15.0, projSharp: 16.2, projCustom: null, ownership: 3.1, stdDev: 6.2, usage: 12, status: 'ACTIVE', newsNote: 'Starts at C if AD is out' },
      { id: 'nba_keon', name: 'Keon Ellis', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'SAC', opp: 'LAL', gameId: 'LAL_SAC', salaryDK: 3900, salaryFD: 4300, projHouse: 20.4, projMarket: 20.8, projSharp: 21.5, projCustom: null, ownership: 13.8, stdDev: 6.6, usage: 14, status: 'ACTIVE' },
      { id: 'nba_wallace', name: 'Cason Wallace', pos: 'PG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'OKC', opp: 'DAL', gameId: 'DAL_OKC', salaryDK: 4000, salaryFD: 4400, projHouse: 20.8, projMarket: 21.1, projSharp: 21.6, projCustom: null, ownership: 12.2, stdDev: 6.4, usage: 14, status: 'ACTIVE' },
      { id: 'nba_pritchard', name: 'Payton Pritchard', pos: 'PG', eligiblePositions: ['PG', 'G', 'UTIL'], team: 'BOS', opp: 'MIL', gameId: 'BOS_MIL', salaryDK: 4600, salaryFD: 5000, projHouse: 23.6, projMarket: 23.2, projSharp: 24.8, projCustom: null, ownership: 13.1, stdDev: 7.5, usage: 20, status: 'ACTIVE' },
      { id: 'nba_podz', name: 'Brandin Podziemski', pos: 'SG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'GSW', opp: 'PHX', gameId: 'GSW_PHX', salaryDK: 4400, salaryFD: 4800, projHouse: 22.5, projMarket: 22.8, projSharp: 23.2, projCustom: null, ownership: 11.7, stdDev: 6.8, usage: 17, status: 'ACTIVE' },
      { id: 'nba_mcbride', name: 'Miles McBride', pos: 'PG', eligiblePositions: ['PG', 'SG', 'G', 'UTIL'], team: 'NYK', opp: 'ATL', gameId: 'ATL_NYK', salaryDK: 4100, salaryFD: 4500, projHouse: 20.9, projMarket: 21.2, projSharp: 21.9, projCustom: null, ownership: 10.6, stdDev: 6.7, usage: 16, status: 'ACTIVE' },
      { id: 'nba_okongwu', name: 'Onyeka Okongwu', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'ATL', opp: 'NYK', gameId: 'ATL_NYK', salaryDK: 4500, salaryFD: 4900, projHouse: 23.2, projMarket: 23.6, projSharp: 24.1, projCustom: null, ownership: 12.8, stdDev: 6.9, usage: 17, status: 'ACTIVE' },
    ],
    newsShocks: [
      {
        id: 'ad_out_nba',
        title: 'BREAKING: Anthony Davis (LAL) Ruled OUT — 10:00 PM Late Wave',
        description: 'Classic NBA late-swap nuke! Jaxson Hayes starts at $3.6K (+13.8 proj, +38% live own), LeBron usage surges (+6.4 proj), and Rui Hachimura gets 34 mins (+5.2 proj).',
        wave: 'LATE',
        outPlayerId: 'nba_ad',
        beneficiaries: [
          { playerId: 'nba_hayes', projDelta: 13.8, ownDelta: 38.0, usageDelta: 8, note: 'Starting C at $3.6K stone punt' },
          { playerId: 'nba_lebron', projDelta: 6.4, ownDelta: 17.5, usageDelta: 6, note: '+6% usage & rebound share' },
          { playerId: 'nba_rui', projDelta: 5.2, ownDelta: 15.0, usageDelta: 5, note: 'Expanded frontcourt minutes' },
          { playerId: 'nba_reaves', projDelta: 3.6, ownDelta: 9.2, usageDelta: 4, note: 'Secondary ball-handling bump' },
        ],
      },
    ],
  },

  MLB: {
    sport: 'MLB',
    label: 'MLB Main Slate',
    subtitle: '6-Game Evening Slate • Coors Field Active • Full 5-Man Stack Correlation',
    games: [
      { gameId: 'LAD_COL', away: 'LAD', home: 'COL', vegasTotal: 11.5, spread: -1.5, startTime: '8:40 PM ET', wave: 'LATE', locked: false, venueNote: 'Coors Field • 11.5 O/U' },
      { gameId: 'NYY_BOS', away: 'NYY', home: 'BOS', vegasTotal: 9.5, spread: -1.0, startTime: '7:10 PM ET', wave: 'EARLY', locked: false, venueNote: 'Fenway Park • Wind out 11 mph' },
      { gameId: 'ATL_PHI', away: 'ATL', home: 'PHI', vegasTotal: 8.0, spread: -1.5, startTime: '7:05 PM ET', wave: 'EARLY', locked: false },
      { gameId: 'HOU_TEX', away: 'HOU', home: 'TEX', vegasTotal: 8.5, spread: -1.0, startTime: '8:05 PM ET', wave: 'MID', locked: false, venueNote: 'Dome' },
      { gameId: 'SD_ARI', away: 'SD', home: 'ARI', vegasTotal: 9.0, spread: -1.0, startTime: '9:40 PM ET', wave: 'LATE', locked: false },
      { gameId: 'BAL_TB', away: 'BAL', home: 'TB', vegasTotal: 8.0, spread: -1.5, startTime: '7:10 PM ET', wave: 'EARLY', locked: false },
    ],
    players: [
      // Pitchers
      { id: 'mlb_wheeler', name: 'Zack Wheeler', pos: 'P', eligiblePositions: ['P'], team: 'PHI', opp: 'ATL', gameId: 'ATL_PHI', salaryDK: 10200, salaryFD: 10800, projHouse: 22.8, projMarket: 23.1, projSharp: 23.5, projCustom: null, ownership: 31.4, stdDev: 9.2, usage: 30, status: 'ACTIVE' },
      { id: 'mlb_sale', name: 'Chris Sale', pos: 'P', eligiblePositions: ['P'], team: 'ATL', opp: 'PHI', gameId: 'ATL_PHI', salaryDK: 9800, salaryFD: 10400, projHouse: 21.9, projMarket: 21.5, projSharp: 22.7, projCustom: null, ownership: 26.8, stdDev: 9.5, usage: 31, status: 'ACTIVE' },
      { id: 'mlb_burnes', name: 'Corbin Burnes', pos: 'P', eligiblePositions: ['P'], team: 'BAL', opp: 'TB', gameId: 'BAL_TB', salaryDK: 9400, salaryFD: 10000, projHouse: 21.2, projMarket: 21.6, projSharp: 21.9, projCustom: null, ownership: 28.5, stdDev: 8.8, usage: 29, status: 'ACTIVE' },
      { id: 'mlb_cease', name: 'Dylan Cease', pos: 'P', eligiblePositions: ['P'], team: 'SD', opp: 'ARI', gameId: 'SD_ARI', salaryDK: 8900, salaryFD: 9500, projHouse: 19.6, projMarket: 19.2, projSharp: 20.8, projCustom: null, ownership: 19.2, stdDev: 10.1, usage: 30, status: 'ACTIVE' },
      { id: 'mlb_valdez', name: 'Framber Valdez', pos: 'P', eligiblePositions: ['P'], team: 'HOU', opp: 'TEX', gameId: 'HOU_TEX', salaryDK: 8500, salaryFD: 9100, projHouse: 18.8, projMarket: 19.1, projSharp: 19.3, projCustom: null, ownership: 17.6, stdDev: 8.5, usage: 27, status: 'ACTIVE' },
      { id: 'mlb_cole', name: 'Gerrit Cole', pos: 'P', eligiblePositions: ['P'], team: 'NYY', opp: 'BOS', gameId: 'NYY_BOS', salaryDK: 8300, salaryFD: 9000, projHouse: 17.9, projMarket: 17.4, projSharp: 18.9, projCustom: null, ownership: 13.4, stdDev: 9.4, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_gallen', name: 'Zac Gallen', pos: 'P', eligiblePositions: ['P'], team: 'ARI', opp: 'SD', gameId: 'SD_ARI', salaryDK: 8000, salaryFD: 8600, projHouse: 17.2, projMarket: 17.5, projSharp: 17.8, projCustom: null, ownership: 12.1, stdDev: 8.7, usage: 26, status: 'ACTIVE' },
      { id: 'mlb_baz', name: 'Shane Baz', pos: 'P', eligiblePositions: ['P'], team: 'TB', opp: 'BAL', gameId: 'BAL_TB', salaryDK: 7200, salaryFD: 7800, projHouse: 15.8, projMarket: 15.4, projSharp: 16.9, projCustom: null, ownership: 14.2, stdDev: 8.9, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_eovaldi', name: 'Nathan Eovaldi', pos: 'P', eligiblePositions: ['P'], team: 'TEX', opp: 'HOU', gameId: 'HOU_TEX', salaryDK: 7500, salaryFD: 8200, projHouse: 16.4, projMarket: 16.7, projSharp: 16.9, projCustom: null, ownership: 11.8, stdDev: 8.4, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_bello', name: 'Brayan Bello', pos: 'P', eligiblePositions: ['P'], team: 'BOS', opp: 'NYY', gameId: 'NYY_BOS', salaryDK: 6600, salaryFD: 7200, projHouse: 13.6, projMarket: 13.2, projSharp: 14.5, projCustom: null, ownership: 6.4, stdDev: 8.6, usage: 22, status: 'ACTIVE' },

      // LAD (Coors)
      { id: 'mlb_ohtani', name: 'Shohei Ohtani', pos: 'OF', eligiblePositions: ['OF', '1B'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 6600, salaryFD: 4900, projHouse: 14.2, projMarket: 14.6, projSharp: 15.1, projCustom: null, ownership: 29.4, stdDev: 9.8, usage: 34, status: 'ACTIVE' },
      { id: 'mlb_betts', name: 'Mookie Betts', pos: 'SS', eligiblePositions: ['SS', 'OF'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 6200, salaryFD: 4600, projHouse: 13.1, projMarket: 13.4, projSharp: 13.7, projCustom: null, ownership: 25.1, stdDev: 8.9, usage: 30, status: 'ACTIVE' },
      { id: 'mlb_freeman', name: 'Freddie Freeman', pos: '1B', eligiblePositions: ['1B'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 5900, salaryFD: 4400, projHouse: 12.6, projMarket: 12.9, projSharp: 13.0, projCustom: null, ownership: 23.8, stdDev: 8.6, usage: 29, status: 'ACTIVE' },
      { id: 'mlb_teoscar', name: 'Teoscar Hernandez', pos: 'OF', eligiblePositions: ['OF'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 5500, salaryFD: 4100, projHouse: 11.8, projMarket: 12.0, projSharp: 12.6, projCustom: null, ownership: 19.6, stdDev: 8.8, usage: 26, status: 'ACTIVE' },
      { id: 'mlb_smith', name: 'Will Smith', pos: 'C', eligiblePositions: ['C'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 5200, salaryFD: 3800, projHouse: 11.2, projMarket: 11.5, projSharp: 11.8, projCustom: null, ownership: 21.2, stdDev: 8.1, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_muncy', name: 'Max Muncy', pos: '3B', eligiblePositions: ['3B'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 5000, salaryFD: 3700, projHouse: 10.9, projMarket: 11.1, projSharp: 11.7, projCustom: null, ownership: 17.5, stdDev: 8.5, usage: 24, status: 'ACTIVE' },
      { id: 'mlb_edman', name: 'Tommy Edman', pos: '2B', eligiblePositions: ['2B', 'SS', 'OF'], team: 'LAD', opp: 'COL', gameId: 'LAD_COL', salaryDK: 4400, salaryFD: 3300, projHouse: 9.8, projMarket: 10.0, projSharp: 10.4, projCustom: null, ownership: 15.8, stdDev: 7.6, usage: 21, status: 'ACTIVE' },

      // COL (Coors bring-back)
      { id: 'mlb_tovar', name: 'Ezequiel Tovar', pos: 'SS', eligiblePositions: ['SS'], team: 'COL', opp: 'LAD', gameId: 'LAD_COL', salaryDK: 4700, salaryFD: 3400, projHouse: 10.4, projMarket: 10.2, projSharp: 11.1, projCustom: null, ownership: 11.4, stdDev: 8.0, usage: 24, status: 'ACTIVE' },
      { id: 'mlb_doyle', name: 'Brenton Doyle', pos: 'OF', eligiblePositions: ['OF'], team: 'COL', opp: 'LAD', gameId: 'LAD_COL', salaryDK: 4800, salaryFD: 3500, projHouse: 10.6, projMarket: 10.5, projSharp: 11.4, projCustom: null, ownership: 12.2, stdDev: 8.4, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_mcmahon', name: 'Ryan McMahon', pos: '3B', eligiblePositions: ['3B'], team: 'COL', opp: 'LAD', gameId: 'LAD_COL', salaryDK: 4300, salaryFD: 3200, projHouse: 9.7, projMarket: 9.6, projSharp: 10.3, projCustom: null, ownership: 9.8, stdDev: 7.9, usage: 23, status: 'ACTIVE' },
      { id: 'mlb_toglia', name: 'Michael Toglia', pos: '1B', eligiblePositions: ['1B', 'OF'], team: 'COL', opp: 'LAD', gameId: 'LAD_COL', salaryDK: 4000, salaryFD: 3000, projHouse: 9.3, projMarket: 9.1, projSharp: 10.2, projCustom: null, ownership: 8.6, stdDev: 8.3, usage: 22, status: 'ACTIVE' },

      // NYY
      { id: 'mlb_judge', name: 'Aaron Judge', pos: 'OF', eligiblePositions: ['OF'], team: 'NYY', opp: 'BOS', gameId: 'NYY_BOS', salaryDK: 6400, salaryFD: 4800, projHouse: 13.4, projMarket: 13.1, projSharp: 14.3, projCustom: null, ownership: 18.9, stdDev: 9.9, usage: 33, status: 'ACTIVE' },
      { id: 'mlb_soto', name: 'Juan Soto', pos: 'OF', eligiblePositions: ['OF'], team: 'NYY', opp: 'BOS', gameId: 'NYY_BOS', salaryDK: 6000, salaryFD: 4500, projHouse: 12.2, projMarket: 12.0, projSharp: 12.9, projCustom: null, ownership: 16.4, stdDev: 8.7, usage: 30, status: 'ACTIVE' },
      { id: 'mlb_chisholm', name: 'Jazz Chisholm Jr.', pos: '3B', eligiblePositions: ['3B', 'OF'], team: 'NYY', opp: 'BOS', gameId: 'NYY_BOS', salaryDK: 4900, salaryFD: 3600, projHouse: 10.3, projMarket: 10.1, projSharp: 11.2, projCustom: null, ownership: 11.8, stdDev: 8.4, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_wells', name: 'Austin Wells', pos: 'C', eligiblePositions: ['C'], team: 'NYY', opp: 'BOS', gameId: 'NYY_BOS', salaryDK: 4100, salaryFD: 3100, projHouse: 8.9, projMarket: 8.7, projSharp: 9.5, projCustom: null, ownership: 9.4, stdDev: 7.5, usage: 21, status: 'ACTIVE' },
      { id: 'mlb_torres', name: 'Gleyber Torres', pos: '2B', eligiblePositions: ['2B'], team: 'NYY', opp: 'BOS', gameId: 'NYY_BOS', salaryDK: 4200, salaryFD: 3100, projHouse: 9.2, projMarket: 9.0, projSharp: 9.7, projCustom: null, ownership: 10.2, stdDev: 7.4, usage: 22, status: 'ACTIVE' },

      // BOS
      { id: 'mlb_devers', name: 'Rafael Devers', pos: '3B', eligiblePositions: ['3B'], team: 'BOS', opp: 'NYY', gameId: 'NYY_BOS', salaryDK: 5600, salaryFD: 4100, projHouse: 11.1, projMarket: 10.8, projSharp: 12.0, projCustom: null, ownership: 10.5, stdDev: 8.6, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_duran', name: 'Jarren Duran', pos: 'OF', eligiblePositions: ['OF'], team: 'BOS', opp: 'NYY', gameId: 'NYY_BOS', salaryDK: 5400, salaryFD: 4000, projHouse: 11.2, projMarket: 11.0, projSharp: 11.9, projCustom: null, ownership: 11.6, stdDev: 8.5, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_casas', name: 'Triston Casas', pos: '1B', eligiblePositions: ['1B'], team: 'BOS', opp: 'NYY', gameId: 'NYY_BOS', salaryDK: 4400, salaryFD: 3200, projHouse: 9.4, projMarket: 9.2, projSharp: 10.2, projCustom: null, ownership: 8.2, stdDev: 8.1, usage: 24, status: 'ACTIVE' },

      // SD & ARI
      { id: 'mlb_tatis', name: 'Fernando Tatis Jr.', pos: 'OF', eligiblePositions: ['OF'], team: 'SD', opp: 'ARI', gameId: 'SD_ARI', salaryDK: 5700, salaryFD: 4200, projHouse: 11.6, projMarket: 11.4, projSharp: 12.5, projCustom: null, ownership: 12.4, stdDev: 8.9, usage: 29, status: 'ACTIVE' },
      { id: 'mlb_machado', name: 'Manny Machado', pos: '3B', eligiblePositions: ['3B'], team: 'SD', opp: 'ARI', gameId: 'SD_ARI', salaryDK: 5200, salaryFD: 3800, projHouse: 10.4, projMarket: 10.2, projSharp: 11.1, projCustom: null, ownership: 9.6, stdDev: 8.2, usage: 27, status: 'ACTIVE' },
      { id: 'mlb_merrill', name: 'Jackson Merrill', pos: 'OF', eligiblePositions: ['OF'], team: 'SD', opp: 'ARI', gameId: 'SD_ARI', salaryDK: 4700, salaryFD: 3500, projHouse: 9.9, projMarket: 9.8, projSharp: 10.6, projCustom: null, ownership: 9.1, stdDev: 7.9, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_bogaerts', name: 'Xander Bogaerts', pos: '2B', eligiblePositions: ['2B', 'SS'], team: 'SD', opp: 'ARI', gameId: 'SD_ARI', salaryDK: 4100, salaryFD: 3000, projHouse: 8.9, projMarket: 8.7, projSharp: 9.5, projCustom: null, ownership: 7.8, stdDev: 7.3, usage: 22, status: 'ACTIVE' },
      { id: 'mlb_marte', name: 'Ketel Marte', pos: '2B', eligiblePositions: ['2B'], team: 'ARI', opp: 'SD', gameId: 'SD_ARI', salaryDK: 5500, salaryFD: 4100, projHouse: 11.3, projMarket: 11.1, projSharp: 12.1, projCustom: null, ownership: 13.8, stdDev: 8.5, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_carroll', name: 'Corbin Carroll', pos: 'OF', eligiblePositions: ['OF'], team: 'ARI', opp: 'SD', gameId: 'SD_ARI', salaryDK: 5300, salaryFD: 3900, projHouse: 10.9, projMarket: 10.7, projSharp: 11.8, projCustom: null, ownership: 11.9, stdDev: 8.6, usage: 27, status: 'ACTIVE' },
      { id: 'mlb_walker', name: 'Christian Walker', pos: '1B', eligiblePositions: ['1B'], team: 'ARI', opp: 'SD', gameId: 'SD_ARI', salaryDK: 4800, salaryFD: 3500, projHouse: 9.8, projMarket: 9.6, projSharp: 10.5, projCustom: null, ownership: 8.4, stdDev: 8.2, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_moreno', name: 'Gabriel Moreno', pos: 'C', eligiblePositions: ['C'], team: 'ARI', opp: 'SD', gameId: 'SD_ARI', salaryDK: 3600, salaryFD: 2800, projHouse: 7.9, projMarket: 7.8, projSharp: 8.5, projCustom: null, ownership: 6.2, stdDev: 6.8, usage: 19, status: 'ACTIVE' },

      // HOU & TEX & BAL
      { id: 'mlb_yordan', name: 'Yordan Alvarez', pos: 'OF', eligiblePositions: ['OF'], team: 'HOU', opp: 'TEX', gameId: 'HOU_TEX', salaryDK: 5800, salaryFD: 4300, projHouse: 11.9, projMarket: 11.7, projSharp: 12.8, projCustom: null, ownership: 13.1, stdDev: 9.1, usage: 30, status: 'ACTIVE' },
      { id: 'mlb_altuve', name: 'Jose Altuve', pos: '2B', eligiblePositions: ['2B'], team: 'HOU', opp: 'TEX', gameId: 'HOU_TEX', salaryDK: 5100, salaryFD: 3700, projHouse: 10.4, projMarket: 10.2, projSharp: 10.9, projCustom: null, ownership: 10.4, stdDev: 7.9, usage: 26, status: 'ACTIVE' },
      { id: 'mlb_tucker', name: 'Kyle Tucker', pos: 'OF', eligiblePositions: ['OF'], team: 'HOU', opp: 'TEX', gameId: 'HOU_TEX', salaryDK: 5600, salaryFD: 4100, projHouse: 11.5, projMarket: 11.4, projSharp: 12.3, projCustom: null, ownership: 11.2, stdDev: 8.6, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_seager', name: 'Corey Seager', pos: 'SS', eligiblePositions: ['SS'], team: 'TEX', opp: 'HOU', gameId: 'HOU_TEX', salaryDK: 5400, salaryFD: 4000, projHouse: 10.8, projMarket: 10.5, projSharp: 11.6, projCustom: null, ownership: 9.5, stdDev: 8.4, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_gunnar', name: 'Gunnar Henderson', pos: 'SS', eligiblePositions: ['SS'], team: 'BAL', opp: 'TB', gameId: 'BAL_TB', salaryDK: 5900, salaryFD: 4300, projHouse: 11.7, projMarket: 11.5, projSharp: 12.5, projCustom: null, ownership: 12.8, stdDev: 8.8, usage: 29, status: 'ACTIVE' },
      { id: 'mlb_adley', name: 'Adley Rutschman', pos: 'C', eligiblePositions: ['C'], team: 'BAL', opp: 'TB', gameId: 'BAL_TB', salaryDK: 4500, salaryFD: 3300, projHouse: 9.2, projMarket: 9.0, projSharp: 9.7, projCustom: null, ownership: 9.6, stdDev: 7.4, usage: 23, status: 'ACTIVE' },
      { id: 'mlb_santander', name: 'Anthony Santander', pos: 'OF', eligiblePositions: ['OF'], team: 'BAL', opp: 'TB', gameId: 'BAL_TB', salaryDK: 4900, salaryFD: 3600, projHouse: 10.1, projMarket: 9.9, projSharp: 10.9, projCustom: null, ownership: 8.9, stdDev: 8.4, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_harper', name: 'Bryce Harper', pos: '1B', eligiblePositions: ['1B'], team: 'PHI', opp: 'ATL', gameId: 'ATL_PHI', salaryDK: 5700, salaryFD: 4200, projHouse: 11.0, projMarket: 10.8, projSharp: 11.9, projCustom: null, ownership: 8.8, stdDev: 8.7, usage: 28, status: 'ACTIVE' },
      { id: 'mlb_turner', name: 'Trea Turner', pos: 'SS', eligiblePositions: ['SS'], team: 'PHI', opp: 'ATL', gameId: 'ATL_PHI', salaryDK: 5300, salaryFD: 3900, projHouse: 10.3, projMarket: 10.1, projSharp: 11.1, projCustom: null, ownership: 8.1, stdDev: 8.2, usage: 26, status: 'ACTIVE' },
      { id: 'mlb_schwarber', name: 'Kyle Schwarber', pos: 'OF', eligiblePositions: ['OF'], team: 'PHI', opp: 'ATL', gameId: 'ATL_PHI', salaryDK: 5100, salaryFD: 3800, projHouse: 10.2, projMarket: 10.0, projSharp: 11.3, projCustom: null, ownership: 9.2, stdDev: 9.1, usage: 26, status: 'ACTIVE' },
      { id: 'mlb_olson', name: 'Matt Olson', pos: '1B', eligiblePositions: ['1B'], team: 'ATL', opp: 'PHI', gameId: 'ATL_PHI', salaryDK: 4900, salaryFD: 3600, projHouse: 9.6, projMarket: 9.4, projSharp: 10.4, projCustom: null, ownership: 7.4, stdDev: 8.5, usage: 25, status: 'ACTIVE' },
      { id: 'mlb_diaz', name: 'Yainer Diaz', pos: 'C', eligiblePositions: ['C', '1B'], team: 'HOU', opp: 'TEX', gameId: 'HOU_TEX', salaryDK: 4200, salaryFD: 3100, projHouse: 8.8, projMarket: 8.7, projSharp: 9.4, projCustom: null, ownership: 7.6, stdDev: 7.4, usage: 22, status: 'ACTIVE' },
      { id: 'mlb_paredes', name: 'Isaac Paredes', pos: '3B', eligiblePositions: ['3B', '1B'], team: 'TB', opp: 'BAL', gameId: 'BAL_TB', salaryDK: 4000, salaryFD: 2900, projHouse: 8.3, projMarket: 8.1, projSharp: 8.9, projCustom: null, ownership: 5.8, stdDev: 7.5, usage: 22, status: 'ACTIVE' },
      { id: 'mlb_lowe', name: 'Brandon Lowe', pos: '2B', eligiblePositions: ['2B'], team: 'TB', opp: 'BAL', gameId: 'BAL_TB', salaryDK: 3900, salaryFD: 2900, projHouse: 8.4, projMarket: 8.2, projSharp: 9.2, projCustom: null, ownership: 6.1, stdDev: 7.8, usage: 22, status: 'ACTIVE' },
    ],
    newsShocks: [
      {
        id: 'coors_rain',
        title: 'WEATHER ALERT: Coors Field Wind Blowing OUT 18 mph (Late Wave)',
        description: 'Late weather shift at Coors Field boosts LAD/COL power bats (+1.8 proj) while ownership surges on Dodgers.',
        wave: 'LATE',
        outPlayerId: 'mlb_bello',
        beneficiaries: [
          { playerId: 'mlb_ohtani', projDelta: 2.1, ownDelta: 7.5, usageDelta: 2, note: '18 mph wind out at Coors' },
          { playerId: 'mlb_doyle', projDelta: 1.9, ownDelta: 5.0, usageDelta: 2, note: 'Low-owned Coors bring-back surge' },
          { playerId: 'mlb_toglia', projDelta: 1.8, ownDelta: 4.5, usageDelta: 2, note: 'Coors power ceiling boost' },
        ],
      },
    ],
  },

  NHL: {
    sport: 'NHL',
    label: 'NHL Monday 4-Game Slate (Dec 21)',
    subtitle: 'WSH@TOR • FLA@STL • UTA@VAN • CAR@VGK • Power-Play Line Correlation',
    games: [
      { gameId: 'WSH_TOR', away: 'WSH', home: 'TOR', vegasTotal: 6.0, spread: -1.5, startTime: '7:00 PM ET', wave: 'EARLY', locked: false, venueNote: 'Scotiabank Arena' },
      { gameId: 'FLA_STL', away: 'FLA', home: 'STL', vegasTotal: 6.5, spread: 1.5, startTime: '8:00 PM ET', wave: 'MID', locked: false, venueNote: 'Panthers -205 road fav' },
      { gameId: 'UTA_VAN', away: 'UTA', home: 'VAN', vegasTotal: 6.5, spread: 1.5, startTime: '9:00 PM ET', wave: 'LATE', locked: false, venueNote: 'Utah -295 mismatch' },
      { gameId: 'CAR_VGK', away: 'CAR', home: 'VGK', vegasTotal: 6.0, spread: -1.5, startTime: '10:00 PM ET', wave: 'LATE', locked: false, venueNote: 'T-Mobile Arena' },
    ],
    players: [
      // Centers
      { id: 'nhl_matthews', name: 'Auston Matthews', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 8600, salaryFD: 9000, projHouse: 17.8, projMarket: 18.1, projSharp: 18.6, projCustom: null, ownership: 26.4, stdDev: 7.4, usage: 32, status: 'ACTIVE' },
      { id: 'nhl_eichel', name: 'Jack Eichel', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'VGK', opp: 'CAR', gameId: 'CAR_VGK', salaryDK: 7800, salaryFD: 8200, projHouse: 15.9, projMarket: 16.2, projSharp: 16.8, projCustom: null, ownership: 18.2, stdDev: 6.8, usage: 30, status: 'ACTIVE' },
      { id: 'nhl_barkov', name: 'Aleksander Barkov', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 7200, salaryFD: 7700, projHouse: 15.2, projMarket: 15.5, projSharp: 15.9, projCustom: null, ownership: 19.6, stdDev: 6.4, usage: 28, status: 'ACTIVE' },
      { id: 'nhl_aho', name: 'Sebastian Aho', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'CAR', opp: 'VGK', gameId: 'CAR_VGK', salaryDK: 6900, salaryFD: 7400, projHouse: 14.5, projMarket: 14.2, projSharp: 15.1, projCustom: null, ownership: 14.5, stdDev: 6.3, usage: 27, status: 'ACTIVE' },
      { id: 'nhl_cooley', name: 'Logan Cooley', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 5900, salaryFD: 6400, projHouse: 13.8, projMarket: 14.1, projSharp: 14.6, projCustom: null, ownership: 21.8, stdDev: 6.1, usage: 26, status: 'ACTIVE' },
      { id: 'nhl_strome', name: 'Dylan Strome', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'WSH', opp: 'TOR', gameId: 'WSH_TOR', salaryDK: 5600, salaryFD: 6100, projHouse: 12.6, projMarket: 12.9, projSharp: 13.2, projCustom: null, ownership: 13.4, stdDev: 5.8, usage: 24, status: 'ACTIVE' },
      { id: 'nhl_thomas', name: 'Robert Thomas', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'STL', opp: 'FLA', gameId: 'FLA_STL', salaryDK: 5300, salaryFD: 5800, projHouse: 11.4, projMarket: 11.2, projSharp: 12.0, projCustom: null, ownership: 9.2, stdDev: 5.5, usage: 23, status: 'ACTIVE' },
      { id: 'nhl_bennett', name: 'Sam Bennett', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 4700, salaryFD: 5200, projHouse: 10.9, projMarket: 11.1, projSharp: 11.6, projCustom: null, ownership: 11.5, stdDev: 5.6, usage: 21, status: 'ACTIVE' },
      { id: 'nhl_hayton', name: 'Barrett Hayton', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 3900, salaryFD: 4500, projHouse: 9.8, projMarket: 10.1, projSharp: 10.6, projCustom: null, ownership: 12.4, stdDev: 5.1, usage: 19, status: 'ACTIVE' },
      { id: 'nhl_tavares', name: 'John Tavares', pos: 'C', eligiblePositions: ['C', 'UTIL'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 5800, salaryFD: 6300, projHouse: 12.9, projMarket: 12.6, projSharp: 13.4, projCustom: null, ownership: 12.1, stdDev: 5.9, usage: 25, status: 'ACTIVE' },

      // Wingers
      { id: 'nhl_keller', name: 'Clayton Keller', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 7600, salaryFD: 8100, projHouse: 16.4, projMarket: 16.8, projSharp: 17.2, projCustom: null, ownership: 27.5, stdDev: 6.9, usage: 30, status: 'ACTIVE' },
      { id: 'nhl_reinhart', name: 'Sam Reinhart', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 7500, salaryFD: 8000, projHouse: 16.1, projMarket: 16.4, projSharp: 16.9, projCustom: null, ownership: 23.1, stdDev: 6.7, usage: 29, status: 'ACTIVE' },
      { id: 'nhl_nylander', name: 'William Nylander', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 7700, salaryFD: 8200, projHouse: 16.2, projMarket: 15.9, projSharp: 16.8, projCustom: null, ownership: 20.4, stdDev: 6.9, usage: 29, status: 'ACTIVE' },
      { id: 'nhl_tkachuk', name: 'Matthew Tkachuk', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 7300, salaryFD: 7800, projHouse: 15.5, projMarket: 15.8, projSharp: 16.2, projCustom: null, ownership: 19.8, stdDev: 6.6, usage: 28, status: 'ACTIVE' },
      { id: 'nhl_ovechkin', name: 'Alex Ovechkin', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'WSH', opp: 'TOR', gameId: 'WSH_TOR', salaryDK: 7100, salaryFD: 7600, projHouse: 15.0, projMarket: 14.8, projSharp: 15.7, projCustom: null, ownership: 16.5, stdDev: 7.1, usage: 29, status: 'ACTIVE' },
      { id: 'nhl_marner', name: 'Mitch Marner', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 6800, salaryFD: 7300, projHouse: 14.6, projMarket: 14.9, projSharp: 15.1, projCustom: null, ownership: 18.0, stdDev: 6.2, usage: 27, status: 'ACTIVE' },
      { id: 'nhl_guenther', name: 'Dylan Guenther', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 6200, salaryFD: 6700, projHouse: 14.4, projMarket: 14.8, projSharp: 15.3, projCustom: null, ownership: 22.6, stdDev: 6.4, usage: 27, status: 'ACTIVE' },
      { id: 'nhl_stone', name: 'Mark Stone', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'VGK', opp: 'CAR', gameId: 'CAR_VGK', salaryDK: 6300, salaryFD: 6800, projHouse: 13.7, projMarket: 13.9, projSharp: 14.2, projCustom: null, ownership: 15.1, stdDev: 6.0, usage: 26, status: 'ACTIVE' },
      { id: 'nhl_jarvis', name: 'Seth Jarvis', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'CAR', opp: 'VGK', gameId: 'CAR_VGK', salaryDK: 5800, salaryFD: 6300, projHouse: 13.1, projMarket: 12.9, projSharp: 13.7, projCustom: null, ownership: 13.2, stdDev: 5.9, usage: 25, status: 'ACTIVE' },
      { id: 'nhl_verhaeghe', name: 'Carter Verhaeghe', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 5600, salaryFD: 6100, projHouse: 12.8, projMarket: 13.0, projSharp: 13.5, projCustom: null, ownership: 14.8, stdDev: 6.1, usage: 24, status: 'ACTIVE' },
      { id: 'nhl_schmaltz', name: 'Nick Schmaltz', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 4900, salaryFD: 5400, projHouse: 11.9, projMarket: 12.2, projSharp: 12.6, projCustom: null, ownership: 16.2, stdDev: 5.5, usage: 22, status: 'ACTIVE' },
      { id: 'nhl_knies', name: 'Matthew Knies', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 4500, salaryFD: 5000, projHouse: 10.7, projMarket: 10.9, projSharp: 11.3, projCustom: null, ownership: 11.9, stdDev: 5.3, usage: 20, status: 'ACTIVE' },
      { id: 'nhl_dorofeyev', name: 'Pavel Dorofeyev', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'VGK', opp: 'CAR', gameId: 'CAR_VGK', salaryDK: 4100, salaryFD: 4700, projHouse: 10.1, projMarket: 10.3, projSharp: 10.9, projCustom: null, ownership: 10.4, stdDev: 5.2, usage: 19, status: 'ACTIVE' },
      { id: 'nhl_kyrou', name: 'Jordan Kyrou', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'STL', opp: 'FLA', gameId: 'FLA_STL', salaryDK: 5400, salaryFD: 5900, projHouse: 11.8, projMarket: 11.6, projSharp: 12.4, projCustom: null, ownership: 8.6, stdDev: 5.8, usage: 25, status: 'ACTIVE' },
      { id: 'nhl_garland', name: 'Conor Garland', pos: 'W', eligiblePositions: ['W', 'UTIL'], team: 'VAN', opp: 'UTA', gameId: 'UTA_VAN', salaryDK: 3800, salaryFD: 4400, projHouse: 9.2, projMarket: 9.0, projSharp: 9.8, projCustom: null, ownership: 6.4, stdDev: 4.9, usage: 20, status: 'ACTIVE' },

      // Defensemen
      { id: 'nhl_sergachev', name: 'Mikhail Sergachev', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 5800, salaryFD: 6200, projHouse: 13.4, projMarket: 13.7, projSharp: 14.1, projCustom: null, ownership: 22.8, stdDev: 5.7, usage: 24, status: 'ACTIVE' },
      { id: 'nhl_theodore', name: 'Shea Theodore', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'VGK', opp: 'CAR', gameId: 'CAR_VGK', salaryDK: 5700, salaryFD: 6100, projHouse: 12.8, projMarket: 13.0, projSharp: 13.4, projCustom: null, ownership: 16.5, stdDev: 5.5, usage: 23, status: 'ACTIVE' },
      { id: 'nhl_carlson', name: 'John Carlson', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'WSH', opp: 'TOR', gameId: 'WSH_TOR', salaryDK: 5900, salaryFD: 6300, projHouse: 12.9, projMarket: 12.7, projSharp: 13.3, projCustom: null, ownership: 15.2, stdDev: 5.6, usage: 24, status: 'ACTIVE' },
      { id: 'nhl_forsling', name: 'Gustav Forsling', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 4900, salaryFD: 5400, projHouse: 11.4, projMarket: 11.7, projSharp: 12.0, projCustom: null, ownership: 14.9, stdDev: 5.1, usage: 20, status: 'ACTIVE' },
      { id: 'nhl_rielly', name: 'Morgan Rielly', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 4800, salaryFD: 5300, projHouse: 11.2, projMarket: 11.4, projSharp: 11.8, projCustom: null, ownership: 14.1, stdDev: 5.2, usage: 21, status: 'ACTIVE' },
      { id: 'nhl_gostisbehere', name: 'Shayne Gostisbehere', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'CAR', opp: 'VGK', gameId: 'CAR_VGK', salaryDK: 4600, salaryFD: 5100, projHouse: 10.9, projMarket: 10.7, projSharp: 11.5, projCustom: null, ownership: 12.3, stdDev: 5.2, usage: 20, status: 'ACTIVE' },
      { id: 'nhl_kesselring', name: 'Michael Kesselring', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 3400, salaryFD: 4100, projHouse: 8.9, projMarket: 9.2, projSharp: 9.5, projCustom: null, ownership: 13.6, stdDev: 4.5, usage: 16, status: 'ACTIVE' },
      { id: 'nhl_ekblad', name: 'Aaron Ekblad', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 4200, salaryFD: 4700, projHouse: 9.8, projMarket: 10.0, projSharp: 10.3, projCustom: null, ownership: 10.8, stdDev: 4.8, usage: 18, status: 'ACTIVE' },
      { id: 'nhl_hronek', name: 'Filip Hronek', pos: 'D', eligiblePositions: ['D', 'UTIL'], team: 'VAN', opp: 'UTA', gameId: 'UTA_VAN', salaryDK: 3900, salaryFD: 4400, projHouse: 8.8, projMarket: 8.6, projSharp: 9.3, projCustom: null, ownership: 7.4, stdDev: 4.6, usage: 18, status: 'ACTIVE' },

      // Goalies
      { id: 'nhl_vejmelka', name: 'Karel Vejmelka', pos: 'G', eligiblePositions: ['G'], team: 'UTA', opp: 'VAN', gameId: 'UTA_VAN', salaryDK: 8300, salaryFD: 8500, projHouse: 18.6, projMarket: 19.0, projSharp: 19.2, projCustom: null, ownership: 31.4, stdDev: 7.8, usage: 30, status: 'ACTIVE', newsNote: 'Biggest favorite on slate (-295)' },
      { id: 'nhl_bobrovsky', name: 'Sergei Bobrovsky', pos: 'G', eligiblePositions: ['G'], team: 'FLA', opp: 'STL', gameId: 'FLA_STL', salaryDK: 8100, salaryFD: 8300, projHouse: 17.5, projMarket: 17.8, projSharp: 18.1, projCustom: null, ownership: 24.6, stdDev: 7.6, usage: 29, status: 'ACTIVE' },
      { id: 'nhl_woll', name: 'Joseph Woll', pos: 'G', eligiblePositions: ['G'], team: 'TOR', opp: 'WSH', gameId: 'WSH_TOR', salaryDK: 7800, salaryFD: 8000, projHouse: 16.2, projMarket: 16.5, projSharp: 16.9, projCustom: null, ownership: 18.2, stdDev: 7.5, usage: 28, status: 'ACTIVE' },
      { id: 'nhl_hill', name: 'Adin Hill', pos: 'G', eligiblePositions: ['G'], team: 'VGK', opp: 'CAR', gameId: 'CAR_VGK', salaryDK: 7500, salaryFD: 7800, projHouse: 15.6, projMarket: 15.4, projSharp: 16.2, projCustom: null, ownership: 14.1, stdDev: 7.7, usage: 27, status: 'ACTIVE' },
      { id: 'nhl_thompson', name: 'Logan Thompson', pos: 'G', eligiblePositions: ['G'], team: 'WSH', opp: 'TOR', gameId: 'WSH_TOR', salaryDK: 7200, salaryFD: 7500, projHouse: 14.2, projMarket: 14.0, projSharp: 14.9, projCustom: null, ownership: 8.8, stdDev: 7.8, usage: 26, status: 'ACTIVE' },
    ],
    newsShocks: [
      {
        id: 'uta_pp_bump',
        title: 'BREAKING: Utah Mammoth PP1 Stacking Alert (vs Vancouver)',
        description: 'Utah draws Vancouver (7-29-2) with backup goalie confirmed. Keller, Guenther & Cooley get huge scoring ceiling boosts (+2.4 proj).',
        wave: 'LATE',
        outPlayerId: 'nhl_hronek',
        beneficiaries: [
          { playerId: 'nhl_keller', projDelta: 2.4, ownDelta: 8.0, usageDelta: 3, note: 'PP1 quarterback vs backup G' },
          { playerId: 'nhl_guenther', projDelta: 2.2, ownDelta: 7.2, usageDelta: 3, note: 'Top trigger man on PP1' },
          { playerId: 'nhl_cooley', projDelta: 1.9, ownDelta: 6.0, usageDelta: 2, note: 'Centering top scoring line' },
        ],
      },
    ],
  },
};

export interface RosterConfig {
  salaryCap: number;
  slots: string[];
  captainSlot?: string;
}

export function getRosterConfig(sport: Sport, site: 'DK' | 'FD'): RosterConfig {
  if (sport === 'NFL') {
    return site === 'DK'
      ? { salaryCap: 50000, slots: ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'FLEX', 'DST'] }
      : { salaryCap: 60000, slots: ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'FLEX', 'DST'] };
  }
  if (sport === 'NFL_SD') {
    return site === 'DK'
      ? { salaryCap: 50000, slots: ['CPT', 'FLEX', 'FLEX', 'FLEX', 'FLEX', 'FLEX'], captainSlot: 'CPT' }
      : { salaryCap: 60000, slots: ['CPT', 'FLEX', 'FLEX', 'FLEX', 'FLEX', 'FLEX'], captainSlot: 'CPT' };
  }
  if (sport === 'NBA') {
    return site === 'DK'
      ? { salaryCap: 50000, slots: ['PG', 'SG', 'SF', 'PF', 'C', 'G', 'F', 'UTIL'] }
      : { salaryCap: 60000, slots: ['PG', 'PG', 'SG', 'SG', 'SF', 'SF', 'PF', 'PF', 'C'] };
  }
  if (sport === 'NHL') {
    return site === 'DK'
      ? { salaryCap: 50000, slots: ['C', 'C', 'W', 'W', 'W', 'D', 'D', 'G', 'UTIL'] }
      : { salaryCap: 55000, slots: ['C', 'C', 'W', 'W', 'W', 'W', 'D', 'D', 'G'] };
  }
  // MLB
  return site === 'DK'
    ? { salaryCap: 50000, slots: ['P', 'P', 'C', '1B', '2B', '3B', 'SS', 'OF', 'OF', 'OF'] }
    : { salaryCap: 35000, slots: ['P', 'C', '1B', '2B', '3B', 'SS', 'OF', 'OF', 'OF'] };
}
