// EMBER CLASH entry point: owns the game state, round flow, fixed-step loop
// and wiring between input, fighters, CPU, audio and rendering.

import { FIGHTER_DEFS, INTRO_FRAMES, ROUND_END_FRAMES, ROUND_SECONDS, ROUNDS_TO_WIN } from './config.js';
import {
  applyStrike,
  createBolt,
  createFighter,
  resetFighterForRound,
  resolveMeleeHits,
  separateBodies,
  updateBolts,
  updateFighter,
} from './fighter.js';
import { clearPressEdges, installKeyboard, keyPressed, readPlayerOnePad, readPlayerTwoPad } from './input.js';
import { createCpuController, cpuPad } from './ai.js';
import {
  initAudio,
  isMuted,
  sfxBell,
  sfxBlock,
  sfxBoltHit,
  sfxBoltLaunch,
  sfxHit,
  sfxJump,
  sfxKO,
  sfxSelect,
  sfxWhiff,
  toggleMute,
} from './audio.js';
import {
  MENU_BUTTONS,
  createEmberField,
  drawCenterBanner,
  drawFightScene,
  drawMatchEnd,
  drawMenu,
  drawPauseOverlay,
  spawnDust,
  spawnHitSparks,
  updateEmbers,
  updateParticles,
} from './render.js';
import { setupShotScene } from './shots.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? '1') || 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function createGame() {
  return {
    phase: 'menu',
    mode: 'cpu',
    round: 1,
    timerFrames: ROUND_SECONDS * 60,
    fighters: [createFighter(FIGHTER_DEFS[0], 300, 1), createFighter(FIGHTER_DEFS[1], 980, -1)],
    bolts: [],
    particles: [],
    embers: createEmberField(46, Math.random),
    time: 0,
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
    cpu: createCpuController(),
  };
}

const game = shotName ? setupShotScene(shotName, shotSeed) : createGame();
if (!game.cpu) game.cpu = createCpuController();

function startRound() {
  resetFighterForRound(game.fighters[0], 380, 1);
  resetFighterForRound(game.fighters[1], 900, -1);
  game.bolts = [];
  game.particles = [];
  game.timerFrames = ROUND_SECONDS * 60;
  game.hitstop = 0;
  game.shake = 0;
  game.roundWinner = null;
  game.phase = 'intro';
  game.phaseTimer = INTRO_FRAMES;
  game.banner = { text: 'ROUND ' + game.round, sub: 'First to ' + ROUNDS_TO_WIN + ' rounds' };
}

function startMatch(mode) {
  game.mode = mode;
  game.fighters[0].roundsWon = 0;
  game.fighters[1].roundsWon = 0;
  game.fighters[0].meter = 0;
  game.fighters[1].meter = 0;
  game.round = 1;
  game.matchWinner = null;
  game.paused = false;
  startRound();
  sfxSelect();
}

function toMenu() {
  game.phase = 'menu';
  game.paused = false;
  game.banner = null;
  game.bolts = [];
  game.particles = [];
  resetFighterForRound(game.fighters[0], 300, 1);
  resetFighterForRound(game.fighters[1], 980, -1);
  game.fighters[0].roundsWon = 0;
  game.fighters[1].roundsWon = 0;
}

function endRound(winnerIndex, reason) {
  game.phase = 'roundEnd';
  game.phaseTimer = ROUND_END_FRAMES;
  game.roundWinner = winnerIndex;
  if (winnerIndex === null) {
    game.banner = { text: 'TIME UP', sub: 'Even health — round replayed' };
    sfxBell();
    return;
  }
  const winner = game.fighters[winnerIndex];
  const loser = game.fighters[1 - winnerIndex];
  winner.roundsWon += 1;
  if (reason === 'K.O.') {
    loser.state = 'down';
    loser.attack = null;
    game.banner = { text: 'K.O.', sub: winner.def.name + ' takes the round' };
    game.hitstop = 10;
    game.shake = 14;
    sfxKO();
  } else {
    game.banner = { text: 'TIME UP', sub: winner.def.name + ' wins on health' };
    sfxBell();
  }
  if (loser.state !== 'down') loser.state = 'idle';
  winner.state = 'win';
  winner.attack = null;
}

function fighterEvents() {
  return {
    onWhiff: () => sfxWhiff(),
    onJump: () => sfxJump(),
    onLand: (fighter) => spawnDust(game.particles, fighter.x, fighter.y, Math.random),
    onBoltSpawn: (fighter) => {
      const ownerIndex = game.fighters.indexOf(fighter);
      game.bolts.push(createBolt(fighter, ownerIndex));
      sfxBoltLaunch();
    },
  };
}

function handleStrike(result, hit) {
  const color = result.blocked ? '#aee6ff' : hit.attacker.def.colors.accent;
  spawnHitSparks(game.particles, hit.x, hit.y, color, result.blocked ? 8 : 15, Math.random);
  if (result.blocked) {
    sfxBlock();
  } else if (hit.kind === 'bolt') {
    sfxBoltHit();
  } else {
    sfxHit(hit.kind === 'kick');
  }
  game.hitstop = Math.max(game.hitstop, result.hitstop);
  if (!result.blocked) game.shake = Math.max(game.shake, hit.kind === 'punch' ? 5 : 9);
}

function stepFight() {
  const padOne = readPlayerOnePad();
  const padTwo = game.mode === 'cpu' ? cpuPad(game.cpu, game.fighters[1], game.fighters[0], game.frame) : readPlayerTwoPad();
  const events = fighterEvents();
  updateFighter(game.fighters[0], padOne, game.fighters[1], STEP, events);
  updateFighter(game.fighters[1], padTwo, game.fighters[0], STEP, events);
  separateBodies(game.fighters[0], game.fighters[1]);

  for (const hit of resolveMeleeHits(game.fighters)) {
    if (hit.defender.state === 'down') continue;
    handleStrike(applyStrike(hit.attacker, hit.defender, hit.move, hit.kind), hit);
  }
  for (const hit of updateBolts(game.bolts, game.fighters, STEP)) {
    if (hit.defender.state === 'down') continue;
    handleStrike(applyStrike(hit.attacker, hit.defender, hit.move, hit.kind), hit);
  }
  game.bolts = game.bolts.filter((bolt) => bolt.active);

  const [first, second] = game.fighters;
  if (first.hp <= 0 || second.hp <= 0) {
    endRound(first.hp <= 0 ? 1 : 0, 'K.O.');
    return;
  }
  game.timerFrames -= 1;
  if (game.timerFrames <= 0) {
    if (first.hp === second.hp) endRound(null, 'TIME UP');
    else endRound(first.hp > second.hp ? 0 : 1, 'TIME UP');
  }
}

function stepGame() {
  game.frame += 1;
  game.time += STEP;
  game.shake = Math.max(0, game.shake - STEP * 46);
  updateEmbers(game.embers, STEP, game.time);
  updateParticles(game.particles, STEP);

  if (game.phase === 'menu') {
    if (keyPressed('Digit1') || keyPressed('Numpad1')) startMatch('cpu');
    else if (keyPressed('Digit2') || keyPressed('Numpad2')) startMatch('versus');
    return;
  }

  if (game.phase === 'intro') {
    game.phaseTimer -= 1;
    if (game.phaseTimer === 42) {
      game.banner = { text: 'FIGHT!', sub: '' };
      sfxBell();
    }
    if (game.phaseTimer <= 0) {
      game.phase = 'fight';
      game.banner = null;
    }
    return;
  }

  if (game.phase === 'fight') {
    if (game.hitstop > 0) {
      game.hitstop -= 1;
      return;
    }
    stepFight();
    return;
  }

  if (game.phase === 'roundEnd') {
    game.phaseTimer -= 1;
    if (game.phaseTimer <= 0) {
      const [first, second] = game.fighters;
      if (first.roundsWon >= ROUNDS_TO_WIN || second.roundsWon >= ROUNDS_TO_WIN) {
        game.matchWinner = first.roundsWon >= ROUNDS_TO_WIN ? 0 : 1;
        game.phase = 'matchEnd';
        game.banner = null;
      } else {
        if (game.roundWinner !== null) game.round += 1;
        startRound();
      }
    }
    return;
  }

  if (game.phase === 'matchEnd') {
    if (keyPressed('Enter')) startMatch(game.mode);
    else if (keyPressed('Escape')) toMenu();
  }
}

function handleGlobalKeys() {
  if (keyPressed('KeyM')) {
    game.muted = toggleMute();
  }
  if (game.phase === 'fight' || game.phase === 'intro') {
    if (keyPressed('KeyP') || keyPressed('Escape')) game.paused = !game.paused;
  } else if (game.paused && (keyPressed('KeyP') || keyPressed('Escape'))) {
    game.paused = false;
  }
}

function drawFrame() {
  if (game.phase === 'menu') {
    drawMenu(ctx, game, game.hoverButton);
    return;
  }
  drawFightScene(ctx, game);
  if (game.phase === 'matchEnd') {
    drawMatchEnd(ctx, game);
  } else if (game.banner) {
    drawCenterBanner(ctx, game.banner.text, game.banner.sub);
  }
  if (game.paused) drawPauseOverlay(ctx);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function buttonAt(point) {
  return MENU_BUTTONS.find((b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) ?? null;
}

installKeyboard();
window.addEventListener('keydown', () => initAudio());
canvas.addEventListener('pointerdown', (event) => {
  initAudio();
  if (game.phase !== 'menu') return;
  const button = buttonAt(canvasPoint(event));
  if (button) startMatch(button.id);
});
canvas.addEventListener('pointermove', (event) => {
  game.hoverButton = game.phase === 'menu' ? (buttonAt(canvasPoint(event))?.id ?? null) : null;
});

window.__emberGame = game;
window.__game = {
  state: () => ({
    phase: game.phase,
    mode: game.mode,
    round: game.round,
    paused: game.paused,
    hp: game.fighters.map((f) => f.hp),
    meter: game.fighters.map((f) => Math.round(f.meter)),
    x: game.fighters.map((f) => Math.round(f.x)),
    states: game.fighters.map((f) => f.state),
    roundsWon: game.fighters.map((f) => f.roundsWon),
    activeBolts: game.bolts.filter((b) => b.active).length,
    timer: Math.max(0, Math.ceil(game.timerFrames / 60)),
  }),
};

if (shotName) {
  drawFrame();
  requestAnimationFrame(() => {
    drawFrame();
    window.__shotReady = true;
  });
} else {
  let lastTime = performance.now();
  let accumulator = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const elapsed = Math.min(0.25, (now - lastTime) / 1000);
    lastTime = now;
    handleGlobalKeys();
    if (!game.paused) {
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= STEP && steps < 5) {
        stepGame();
        accumulator -= STEP;
        steps += 1;
      }
      if (steps === 5) accumulator = 0;
    }
    clearPressEdges();
    drawFrame();
  }
  requestAnimationFrame(loop);
}
