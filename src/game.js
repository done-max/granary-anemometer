import { GAME_STATES, PALETTE, PHYSICS } from "./constants.js";
import { audio } from "./audio.js";
import { InputManager } from "./input.js";
import { rectsOverlap, stepPlayerPhysics } from "./physics.js";
import { Player } from "./player.js";
import {
  AnemometerGauge,
  AugerHopper,
  ChuteValve,
  ParticleSystem,
  SteamVent,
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
    this.lastSafePos = { x: 80, y: 560 };

    this.platforms = [];
    this.hoppers = [];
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
      hudHearts: document.getElementById("hud-hearts"),
      hudTimer: document.getElementById("hud-timer"),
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
    this.platforms = [...lvl.platforms.map((p) => ({ ...p })), ...this.hoppers];
    this.updrafts = (lvl.updrafts || []).map((u) => new WindUpdraft(u));
    this.valves = (lvl.valves || []).map((v) => new ChuteValve(v));
    this.vents = (lvl.vents || []).map((v) => new SteamVent(v));
    this.gauges = lvl.gauges.map((g) => new AnemometerGauge(g));

    this.particles.clear();
    this.player.reset(lvl.spawn.x, lvl.spawn.y);
    this.lastSafePos = { x: lvl.spawn.x, y: lvl.spawn.y };
    this.hearts = this.maxHearts;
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
      particles: this.particles,
    });

    requestAnimationFrame((t) => this._loop(t));
  }

  _fixedUpdate(dt) {
    this.elapsedTime += dt;
    this.input.update(dt, PHYSICS.jumpBufferTime);

    for (const h of this.hoppers) h.update(dt);
    for (const u of this.updrafts) u.update(dt);
    for (const v of this.valves) v.update(dt);
    for (const vent of this.vents) vent.update(dt);
    for (const g of this.gauges) g.update(dt);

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

    // Track last safe grounded spot on static platforms
    if (this.player.grounded && this.player.ridingPlatform && !this.player.ridingPlatform.isHopper) {
      this.lastSafePos.x = this.player.x;
      this.lastSafePos.y = this.player.y;
    }

    // Check Anemometer Gauge calibration
    for (const g of this.gauges) {
      if (!g.calibrated && rectsOverlap(this.player, g)) {
        g.calibrated = true;
        audio.calibrate();
        this.renderer.triggerShake(4);
        this.particles.spawn(g.x + g.w * 0.5, g.y + 32, 16, {
          color: PALETTE.gold,
          speedMin: 50,
          speedMax: 160,
          angleMin: -Math.PI,
          angleMax: Math.PI,
          gravity: 160,
        });
      }
    }

    // Check Chute Diverter Valves
    for (const valve of this.valves) {
      if (!valve.activated && rectsOverlap(this.player, valve)) {
        valve.activated = true;
        audio.valve();
        this.renderer.triggerShake(3);
        const linked = this.updrafts.find((u) => u.id === valve.targetId);
        if (linked) linked.active = true;
        this.particles.spawn(valve.x + valve.w * 0.5, valve.y + valve.h * 0.5, 12, {
          color: PALETTE.skyLight,
          speedMin: 40,
          speedMax: 120,
          angleMin: -Math.PI,
          angleMax: Math.PI,
        });
      }
    }

    // Check Steam Vent hazards
    if (this.player.invulnTimer <= 0) {
      for (const vent of this.vents) {
        if (vent.active && rectsOverlap(this.player, vent)) {
          this._damagePlayer("Scalded by a pressurized steam vent!", true);
          break;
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

    const isFinal = this.currentLevelIndex === LEVELS.length - 1;
    this.ui.victoryTitle.textContent = isFinal ? "All 10 Sectors Calibrated!" : `Sector ${this.level.id} Calibrated!`;
    this.ui.victoryStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    this.ui.victoryTime.textContent = this._formatTime(this.elapsedTime);
    this.ui.victoryHearts.textContent = `${this.hearts} / ${this.maxHearts}`;
    this.ui.btnNextLevel.textContent = isFinal ? "SECTOR DIRECTORY" : "NEXT SECTOR →";
    this._setState(GAME_STATES.VICTORY);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new SiloShiftGame();
});
