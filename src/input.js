/**
 * Unified keyboard and mobile touch input handler with edge-triggered jump & buffering.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();
    this.touchState = { left: false, right: false, jump: false };
    this.prevJumpHeld = false;
    this.jumpBufferTimer = 0;
    this.onPausePressed = null;
    this.onRestartPressed = null;
    this.onInteractPressed = null;
    this._cleanups = [];

    this._bindKeyboard();
    this._bindTouchButtons();
  }

  _bindKeyboard() {
    const onKeyDown = (e) => {
      const code = e.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        e.preventDefault();
      }

      if (!this.keys.has(code)) {
        if (code === "Escape" || code === "KeyP") {
          this.onPausePressed?.();
        }
        if (code === "KeyR") {
          this.onRestartPressed?.();
        }
        if (code === "KeyE" || code === "KeyF" || code === "Enter") {
          this.onInteractPressed?.();
        }
      }
      this.keys.add(code);
    };

    const onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    const onBlur = () => {
      this.keys.clear();
      this.touchState.left = false;
      this.touchState.right = false;
      this.touchState.jump = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    this._cleanups.push(
      () => window.removeEventListener("keydown", onKeyDown),
      () => window.removeEventListener("keyup", onKeyUp),
      () => window.removeEventListener("blur", onBlur)
    );
  }

  destroy() {
    for (const fn of this._cleanups) fn();
    this._cleanups.length = 0;
  }

  _bindTouchButtons() {
    const bindBtn = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;

      const press = (e) => {
        e.preventDefault();
        this.touchState[key] = true;
        el.classList.add("active");
      };
      const release = (e) => {
        e.preventDefault();
        this.touchState[key] = false;
        el.classList.remove("active");
      };

      el.addEventListener("touchstart", press, { passive: false });
      el.addEventListener("touchend", release, { passive: false });
      el.addEventListener("touchcancel", release, { passive: false });
      el.addEventListener("mousedown", press);
      el.addEventListener("mouseup", release);
      el.addEventListener("mouseleave", release);
    };

    bindBtn("touch-left", "left");
    bindBtn("touch-right", "right");
    bindBtn("touch-jump", "jump");

    const rotateBtn = document.getElementById("touch-rotate");
    if (rotateBtn) {
      const fireInteract = (e) => {
        e.preventDefault();
        rotateBtn.classList.add("active");
        this.onInteractPressed?.();
      };
      const clearInteract = (e) => {
        e.preventDefault();
        rotateBtn.classList.remove("active");
      };
      rotateBtn.addEventListener("touchstart", fireInteract, { passive: false });
      rotateBtn.addEventListener("touchend", clearInteract, { passive: false });
      rotateBtn.addEventListener("mousedown", fireInteract);
      rotateBtn.addEventListener("mouseup", clearInteract);
      rotateBtn.addEventListener("mouseleave", clearInteract);
    }
  }

  update(dt, bufferWindow) {
    const jumpHeld = this.isJumpHeld();
    if (jumpHeld && !this.prevJumpHeld) {
      this.jumpBufferTimer = bufferWindow;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    this.prevJumpHeld = jumpHeld;
  }

  consumeJumpBuffer() {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  getMoveAxis() {
    const left =
      this.keys.has("ArrowLeft") || this.keys.has("KeyA") || this.touchState.left;
    const right =
      this.keys.has("ArrowRight") || this.keys.has("KeyD") || this.touchState.right;
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  isJumpHeld() {
    return (
      this.keys.has("Space") ||
      this.keys.has("ArrowUp") ||
      this.keys.has("KeyW") ||
      this.touchState.jump
    );
  }
}
