import { CONFIG, SHOT_SEED } from './config.js';
import { buildWorld, dist } from './world.js';
import { Ship } from './ship.js';
import { Scanner, mineResource, DiscoveryLog } from './scan.js';
import { drawWorld, drawPlanets, drawShip, drawHUD, drawBanner, drawTitleScreen, drawEndScreen } from './render.js';
import { Input } from './input.js';
import { Synth } from './audio.js';
import { runShotScript } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;

let game = {
  state: 'menu',
  zoom: 1,
  camera: { x: 0, y: 0 },
  banner: { title: '', sub: '', t: 0 },
  discovered: 0,
  cargo: 0,
  ship: null,
  world: null,
  scanner: null,
  log: null,
  input: null,
};

let synth;
let shotName = null;
let shotSteps = 0;
let lastDocked = null;
let thrustOn = false;

function init() {
  game.world = buildWorld(SHOT_SEED);
  game.ship = new Ship(1300, 900);
  game.scanner = new Scanner();
  game.log = new DiscoveryLog();
  game.log.add('Salvage Run started — scan planets, complete the catalog.');
  game.input = new Input(canvas);
  game.input.simulate = { up: false, left: false, right: false };
  synth = new Synth();
  game.state = 'menu';
  game.zoom = 1;
  game.camera.x = 0;
  game.camera.y = 0;
  game.banner = { title: '', sub: '', t: 0 };
  game.discovered = 0;
  game.cargo = 0;
  game.ship.fuel = CONFIG.fuel.start;
  game.ship.oxygen = CONFIG.oxygenSeconds;
  shotSteps = 0;
  window.__shotReady = false;
  lastDocked = null;
  thrustOn = false;
  const params = new URLSearchParams(location.search);
  if (params.has('shot')) {
    shotName = params.get('shot');
    game.state = 'playing';
  }
}
init();
window.__game = game;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function updateCamera() {
  const viewW = canvas.width / game.zoom;
  const viewH = canvas.height / game.zoom;
  if (shotName === 'map') {
    game.camera.x = CONFIG.worldWidth / 2 - viewW / 2;
    game.camera.y = CONFIG.worldHeight / 2 - viewH / 2;
    return;
  }
  game.camera.x = viewW >= CONFIG.worldWidth
    ? (CONFIG.worldWidth - viewW) / 2
    : clamp(game.ship.x - viewW / 2, 0, CONFIG.worldWidth - viewW);
  game.camera.y = viewH >= CONFIG.worldHeight
    ? (CONFIG.worldHeight - viewH) / 2
    : clamp(game.ship.y - viewH / 2, 0, CONFIG.worldHeight - viewH);
}

function handleInput(dt) {
  const sim = game.input.simulate || { up: false, left: false, right: false };
  const thrustInput = {
    up: game.input.isDown('KeyW') || game.input.isDown('ArrowUp') || sim.up,
    left: game.input.isDown('KeyA') || game.input.isDown('ArrowLeft') || sim.left,
    right: game.input.isDown('KeyD') || game.input.isDown('ArrowRight') || sim.right,
  };
  if (game.state === 'playing') {
    game.ship.thrust(dt, thrustInput);
    game.ship.applyDrag(dt);
    if (thrustInput.up && game.ship.fuel > 0) {
      game.ship.burnFuel(dt, CONFIG.fuel.thrustBurn);
      if (!thrustOn) { synth.thrustStart(); thrustOn = true; }
    } else if (thrustOn) {
      synth.thrustStop();
      thrustOn = false;
    }
    game.ship.clampToWorld();
  }
  if (game.input.consumePressed('Enter') && game.state === 'menu') {
    game.state = 'playing';
    synth.ensure();
  }
  if (game.input.consumePressed('Space') && game.state === 'playing') {
    const target = game.scanner.scan(game.ship, game.world);
    if (target) {
      game.log.add(`SCANNED ${target.name}: ${target.discovery}`);
      game.discovered++;
      game.banner = { title: `DISCOVERY — ${target.name}`, sub: target.discovery, t: 2.5 };
      synth.discoveryChime();
      game.ship.fuel = Math.max(0, game.ship.fuel - CONFIG.fuel.scanCost);
    }
  }
  if (game.input.consumePressed('KeyE') && game.state === 'playing') {
    let nearest = null;
    let nearestDist = Infinity;
    for (const planet of game.world.planets) {
      const d = dist(game.ship.x, game.ship.y, planet.x, planet.y);
      if (d < nearestDist) { nearestDist = d; nearest = planet; }
    }
    if (nearest && nearestDist < nearest.radius + 40) {
      if (mineResource(game.ship, nearest)) {
        const amount = Math.round(10 + nearest.radius / 10);
        game.cargo += amount;
        game.ship.cargo = game.cargo;
        game.log.add(`MINED ${nearest.resource} +${amount}`);
        game.ship.fuel = Math.max(0, game.ship.fuel - CONFIG.fuel.mineCost);
      }
    }
  }
  if (game.input.consumePressed('KeyM')) {
    synth.toggleMute();
  }
  if (game.input.consumePressed('KeyR')) {
    init();
  }
}

function checkDock() {
  const station = game.ship.dockCheck(game.world.stations);
  if (station) {
    if (lastDocked !== station.name) {
      game.ship.fuel = CONFIG.fuel.start;
      game.log.add(`REFUELED at ${station.name}`);
      synth.dockClunk();
      lastDocked = station.name;
    }
  } else {
    lastDocked = null;
  }
}

function update(dt) {
  // handleInput FIRST: it owns the menu->playing (Enter) and restart (R)
  // transitions. Calling it only after the playing-guard below meant the
  // game could never leave the menu (caught in interactive playtest).
  handleInput(dt);
  if (game.state !== 'playing') return;
  game.scanner.update(dt);
  checkDock();
  game.ship.oxygen = Math.max(0, game.ship.oxygen - dt);
  if (game.ship.fuel <= 0 || game.ship.oxygen <= 0) {
    game.state = 'lost';
    game.log.add('Mission failed — out of fuel or oxygen.');
  }
  if (game.discovered >= 9) {
    game.state = 'won';
    game.log.add('CATALOG COMPLETE');
  }
  if (game.banner.t > 0) {
    game.banner.t -= dt;
    if (game.banner.t <= 0) game.banner = { title: '', sub: '', t: 0 };
  }
  updateCamera();
}

function render() {
  // Zoom only: drawWorld/drawPlanets/drawShip already subtract the camera
  // themselves (screen coords = zoom * (world - camera)). Never translate
  // here — that would shift the world twice.
  game.camera.zoom = game.zoom;
  ctx.save();
  ctx.scale(game.zoom, game.zoom);
  drawWorld(ctx, game.world, game.camera);
  drawPlanets(ctx, game.world, game.camera);
  drawShip(ctx, game.ship, game.camera);
  ctx.restore();

  drawHUD(ctx, game.ship, game.log, game.cargo, game.discovered, game.world);

  if (game.banner.t > 0) drawBanner(ctx, game.banner.title, game.banner.sub);
  if (game.state === 'menu') drawTitleScreen(ctx);
  if (game.state === 'won' || game.state === 'lost') {
    drawEndScreen(ctx, game.state === 'won', {
      discovered: game.discovered,
      cargo: game.cargo,
      fuel: Math.round(game.ship.fuel),
      oxygen: Math.round(game.ship.oxygen),
    });
  }
}

let last = performance.now();
let accumulator = 0;
const step = 1 / 60;

function loop(now) {
  const delta = (now - last) / 1000;
  last = now;
  accumulator += delta;
  while (accumulator >= step) {
    if (shotName) {
      // Shot mode: advance exactly 360 fixed steps, then FREEZE the
      // simulation. Without the freeze the frame captured depends on
      // wall-clock timing after __shotReady, so two captures differ.
      if (shotSteps < 360) {
        runShotScript(game, shotName, step);
        shotSteps++;
        update(step);
        if (shotSteps === 360) window.__shotReady = true;
      }
    } else {
      update(step);
    }
    accumulator -= step;
  }
  render();
  window.__game = game;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
