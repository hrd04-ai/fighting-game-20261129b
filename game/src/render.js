// All Canvas 2D drawing for EMBER CLASH: the ember-island stage, articulated
// fighters, bolts, particles, health and meter HUD, banners and the menu.
// Nothing here changes game state; main.js owns the rules.

import { GROUND_Y, MAX_HP, MAX_METER, VIEW_H, VIEW_W } from './config.js';

export const MENU_BUTTONS = [
  { id: 'cpu', x: 440, y: 300, w: 400, h: 64, label: '1P  vs  CPU' },
  { id: 'versus', x: 440, y: 382, w: 400, h: 64, label: '2P  LOCAL' },
];

const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export function createEmberField(count, rng) {
  const embers = [];
  for (let i = 0; i < count; i++) {
    embers.push({
      x: rng() * VIEW_W,
      y: rng() * VIEW_H,
      r: 1 + rng() * 2.4,
      speed: 12 + rng() * 26,
      drift: rng() * Math.PI * 2,
    });
  }
  return embers;
}

export function updateEmbers(embers, dt, time) {
  for (const ember of embers) {
    ember.y -= ember.speed * dt;
    ember.x += Math.sin(time * 0.7 + ember.drift) * 14 * dt;
    if (ember.y < -6) {
      ember.y = VIEW_H + 6;
      ember.x = Math.random() * VIEW_W;
    }
  }
}

export function spawnHitSparks(particles, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = 120 + rng() * 320;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + rng() * 0.25,
      age: 0,
      size: 2 + rng() * 3.5,
      color,
    });
  }
}

export function spawnDust(particles, x, y, rng) {
  for (let i = 0; i < 8; i++) {
    particles.push({
      x: x + (rng() - 0.5) * 40,
      y: y - rng() * 6,
      vx: (rng() - 0.5) * 130,
      vy: -20 - rng() * 50,
      life: 0.4 + rng() * 0.3,
      age: 0,
      size: 3 + rng() * 4,
      color: 'rgba(200,170,150,0.55)',
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.vy += 520 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawStage(ctx, time, embers) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#17102e');
  sky.addColorStop(0.45, '#3d1c3f');
  sky.addColorStop(0.72, '#7a332e');
  sky.addColorStop(1, '#2a1a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun high behind the arena so it never washes out the fighters or bolts.
  const sunX = 640;
  const sunY = 292;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 230);
  glow.addColorStop(0, 'rgba(255,170,80,0.4)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 230, sunY - 230, 460, 460);
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
  ctx.fill();

  // Far floating islands, kept dark so the fighters stay readable.
  ctx.fillStyle = '#241631';
  drawIsland(ctx, 120, 300, 300, 46);
  drawIsland(ctx, 880, 250, 340, 52);
  drawIsland(ctx, 480, 180, 210, 34);
  ctx.fillStyle = '#2e1c3d';
  drawIsland(ctx, 60, 430, 240, 38);
  drawIsland(ctx, 1000, 450, 260, 40);

  // Stone pillars at the arena edges.
  ctx.fillStyle = '#33203d';
  ctx.fillRect(46, 330, 30, 270);
  ctx.fillRect(VIEW_W - 76, 330, 30, 270);
  ctx.fillStyle = '#ff8a3d';
  ctx.fillRect(46, 330, 30, 8);
  ctx.fillRect(VIEW_W - 76, 330, 30, 8);

  // The fighting platform.
  ctx.fillStyle = '#241722';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#4a2c33';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 16);
  ctx.fillStyle = '#ff9a4d';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.strokeStyle = 'rgba(255,120,50,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, GROUND_Y + 34);
  ctx.lineTo(300, GROUND_Y + 52);
  ctx.lineTo(430, GROUND_Y + 44);
  ctx.moveTo(760, GROUND_Y + 40);
  ctx.lineTo(900, GROUND_Y + 60);
  ctx.lineTo(1040, GROUND_Y + 48);
  ctx.stroke();

  // Drifting embers.
  ctx.fillStyle = '#ffb35c';
  for (const ember of embers) {
    const flicker = 0.55 + 0.45 * Math.sin(time * 3 + ember.drift * 4);
    ctx.globalAlpha = flicker;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawIsland(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w * 0.78, y + h);
  ctx.lineTo(x + w * 0.5, y + h * 1.7);
  ctx.lineTo(x + w * 0.22, y + h);
  ctx.closePath();
  ctx.fill();
}

function attackExtension(fighter) {
  if (!fighter.attack) return 0;
  const move = fighter.def.moves[fighter.attack.name];
  if (!move || move.active === undefined) return 0;
  const frame = fighter.attack.frame;
  if (frame < move.startup) return (frame / move.startup) * 0.35;
  if (frame < move.startup + move.active) return 1;
  const recoverFrame = frame - move.startup - move.active;
  return Math.max(0, 1 - recoverFrame / move.recover);
}

export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const colors = def.colors;
  const h = def.height;
  const facing = fighter.facing;

  // Ground shadow.
  const heightAbove = GROUND_Y - fighter.y;
  const shadowScale = Math.max(0.35, 1 - heightAbove / 420);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, GROUND_Y + 10, def.width * 0.62 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(facing, 1);

  if (fighter.state === 'down') {
    drawDownedFighter(ctx, def, colors);
    ctx.restore();
    return;
  }

  const bounce = fighter.state === 'idle' ? Math.sin(time * 5 + fighter.walkPhase) * 3 : 0;
  const hipY = -h * 0.52 + bounce;
  const shoulderY = -h * 0.82 + bounce;
  const headY = -h * 0.93 + bounce;
  const lean = fighter.state === 'hurt' ? -0.22 : fighter.blocking ? -0.08 : 0.05;
  const ext = attackExtension(fighter);
  const isPunch = fighter.attack?.name === 'punch';
  const isKick = fighter.attack?.name === 'kick';
  const isBolt = fighter.attack?.name === 'bolt';
  const boltCharge = isBolt ? Math.min(1, fighter.attack.frame / def.moves.bolt.startup) : 0;

  ctx.lineCap = 'round';

  // Scarf for VESS, flowing behind the neck.
  if (def.id === 'vess') {
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-4, shoulderY + 4);
    const wave = Math.sin(time * 6) * 7;
    ctx.quadraticCurveTo(-34, shoulderY + 12 + wave, -58, shoulderY + 30 + wave * 1.4);
    ctx.stroke();
  }

  // Legs.
  const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 20 : 0;
  const airTuck = fighter.grounded ? 0 : 16;
  ctx.strokeStyle = colors.dark;
  ctx.lineWidth = def.id === 'brix' ? 17 : 13;
  // Back leg.
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-10 - walkSwing * 0.6, hipY + h * 0.26 - airTuck * 0.4);
  ctx.lineTo(-14 - walkSwing, -airTuck);
  ctx.stroke();
  // Front leg (extends for a kick).
  const kickX = isKick ? 30 + ext * (def.moves.kick.reach - 8) : 14 + walkSwing;
  const kickY = isKick ? -h * 0.42 + (1 - ext) * 26 : -airTuck * 0.6;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(kickX * 0.5, hipY + h * 0.24 - airTuck * 0.3);
  ctx.lineTo(kickX, kickY);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = colors.dark;
  ctx.fillRect(-14 - walkSwing - 4, -airTuck - 5, 20, 7);
  if (!isKick) ctx.fillRect(kickX - 4, kickY - 5, 20, 7);

  // Torso.
  ctx.fillStyle = colors.main;
  ctx.beginPath();
  const torsoW = def.width * 0.42;
  ctx.moveTo(-torsoW + lean * 20, hipY + 6);
  ctx.lineTo(torsoW + lean * 20, hipY + 6);
  ctx.lineTo(torsoW * 0.82 + lean * 34, shoulderY);
  ctx.lineTo(-torsoW * 0.82 + lean * 34, shoulderY);
  ctx.closePath();
  ctx.fill();
  // Belt.
  ctx.fillStyle = colors.dark;
  ctx.fillRect(-torsoW + lean * 20, hipY - 2, torsoW * 2, 10);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(-7 + lean * 20, hipY - 1, 14, 8);

  // Back arm.
  ctx.strokeStyle = colors.skin;
  ctx.lineWidth = def.id === 'brix' ? 14 : 11;
  const backHandX = fighter.blocking ? 16 : -18;
  const backHandY = fighter.blocking ? shoulderY + 30 : shoulderY + 38 + bounce;
  ctx.beginPath();
  ctx.moveTo(lean * 34 - 4, shoulderY + 6);
  ctx.lineTo(backHandX, backHandY);
  ctx.stroke();

  // Front arm (extends for a punch, charges for a bolt).
  let frontHandX = 24;
  let frontHandY = shoulderY + 34 + bounce;
  if (isPunch) {
    frontHandX = 24 + ext * (def.moves.punch.reach - 6);
    frontHandY = shoulderY + 16;
  } else if (fighter.blocking) {
    frontHandX = 26;
    frontHandY = shoulderY + 22;
  } else if (isBolt) {
    frontHandX = 30;
    frontHandY = shoulderY + 26;
  } else if (fighter.state === 'win') {
    frontHandX = 18;
    frontHandY = shoulderY - 52;
  } else if (fighter.state === 'hurt') {
    frontHandX = -6;
    frontHandY = shoulderY + 52;
  }
  ctx.beginPath();
  ctx.moveTo(lean * 34 + 6, shoulderY + 6);
  ctx.lineTo(frontHandX, frontHandY);
  ctx.stroke();

  // Gloves / hands.
  const gloveR = def.id === 'brix' ? 15 : 10;
  ctx.fillStyle = def.id === 'brix' ? colors.accent : colors.skin;
  ctx.beginPath();
  ctx.arc(backHandX, backHandY, gloveR * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(frontHandX, frontHandY, gloveR, 0, Math.PI * 2);
  ctx.fill();

  // Bolt charge glow in the front hand.
  if (isBolt) {
    const glowR = 8 + boltCharge * 16;
    const glow = ctx.createRadialGradient(frontHandX, frontHandY, 2, frontHandX, frontHandY, glowR * 2);
    glow.addColorStop(0, colors.bolt);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(frontHandX, frontHandY, glowR * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head with a simple determined face.
  ctx.fillStyle = colors.skin;
  ctx.beginPath();
  ctx.arc(lean * 38 + 4, headY, h * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.dark;
  ctx.beginPath();
  ctx.arc(lean * 38 + 2, headY - h * 0.045, h * 0.09, Math.PI * 1.05, Math.PI * 2.02);
  ctx.fill();
  ctx.fillStyle = '#1c1420';
  ctx.fillRect(lean * 38 + 8, headY - 3, 5, 5);

  // Block shield arc.
  if (fighter.blocking || fighter.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(160,230,255,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(8, -h * 0.55, h * 0.42, -1.1, 1.1);
    ctx.stroke();
  }

  // Hurt flash: a soft rounded wash over the body, fading with the timer.
  if (fighter.flashTimer > 0) {
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-def.width * 0.52, -h * 0.99, def.width * 1.04, h * 0.99, 18);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawDownedFighter(ctx, def, colors) {
  // Lying on the platform, head toward the opponent side.
  ctx.fillStyle = colors.main;
  ctx.fillRect(-def.height * 0.42, -22, def.height * 0.62, 20);
  ctx.fillStyle = colors.dark;
  ctx.fillRect(-def.height * 0.78, -18, def.height * 0.38, 14);
  ctx.fillStyle = colors.skin;
  ctx.beginPath();
  ctx.arc(def.height * 0.3, -14, def.height * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.skin;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(def.height * 0.12, -16);
  ctx.lineTo(def.height * 0.34, -30);
  ctx.stroke();
}

export function drawBolt(ctx, bolt, color) {
  for (let i = 0; i < bolt.trail.length; i++) {
    const t = bolt.trail[i];
    ctx.globalAlpha = (i / bolt.trail.length) * 0.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 8 + i * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(bolt.x, bolt.y, 2, bolt.x, bolt.y, 42);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.35, color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawHealthBar(ctx, fighter, side) {
  const barW = 500;
  const barH = 26;
  const x = side === 0 ? 36 : VIEW_W - 36 - barW;
  const y = 30;
  const hpFrac = Math.max(0, fighter.hp / MAX_HP);
  const ghostFrac = Math.max(0, fighter.ghostHp / MAX_HP);

  ctx.fillStyle = 'rgba(10,6,16,0.78)';
  ctx.fillRect(x - 4, y - 4, barW + 8, barH + 8);
  ctx.fillStyle = '#5a2430';
  ctx.fillRect(x, y, barW, barH);
  // Trailing damage ghost.
  ctx.fillStyle = '#f5f0e8';
  const ghostW = barW * ghostFrac;
  ctx.fillRect(side === 0 ? x : x + barW - ghostW, y, ghostW, barH);
  // Health fill, draining toward the centre like classic fighters.
  const grad = ctx.createLinearGradient(x, y, x, y + barH);
  if (side === 0) {
    grad.addColorStop(0, '#ffb03a');
    grad.addColorStop(1, '#e8442e');
  } else {
    grad.addColorStop(0, '#5ff2d8');
    grad.addColorStop(1, '#1899a8');
  }
  ctx.fillStyle = grad;
  const fillW = barW * hpFrac;
  ctx.fillRect(side === 0 ? x : x + barW - fillW, y, fillW, barH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, barW, barH);

  // Name and round pips.
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 6;
  ctx.fillText(fighter.def.name, side === 0 ? x : x + barW, y + barH + 30);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 2; i++) {
    const pipX = side === 0 ? x + 118 + i * 26 : x + barW - 118 - i * 26;
    ctx.beginPath();
    ctx.arc(pipX, y + barH + 20, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Meter bar under the health bar.
  const meterY = y + barH + 42;
  const meterW = 300;
  const meterX = side === 0 ? x : x + barW - meterW;
  ctx.fillStyle = 'rgba(10,6,16,0.78)';
  ctx.fillRect(meterX - 3, meterY - 3, meterW + 6, 18);
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(meterX, meterY, meterW, 12);
  ctx.fillStyle = fighter.meter >= 25 ? '#ffd23f' : '#a88a3a';
  const meterFill = meterW * (fighter.meter / MAX_METER);
  ctx.fillRect(side === 0 ? meterX : meterX + meterW - meterFill, meterY, meterFill, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(meterX, meterY, meterW, 12);
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.fillText('BOLT', side === 0 ? meterX : meterX + meterW, meterY + 30);
}

export function drawHud(ctx, game) {
  drawHealthBar(ctx, game.fighters[0], 0);
  drawHealthBar(ctx, game.fighters[1], 1);

  // Centre timer.
  const seconds = Math.max(0, Math.ceil(game.timerFrames / 60));
  ctx.fillStyle = 'rgba(10,6,16,0.82)';
  ctx.fillRect(VIEW_W / 2 - 52, 22, 104, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW_W / 2 - 52, 22, 104, 64);
  ctx.font = 'bold 46px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = seconds <= 10 && game.phase === 'fight' ? '#ff6b5e' : '#ffffff';
  ctx.fillText(String(seconds), VIEW_W / 2, 70);
  ctx.font = 'bold 17px ' + FONT;
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('ROUND ' + game.round, VIEW_W / 2, 110);

  if (game.muted) {
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED (M)', VIEW_W - 20, VIEW_H - 16);
  }
}

export function drawCenterBanner(ctx, text, subtext) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 104px ' + FONT;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(16,8,20,0.9)';
  ctx.strokeText(text, VIEW_W / 2, 330);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(text, VIEW_W / 2, 330);
  if (subtext) {
    ctx.font = 'bold 34px ' + FONT;
    ctx.lineWidth = 8;
    ctx.strokeText(subtext, VIEW_W / 2, 392);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, VIEW_W / 2, 392);
  }
}

export function drawMenu(ctx, game, hoverId) {
  drawStage(ctx, game.time, game.embers);
  drawFighter(ctx, game.fighters[0], game.time);
  drawFighter(ctx, game.fighters[1], game.time);

  ctx.textAlign = 'center';
  ctx.font = 'bold 92px ' + FONT;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(16,8,20,0.9)';
  ctx.strokeText('EMBER CLASH', VIEW_W / 2, 150);
  const grad = ctx.createLinearGradient(0, 70, 0, 160);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, '#ff7a2f');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);

  ctx.font = 'bold 24px ' + FONT;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 8;
  ctx.fillText('BRIX  the Ember Brawler   vs   VESS  the Wind Duelist', VIEW_W / 2, 196);
  ctx.shadowBlur = 0;

  for (const button of MENU_BUTTONS) {
    const hovered = hoverId === button.id;
    ctx.fillStyle = hovered ? '#ff7a2f' : 'rgba(20,12,30,0.85)';
    ctx.fillRect(button.x, button.y, button.w, button.h);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.strokeRect(button.x, button.y, button.w, button.h);
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 42);
  }

  ctx.font = '19px ' + FONT;
  ctx.fillStyle = '#ffe9d0';
  ctx.fillText('P1:  A/D move · W jump · S block · F punch · G kick · H bolt', VIEW_W / 2, 520);
  ctx.fillText('P2:  Arrows move/jump/block · K punch · L kick · ; bolt', VIEW_W / 2, 550);
  ctx.fillText('Best of 3 rounds · 60 seconds · P pause · M mute · Keys 1 / 2 start', VIEW_W / 2, 584);
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(8,4,14,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawCenterBanner(ctx, 'PAUSED', 'P or Esc to resume · M mute');
}

export function drawMatchEnd(ctx, game) {
  const winner = game.fighters[game.matchWinner];
  drawCenterBanner(ctx, winner.def.name + ' WINS!', 'Enter: rematch · Esc: menu');
}

export function drawFightScene(ctx, game) {
  ctx.save();
  if (game.shake > 0.3) {
    const dx = (Math.random() - 0.5) * game.shake;
    const dy = (Math.random() - 0.5) * game.shake;
    ctx.translate(dx, dy);
  }
  drawStage(ctx, game.time, game.embers);
  for (const bolt of game.bolts) {
    if (bolt.active) drawBolt(ctx, bolt, game.fighters[bolt.ownerIndex].def.colors.bolt);
  }
  drawFighter(ctx, game.fighters[0], game.time);
  drawFighter(ctx, game.fighters[1], game.time);
  drawParticles(ctx, game.particles);
  ctx.restore();
  drawHud(ctx, game);
}
