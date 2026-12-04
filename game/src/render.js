import { CONFIG } from "./config.js";

function drawWorld(ctx, world, camera) {
  const { width, height } = ctx.canvas;
  // View size in world units: the main loop scales the context by zoom,
  // so the visible world rect is canvas / zoom, not canvas.
  const vw = width / (camera.zoom || 1);
  const vh = height / (camera.zoom || 1);
  // background
  ctx.save();
  ctx.fillStyle = CONFIG.palette.deepSpace;
  ctx.fillRect(0, 0, vw, vh);
  ctx.restore();

  // stars with parallax (wrapped so the field stays full as the camera moves)
  const layers = { 1: 0.2, 2: 0.5, 3: 1 };
  ctx.save();
  world.stars?.forEach((s) => {
    const factor = layers[s.layer] ?? 1;
    const wrap = (v, m) => ((v % m) + m) % m;
    const sx = wrap(s.x - camera.x * factor, vw);
    const sy = wrap(s.y - camera.y * factor, vh);
    // deterministic alpha per star (stable across frames, no flicker)
    const alpha = 0.35 + (((s.x * 31 + s.y * 17) % 60) + 60) % 60 / 100;
    ctx.fillStyle = CONFIG.palette.starWhite;
    ctx.globalAlpha = alpha;
    ctx.fillRect(sx, sy, s.size || 2, s.size || 2);
  });
  ctx.globalAlpha = 1;
  ctx.restore();

  // nebula glows
  ctx.save();
  // warm orange top‑left
  const gradWarm = ctx.createRadialGradient(150, 150, 50, 150, 150, 300);
  gradWarm.addColorStop(0, "rgba(255,150,0,0.09)");
  gradWarm.addColorStop(1, "rgba(255,150,0,0)");
  ctx.fillStyle = gradWarm;
  ctx.fillRect(0, 0, vw, vh);
  // cool teal bottom‑right
  const gradCool = ctx.createRadialGradient(
    vw - 150,
    vh - 150,
    50,
    vw - 150,
    vh - 150,
    300
  );
  gradCool.addColorStop(0, "rgba(0,200,180,0.09)");
  gradCool.addColorStop(1, "rgba(0,200,180,0)");
  ctx.fillStyle = gradCool;
  ctx.fillRect(0, 0, vw, vh);
  ctx.restore();
}

function drawPlanets(ctx, world, camera) {
  const { width, height } = ctx.canvas;
  const vw = width / (camera.zoom || 1);
  const vh = height / (camera.zoom || 1);

  // planets
  world.planets?.forEach((p) => {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx + p.radius < 0 || sy + p.radius < 0 || sx - p.radius > vw || sy - p.radius > vh) return;

    ctx.save();
    // glow
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.shadowBlur = 0;

    // dark rim
    ctx.lineWidth = 4;
    ctx.strokeStyle = shadeColor(p.color, -30);
    ctx.stroke();

    // highlight crescent
    ctx.beginPath();
    ctx.arc(sx - p.radius * 0.3, sy - p.radius * 0.3, p.radius * 0.7, Math.PI * 0.2, Math.PI * 1.2);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fill();

    // label (clamped so it never clips off the canvas edge)
    ctx.font = "bold 20px sans-serif";
    ctx.fillStyle = CONFIG.palette.hudCream;
    ctx.textAlign = "center";
    const labelX = Math.max(70, Math.min(vw - 70, sx));
    ctx.fillText(p.name, labelX, sy - p.radius - 10);

    // scanned tag
    if (p.scanned) {
      ctx.font = "16px sans-serif";
      ctx.fillStyle = CONFIG.palette.accent;
      ctx.fillText("SCANNED", labelX, sy - p.radius - 30);
    }
    ctx.restore();
  });

  // derelict sites (grey diamonds) — world.sites per the shared contract
  world.sites?.forEach((d) => {
    const sx = d.x - camera.x;
    const sy = d.y - camera.y;
    if (sx < -10 || sy < -10 || sx > vw + 10 || sy > vh + 10) return;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#777777";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.rotate(-Math.PI / 4);
    ctx.translate(-sx, -sy);

    ctx.font = "16px sans-serif";
    ctx.fillStyle = CONFIG.palette.hudCream;
    ctx.textAlign = "left";
    ctx.fillText(d.name, sx + 10, sy - 8);
    ctx.restore();
  });

  // stations (ringed circles + cross)
  world.stations?.forEach((s) => {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    const r = s.radius || 30;
    if (sx + r < 0 || sy + r < 0 || sx - r > vw || sy - r > vh) return;

    ctx.save();
    // outer ring
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.strokeStyle = CONFIG.palette.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // inner solid disc
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = "#222222";
    ctx.fill();

    // cross marker
    ctx.strokeStyle = CONFIG.palette.hudCream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.4, sy);
    ctx.lineTo(sx + r * 0.4, sy);
    ctx.moveTo(sx, sy - r * 0.4);
    ctx.lineTo(sx, sy + r * 0.4);
    ctx.stroke();

    // label
    ctx.font = "bold 16px sans-serif";
    ctx.fillStyle = CONFIG.palette.accent;
    ctx.textAlign = "center";
    ctx.fillText("REFUEL", sx, sy + r + 18);
    ctx.restore();
  });
}

function drawShip(ctx, ship, camera) {
  const { width, height } = ctx.canvas;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const angle = ship.angle ?? 0; // radians

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);

  // triangle silhouette, nose at +x so rotate(angle) matches the
  // cos/sin thrust convention in Ship.thrust (angle 0 = facing right).
  // Large on purpose: the hero must read at 300px (320x180).
  const len = 68,
    w = 44;
  ctx.shadowColor = CONFIG.palette.accent;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(len / 2, 0);
  ctx.lineTo(-len / 2, w / 2);
  ctx.lineTo(-len / 2, -w / 2);
  ctx.closePath();
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = CONFIG.palette.accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  // cockpit dot
  ctx.beginPath();
  ctx.arc(len * 0.2, 0, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // exhaust flame (driven by ship.exhaust, which Ship sets while thrusting)
  if (ship.exhaust > 0) {
    const exLen = 20 + ship.exhaust * 30;
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.lineTo(-len / 2 - exLen, w * 0.3);
    ctx.lineTo(-len / 2 - exLen, -w * 0.3);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,140,0,0.8)";
    ctx.fill();
  }

  // thin thrust trail
  if (ship.exhaust > 0) {
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.lineTo(-len / 2 - ship.exhaust * 40, 0);
    ctx.strokeStyle = "rgba(255,200,100,0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

function drawHUD(ctx, ship, log, cargo, objective, world) {
  const { width, height } = ctx.canvas;
  const pad = 20;
  // cargo may be passed as a plain number (ship.cargo) or {amount, capacity}
  const cargoValue = typeof cargo === "number" ? cargo : cargo?.amount ?? 0;
  const cargoCap = typeof cargo === "object" && cargo?.capacity ? `/${cargo.capacity}` : "";
  // objective may be a count or {found, total}; catalog total is 9
  const found = typeof objective === "number" ? objective : objective?.found ?? 0;
  const total = typeof objective === "object" && objective?.total ? objective.total : 9;

  ctx.save();

  // fuel bar
  const fuelW = 260,
    fuelH = 26;
  ctx.fillStyle = "#333";
  ctx.fillRect(pad, pad, fuelW, fuelH);
  ctx.fillStyle = CONFIG.palette.accent;
  const fuelPct = Math.max(0, Math.min(1, ship.fuel / CONFIG.fuel.start));
  ctx.fillRect(pad, pad, fuelW * fuelPct, fuelH);
  ctx.strokeStyle = CONFIG.palette.hudCream;
  ctx.strokeRect(pad, pad, fuelW, fuelH);
  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.textAlign = "left";
  ctx.fillText(`FUEL ${Math.round(fuelPct * 100)}%`, pad + 6, pad + 18);

  // oxygen bar below fuel
  const oxyY = pad + fuelH + 10;
  ctx.fillStyle = "#333";
  ctx.fillRect(pad, oxyY, fuelW, fuelH);
  ctx.fillStyle = CONFIG.palette.teal;
  const oxyPct = Math.max(0, Math.min(1, ship.oxygen / CONFIG.oxygenSeconds));
  ctx.fillRect(pad, oxyY, fuelW * oxyPct, fuelH);
  ctx.strokeStyle = CONFIG.palette.hudCream;
  ctx.strokeRect(pad, oxyY, fuelW, fuelH);
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fillText(`OXYGEN ${Math.round(oxyPct * 100)}%`, pad + 6, oxyY + 18);

  // cargo figure
  const cargoX = pad;
  const cargoY = oxyY + fuelH + 30;
  ctx.font = "bold 28px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fillText(`CARGO ${cargoValue}${cargoCap}t`, cargoX, cargoY);

  // objective line
  const objY = cargoY + 30;
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(`CATALOG ${found}/${total}`, cargoX, objY);

  // minimap top-right: panel + border + planet dots in minimap pixels
  // (NOT world-scaled 2px rects -- those were invisible, a black box).
  const miniW = 210,
    miniH = 146;
  const miniX = width - miniW - pad,
    miniY = pad;
  ctx.save();
  ctx.fillStyle = "rgba(8, 12, 30, 0.92)";
  ctx.fillRect(miniX, miniY, miniW, miniH);
  ctx.strokeStyle = CONFIG.palette.hudCream;
  ctx.lineWidth = 2;
  ctx.strokeRect(miniX, miniY, miniW, miniH);
  ctx.font = "bold 14px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.textAlign = "left";
  ctx.fillText("MAP", miniX + 6, miniY + 16);
  const mScale = Math.min((miniW - 8) / CONFIG.worldWidth, (miniH - 24) / CONFIG.worldHeight);
  const mOX = miniX + 4,
    mOY = miniY + 20;
  // planets as coloured dots (only when the caller passes world as 6th arg)
  world?.planets?.forEach((p) => {
    ctx.beginPath();
    ctx.arc(mOX + p.x * mScale, mOY + p.y * mScale, 5, 0, Math.PI * 2);
    ctx.fillStyle = p.scanned ? p.color : "#888888";
    ctx.fill();
  });
  world?.stations?.forEach((s) => {
    ctx.strokeStyle = CONFIG.palette.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(mOX + s.x * mScale - 4, mOY + s.y * mScale - 4, 8, 8);
  });
  // ship marker: bright triangle, 12px
  ctx.save();
  ctx.translate(mOX + ship.x * mScale, mOY + ship.y * mScale);
  ctx.rotate(ship.angle ?? 0);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-6, 5);
  ctx.lineTo(-6, -5);
  ctx.closePath();
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // discovery log bottom-left with a dark backing panel for contrast
  const logLines = Math.min(6, log.entries.length);
  const logX = pad,
    logY = height - pad - 16 * logLines;
  if (logLines > 0) {
    ctx.fillStyle = "rgba(5, 8, 20, 0.65)";
    ctx.fillRect(logX - 8, logY - 18, 640, logLines * 18 + 12);
  }
  ctx.font = "16px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.textAlign = "left";
  for (let i = 0; i < logLines; i++) {
    const entry = log.entries[i];
    ctx.fillText(entry, logX, logY + i * 18);
  }

  ctx.restore();
}

function drawBanner(ctx, title, sub) {
  const { width, height } = ctx.canvas;
  const bannerW = width * 0.8,
    bannerH = 120;
  const x = (width - bannerW) / 2,
    y = height * 0.3;

  ctx.save();
  // dark backing
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x, y, bannerW, bannerH);

  // title
  ctx.font = "bold 44px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.textAlign = "center";
  ctx.fillText(title, width / 2, y + 60);

  // subtitle
  ctx.font = "20px sans-serif";
  ctx.fillStyle = CONFIG.palette.accent;
  ctx.fillText(sub, width / 2, y + 95);
  ctx.restore();
}

function drawTitleScreen(ctx) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.fillStyle = CONFIG.palette.deepSpace;
  ctx.fillRect(0, 0, width, height);

  // main title
  ctx.font = "bold 64px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.textAlign = "center";
  ctx.fillText("KARANG ANTARIKSA", width / 2, height * 0.35);

  // subtitle
  ctx.font = "24px sans-serif";
  ctx.fillStyle = CONFIG.palette.accent;
  ctx.fillText("SALVAGE RUN — a space exploration game", width / 2, height * 0.42);

  // instructions
  ctx.font = "20px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fillText(
    "WASD / Arrows thrust — SPACE scan — E mine — R restart",
    width / 2,
    height * 0.55
  );

  // press enter
  ctx.font = "22px sans-serif";
  ctx.fillStyle = CONFIG.palette.accent;
  ctx.fillText("Press ENTER to launch", width / 2, height * 0.65);
  ctx.restore();
}

function drawEndScreen(ctx, won, stats) {
  const { width, height } = ctx.canvas;
  const panelW = 460,
    panelH = 300;
  const x = (width - panelW) / 2,
    y = (height - panelH) / 2;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.8)";
  ctx.fillRect(x, y, panelW, panelH);

  ctx.textAlign = "center";
  ctx.font = "bold 36px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fillText(won ? "CATALOG COMPLETE" : "SIGNAL LOST", width / 2, y + 70);

  ctx.font = "22px sans-serif";
  ctx.fillStyle = CONFIG.palette.accent;
  const lines = [
    `Cargo: ${stats.cargo}t`,
    `Discoveries: ${stats.discoveries}${stats.total ? `/${stats.total}` : ""}`,
    `Time: ${stats.time}`
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, y + 120 + i * 30);
  });

  ctx.font = "20px sans-serif";
  ctx.fillStyle = CONFIG.palette.hudCream;
  ctx.fillText("Press R to fly again", width / 2, y + panelH - 40);
  ctx.restore();
}

// utility to darken/lighten hex colors
function shadeColor(color, percent) {
  let R = parseInt(color.substring(1, 3), 16);
  let G = parseInt(color.substring(3, 5), 16);
  let B = parseInt(color.substring(5, 7), 16);
  R = Math.min(255, Math.max(0, R + (R * percent) / 100));
  G = Math.min(255, Math.max(0, G + (G * percent) / 100));
  B = Math.min(255, Math.max(0, B + (B * percent) / 100));
  return "#" + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
}

export {
  drawWorld,
  drawPlanets,
  drawShip,
  drawHUD,
  drawBanner,
  drawTitleScreen,
  drawEndScreen,
};
