export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.simulate = { up: false, left: false, right: false };
    this.navTarget = null;

    window.addEventListener('keydown', (event) => {
      const code = event.code;
      this.keys.add(code);
      if (!event.repeat) {
        this.pressed.add(code);
      }
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD'
      ) {
        event.preventDefault();
      }
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });

    canvas.addEventListener('click', (event) => {
      // getBoundingClientRect stays correct when the canvas is CSS-scaled;
      // offsetX/offsetY would be wrong in that case.
      const rect = canvas.getBoundingClientRect();
      this.navTarget = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    });
  }

  isDown(code) {
    return this.keys.has(code);
  }

  consumePressed(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }
}
