'use strict';

(() => {
  const GameState = Object.freeze({
    BOOT: 'BOOT',
    READY: 'READY',
    RUNNING: 'RUNNING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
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

  /**
   * Core Lock Ward game controller responsible for initialization,
   * input tracking, fixed-bounds update loop, and canvas rendering.
   */
  class LockWardGame {
    constructor() {
      this.state = GameState.BOOT;
      this.ward = 1;
      this.score = 0;
      this.elapsedTime = 0;
      this.lastTimestamp = 0;
      this.animationFrameId = null;

      this.keys = new Set();
      this.dom = {};
      this.ctx = null;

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

      this.configureCanvasResolution();
      this.bindEvents();
      this.resetWorld();
      this.setState(GameState.READY);

      this.dom.initStatus.textContent = 'Engine Ready';
      this.render();
      this.startLoop();

      return true;
    }

    bindDom() {
      const canvas = document.getElementById('game-canvas');
      if (!canvas) {
        return false;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return false;
      }

      this.ctx = ctx;
      this.dom = {
        canvas,
        hudState: document.getElementById('hud-state'),
        hudWard: document.getElementById('hud-ward'),
        hudScore: document.getElementById('hud-score'),
        btnStart: document.getElementById('btn-start'),
        btnPause: document.getElementById('btn-pause'),
        btnReset: document.getElementById('btn-reset'),
        overlay: document.getElementById('stage-overlay'),
        overlayTitle: document.getElementById('overlay-title'),
        overlaySubtitle: document.getElementById('overlay-subtitle'),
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
        if (this.state === GameState.PAUSED) {
          this.resume();
        } else {
          this.start();
        }
      });

      this.dom.btnPause.addEventListener('click', () => this.togglePause());
      this.dom.btnReset.addEventListener('click', () => this.resetToReady());
    }

    resetWorld() {
      this.ward = 1;
      this.score = 0;
      this.elapsedTime = 0;
      this.player = this.createInitialPlayer();
      this.keys.clear();
      this.syncHud();
    }

    start() {
      this.resetWorld();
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

    resetToReady() {
      this.resetWorld();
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
      const { overlay, overlayTitle, overlaySubtitle, btnStart } = this.dom;

      if (this.state === GameState.RUNNING) {
        overlay.classList.add('is-hidden');
        return;
      }

      overlay.classList.remove('is-hidden');

      if (this.state === GameState.PAUSED) {
        overlayTitle.textContent = 'Ward Paused';
        overlaySubtitle.textContent = 'Press P, Esc, or Resume to continue.';
        btnStart.textContent = 'Resume Game';
      } else if (this.state === GameState.GAME_OVER) {
        overlayTitle.textContent = 'Ward Breached';
        overlaySubtitle.textContent = `Final Score: ${this.score}`;
        btnStart.textContent = 'Play Again';
      } else {
        overlayTitle.textContent = 'Lock Ward';
        overlaySubtitle.textContent =
          'Core engine ready. Start to activate the ward loop and test movement controls.';
        btnStart.textContent = 'Start Game';
      }
    }

    onKeyDown(event) {
      const code = event.code;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        event.preventDefault();
      }

      if (code === 'Space' || code === 'Enter') {
        if (this.state === GameState.READY || this.state === GameState.GAME_OVER) {
          event.preventDefault();
          this.start();
          return;
        }
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (this.state === GameState.RUNNING || this.state === GameState.PAUSED) {
          this.togglePause();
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

      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, width, height);

      this.renderGrid(ctx, width, height);
      this.renderWardBounds(ctx, width, height);
      this.renderPlayer(ctx);
    }

    renderGrid(ctx, width, height) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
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
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
    }

    renderPlayer(ctx) {
      const { x, y, radius } = this.player;
      const pulse = 1 + Math.sin(this.elapsedTime * 4) * 0.08;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.6 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();
      ctx.restore();
    }
  }

  function bootstrap() {
    const game = new LockWardGame();
    const initialized = game.init();

    if (!initialized) {
      const status = document.getElementById('init-status');
      if (status) {
        status.textContent = 'Initialization failed';
      }
      return;
    }

    window.LockWard = game;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
