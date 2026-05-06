export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor("#000000");

    // ── CAPAS DE GRÁFICOS ──────────────────────────────────────────
    this.layerGrid      = this.add.graphics();
    this.layerLines     = this.add.graphics();
    this.layerGlow      = this.add.graphics();
    this.layerParticles = this.add.graphics();

    // ── PARTÍCULAS DE LUZ (puntos flotantes) ──────────────────────
    this.particles = [];
    for (let i = 0; i < 40; i++) {
      this.particles.push({
        x: Phaser.Math.Between(0, width),
        y: Phaser.Math.Between(0, height),
        r: Phaser.Math.FloatBetween(1, 3),
        vy: Phaser.Math.FloatBetween(-0.3, -0.8),
        alpha: Phaser.Math.FloatBetween(0.2, 0.9),
        color: Phaser.Math.RND.pick([0x00ffff, 0xff00ff, 0x0088ff])
      });
    }

    // ── LÍNEAS DE DATOS (verticales que caen) ─────────────────────
    this.dataLines = [];
    for (let i = 0; i < 8; i++) {
      this.dataLines.push({
        x: Phaser.Math.Between(0, width),
        y: Phaser.Math.Between(-height, 0),
        speed: Phaser.Math.FloatBetween(1, 3),
        length: Phaser.Math.Between(40, 120),
        alpha: Phaser.Math.FloatBetween(0.1, 0.4)
      });
    }

    // ── HORIZONTE CON PERSPECTIVA ─────────────────────────────────
    this.horizon = this.add.graphics();
    this._drawHorizon();

    // ── TÍTULO ────────────────────────────────────────────────────
    // Sombra del título
    this.add.text(width / 2 + 3, height * 0.28 + 3, "SKY HUNTER", {
      fontFamily: "'Courier New', monospace",
      fontSize: "62px",
      color: "#003333",
      letterSpacing: 12
    }).setOrigin(0.5).setAlpha(0.8);

    // Texto principal
    this.titleText = this.add.text(width / 2, height * 0.28, "SKY HUNTER", {
      fontFamily: "'Courier New', monospace",
      fontSize: "62px",
      color: "#00ffff",
      letterSpacing: 12
    }).setOrigin(0.5);
    this.titleText.setBlendMode(Phaser.BlendModes.ADD);

    // Subtítulo
    const sub = this.add.text(width / 2, height * 0.28 + 60, "[ TRON COMBAT SYSTEM v2.0 ]", {
      fontFamily: "'Courier New', monospace",
      fontSize: "13px",
      color: "#ff00ff",
      letterSpacing: 6
    }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 0.8, duration: 1200, delay: 600, ease: "Sine.easeInOut" });

    // Línea decorativa bajo el título
    const deco = this.add.graphics();
    deco.lineStyle(1, 0x00ffff, 0.5);
    deco.lineBetween(width / 2 - 180, height * 0.28 + 82, width / 2 + 180, height * 0.28 + 82);
    deco.setBlendMode(Phaser.BlendModes.ADD);

    // ── PANEL CENTRAL ─────────────────────────────────────────────
    const panelY = height * 0.52;
    const panelW = 320;
    const panelH = 200;
    const panelX = width / 2 - panelW / 2;

    const panel = this.add.graphics();
    // Fondo semitransparente
    panel.fillStyle(0x001a2a, 0.6);
    panel.fillRect(panelX, panelY, panelW, panelH);
    // Borde cyan
    panel.lineStyle(1, 0x00ffff, 0.4);
    panel.strokeRect(panelX, panelY, panelW, panelH);
    // Esquinas decorativas
    const c = 14;
    panel.lineStyle(2, 0x00ffff, 1);
    [[panelX, panelY], [panelX + panelW, panelY], [panelX, panelY + panelH], [panelX + panelW, panelY + panelH]].forEach(([cx, cy]) => {
      const sx = cx === panelX ? 1 : -1;
      const sy = cy === panelY ? 1 : -1;
      panel.lineBetween(cx, cy, cx + sx * c, cy);
      panel.lineBetween(cx, cy, cx, cy + sy * c);
    });
    panel.setBlendMode(Phaser.BlendModes.ADD);

    // ── BOTONES ───────────────────────────────────────────────────
    const btnStartY = panelY + 60;
    const btnExitY  = panelY + 130;

    this.btnStart = this._createButton(width / 2, btnStartY, "▶  INICIAR PARTIDA", () => {
      this._transitionTo("GameScene");
    });

    this.btnExit = this._createButton(width / 2, btnExitY, "✕  SALIR", () => {
      window.close();
    }, 0.7);

    // ── INFO INFERIOR ─────────────────────────────────────────────
    this.add.text(width / 2, height - 50, "◄ FLECHAS  ·  ESPACIO PARA DISPARAR ►", {
      fontFamily: "'Courier New', monospace",
      fontSize: "11px",
      color: "#00ffff",
      letterSpacing: 3
    }).setOrigin(0.5).setAlpha(0.35);

    this.add.text(width / 2, height - 30, "SKY HUNTER  ©  2025  —  ALL SYSTEMS ONLINE", {
      fontFamily: "'Courier New', monospace",
      fontSize: "9px",
      color: "#ff00ff",
      letterSpacing: 2
    }).setOrigin(0.5).setAlpha(0.25);

    // ── ANIMACIÓN DE ENTRADA ──────────────────────────────────────
    this.titleText.setAlpha(0).setY(height * 0.28 - 30);
    this.tweens.add({
      targets: this.titleText,
      alpha: 1,
      y: height * 0.28,
      duration: 900,
      ease: "Back.easeOut"
    });

    // ── TIMER DE ACTUALIZACIÓN ────────────────────────────────────
    this._time = 0;
  }

  update(time, delta) {
    const { width, height } = this.scale;
    this._time += delta;
    const t = this._time;

    // GRID animado
    this.layerGrid.clear();
    this.layerGrid.lineStyle(1, 0x00ffff, 0.07);
    const offsetY = (t * 0.04) % 40;
    for (let y = 0; y < height; y += 40) {
      this.layerGrid.lineBetween(0, y + offsetY, width, y + offsetY);
    }
    const offsetX = (t * 0.02) % 60;
    for (let x = 0; x < width; x += 60) {
      this.layerGrid.lineBetween(x + offsetX, 0, x + offsetX, height);
    }

    // LÍNEAS DE DATOS
    this.layerLines.clear();
    this.dataLines.forEach(dl => {
      dl.y += dl.speed;
      if (dl.y > height + dl.length) {
        dl.y = -dl.length;
        dl.x = Phaser.Math.Between(0, width);
      }
      this.layerLines.lineStyle(1, 0x00ffff, dl.alpha);
      this.layerLines.lineBetween(dl.x, dl.y - dl.length, dl.x, dl.y);
    });
    this.layerLines.setBlendMode(Phaser.BlendModes.ADD);

    // PARTÍCULAS
    this.layerParticles.clear();
    this.particles.forEach(p => {
      p.y += p.vy;
      p.alpha += Math.sin(t * 0.002 + p.x) * 0.005;
      if (p.y < -10) {
        p.y = height + 10;
        p.x = Phaser.Math.Between(0, width);
      }
      this.layerParticles.fillStyle(p.color, Phaser.Math.Clamp(p.alpha, 0.05, 1));
      this.layerParticles.fillCircle(p.x, p.y, p.r);
    });
    this.layerParticles.setBlendMode(Phaser.BlendModes.ADD);

    // GLOW del título pulsante
    const glowAlpha = 0.04 + Math.sin(t * 0.002) * 0.03;
    this.layerGlow.clear();
    this.layerGlow.fillStyle(0x00ffff, glowAlpha);
    this.layerGlow.fillEllipse(this.scale.width / 2, this.scale.height * 0.28, 600, 80);
    this.layerGlow.setBlendMode(Phaser.BlendModes.ADD);

    // Parpadeo sutil del título
    const flicker = 0.95 + Math.sin(t * 0.005) * 0.05;
    if (this.titleText) this.titleText.setAlpha(flicker);
  }

  // ── BOTÓN ESTILO TRON ─────────────────────────────────────────
  _createButton(x, y, label, callback, baseAlpha = 1) {
    const g = this.add.graphics();
    const bw = 260, bh = 42;

    const _draw = (hovered) => {
      g.clear();
      if (hovered) {
        g.fillStyle(0x00ffff, 0.15);
        g.fillRect(x - bw / 2, y - bh / 2, bw, bh);
        g.lineStyle(1, 0x00ffff, 0.9);
      } else {
        g.lineStyle(1, 0x00ffff, 0.3);
      }
      g.strokeRect(x - bw / 2, y - bh / 2, bw, bh);

      // Esquinas
      const c = 8;
      g.lineStyle(2, 0x00ffff, hovered ? 1 : 0.5);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        const cx = x + sx * bw / 2;
        const cy = y + sy * bh / 2;
        g.lineBetween(cx, cy, cx - sx * c, cy);
        g.lineBetween(cx, cy, cx, cy - sy * c);
      });
      g.setBlendMode(Phaser.BlendModes.ADD);
    };

    _draw(false);

    const txt = this.add.text(x, y, label, {
      fontFamily: "'Courier New', monospace",
      fontSize: "16px",
      color: "#00ffff",
      letterSpacing: 3
    }).setOrigin(0.5).setAlpha(baseAlpha);
    txt.setBlendMode(Phaser.BlendModes.ADD);

    // Zona interactiva
    const zone = this.add.zone(x, y, bw, bh).setInteractive();
    zone.on("pointerover", () => {
      _draw(true);
      txt.setColor("#ffffff");
      txt.setAlpha(1);
      this.tweens.add({ targets: txt, scaleX: 1.05, scaleY: 1.05, duration: 80 });
    });
    zone.on("pointerout", () => {
      _draw(false);
      txt.setColor("#00ffff");
      txt.setAlpha(baseAlpha);
      this.tweens.add({ targets: txt, scaleX: 1, scaleY: 1, duration: 80 });
    });
    zone.on("pointerdown", () => {
      // Flash de click
      this.cameras.main.flash(200, 0, 255, 255, false);
      this.time.delayedCall(200, callback);
    });

    return { g, txt, zone };
  }

  // ── HORIZONTE PERSPECTIVO ─────────────────────────────────────
  _drawHorizon() {
    const { width, height } = this.scale;
    const hy = height * 0.72;
    const vp = { x: width / 2, y: hy };

    this.horizon.clear();

    // Líneas horizontales con perspectiva
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      const yy = hy + t * (height - hy) * 1.2;
      const alpha = (1 - t) * 0.25;
      this.horizon.lineStyle(1, 0x00ffff, alpha);
      this.horizon.lineBetween(0, yy, width, yy);
    }

    // Líneas radiales desde punto de fuga
    for (let i = 0; i <= 10; i++) {
      const px = (i / 10) * width;
      const alpha = 0.08 + (Math.abs(i - 5) / 5) * 0.05;
      this.horizon.lineStyle(1, 0x00ffff, alpha);
      this.horizon.lineBetween(vp.x, vp.y, px, height);
    }

    this.horizon.setBlendMode(Phaser.BlendModes.ADD);
  }

  // ── TRANSICIÓN ────────────────────────────────────────────────
  _transitionTo(sceneKey) {
    this.cameras.main.fade(400, 0, 255, 255);
    this.time.delayedCall(400, () => {
      this.scene.start(sceneKey);
    });
  }
}