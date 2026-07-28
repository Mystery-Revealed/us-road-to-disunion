// games/index.js — registry of playable games. GameManager looks games up here.
// This repo ships one U.S. History Unit 6 game: Road to Disunion: Timeline Trials.

import usRoadToDisunion from './usRoadToDisunion.js';

export const GAMES = {
  [usRoadToDisunion.id]: usRoadToDisunion,
};

export function getGame(id) {
  return GAMES[id] || null;
}
