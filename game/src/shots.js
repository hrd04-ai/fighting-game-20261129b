// Deterministic screenshot scenes for shots.json: ?shot=title|fight|bolt|ko.
// Each scene poses the real game state (fighters, bars, bolts, sparks) with a
// seeded random generator, so Playwright captures the same render every run.

import { FIGHTER_DEFS, GROUND_Y } from './config.js';
import { createBolt, createFighter } from './fighter.js';
import { createEmberField, spawnHitSparks, updateParticles } from './render.js';

export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function baseShotGame(seed) {
  const rng = seededRandom(seed);
  return {
    phase: 'fight',
    mode: 'cpu',
    round: 1,
    timerFrames: 60 * 60,
    fighters: [createFighter(FIGHTER_DEFS[0], 380, 1), createFighter(FIGHTER_DEFS[1], 900, -1)],
    bolts: [],
    particles: [],
    embers: createEmberField(46, rng),
    time: 1.35,
    frame: 0,
    paused: false,
    muted: false,
    hitstop: 0,
    shake: 0,
    banner: null,
    roundWinner: null,
    matchWinner: null,
    phaseTimer: 0,
    hoverButton: null,
    rng,
  };
}

function stepParticles(game, steps) {
  for (let i = 0; i < steps; i++) updateParticles(game.particles, 1 / 60);
}

export function setupShotScene(shotName, seed) {
  const game = baseShotGame(seed);
  const [brix, vess] = game.fighters;

  if (shotName === 'title') {
    game.phase = 'menu';
    brix.x = 300;
    vess.x = 980;
    return game;
  }

  if (shotName === 'fight') {
    game.round = 2;
    game.timerFrames = 42 * 60;
    brix.x = 520;
    brix.hp = 82;
    brix.ghostHp = 82;
    brix.meter = 38;
    brix.roundsWon = 1;
    brix.attack = { name: 'kick', frame: brix.def.moves.kick.startup + 3, hasHit: true, boltSpawned: false };
    brix.state = 'attack';
    vess.x = 668;
    vess.hp = 64;
    vess.ghostHp = 74;
    vess.meter = 22;
    vess.state = 'hurt';
    vess.hurtTimer = 10;
    vess.flashTimer = 4;
    spawnHitSparks(game.particles, 622, vess.y - 104, '#ffd23f', 16, game.rng);
    spawnHitSparks(game.particles, 622, vess.y - 104, '#ff7a2f', 8, game.rng);
    stepParticles(game, 5);
    return game;
  }

  if (shotName === 'bolt') {
    game.round = 1;
    game.timerFrames = 48 * 60;
    brix.x = 380;
    brix.hp = 100;
    brix.ghostHp = 100;
    brix.meter = 12;
    brix.attack = { name: 'bolt', frame: brix.def.moves.bolt.startup + 8, hasHit: false, boltSpawned: true };
    brix.state = 'attack';
    vess.x = 880;
    vess.hp = 88;
    vess.ghostHp = 88;
    vess.meter = 30;
    vess.blocking = true;
    const bolt = createBolt(brix, 0);
    bolt.x = 648;
    bolt.y = brix.y - brix.def.height * 0.68;
    bolt.trail = [
      { x: 560, y: bolt.y },
      { x: 588, y: bolt.y },
      { x: 612, y: bolt.y },
      { x: 632, y: bolt.y },
    ];
    game.bolts = [bolt];
    return game;
  }

  // Default: the K.O. finish.
  game.phase = 'roundEnd';
  game.round = 2;
  game.timerFrames = 17 * 60;
  brix.x = 540;
  brix.hp = 54;
  brix.ghostHp = 54;
  brix.meter = 46;
  brix.roundsWon = 2;
  brix.state = 'win';
  vess.x = 760;
  vess.hp = 0;
  vess.ghostHp = 18;
  vess.meter = 18;
  vess.state = 'down';
  vess.y = GROUND_Y;
  game.roundWinner = 0;
  game.banner = { text: 'K.O.', sub: 'BRIX takes the round' };
  spawnHitSparks(game.particles, 720, vess.y - 60, '#ffd23f', 12, game.rng);
  stepParticles(game, 7);
  return game;
}
