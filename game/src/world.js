// KARANG ANTARIKSA — Salvage Run | seeded world builder (deterministic starfield)
import { CONFIG } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

export function buildWorld(seed) {
  const rng = mulberry32(seed);

  const planets = CONFIG.planets.map((planet) => {
    const copy = deepCopy(planet);
    copy.scanned = false;
    copy.visited = false;
    return copy;
  });

  const sites = [
    {
      name: 'DERELICT K-7',
      x: 900,
      y: 700,
      radius: 26,
      color: '#94A3B8',
      resource: 'Salvage',
      discovery: 'A silent crew ship, logs still warm.',
      scanned: false,
      visited: false
    },
    {
      name: 'WRECK OF ORION',
      x: 1900,
      y: 800,
      radius: 26,
      color: '#94A3B8',
      resource: 'Salvage',
      discovery: 'Black-box recorder recovered: a warning.',
      scanned: false,
      visited: false
    },
    {
      name: 'GHOST RELAY',
      x: 1450,
      y: 1600,
      radius: 26,
      color: '#94A3B8',
      resource: 'Salvage',
      discovery: 'A relay repeating one word: come.',
      scanned: false,
      visited: false
    }
  ];

  const stars = [];
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      layer: 1 + Math.floor(rng() * 3),
      size: 1 + Math.floor(rng() * 2)
    });
  }

  const stations = CONFIG.stations.map((station) => deepCopy(station));

  return { planets, sites, stars, stations };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
