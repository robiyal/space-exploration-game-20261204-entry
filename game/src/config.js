// KARANG ANTARIKSA — Salvage Run | shared tuning & world data
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  worldWidth: 2600,
  worldHeight: 1800,
  palette: {
    deepSpace: '#0B1026',
    starWhite: '#E8EEFF',
    ember: '#F59E0B',
    teal: '#2DD4BF',
    ice: '#7DD3FC',
    rust: '#F97316',
    violet: '#A78BFA',
    accent: '#22D3EE',
    hudCream: '#FFF7E6'
  },
  ship: {
    thrust: 240,
    maxSpeed: 320,
    turnRate: 3.2,
    drag: 0.4
  },
  fuel: {
    start: 100,
    thrustBurn: 6,
    scanCost: 4,
    mineCost: 8
  },
  oxygenSeconds: 240,
  planets: [
    {
      name: 'FOUNDRY PRIME', // forge-world, warm anchor of the map
      x: 420,
      y: 380,
      radius: 78,
      color: '#F59E0B',
      resource: 'Ferrum Ore',
      discovery: 'Ancient forge-city ruins glow beneath the ash.'
    },
    {
      name: 'TIDELOCK',
      x: 1150,
      y: 300,
      radius: 64,
      color: '#2DD4BF',
      resource: 'Aqua Crystals',
      discovery: 'A frozen ocean hides a singing signal.'
    },
    {
      name: 'GLACIER MINOR',
      x: 2050,
      y: 420,
      radius: 58,
      color: '#7DD3FC',
      resource: 'Helium-3 Ice',
      discovery: 'A derelict probe blinks under the ice.'
    },
    {
      name: 'RUSTHAVEN',
      x: 700,
      y: 1150,
      radius: 84,
      color: '#F97316',
      resource: 'Scrap Alloy',
      discovery: 'A crashed freighter, cargo holds intact.'
    },
    {
      name: 'VIOLET REACH',
      x: 1650,
      y: 1250,
      radius: 70,
      color: '#A78BFA',
      resource: 'Void Spores',
      discovery: 'Spores pulse in rhythm with your engine.'
    },
    {
      name: 'FARLIGHT',
      x: 2350,
      y: 900,
      radius: 52,
      color: '#FDE68A',
      resource: 'Starlight Shards',
      discovery: 'The farthest beacon — a first-contact archive.'
    }
  ],
  stations: [
    {
      name: 'HELIX STATION',
      x: 1300,
      y: 900,
      radius: 40
    },
    {
      name: 'ANCHOR POINT',
      x: 300,
      y: 1450,
      radius: 36
    }
  ]
};

export const SHOT_SEED = 7;
