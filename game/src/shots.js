export function runShotScript(game, name, dt) {
  function wrapAngleDiff(a) {
    a = (a + Math.PI) % (2 * Math.PI);
    if (a < 0) a += 2 * Math.PI;
    return a - Math.PI;
  }
  function steerTo(ship, tx, ty) {
    const targetAngle = Math.atan2(ty - ship.y, tx - ship.x);
    const angleDiff = wrapAngleDiff(targetAngle - ship.angle);
    game.input.simulate.left = angleDiff < -0.08;
    game.input.simulate.right = angleDiff > 0.08;
    game.input.simulate.up = Math.abs(angleDiff) < 0.6;
  }

  const ship = game.ship;
  const world = game.world;
  const scanner = game.scanner;

  if (name === "cover") {
    const planet = world.planets[0];
    // Fly to FOUNDRY PRIME, then park beside it (brake inside 260px) so the
    // cover frame holds the big planet AND the ship together.
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d > 260) {
      steerTo(ship, planet.x, planet.y);
    } else {
      game.input.simulate.up = false;
      game.input.simulate.left = false;
      game.input.simulate.right = false;
    }
    if (game.log.entries.length < 3) {
      // Log from the planet's own data, not a hardcoded name.
      game.log.add("SCANNED " + planet.name + ": " + planet.discovery);
      game.log.add("MINED Ferrum Ore +12");
      planet.scanned = true;
      game.discovered = 1;
      game.cargo = 12;
    }
  } else if (name === "play") {
    let nearest = null;
    let nearestDist = Infinity;
    for (const p of world.planets) {
      if (p.scanned) continue;
      const dx = p.x - ship.x;
      const dy = p.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = p;
      }
    }
    if (nearest) {
      steerTo(ship, nearest.x, nearest.y);
      if (nearestDist < 240 && scanner.cooldown <= 0) {
        const target = scanner.scan(ship, world);
        if (target) {
          game.log.add("SCANNED " + target.name + ": " + target.discovery);
          game.discovered = (game.discovered || 0) + 1;
          game.banner = { title: "DISCOVERY — " + target.name, sub: target.discovery, t: 2.5 };
        }
      }
    }
  } else if (name === "discover") {
    let nearest = null;
    let nearestDist = Infinity;
    for (const s of world.sites) {
      if (s.scanned) continue;
      const dx = s.x - ship.x;
      const dy = s.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = s;
      }
    }
    if (nearest) {
      // Park beside the site (brake inside 260px) so the discovery banner
      // is still on screen when the shot is taken.
      if (nearestDist > 260) {
        steerTo(ship, nearest.x, nearest.y);
      } else {
        game.input.simulate.up = false;
        game.input.simulate.left = false;
        game.input.simulate.right = false;
      }
      if (nearestDist < 240 && scanner.cooldown <= 0) {
        const target = scanner.scan(ship, world);
        if (target) {
          game.log.add("SCANNED " + target.name + ": " + target.discovery);
          game.discovered = (game.discovered || 0) + 1;
          game.banner = { title: "DISCOVERY — " + target.name, sub: target.discovery, t: 2.5 };
        }
      }
      if (nearestDist < 240) {
        if (game.banner) game.banner.t = 2.5;
      }
    }
    // Keep the discovery banner on screen for the shot: once a site is
    // scanned, re-assert its banner every step (otherwise it expires
    // before the 6s capture when the ship scanned early).
    const done = world.sites.find((s) => s.scanned);
    if (done) {
      game.banner = { title: "DISCOVERY — " + done.name, sub: done.discovery, t: 2.5 };
    }
  } else if (name === "map") {
    game.zoom = 0.45;
    game.camera.x = 1300 - (1280 / game.zoom) / 2;
    game.camera.y = 900 - (720 / game.zoom) / 2;
    for (let i = 0; i < Math.min(3, world.planets.length); i++) {
      world.planets[i].scanned = true;
    }
    game.discovered = 3;
    game.cargo = 24;
  }
}
