export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOverScene");
  }

  create(data) {
    const { width, height } = this.scale;

  
    this.sound.stopAll();

    this.cameras.main.setBackgroundColor("#000000");

    // CAPAS 
    this.layerGrid      = this.add.graphics();
    this.layerGlow      = this.add.graphics();
    this.layerLines     = this.add.graphics();
    this.layerParticles = this.add.graphics();

    // PARTÍCULAS
    this.particles = [];
    for (let i = 0; i < 35; i++) {
      this.particles.push({
        x: Phaser.Math.Between(0, width),
        y: Phaser.Math.Between(0, height),
        r: Phaser.Math.FloatBetween(1, 2.5),
        vy: Phaser.Math.FloatBetween(0.2, 0.7),
        alpha: Phaser.Math.FloatBetween(0.2, 0.8),
        color: Phaser.Math.RND.pick([0xff0044, 0xff00ff, 0xff4400])
      });
    }

    // LÍNEAS DE DATOS
    this.dataLines = [];
    for (let i = 0; i < 6; i++) {
      this.dataLines.push({
        x: Phaser.Math.Between(0, width),
        y: Phaser.Math.Between(-200, height),
        speed: Phaser.Math.FloatBetween(1, 2.5),
        length: Phaser.Math.Between(40, 100),
        alpha: Phaser.Math.FloatBetween(0.08, 0.3)
      });
    }

    // HORIZONTE PERSPECTIVO (rojo) 
    this._drawHorizon();

    // TÍTULO "GAME OVER" 
    // Sombra
    this.add.text(width / 2 + 4, height * 0.26 + 4, "GAME OVER", {
      fontFamily: "'Courier New', monospace",
      fontSize: "72px",
      color: "#330000",
      letterSpacing: 16
    }).setOrigin(0.5).setAlpha(0.9);

    // Texto principal
    this.titleText = this.add.text(width / 2, height * 0.26, "GAME OVER", {
      fontFamily: "'Courier New', monospace",
      fontSize: "72px",
      color: "#ff0044",
      letterSpacing: 16
    }).setOrigin(0.5).setAlpha(0);
    this.titleText.setBlendMode(Phaser.BlendModes.ADD);

    // Subtítulo
    const sub = this.add.text(width / 2, height * 0.26 + 68, "[ PERDISTE LA BATALLA NO LA GUERRA ]", {
      fontFamily: "'Courier New', monospace",
      fontSize: "12px",
      color: "#ff00ff",
      letterSpacing: 5
    }).setOrigin(0.5).setAlpha(0);

    // PANEL DE PUNTUACIÓN 
    const panelW = 340, panelH = 70;
    const panelX = width / 2 - panelW / 2;
    const panelY = height * 0.46;
    const c = 12;

    const panel = this.add.graphics();
    panel.fillStyle(0x1a0000, 0.7);
    panel.fillRect(panelX, panelY, panelW, panelH);
    panel.lineStyle(1, 0xff0044, 0.4);
    panel.strokeRect(panelX, panelY, panelW, panelH);
    panel.lineStyle(2, 0xff0044, 0.9);
    [[panelX, panelY], [panelX + panelW, panelY], [panelX, panelY + panelH], [panelX + panelW, panelY + panelH]].forEach(([cx, cy]) => {
      const sx = cx === panelX ? 1 : -1;
      const sy = cy === panelY ? 1 : -1;
      panel.lineBetween(cx, cy, cx + sx * c, cy);
      panel.lineBetween(cx, cy, cx, cy + sy * c);
    });
    panel.setBlendMode(Phaser.BlendModes.ADD);
    panel.setAlpha(0);

    this.add.text(width / 2, panelY + 18, "PUNTUACIÓN FINAL", {
      fontFamily: "'Courier New', monospace",
      fontSize: "11px",
      color: "#ff00ff",
      letterSpacing: 4
    }).setOrigin(0.5).setAlpha(0.7);

    const scoreVal = this.add.text(width / 2, panelY + 46, String(data.score).padStart(8, "0"), {
      fontFamily: "'Courier New', monospace",
      fontSize: "28px",
      color: "#ff0044",
      letterSpacing: 6
    }).setOrigin(0.5).setAlpha(0);
    scoreVal.setBlendMode(Phaser.BlendModes.ADD);

    // ── PANEL DE BOTONES
    const btnPanelW = 340, btnPanelH = 160;
    const btnPanelX = width / 2 - btnPanelW / 2;
    const btnPanelY = height * 0.62;

    const btnPanel = this.add.graphics();
    btnPanel.fillStyle(0x0a0010, 0.6);
    btnPanel.fillRect(btnPanelX, btnPanelY, btnPanelW, btnPanelH);
    btnPanel.lineStyle(1, 0x00ffff, 0.25);
    btnPanel.strokeRect(btnPanelX, btnPanelY, btnPanelW, btnPanelH);
    btnPanel.lineStyle(2, 0x00ffff, 0.6);
    [[btnPanelX, btnPanelY], [btnPanelX + btnPanelW, btnPanelY], [btnPanelX, btnPanelY + btnPanelH], [btnPanelX + btnPanelW, btnPanelY + btnPanelH]].forEach(([cx, cy]) => {
      const sx = cx === btnPanelX ? 1 : -1;
      const sy = cy === btnPanelY ? 1 : -1;
      btnPanel.lineBetween(cx, cy, cx + sx * c, cy);
      btnPanel.lineBetween(cx, cy, cx, cy + sy * c);
    });
    btnPanel.setBlendMode(Phaser.BlendModes.ADD);
    btnPanel.setAlpha(0);

    // ── BOTONES ───────────────────────────────────────────────────
    this.btnRestart = this._createButton(width / 2, btnPanelY + 55, "▶  REINTENTAR", () => {
      this._transitionTo("GameScene");
    }, 0x00ffff);

    this.btnMenu = this._createButton(width / 2, btnPanelY + 115, "⌂  MENÚ PRINCIPAL", () => {
      this._transitionTo("MenuScene");
    }, 0xff00ff);

    // ── INFO INFERIOR ─────────────────────────────────────────────
    this.add.text(width / 2, height - 30, "SKY HUNTER  ©  2025  —  CONEXIÓN TERMINADA", {
      fontFamily: "'Courier New', monospace",
      fontSize: "9px",
      color: "#ff0044",
      letterSpacing: 2
    }).setOrigin(0.5).setAlpha(0.25);

    // ── ANIMACIONES DE ENTRADA ────────────────────────────────────
    this.cameras.main.flash(600, 255, 0, 68, false);

    this.tweens.add({ targets: this.titleText, alpha: 1, duration: 800, delay: 300, ease: "Sine.easeOut" });
    this.tweens.add({ targets: sub, alpha: 0.7, duration: 600, delay: 900 });
    this.tweens.add({ targets: [panel, scoreVal], alpha: 1, duration: 500, delay: 1100 });
    this.tweens.add({ targets: btnPanel, alpha: 1, duration: 500, delay: 1400 });

    this._revealButton(this.btnRestart, 1500);
    this._revealButton(this.btnMenu, 1650);

    this._time = 0;
  }

  update(time, delta) {
    const { width, height } = this.scale;
    this._time += delta;
    const t = this._time;

    // GRID rojo oscuro
    this.layerGrid.clear();
    this.layerGrid.lineStyle(1, 0xff0044, 0.06);
    const offsetY = (t * 0.03) % 40;
    for (let y = 0; y < height; y += 40) {
      this.layerGrid.lineBetween(0, y + offsetY, width, y + offsetY);
    }
    const offsetX = (t * 0.015) % 60;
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
      this.layerLines.lineStyle(1, 0xff0044, dl.alpha);
      this.layerLines.lineBetween(dl.x, dl.y - dl.length, dl.x, dl.y);
    });
    this.layerLines.setBlendMode(Phaser.BlendModes.ADD);

    // PARTÍCULAS
    this.layerParticles.clear();
    this.particles.forEach(p => {
      p.y += p.vy;
      if (p.y > height + 10) {
        p.y = -10;
        p.x = Phaser.Math.Between(0, width);
      }
      this.layerParticles.fillStyle(p.color, Phaser.Math.Clamp(p.alpha, 0.05, 1));
      this.layerParticles.fillCircle(p.x, p.y, p.r);
    });
    this.layerParticles.setBlendMode(Phaser.BlendModes.ADD);

    // GLOW pulsante
    const glowAlpha = 0.05 + Math.sin(t * 0.003) * 0.04;
    this.layerGlow.clear();
    this.layerGlow.fillStyle(0xff0044, glowAlpha);
    this.layerGlow.fillEllipse(this.scale.width / 2, this.scale.height * 0.26, 700, 90);
    this.layerGlow.setBlendMode(Phaser.BlendModes.ADD);

    // Parpadeo del título
    if (this.titleText) {
      const flicker = 0.92 + Math.sin(t * 0.004) * 0.08;
      this.titleText.setAlpha(flicker);
    }
  }

  // ── BOTÓN ESTILO TRON ─────────────────────────────────────────
  _createButton(x, y, label, callback, color = 0x00ffff) {
    const hexStr = "#" + color.toString(16).padStart(6, "0");
    const bw = 280, bh = 44;
    const g = this.add.graphics();

    const _draw = (hovered) => {
      g.clear();
      if (hovered) {
        g.fillStyle(color, 0.15);
        g.fillRect(x - bw / 2, y - bh / 2, bw, bh);
        g.lineStyle(1, color, 0.9);
      } else {
        g.lineStyle(1, color, 0.35);
      }
      g.strokeRect(x - bw / 2, y - bh / 2, bw, bh);
      const c = 8;
      g.lineStyle(2, color, hovered ? 1 : 0.5);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        const cx = x + sx * bw / 2;
        const cy = y + sy * bh / 2;
        g.lineBetween(cx, cy, cx - sx * c, cy);
        g.lineBetween(cx, cy, cx, cy + sy * c);
      });
      g.setBlendMode(Phaser.BlendModes.ADD);
    };

    _draw(false);

    const txt = this.add.text(x, y, label, {
      fontFamily: "'Courier New', monospace",
      fontSize: "15px",
      color: hexStr,
      letterSpacing: 3
    }).setOrigin(0.5).setAlpha(0);
    txt.setBlendMode(Phaser.BlendModes.ADD);

    const zone = this.add.zone(x, y, bw, bh).setInteractive();
    zone.on("pointerover", () => {
      _draw(true);
      txt.setColor("#ffffff");
      this.tweens.add({ targets: txt, scaleX: 1.04, scaleY: 1.04, duration: 80 });
    });
    zone.on("pointerout", () => {
      _draw(false);
      txt.setColor(hexStr);
      this.tweens.add({ targets: txt, scaleX: 1, scaleY: 1, duration: 80 });
    });
    zone.on("pointerdown", () => {
      this.cameras.main.flash(200, 0, 255, 255, false);
      this.time.delayedCall(200, callback);
    });

    return { g, txt, zone };
  }

  _revealButton(btn, delay) {
    this.tweens.add({
      targets: btn.txt,
      alpha: 1,
      duration: 400,
      delay,
      ease: "Sine.easeOut"
    });
  }

  // ── HORIZONTE PERSPECTIVO ─────────────────────────────────────
  _drawHorizon() {
    const { width, height } = this.scale;
    const hy = height * 0.75;
    const vp = { x: width / 2, y: hy };
    const h = this.add.graphics();

    for (let i = 0; i < 7; i++) {
      const t = i / 7;
      const yy = hy + t * (height - hy) * 1.3;
      const alpha = (1 - t) * 0.18;
      h.lineStyle(1, 0xff0044, alpha);
      h.lineBetween(0, yy, width, yy);
    }
    for (let i = 0; i <= 10; i++) {
      const px = (i / 10) * width;
      h.lineStyle(1, 0xff0044, 0.07);
      h.lineBetween(vp.x, vp.y, px, height);
    }
    h.setBlendMode(Phaser.BlendModes.ADD);
  }

  // ── TRANSICIÓN ────────────────────────────────────────────────
  _transitionTo(sceneKey) {
    this.cameras.main.fade(400, 0, 0, 0);
    this.time.delayedCall(400, () => {
      this.scene.start(sceneKey);
    });
  }
}