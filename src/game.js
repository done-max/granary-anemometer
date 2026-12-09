import { GAME_STATES, PALETTE, PHYSICS } from "./constants.js";
import { audio } from "./audio.js";
import { InputManager } from "./input.js";
import { rectsOverlap, stepPlayerPhysics } from "./physics.js";
import { Player } from "./player.js";
import {
  AnemometerGauge,
  AugerHopper,
  BlockedPassage,
  ChuteValve,
  MovingPlatform,
  ParticleSystem,
  RotatingMachinery,
  SteamVent,
  TemporaryPlatform,
  WindUpdraft,
} from "./entities.js";
import { WorldRenderer } from "./renderer.js";
import { LEVELS } from "./levels.js";

const STORAGE_KEY = "silo_shift_progress_v1";

class SiloShiftGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;

    this.input = new InputManager();
    this.renderer = new WorldRenderer();
    this.particles = new ParticleSystem();
    this.player = new Player(80, 560);

    this.state = GAME_STATES.MENU;
    this.currentLevelIndex = 0;
    this.elapsedTime = 0;
    this.hearts = 3;
    this.maxHearts = 3;
    this.movesLeft = 6;
    this.maxMoves = 6;
    this.toastTimer = 0;
    this.lastSafePos = { x: 80, y: 560 };

    this.platforms = [];
    this.hoppers = [];
    this.movingPlatforms = [];
    this.tempPlatforms = [];
    this.blockedPassages = [];
    this.machinery = [];
    this.updrafts = [];
    this.valves = [];
    this.vents = [];
    this.gauges = [];

    this.progress = this._loadProgress();
    this.touchEnabled = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    this.muted = false;

    this._cacheUI();
    this._bindUI();
    this._resize();
    window.addEventListener("resize", () => this._resize());

    // Load sector 1 in background for scenic menu backdrop
    this.loadLevel(0, false);
    this._setState(GAME_STATES.MENU);
    this._renderLevelGrid();

    this.lastFrame = performance.now();
    this.accumulator = 0;
    requestAnimationFrame((t) => this._loop(t));
  }

  _cacheUI() {
    this.ui = {
      hud: document.getElementById("hud"),
      hudLevelName: document.getElementById("hud-level-name"),
      hudGauges: document.getElementById("hud-gauges"),
      hudMoves: document.getElementById("hud-moves"),
      hudMovesPill: document.getElementById("hud-moves-pill"),
      hudHearts: document.getElementById("hud-hearts"),
      hudTimer: document.getElementById("hud-timer"),
      hudToast: document.getElementById("hud-toast"),
      touchControls: document.getElementById("touch-controls"),
      menu: document.getElementById("screen-menu"),
      levels: document.getElementById("screen-levels"),
      controls: document.getElementById("screen-controls"),
      pause: document.getElementById("screen-pause"),
      victory: document.getElementById("screen-victory"),
      defeat: document.getElementById("screen-defeat"),
      levelGrid: document.getElementById("level-grid"),
      menuProgress: document.getElementById("menu-progress"),
      btnMenuMute: document.getElementById("btn-menu-mute"),
      btnMute: document.getElementById("btn-mute"),
      victoryTitle: document.getElementById("victory-title"),
      victoryStars: document.getElementById("victory-stars"),
      victoryTime: document.getElementById("victory-time"),
      victoryHearts: document.getElementById("victory-hearts"),
      victoryBonus: document.getElementById("victory-bonus"),
      btnNextLevel: document.getElementById("btn-next-level"),
      defeatReason: document.getElementById("defeat-reason"),
    };
  }

  _bindUI() {
    const unlock = () => audio.unlock();

    document.getElementById("btn-play").addEventListener("click", () => {
      unlock();
      audio.click();
      this.startLevel(0);
    });
    document.getElementById("btn-level-select").addEventListener("click", () => {
      unlock();
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-controls").addEventListener("click", () => {
      unlock();
      audio.click();
      this._setState(GAME_STATES.CONTROLS);
    });
    document.getElementById("btn-levels-back").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.MENU);
    });
    document.getElementById("btn-controls-back").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.MENU);
    });

    document.getElementById("btn-pause").addEventListener("click", () => this.togglePause());
    document.getElementById("btn-restart-hud").addEventListener("click", () => {
      audio.click();
      this.startLevel(this.currentLevelIndex);
    });
    document.getElementById("btn-resume").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.PLAYING);
    });
    document.getElementById("btn-pause-restart").addEventListener("click", () => {
      audio.click();
      this.startLevel(this.currentLevelIndex);
    });
    document.getElementById("btn-pause-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.MENU);
    });

    document.getElementById("btn-next-level").addEventListener("click", () => {
      audio.click();
      const next = this.currentLevelIndex + 1;
      if (next < LEVELS.length) {
        this.startLevel(next);
      } else {
        this._renderLevelGrid();
        this._setState(GAME_STATES.LEVEL_SELECT);
      }
    });
    document.getElementById("btn-victory-replay").addEventListener("click", () => {
      audio.click();
      this.startLevel(this.currentLevelIndex);
    });
    document.getElementById("btn-victory-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });

    document.getElementById("btn-defeat-retry").addEventListener("click", () => {
      audio.click();
      this.startLevel(this.currentLevelIndex);
    });
    document.getElementById("btn-defeat-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-defeat-menu").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.MENU);
    });

    const toggleMute = () => {
      unlock();
      this.muted = !this.muted;
      audio.setMuted(this.muted);
      this.ui.btnMute.textContent = this.muted ? "🔇" : "🔊";
      this.ui.btnMenuMute.textContent = this.muted ? "Sound: OFF" : "Sound: ON";
    };
    this.ui.btnMute.addEventListener("click", toggleMute);
    this.ui.btnMenuMute.addEventListener("click", toggleMute);

    document.getElementById("btn-touch-toggle").addEventListener("click", () => {
      this.touchEnabled = !this.touchEnabled;
      this._syncTouchVisibility();
    });

    this.input.onPausePressed = () => {
      if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
        this.togglePause();
      }
    };
    this.input.onRestartPressed = () => {
      if (this.state === GAME_STATES.PLAYING) {
        this.startLevel(this.currentLevelIndex);
      }
    };
    this.input.onInteractPressed = () => {
      if (this.state === GAME_STATES.PLAYING) {
        this._handleRotorInteract();
      }
    };
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  _setState(nextState) {
    this.state = nextState;
    const screens = [
      this.ui.menu,
      this.ui.levels,
      this.ui.controls,
      this.ui.pause,
      this.ui.victory,
      this.ui.defeat,
    ];
    for (const s of screens) s.classList.add("hidden");

    this.ui.hud.classList.toggle("hidden", nextState !== GAME_STATES.PLAYING && nextState !== GAME_STATES.PAUSED);

    if (nextState === GAME_STATES.MENU) {
      this.ui.menu.classList.remove("hidden");
      const completed = Object.keys(this.progress).length;
      this.ui.menuProgress.textContent = `${completed} / ${LEVELS.length} Sectors Calibrated`;
    } else if (nextState === GAME_STATES.LEVEL_SELECT) {
      this.ui.levels.classList.remove("hidden");
    } else if (nextState === GAME_STATES.CONTROLS) {
      this.ui.controls.classList.remove("hidden");
    } else if (nextState === GAME_STATES.PAUSED) {
      this.ui.pause.classList.remove("hidden");
    } else if (nextState === GAME_STATES.VICTORY) {
      this.ui.victory.classList.remove("hidden");
    } else if (nextState === GAME_STATES.DEFEAT) {
      this.ui.defeat.classList.remove("hidden");
    }

    this._syncTouchVisibility();
  }

  _syncTouchVisibility() {
    const show = this.touchEnabled && this.state === GAME_STATES.PLAYING;
    this.ui.touchControls.classList.toggle("hidden", !show);
  }

  _renderLevelGrid() {
    this.ui.levelGrid.innerHTML = "";
    LEVELS.forEach((lvl, idx) => {
      const record = this.progress[lvl.id];
      const tile = document.createElement("button");
      tile.className = `level-tile ${record ? "completed" : ""}`;
      const stars = record ? "★".repeat(record.stars) + "☆".repeat(3 - record.stars) : "☆☆☆";
      tile.innerHTML = `
        <div class="level-tile-top">
          <span>SECTOR ${String(lvl.id).padStart(2, "0")}</span>
          <span>${stars}</span>
        </div>
        <div class="level-tile-name">${lvl.name}</div>
        <div class="level-tile-meta">${lvl.gauges.length} Gauges · Par ${lvl.parTime}s</div>
      `;
      tile.addEventListener("click", () => {
        audio.unlock();
        audio.click();
        this.startLevel(idx);
      });
      this.ui.levelGrid.appendChild(tile);
    });
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this._setState(GAME_STATES.PAUSED);
    } else if (this.state === GAME_STATES.PAUSED) {
      this._setState(GAME_STATES.PLAYING);
    }
  }

  startLevel(index) {
    this.loadLevel(index, true);
    this._setState(GAME_STATES.PLAYING);
  }

  loadLevel(index, resetHUD = true) {
    this.currentLevelIndex = index;
    const lvl = LEVELS[index];
    this.level = lvl;

    this.hoppers = (lvl.hoppers || []).map((h) => new AugerHopper(h));
    this.movingPlatforms = (lvl.movingPlatforms || []).map((m) => new MovingPlatform(m));
    this.tempPlatforms = (lvl.tempPlatforms || []).map((t) => new TemporaryPlatform(t));
    this.blockedPassages = (lvl.blockedPassages || []).map((b) => new BlockedPassage(b));
    this.machinery = (lvl.machinery || []).map((m) => new RotatingMachinery(m));

    this.platforms = [
      ...lvl.platforms.map((p) => ({ ...p })),
      ...this.hoppers,
      ...this.movingPlatforms,
      ...this.tempPlatforms,
      ...this.blockedPassages,
    ];
    this.updrafts = (lvl.updrafts || []).map((u) => new WindUpdraft(u));
    this.valves = (lvl.valves || []).map((v) => new ChuteValve(v));
    this.vents = (lvl.vents || []).map((v) => new SteamVent(v));
    this.gauges = lvl.gauges.map((g) => new AnemometerGauge(g));

    this.particles.clear();
    this.player.reset(lvl.spawn.x, lvl.spawn.y);
    this.lastSafePos = { x: lvl.spawn.x, y: lvl.spawn.y };
    this.hearts = this.maxHearts;
    this.movesLeft = lvl.moveBudget ?? 8;
    this.maxMoves = this.movesLeft;
    this.toastTimer = 0;
    this.ui.hudToast?.classList.add("hidden");
    this.elapsedTime = 0;

    this.renderer.resetCamera(this.player, lvl, this.viewW, this.viewH);
    if (resetHUD) {
      this._updateHUD();
    }
  }

  _updateHUD() {
    const calibratedCount = this.gauges.filter((g) => g.calibrated).length;
    this.ui.hudLevelName.textContent = `${String(this.level.id).padStart(2, "0")} · ${this.level.name}`;
    this.ui.hudGauges.textContent = `${calibratedCount} / ${this.gauges.length} Gauges`;
    this.ui.hudMoves.textContent = `${this.movesLeft} / ${this.maxMoves}`;
    this.ui.hudMovesPill.classList.toggle("low-budget", this.movesLeft <= 2);
    this.ui.hudHearts.textContent = "♥".repeat(this.hearts) + "♡".repeat(this.maxHearts - this.hearts);
    this.ui.hudTimer.textContent = this._formatTime(this.elapsedTime);
  }

  _formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  _loop(now) {
    const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (this.state === GAME_STATES.PLAYING) {
      this.accumulator += rawDt;
      while (this.accumulator >= PHYSICS.fixedDt) {
        this._fixedUpdate(PHYSICS.fixedDt);
        this.accumulator -= PHYSICS.fixedDt;
      }
      this._updateHUD();
    } else if (this.state === GAME_STATES.MENU || this.state === GAME_STATES.LEVEL_SELECT) {
      // Keep ambient rotors/clouds alive behind menus
      for (const g of this.gauges) g.update(rawDt);
      for (const u of this.updrafts) u.update(rawDt);
      this.renderer.update(rawDt, this.player, this.level, this.viewW, this.viewH);
    }

    this.renderer.render(this.ctx, this.viewW, this.viewH, {
      level: this.level,
      player: this.player,
      platforms: this.platforms,
      updrafts: this.updrafts,
      gauges: this.gauges,
      valves: this.valves,
      vents: this.vents,
      machinery: this.machinery,
      particles: this.particles,
    });

    requestAnimationFrame((t) => this._loop(t));
  }

  _fixedUpdate(dt) {
    this.elapsedTime += dt;
    this.input.update(dt, PHYSICS.jumpBufferTime);

    for (const h of this.hoppers) h.update(dt);
    for (const m of this.movingPlatforms) m.update(dt);
    for (const t of this.tempPlatforms) t.update(dt);
    for (const b of this.blockedPassages) b.update(dt);
    for (const mac of this.machinery) mac.update(dt);
    for (const u of this.updrafts) u.update(dt);
    for (const v of this.valves) v.update(dt);
    for (const vent of this.vents) vent.update(dt);
    for (const g of this.gauges) g.update(dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.ui.hudToast.classList.add("hidden");
      }
    }

    stepPlayerPhysics(this.player, this.input, this.platforms, this.updrafts, dt, {
      onJump: () => {
        audio.jump();
        this.particles.spawn(this.player.x + this.player.w * 0.5, this.player.y + this.player.h, 6, {
          color: PALETTE.cream,
          speedMin: 25,
          speedMax: 75,
        });
      },
      onLand: () => {
        audio.land();
        this.particles.spawn(this.player.x + this.player.w * 0.5, this.player.y + this.player.h, 5, {
          color: PALETTE.goldSoft,
          speedMin: 20,
          speedMax: 65,
        });
      },
    });

    // Clamp player within horizontal level bounds
    if (this.player.x < 0) {
      this.player.x = 0;
      this.player.vx = 0;
    } else if (this.player.x + this.player.w > this.level.width) {
      this.player.x = this.level.width - this.player.w;
      this.player.vx = 0;
    }

    // Track last safe grounded spot on static non-temporary platforms
    if (
      this.player.grounded &&
      this.player.ridingPlatform &&
      !this.player.ridingPlatform.isHopper &&
      !this.player.ridingPlatform.isMovingPlatform &&
      !this.player.ridingPlatform.isTemporary
    ) {
      this.lastSafePos.x = this.player.x;
      this.lastSafePos.y = this.player.y;
    }

    // Track proximity to Anemometer Gauges for interactive [E] rotor adjustment
    for (const g of this.gauges) {
      const expanded = { x: g.x - 16, y: g.y - 12, w: g.w + 32, h: g.h + 24 };
      g.playerNear = rectsOverlap(this.player, expanded);
    }

    // Check Chute Diverter Valves (unlocks wind updrafts or blocked silo passages)
    for (const valve of this.valves) {
      if (!valve.activated && rectsOverlap(this.player, valve)) {
        valve.activated = true;
        audio.valve();
        this.renderer.triggerShake(3);
        const linkedDraft = this.updrafts.find((u) => u.id === valve.targetId);
        if (linkedDraft) {
          linkedDraft.active = true;
          this._showToast("Chute Updraft Activated!");
        }
        const linkedGate = this.blockedPassages.find((b) => b.id === valve.targetId);
        if (linkedGate) {
          linkedGate.setOpen(true);
          this._showToast("Blocked Silo Passage Opened!");
        }
        this.particles.spawn(valve.x + valve.w * 0.5, valve.y + valve.h * 0.5, 12, {
          color: PALETTE.skyLight,
          speedMin: 40,
          speedMax: 120,
          angleMin: -Math.PI,
          angleMax: Math.PI,
        });
      }
    }

    // Check Steam Vent & Rotating Machinery hazards
    if (this.player.invulnTimer <= 0) {
      for (const vent of this.vents) {
        if (vent.active && rectsOverlap(this.player, vent)) {
          this._damagePlayer("Scalded by a pressurized steam vent!", true);
          break;
        }
      }
      if (this.player.invulnTimer <= 0) {
        for (const mac of this.machinery) {
          if (mac.hitsPlayer(this.player)) {
            this._damagePlayer("Struck by rotating industrial machinery!", true);
            break;
          }
        }
      }
    }

    // Check Pitfall
    if (this.player.y > this.level.height + 80) {
      this._damagePlayer("You fell into the deep grain pit.", false);
    }

    // Check Victory (all gauges calibrated)
    if (this.gauges.every((g) => g.calibrated)) {
      this._triggerVictory();
    }

    this.player.updateAnimation(dt, (x, y, count) => {
      this.particles.spawn(x, y, count, {
        color: PALETTE.cream,
        speedMin: 15,
        speedMax: 45,
        sizeMin: 2,
        sizeMax: 3.5,
      });
    });
    this.particles.update(dt);
    this.renderer.update(dt, this.player, this.level, this.viewW, this.viewH);
  }

  _damagePlayer(reason, knockback) {
    this.hearts -= 1;
    audio.hurt();
    this.renderer.triggerShake(8);

    if (this.hearts <= 0) {
      this.hearts = 0;
      this._updateHUD();
      audio.defeat();
      this.ui.defeatReason.textContent = reason;
      this._setState(GAME_STATES.DEFEAT);
      return;
    }

    this.player.invulnTimer = 1.3;
    if (knockback) {
      this.player.vy = -340;
      this.player.vx = -this.player.facing * 220;
    } else {
      // Respawn at last safe platform
      this.player.x = this.lastSafePos.x;
      this.player.y = this.lastSafePos.y - 6;
      this.player.vx = 0;
      this.player.vy = 0;
    }
  }

  _triggerVictory() {
    audio.victory();
    const stars = this.hearts === 3 && this.elapsedTime <= this.level.parTime ? 3 : this.hearts >= 2 ? 2 : 1;
    const prev = this.progress[this.level.id];
    if (!prev || stars > prev.stars || this.elapsedTime < prev.bestTime) {
      this.progress[this.level.id] = {
        stars: Math.max(stars, prev?.stars || 0),
        bestTime: prev ? Math.min(this.elapsedTime, prev.bestTime) : this.elapsedTime,
      };
      this._saveProgress();
    }

    const moveBonus = this.movesLeft * 100;
    const isFinal = this.currentLevelIndex === LEVELS.length - 1;
    this.ui.victoryTitle.textContent = isFinal ? "All 10 Sectors Calibrated!" : `Sector ${this.level.id} Calibrated!`;
    this.ui.victoryStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    this.ui.victoryTime.textContent = this._formatTime(this.elapsedTime);
    this.ui.victoryHearts.textContent = `${this.hearts} / ${this.maxHearts}`;
    this.ui.victoryBonus.textContent = `+${moveBonus} PTS (${this.movesLeft} moves left)`;
    this.ui.btnNextLevel.textContent = isFinal ? "SECTOR DIRECTORY" : "NEXT SECTOR →";
    this._setState(GAME_STATES.VICTORY);
  }

  _showToast(message) {
    if (!this.ui.hudToast) return;
    this.ui.hudToast.textContent = message;
    this.ui.hudToast.classList.remove("hidden");
    this.toastTimer = 1.6;
  }

  _handleRotorInteract() {
    const nearby = this.gauges.find((g) => g.playerNear);
    if (!nearby) return;

    if (this.movesLeft <= 0) {
      this._showToast("Move budget exhausted!");
      return;
    }

    this.movesLeft -= 1;
    const matched = nearby.rotateStep();

    if (matched) {
      audio.calibrate();
      this.renderer.triggerShake(4);
      this.particles.spawn(nearby.x + nearby.w * 0.5, nearby.y + 32, 16, {
        color: PALETTE.gold,
        speedMin: 50,
        speedMax: 160,
        angleMin: -Math.PI,
        angleMax: Math.PI,
        gravity: 160,
      });

      if (!nearby.refunded) {
        nearby.refunded = true;
        this.movesLeft += 1;
        this._showToast(`${nearby.label} Calibrated! +1 Move Refunded`);
      } else {
        this._showToast(`${nearby.label} Re-calibrated!`);
      }
    } else {
      audio.click();
      this._showToast(`Rotor ${nearby.angleIndex * 45}° · ${nearby.currentTargetKnots} kn (-1 Move)`);
    }

    this._updateHUD();

    // Check if all gauges are calibrated
    if (this.gauges.every((g) => g.calibrated)) {
      this._triggerVictory();
      return;
    }

    // Budget exhausted with uncalibrated gauges remaining -> Defeat
    if (this.movesLeft <= 0) {
      audio.defeat();
      this.ui.defeatReason.textContent = "Move budget exhausted! No rotor adjustments remaining.";
      this._setState(GAME_STATES.DEFEAT);
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new SiloShiftGame();
});
