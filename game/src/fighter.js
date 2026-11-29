// Fighter state and combat resolution: bodies, moves, hitboxes, blocking,
// chip damage, meter, knockback and bolt projectiles. Rendering lives in
// render.js; this file only moves numbers.

import {
  ARENA_LEFT,
  ARENA_RIGHT,
  BOLT_COST,
  CHIP_DAMAGE,
  GRAVITY,
  GROUND_Y,
  JUMP_VELOCITY,
  MAX_HP,
  MAX_METER,
  moveTotalFrames,
} from './config.js';

export function createFighter(def, startX, facing) {
  return {
    def,
    x: startX,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: MAX_HP,
    ghostHp: MAX_HP,
    meter: 0,
    state: 'idle',
    stateTimer: 0,
    attack: null,
    hurtTimer: 0,
    blockstun: 0,
    flashTimer: 0,
    walkPhase: 0,
    roundsWon: 0,
    blocking: false,
    grounded: true,
  };
}

export function resetFighterForRound(fighter, startX, facing) {
  fighter.x = startX;
  fighter.y = GROUND_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = MAX_HP;
  fighter.ghostHp = MAX_HP;
  fighter.state = 'idle';
  fighter.stateTimer = 0;
  fighter.attack = null;
  fighter.hurtTimer = 0;
  fighter.blockstun = 0;
  fighter.flashTimer = 0;
  fighter.blocking = false;
  fighter.grounded = true;
}

export function fighterBodyRect(fighter) {
  const w = fighter.def.width;
  const h = fighter.def.height;
  return { x: fighter.x - w / 2, y: fighter.y - h, w, h };
}

export function fighterFrontX(fighter) {
  return fighter.x + fighter.facing * (fighter.def.width / 2);
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function attackHitRect(fighter) {
  if (!fighter.attack) return null;
  const move = fighter.def.moves[fighter.attack.name];
  if (!move || move.active === undefined) return null;
  const frame = fighter.attack.frame;
  if (frame < move.startup || frame >= move.startup + move.active) return null;
  const front = fighterFrontX(fighter);
  const reach = move.reach;
  const x = fighter.facing > 0 ? front : front - reach;
  const isKick = fighter.attack.name === 'kick';
  const y = fighter.y - fighter.def.height * (isKick ? 0.62 : 0.78);
  return { x, y: y - 18, w: reach, h: 36 };
}

export function canAct(fighter) {
  return fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'air';
}

export function startAttack(fighter, moveName, events) {
  const move = fighter.def.moves[moveName];
  if (!move) return false;
  if (moveName === 'bolt') {
    if (fighter.meter < BOLT_COST) return false;
    fighter.meter -= BOLT_COST;
  }
  fighter.attack = { name: moveName, frame: 0, hasHit: false, boltSpawned: false };
  fighter.state = 'attack';
  fighter.stateTimer = 0;
  if (moveName !== 'bolt') events.onWhiff?.(fighter);
  return true;
}

export function updateFighter(fighter, pad, opponent, dt, events) {
  fighter.flashTimer = Math.max(0, fighter.flashTimer - 1);
  fighter.ghostHp = Math.max(fighter.hp, fighter.ghostHp - dt * 28);

  if (fighter.state === 'down' || fighter.state === 'win') {
    fighter.vx = 0;
    return;
  }

  // Face the opponent while free on the ground.
  if (canAct(fighter) && fighter.grounded && opponent.state !== 'down') {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  fighter.blocking =
    fighter.grounded && pad.block && canAct(fighter) && fighter.blockstun <= 0;

  if (fighter.hurtTimer > 0) {
    fighter.hurtTimer -= 1;
    fighter.state = 'hurt';
    if (fighter.hurtTimer <= 0) fighter.state = 'idle';
  } else if (fighter.blockstun > 0) {
    fighter.blockstun -= 1;
    fighter.state = 'blockstun';
    if (fighter.blockstun <= 0) fighter.state = 'idle';
  } else if (fighter.attack) {
    const move = fighter.def.moves[fighter.attack.name];
    fighter.attack.frame += 1;
    if (fighter.attack.name === 'bolt' && !fighter.attack.boltSpawned && fighter.attack.frame >= move.startup) {
      fighter.attack.boltSpawned = true;
      events.onBoltSpawn?.(fighter);
    }
    if (fighter.attack.frame >= moveTotalFrames(move)) {
      fighter.attack = null;
      fighter.state = fighter.grounded ? 'idle' : 'air';
    }
  } else if (canAct(fighter)) {
    if (pad.punch) startAttack(fighter, 'punch', events);
    else if (pad.kick) startAttack(fighter, 'kick', events);
    else if (pad.bolt) startAttack(fighter, 'bolt', events);
    else if (pad.jump && fighter.grounded) {
      fighter.vy = JUMP_VELOCITY;
      fighter.grounded = false;
      fighter.state = 'air';
      events.onJump?.(fighter);
    }
  }

  // Horizontal movement: free fighters walk, others keep knockback drift.
  let desiredVx = 0;
  if (canAct(fighter) && !fighter.blocking) {
    if (pad.left) desiredVx -= fighter.def.walkSpeed;
    if (pad.right) desiredVx += fighter.def.walkSpeed;
  }
  if (fighter.state === 'hurt' || fighter.state === 'blockstun' || fighter.attack) {
    fighter.vx *= Math.pow(0.0018, dt);
    if (Math.abs(fighter.vx) < 4) fighter.vx = 0;
  } else {
    fighter.vx = desiredVx;
  }
  fighter.x += fighter.vx * dt;
  if (fighter.grounded && desiredVx !== 0 && canAct(fighter)) {
    fighter.walkPhase += dt * 11;
    fighter.state = 'walk';
  } else if (fighter.grounded && canAct(fighter)) {
    fighter.state = 'idle';
  }

  // Vertical movement and landing.
  if (!fighter.grounded || fighter.vy < 0) {
    fighter.vy += GRAVITY * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= GROUND_Y) {
      fighter.y = GROUND_Y;
      fighter.vy = 0;
      fighter.grounded = true;
      if (fighter.state === 'air') fighter.state = 'idle';
      events.onLand?.(fighter);
    }
  }

  const half = fighter.def.width / 2;
  fighter.x = Math.min(ARENA_RIGHT - half, Math.max(ARENA_LEFT + half, fighter.x));
}

export function separateBodies(a, b) {
  if (a.state === 'down' || b.state === 'down') return;
  const ra = fighterBodyRect(a);
  const rb = fighterBodyRect(b);
  if (!rectsOverlap(ra, rb)) return;
  const overlap = Math.min(ra.x + ra.w - rb.x, rb.x + rb.w - ra.x);
  if (overlap <= 0) return;
  const direction = a.x <= b.x ? -1 : 1;
  a.x += direction * (overlap / 2);
  b.x -= direction * (overlap / 2);
  const halfA = a.def.width / 2;
  const halfB = b.def.width / 2;
  a.x = Math.min(ARENA_RIGHT - halfA, Math.max(ARENA_LEFT + halfA, a.x));
  b.x = Math.min(ARENA_RIGHT - halfB, Math.max(ARENA_LEFT + halfB, b.x));
}

export function applyStrike(attacker, defender, move, kind) {
  const wasBlocked = defender.blocking && defender.grounded;
  const away = defender.x >= attacker.x ? 1 : -1;
  if (wasBlocked) {
    defender.hp = Math.max(0, defender.hp - CHIP_DAMAGE);
    defender.blockstun = 9;
    defender.state = 'blockstun';
    defender.vx = away * move.push * 0.55;
    defender.meter = Math.min(MAX_METER, defender.meter + 4);
    attacker.meter = Math.min(MAX_METER, attacker.meter + 2);
    return { blocked: true, damage: CHIP_DAMAGE, hitstop: 2, ko: defender.hp <= 0, kind };
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.hurtTimer = move.stun;
  defender.state = 'hurt';
  defender.attack = null;
  defender.flashTimer = 7;
  defender.vx = away * move.push;
  defender.meter = Math.min(MAX_METER, defender.meter + move.damage * 0.7);
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.damage * 0.9);
  return { blocked: false, damage: move.damage, hitstop: move.hitstop, ko: defender.hp <= 0, kind };
}

export function createBolt(owner, ownerIndex) {
  const move = owner.def.moves.bolt;
  return {
    x: fighterFrontX(owner) + owner.facing * 14,
    y: owner.y - owner.def.height * 0.68,
    vx: owner.facing * move.speed,
    ownerIndex,
    move,
    active: true,
    trail: [],
  };
}

export function updateBolts(bolts, fighters, dt) {
  const hits = [];
  for (const bolt of bolts) {
    if (!bolt.active) continue;
    bolt.trail.push({ x: bolt.x, y: bolt.y });
    if (bolt.trail.length > 7) bolt.trail.shift();
    bolt.x += bolt.vx * dt;
    if (bolt.x < ARENA_LEFT - 40 || bolt.x > ARENA_RIGHT + 40) {
      bolt.active = false;
      continue;
    }
    const target = fighters[1 - bolt.ownerIndex];
    const attacker = fighters[bolt.ownerIndex];
    if (target.state === 'down') continue;
    const boltRect = { x: bolt.x - 16, y: bolt.y - 14, w: 32, h: 28 };
    if (rectsOverlap(boltRect, fighterBodyRect(target))) {
      bolt.active = false;
      hits.push({ attacker, defender: target, move: bolt.move, kind: 'bolt', x: bolt.x, y: bolt.y });
    }
  }
  return hits;
}

export function resolveMeleeHits(fighters) {
  const hits = [];
  for (let i = 0; i < 2; i++) {
    const attacker = fighters[i];
    const defender = fighters[1 - i];
    if (!attacker.attack || attacker.attack.hasHit) continue;
    if (defender.state === 'down') continue;
    const rect = attackHitRect(attacker);
    if (!rect) continue;
    if (rectsOverlap(rect, fighterBodyRect(defender))) {
      attacker.attack.hasHit = true;
      const move = attacker.def.moves[attacker.attack.name];
      const hitX = attacker.facing > 0 ? rect.x + rect.w : rect.x;
      hits.push({ attacker, defender, move, kind: attacker.attack.name, x: hitX, y: rect.y + rect.h / 2 });
    }
  }
  return hits;
}
