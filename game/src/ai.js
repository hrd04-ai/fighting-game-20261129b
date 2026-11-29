// CPU opponent for 1P mode: a small state machine that reads range, blocks
// incoming attacks some of the time, and picks moves by distance. It thinks
// every few frames so its reactions feel human rather than frame-perfect.

import { BOLT_COST } from './config.js';
import { emptyPad } from './input.js';

export function createCpuController() {
  return { nextThinkFrame: 0, held: emptyPad(), holdUntilFrame: 0 };
}

function distanceBetween(a, b) {
  return Math.abs(a.x - b.x);
}

export function cpuPad(controller, cpu, foe, frame) {
  const pad = emptyPad();
  if (cpu.state === 'down' || foe.state === 'down') return pad;

  const dist = distanceBetween(cpu, foe);
  const toward = foe.x >= cpu.x ? 'right' : 'left';
  const away = foe.x >= cpu.x ? 'left' : 'right';
  const foeAttacking = foe.attack !== null;
  const cpuBusy = cpu.attack !== null || cpu.hurtTimer > 0 || cpu.blockstun > 0;

  // Keep holding a block briefly after deciding to block.
  if (frame < controller.holdUntilFrame && controller.held.block) {
    pad.block = true;
    return pad;
  }

  // Reactive block: sometimes guard when the foe starts a move nearby.
  if (foeAttacking && dist < 240 && !cpuBusy && Math.random() < 0.5) {
    controller.held = { ...emptyPad(), block: true };
    controller.holdUntilFrame = frame + 14 + Math.floor(Math.random() * 10);
    pad.block = true;
    return pad;
  }

  if (frame < controller.nextThinkFrame) {
    // Between thoughts, keep walking the way the last plan said.
    pad.left = controller.held.left;
    pad.right = controller.held.right;
    return pad;
  }
  controller.nextThinkFrame = frame + 7 + Math.floor(Math.random() * 7);
  controller.held = emptyPad();

  if (cpuBusy) return pad;

  // Far away with meter: throw a bolt, or walk in.
  if (dist > 430) {
    if (cpu.meter >= BOLT_COST && Math.random() < 0.45) {
      pad.bolt = true;
      return pad;
    }
    pad[toward] = true;
    controller.held[toward] = true;
    return pad;
  }

  // Mid range: close the gap, sometimes jump in.
  if (dist > 190) {
    if (Math.random() < 0.12 && cpu.grounded) {
      pad.jump = true;
      pad[toward] = true;
      return pad;
    }
    pad[toward] = true;
    controller.held[toward] = true;
    return pad;
  }

  // In range: strike, with kick favoured at the edge of its reach.
  const roll = Math.random();
  if (dist > 130) {
    if (roll < 0.55) pad.kick = true;
    else if (roll < 0.75) {
      pad[toward] = true;
      controller.held[toward] = true;
    } else pad.punch = true;
  } else {
    if (roll < 0.5) pad.punch = true;
    else if (roll < 0.78) pad.kick = true;
    else if (roll < 0.88) {
      pad.block = true;
      controller.held = { ...emptyPad(), block: true };
      controller.holdUntilFrame = frame + 12;
    } else {
      pad[away] = true;
      controller.held[away] = true;
    }
  }
  return pad;
}
