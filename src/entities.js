import { PALETTE } from "./constants.js";

/**
 * Shared linear/eased shuttle platform base for AugerHopper and MovingPlatform.
 */
class ShuttlePlatform {
  constructor({ x, y, w = 110, h = 24, endX, endY, speed = 85, oneWay = true }) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.endX = endX ?? x;
    this.endY = endY ?? y;
    this.speed = speed;
    this.oneWay = oneWay;
    this.dx = 0;
    this.dy = 0;
    this.t = 0;
    this.dir = 1;
  }

  update(dt) {
    const prevX = this.x;
    const prevY = this.y;
    const dist = Math.hypot(this.endX - this.startX, this.endY - this.startY);
    if (dist > 1) {
      this.t += (this.dir * this.speed * dt) / dist;
      if (this.t >= 1) {
        this.t = 1;
        this.dir = -1;
      } else if (this.t <= 0) {
        this.t = 0;
        this.dir = 1;
      }
      const eased = 0.5 - 0.5 * Math.cos(this.t * Math.PI);
      this.x = this.startX + (this.endX - this.startX) * eased;
      this.y = this.startY + (this.endY - this.startY) * eased;
    }
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
  }
}

/**
 * Moving Auger Hopper platform: carries player smoothly and animates a rotating auger screw.
 */
export class AugerHopper extends ShuttlePlatform {
  constructor(opts) {
    super(opts);
    this.isHopper = true;
    this.screwPhase = 0;
  }

  update(dt) {
    super.update(dt);
    this.screwPhase += dt * 7;
  }
}

/**
 * Standard industrial moving platform on guide rails.
 */
export class MovingPlatform extends ShuttlePlatform {
  constructor(opts) {
    super({ ...opts, oneWay: opts.oneWay ?? false });
    this.isMovingPlatform = true;
  }
}

/**
 * Temporary collapsible grate platform: shakes when stepped on, drops, then reforms.
 */
export class TemporaryPlatform {
  constructor({ x, y, w = 96, h = 18 }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.oneWay = true;
    this.isTemporary = true;
    this.state = "solid"; // "solid" | "shaking" | "collapsed"
    this.timer = 0;
    this.disabled = false;
    this.shakeOffset = 0;
  }

  trigger() {
    if (this.state === "solid") {
      this.state = "shaking";
      this.timer = 0.65;
    }
  }

  update(dt) {
    if (this.state === "shaking") {
      this.timer -= dt;
      this.shakeOffset = Math.sin(this.timer * 55) * 3;
      if (this.timer <= 0) {
        this.state = "collapsed";
        this.timer = 2.2;
        this.disabled = true;
        this.shakeOffset = 0;
      }
    } else if (this.state === "collapsed") {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = "solid";
        this.disabled = false;
      }
    }
  }
}

/**
 * Blocked Silo Passage gate: blocks horizontal movement until a linked valve opens it.
 */
export class BlockedPassage {
  constructor({ id, x, y, w = 28, h = 120, open = false }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.oneWay = false;
    this.isBlockedPassage = true;
    this.open = open;
    this.disabled = open;
    this.openProgress = open ? 1 : 0;
  }

  setOpen(open) {
    this.open = open;
    this.disabled = open;
  }

  update(dt) {
    const target = this.open ? 1 : 0;
    this.openProgress += (target - this.openProgress) * (1 - Math.exp(-8 * dt));
  }
}

/**
 * Rotating Industrial Machinery hazard: spinning paddle/gear arms on a central axle.
 */
export class RotatingMachinery {
  constructor({ x, y, radius = 46, blades = 4, speed = 1.8 }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.blades = blades;
    this.speed = speed;
    this.angle = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.angle += this.speed * dt;
  }

  hitsPlayer(player) {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.radius + 14) return false;
    if (dist < 16) return true;

    // Check proximity to each rotating blade segment
    for (let i = 0; i < this.blades; i++) {
      const a = this.angle + (i * Math.PI * 2) / this.blades;
      const bx = Math.cos(a);
      const by = Math.sin(a);
      const proj = dx * bx + dy * by;
      if (proj >= 0 && proj <= this.radius) {
        const perp = Math.abs(dx * -by + dy * bx);
        if (perp < 15) return true;
      }
    }
    return false;
  }
}

/**
 * Anemometer Gauge station on a silo tower with adjustable 4-angle cup rotor.
 */
export class AnemometerGauge {
  constructor({
    x,
    y,
    targetKnots = 24,
    label = "A-1",
    angleIndex = 0,
    targetAngleIndex = 2,
    readings = null,
  }) {
    this.x = x;
    this.y = y;
    this.w = 64;
    this.h = 74;
    this.targetKnots = targetKnots;
    this.label = label;
    this.angleIndex = angleIndex;
    this.targetAngleIndex = targetAngleIndex;

    // 4 distinct wind readings corresponding to angles 0°, 45°, 90°, 135°
    if (readings && readings.length === 4) {
      this.readings = readings;
    } else {
      const base = [12, 18, 24, 30];
      const mapped = [...base];
      mapped[targetAngleIndex] = targetKnots;
      let fill = 0;
      for (let i = 0; i < 4; i++) {
        if (i === targetAngleIndex) continue;
        while (base[fill] === targetKnots) fill++;
        mapped[i] = base[fill++] ?? targetKnots - 6;
      }
      this.readings = mapped;
    }

    this.calibrated = this.angleIndex === this.targetAngleIndex;
    this.refunded = false;
    this.displayKnots = this.readings[this.angleIndex];
    this.vaneAngle = this._targetVaneAngle();
    this.rotorAngle = Math.random() * Math.PI * 2;
    this.pulse = 0;
    this.playerNear = false;
    this.lockRing = 0;
  }

  _targetVaneAngle() {
    // -45°, 0°, +45°, +90° visual tilt
    return (this.angleIndex - 1) * (Math.PI / 4);
  }

  get currentTargetKnots() {
    return this.readings[this.angleIndex];
  }

  rotateStep() {
    this.angleIndex = (this.angleIndex + 1) % 4;
    this.calibrated = this.angleIndex === this.targetAngleIndex;
    if (this.calibrated) this.lockRing = 1;
    return this.calibrated;
  }

  update(dt) {
    const speed = this.calibrated ? 4.2 : 10.5;
    this.rotorAngle += dt * speed;
    this.pulse += dt * 4;
    if (this.lockRing > 0) {
      this.lockRing = Math.max(0, this.lockRing - dt * 2.2);
    }

    const damp = 1 - Math.exp(-12 * dt);
    this.vaneAngle += (this._targetVaneAngle() - this.vaneAngle) * damp;
    this.displayKnots += (this.currentTargetKnots - this.displayKnots) * damp;
  }
}

/**
 * Chute Diverter Valve: hitting this opens linked wind updrafts or blocked silo passages.
 */
export class ChuteValve {
  constructor({ x, y, targetId }) {
    this.x = x;
    this.y = y;
    this.w = 34;
    this.h = 34;
    this.targetId = targetId;
    this.activated = false;
    this.spinAngle = 0;
  }

  update(dt) {
    const targetAngle = this.activated ? Math.PI * 0.75 : 0;
    this.spinAngle += (targetAngle - this.spinAngle) * (1 - Math.exp(-10 * dt));
  }
}

/**
 * Vertical Pneumatic Chute / Wind Updraft.
 */
export class WindUpdraft {
  constructor({ id, x, y, w = 64, h = 240, active = true }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.active = active;
    this.flowPhase = Math.random() * 10;
  }

  update(dt) {
    if (this.active) {
      this.flowPhase += dt * 5;
    }
  }
}

/**
 * Periodic Steam Vent hazard on industrial pipes.
 */
export class SteamVent {
  constructor({ x, y, w = 36, h = 95, period = 3.2, activeDuration = 1.5, phaseOffset = 0 }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.period = period;
    this.activeDuration = activeDuration;
    this.timer = phaseOffset;
    this.active = false;
    this.warning = false;
  }

  update(dt) {
    this.timer = (this.timer + dt) % this.period;
    this.active = this.timer < this.activeDuration;
    this.warning = !this.active && this.timer > this.period - 0.65;
  }
}

const MAX_PARTICLES = 180;

/**
 * Lightweight 2D particle pool for dust puffs, calibration sparks, and chaff motes.
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  clear() {
    this.particles.length = 0;
  }

  spawn(x, y, count, options = {}) {
    const {
      color = PALETTE.cream,
      speedMin = 30,
      speedMax = 110,
      lifeMin = 0.25,
      lifeMax = 0.6,
      sizeMin = 2.5,
      sizeMax = 5.5,
      gravity = 220,
      angleMin = -Math.PI,
      angleMax = 0,
    } = options;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const angle = angleMin + Math.random() * (angleMax - angleMin);
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        gravity,
      });
    }
  }

  update(dt) {
    let i = 0;
    while (i < this.particles.length) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        // O(1) swap-and-pop avoids array shifting
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      i++;
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
