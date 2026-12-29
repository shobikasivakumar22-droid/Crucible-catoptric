'use strict';

(() => {
  const GameState = Object.freeze({
    BOOT: 'BOOT',
    READY: 'READY',
    RUNNING: 'RUNNING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
  });

  const MenuView = Object.freeze({
    HOME: 'HOME',
    LEVELS: 'LEVELS',
    SETTINGS: 'SETTINGS',
  });

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 960,
    LOGICAL_HEIGHT: 540,
    MAX_DELTA_SECONDS: 0.05,
    GRID_SIZE: 40,
    WARD_PADDING: 12,
    PLAYER_RADIUS: 14,
    PLAYER_SPEED: 260,
  });

  const INTENSITY_PRESETS = Object.freeze({
    low: { emberCount: 45, rayCount: 4, glowAlpha: 0.65 },
    medium: { emberCount: 95, rayCount: 7, glowAlpha: 0.9 },
    high: { emberCount: 160, rayCount: 10, glowAlpha: 1.15 },
  });

  /**
   * Lightweight Web Audio synthesizer for subtle forge UI chimes.
   */
  class ForgeAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    ensureContext() {
      if (!this.enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playChime(freq = 440, duration = 0.09, gainPeak = 0.05, type = 'triangle') {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
  }

  /**
   * Animated crucible furnace background: molten hearth, rising ember particles,
   * heat wisps, and catoptric mirror-light rays.
   */
  class FurnaceBackground {
    constructor() {
      this.embers = [];
      this.sparks = [];
      this.wisps = [];
      this.intensity = 'medium';
      this.reducedMotion = false;
      this.rebuildParticles();
    }

    setIntensity(level) {
      if (!INTENSITY_PRESETS[level]) return;
      this.intensity = level;
      this.rebuildParticles();
    }

    setReducedMotion(enabled) {
      this.reducedMotion = Boolean(enabled);
    }

    rebuildParticles() {
      const preset = INTENSITY_PRESETS[this.intensity];
      this.embers = [];
      this.sparks = [];
      this.wisps = [];

      for (let i = 0; i < preset.emberCount; i += 1) {
        this.embers.push(this.createEmber(true));
      }

      const sparkCount = Math.round(preset.emberCount * 0.25);
      for (let i = 0; i < sparkCount; i += 1) {
        this.sparks.push(this.createSpark(true));
      }

      for (let i = 0; i < 14; i += 1) {
        this.wisps.push(this.createWisp(true));
      }
    }

    createEmber(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const spreadX = w * 0.5 + (Math.random() - 0.5) * w * 0.92;
      return {
        x: spreadX,
        y: randomY ? Math.random() * h : h + 10 + Math.random() * 40,
        vx: (Math.random() - 0.5) * 22,
        vy: -(34 + Math.random() * 78),
        size: 1.3 + Math.random() * 3.1,
        life: randomY ? Math.random() : 0,
        decay: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        sway: 10 + Math.random() * 24,
        hue: Math.random() < 0.28 ? 44 : 18 + Math.random() * 20,
      };
    }

    createSpark(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      return {
        x: w * 0.2 + Math.random() * (w * 0.6),
        y: randomY ? Math.random() * h : h + 6,
        vx: (Math.random() - 0.5) * 55,
        vy: -(110 + Math.random() * 140),
        length: 6 + Math.random() * 12,
        alpha: 0.45 + Math.random() * 0.5,
      };
    }

    createWisp(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      return {
        x: w * 0.1 + Math.random() * (w * 0.8),
        y: randomY ? Math.random() * h : h + 60,
        radius: 50 + Math.random() * 90,
        vy: -(16 + Math.random() * 22),
        drift: (Math.random() - 0.5) * 14,
        alpha: 0.03 + Math.random() * 0.04,
      };
    }

    update(dt) {
      const speedFactor = this.reducedMotion ? 0.35 : 1;

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        e.phase += dt * 2.5 * speedFactor;
        e.x += (e.vx + Math.sin(e.phase) * e.sway) * dt * speedFactor;
        e.y += e.vy * dt * speedFactor;
        e.life += e.decay * dt * speedFactor;

        if (e.y < -20 || e.life >= 1) {
          this.embers[i] = this.createEmber(false);
        }
      }

      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        s.x += s.vx * dt * speedFactor;
        s.y += s.vy * dt * speedFactor;

        if (s.y < -30) {
          this.sparks[i] = this.createSpark(false);
        }
      }

      for (let i = 0; i < this.wisps.length; i += 1) {
        const w = this.wisps[i];
        w.x += w.drift * dt * speedFactor;
        w.y += w.vy * dt * speedFactor;

        if (w.y < -w.radius) {
          this.wisps[i] = this.createWisp(false);
        }
      }
    }

    render(ctx, time) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const preset = INTENSITY_PRESETS[this.intensity];
      const pulse = this.reducedMotion ? 1 : 0.92 + Math.sin(time * 2.6) * 0.08;

      // 1. Deep obsidian chamber base
      const chamberGrad = ctx.createLinearGradient(0, 0, 0, h);
      chamberGrad.addColorStop(0, '#060406');
      chamberGrad.addColorStop(0.58, '#12080a');
      chamberGrad.addColorStop(1, '#2a0e07');
      ctx.fillStyle = chamberGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Molten hearth radial bloom at bottom center
      const coreRadius = 460 * pulse;
      const hearthGrad = ctx.createRadialGradient(w * 0.5, h + 30, 18, w * 0.5, h + 30, coreRadius);
      hearthGrad.addColorStop(0, `rgba(255, 240, 190, ${0.85 * preset.glowAlpha})`);
      hearthGrad.addColorStop(0.18, `rgba(255, 148, 42, ${0.62 * preset.glowAlpha})`);
      hearthGrad.addColorStop(0.46, `rgba(210, 56, 16, ${0.34 * preset.glowAlpha})`);
      hearthGrad.addColorStop(1, 'rgba(20, 6, 5, 0)');
      ctx.fillStyle = hearthGrad;
      ctx.fillRect(0, 0, w, h);

      // 3. Catoptric refracted light rays rising from the crucible core
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < preset.rayCount; i += 1) {
        const t = i / Math.max(1, preset.rayCount - 1) - 0.5;
        const sway = this.reducedMotion ? 0 : Math.sin(time * 0.9 + i * 1.4) * 28;
        const topX = w * 0.5 + t * w * 0.95 + sway;
        const rayWidth = 55 + (i % 3) * 24;

        const rayGrad = ctx.createLinearGradient(w * 0.5, h, topX, 0);
        rayGrad.addColorStop(0, `rgba(255, 165, 68, ${0.11 * preset.glowAlpha})`);
        rayGrad.addColorStop(0.55, `rgba(255, 110, 32, ${0.04 * preset.glowAlpha})`);
        rayGrad.addColorStop(1, 'rgba(255, 90, 20, 0)');

        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 26, h + 10);
        ctx.lineTo(w * 0.5 + 26, h + 10);
        ctx.lineTo(topX + rayWidth * 0.5, -10);
        ctx.lineTo(topX - rayWidth * 0.5, -10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 4. Forged furnace archway / catoptric lattice silhouette
      this.renderFurnaceArch(ctx, w, h);

      // 5. Rising smoke / heat wisps
      for (let i = 0; i < this.wisps.length; i += 1) {
        const wisp = this.wisps[i];
        const g = ctx.createRadialGradient(wisp.x, wisp.y, 4, wisp.x, wisp.y, wisp.radius);
        g.addColorStop(0, `rgba(255, 124, 52, ${wisp.alpha * preset.glowAlpha})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(wisp.x, wisp.y, wisp.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Glowing embers & fast sparks
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        const alpha = Math.max(0, (1 - e.life) * 0.85);
        const radius = e.size * (1 - e.life * 0.35);

        ctx.fillStyle = `hsla(${e.hue}, 100%, 66%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (e.size > 2.4) {
          ctx.fillStyle = `hsla(${e.hue}, 100%, 55%, ${alpha * 0.25})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, radius * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        ctx.strokeStyle = `rgba(255, 224, 150, ${s.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
        ctx.stroke();
      }

      ctx.restore();

      // 7. Molten crucible grate & rim at very bottom
      this.renderFurnaceGrate(ctx, w, h, pulse, preset.glowAlpha);
    }

    renderFurnaceArch(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 165, 86, 0.14)';
      ctx.lineWidth = 1.5;

      // Concentric catoptric arch rings
      const cx = w * 0.5;
      const cy = h * 0.98;
      [220, 320, 420].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      });

      // Subtle iron side pillars framing the crucible
      ctx.fillStyle = 'rgba(8, 4, 6, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(92, 0);
      ctx.lineTo(48, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w - 92, 0);
      ctx.lineTo(w - 48, h);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    renderFurnaceGrate(ctx, w, h, pulse, glowAlpha) {
      ctx.save();
      const bedGrad = ctx.createLinearGradient(0, h - 38, 0, h);
      bedGrad.addColorStop(0, 'rgba(255, 120, 30, 0)');
      bedGrad.addColorStop(1, `rgba(255, 180, 70, ${0.55 * pulse * glowAlpha})`);
      ctx.fillStyle = bedGrad;
      ctx.fillRect(0, h - 38, w, 38);

      // Iron grate bars
      ctx.fillStyle = '#090406';
      const barCount = 13;
      const span = w * 0.72;
      const startX = (w - span) * 0.5;
      for (let i = 0; i < barCount; i += 1) {
        const bx = startX + (span / (barCount - 1)) * i - 5;
        ctx.fillRect(bx, h - 22, 10, 24);
      }
      ctx.restore();
    }
  }

  /**
   * Core Crucible Catoptric game controller.
   */
  class CrucibleGame {
    constructor() {
      this.state = GameState.BOOT;
      this.menuView = MenuView.HOME;
      this.ward = 1;
      this.wardName = 'Ember Hearth';
      this.score = 0;
      this.elapsedTime = 0;
      this.menuTime = 0;
      this.lastTimestamp = 0;
      this.fps = 60;
      this.animationFrameId = null;

      this.settings = {
        intensity: 'medium',
        audio: true,
        reducedMotion: false,
        telemetry: false,
      };

      this.keys = new Set();
      this.dom = {};
      this.ctx = null;

      this.audio = new ForgeAudio();
      this.furnace = new FurnaceBackground();
      this.player = this.createInitialPlayer();

      this.handleFrame = this.loop.bind(this);
      this.handleKeyDown = this.onKeyDown.bind(this);
      this.handleKeyUp = this.onKeyUp.bind(this);
      this.handleResize = this.configureCanvasResolution.bind(this);
    }

    createInitialPlayer() {
      return {
        x: CONFIG.LOGICAL_WIDTH / 2,
        y: CONFIG.LOGICAL_HEIGHT / 2,
        vx: 0,
        vy: 0,
        radius: CONFIG.PLAYER_RADIUS,
        speed: CONFIG.PLAYER_SPEED,
      };
    }

    init() {
      if (!this.bindDom()) {
        return false;
      }

      this.loadSettings();
      this.applySettings();
      this.configureCanvasResolution();
      this.bindEvents();
      this.resetWorld();
      this.setState(GameState.READY);

      this.dom.initStatus.textContent = 'Crucible Ignited';
      this.render();
      this.startLoop();

      return true;
    }

    bindDom() {
      const canvas = document.getElementById('game-canvas');
      if (!canvas) return false;

      const ctx = canvas.getContext('2d');
      if (!ctx) return false;

      this.ctx = ctx;
      this.dom = {
        canvas,
        hudState: document.getElementById('hud-state'),
        hudWard: document.getElementById('hud-ward'),
        hudScore: document.getElementById('hud-score'),
        btnPause: document.getElementById('btn-pause'),
        btnReset: document.getElementById('btn-reset'),
        overlay: document.getElementById('stage-overlay'),
        menuView: document.getElementById('menu-view'),
        levelsView: document.getElementById('levels-view'),
        settingsView: document.getElementById('settings-view'),
        overlayEyebrow: document.getElementById('overlay-eyebrow'),
        overlayTitle: document.getElementById('overlay-title'),
        overlaySubtitle: document.getElementById('overlay-subtitle'),
        selectedWardLabel: document.getElementById('selected-ward-label'),
        btnStart: document.getElementById('btn-start'),
        btnStartLabel: document.querySelector('#btn-start .glow-btn__label'),
        btnLevels: document.getElementById('btn-levels'),
        btnSettings: document.getElementById('btn-settings'),
        btnLevelsBack: document.getElementById('btn-levels-back'),
        btnLevelsPlay: document.getElementById('btn-levels-play'),
        btnSettingsBack: document.getElementById('btn-settings-back'),
        levelCards: Array.from(document.querySelectorAll('.level-card')),
        intensityBtns: Array.from(document.querySelectorAll('[data-setting="intensity"]')),
        toggleAudio: document.getElementById('toggle-audio'),
        toggleMotion: document.getElementById('toggle-motion'),
        toggleTelemetry: document.getElementById('toggle-telemetry'),
        initStatus: document.getElementById('init-status'),
      };

      return true;
    }

    configureCanvasResolution() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dom.canvas.width = CONFIG.LOGICAL_WIDTH * dpr;
      this.dom.canvas.height = CONFIG.LOGICAL_HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    bindEvents() {
      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('resize', this.handleResize);

      this.dom.btnStart.addEventListener('click', () => {
        this.audio.playChime(520, 0.12, 0.06);
        if (this.state === GameState.PAUSED) {
          this.resume();
        } else {
          this.start();
        }
      });

      this.dom.btnLevels.addEventListener('click', () => {
        this.audio.playChime(390, 0.08, 0.05);
        this.setMenuView(MenuView.LEVELS);
      });

      this.dom.btnSettings.addEventListener('click', () => {
        this.audio.playChime(390, 0.08, 0.05);
        this.setMenuView(MenuView.SETTINGS);
      });

      this.dom.btnLevelsBack.addEventListener('click', () => {
        this.audio.playChime(310, 0.08, 0.04);
        this.setMenuView(MenuView.HOME);
      });

      this.dom.btnLevelsPlay.addEventListener('click', () => {
        this.audio.playChime(560, 0.12, 0.06);
        this.start();
      });

      this.dom.btnSettingsBack.addEventListener('click', () => {
        this.audio.playChime(310, 0.08, 0.04);
        this.setMenuView(MenuView.HOME);
      });

      this.dom.levelCards.forEach((card) => {
        card.addEventListener('click', () => {
          const ward = Number(card.dataset.ward) || 1;
          const name = card.dataset.name || 'Ember Hearth';
          this.selectWard(ward, name);
          this.audio.playChime(460, 0.07, 0.05);
        });
      });

      this.dom.intensityBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings.intensity = btn.dataset.value || 'medium';
          this.applySettings();
          this.saveSettings();
          this.audio.playChime(440, 0.07, 0.04);
        });
      });

      this.dom.toggleAudio.addEventListener('click', () => {
        this.settings.audio = !this.settings.audio;
        this.applySettings();
        this.saveSettings();
        if (this.settings.audio) {
          this.audio.playChime(520, 0.08, 0.05);
        }
      });

      this.dom.toggleMotion.addEventListener('click', () => {
        this.settings.reducedMotion = !this.settings.reducedMotion;
        this.applySettings();
        this.saveSettings();
        this.audio.playChime(420, 0.07, 0.04);
      });

      this.dom.toggleTelemetry.addEventListener('click', () => {
        this.settings.telemetry = !this.settings.telemetry;
        this.applySettings();
        this.saveSettings();
        this.audio.playChime(420, 0.07, 0.04);
      });

      this.dom.btnPause.addEventListener('click', () => this.togglePause());
      this.dom.btnReset.addEventListener('click', () => this.resetToMenu());
    }

    loadSettings() {
      try {
        const raw = window.localStorage.getItem('crucible_catoptric_settings');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (INTENSITY_PRESETS[parsed.intensity]) {
            this.settings.intensity = parsed.intensity;
          }
          if (typeof parsed.audio === 'boolean') {
            this.settings.audio = parsed.audio;
          }
          if (typeof parsed.reducedMotion === 'boolean') {
            this.settings.reducedMotion = parsed.reducedMotion;
          }
          if (typeof parsed.telemetry === 'boolean') {
            this.settings.telemetry = parsed.telemetry;
          }
        }
      } catch {
        // Ignore storage access errors in restricted contexts
      }
    }

    saveSettings() {
      try {
        window.localStorage.setItem(
          'crucible_catoptric_settings',
          JSON.stringify(this.settings)
        );
      } catch {
        // Ignore storage access errors
      }
    }

    applySettings() {
      this.audio.enabled = this.settings.audio;
      this.furnace.setIntensity(this.settings.intensity);
      this.furnace.setReducedMotion(this.settings.reducedMotion);
      document.body.classList.toggle('reduced-motion', this.settings.reducedMotion);

      this.dom.intensityBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.value === this.settings.intensity);
      });

      this.syncToggleButton(this.dom.toggleAudio, this.settings.audio);
      this.syncToggleButton(this.dom.toggleMotion, this.settings.reducedMotion);
      this.syncToggleButton(this.dom.toggleTelemetry, this.settings.telemetry);
    }

    syncToggleButton(button, isOn) {
      button.classList.toggle('is-on', isOn);
      button.setAttribute('aria-pressed', String(isOn));
      const label = button.querySelector('.toggle-text');
      if (label) {
        label.textContent = isOn ? 'On' : 'Off';
      }
    }

    selectWard(ward, name) {
      this.ward = ward;
      this.wardName = name;

      this.dom.levelCards.forEach((card) => {
        card.classList.toggle('is-selected', Number(card.dataset.ward) === ward);
      });

      const roman = ['I', 'II', 'III', 'IV'][ward - 1] || String(ward);
      this.dom.selectedWardLabel.textContent = `${roman} — ${name}`;
      this.syncHud();
    }

    setMenuView(view) {
      this.menuView = view;
      this.dom.menuView.classList.toggle('is-hidden', view !== MenuView.HOME);
      this.dom.levelsView.classList.toggle('is-hidden', view !== MenuView.LEVELS);
      this.dom.settingsView.classList.toggle('is-hidden', view !== MenuView.SETTINGS);
    }

    resetWorld() {
      this.score = 0;
      this.elapsedTime = 0;
      this.player = this.createInitialPlayer();
      this.keys.clear();
      this.syncHud();
    }

    start() {
      this.resetWorld();
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.RUNNING);
    }

    resume() {
      if (this.state === GameState.PAUSED) {
        this.setState(GameState.RUNNING);
      }
    }

    togglePause() {
      if (this.state === GameState.RUNNING) {
        this.setState(GameState.PAUSED);
      } else if (this.state === GameState.PAUSED) {
        this.setState(GameState.RUNNING);
      }
    }

    resetToMenu() {
      this.resetWorld();
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.READY);
    }

    setState(nextState) {
      this.state = nextState;
      this.syncHud();
      this.syncOverlay();
    }

    syncHud() {
      this.dom.hudState.textContent = this.state;
      this.dom.hudWard.textContent = String(this.ward);
      this.dom.hudScore.textContent = String(this.score);

      const isActive = this.state === GameState.RUNNING || this.state === GameState.PAUSED;
      this.dom.btnPause.disabled = !isActive;
      this.dom.btnReset.disabled = this.state === GameState.READY || this.state === GameState.BOOT;
      this.dom.btnPause.textContent = this.state === GameState.PAUSED ? 'Resume' : 'Pause';
    }

    syncOverlay() {
      const { overlay, overlayEyebrow, overlayTitle, overlaySubtitle, btnStartLabel } = this.dom;

      if (this.state === GameState.RUNNING) {
        overlay.classList.add('is-hidden');
        return;
      }

      overlay.classList.remove('is-hidden');

      if (this.state === GameState.PAUSED) {
        this.setMenuView(MenuView.HOME);
        overlayEyebrow.textContent = `Ward ${this.ward} — ${this.wardName}`;
        overlayTitle.textContent = 'WARD PAUSED';
        overlaySubtitle.textContent = 'The crucible holds its flame. Resume or adjust your forge settings.';
        btnStartLabel.textContent = 'Resume Game';
      } else if (this.state === GameState.GAME_OVER) {
        this.setMenuView(MenuView.HOME);
        overlayEyebrow.textContent = 'Containment Broken';
        overlayTitle.textContent = 'FURNACE OVERFLOW';
        overlaySubtitle.textContent = `Final Score: ${this.score}`;
        btnStartLabel.textContent = 'Play Again';
      } else {
        overlayEyebrow.textContent = 'Solar Forge • Mirror Ward';
        overlayTitle.textContent = 'CRUCIBLE CATOPTRIC';
        overlaySubtitle.textContent =
          'Refract the living flame. Seal the ward before the furnace overflows.';
        btnStartLabel.textContent = 'Start Game';
      }
    }

    onKeyDown(event) {
      const code = event.code;

      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        (code === 'Space' && activeTag !== 'BUTTON')
      ) {
        event.preventDefault();
      }

      if (code === 'Escape') {
        if (this.state !== GameState.RUNNING && this.menuView !== MenuView.HOME) {
          this.setMenuView(MenuView.HOME);
          return;
        }
        if (this.state === GameState.RUNNING || this.state === GameState.PAUSED) {
          this.togglePause();
          return;
        }
      }

      if (code === 'KeyP') {
        if (this.state === GameState.RUNNING || this.state === GameState.PAUSED) {
          this.togglePause();
          return;
        }
      }

      if (code === 'Enter' && this.menuView === MenuView.HOME) {
        if (
          activeTag !== 'BUTTON' &&
          (this.state === GameState.READY || this.state === GameState.GAME_OVER)
        ) {
          event.preventDefault();
          this.audio.playChime(520, 0.12, 0.06);
          this.start();
          return;
        }
      }

      this.keys.add(code);
    }

    onKeyUp(event) {
      this.keys.delete(event.code);
    }

    startLoop() {
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
      }
      this.lastTimestamp = performance.now();
      this.animationFrameId = requestAnimationFrame(this.handleFrame);
    }

    loop(timestamp) {
      const rawDelta = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDelta, 0), CONFIG.MAX_DELTA_SECONDS);

      if (rawDelta > 0) {
        const instantFps = 1 / rawDelta;
        this.fps = this.fps * 0.9 + instantFps * 0.1;
      }

      this.menuTime += dt;
      if (this.state !== GameState.PAUSED) {
        this.furnace.update(dt);
      }

      if (this.state === GameState.RUNNING) {
        this.update(dt);
      }

      this.render();
      this.animationFrameId = requestAnimationFrame(this.handleFrame);
    }

    update(dt) {
      this.elapsedTime += dt;

      let moveX = 0;
      let moveY = 0;

      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

      if (moveX !== 0 && moveY !== 0) {
        const invSqrt2 = Math.SQRT1_2;
        moveX *= invSqrt2;
        moveY *= invSqrt2;
      }

      this.player.vx = moveX * this.player.speed;
      this.player.vy = moveY * this.player.speed;

      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;

      const margin = CONFIG.WARD_PADDING + this.player.radius;
      const minX = margin;
      const maxX = CONFIG.LOGICAL_WIDTH - margin;
      const minY = margin;
      const maxY = CONFIG.LOGICAL_HEIGHT - margin;

      this.player.x = Math.max(minX, Math.min(maxX, this.player.x));
      this.player.y = Math.max(minY, Math.min(maxY, this.player.y));
    }

    render() {
      const ctx = this.ctx;
      const width = CONFIG.LOGICAL_WIDTH;
      const height = CONFIG.LOGICAL_HEIGHT;

      this.furnace.render(ctx, this.menuTime);

      if (this.state === GameState.RUNNING || this.state === GameState.PAUSED) {
        this.renderArenaOverlay(ctx, width, height);
        this.renderGrid(ctx, width, height);
        this.renderWardBounds(ctx, width, height);
        this.renderPlayer(ctx);
      }

      if (this.settings.telemetry) {
        this.renderTelemetry(ctx);
      }
    }

    renderArenaOverlay(ctx, width, height) {
      ctx.fillStyle = 'rgba(7, 4, 6, 0.48)';
      ctx.fillRect(0, 0, width, height);
    }

    renderGrid(ctx, width, height) {
      ctx.strokeStyle = 'rgba(255, 168, 92, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = CONFIG.GRID_SIZE; x < width; x += CONFIG.GRID_SIZE) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = CONFIG.GRID_SIZE; y < height; y += CONFIG.GRID_SIZE) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }

      ctx.stroke();
    }

    renderWardBounds(ctx, width, height) {
      const pad = CONFIG.WARD_PADDING;
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.36)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
    }

    renderPlayer(ctx) {
      const { x, y, radius } = this.player;
      const pulse = 1 + Math.sin(this.elapsedTime * 4) * 0.08;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.7 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 145, 56, 0.2)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffb347';
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff4d4';
      ctx.stroke();
      ctx.restore();
    }

    renderTelemetry(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 6, 8, 0.72)';
      ctx.fillRect(18, 18, 152, 42);
      ctx.strokeStyle = 'rgba(255, 166, 94, 0.32)';
      ctx.lineWidth = 1;
      ctx.strokeRect(18, 18, 152, 42);

      ctx.fillStyle = '#ffd180';
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(`FPS: ${Math.round(this.fps)}`, 28, 36);
      ctx.fillText(`EMBERS: ${this.furnace.embers.length}`, 28, 52);
      ctx.restore();
    }
  }

  function bootstrap() {
    const game = new CrucibleGame();
    const initialized = game.init();

    if (!initialized) {
      const status = document.getElementById('init-status');
      if (status) {
        status.textContent = 'Initialization failed';
      }
      return;
    }

    window.CrucibleCatoptric = game;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
