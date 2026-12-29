'use strict';

(() => {
  const GameState = Object.freeze({
    BOOT: 'BOOT',
    READY: 'READY',
    RUNNING: 'RUNNING',
    PAUSED: 'PAUSED',
    WARD_CLEARED: 'WARD_CLEARED',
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
    WARD_PADDING: 16,
    PLAYER_RADIUS: 14,
    PLAYER_SPEED: 255,
    INTERACT_RADIUS: 68,
    CLICK_INTERACT_RADIUS: 105,
    MAX_BEAM_BOUNCES: 10,
  });

  const INTENSITY_PRESETS = Object.freeze({
    low: { emberCount: 55, aetherCount: 18, rayCount: 5, glowAlpha: 0.7 },
    medium: { emberCount: 110, aetherCount: 34, rayCount: 8, glowAlpha: 0.95 },
    high: { emberCount: 175, aetherCount: 52, rayCount: 11, glowAlpha: 1.2 },
  });

  const BEAM_COLORS = Object.freeze({
    solar: {
      core: '#fff7d6',
      mid: '#ffb347',
      outer: 'rgba(255, 107, 26, 0.45)',
      spark: '#ffd166',
      label: 'SOLAR',
    },
    aether: {
      core: '#e6fbff',
      mid: '#38bdf8',
      outer: 'rgba(37, 99, 235, 0.48)',
      spark: '#7be3ff',
      label: 'AETHER',
    },
  });

  /**
   * Blueprints for the 4 playable steampunk foundry halls.
   * Each hall contains solid iron walls/pillars, walkable platforms/catwalks,
   * glowing furnaces (beam emitters), rotatable catoptric mirrors, steam valves,
   * blast shutters, optical receptors, and a ward exit gate.
   */
  const WARD_BLUEPRINTS = [
    {
      ward: 1,
      name: 'Ember Hearth',
      subtitle: 'Rotate the brass mirrors and engage the steam valve to seal the Solar Receptor.',
      spawn: { x: 110, y: 420 },
      platforms: [
        { x: 40, y: 60, w: 490, h: 120, label: 'NORTH CATWALK' },
        { x: 200, y: 340, w: 340, h: 120, label: 'HEARTH DECK' },
        { x: 730, y: 70, w: 180, h: 390, label: 'SEAL GALLERY' },
      ],
      walls: [
        { x: 230, y: 200, w: 140, h: 44, style: 'boiler' },
        { x: 580, y: 120, w: 36, h: 185, style: 'pillar' },
      ],
      shutters: [
        { id: 's1', x: 650, y: 355, w: 24, h: 90, open: false },
      ],
      valves: [
        { id: 'v1', x: 270, y: 400, radius: 20, targetShutter: 's1', active: false, color: 'solar' },
      ],
      furnaces: [
        { id: 'f1', x: 96, y: 120, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 460, y: 120, angleIndex: 0, radius: 18 }, // needs 1 (\) -> South
        { id: 'm2', x: 460, y: 400, angleIndex: 2, radius: 18 }, // needs 1 (\) -> East
      ],
      receptors: [
        { id: 'r1', x: 820, y: 400, type: 'solar', radius: 20, powered: false },
      ],
      gate: { x: 820, y: 135, radius: 24 },
    },
    {
      ward: 2,
      name: 'Prism Vault',
      subtitle: 'Redirect the Azure Aether furnace across the upper prism bridge and unlock the vault shutter.',
      spawn: { x: 220, y: 430 },
      platforms: [
        { x: 55, y: 60, w: 530, h: 110, label: 'UPPER PRISM BRIDGE' },
        { x: 245, y: 210, w: 165, h: 110, label: 'VALVE PLATFORM' },
        { x: 465, y: 335, w: 435, h: 115, label: 'LOWER CONDUIT HALL' },
      ],
      walls: [
        { x: 165, y: 195, w: 38, h: 170, style: 'pillar' },
        { x: 615, y: 140, w: 38, h: 145, style: 'boiler' },
      ],
      shutters: [
        { id: 's1', x: 685, y: 345, w: 24, h: 90, open: false },
      ],
      valves: [
        { id: 'v1', x: 325, y: 265, radius: 20, targetShutter: 's1', active: false, color: 'aether' },
      ],
      furnaces: [
        { id: 'f1', x: 105, y: 410, dirX: 0, dirY: -1, type: 'aether', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 105, y: 110, angleIndex: 0, radius: 18 }, // needs 3 (/) -> East
        { id: 'm2', x: 520, y: 110, angleIndex: 0, radius: 18 }, // needs 1 (\) -> South
        { id: 'm3', x: 520, y: 390, angleIndex: 2, radius: 18 }, // needs 1 (\) -> East
      ],
      receptors: [
        { id: 'r1', x: 830, y: 390, type: 'aether', radius: 20, powered: false },
      ],
      gate: { x: 830, y: 120, radius: 24 },
    },
    {
      ward: 3,
      name: 'Specular Kiln',
      subtitle: 'Align both the Solar Hearth and Azure Condenser in separate kiln bays.',
      spawn: { x: 250, y: 385 },
      platforms: [
        { x: 55, y: 60, w: 840, h: 105, label: 'HIGH KILN CATWALK' },
        { x: 185, y: 215, w: 430, h: 110, label: 'CENTRAL BOILER DECK' },
        { x: 65, y: 365, w: 830, h: 105, label: 'SLAG RUNWAY' },
      ],
      walls: [
        { x: 190, y: 165, w: 120, h: 34, style: 'boiler' },
        { x: 465, y: 240, w: 34, h: 110, style: 'pillar' },
      ],
      shutters: [
        { id: 's1', x: 695, y: 68, w: 24, h: 86, open: false },
      ],
      valves: [
        { id: 'v1', x: 250, y: 270, radius: 20, targetShutter: 's1', active: false, color: 'aether' },
      ],
      furnaces: [
        { id: 'f1', x: 110, y: 110, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f2', x: 855, y: 260, dirX: -1, dirY: 0, type: 'aether', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 410, y: 110, angleIndex: 2, radius: 18 }, // needs 1 (\) -> South
        { id: 'm2', x: 410, y: 420, angleIndex: 0, radius: 18 }, // needs 1 (\) -> East
        { id: 'm3', x: 560, y: 260, angleIndex: 2, radius: 18 }, // needs 1 (\) -> North
        { id: 'm4', x: 560, y: 110, angleIndex: 0, radius: 18 }, // needs 3 (/) -> East
      ],
      receptors: [
        { id: 'r1', x: 830, y: 420, type: 'solar', radius: 20, powered: false },
        { id: 'r2', x: 830, y: 110, type: 'aether', radius: 20, powered: false },
      ],
      gate: { x: 115, y: 420, radius: 24 },
    },
    {
      ward: 4,
      name: 'Solar Crucible',
      subtitle: 'Open both steam shutters and cross the Solar & Aether beams around the Crucible Core.',
      spawn: { x: 480, y: 165 },
      platforms: [
        { x: 145, y: 55, w: 670, h: 95, label: 'UPPER CROWN GALLERY' },
        { x: 300, y: 215, w: 360, h: 110, label: 'CENTRAL CRUCIBLE CORE' },
        { x: 75, y: 390, w: 760, h: 100, label: 'FOUNDATION HEARTH' },
      ],
      walls: [
        { x: 225, y: 160, w: 90, h: 36, style: 'boiler' },
        { x: 645, y: 344, w: 90, h: 36, style: 'boiler' },
      ],
      shutters: [
        { id: 's1', x: 705, y: 58, w: 24, h: 86, open: false },
        { id: 's2', x: 245, y: 395, w: 24, h: 88, open: false },
      ],
      valves: [
        { id: 'v1', x: 210, y: 102, radius: 20, targetShutter: 's1', active: false, color: 'solar' },
        { id: 'v2', x: 750, y: 440, radius: 20, targetShutter: 's2', active: false, color: 'aether' },
      ],
      furnaces: [
        { id: 'f1', x: 100, y: 270, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f2', x: 860, y: 270, dirX: -1, dirY: 0, type: 'aether', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 360, y: 270, angleIndex: 1, radius: 18 }, // needs 3 (/) -> North
        { id: 'm2', x: 360, y: 100, angleIndex: 0, radius: 18 }, // needs 3 (/) -> East
        { id: 'm3', x: 600, y: 270, angleIndex: 1, radius: 18 }, // needs 3 (/) -> South
        { id: 'm4', x: 600, y: 440, angleIndex: 0, radius: 18 }, // needs 3 (/) -> West
      ],
      receptors: [
        { id: 'r1', x: 830, y: 100, type: 'solar', radius: 20, powered: false },
        { id: 'r2', x: 130, y: 440, type: 'aether', radius: 20, powered: false },
      ],
      gate: { x: 480, y: 270, radius: 25 },
    },
  ];

  /**
   * Lightweight Web Audio synthesizer for steampunk brass/optical chimes.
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
   * Colourful Steampunk Foundry background:
   * - Brushed dark steel plates & riveted brass/copper pipework
   * - Interlocking rotating brass, copper, and gunmetal gears
   * - Glowing red/orange molten crucible hearth + sapphire/cyan aether-arc coils
   * - Volumetric warm & cool refracted light beams, steam plumes, and dual-hue particles
   */
  class SteampunkFoundryBackground {
    constructor() {
      this.embers = [];
      this.aetherMotes = [];
      this.sparks = [];
      this.steamPuffs = [];
      this.intensity = 'medium';
      this.reducedMotion = false;

      this.gears = this.createGearTrain();
      this.rebuildParticles();
    }

    createGearTrain() {
      return [
        { x: 118, y: 405, outerR: 88, innerR: 68, teeth: 16, speed: 0.28, angle: 0.2, tone: 'brass' },
        { x: 222, y: 472, outerR: 54, innerR: 40, teeth: 11, speed: -0.45, angle: 0.5, tone: 'copper' },
        { x: 74, y: 245, outerR: 52, innerR: 38, teeth: 10, speed: -0.48, angle: 0.1, tone: 'steel' },
        { x: 842, y: 405, outerR: 88, innerR: 68, teeth: 16, speed: -0.28, angle: 0.4, tone: 'copper' },
        { x: 738, y: 472, outerR: 54, innerR: 40, teeth: 11, speed: 0.45, angle: 0.1, tone: 'brass' },
        { x: 886, y: 245, outerR: 52, innerR: 38, teeth: 10, speed: 0.48, angle: 0.7, tone: 'steel' },
        { x: 245, y: 74, outerR: 46, innerR: 34, teeth: 12, speed: 0.36, angle: 0, tone: 'brass' },
        { x: 715, y: 74, outerR: 46, innerR: 34, teeth: 12, speed: -0.36, angle: 0.3, tone: 'brass' },
      ];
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
      this.aetherMotes = [];
      this.sparks = [];
      this.steamPuffs = [];

      for (let i = 0; i < preset.emberCount; i += 1) {
        this.embers.push(this.createEmber(true));
      }
      for (let i = 0; i < preset.aetherCount; i += 1) {
        this.aetherMotes.push(this.createAetherMote(true));
      }
      const sparkCount = Math.round(preset.emberCount * 0.24);
      for (let i = 0; i < sparkCount; i += 1) {
        this.sparks.push(this.createSpark(true));
      }
      for (let i = 0; i < 16; i += 1) {
        this.steamPuffs.push(this.createSteamPuff(true));
      }
    }

    createEmber(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const paletteRoll = Math.random();
      let hue = 24;
      if (paletteRoll < 0.25) hue = 4;
      else if (paletteRoll > 0.68) hue = 44;

      return {
        x: w * 0.5 + (Math.random() - 0.5) * w * 0.88,
        y: randomY ? Math.random() * h : h + 12 + Math.random() * 40,
        vx: (Math.random() - 0.5) * 24,
        vy: -(32 + Math.random() * 76),
        size: 1.4 + Math.random() * 3.1,
        life: randomY ? Math.random() : 0,
        decay: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        sway: 10 + Math.random() * 24,
        hue,
      };
    }

    createAetherMote(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const fromLeft = Math.random() < 0.5;
      const originX = fromLeft ? w * (0.08 + Math.random() * 0.22) : w * (0.7 + Math.random() * 0.22);

      return {
        x: originX,
        y: randomY ? Math.random() * h : h * (0.55 + Math.random() * 0.4),
        vx: (fromLeft ? 1 : -1) * (8 + Math.random() * 18),
        vy: -(24 + Math.random() * 42),
        size: 1.5 + Math.random() * 2.6,
        life: randomY ? Math.random() : 0,
        decay: 0.18 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.5 ? 192 : 208,
      };
    }

    createSpark(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const isBlue = Math.random() < 0.25;
      return {
        x: w * 0.18 + Math.random() * (w * 0.64),
        y: randomY ? Math.random() * h : h + 6,
        vx: (Math.random() - 0.5) * 65,
        vy: -(115 + Math.random() * 145),
        alpha: 0.5 + Math.random() * 0.48,
        color: isBlue ? '125, 226, 255' : '255, 214, 130',
      };
    }

    createSteamPuff(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const side = Math.random() < 0.5 ? -1 : 1;
      return {
        x: w * 0.5 + side * (160 + Math.random() * 260),
        y: randomY ? Math.random() * h : h - 20 + Math.random() * 40,
        radius: 36 + Math.random() * 68,
        vy: -(18 + Math.random() * 24),
        vx: side * (4 + Math.random() * 10),
        alpha: 0.035 + Math.random() * 0.045,
        tint: side < 0 ? 'blue' : 'warm',
      };
    }

    update(dt) {
      const speedFactor = this.reducedMotion ? 0.35 : 1;

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].angle += this.gears[i].speed * dt * speedFactor;
      }

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        e.phase += dt * 2.4 * speedFactor;
        e.x += (e.vx + Math.sin(e.phase) * e.sway) * dt * speedFactor;
        e.y += e.vy * dt * speedFactor;
        e.life += e.decay * dt * speedFactor;
        if (e.y < -20 || e.life >= 1) {
          this.embers[i] = this.createEmber(false);
        }
      }

      for (let i = 0; i < this.aetherMotes.length; i += 1) {
        const m = this.aetherMotes[i];
        m.phase += dt * 3.1 * speedFactor;
        m.x += (m.vx + Math.cos(m.phase) * 14) * dt * speedFactor;
        m.y += m.vy * dt * speedFactor;
        m.life += m.decay * dt * speedFactor;
        if (m.y < -15 || m.life >= 1) {
          this.aetherMotes[i] = this.createAetherMote(false);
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

      for (let i = 0; i < this.steamPuffs.length; i += 1) {
        const p = this.steamPuffs[i];
        p.x += p.vx * dt * speedFactor;
        p.y += p.vy * dt * speedFactor;
        if (p.y < -p.radius) {
          this.steamPuffs[i] = this.createSteamPuff(false);
        }
      }
    }

    render(ctx, time, dimForGameplay = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const preset = INTENSITY_PRESETS[this.intensity];
      const pulse = this.reducedMotion ? 1 : 0.92 + Math.sin(time * 2.5) * 0.08;

      this.renderMetallicBackdrop(ctx, w, h);
      this.renderLightingBlooms(ctx, w, h, pulse, preset.glowAlpha);

      for (let i = 0; i < this.gears.length; i += 1) {
        this.renderGear(ctx, this.gears[i], dimForGameplay ? 0.35 : 0.72);
      }

      this.renderPipework(ctx, w, h, time, preset.glowAlpha);
      this.renderVolumetricRays(ctx, w, h, time, preset, pulse);
      this.renderSteamPlumes(ctx, preset.glowAlpha);
      this.renderParticles(ctx);
      this.renderFurnaceGrate(ctx, w, h, pulse, preset.glowAlpha);

      if (dimForGameplay) {
        ctx.fillStyle = 'rgba(7, 6, 11, 0.52)';
        ctx.fillRect(0, 0, w, h);
      }
    }

    renderMetallicBackdrop(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#090a10');
      bg.addColorStop(0.5, '#130c12');
      bg.addColorStop(1, '#260b08');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 200, 140, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 160; x < w; x += 160) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 135; y < h; y += 135) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(212, 150, 58, 0.18)';
      for (let x = 160; x < w; x += 160) {
        for (let y = 135; y < h; y += 135) {
          ctx.beginPath();
          ctx.arc(x - 6, y - 6, 2, 0, Math.PI * 2);
          ctx.arc(x + 6, y - 6, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    renderLightingBlooms(ctx, w, h, pulse, glowAlpha) {
      const coreR = 450 * pulse;
      const hearth = ctx.createRadialGradient(w * 0.5, h + 24, 18, w * 0.5, h + 24, coreR);
      hearth.addColorStop(0, `rgba(255, 245, 200, ${0.85 * glowAlpha})`);
      hearth.addColorStop(0.16, `rgba(255, 180, 64, ${0.62 * glowAlpha})`);
      hearth.addColorStop(0.38, `rgba(255, 78, 24, ${0.38 * glowAlpha})`);
      hearth.addColorStop(0.65, `rgba(205, 24, 48, ${0.2 * glowAlpha})`);
      hearth.addColorStop(1, 'rgba(18, 6, 10, 0)');
      ctx.fillStyle = hearth;
      ctx.fillRect(0, 0, w, h);

      [w * 0.11, w * 0.89].forEach((cx) => {
        const blueGlow = ctx.createRadialGradient(cx, h * 0.36, 8, cx, h * 0.36, 240 * pulse);
        blueGlow.addColorStop(0, `rgba(125, 236, 255, ${0.36 * glowAlpha})`);
        blueGlow.addColorStop(0.35, `rgba(37, 99, 235, ${0.18 * glowAlpha})`);
        blueGlow.addColorStop(1, 'rgba(10, 18, 36, 0)');
        ctx.fillStyle = blueGlow;
        ctx.fillRect(0, 0, w, h);
      });
    }

    renderGear(ctx, gear, alpha = 0.72) {
      const { x, y, outerR, innerR, teeth, angle, tone } = gear;
      const palettes = {
        brass: { light: '#f4c76b', mid: '#b97b28', dark: '#4d2f0c', rim: 'rgba(255, 226, 148, 0.35)' },
        copper: { light: '#f59c6c', mid: '#b34d28', dark: '#47180c', rim: 'rgba(255, 174, 128, 0.32)' },
        steel: { light: '#9cb4cc', mid: '#4e6073', dark: '#1e2530', rim: 'rgba(148, 210, 255, 0.25)' },
      };
      const pal = palettes[tone] || palettes.brass;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;

      const metalGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
      metalGrad.addColorStop(0, pal.light);
      metalGrad.addColorStop(0.45, pal.mid);
      metalGrad.addColorStop(1, pal.dark);

      ctx.beginPath();
      const step = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i += 1) {
        const a0 = i * step;
        const a1 = a0 + step * 0.24;
        const a2 = a0 + step * 0.5;
        const a3 = a0 + step * 0.74;
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
      }
      ctx.closePath();

      const hubR = innerR * 0.34;
      const spokeInner = hubR + 5;
      const spokeOuter = innerR * 0.78;
      const spokeCount = 5;
      for (let s = 0; s < spokeCount; s += 1) {
        const sa0 = (s * Math.PI * 2) / spokeCount + 0.14;
        const sa1 = ((s + 1) * Math.PI * 2) / spokeCount - 0.14;
        ctx.moveTo(Math.cos(sa0) * spokeOuter, Math.sin(sa0) * spokeOuter);
        ctx.arc(0, 0, spokeOuter, sa0, sa1, false);
        ctx.lineTo(Math.cos(sa1) * spokeInner, Math.sin(sa1) * spokeInner);
        ctx.arc(0, 0, spokeInner, sa1, sa0, true);
        ctx.closePath();
      }

      ctx.fillStyle = metalGrad;
      ctx.fill('evenodd');

      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, hubR * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#0c090d';
      ctx.fill();
      ctx.strokeStyle = pal.light;
      ctx.stroke();
      ctx.restore();
    }

    renderPipework(ctx, w, h, time, glowAlpha) {
      ctx.save();
      const pipeGrad = ctx.createLinearGradient(0, 20, 0, 42);
      pipeGrad.addColorStop(0, '#5c3b1e');
      pipeGrad.addColorStop(0.35, '#df9e48');
      pipeGrad.addColorStop(0.75, '#78421b');
      pipeGrad.addColorStop(1, '#26140a');
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(0, 24, w, 14);

      ctx.fillStyle = '#d4963a';
      [140, 320, 640, 820].forEach((fx) => {
        ctx.fillRect(fx - 5, 20, 10, 22);
        ctx.fillStyle = '#26140a';
        ctx.fillRect(fx - 2, 20, 2, 22);
        ctx.fillStyle = '#d4963a';
      });

      const pulseBlue = this.reducedMotion ? 0.85 : 0.7 + Math.sin(time * 3.4) * 0.25;
      const pulseRed = this.reducedMotion ? 0.85 : 0.7 + Math.cos(time * 2.9) * 0.25;

      this.renderSightGlass(ctx, 26, 95, 16, 250, 'blue', pulseBlue * glowAlpha);
      this.renderSightGlass(ctx, w - 42, 95, 16, 250, 'blue', pulseBlue * glowAlpha);
      this.renderSightGlass(ctx, 50, 155, 10, 185, 'red', pulseRed * glowAlpha);
      this.renderSightGlass(ctx, w - 60, 155, 10, 185, 'red', pulseRed * glowAlpha);
      ctx.restore();
    }

    renderSightGlass(ctx, x, y, width, height, variant, intensity) {
      ctx.fillStyle = '#1b1418';
      ctx.fillRect(x - 3, y - 8, width + 6, height + 16);
      ctx.strokeStyle = 'rgba(224, 168, 76, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 3, y - 8, width + 6, height + 16);

      const coreGrad = ctx.createLinearGradient(x, y, x + width, y);
      if (variant === 'blue') {
        coreGrad.addColorStop(0, `rgba(37, 99, 235, ${0.48 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(125, 240, 255, ${0.86 * intensity})`);
        coreGrad.addColorStop(1, `rgba(37, 99, 235, ${0.48 * intensity})`);
      } else {
        coreGrad.addColorStop(0, `rgba(184, 29, 42, ${0.52 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(255, 120, 62, ${0.88 * intensity})`);
        coreGrad.addColorStop(1, `rgba(184, 29, 42, ${0.52 * intensity})`);
      }

      ctx.fillStyle = coreGrad;
      ctx.fillRect(x, y, width, height);

      ctx.fillStyle = '#c88b36';
      for (let ry = y + 45; ry < y + height - 20; ry += 55) {
        ctx.fillRect(x - 4, ry, width + 8, 5);
      }
    }

    renderVolumetricRays(ctx, w, h, time, preset, pulse) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < preset.rayCount; i += 1) {
        const t = i / Math.max(1, preset.rayCount - 1) - 0.5;
        const sway = this.reducedMotion ? 0 : Math.sin(time * 0.9 + i * 1.4) * 28;
        const topX = w * 0.5 + t * w * 0.95 + sway;
        const rayWidth = 52 + (i % 3) * 24;

        const rayGrad = ctx.createLinearGradient(w * 0.5, h, topX, 0);
        const isCrimson = i % 3 === 0;
        rayGrad.addColorStop(
          0,
          isCrimson
            ? `rgba(255, 65, 55, ${0.11 * preset.glowAlpha * pulse})`
            : `rgba(255, 182, 72, ${0.11 * preset.glowAlpha * pulse})`
        );
        rayGrad.addColorStop(0.55, `rgba(255, 110, 32, ${0.04 * preset.glowAlpha})`);
        rayGrad.addColorStop(1, 'rgba(255, 90, 20, 0)');

        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 24, h + 10);
        ctx.lineTo(w * 0.5 + 24, h + 10);
        ctx.lineTo(topX + rayWidth * 0.5, -10);
        ctx.lineTo(topX - rayWidth * 0.5, -10);
        ctx.closePath();
        ctx.fill();
      }

      const blueBeamAlpha = 0.07 * preset.glowAlpha;
      [
        { sx: 36, sy: 120, tx: w * 0.62, ty: h },
        { sx: w - 36, sy: 120, tx: w * 0.38, ty: h },
      ].forEach((b, idx) => {
        const offset = this.reducedMotion ? 0 : Math.sin(time * 0.75 + idx * 2) * 32;
        const g = ctx.createLinearGradient(b.sx, b.sy, b.tx + offset, b.ty);
        g.addColorStop(0, `rgba(56, 210, 255, ${blueBeamAlpha})`);
        g.addColorStop(0.6, `rgba(37, 99, 235, ${blueBeamAlpha * 0.45})`);
        g.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(b.sx, b.sy - 14);
        ctx.lineTo(b.sx, b.sy + 14);
        ctx.lineTo(b.tx + offset + 56, b.ty);
        ctx.lineTo(b.tx + offset - 56, b.ty);
        ctx.closePath();
        ctx.fill();
      });

      ctx.restore();
    }

    renderSteamPlumes(ctx, glowAlpha) {
      for (let i = 0; i < this.steamPuffs.length; i += 1) {
        const p = this.steamPuffs[i];
        const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.radius);
        const rgb = p.tint === 'blue' ? '96, 195, 255' : '255, 142, 74';
        g.addColorStop(0, `rgba(${rgb}, ${p.alpha * glowAlpha})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    renderParticles(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        const alpha = Math.max(0, (1 - e.life) * 0.85);
        const radius = e.size * (1 - e.life * 0.35);

        ctx.fillStyle = `hsla(${e.hue}, 100%, 64%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (e.size > 2.3) {
          ctx.fillStyle = `hsla(${e.hue}, 100%, 54%, ${alpha * 0.25})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, radius * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = 0; i < this.aetherMotes.length; i += 1) {
        const m = this.aetherMotes[i];
        const alpha = Math.max(0, (1 - m.life) * 0.75);
        ctx.fillStyle = `hsla(${m.hue}, 96%, 68%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `hsla(${m.hue}, 96%, 62%, ${alpha * 0.22})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        ctx.strokeStyle = `rgba(${s.color}, ${s.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
        ctx.stroke();
      }

      ctx.restore();
    }

    renderFurnaceGrate(ctx, w, h, pulse, glowAlpha) {
      ctx.save();
      const bedGrad = ctx.createLinearGradient(0, h - 42, 0, h);
      bedGrad.addColorStop(0, 'rgba(255, 80, 30, 0)');
      bedGrad.addColorStop(0.6, `rgba(255, 92, 28, ${0.4 * pulse * glowAlpha})`);
      bedGrad.addColorStop(1, `rgba(255, 206, 86, ${0.62 * pulse * glowAlpha})`);
      ctx.fillStyle = bedGrad;
      ctx.fillRect(0, h - 42, w, 42);

      const barCount = 13;
      const span = w * 0.72;
      const startX = (w - span) * 0.5;
      for (let i = 0; i < barCount; i += 1) {
        const bx = startX + (span / (barCount - 1)) * i - 5;
        ctx.fillStyle = '#0c080b';
        ctx.fillRect(bx, h - 22, 10, 24);
        ctx.fillStyle = 'rgba(224, 168, 76, 0.35)';
        ctx.fillRect(bx, h - 22, 2, 24);
      }
      ctx.restore();
    }
  }

  /**
   * 2D Foundry Hall Environment:
   * Manages walkable platforms, solid iron walls/boilers, blast shutters,
   * steam valves, furnace emitters, rotatable catoptric mirrors, raycasted
   * light beams, optical receptor locks, and the ward exit gate.
   */
  class FoundryEnvironment {
    constructor(audio) {
      this.audio = audio;
      this.blueprint = null;
      this.platforms = [];
      this.walls = [];
      this.shutters = [];
      this.valves = [];
      this.furnaces = [];
      this.mirrors = [];
      this.receptors = [];
      this.gate = { x: 820, y: 135, radius: 24, open: false };
      this.beams = [];
      this.toastMessage = '';
      this.toastTimer = 0;
    }

    loadWard(wardNumber) {
      const bp = WARD_BLUEPRINTS.find((b) => b.ward === wardNumber) || WARD_BLUEPRINTS[0];
      this.blueprint = bp;
      this.platforms = bp.platforms.map((p) => ({ ...p }));
      this.walls = bp.walls.map((w) => ({ ...w }));
      this.shutters = bp.shutters.map((s) => ({ ...s }));
      this.valves = bp.valves.map((v) => ({ ...v, wasStanding: false }));
      this.furnaces = bp.furnaces.map((f) => ({ ...f }));
      this.mirrors = bp.mirrors.map((m) => ({ ...m }));
      this.receptors = bp.receptors.map((r) => ({ ...r }));
      this.gate = { ...bp.gate, open: false };
      this.toastMessage = `${bp.name}: Align the mirrors to power all seals`;
      this.toastTimer = 3.2;

      this.recomputeBeams();
      return { ...bp.spawn };
    }

    showToast(text, duration = 1.8) {
      this.toastMessage = text;
      this.toastTimer = duration;
    }

    getSolidColliders() {
      const solids = [...this.walls];
      for (let i = 0; i < this.shutters.length; i += 1) {
        if (!this.shutters[i].open) {
          solids.push(this.shutters[i]);
        }
      }
      return solids;
    }

    resolvePlayerCollisions(player) {
      const pad = CONFIG.WARD_PADDING + player.radius;
      player.x = Math.max(pad, Math.min(CONFIG.LOGICAL_WIDTH - pad, player.x));
      player.y = Math.max(pad, Math.min(CONFIG.LOGICAL_HEIGHT - pad, player.y));

      const solids = this.getSolidColliders();
      for (let i = 0; i < solids.length; i += 1) {
        this.pushCircleOutOfRect(player, solids[i]);
      }

      // Furnaces also act as circular solid machinery
      for (let i = 0; i < this.furnaces.length; i += 1) {
        this.pushCircleOutOfCircle(player, this.furnaces[i]);
      }
    }

    pushCircleOutOfRect(circle, rect) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.radius * circle.radius) return;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const overlap = circle.radius - dist;
        circle.x += (dx / dist) * overlap;
        circle.y += (dy / dist) * overlap;
      } else {
        // Circle center inside rect: push out along shallowest axis
        const left = circle.x - rect.x;
        const right = rect.x + rect.w - circle.x;
        const top = circle.y - rect.y;
        const bottom = rect.y + rect.h - circle.y;
        const minEdge = Math.min(left, right, top, bottom);
        if (minEdge === left) circle.x = rect.x - circle.radius;
        else if (minEdge === right) circle.x = rect.x + rect.w + circle.radius;
        else if (minEdge === top) circle.y = rect.y - circle.radius;
        else circle.y = rect.y + rect.h + circle.radius;
      }
    }

    pushCircleOutOfCircle(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const minDist = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq < 0.0001) return;
      const dist = Math.sqrt(distSq);
      const overlap = minDist - dist;
      a.x += (dx / dist) * overlap;
      a.y += (dy / dist) * overlap;
    }

    update(dt, player) {
      if (this.toastTimer > 0) {
        this.toastTimer = Math.max(0, this.toastTimer - dt);
      }

      // Check valve pressure plates
      let shutterChanged = false;
      for (let i = 0; i < this.valves.length; i += 1) {
        const valve = this.valves[i];
        const dist = Math.hypot(player.x - valve.x, player.y - valve.y);
        const standing = dist <= valve.radius + player.radius * 0.65;

        if (standing && !valve.wasStanding) {
          valve.active = !valve.active;
          const shutter = this.shutters.find((s) => s.id === valve.targetShutter);
          if (shutter) {
            shutter.open = valve.active;
            shutterChanged = true;
            this.audio.playChime(valve.active ? 540 : 320, 0.14, 0.06);
            this.showToast(valve.active ? 'Blast Shutter Opened!' : 'Blast Shutter Closed');
          }
        }
        valve.wasStanding = standing;
      }

      if (shutterChanged) {
        this.recomputeBeams();
      }
    }

    findNearestMirror(x, y, maxRadius) {
      let best = null;
      let bestDist = maxRadius;
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        const d = Math.hypot(x - m.x, y - m.y);
        if (d <= bestDist) {
          bestDist = d;
          best = m;
        }
      }
      return best;
    }

    rotateNearestMirror(player) {
      const mirror = this.findNearestMirror(player.x, player.y, CONFIG.INTERACT_RADIUS);
      if (!mirror) return false;
      this.rotateMirror(mirror);
      return true;
    }

    handleCanvasClick(logicalX, logicalY, player) {
      const clicked = this.findNearestMirror(logicalX, logicalY, 34);
      if (!clicked) return false;

      const distToPlayer = Math.hypot(player.x - clicked.x, player.y - clicked.y);
      if (distToPlayer <= CONFIG.CLICK_INTERACT_RADIUS) {
        this.rotateMirror(clicked);
        return true;
      }

      this.audio.playChime(220, 0.07, 0.04);
      this.showToast('Move closer to rotate this mirror');
      return false;
    }

    rotateMirror(mirror) {
      mirror.angleIndex = (mirror.angleIndex + 1) % 4;
      this.audio.playChime(460 + mirror.angleIndex * 45, 0.08, 0.05);
      this.recomputeBeams();
    }

    recomputeBeams() {
      const prevPowered = new Set(this.receptors.filter((r) => r.powered).map((r) => r.id));
      for (let i = 0; i < this.receptors.length; i += 1) {
        this.receptors[i].powered = false;
      }

      this.beams = [];
      const solids = this.getSolidColliders();

      for (let i = 0; i < this.furnaces.length; i += 1) {
        const furnace = this.furnaces[i];
        const segments = this.traceBeam(furnace, solids);
        this.beams.push({ type: furnace.type, segments });
      }

      let newlyLit = 0;
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        if (r.powered && !prevPowered.has(r.id)) {
          newlyLit += 1;
        }
      }

      const wasOpen = this.gate.open;
      this.gate.open = this.receptors.length > 0 && this.receptors.every((r) => r.powered);

      if (this.gate.open && !wasOpen) {
        this.audio.playChime(660, 0.22, 0.07);
        this.showToast('All Seals Aligned! Enter the Ward Gate!', 3.0);
      } else if (newlyLit > 0) {
        this.audio.playChime(580, 0.14, 0.06);
        this.showToast('Optical Seal Charged!');
      }
    }

    traceBeam(furnace, solids) {
      const segments = [];
      let originX = furnace.x + furnace.dirX * (furnace.radius + 2);
      let originY = furnace.y + furnace.dirY * (furnace.radius + 2);
      let dirX = furnace.dirX;
      let dirY = furnace.dirY;
      let lastMirrorId = null;

      for (let bounce = 0; bounce < CONFIG.MAX_BEAM_BOUNCES; bounce += 1) {
        let closestT = Infinity;
        let hitKind = 'bounds';
        let hitObj = null;

        // 1. Arena bounds
        const boundT = this.intersectRayBounds(originX, originY, dirX, dirY);
        if (boundT < closestT) {
          closestT = boundT;
          hitKind = 'bounds';
        }

        // 2. Solid walls & closed shutters
        for (let i = 0; i < solids.length; i += 1) {
          const t = this.intersectRayRect(originX, originY, dirX, dirY, solids[i]);
          if (t !== null && t < closestT) {
            closestT = t;
            hitKind = 'wall';
            hitObj = solids[i];
          }
        }

        // 3. Receptors
        for (let i = 0; i < this.receptors.length; i += 1) {
          const r = this.receptors[i];
          const t = this.intersectRayCircle(originX, originY, dirX, dirY, r.x, r.y, r.radius);
          if (t !== null && t < closestT) {
            closestT = t;
            hitKind = 'receptor';
            hitObj = r;
          }
        }

        // 4. Mirrors
        for (let i = 0; i < this.mirrors.length; i += 1) {
          const m = this.mirrors[i];
          if (m.id === lastMirrorId) continue;
          const t = this.intersectRayCircle(originX, originY, dirX, dirY, m.x, m.y, 13);
          if (t !== null && t < closestT) {
            closestT = t;
            hitKind = 'mirror';
            hitObj = m;
          }
        }

        if (!Number.isFinite(closestT)) break;

        const endX = hitKind === 'mirror' ? hitObj.x : originX + dirX * closestT;
        const endY = hitKind === 'mirror' ? hitObj.y : originY + dirY * closestT;
        segments.push({ x1: originX, y1: originY, x2: endX, y2: endY, hitKind });

        if (hitKind === 'receptor') {
          if (hitObj.type === furnace.type || hitObj.type === 'any') {
            hitObj.powered = true;
          }
          break;
        }

        if (hitKind !== 'mirror') {
          break;
        }

        // Reflect off double-sided mirror
        const phi = (hitObj.angleIndex * Math.PI) / 4;
        let nx = -Math.sin(phi);
        let ny = Math.cos(phi);
        let dot = dirX * nx + dirY * ny;
        if (dot > 0) {
          nx = -nx;
          ny = -ny;
          dot = -dot;
        }

        // Grazing edge absorbs/stops beam cleanly
        if (Math.abs(dot) < 0.2) {
          break;
        }

        const rx = dirX - 2 * dot * nx;
        const ry = dirY - 2 * dot * ny;
        const len = Math.hypot(rx, ry) || 1;
        dirX = rx / len;
        dirY = ry / len;
        originX = hitObj.x;
        originY = hitObj.y;
        lastMirrorId = hitObj.id;
      }

      return segments;
    }

    intersectRayBounds(ox, oy, dx, dy) {
      const pad = CONFIG.WARD_PADDING;
      const minX = pad;
      const maxX = CONFIG.LOGICAL_WIDTH - pad;
      const minY = pad;
      const maxY = CONFIG.LOGICAL_HEIGHT - pad;

      let best = Infinity;
      if (dx > 0.0001) best = Math.min(best, (maxX - ox) / dx);
      if (dx < -0.0001) best = Math.min(best, (minX - ox) / dx);
      if (dy > 0.0001) best = Math.min(best, (maxY - oy) / dy);
      if (dy < -0.0001) best = Math.min(best, (minY - oy) / dy);
      return best > 0 ? best : Infinity;
    }

    intersectRayRect(ox, oy, dx, dy, rect) {
      const invDx = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
      const invDy = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;

      const t1 = (rect.x - ox) * invDx;
      const t2 = (rect.x + rect.w - ox) * invDx;
      const t3 = (rect.y - oy) * invDy;
      const t4 = (rect.y + rect.h - oy) * invDy;

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

      if (tmax < 0 || tmin > tmax) return null;
      return tmin > 2 ? tmin : tmax > 2 ? tmax : null;
    }

    intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;

      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;
      if (t1 > 2) return t1;
      if (t2 > 2) return t2;
      return null;
    }

    isPlayerAtOpenGate(player) {
      if (!this.gate.open) return false;
      const dist = Math.hypot(player.x - this.gate.x, player.y - this.gate.y);
      return dist <= this.gate.radius + player.radius * 0.4;
    }

    getSealProgress() {
      const powered = this.receptors.filter((r) => r.powered).length;
      return { powered, total: this.receptors.length };
    }

    render(ctx, time, player) {
      this.renderHallFloor(ctx);
      this.renderPlatforms(ctx);
      this.renderValves(ctx, time);
      this.renderGate(ctx, time);
      this.renderWalls(ctx);
      this.renderShutters(ctx, time);
      this.renderBeams(ctx, time);
      this.renderFurnaces(ctx, time);
      this.renderMirrors(ctx, time, player);
      this.renderReceptors(ctx, time);
      this.renderInteractionPrompt(ctx, player);
      this.renderToast(ctx);
    }

    renderHallFloor(ctx) {
      const pad = CONFIG.WARD_PADDING;
      const w = CONFIG.LOGICAL_WIDTH - pad * 2;
      const h = CONFIG.LOGICAL_HEIGHT - pad * 2;

      ctx.save();
      // Foundry iron floor grid
      ctx.strokeStyle = 'rgba(212, 150, 58, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = CONFIG.GRID_SIZE; x < CONFIG.LOGICAL_WIDTH; x += CONFIG.GRID_SIZE) {
        ctx.moveTo(x, pad);
        ctx.lineTo(x, CONFIG.LOGICAL_HEIGHT - pad);
      }
      for (let y = CONFIG.GRID_SIZE; y < CONFIG.LOGICAL_HEIGHT; y += CONFIG.GRID_SIZE) {
        ctx.moveTo(pad, y);
        ctx.lineTo(CONFIG.LOGICAL_WIDTH - pad, y);
      }
      ctx.stroke();

      // Hall perimeter brass frame
      ctx.strokeStyle = 'rgba(212, 150, 58, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pad, pad, w, h);
      ctx.restore();
    }

    renderPlatforms(ctx) {
      ctx.save();
      for (let i = 0; i < this.platforms.length; i += 1) {
        const p = this.platforms[i];
        const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        grad.addColorStop(0, 'rgba(42, 34, 44, 0.84)');
        grad.addColorStop(1, 'rgba(20, 17, 25, 0.88)');

        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Industrial grate stripes
        ctx.strokeStyle = 'rgba(255, 198, 112, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = p.x + 16; gx < p.x + p.w; gx += 18) {
          ctx.moveTo(gx, p.y + 4);
          ctx.lineTo(gx, p.y + p.h - 4);
        }
        ctx.stroke();

        // Brass catwalk border & corner rivets
        ctx.strokeStyle = 'rgba(212, 150, 58, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = 'rgba(255, 209, 102, 0.55)';
        [
          [p.x + 6, p.y + 6],
          [p.x + p.w - 6, p.y + 6],
          [p.x + 6, p.y + p.h - 6],
          [p.x + p.w - 6, p.y + p.h - 6],
        ].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });

        // Subtle stenciled hall label
        if (p.label) {
          ctx.fillStyle = 'rgba(255, 215, 150, 0.22)';
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
          ctx.fillText(p.label, p.x + 12, p.y + 18);
        }
      }
      ctx.restore();
    }

    renderWalls(ctx) {
      ctx.save();
      for (let i = 0; i < this.walls.length; i += 1) {
        const w = this.walls[i];
        const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
        if (w.style === 'boiler') {
          grad.addColorStop(0, '#5a3122');
          grad.addColorStop(0.5, '#2b1817');
          grad.addColorStop(1, '#140c0f');
        } else {
          grad.addColorStop(0, '#444b5a');
          grad.addColorStop(0.5, '#252935');
          grad.addColorStop(1, '#12141c');
        }

        ctx.fillStyle = grad;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        ctx.strokeStyle = w.style === 'boiler' ? 'rgba(255, 132, 62, 0.6)' : 'rgba(148, 178, 214, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);

        // Glowing vent slot on boiler blocks
        if (w.style === 'boiler') {
          ctx.fillStyle = 'rgba(255, 88, 36, 0.72)';
          ctx.fillRect(w.x + 8, w.y + w.h * 0.5 - 3, Math.max(8, w.w - 16), 6);
        }
      }
      ctx.restore();
    }

    renderShutters(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.shutters.length; i += 1) {
        const s = this.shutters[i];
        if (s.open) {
          // Retracted brass frame showing open beam lane
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(s.x, s.y, s.w, s.h);
          ctx.setLineDash([]);
          continue;
        }

        const pulse = 0.7 + Math.sin(time * 5) * 0.25;
        ctx.fillStyle = '#2d1519';
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.strokeStyle = `rgba(255, 65, 75, ${0.85 * pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(s.x, s.y, s.w, s.h);

        // Hazard diagonal stripes
        ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)';
        ctx.beginPath();
        for (let y = s.y + 10; y < s.y + s.h - 4; y += 16) {
          ctx.moveTo(s.x + 3, y);
          ctx.lineTo(s.x + s.w - 3, y + 8);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    renderValves(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.valves.length; i += 1) {
        const v = this.valves[i];
        const isBlue = v.color === 'aether';
        const glowColor = v.active
          ? 'rgba(94, 234, 212, 0.8)'
          : isBlue
            ? 'rgba(56, 189, 248, 0.65)'
            : 'rgba(255, 123, 28, 0.7)';

        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius + 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(18, 14, 20, 0.9)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = glowColor;
        ctx.stroke();

        // Spinning valve wheel spokes
        const rot = v.active ? time * 1.4 : 0;
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(rot);
        ctx.strokeStyle = v.active ? '#5eead4' : '#ffd166';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, v.radius * 0.65, 0, Math.PI * 2);
        ctx.moveTo(-v.radius * 0.65, 0);
        ctx.lineTo(v.radius * 0.65, 0);
        ctx.moveTo(0, -v.radius * 0.65);
        ctx.lineTo(0, v.radius * 0.65);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = 'rgba(255, 240, 200, 0.75)';
        ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(v.active ? 'OPEN' : 'VALVE', v.x, v.y + v.radius + 15);
      }
      ctx.restore();
    }

    renderFurnaces(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.furnaces.length; i += 1) {
        const f = this.furnaces[i];
        const palette = BEAM_COLORS[f.type] || BEAM_COLORS.solar;
        const pulse = 1 + Math.sin(time * 4 + i) * 0.08;

        // Outer heat/arc glow
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 1.7 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = palette.outer;
        ctx.fill();

        // Iron crucible housing
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#1b1318';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#d4963a';
        ctx.stroke();

        // Glowing core aperture
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 0.56, 0, Math.PI * 2);
        ctx.fillStyle = palette.mid;
        ctx.fill();

        // Emitter nozzle pointing along beam direction
        const nx = f.x + f.dirX * (f.radius - 2);
        const ny = f.y + f.dirY * (f.radius - 2);
        ctx.beginPath();
        ctx.arc(nx, ny, 6, 0, Math.PI * 2);
        ctx.fillStyle = palette.core;
        ctx.fill();
      }
      ctx.restore();
    }

    renderBeams(ctx, time) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < this.beams.length; i += 1) {
        const beam = this.beams[i];
        const pal = BEAM_COLORS[beam.type] || BEAM_COLORS.solar;
        const flicker = 0.85 + Math.sin(time * 18 + i) * 0.15;

        for (let s = 0; s < beam.segments.length; s += 1) {
          const seg = beam.segments[s];

          // Outer volumetric beam glow
          ctx.strokeStyle = pal.outer;
          ctx.lineWidth = 13 * flicker;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // Mid hue beam
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // White-hot core beam
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // Impact / reflection flare at segment end
          ctx.fillStyle = pal.spark;
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, 5.5 * flicker, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    renderMirrors(ctx, time, player) {
      const nearest = this.findNearestMirror(player.x, player.y, CONFIG.INTERACT_RADIUS);

      ctx.save();
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        const isHighlighted = nearest && nearest.id === m.id;
        const phi = (m.angleIndex * Math.PI) / 4;

        // Brass pedestal base
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#18141c';
        ctx.fill();
        ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
        ctx.strokeStyle = isHighlighted ? '#7be3ff' : 'rgba(212, 150, 58, 0.65)';
        ctx.stroke();

        if (isHighlighted) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.radius + 6 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(123, 227, 255, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Specular reflective mirror bar
        const len = 14;
        const dx = Math.cos(phi) * len;
        const dy = Math.sin(phi) * len;

        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(m.x - dx, m.y - dy);
        ctx.lineTo(m.x + dx, m.y + dy);
        ctx.stroke();

        ctx.strokeStyle = '#e6fbff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(m.x - dx, m.y - dy);
        ctx.lineTo(m.x + dx, m.y + dy);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderReceptors(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        const pal = BEAM_COLORS[r.type] || BEAM_COLORS.solar;
        const pulse = r.powered ? 1 + Math.sin(time * 7) * 0.14 : 1;

        if (r.powered) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 1.9 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = pal.outer;
          ctx.fill();
        }

        // Diamond crystal seal
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = r.powered ? pal.core : '#16121b';
        ctx.strokeStyle = r.powered ? pal.mid : 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2.5;
        const s = r.radius * 1.15;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.restore();

        ctx.fillStyle = r.powered ? '#5eead4' : 'rgba(255, 230, 190, 0.65)';
        ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(r.powered ? 'SEALED' : pal.label, r.x, r.y + r.radius + 14);
      }
      ctx.restore();
    }

    renderGate(ctx, time) {
      const g = this.gate;
      ctx.save();

      if (g.open) {
        const pulse = 1 + Math.sin(time * 5) * 0.1;
        const portal = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, g.radius * 1.65 * pulse);
        portal.addColorStop(0, '#ffffff');
        portal.addColorStop(0.35, '#5eead4');
        portal.addColorStop(0.7, 'rgba(56, 189, 248, 0.55)');
        portal.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = portal;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.radius * 1.65 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fillStyle = g.open ? 'rgba(18, 42, 52, 0.82)' : 'rgba(20, 14, 18, 0.9)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = g.open ? '#5eead4' : 'rgba(212, 150, 58, 0.5)';
      ctx.stroke();

      ctx.fillStyle = g.open ? '#e0f2fe' : 'rgba(212, 150, 58, 0.72)';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(g.open ? 'EXIT GATE' : 'LOCKED', g.x, g.y + g.radius + 14);
      ctx.restore();
    }

    renderInteractionPrompt(ctx, player) {
      const mirror = this.findNearestMirror(player.x, player.y, CONFIG.INTERACT_RADIUS);
      if (!mirror) return;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 12, 18, 0.86)';
      ctx.strokeStyle = '#7be3ff';
      ctx.lineWidth = 1;
      const boxW = 138;
      const boxH = 22;
      const bx = Math.max(20, Math.min(CONFIG.LOGICAL_WIDTH - boxW - 20, mirror.x - boxW / 2));
      const by = Math.max(20, mirror.y - 44);
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = '#e6fbff';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[E] Rotate Mirror', bx + boxW / 2, by + 15);
      ctx.restore();
    }

    renderToast(ctx) {
      if (this.toastTimer <= 0 || !this.toastMessage) return;

      ctx.save();
      const alpha = Math.min(1, this.toastTimer * 1.6);
      ctx.globalAlpha = alpha;
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      const textW = ctx.measureText(this.toastMessage).width;
      const padX = 16;
      const boxW = textW + padX * 2;
      const bx = (CONFIG.LOGICAL_WIDTH - boxW) / 2;
      const by = 24;

      ctx.fillStyle = 'rgba(14, 11, 18, 0.88)';
      ctx.fillRect(bx, by, boxW, 28);
      ctx.strokeStyle = 'rgba(255, 193, 94, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, by, boxW, 28);

      ctx.fillStyle = '#fff3c4';
      ctx.textAlign = 'center';
      ctx.fillText(this.toastMessage, CONFIG.LOGICAL_WIDTH / 2, by + 18);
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
      this.foundry = new SteampunkFoundryBackground();
      this.environment = new FoundryEnvironment(this.audio);
      this.player = this.createInitialPlayer();

      this.handleFrame = this.loop.bind(this);
      this.handleKeyDown = this.onKeyDown.bind(this);
      this.handleKeyUp = this.onKeyUp.bind(this);
      this.handleResize = this.configureCanvasResolution.bind(this);
      this.handleCanvasClick = this.onCanvasClick.bind(this);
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

      this.dom.initStatus.textContent = 'Foundry Ignited';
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
        hudSeals: document.getElementById('hud-seals'),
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
      this.dom.canvas.addEventListener('click', this.handleCanvasClick);

      this.dom.btnStart.addEventListener('click', () => {
        this.audio.playChime(520, 0.12, 0.06);
        if (this.state === GameState.PAUSED) {
          this.resume();
        } else if (this.state === GameState.WARD_CLEARED) {
          this.advanceToNextWard();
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
        // Ignore storage errors in restricted contexts
      }
    }

    saveSettings() {
      try {
        window.localStorage.setItem(
          'crucible_catoptric_settings',
          JSON.stringify(this.settings)
        );
      } catch {
        // Ignore storage errors
      }
    }

    applySettings() {
      this.audio.enabled = this.settings.audio;
      this.foundry.setIntensity(this.settings.intensity);
      this.foundry.setReducedMotion(this.settings.reducedMotion);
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

    resetWorld(preserveScore = false) {
      if (!preserveScore) {
        this.score = 0;
      }
      this.elapsedTime = 0;
      this.player = this.createInitialPlayer();
      const spawn = this.environment.loadWard(this.ward);
      this.player.x = spawn.x;
      this.player.y = spawn.y;
      this.keys.clear();
      this.syncHud();
    }

    start() {
      this.resetWorld(false);
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.RUNNING);
    }

    advanceToNextWard() {
      const nextWard = this.ward < WARD_BLUEPRINTS.length ? this.ward + 1 : 1;
      const nextBp = WARD_BLUEPRINTS[nextWard - 1];
      this.selectWard(nextWard, nextBp.name);
      this.resetWorld(nextWard !== 1);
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
      this.resetWorld(false);
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.READY);
    }

    setState(nextState) {
      this.state = nextState;
      this.syncHud();
      this.syncOverlay();
    }

    syncHud() {
      const seals = this.environment.getSealProgress();
      this.dom.hudState.textContent = this.state;
      this.dom.hudWard.textContent = String(this.ward);
      this.dom.hudSeals.textContent = `${seals.powered}/${seals.total}`;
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
        overlaySubtitle.textContent = 'The crucible holds its flame. Resume or adjust your foundry settings.';
        btnStartLabel.textContent = 'Resume Game';
      } else if (this.state === GameState.WARD_CLEARED) {
        this.setMenuView(MenuView.HOME);
        const hasNext = this.ward < WARD_BLUEPRINTS.length;
        overlayEyebrow.textContent = `Ward ${this.ward} Sealed`;
        overlayTitle.textContent = hasNext ? 'CHAMBER CLEARED' : 'FOUNDRY MASTERED';
        overlaySubtitle.textContent = hasNext
          ? `${this.wardName} stabilized! Score: ${this.score}`
          : `All four Crucible Catoptric wards sealed! Final Score: ${this.score}`;
        btnStartLabel.textContent = hasNext ? 'Next Ward' : 'Play Again';
      } else if (this.state === GameState.GAME_OVER) {
        this.setMenuView(MenuView.HOME);
        overlayEyebrow.textContent = 'Containment Broken';
        overlayTitle.textContent = 'FURNACE OVERFLOW';
        overlaySubtitle.textContent = `Final Score: ${this.score}`;
        btnStartLabel.textContent = 'Play Again';
      } else {
        overlayEyebrow.textContent = 'Aether & Ember Foundry • Mirror Ward';
        overlayTitle.textContent = 'CRUCIBLE CATOPTRIC';
        overlaySubtitle.textContent =
          'Channel the molten hearth and azure arc-lenses through the foundry halls to unseal the ward gate.';
        btnStartLabel.textContent = 'Start Game';
      }
    }

    onCanvasClick(event) {
      if (this.state !== GameState.RUNNING) return;
      const rect = this.dom.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const lx = ((event.clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH;
      const ly = ((event.clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT;
      if (this.environment.handleCanvasClick(lx, ly, this.player)) {
        this.syncHud();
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

      if (this.state === GameState.RUNNING && (code === 'KeyE' || code === 'Space')) {
        if (!event.repeat && this.environment.rotateNearestMirror(this.player)) {
          this.syncHud();
        }
        return;
      }

      if (code === 'Enter' && this.menuView === MenuView.HOME) {
        if (activeTag !== 'BUTTON') {
          if (this.state === GameState.READY || this.state === GameState.GAME_OVER) {
            event.preventDefault();
            this.audio.playChime(520, 0.12, 0.06);
            this.start();
            return;
          }
          if (this.state === GameState.WARD_CLEARED) {
            event.preventDefault();
            this.audio.playChime(560, 0.12, 0.06);
            this.advanceToNextWard();
            return;
          }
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
        this.foundry.update(dt);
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

      this.environment.resolvePlayerCollisions(this.player);
      this.environment.update(dt, this.player);
      this.syncHud();

      if (this.environment.isPlayerAtOpenGate(this.player)) {
        const timeBonus = Math.max(100, Math.round(500 - this.elapsedTime * 8));
        this.score += 500 * this.ward + timeBonus;
        this.audio.playChime(740, 0.25, 0.08);
        this.setState(GameState.WARD_CLEARED);
      }
    }

    render() {
      const ctx = this.ctx;
      const isPlaying =
        this.state === GameState.RUNNING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.WARD_CLEARED;

      this.foundry.render(ctx, this.menuTime, isPlaying);

      if (isPlaying) {
        this.environment.render(ctx, this.menuTime, this.player);
        this.renderPlayer(ctx);
      }

      if (this.settings.telemetry) {
        this.renderTelemetry(ctx);
      }
    }

    renderPlayer(ctx) {
      const { x, y, radius } = this.player;
      const pulse = 1 + Math.sin(this.elapsedTime * 4) * 0.08;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.0 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, radius * 1.4 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 140, 48, 0.26)';
      ctx.fill();

      const orbGrad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, radius);
      orbGrad.addColorStop(0, '#fff7d6');
      orbGrad.addColorStop(0.55, '#ffb347');
      orbGrad.addColorStop(1, '#e63946');
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = orbGrad;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#7be3ff';
      ctx.stroke();
      ctx.restore();
    }

    renderTelemetry(ctx) {
      const totalParticles =
        this.foundry.embers.length +
        this.foundry.aetherMotes.length +
        this.foundry.sparks.length;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
      ctx.fillRect(24, 24, 174, 42);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(24, 24, 174, 42);

      ctx.fillStyle = '#7be3ff';
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(`FPS: ${Math.round(this.fps)}`, 34, 42);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(`PARTICLES: ${totalParticles}`, 34, 58);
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
