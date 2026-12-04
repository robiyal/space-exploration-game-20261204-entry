import { CONFIG } from './config.js';
import { dist } from './world.js';

export class Scanner {
  constructor() {
    this.cooldown = 0;
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
  }

  scan(ship, world) {
    if (this.cooldown > 0) return null;
    if (!ship || !world) return null;

    const targets = (world.planets || []).concat(world.sites || []);
    let nearest = null;
    let nearestDistance = Infinity;

    for (const target of targets) {
      if (target.scanned === false) {
        const d = dist(ship.x, ship.y, target.x, target.y);
        if (d <= 260 && d < nearestDistance) {
          nearest = target;
          nearestDistance = d;
        }
      }
    }

    if (!nearest) return null;

    nearest.scanned = true;
    this.cooldown = 1.2;
    return nearest;
  }
}

export function mineResource(ship, planet) {
  if (!ship || !planet) return false;
  if (planet.scanned === false) return false;
  if (dist(ship.x, ship.y, planet.x, planet.y) >= planet.radius + 40) return false;
  return true;
}

export class DiscoveryLog {
  constructor() {
    this.entries = [];
  }

  add(text) {
    this.entries.unshift(text);
    if (this.entries.length > 6) {
      this.entries.length = 6;
    }
  }
}
