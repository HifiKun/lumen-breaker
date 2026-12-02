// Keyboard + mouse input, kept apart from the simulation so the game
// never reads the DOM directly. Keys are edge-triggered (`pressed`) for
// one-shot actions and level-triggered (`down`) for held movement.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.mouseX = null;       // canvas px, or null when the mouse never moved
    this.mouseDown = false;
    this.anyGesture = false;  // first key / click: unlocks audio

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.anyGesture = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.mouseDown = true;
      this.pressed.add('MouseClick');
      this.anyGesture = true;
    });
    canvas.addEventListener('mouseup', () => { this.mouseDown = false; });
  }

  left() { return this.down.has('ArrowLeft') || this.down.has('KeyA'); }
  right() { return this.down.has('ArrowRight') || this.down.has('KeyD'); }

  // True once per physical press; the game clears it after reading.
  wasPressed(code) { return this.pressed.has(code); }
  consume(code) { this.pressed.delete(code); }
  endFrame() { this.pressed.clear(); this.mouseDown = false; }
}
