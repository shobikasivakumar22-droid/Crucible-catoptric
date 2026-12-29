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
    low: { emberCount: 55, aetherCount: 18, rayCount: 5, glowAlpha: 0.7 },
    medium: { emberCount: 110, aetherCount: 34, rayCount: 8, glowAlpha: 0.95 },
    high: { emberCount: 175, aetherCount: 52, rayCount: 11, glowAlpha: 1.2 },
  });

  /**
   * Lightweight Web Audio synthesizer for subtle steampunk chimes.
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
        // Left brass & copper cluster
        { x: 118, y: 405, outerR: 88, innerR: 68, teeth: 16, speed: 0.28, angle: 0.2, tone: 'brass' },
        { x: 222, y: 472, outerR: 54, innerR: 40, teeth: 11, speed: -0.45, angle: 0.5, tone: 'copper' },
        { x: 74, y: 245, outerR: 52, innerR: 38, teeth: 10, speed: -0.48, angle: 0.1, tone: 'steel' },
        // Right brass & gunmetal cluster
        { x: 842, y: 405, outerR: 88, innerR: 68, teeth: 16, speed: -0.28, angle: 0.4, tone: 'copper' },
        { x: 738, y: 472, outerR: 54, innerR: 40, teeth: 11, speed: 0.45, angle: 0.1, tone: 'brass' },
        { x: 886, y: 245, outerR: 52, innerR: 38, teeth: 10, speed: 0.48, angle: 0.7, tone: 'steel' },
        // Overhead center-flank drive gears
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
      // Rich mix of red, orange, and gold hues
      const paletteRoll = Math.random();
      let hue = 24; // orange
      if (paletteRoll < 0.25) hue = 4; // glowing crimson red
      else if (paletteRoll > 0.68) hue = 44; // molten gold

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

    render(ctx, time) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const preset = INTENSITY_PRESETS[this.intensity];
      const pulse = this.reducedMotion ? 1 : 0.92 + Math.sin(time * 2.5) * 0.08;

      // 1. Metallic foundry wall base with riveted steel panels
      this.renderMetallicBackdrop(ctx, w, h);

      // 2. Ambient warm crucible bloom (red/orange/gold) + cool blue flank condensers
      this.renderLightingBlooms(ctx, w, h, pulse, preset.glowAlpha);

      // 3. Interlocking rotating brass, copper, and steel gears in background
      for (let i = 0; i < this.gears.length; i += 1) {
        this.renderGear(ctx, this.gears[i]);
      }

      // 4. Steampunk brass pipework, sight-glass tubes (blue & red/gold), and condenser coils
      this.renderPipework(ctx, w, h, time, preset.glowAlpha);

      // 5. Volumetric warm & blue optical light rays
      this.renderVolumetricRays(ctx, w, h, time, preset, pulse);

      // 6. Lit steam plumes
      this.renderSteamPlumes(ctx, preset.glowAlpha);

      // 7. Fiery embers, aether-blue motes, and fast streaks
      this.renderParticles(ctx, time);

      // 8. Molten crucible grate & brass rim at bottom
      this.renderFurnaceGrate(ctx, w, h, pulse, preset.glowAlpha);
    }

    renderMetallicBackdrop(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#090a10');
      bg.addColorStop(0.5, '#130c12');
      bg.addColorStop(1, '#260b08');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Brushed steel plate seams & subtle sheen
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

      // Subtle plate rivets at seam intersections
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
      // Molten gold/orange/red crucible core at bottom center
      const coreR = 450 * pulse;
      const hearth = ctx.createRadialGradient(w * 0.5, h + 24, 18, w * 0.5, h + 24, coreR);
      hearth.addColorStop(0, `rgba(255, 245, 200, ${0.9 * glowAlpha})`);
      hearth.addColorStop(0.16, `rgba(255, 180, 64, ${0.68 * glowAlpha})`);
      hearth.addColorStop(0.38, `rgba(255, 78, 24, ${0.42 * glowAlpha})`);
      hearth.addColorStop(0.65, `rgba(205, 24, 48, ${0.22 * glowAlpha})`);
      hearth.addColorStop(1, 'rgba(18, 6, 10, 0)');
      ctx.fillStyle = hearth;
      ctx.fillRect(0, 0, w, h);

      // Left & right electric-blue aether condenser blooms
      [w * 0.11, w * 0.89].forEach((cx) => {
        const blueGlow = ctx.createRadialGradient(cx, h * 0.36, 8, cx, h * 0.36, 240 * pulse);
        blueGlow.addColorStop(0, `rgba(125, 236, 255, ${0.38 * glowAlpha})`);
        blueGlow.addColorStop(0.35, `rgba(37, 99, 235, ${0.2 * glowAlpha})`);
        blueGlow.addColorStop(1, 'rgba(10, 18, 36, 0)');
        ctx.fillStyle = blueGlow;
        ctx.fillRect(0, 0, w, h);
      });
    }

    renderGear(ctx, gear) {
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
      ctx.globalAlpha = 0.72;

      const metalGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
      metalGrad.addColorStop(0, pal.light);
      metalGrad.addColorStop(0.45, pal.mid);
      metalGrad.addColorStop(1, pal.dark);

      // Gear teeth perimeter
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

      // Cutout spokes inside gear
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

      // Center axle rivet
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

      // Horizontal overhead copper/brass manifold pipe
      const pipeGrad = ctx.createLinearGradient(0, 20, 0, 42);
      pipeGrad.addColorStop(0, '#5c3b1e');
      pipeGrad.addColorStop(0.35, '#df9e48');
      pipeGrad.addColorStop(0.75, '#78421b');
      pipeGrad.addColorStop(1, '#26140a');
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(0, 24, w, 14);

      // Pipe flanges
      ctx.fillStyle = '#d4963a';
      [140, 320, 640, 820].forEach((fx) => {
        ctx.fillRect(fx - 5, 20, 10, 22);
        ctx.fillStyle = '#26140a';
        ctx.fillRect(fx - 2, 20, 2, 22);
        ctx.fillStyle = '#d4963a';
      });

      // Left & right vertical glowing sight-glass conduits (Sapphire Blue & Ruby Red)
      const pulseBlue = this.reducedMotion ? 0.85 : 0.7 + Math.sin(time * 3.4) * 0.25;
      const pulseRed = this.reducedMotion ? 0.85 : 0.7 + Math.cos(time * 2.9) * 0.25;

      this.renderSightGlass(ctx, 36, 95, 18, 250, 'blue', pulseBlue * glowAlpha);
      this.renderSightGlass(ctx, w - 54, 95, 18, 250, 'blue', pulseBlue * glowAlpha);
      this.renderSightGlass(ctx, 68, 155, 12, 185, 'red', pulseRed * glowAlpha);
      this.renderSightGlass(ctx, w - 80, 155, 12, 185, 'red', pulseRed * glowAlpha);

      ctx.restore();
    }

    renderSightGlass(ctx, x, y, width, height, variant, intensity) {
      // Brass housing frame
      ctx.fillStyle = '#1b1418';
      ctx.fillRect(x - 3, y - 8, width + 6, height + 16);
      ctx.strokeStyle = 'rgba(224, 168, 76, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 3, y - 8, width + 6, height + 16);

      // Glowing fluid core
      const coreGrad = ctx.createLinearGradient(x, y, x + width, y);
      if (variant === 'blue') {
        coreGrad.addColorStop(0, `rgba(37, 99, 235, ${0.5 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(125, 240, 255, ${0.9 * intensity})`);
        coreGrad.addColorStop(1, `rgba(37, 99, 235, ${0.5 * intensity})`);
      } else {
        coreGrad.addColorStop(0, `rgba(184, 29, 42, ${0.55 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(255, 120, 62, ${0.92 * intensity})`);
        coreGrad.addColorStop(1, `rgba(184, 29, 42, ${0.55 * intensity})`);
      }

      ctx.fillStyle = coreGrad;
      ctx.fillRect(x, y, width, height);

      // Brass rings along the glass tube
      ctx.fillStyle = '#c88b36';
      for (let ry = y + 45; ry < y + height - 20; ry += 55) {
        ctx.fillRect(x - 4, ry, width + 8, 5);
      }
    }

    renderVolumetricRays(ctx, w, h, time, preset, pulse) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Warm gold/orange/red rays from bottom crucible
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
            ? `rgba(255, 65, 55, ${0.12 * preset.glowAlpha * pulse})`
            : `rgba(255, 182, 72, ${0.12 * preset.glowAlpha * pulse})`
        );
        rayGrad.addColorStop(0.55, `rgba(255, 110, 32, ${0.045 * preset.glowAlpha})`);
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

      // Crossing sapphire-blue catoptric beams from upper side lenses
      const blueBeamAlpha = 0.075 * preset.glowAlpha;
      [
        { sx: 45, sy: 120, tx: w * 0.62, ty: h },
        { sx: w - 45, sy: 120, tx: w * 0.38, ty: h },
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

      // Fiery red, orange, and gold embers
      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        const alpha = Math.max(0, (1 - e.life) * 0.88);
        const radius = e.size * (1 - e.life * 0.35);

        ctx.fillStyle = `hsla(${e.hue}, 100%, 64%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (e.size > 2.3) {
          ctx.fillStyle = `hsla(${e.hue}, 100%, 54%, ${alpha * 0.28})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, radius * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cool sapphire & cyan aether motes
      for (let i = 0; i < this.aetherMotes.length; i += 1) {
        const m = this.aetherMotes[i];
        const alpha = Math.max(0, (1 - m.life) * 0.78);
        ctx.fillStyle = `hsla(${m.hue}, 96%, 68%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `hsla(${m.hue}, 96%, 62%, ${alpha * 0.22})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fast spark streaks
      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        ctx.strokeStyle = `rgba(${s.color}, ${s.alpha})`;
        ctx.lineWidth = 1.5;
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
      bedGrad.addColorStop(0.6, `rgba(255, 92, 28, ${0.42 * pulse * glowAlpha})`);
      bedGrad.addColorStop(1, `rgba(255, 206, 86, ${0.65 * pulse * glowAlpha})`);
      ctx.fillStyle = bedGrad;
      ctx.fillRect(0, h - 42, w, 42);

      // Brass/iron grate bars with metallic edge highlights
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
        overlaySubtitle.textContent = 'The crucible holds its flame. Resume or adjust your foundry settings.';
        btnStartLabel.textContent = 'Resume Game';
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
          'Channel the molten hearth and azure arc-lenses before the foundry pressure breaks.';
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

      this.foundry.render(ctx, this.menuTime);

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
      ctx.fillStyle = 'rgba(7, 6, 10, 0.44)';
      ctx.fillRect(0, 0, width, height);
    }

    renderGrid(ctx, width, height) {
      ctx.strokeStyle = 'rgba(212, 150, 58, 0.1)';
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
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

      // Glowing blue & red corner pylons on the ward arena
      const corners = [
        { x: pad, y: pad, color: '#38bdf8' },
        { x: width - pad, y: pad, color: '#ff3547' },
        { x: pad, y: height - pad, color: '#ff7b1c' },
        { x: width - pad, y: height - pad, color: '#38bdf8' },
      ];
      corners.forEach((c) => {
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    renderPlayer(ctx) {
      const { x, y, radius } = this.player;
      const pulse = 1 + Math.sin(this.elapsedTime * 4) * 0.08;

      ctx.save();
      // Outer blue-aether catoptric refraction halo
      ctx.beginPath();
      ctx.arc(x, y, radius * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fill();

      // Inner warm ember-gold aura
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.45 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 140, 48, 0.25)';
      ctx.fill();

      // Metallic gold/crimson core orb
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
      ctx.fillRect(18, 18, 174, 42);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(18, 18, 174, 42);

      ctx.fillStyle = '#7be3ff';
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(`FPS: ${Math.round(this.fps)}`, 28, 36);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(`PARTICLES: ${totalParticles}`, 28, 52);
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
