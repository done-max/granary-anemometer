import { PALETTE } from "./constants.js";

const THEMES = {
  dawn: { indoor: false, top: "#5792B0", mid: "#8EC3D8", horizon: "#F2D59B", sun: true, hills: ["#6E8B74", "#5F7A61", "#C79C3E"] },
  exterior: { indoor: false, top: "#4B86A8", mid: "#7DB3CA", horizon: "#D8E4CE", sun: true, hills: ["#6B8A70", "#557258", "#CFA446"] },
  catwalk: { indoor: false, top: "#486C82", mid: "#7299AE", horizon: "#C5D5D0", sun: false, hills: ["#597165", "#485E52", "#9E8D4D"] },
  yard: { indoor: false, top: "#6A8EA6", mid: "#B0B9A4", horizon: "#E9C77B", sun: true, hills: ["#708260", "#5A6C4B", "#D19A36"] },
  windy: { indoor: false, top: "#3C6E86", mid: "#639BB2", horizon: "#C4DCD6", sun: false, hills: ["#547568", "#436054", "#B39445"] },
  walkway: { indoor: false, top: "#2E3E56", mid: "#6D6A7C", horizon: "#D88E52", sun: true, hills: ["#3F4F4D", "#31403C", "#8C6536"] },
  interior: { indoor: true, top: "#1B2028", mid: "#262D38", horizon: "#323A47", lamp: "rgba(244, 201, 93, 0.24)" },
  storage: { indoor: true, top: "#14181F", mid: "#1E242E", horizon: "#28303D", lamp: "rgba(217, 107, 39, 0.22)" },
  foundry: { indoor: true, top: "#1F1B1D", mid: "#2E2524", horizon: "#473126", lamp: "rgba(232, 122, 48, 0.28)" },
  storm: { indoor: false, top: "#2C4356", mid: "#4E7087", horizon: "#B5C4B1", sun: true, hills: ["#435852", "#354942", "#9D8442"] },
};

/**
 * 2D Industrial-Farm World Renderer with parallax layers, cylindrical silos,
 * grain elevators, rotating anemometers, auger hoppers, and 10 level themes.
 */
export class WorldRenderer {
  constructor() {
    this.camera = { x: 0, y: 0, shake: 0 };
    this.time = 0;
    this._cachedSky = { key: "", grad: null };
    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: i * 260 + Math.random() * 120,
      y: 55 + (i % 3) * 52 + Math.random() * 20,
      scale: 0.75 + (i % 4) * 0.22,
      speed: 8 + (i % 3) * 5,
    }));
    this.motes = Array.from({ length: 28 }, () => ({
      x: Math.random() * 1800,
      y: Math.random() * 900,
      r: 1.2 + Math.random() * 2,
      speedX: 12 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  _clampCamera(targetX, targetY, level, viewW, viewH) {
    const maxCamX = Math.max(0, level.width - viewW);
    const maxCamY = Math.max(0, level.height - viewH);
    // Keep camera inside level bounds; if viewport exceeds level, pin to 0 so ground stays anchored
    return {
      x: Math.max(0, Math.min(maxCamX, targetX)),
      y: Math.max(0, Math.min(maxCamY, targetY)),
    };
  }

  resetCamera(player, level, viewW, viewH) {
    const clamped = this._clampCamera(player.x - viewW * 0.4, player.y - viewH * 0.55, level, viewW, viewH);
    this.camera.x = clamped.x;
    this.camera.y = clamped.y;
    this.camera.shake = 0;
  }

  triggerShake(amount = 6) {
    this.camera.shake = Math.max(this.camera.shake, amount);
  }

  update(dt, player, level, viewW, viewH) {
    this.time += dt;
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 2400) c.x = -260;
    }

    const targetX = player.x + player.w * 0.5 + player.facing * 55 - viewW * 0.5;
    const targetY = player.y + player.h * 0.5 - viewH * 0.56;
    const clamped = this._clampCamera(targetX, targetY, level, viewW, viewH);

    const smooth = 1 - Math.exp(-8 * dt);
    this.camera.x += (clamped.x - this.camera.x) * smooth;
    this.camera.y += (clamped.y - this.camera.y) * smooth;

    if (this.camera.shake > 0) {
      this.camera.shake = Math.max(0, this.camera.shake - dt * 28);
    }
  }

  render(ctx, viewW, viewH, state) {
    const { level, player, platforms, updrafts, gauges, valves, vents, machinery = [], particles } = state;

    const shakeX = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake * 2 : 0;
    const shakeY = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake * 2 : 0;
    const camX = this.camera.x + shakeX;
    const camY = this.camera.y + shakeY;

    // 1. Theme-aware Sky or Indoor Machinery Backdrop
    this._drawBackdrop(ctx, viewW, viewH, camX, camY, level.theme || "dawn");

    ctx.save();
    ctx.translate(-camX, -camY);

    // 2. Background Silos, Grain Elevators & Interconnected Chutes
    for (const silo of level.silos || []) {
      this._drawSilo(ctx, silo);
    }
    for (const elev of level.elevators || []) {
      this._drawGrainElevator(ctx, elev);
    }
    for (const chute of level.chutes || []) {
      this._drawChutePipe(ctx, chute);
    }

    // 3. Wind Updraft Chutes
    for (const draft of updrafts) {
      this._drawUpdraft(ctx, draft);
    }

    // 4. Platforms, Moving Auger Hoppers, Moving Platforms, Temporary Platforms & Blocked Passages
    for (const plat of platforms) {
      if (plat.isHopper) {
        this._drawAugerHopper(ctx, plat);
      } else if (plat.isMovingPlatform) {
        this._drawMovingPlatform(ctx, plat);
      } else if (plat.isTemporary) {
        this._drawTemporaryPlatform(ctx, plat);
      } else if (plat.isBlockedPassage) {
        this._drawBlockedPassage(ctx, plat);
      } else {
        this._drawPlatform(ctx, plat);
      }
    }

    // 5. Steam Vents & Rotating Machinery
    for (const vent of vents) {
      this._drawSteamVent(ctx, vent);
    }
    for (const machine of machinery) {
      this._drawRotatingMachinery(ctx, machine);
    }

    // 6. Chute Diverter Valves
    for (const valve of valves) {
      this._drawValve(ctx, valve);
    }

    // 7. Anemometer Gauges
    for (const gauge of gauges) {
      this._drawAnemometerGauge(ctx, gauge);
    }

    // 8. Contact shadow under player
    this._drawPlayerShadow(ctx, player, platforms);

    // 9. Player Character
    player.draw(ctx);

    // 10. Particles
    particles.draw(ctx);

    // 11. Floating sunlit chaff/dust motes
    this._drawMotes(ctx, camX, camY, viewW, viewH);

    ctx.restore();
  }

  _drawBackdrop(ctx, viewW, viewH, camX, camY, themeKey = "dawn") {
    const theme = THEMES[themeKey] || THEMES.dawn;

    // Cached vertical sky/hall gradient
    const gradKey = `${themeKey}_${Math.round(viewH)}`;
    if (this._cachedSky.key !== gradKey) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      skyGrad.addColorStop(0, theme.top);
      skyGrad.addColorStop(0.58, theme.mid);
      skyGrad.addColorStop(1, theme.horizon);
      this._cachedSky.key = gradKey;
      this._cachedSky.grad = skyGrad;
    }
    ctx.fillStyle = this._cachedSky.grad;
    ctx.fillRect(0, 0, viewW, viewH);

    if (theme.indoor) {
      // Indoor vaulted steel girders & industrial wall paneling
      ctx.strokeStyle = "rgba(58, 66, 78, 0.48)";
      ctx.lineWidth = 6;
      const beamSpacing = 260;
      const startBeam = -((camX * 0.35) % beamSpacing);
      for (let bx = startBeam; bx < viewW + beamSpacing; bx += beamSpacing) {
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, viewH);
        ctx.stroke();

        // Overhead warm industrial lamp cone
        const lamp = ctx.createRadialGradient(bx + beamSpacing * 0.5, 45, 6, bx + beamSpacing * 0.5, 160, 220);
        lamp.addColorStop(0, theme.lamp);
        lamp.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lamp;
        ctx.beginPath();
        ctx.arc(bx + beamSpacing * 0.5, 160, 220, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(bx + beamSpacing * 0.5 - 14, 18, 28, 8);
      }

      // Horizontal structural catwalk truss in background
      ctx.fillStyle = "rgba(31, 36, 43, 0.55)";
      ctx.fillRect(0, viewH * 0.34, viewW, 14);
      ctx.fillRect(0, viewH * 0.68, viewW, 18);
      return;
    }

    // Outdoor sun & atmospheric halo
    if (theme.sun) {
      const sunX = viewW * 0.78 - camX * 0.03;
      const sunY = viewH * 0.22 - camY * 0.02;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 170);
      sunHalo.addColorStop(0, "rgba(247, 217, 136, 0.92)");
      sunHalo.addColorStop(0.35, "rgba(244, 201, 93, 0.32)");
      sunHalo.addColorStop(1, "rgba(244, 201, 93, 0)");
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 170, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drifting 2D clouds
    ctx.fillStyle = "rgba(246, 239, 224, 0.62)";
    for (const c of this.clouds) {
      const cx = ((c.x - camX * 0.12) % (viewW + 320)) - 140;
      const cy = c.y - camY * 0.04;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.arc(28, -8, 32, 0, Math.PI * 2);
      ctx.arc(60, 0, 24, 0, Math.PI * 2);
      ctx.arc(28, 10, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Far agricultural hills (parallax 0.15)
    this._drawHillLayer(ctx, viewW, viewH, camX * 0.15, viewH * 0.72, 48, 0.0032, theme.hills[0], 0);
    // Distant windmills & silos on far ridge
    const ridgeBaseY = viewH * 0.74;
    for (let i = 0; i < 4; i++) {
      const wx = ((i * 420 + 180 - camX * 0.2) % (viewW + 500)) - 150;
      this._drawDistantWindmill(ctx, wx, ridgeBaseY - 12, 0.7 + (i % 2) * 0.2);
    }

    // Mid-ground muted green & golden wheat fields (parallax 0.28 / 0.42)
    this._drawHillLayer(ctx, viewW, viewH, camX * 0.28, viewH * 0.81, 34, 0.0048, theme.hills[1], 1.8);
    this._drawHillLayer(ctx, viewW, viewH, camX * 0.42, viewH * 0.89, 22, 0.0065, theme.hills[2], 3.1);

    // Subtle ambient wind ribbons
    ctx.strokeStyle = "rgba(246, 239, 224, 0.22)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const wx = ((this.time * (95 + i * 18) + i * 310) % (viewW + 200)) - 100;
      const wy = 90 + i * 95 + Math.sin(this.time * 2 + i) * 10;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 48, wy);
      ctx.stroke();
    }
  }

  _drawHillLayer(ctx, viewW, viewH, offset, baseY, amp, freq, color, phase) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let x = 0; x <= viewW + 24; x += 24) {
      const y =
        baseY +
        Math.sin((x + offset) * freq + phase) * amp +
        Math.cos((x + offset) * freq * 0.5) * (amp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();
  }

  _drawDistantWindmill(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(43, 49, 59, 0.42)";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-4, -56);
    ctx.lineTo(4, -56);
    ctx.lineTo(10, 0);
    ctx.closePath();
    ctx.fill();

    ctx.translate(0, -54);
    ctx.rotate(this.time * 0.7);
    ctx.strokeStyle = "rgba(43, 49, 59, 0.48)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -26);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSilo(ctx, silo) {
    const { x, y, w, h, accent = PALETTE.orange } = silo;

    // Subtle drop shadow behind silo
    ctx.fillStyle = "rgba(20, 24, 29, 0.22)";
    ctx.fillRect(x + 10, y + 8, w, h);

    // Cylindrical metallic body gradient
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, "#4B5563");
    grad.addColorStop(0.28, "#8C98A6");
    grad.addColorStop(0.55, "#6A7583");
    grad.addColorStop(1, "#333A44");

    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Horizontal corrugated rings & rivets
    ctx.strokeStyle = "rgba(31, 36, 43, 0.35)";
    ctx.lineWidth = 2;
    for (let ry = y + 36; ry < y + h; ry += 38) {
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
      ctx.stroke();
    }

    // Painted industrial band
    ctx.fillStyle = accent;
    ctx.fillRect(x, y + 26, w, 18);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x, y + 44, w, 4);

    // Conical corrugated roof
    const roofH = Math.min(54, w * 0.36);
    const roofGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    roofGrad.addColorStop(0, "#3A424E");
    roofGrad.addColorStop(0.35, "#748190");
    roofGrad.addColorStop(1, "#262B33");
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + w * 0.5, y - roofH);
    ctx.lineTo(x + w + 8, y);
    ctx.closePath();
    ctx.fill();

    // Roof cap & vent
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x + w * 0.5 - 8, y - roofH - 8, 16, 10);

    // Silo inspection windows
    for (let wy = y + 72; wy < y + h - 50; wy += 90) {
      ctx.fillStyle = PALETTE.charcoal;
      ctx.beginPath();
      ctx.roundRect(x + w * 0.5 - 10, wy, 20, 26, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(244, 201, 93, 0.35)";
      ctx.beginPath();
      ctx.roundRect(x + w * 0.5 - 6, wy + 4, 12, 18, 2);
      ctx.fill();
    }
  }

  _drawGrainElevator(ctx, elev) {
    const { x, y, w = 36, h } = elev;
    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = PALETTE.steel;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Animated elevator buckets moving upward
    const offset = (this.time * 48) % 32;
    ctx.fillStyle = PALETTE.gold;
    for (let by = y + h - offset; by > y + 12; by -= 32) {
      ctx.fillRect(x + 6, by, w - 12, 8);
    }

    // Top pulley housing
    ctx.fillStyle = PALETTE.orange;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y, w * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.charcoal;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawChutePipe(ctx, chute) {
    const { x1, y1, x2, y2, width = 16 } = chute;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = PALETTE.charcoal;
    ctx.lineWidth = width + 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.steel;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Flowing golden grain dashes
    ctx.strokeStyle = PALETTE.goldSoft;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 18]);
    ctx.lineDashOffset = -this.time * 55;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawPlatform(ctx, plat) {
    const { x, y, w, h, oneWay, style = "catwalk" } = plat;

    if (style === "ground") {
      // Earth & turf foundation
      ctx.fillStyle = PALETTE.charcoal;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = PALETTE.greenDark;
      ctx.fillRect(x, y, w, 12);
      ctx.fillStyle = PALETTE.greenLight;
      ctx.fillRect(x, y, w, 4);
      return;
    }

    if (oneWay) {
      // Elevated steel catwalk with truss bracing
      ctx.fillStyle = PALETTE.charcoalMid;
      ctx.fillRect(x, y, w, 8);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(x, y, w, 3);

      // Truss cross-bracing
      ctx.strokeStyle = PALETTE.steel;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let tx = x; tx < x + w - 16; tx += 22) {
        ctx.moveTo(tx, y + 8);
        ctx.lineTo(tx + 11, y + 18);
        ctx.lineTo(tx + 22, y + 8);
      }
      ctx.stroke();
      return;
    }

    // Solid industrial steel girder / deck
    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();

    ctx.fillStyle = PALETTE.orange;
    ctx.fillRect(x, y, w, 5);
    ctx.strokeStyle = PALETTE.charcoal;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Rivets
    ctx.fillStyle = PALETTE.steelLight;
    for (let rx = x + 12; rx < x + w - 8; rx += 28) {
      ctx.beginPath();
      ctx.arc(rx, y + 12, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawAugerHopper(ctx, hopper) {
    const { x, y, w, h, screwPhase } = hopper;

    // Hopper tray
    ctx.fillStyle = PALETTE.orange;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h - 6, 4);
    ctx.fill();

    // Top deck grip
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x + 4, y, w - 8, 4);

    // Auger screw housing underneath
    ctx.fillStyle = PALETTE.charcoal;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + h - 9, w - 12, 9, 4);
    ctx.fill();

    // Animated helical auger teeth
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 8, y + h - 8, w - 16, 7);
    ctx.clip();
    ctx.strokeStyle = PALETTE.steelLight;
    ctx.lineWidth = 3;
    const offset = (screwPhase * 8) % 16;
    for (let sx = x - 16 + offset; sx < x + w + 16; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, y + h - 9);
      ctx.lineTo(sx + 8, y + h);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawUpdraft(ctx, draft) {
    const { x, y, w, h, active, flowPhase } = draft;

    // Chute emitter base
    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.fillRect(x + 4, y + h - 14, w - 8, 14);
    ctx.fillStyle = active ? PALETTE.skyMid : PALETTE.steel;
    ctx.fillRect(x + 8, y + h - 16, w - 16, 4);

    if (!active) {
      ctx.strokeStyle = "rgba(108, 166, 193, 0.25)";
      ctx.setLineDash([5, 6]);
      ctx.strokeRect(x + 4, y, w - 8, h - 14);
      ctx.setLineDash([]);
      return;
    }

    // Glowing air column
    const grad = ctx.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, "rgba(184, 220, 232, 0.34)");
    grad.addColorStop(1, "rgba(184, 220, 232, 0.04)");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h - 14);

    // Rising wind streaks
    ctx.strokeStyle = "rgba(246, 239, 224, 0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const lx = x + 10 + ((w - 20) / 3) * i;
      const travel = ((flowPhase * 34 + i * 55) % (h - 30));
      const ly = y + h - 18 - travel;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, Math.max(y, ly - 24));
      ctx.stroke();
    }
  }

  _drawValve(ctx, valve) {
    const cx = valve.x + valve.w * 0.5;
    const cy = valve.y + valve.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(valve.spinAngle);

    // Valve wheel
    ctx.strokeStyle = valve.activated ? PALETTE.greenLight : PALETTE.orangeBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -14);
      ctx.stroke();
    }

    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawAnemometerGauge(ctx, gauge) {
    const cx = gauge.x + gauge.w * 0.5;
    const bottomY = gauge.y + gauge.h;

    // Expanding golden lock ring on calibration match
    if (gauge.lockRing > 0) {
      const r = 18 + (1 - gauge.lockRing) * 34;
      ctx.strokeStyle = `rgba(242, 183, 5, ${gauge.lockRing})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, gauge.y + 32, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Visual wind-flow streaks passing through the tower
    ctx.save();
    ctx.strokeStyle = gauge.calibrated ? "rgba(242, 183, 5, 0.45)" : "rgba(184, 220, 232, 0.45)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const flowX = ((this.time * 90 + i * 26) % 78) - 39;
      const flowY = gauge.y + 8 + i * 11;
      ctx.beginPath();
      ctx.moveTo(cx + flowX - 10, flowY);
      ctx.lineTo(cx + flowX + 10, flowY);
      ctx.stroke();
    }
    ctx.restore();

    // Mast pole
    ctx.fillStyle = PALETTE.charcoal;
    ctx.fillRect(cx - 3, gauge.y + 18, 6, gauge.h - 18);

    // Base mounting plate
    ctx.fillStyle = PALETTE.steel;
    ctx.fillRect(cx - 14, bottomY - 6, 28, 6);

    // Adjustable tilted rotor vane + spinning 3-cup anemometer
    ctx.save();
    ctx.translate(cx, gauge.y + 15);
    ctx.rotate(gauge.vaneAngle);

    // Angle indicator arm
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-2, -14, 4, 16);

    const armLen = 19;
    for (let i = 0; i < 3; i++) {
      const ang = gauge.rotorAngle + (i * Math.PI * 2) / 3;
      const px = Math.cos(ang) * armLen;
      const py = -12 + Math.sin(ang) * 5;
      ctx.strokeStyle = PALETTE.steelLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = gauge.calibrated ? PALETTE.greenLight : PALETTE.orangeBright;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Analog wind-speed dial gauge
    const dialY = gauge.y + 42;
    ctx.fillStyle = gauge.calibrated
      ? "rgba(95, 122, 97, 0.4)"
      : `rgba(217, 107, 39, ${0.22 + 0.14 * Math.sin(gauge.pulse)})`;
    ctx.beginPath();
    ctx.arc(cx, dialY, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.charcoal;
    ctx.beginPath();
    ctx.arc(cx, dialY, 16, 0, Math.PI * 2);
    ctx.fill();

    // Target zone green arc
    const toAngle = (knots) => -Math.PI * 1.15 + (Math.min(45, Math.max(5, knots)) / 45) * Math.PI * 1.3;
    const targetAng = toAngle(gauge.targetKnots);
    ctx.strokeStyle = PALETTE.greenLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, dialY, 12.5, targetAng - 0.22, targetAng + 0.22);
    ctx.stroke();

    // Outer bezel
    ctx.strokeStyle = gauge.calibrated ? PALETTE.greenLight : PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, dialY, 16, 0, Math.PI * 2);
    ctx.stroke();

    // Real-time gauge needle
    const needleAng = toAngle(gauge.displayKnots);
    ctx.strokeStyle = gauge.calibrated ? PALETTE.gold : PALETTE.danger;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, dialY);
    ctx.lineTo(cx + Math.cos(needleAng) * 11.5, dialY + Math.sin(needleAng) * 11.5);
    ctx.stroke();

    // Real-time numeric readout & angle badge above rotor
    const angleDeg = gauge.angleIndex * 45;
    const readout = `${Math.round(gauge.displayKnots)}/${gauge.targetKnots}kn · ${angleDeg}°`;
    ctx.font = "bold 11px Segoe UI, sans-serif";
    const textW = ctx.measureText(readout).width + 12;
    ctx.fillStyle = gauge.calibrated ? "rgba(67, 89, 69, 0.92)" : "rgba(31, 36, 43, 0.9)";
    ctx.beginPath();
    ctx.roundRect(cx - textW * 0.5, gauge.y - 26, textW, 18, 6);
    ctx.fill();
    ctx.strokeStyle = gauge.calibrated ? PALETTE.greenLight : PALETTE.gold;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = gauge.calibrated ? "#DDF2D1" : PALETTE.cream;
    ctx.textAlign = "center";
    ctx.fillText(readout, cx, gauge.y - 13);

    if (gauge.playerNear) {
      const prompt = gauge.calibrated ? "LOCKED ✓ ([E] ADJUST)" : "[E] ROTATE ROTOR";
      const pW = ctx.measureText(prompt).width + 14;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.roundRect(cx - pW * 0.5, gauge.y - 48, pW, 18, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.charcoal;
      ctx.fillText(prompt, cx, gauge.y - 35);
    }
    ctx.textAlign = "left";
  }

  _drawMovingPlatform(ctx, plat) {
    // Guide rail line
    ctx.save();
    ctx.strokeStyle = "rgba(58, 66, 78, 0.55)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(plat.startX + plat.w * 0.5, plat.startY + plat.h * 0.5);
    ctx.lineTo(plat.endX + plat.w * 0.5, plat.endY + plat.h * 0.5);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.beginPath();
    ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.skyMid;
    ctx.fillRect(plat.x + 4, plat.y, plat.w - 8, 4);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
  }

  _drawTemporaryPlatform(ctx, plat) {
    if (plat.state === "collapsed") {
      ctx.save();
      ctx.strokeStyle = "rgba(242, 183, 5, 0.35)";
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      ctx.restore();
      return;
    }

    const drawX = plat.x + (plat.shakeOffset || 0);
    ctx.fillStyle = plat.state === "shaking" ? PALETTE.orangeBright : PALETTE.steel;
    ctx.beginPath();
    ctx.roundRect(drawX, plat.y, plat.w, plat.h, 3);
    ctx.fill();

    // Perforated grate slots
    ctx.fillStyle = PALETTE.charcoal;
    for (let gx = drawX + 8; gx < drawX + plat.w - 10; gx += 14) {
      ctx.fillRect(gx, plat.y + 5, 7, 8);
    }
    ctx.fillStyle = plat.state === "shaking" ? PALETTE.danger : PALETTE.goldSoft;
    ctx.fillRect(drawX, plat.y, plat.w, 3);
  }

  _drawBlockedPassage(ctx, gate) {
    const visibleH = gate.h * (1 - gate.openProgress * 0.92);
    if (visibleH <= 4) return;

    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.fillRect(gate.x, gate.y, gate.w, visibleH);

    // Hazard stripes
    ctx.save();
    ctx.beginPath();
    ctx.rect(gate.x, gate.y, gate.w, visibleH);
    ctx.clip();
    ctx.fillStyle = PALETTE.orange;
    for (let sy = gate.y - 20; sy < gate.y + visibleH + 20; sy += 22) {
      ctx.beginPath();
      ctx.moveTo(gate.x, sy);
      ctx.lineTo(gate.x + gate.w, sy + 12);
      ctx.lineTo(gate.x + gate.w, sy + 20);
      ctx.lineTo(gate.x, sy + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(gate.x, gate.y, gate.w, visibleH);
  }

  _drawRotatingMachinery(ctx, machine) {
    ctx.save();
    ctx.translate(machine.x, machine.y);

    // Subtle danger boundary ring
    ctx.strokeStyle = "rgba(217, 75, 61, 0.25)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, machine.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(machine.angle);

    // Rotating industrial blades
    for (let i = 0; i < machine.blades; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / machine.blades);
      ctx.fillStyle = PALETTE.steel;
      ctx.fillRect(-5, -machine.radius, 10, machine.radius);
      ctx.fillStyle = PALETTE.orangeBright;
      ctx.fillRect(-6, -machine.radius, 12, 12);
      ctx.restore();
    }

    // Center axle hub
    ctx.fillStyle = PALETTE.charcoal;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSteamVent(ctx, vent) {
    // Pipe nozzle
    ctx.fillStyle = PALETTE.charcoal;
    ctx.fillRect(vent.x + 6, vent.y + vent.h - 14, vent.w - 12, 14);
    ctx.fillStyle = vent.warning ? PALETTE.gold : PALETTE.orangeDeep;
    ctx.fillRect(vent.x + 4, vent.y + vent.h - 16, vent.w - 8, 4);

    if (vent.active) {
      const grad = ctx.createLinearGradient(0, vent.y + vent.h, 0, vent.y);
      grad.addColorStop(0, "rgba(246, 239, 224, 0.85)");
      grad.addColorStop(1, "rgba(246, 239, 224, 0.08)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(vent.x + 4, vent.y, vent.w - 8, vent.h - 14, 12);
      ctx.fill();
    }
  }

  _drawPlayerShadow(ctx, player, platforms) {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h;
    let nearestY = Infinity;

    for (const plat of platforms) {
      if (px >= plat.x && px <= plat.x + plat.w && plat.y >= py - 2) {
        if (plat.y < nearestY) {
          nearestY = plat.y;
        }
      }
    }

    if (nearestY < Infinity && nearestY - py < 220) {
      const factor = 1 - (nearestY - py) / 220;
      ctx.fillStyle = `rgba(20, 24, 29, ${0.32 * factor})`;
      ctx.beginPath();
      ctx.ellipse(px, nearestY + 1, 14 * factor + 3, 4 * factor + 1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawMotes(ctx, camX, camY, viewW, viewH) {
    ctx.fillStyle = "rgba(247, 217, 136, 0.32)";
    for (const m of this.motes) {
      const mx = camX + ((m.x + this.time * m.speedX) % viewW);
      const my = camY + ((m.y + Math.sin(this.time * 1.4 + m.phase) * 18) % viewH);
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
