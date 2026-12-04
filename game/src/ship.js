import { CONFIG } from './config.js';

export class Ship {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.fuel = CONFIG.fuel.start;
    this.oxygen = CONFIG.oxygenSeconds;
    this.exhaust = 0;
    this.cargo = 0;
  }

  thrust(dt, input) {
    if (input.left) this.angle -= CONFIG.ship.turnRate * dt;
    if (input.right) this.angle += CONFIG.ship.turnRate * dt;

    if (input.up) {
      this.vx += Math.cos(this.angle) * CONFIG.ship.thrust * dt;
      this.vy += Math.sin(this.angle) * CONFIG.ship.thrust * dt;
      this.exhaust = 1;
    } else {
      this.exhaust = Math.max(0, this.exhaust - dt);
    }

    const speed = this.speed();
    if (speed > CONFIG.ship.maxSpeed) {
      const scale = CONFIG.ship.maxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    // Integrate position — without this the ship never moves (caught in demo).
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  applyDrag(dt) {
    // Clamp the factor so a large dt (tab switch / hitch) can never
    // flip the velocity sign instead of damping it.
    const factor = Math.max(0, 1 - CONFIG.ship.drag * dt);
    this.vx *= factor;
    this.vy *= factor;
  }

  burnFuel(dt, rate) {
    this.fuel = Math.max(0, this.fuel - rate * dt);
  }

  dockCheck(stations) {
    for (const station of stations) {
      const distance = Math.hypot(this.x - station.x, this.y - station.y);
      if (distance < station.radius + 30) {
        this.fuel = CONFIG.fuel.start;
        return station;
      }
    }
    return null;
  }

  clampToWorld() {
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    } else if (this.x > CONFIG.worldWidth) {
      this.x = CONFIG.worldWidth;
      this.vx = 0;
    }

    if (this.y < 0) {
      this.y = 0;
      this.vy = 0;
    } else if (this.y > CONFIG.worldHeight) {
      this.y = CONFIG.worldHeight;
      this.vy = 0;
    }
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }
}
