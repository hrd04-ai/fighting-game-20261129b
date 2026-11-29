// Keyboard input for both fighters: held keys plus per-frame press edges.
// Player 1 uses WASD + F/G/H, player 2 uses arrows + K/L/semicolon.

const heldKeys = new Set();
const pressedKeys = new Set();

const SCROLL_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

export function installKeyboard() {
  window.addEventListener('keydown', (event) => {
    if (SCROLL_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) pressedKeys.add(event.code);
    heldKeys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    heldKeys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
    pressedKeys.clear();
  });
}

export function clearPressEdges() {
  pressedKeys.clear();
}

export function keyHeld(code) {
  return heldKeys.has(code);
}

export function keyPressed(code) {
  return pressedKeys.has(code);
}

function readPad(bindings) {
  return {
    left: bindings.left.some((code) => heldKeys.has(code)),
    right: bindings.right.some((code) => heldKeys.has(code)),
    jump: bindings.jump.some((code) => pressedKeys.has(code)),
    block: bindings.block.some((code) => heldKeys.has(code)),
    punch: bindings.punch.some((code) => pressedKeys.has(code)),
    kick: bindings.kick.some((code) => pressedKeys.has(code)),
    bolt: bindings.bolt.some((code) => pressedKeys.has(code)),
  };
}

const PLAYER_ONE_BINDINGS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  punch: ['KeyF'],
  kick: ['KeyG'],
  bolt: ['KeyH'],
};

const PLAYER_TWO_BINDINGS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  punch: ['KeyK', 'Numpad1'],
  kick: ['KeyL', 'Numpad2'],
  bolt: ['Semicolon', 'Numpad3'],
};

export function readPlayerOnePad() {
  return readPad(PLAYER_ONE_BINDINGS);
}

export function readPlayerTwoPad() {
  return readPad(PLAYER_TWO_BINDINGS);
}

export function emptyPad() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, bolt: false };
}
