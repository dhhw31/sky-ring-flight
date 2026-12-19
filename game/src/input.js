// Keyboard + mouse input. Keys are tracked as a set; one-shot actions
// (start / pause / restart) are queued so the game loop can consume them.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.actions = [];
    this.mouse = { x: 0.5, y: 0.5, down: false, active: false };
    addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) {
        if (k === 'enter') this.actions.push('start');
        if (k === 'p' || k === 'escape') this.actions.push('pause');
        if (k === 'r') this.actions.push('restart');
        if (k === 'm') this.actions.push('mute');
      }
      this.keys.add(k);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) / r.width;
      this.mouse.y = (e.clientY - r.top) / r.height;
      this.mouse.active = true;
    });
    canvas.addEventListener('pointerdown', () => { this.mouse.down = true; this.actions.push('start'); });
    addEventListener('pointerup', () => { this.mouse.down = false; });
  }

  /** Flight axes in [-1, 1]: roll (right +), pitch (climb +), throttle delta. */
  axes() {
    const k = this.keys;
    let roll = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    let pitch = (k.has('arrowup') || k.has('w') ? 1 : 0) - (k.has('arrowdown') || k.has('s') ? 1 : 0);
    if (roll === 0 && pitch === 0 && this.mouse.down) {
      roll = Math.max(-1, Math.min(1, (this.mouse.x - 0.5) * 2.4));
      pitch = Math.max(-1, Math.min(1, (0.5 - this.mouse.y) * 2.4));
    }
    const throttle = (k.has('shift') || k.has('+') || k.has('=') ? 1 : 0)
      - (k.has('control') || k.has('-') || k.has('_') ? 1 : 0);
    return { roll, pitch, throttle, boost: k.has(' ') };
  }

  takeActions() {
    const a = this.actions;
    this.actions = [];
    return a;
  }
}
