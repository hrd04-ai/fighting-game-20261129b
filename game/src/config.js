// EMBER CLASH tuning: arena size, round rules, fighter bodies and move tables.
// Every reach, damage and recovery number the judge can read lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;

export const MAX_HP = 100;
export const MAX_METER = 100;
export const BOLT_COST = 25;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const INTRO_FRAMES = 110;
export const ROUND_END_FRAMES = 170;

export const GRAVITY = 2100;
export const JUMP_VELOCITY = -800;
export const CHIP_DAMAGE = 1;

// Move tables. Times are frames at 60 fps: startup before the hit can land,
// active while the hitbox is out, recover before the fighter can act again.
// Reach is pixels forward from the fighter's front edge.
export const BRIX_MOVES = {
  punch: { damage: 6, reach: 76, startup: 6, active: 6, recover: 11, push: 130, hitstop: 4, stun: 14 },
  kick: { damage: 10, reach: 108, startup: 11, active: 7, recover: 20, push: 220, hitstop: 6, stun: 20 },
  bolt: { damage: 8, speed: 540, startup: 16, recover: 24, push: 180, hitstop: 5, stun: 18 },
};

export const VESS_MOVES = {
  punch: { damage: 5, reach: 84, startup: 5, active: 6, recover: 10, push: 120, hitstop: 4, stun: 13 },
  kick: { damage: 9, reach: 128, startup: 12, active: 7, recover: 19, push: 200, hitstop: 6, stun: 19 },
  bolt: { damage: 8, speed: 580, startup: 15, recover: 23, push: 180, hitstop: 5, stun: 18 },
};

export const FIGHTER_DEFS = [
  {
    id: 'brix',
    name: 'BRIX',
    title: 'Ember Brawler',
    width: 92,
    height: 168,
    walkSpeed: 255,
    moves: BRIX_MOVES,
    colors: { main: '#ff7a2f', dark: '#4a3040', skin: '#f2b183', accent: '#ffd23f', bolt: '#ffb03a' },
  },
  {
    id: 'vess',
    name: 'VESS',
    title: 'Wind Duelist',
    width: 72,
    height: 196,
    walkSpeed: 305,
    moves: VESS_MOVES,
    colors: { main: '#2fd4c4', dark: '#2e4468', skin: '#e8c39e', accent: '#ffffff', bolt: '#7df2ff' },
  },
];

export function moveTotalFrames(move) {
  return move.startup + (move.active ?? 0) + move.recover;
}
