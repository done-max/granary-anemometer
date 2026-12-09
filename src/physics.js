import { PHYSICS } from "./constants.js";

/**
 * Axis-aligned bounding box overlap check.
 */
export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Steps player movement, variable jump, coyote time, jump buffering, and solid/one-way/moving platform collisions.
 */
export function stepPlayerPhysics(player, input, platforms, updrafts, dt, callbacks = {}) {
  const wasGrounded = player.grounded;
  const moveAxis = input.getMoveAxis();

  if (moveAxis !== 0) {
    player.facing = moveAxis;
  }

  // Smooth horizontal acceleration & responsive deceleration
  const targetVx = moveAxis * PHYSICS.maxRunSpeed;
  const accel = player.grounded
    ? moveAxis !== 0
      ? PHYSICS.groundAccel
      : PHYSICS.groundDecel
    : moveAxis !== 0
    ? PHYSICS.airAccel
    : PHYSICS.airDecel;

  if (player.vx < targetVx) {
    player.vx = Math.min(targetVx, player.vx + accel * dt);
  } else if (player.vx > targetVx) {
    player.vx = Math.max(targetVx, player.vx - accel * dt);
  }

  // Coyote time tracking
  if (player.grounded) {
    player.coyoteTimer = PHYSICS.coyoteTime;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  // Jump execution with coyote time + jump buffering
  if (player.coyoteTimer > 0 && input.consumeJumpBuffer()) {
    player.vy = PHYSICS.jumpVelocity;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumping = true;
    player.ridingPlatform = null;
    player.squashX = 0.82;
    player.squashY = 1.22;
    callbacks.onJump?.();
  }

  // Variable jump height (cut upward velocity when jump button released early)
  if (player.jumping && player.vy < 0 && !input.isJumpHeld()) {
    player.vy *= PHYSICS.jumpCutMultiplier;
    player.jumping = false;
  }

  // Active wind updraft chutes
  let inUpdraft = false;
  for (const draft of updrafts) {
    if (!draft.active) continue;
    if (rectsOverlap(player, draft)) {
      inUpdraft = true;
      player.vy += PHYSICS.updraftLift * dt;
      if (player.vy < PHYSICS.updraftMaxRise) {
        player.vy = PHYSICS.updraftMaxRise;
      }
      player.grounded = false;
      player.ridingPlatform = null;
    }
  }
  player.inUpdraft = inUpdraft;

  // Gravity with subtle apex hang-time
  if (!inUpdraft) {
    const nearApex = !player.grounded && Math.abs(player.vy) < PHYSICS.apexVelocityThreshold;
    const gScale = nearApex ? PHYSICS.apexGravityScale : 1;
    player.vy = Math.min(PHYSICS.maxFallSpeed, player.vy + PHYSICS.gravity * gScale * dt);
  }

  // Carry player with moving platform if riding one
  if (player.grounded && player.ridingPlatform) {
    player.x += player.ridingPlatform.dx || 0;
    player.y += player.ridingPlatform.dy || 0;
  }

  // Horizontal movement & solid collision
  player.x += player.vx * dt;
  for (const plat of platforms) {
    if (plat.disabled || plat.oneWay) continue;
    if (rectsOverlap(player, plat)) {
      if (player.vx > 0) {
        player.x = plat.x - player.w;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = plat.x + plat.w;
        player.vx = 0;
      }
    }
  }

  // Vertical movement & solid/one-way/moving collision
  const prevBottom = player.y + player.h;
  player.y += player.vy * dt;
  player.grounded = false;
  player.ridingPlatform = null;

  for (const plat of platforms) {
    if (plat.disabled || !rectsOverlap(player, plat)) continue;

    if (plat.oneWay) {
      // Only collide from above when falling onto the top surface
      const platPrevTop = plat.y - (plat.dy || 0);
      if (player.vy >= 0 && prevBottom <= platPrevTop + 10) {
        player.y = plat.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.jumping = false;
        player.ridingPlatform = plat;
      }
    } else {
      if (player.vy >= 0) {
        player.y = plat.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.jumping = false;
        player.ridingPlatform = plat;
      } else if (player.vy < 0) {
        player.y = plat.y + plat.h;
        player.vy = 0;
      }
    }
  }

  // Landing feedback & temporary platform trigger
  if (player.grounded && player.ridingPlatform?.isTemporary) {
    player.ridingPlatform.trigger();
  }
  if (!wasGrounded && player.grounded) {
    player.squashX = 1.22;
    player.squashY = 0.78;
    callbacks.onLand?.();
  }
}
