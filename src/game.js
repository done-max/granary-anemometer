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

const STORAGE_KEY = "granary_anemometer_save_v2";

class GranaryAnemometerGame {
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
    this.settingsReturnState = GAME_STATES.MENU;
    this.currentLevelIndex = 0;
    this.elapsedTime = 0;
    this.hearts = 3;
    this.maxHearts = 3;
    this.movesLeft = 6;
    this.maxMoves = 6;
    this.toastTimer = 0;
    this.completingTimer = 0;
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
    this.prevWarnSet = new Set();

    this.saveData = this._loadSave();
    this.touchEnabled = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    this.worldScale = 1;
    this._lastHudKey = "";
    this._applyAudioSettings();

    this._cacheUI();
    this._bindUI();
    this._resize();
    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
    window.addEventListener("orientationchange", this._onResize);

    this.loadLevel(0, false);
    this._setState(GAME_STATES.MENU);
    this._renderLevelGrid();

    this.lastFrame = performance.now();
    this.accumulator = 0;
    requestAnimationFrame((t) => this._loop(t));
  }

  _defaultSave() {
    return {
      maxUnlocked: 1,
      levels: {},
      settings: { musicVol: 0.55, sfxVol: 0.75, muted: false },
    };
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this._defaultSave();
      const parsed = JSON.parse(raw);
      return {
        maxUnlocked: Math.max(1, Math.min(LEVELS.length, parsed.maxUnlocked || 1)),
        levels: parsed.levels || {},
        settings: {
          musicVol: parsed.settings?.musicVol ?? 0.55,
          sfxVol: parsed.settings?.sfxVol ?? 0.75,
          muted: Boolean(parsed.settings?.muted),
        },
      };
    } catch {
      return this._defaultSave();
    }
  }

  _persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
    } catch {
      // Ignore storage errors
    }
  }

  _applyAudioSettings() {
    const s = this.saveData.settings;
    audio.setMusicVolume(s.musicVol);
    audio.setSfxVolume(s.sfxVol);
    audio.setMuted(s.muted);
  }

  _cacheUI() {
    this.ui = {
      hud: document.getElementById("hud"),
      hudObjective: document.getElementById("hud-objective"),
      hudObjectiveText: document.getElementById("hud-objective-text"),
      hudLevelName: document.getElementById("hud-level-name"),
      hudGauges: document.getElementById("hud-gauges"),
      hudGaugeChips: document.getElementById("hud-gauge-chips"),
      hudMoves: document.getElementById("hud-moves"),
      hudMovesPill: document.getElementById("hud-moves-pill"),
      hudHearts: document.getElementById("hud-hearts"),
      hudTimer: document.getElementById("hud-timer"),
      hudToast: document.getElementById("hud-toast"),
      touchControls: document.getElementById("touch-controls"),
      menu: document.getElementById("screen-menu"),
      levels: document.getElementById("screen-levels"),
      settings: document.getElementById("screen-settings"),
      controls: document.getElementById("screen-controls"),
      pause: document.getElementById("screen-pause"),
      victory: document.getElementById("screen-victory"),
      defeat: document.getElementById("screen-defeat"),
      campaign: document.getElementById("screen-campaign"),
      fade: document.getElementById("screen-fade"),
      levelGrid: document.getElementById("level-grid"),
      menuProgress: document.getElementById("menu-progress"),
      btnPlay: document.getElementById("btn-play"),
      btnMenuMute: document.getElementById("btn-menu-mute"),
      btnMute: document.getElementById("btn-mute"),
      sliderMusic: document.getElementById("slider-music"),
      sliderSfx: document.getElementById("slider-sfx"),
      btnSettingsMute: document.getElementById("btn-settings-mute"),
      btnSettingsTouch: document.getElementById("btn-settings-touch"),
      victoryTitle: document.getElementById("victory-title"),
      victoryStars: document.getElementById("victory-stars"),
      victoryTime: document.getElementById("victory-time"),
      victoryHearts: document.getElementById("victory-hearts"),
      victoryScore: document.getElementById("victory-score"),
      victoryBest: document.getElementById("victory-best"),
      victoryBonus: document.getElementById("victory-bonus"),
      btnNextLevel: document.getElementById("btn-next-level"),
      defeatReason: document.getElementById("defeat-reason"),
      campaignStars: document.getElementById("campaign-stars"),
      campaignScore: document.getElementById("campaign-score"),
    };
  }

  _bindUI() {
    const unlock = () => {
      audio.unlock();
      if (this.state === GAME_STATES.PLAYING) {
        audio.startMusic("game");
      } else {
        audio.startMusic("menu");
      }
    };

    this.ui.btnPlay.addEventListener("click", () => {
      unlock();
      audio.click();
      const targetIdx = Math.min(LEVELS.length - 1, this.saveData.maxUnlocked - 1);
      this._fadeTransition(() => this.startLevel(targetIdx));
    });
    document.getElementById("btn-level-select").addEventListener("click", () => {
      unlock();
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-settings").addEventListener("click", () => {
      unlock();
      audio.click();
      this.settingsReturnState = GAME_STATES.MENU;
      this._syncSettingsUI();
      this._setState(GAME_STATES.SETTINGS);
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
    document.getElementById("btn-settings-back").addEventListener("click", () => {
      audio.click();
      this._setState(this.settingsReturnState);
    });
    document.getElementById("btn-controls-back").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.MENU);
    });

    document.getElementById("btn-pause").addEventListener("click", () => this.togglePause());
    document.getElementById("btn-restart-hud").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this.startLevel(this.currentLevelIndex));
    });
    document.getElementById("btn-resume").addEventListener("click", () => {
      audio.click();
      this._setState(GAME_STATES.PLAYING);
    });
    document.getElementById("btn-pause-restart").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this.startLevel(this.currentLevelIndex));
    });
    document.getElementById("btn-pause-settings").addEventListener("click", () => {
      audio.click();
      this.settingsReturnState = GAME_STATES.PAUSED;
      this._syncSettingsUI();
      this._setState(GAME_STATES.SETTINGS);
    });
    document.getElementById("btn-pause-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this._setState(GAME_STATES.MENU));
    });

    this.ui.btnNextLevel.addEventListener("click", () => {
      audio.click();
      const next = this.currentLevelIndex + 1;
      if (next < LEVELS.length) {
        this._fadeTransition(() => this.startLevel(next));
      } else {
        this._showCampaignComplete();
      }
    });
    document.getElementById("btn-victory-replay").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this.startLevel(this.currentLevelIndex));
    });
    document.getElementById("btn-victory-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });

    document.getElementById("btn-defeat-retry").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this.startLevel(this.currentLevelIndex));
    });
    document.getElementById("btn-defeat-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-defeat-menu").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this._setState(GAME_STATES.MENU));
    });

    document.getElementById("btn-campaign-levels").addEventListener("click", () => {
      audio.click();
      this._renderLevelGrid();
      this._setState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-campaign-replay").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this.startLevel(0));
    });
    document.getElementById("btn-campaign-menu").addEventListener("click", () => {
      audio.click();
      this._fadeTransition(() => this._setState(GAME_STATES.MENU));
    });

    const toggleMute = () => {
      unlock();
      this.saveData.settings.muted = !this.saveData.settings.muted;
      this._applyAudioSettings();
      this._persistSave();
      this._syncSettingsUI();
    };
    this.ui.btnMute.addEventListener("click", toggleMute);
    this.ui.btnMenuMute.addEventListener("click", toggleMute);
    this.ui.btnSettingsMute.addEventListener("click", toggleMute);

    this.ui.sliderMusic.addEventListener("input", (e) => {
      unlock();
      this.saveData.settings.musicVol = Number(e.target.value) / 100;
      this._applyAudioSettings();
      this._persistSave();
    });
    this.ui.sliderSfx.addEventListener("input", (e) => {
      unlock();
      this.saveData.settings.sfxVol = Number(e.target.value) / 100;
      this._applyAudioSettings();
      this._persistSave();
      audio.click();
    });

    const toggleTouch = () => {
      this.touchEnabled = !this.touchEnabled;
      this._syncTouchVisibility();
      this._syncSettingsUI();
    };
    document.getElementById("btn-touch-toggle").addEventListener("click", toggleTouch);
    this.ui.btnSettingsTouch.addEventListener("click", toggleTouch);

    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      this.saveData.maxUnlocked = 1;
      this.saveData.levels = {};
      this._persistSave();
      this._renderLevelGrid();
      this._syncMenuSummary();
      audio.click();
    });

    this.input.onPausePressed = () => {
      if (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED) {
        this.togglePause();
      }
    };
    this.input.onRestartPressed = () => {
      if (this.state === GAME_STATES.PLAYING && this.completingTimer <= 0) {
        this._fadeTransition(() => this.startLevel(this.currentLevelIndex));
      }
    };
    this.input.onInteractPressed = () => {
      if (this.state === GAME_STATES.PLAYING && this.completingTimer <= 0) {
        this._handleRotorInteract();
      }
    };

    // Mouse / tap directly on a nearby Anemometer Gauge to rotate it
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.state !== GAME_STATES.PLAYING || this.completingTimer > 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const worldX = (e.clientX - rect.left) / this.worldScale + this.renderer.camera.x;
      const worldY = (e.clientY - rect.top) / this.worldScale + this.renderer.camera.y;
      const clickedNearGauge = this.gauges.some(
        (g) =>
          g.playerNear &&
          worldX >= g.x - 24 &&
          worldX <= g.x + g.w + 24 &&
          worldY >= g.y - 40 &&
          worldY <= g.y + g.h + 16
      );
      if (clickedNearGauge) {
        this._handleRotorInteract();
      }
    });
  }

  _fadeTransition(action) {
    this.ui.fade.classList.add("active");
    setTimeout(() => {
      action();
      requestAnimationFrame(() => {
        this.ui.fade.classList.remove("active");
      });
    }, 220);
  }

  _syncSettingsUI() {
    const s = this.saveData.settings;
    this.ui.sliderMusic.value = Math.round(s.musicVol * 100);
    this.ui.sliderSfx.value = Math.round(s.sfxVol * 100);
    this.ui.btnMute.textContent = s.muted ? "🔇" : "🔊";
    this.ui.btnMenuMute.textContent = s.muted ? "Sound: OFF" : "Sound: ON";
    this.ui.btnSettingsMute.textContent = s.muted ? "MUTED" : "UNMUTED";
    this.ui.btnSettingsTouch.textContent = this.touchEnabled ? "ON" : "OFF";
  }

  _syncMenuSummary() {
    const completed = Object.keys(this.saveData.levels).length;
    this.ui.menuProgress.textContent = `${completed} / ${LEVELS.length} Sectors Calibrated`;
    const nextSector = Math.min(LEVELS.length, this.saveData.maxUnlocked);
    this.ui.btnPlay.textContent = nextSector > 1 ? `CONTINUE SECTOR ${nextSector}` : "PLAY SECTOR 1";
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    // Scale world cleanly for mobile portrait/landscape and large desktops
    this.worldScale = Math.max(0.56, Math.min(1.18, Math.min(cssW / 980, cssH / 640)));
    this.viewW = cssW / this.worldScale;
    this.viewH = cssH / this.worldScale;
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
    this.ctx.setTransform(dpr * this.worldScale, 0, 0, dpr * this.worldScale, 0, 0);
  }

  _setState(nextState) {
    this.state = nextState;
    const screens = [
      this.ui.menu,
      this.ui.levels,
      this.ui.settings,
      this.ui.controls,
      this.ui.pause,
      this.ui.victory,
      this.ui.defeat,
      this.ui.campaign,
    ];
    for (const s of screens) s.classList.add("hidden");

    const showHud = nextState === GAME_STATES.PLAYING || nextState === GAME_STATES.PAUSED;
    this.ui.hud.classList.toggle("hidden", !showHud);
    this.ui.hudObjective.classList.toggle("hidden", nextState !== GAME_STATES.PLAYING);

    if (nextState === GAME_STATES.MENU) {
      this.ui.menu.classList.remove("hidden");
      this._syncMenuSummary();
      this._syncSettingsUI();
      audio.startMusic("menu");
    } else if (nextState === GAME_STATES.LEVEL_SELECT) {
      this.ui.levels.classList.remove("hidden");
      audio.startMusic("menu");
    } else if (nextState === GAME_STATES.SETTINGS) {
      this.ui.settings.classList.remove("hidden");
    } else if (nextState === GAME_STATES.CONTROLS) {
      this.ui.controls.classList.remove("hidden");
    } else if (nextState === GAME_STATES.PAUSED) {
      this.ui.pause.classList.remove("hidden");
    } else if (nextState === GAME_STATES.VICTORY) {
      this.ui.victory.classList.remove("hidden");
    } else if (nextState === GAME_STATES.DEFEAT) {
      this.ui.defeat.classList.remove("hidden");
    } else if (nextState === GAME_STATES.CAMPAIGN_COMPLETE) {
      this.ui.campaign.classList.remove("hidden");
    } else if (nextState === GAME_STATES.PLAYING) {
      audio.startMusic("game");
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
      const unlocked = lvl.id <= this.saveData.maxUnlocked;
      const record = this.saveData.levels[lvl.id];
      const tile = document.createElement("button");
      tile.className = `level-tile ${record ? "completed" : ""} ${!unlocked ? "locked" : ""}`;
      tile.disabled = !unlocked;
      const stars = !unlocked
        ? "🔒 LOCKED"
        : record
        ? "★".repeat(record.stars) + "☆".repeat(3 - record.stars)
        : "☆☆☆";
      const meta = record
        ? `Best: ${record.bestScore} pts · ${this._formatTime(record.bestTime)}`
        : `${lvl.gauges.length} Gauges · Budget ${lvl.moveBudget}`;
      tile.innerHTML = `
        <div class="level-tile-top">
          <span>SECTOR ${String(lvl.id).padStart(2, "0")}</span>
          <span>${stars}</span>
        </div>
        <div class="level-tile-name">${lvl.name}</div>
        <div class="level-tile-meta">${meta}</div>
      `;
      if (unlocked) {
        tile.addEventListener("click", () => {
          audio.unlock();
          audio.click();
          this._fadeTransition(() => this.startLevel(idx));
        });
      }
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
    this.prevWarnSet.clear();

    this.particles.clear();
    this.player.reset(lvl.spawn.x, lvl.spawn.y);
    this.lastSafePos = { x: lvl.spawn.x, y: lvl.spawn.y };
    this.hearts = this.maxHearts;
    this.movesLeft = lvl.moveBudget ?? 8;
    this.maxMoves = this.movesLeft;
    this.toastTimer = 0;
    this.completingTimer = 0;
    this.ui.hudToast?.classList.add("hidden");
    this.elapsedTime = 0;

    this.renderer.resetCamera(this.player, lvl, this.viewW, this.viewH);
    this._lastHudKey = "";
    if (resetHUD) {
      this.ui.hudObjectiveText.textContent = lvl.subtitle;
      this._updateHUD();
    }
  }

  _updateHUD() {
    const calibratedCount = this.gauges.filter((g) => g.calibrated).length;
    const sec = Math.floor(this.elapsedTime);
    const hudKey = `${this.level.id}_${calibratedCount}_${this.movesLeft}_${this.hearts}_${sec}`;
    if (hudKey === this._lastHudKey) return;
    this._lastHudKey = hudKey;

    const gaugeWord = this.gauges.length === 1 ? "Gauge" : "Gauges";
    this.ui.hudLevelName.textContent = `${String(this.level.id).padStart(2, "0")} · ${this.level.name}`;
    this.ui.hudGauges.textContent = `${calibratedCount} / ${this.gauges.length} ${gaugeWord}`;
    this.ui.hudGaugeChips.innerHTML = this.gauges
      .map((g) => `<span class="gauge-chip ${g.calibrated ? "done" : ""}" title="${g.label}: ${g.targetKnots} kn"></span>`)
      .join("");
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
    } else if (
      this.state === GAME_STATES.MENU ||
      this.state === GAME_STATES.LEVEL_SELECT ||
      this.state === GAME_STATES.SETTINGS
    ) {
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
    if (this.completingTimer > 0) {
      this.completingTimer -= dt;
      for (const g of this.gauges) g.update(dt);
      this.particles.update(dt);
      this.renderer.update(dt, this.player, this.level, this.viewW, this.viewH);
      if (this.completingTimer <= 0) {
        this._finishVictory();
      }
      return;
    }

    this.elapsedTime += dt;
    this.input.update(dt, PHYSICS.jumpBufferTime);

    for (const h of this.hoppers) h.update(dt);
    for (const m of this.movingPlatforms) m.update(dt);
    for (const t of this.tempPlatforms) t.update(dt);
    for (const b of this.blockedPassages) b.update(dt);
    for (const mac of this.machinery) mac.update(dt);
    for (const u of this.updrafts) u.update(dt);
    for (const v of this.valves) v.update(dt);
    for (const vent of this.vents) {
      vent.update(dt);
      if (vent.warning && !this.prevWarnSet.has(vent)) {
        this.prevWarnSet.add(vent);
        audio.hazardWarn();
      } else if (!vent.warning) {
        this.prevWarnSet.delete(vent);
      }
    }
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

    if (this.player.x < 0) {
      this.player.x = 0;
      this.player.vx = 0;
    } else if (this.player.x + this.player.w > this.level.width) {
      this.player.x = this.level.width - this.player.w;
      this.player.vx = 0;
    }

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

    for (const g of this.gauges) {
      const expanded = { x: g.x - 16, y: g.y - 12, w: g.w + 32, h: g.h + 24 };
      g.playerNear = rectsOverlap(this.player, expanded);
    }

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

    if (this.player.y > this.level.height + 80) {
      this._damagePlayer("You fell into the deep grain pit.", false);
    }

    this.player.updateAnimation(
      dt,
      (x, y, count) => {
        this.particles.spawn(x, y, count, {
          color: PALETTE.cream,
          speedMin: 15,
          speedMax: 45,
          sizeMin: 2,
          sizeMax: 3.5,
        });
      },
      () => audio.footstep()
    );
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
      this.player.x = this.lastSafePos.x;
      this.player.y = this.lastSafePos.y - 6;
      this.player.vx = 0;
      this.player.vy = 0;
    }
  }

  _beginLevelCompletion() {
    this.completingTimer = 0.7;
    audio.victory();
    this._showToast("ALL TOWERS CALIBRATED!");
    for (const g of this.gauges) {
      this.particles.spawn(g.x + g.w * 0.5, g.y + 20, 18, {
        color: PALETTE.gold,
        speedMin: 60,
        speedMax: 180,
        angleMin: -Math.PI,
        angleMax: Math.PI,
        gravity: 140,
      });
    }
  }

  _finishVictory() {
    const moveBonus = this.movesLeft * 100;
    const timeBonus = Math.max(0, Math.round((this.level.parTime - this.elapsedTime) * 15));
    const score = 500 + this.hearts * 150 + moveBonus + timeBonus;
    const stars = this.hearts === 3 && this.elapsedTime <= this.level.parTime ? 3 : this.hearts >= 2 ? 2 : 1;

    const prev = this.saveData.levels[this.level.id];
    const bestScore = Math.max(score, prev?.bestScore || 0);
    this.saveData.levels[this.level.id] = {
      stars: Math.max(stars, prev?.stars || 0),
      bestScore,
      bestTime: prev ? Math.min(this.elapsedTime, prev.bestTime) : this.elapsedTime,
    };

    if (this.level.id >= this.saveData.maxUnlocked && this.level.id < LEVELS.length) {
      this.saveData.maxUnlocked = this.level.id + 1;
    }
    this._persistSave();

    const isFinal = this.currentLevelIndex === LEVELS.length - 1;
    this.ui.victoryTitle.textContent = isFinal ? "Final Sector Calibrated!" : `Sector ${this.level.id} Calibrated!`;
    this.ui.victoryStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    this.ui.victoryTime.textContent = this._formatTime(this.elapsedTime);
    this.ui.victoryHearts.textContent = `${this.hearts} / ${this.maxHearts}`;
    this.ui.victoryScore.textContent = `${score}`;
    this.ui.victoryBest.textContent = `${bestScore}`;
    this.ui.victoryBonus.textContent = `+${moveBonus} PTS (${this.movesLeft} moves left)`;
    this.ui.btnNextLevel.textContent = isFinal ? "COMPLETE CAMPAIGN →" : "NEXT SECTOR →";
    this._setState(GAME_STATES.VICTORY);
  }

  _showCampaignComplete() {
    let totalStars = 0;
    let totalScore = 0;
    for (const lvl of LEVELS) {
      const rec = this.saveData.levels[lvl.id];
      if (rec) {
        totalStars += rec.stars;
        totalScore += rec.bestScore;
      }
    }
    this.ui.campaignStars.textContent = `${totalStars} / ${LEVELS.length * 3} ★`;
    this.ui.campaignScore.textContent = `${totalScore} PTS`;
    this._setState(GAME_STATES.CAMPAIGN_COMPLETE);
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
    audio.rotorTurn();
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
      audio.calibrateMiss();
      this._showToast(`Rotor ${nearby.angleIndex * 45}° · ${nearby.currentTargetKnots} kn (-1 Move)`);
    }

    this._updateHUD();

    if (this.gauges.every((g) => g.calibrated)) {
      this._beginLevelCompletion();
      return;
    }

    if (this.movesLeft <= 0) {
      audio.defeat();
      this.ui.defeatReason.textContent = "Move budget exhausted! No rotor adjustments remaining.";
      this._setState(GAME_STATES.DEFEAT);
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new GranaryAnemometerGame();
});
