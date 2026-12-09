import { PALETTE } from "./constants.js";

/**
 * 2D Silo Engineer player character with procedural skeletal animation,
 * squash-and-stretch, trailing scarf, and smooth state transitions.
 */
export class Player {
  constructor(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.w = 28;
    this.h = 46;
    this.reset(x, y);
  }

  reset(x = this.spawnX, y = this.spawnY) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.jumping = false;
    this.inUpdraft = false;
    this.coyoteTimer = 0;
    this.ridingPlatform = null;
    this.invulnTimer = 0;

    // Animation state
    this.state = "idle";
    this.animTime = 0;
    this.runCycle = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.leanAngle = 0;
    this.scarfWave = 0;
    this.blinkTimer = 2.4;
    this.lastFootstepHalf = 0;
  }

  updateAnimation(dt, spawnDust, onFootstep) {
    this.animTime += dt;
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Smooth squash-and-stretch recovery
    const damp = 1 - Math.exp(-16 * dt);
    this.squashX += (1 - this.squashX) * damp;
    this.squashY += (1 - this.squashY) * damp;

    const absVx = Math.abs(this.vx);
    const speedRatio = Math.min(1, absVx / 295);

    if (!this.grounded) {
      this.state = this.vy < 0 ? "jump" : "fall";
    } else if (absVx > 18) {
      this.state = absVx > 175 ? "run" : "walk";
    } else {
      this.state = "idle";
    }

    // Smooth forward lean
    const targetLean = this.grounded ? (this.vx / 295) * 0.14 : (this.vx / 295) * 0.09;
    this.leanAngle += (targetLean - this.leanAngle) * (1 - Math.exp(-12 * dt));

    // Run/walk stride cycle + footstep dust
    if (this.state === "run" || this.state === "walk") {
      const cycleSpeed = 6 + speedRatio * 9;
      this.runCycle += dt * cycleSpeed;
      const half = Math.floor(this.runCycle / Math.PI);
      if (half !== this.lastFootstepHalf && this.grounded) {
        this.lastFootstepHalf = half;
        onFootstep?.();
        if (speedRatio > 0.45) {
          spawnDust?.(this.x + this.w * 0.5, this.y + this.h, 2);
        }
      }
    } else {
      // Smoothly relax stride toward neutral
      this.runCycle += (Math.round(this.runCycle / Math.PI) * Math.PI - this.runCycle) * damp;
    }

    this.scarfWave += dt * (4 + speedRatio * 8 + (this.inUpdraft ? 10 : 0));

    this.blinkTimer -= dt;
    if (this.blinkTimer < -0.11) {
      this.blinkTimer = 2.2 + Math.random() * 2.5;
    }
  }

  draw(ctx) {
    // Blink during invulnerability frames
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
    } else {
      ctx.save();
    }

    const cx = this.x + this.w * 0.5;
    const bottomY = this.y + this.h;

    ctx.translate(cx, bottomY);
    ctx.scale(this.facing * this.squashX, this.squashY);
    ctx.rotate(this.leanAngle);

    const idleBob = this.state === "idle" ? Math.sin(this.animTime * 3.6) * 1.4 : 0;
    const stride = this.state === "run" || this.state === "walk" ? Math.sin(this.runCycle) : 0;
    const strideLift =
      this.state === "run" || this.state === "walk" ? Math.abs(Math.cos(this.runCycle)) * 2.2 : 0;

    // Leg angles
    let backLegAngle = -stride * 0.65;
    let frontLegAngle = stride * 0.65;
    let backArmAngle = stride * 0.58;
    let frontArmAngle = -stride * 0.58;

    if (this.state === "jump") {
      backLegAngle = 0.35;
      frontLegAngle = -0.55;
      backArmAngle = -0.95;
      frontArmAngle = -0.65;
    } else if (this.state === "fall") {
      backLegAngle = -0.25;
      frontLegAngle = 0.28;
      backArmAngle = -1.2;
      frontArmAngle = -0.95;
    }

    // Trailing golden scarf
    this._drawScarf(ctx, -3, -31 + idleBob - strideLift);

    // Back arm
    this._drawLimb(ctx, -2, -28 + idleBob - strideLift, backArmAngle, 13, 4.5, PALETTE.orangeDeep, "#E5C19B");

    // Back leg
    this._drawLeg(ctx, -3, -16 + idleBob - strideLift, backLegAngle, PALETTE.charcoal);

    // Compact backpack / anemometer tool pack
    ctx.fillStyle = PALETTE.greenDark;
    ctx.beginPath();
    ctx.roundRect(-12, -31 + idleBob - strideLift, 8, 15, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-11, -28 + idleBob - strideLift, 6, 3);

    // Torso (industrial orange jacket + charcoal overalls)
    ctx.fillStyle = PALETTE.orange;
    ctx.beginPath();
    ctx.roundRect(-8, -32 + idleBob - strideLift, 16, 18, 5);
    ctx.fill();

    // Jacket collar & utility belt
    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.fillRect(-8, -19 + idleBob - strideLift, 16, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-2, -19 + idleBob - strideLift, 5, 4);

    // Front leg
    this._drawLeg(ctx, 2, -16 + idleBob - strideLift, frontLegAngle, PALETTE.charcoalMid);

    // Head & Helmet/Cap
    const headY = -41 + idleBob - strideLift;
    // Neck
    ctx.fillStyle = "#E5C19B";
    ctx.fillRect(-3, headY + 6, 6, 4);

    // Face
    ctx.fillStyle = "#F0CEAA";
    ctx.beginPath();
    ctx.arc(0, headY, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    const blinking = this.blinkTimer < 0;
    ctx.fillStyle = PALETTE.charcoal;
    if (blinking) {
      ctx.fillRect(2, headY - 1, 4, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(4, headY - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Engineer cap + brass/gold goggles on brow
    ctx.fillStyle = PALETTE.charcoalMid;
    ctx.beginPath();
    ctx.arc(0, headY - 2, 9, Math.PI, 0);
    ctx.fill();
    // Cap visor
    ctx.fillStyle = PALETTE.charcoal;
    ctx.beginPath();
    ctx.roundRect(1, headY - 5, 10, 3.5, 1.5);
    ctx.fill();

    // Goggles resting on cap
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(-3, headY - 9.5, 10, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = PALETTE.skyLight;
    ctx.beginPath();
    ctx.arc(3.5, headY - 7, 2, 0, Math.PI * 2);
    ctx.fill();

    // Front arm
    this._drawLimb(ctx, 2, -28 + idleBob - strideLift, frontArmAngle, 13, 4.8, PALETTE.orangeBright, "#F0CEAA");

    ctx.restore();
  }

  _drawScarf(ctx, x, y) {
    const wave1 = Math.sin(this.scarfWave) * 3.5;
    const wave2 = Math.cos(this.scarfWave * 1.2) * 4.5;
    const trail = Math.min(18, 9 + Math.abs(this.vx) * 0.035);

    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.quadraticCurveTo(x - trail * 0.5, y - 2 + wave1, x - trail, y + 3 + wave2);
    ctx.lineTo(x - trail + 2, y + 7 + wave2);
    ctx.quadraticCurveTo(x - trail * 0.4, y + 3 + wave1, x + 2, y + 4);
    ctx.closePath();
    ctx.fill();
  }

  _drawLimb(ctx, x, y, angle, length, width, sleeveColor, handColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.roundRect(-width * 0.5, 0, width, length, width * 0.45);
    ctx.fill();
    ctx.fillStyle = handColor;
    ctx.beginPath();
    ctx.arc(0, length, width * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawLeg(ctx, x, y, angle, pantColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = pantColor;
    ctx.beginPath();
    ctx.roundRect(-3, 0, 6, 12, 2.5);
    ctx.fill();
    // Work boot
    ctx.fillStyle = PALETTE.orangeDeep;
    ctx.beginPath();
    ctx.roundRect(-3.5, 10, 8.5, 5.5, 2);
    ctx.fill();
    ctx.restore();
  }
}
