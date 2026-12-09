import { PALETTE } from "./constants.js";

/**
 * Moving Auger Hopper platform: carries player smoothly and animates a rotating auger screw.
 */
export class AugerHopper {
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
    this.isHopper = true;
    this.dx = 0;
    this.dy = 0;
    this.t = 0;
    this.dir = 1;
    this.screwPhase = 0;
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
      // Smooth ease-in-out near endpoints
      const eased = 0.5 - 0.5 * Math.cos(this.t * Math.PI);
      this.x = this.startX + (this.endX - this.startX) * eased;
      this.y = this.startY + (this.endY - this.startY) * eased;
    }
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
    this.screwPhase += dt * 7;
  }
}

/**
 * Anemometer Gauge station on a silo tower.
 * Player reaches it to calibrate the wind-speed dial & stabilize the cup rotor.
 */
export class AnemometerGauge {
  constructor({ x, y, targetKnots = 22, label = "A-1" }) {
    this.x = x;
    this.y = y;
    this.w = 48;
    this.h = 64;
    this.targetKnots = targetKnots;
    this.label = label;
    this.calibrated = false;
    this.rotorAngle = Math.random() * Math.PI * 2;
    this.pulse = 0;
    this.lockAnim = 0;
  }

  update(dt) {
    const speed = this.calibrated ? 3.2 : 10.5;
    this.rotorAngle += dt * speed;
    this.pulse += dt * 4;
    if (this.calibrated && this.lockAnim < 1) {
      this.lockAnim = Math.min(1, this.lockAnim + dt * 3.5);
    }
  }
}

/**
 * Chute Diverter Valve: hitting this toggles linked wind updrafts on/off.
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
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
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
