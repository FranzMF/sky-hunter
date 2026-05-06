export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  // 🎵 CARGA DE ASSETS
  preload() {
    this.load.audio('bgMusic', 'assets/music/tron.mp3');
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor("#000000");

    // ── FONDO: CAPAS ──────────────────────────────────────────────
    this.layerNebula    = this.add.graphics();
    this.layerHorizon   = this.add.graphics();
    this.layerStars     = this.add.graphics();
    this.layerDataLines = this.add.graphics();
    this.grid           = this.add.graphics();

    // ── ESTRELLAS (se generan una vez) ────────────────────────────
    this.stars = [];
    for (let i = 0; i < 80; i++) {
      this.stars.push({
        x: Phaser.Math.Between(0, width),
        y: Phaser.Math.Between(0, height * 0.65),
        r: Phaser.Math.FloatBetween(0.5, 2),
        alpha: Phaser.Math.FloatBetween(0.2, 0.9),
        twinkleSpeed: Phaser.Math.FloatBetween(0.001, 0.004),
        twinkleOffset: Math.random() * Math.PI * 2,
        color: Phaser.Math.RND.pick([0x00ffff, 0xffffff, 0x0088ff, 0xff00ff])
      });
    }

    // ── LÍNEAS DE DATOS VERTICALES ────────────────────────────────
    this.dataLines = [];
    for (let i = 0; i < 10; i++) {
      this.dataLines.push({
        x: Phaser.Math.Between(0, width),
        y: Phaser.Math.Between(-300, height),
        speed: Phaser.Math.FloatBetween(0.8, 2.5),
        length: Phaser.Math.Between(30, 90),
        alpha: Phaser.Math.FloatBetween(0.05, 0.2),
        color: Phaser.Math.RND.pick([0x00ffff, 0xff00ff])
      });
    }

    // ── PLAYER ────────────────────────────────────────────────────
    this.player = this.add.graphics();
    this.drawPlayer();
    this.player.setPosition(width / 2, height - 100);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.space = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE
    );

    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];

    this.lastFired = 0;

    this.level = 1;
    this.spawnDelay = 800;

    this.spawnEvent = this.time.addEvent({
      delay: this.spawnDelay,
      loop: true,
      callback: this.spawnEnemy,
      callbackScope: this
    });

    this.score = 0;
    this.scoreText = this.add.text(20, 20, "Score: 0", {
      fontFamily: "'Courier New', monospace",
      fontSize: "18px",
      color: "#00ffff"
    });

    this.levelText = this.add.text(20, 45, "Level: 1", {
      fontFamily: "'Courier New', monospace",
      fontSize: "14px",
      color: "#ff00ff"
    });

    this.trail = [];

    this.boss = null;
    this.bossBar   = this.add.graphics();
    this.bossBarBg = this.add.graphics();

    // ── MÚSICA DE FONDO ───────────────────────────────────────────
    this.bgMusic = this.sound.add('bgMusic', {
      loop: true,
      volume: 0.5
    });
    this.bgMusic.play();
  }

  update(time, delta) {
    const { width, height } = this.scale;

    // ── NEBULOSA PULSANTE ─────────────────────────────────────────
    this.layerNebula.clear();
    const nb1 = 0.025 + Math.sin(time * 0.0005) * 0.01;
    const nb2 = 0.02  + Math.cos(time * 0.0007) * 0.01;
    this.layerNebula.fillStyle(0x0033ff, nb1);
    this.layerNebula.fillEllipse(width * 0.25, height * 0.22, 420, 200);
    this.layerNebula.fillStyle(0xff00ff, nb2);
    this.layerNebula.fillEllipse(width * 0.78, height * 0.38, 360, 180);
    this.layerNebula.fillStyle(0x00ffff, nb1 * 0.6);
    this.layerNebula.fillEllipse(width * 0.52, height * 0.12, 280, 140);
    this.layerNebula.setBlendMode(Phaser.BlendModes.ADD);

    // ── HORIZONTE PERSPECTIVO ─────────────────────────────────────
    this.layerHorizon.clear();
    const hy = height * 0.68;
    const vpx = width / 2;
    for (let i = 0; i < 6; i++) {
      const t  = i / 6;
      const yy = hy + t * (height - hy) * 1.1;
      this.layerHorizon.lineStyle(1, 0x00ffff, (1 - t) * 0.18);
      this.layerHorizon.lineBetween(0, yy, width, yy);
    }
    for (let i = 0; i <= 12; i++) {
      const px    = (i / 12) * width;
      const alpha = 0.06 + (Math.abs(i - 6) / 6) * 0.04;
      this.layerHorizon.lineStyle(1, 0x00ffff, alpha);
      this.layerHorizon.lineBetween(vpx, hy, px, height);
    }
    this.layerHorizon.lineStyle(1, 0x00ffff, 0.35);
    this.layerHorizon.lineBetween(0, hy, width, hy);
    this.layerHorizon.setBlendMode(Phaser.BlendModes.ADD);

    // ── ESTRELLAS CON TWINKLE ─────────────────────────────────────
    this.layerStars.clear();
    this.stars.forEach(s => {
      const a = s.alpha * (0.6 + Math.sin(time * s.twinkleSpeed + s.twinkleOffset) * 0.4);
      this.layerStars.fillStyle(s.color, a);
      this.layerStars.fillCircle(s.x, s.y, s.r);
    });
    this.layerStars.setBlendMode(Phaser.BlendModes.ADD);

    // ── LÍNEAS DE DATOS VERTICALES ────────────────────────────────
    this.layerDataLines.clear();
    this.dataLines.forEach(dl => {
      dl.y += dl.speed;
      if (dl.y > height + dl.length) {
        dl.y = -dl.length;
        dl.x = Phaser.Math.Between(0, width);
      }
      this.layerDataLines.lineStyle(1, dl.color, dl.alpha);
      this.layerDataLines.lineBetween(dl.x, dl.y - dl.length, dl.x, dl.y);
    });
    this.layerDataLines.setBlendMode(Phaser.BlendModes.ADD);

    // ── GRID PRINCIPAL (solo sobre el horizonte) ──────────────────
    this.grid.clear();
    const offset = (time * 0.1) % 40;
    this.grid.lineStyle(1, 0x00ffff, 0.08);
    for (let y = 0; y < height * 0.68; y += 40) {
      this.grid.lineBetween(0, y + offset, width, y + offset);
    }
    this.grid.lineStyle(1, 0x00ffff, 0.04);
    for (let x = 0; x < width; x += 60) {
      this.grid.lineBetween(x, 0, x, height * 0.68);
    }
    this.grid.setBlendMode(Phaser.BlendModes.ADD);

    // ── PLAYER MOVIMIENTO ─────────────────────────────────────────
    const speed = 400;
    let vx = 0, vy = 0;

    if (this.cursors.left.isDown)  vx = -speed;
    if (this.cursors.right.isDown) vx =  speed;
    if (this.cursors.up.isDown)    vy = -speed;
    if (this.cursors.down.isDown)  vy =  speed;

    this.player.x += vx * (delta / 1000);
    this.player.y += vy * (delta / 1000);

    this.player.x = Phaser.Math.Clamp(this.player.x, 20, width - 20);
    this.player.y = Phaser.Math.Clamp(this.player.y, 20, height - 20);

    // ── DISPARO PLAYER ────────────────────────────────────────────
    if (this.space.isDown && time > this.lastFired) {
      this.createBullet(this.player.x - 10, this.player.y - 20);
      this.createBullet(this.player.x + 10, this.player.y - 20);
      this.lastFired = time + 150;
    }

    // ── BALAS PLAYER ──────────────────────────────────────────────
    this.bullets.forEach((b, i) => {
      b.y -= 800 * (delta / 1000);
      if (b.y < -20) {
        b.destroy();
        this.bullets.splice(i, 1);
      }
    });

    // ── BALAS JEFE ────────────────────────────────────────────────
    this.enemyBullets.forEach((b, i) => {
      b.x += b.vx * (delta / 1000);
      b.y += b.vy * (delta / 1000);

      if (b.y > height + 20 || b.y < -20 || b.x < -20 || b.x > width + 20) {
        b.destroy();
        this.enemyBullets.splice(i, 1);
      }

      if (Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y) < 12) {
        this.bgMusic.stop();
        this.scene.start("GameOverScene", { score: this.score });
      }
    });

    // ── ENEMIGOS ──────────────────────────────────────────────────
    this.enemies.forEach((e, i) => {
      if (e.isBoss) {
        e.x += e.speed * e.directionX * (delta / 1000);
        e.y += e.speed * 0.5 * e.directionY * (delta / 1000);

        if (e.x < 50 || e.x > width - 50) e.directionX *= -1;
        if (e.y < 50 || e.y > height / 2) e.directionY *= -1;

        const dx = this.player.x - e.x;
        e.x += dx * 0.002;

        this.updateBossBar();
      } else {
        e.y += e.speedY * (delta / 1000);
        e.x += Math.sin(time * 0.002 + e.offset) * e.speedX;

        if (e.y > height + 20) {
          e.destroy();
          this.enemies.splice(i, 1);
        }
      }

      if (Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < e.size) {
        this.bgMusic.stop();
        this.scene.start("GameOverScene", { score: this.score });
      }
    });

    // ── COLISIONES ────────────────────────────────────────────────
    this.bullets.forEach((b, bi) => {
      this.enemies.forEach((e, ei) => {
        if (Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < e.size) {
          b.destroy();
          this.bullets.splice(bi, 1);

          if (e.isBoss) {
            e.hp--;
            this.flashEnemy(e);

            if (e.hp <= 0) {
              this.createExplosion(e.x, e.y);
              e.destroy();
              this.enemies.splice(ei, 1);
              this.boss = null;
              this.clearBossBar();
              this.score += 100;
            }
          } else {
            this.createExplosion(e.x, e.y);
            e.destroy();
            this.enemies.splice(ei, 1);
            this.score += 10;
          }

          this.scoreText.setText("Score: " + this.score);
          this.checkDifficulty();
        }
      });
    });

    // ── TRAIL ─────────────────────────────────────────────────────
    const t = this.add.circle(this.player.x, this.player.y, 3, 0x00ffff);
    t.setAlpha(0.5);
    t.setBlendMode(Phaser.BlendModes.ADD);
    this.trail.push(t);
    if (this.trail.length > 20) this.trail.shift().destroy();
  }

  // ── PLAYER ────────────────────────────────────────────────────
  drawPlayer() {
    this.player.clear();

    this.player.lineStyle(3, 0x00ffff, 0.3);
    this.player.strokeTriangle(0, -18, 12, 12, -12, 12);

    this.player.lineStyle(2, 0x00ffff, 1);
    this.player.fillStyle(0x001a1a, 0.9);

    this.player.beginPath();
    this.player.moveTo(0, -15);
    this.player.lineTo(10, 10);
    this.player.lineTo(0, 5);
    this.player.lineTo(-10, 10);
    this.player.closePath();

    this.player.fillPath();
    this.player.strokePath();

    this.player.setBlendMode(Phaser.BlendModes.ADD);
  }

  // ── BALAS PLAYER ──────────────────────────────────────────────
  createBullet(x, y) {
    const g = this.add.graphics();
    g.fillStyle(0x00ffff, 1);
    g.fillTriangle(0, -8, 5, 8, -5, 8);
    g.setBlendMode(Phaser.BlendModes.ADD);
    g.setPosition(x, y);
    this.bullets.push(g);
  }

  // ── ENEMIGOS ──────────────────────────────────────────────────
  spawnEnemy() {
    const x    = Phaser.Math.Between(50, this.scale.width - 50);
    const size = Phaser.Math.Between(10, 18);

    const g = this.add.graphics();
    g.lineStyle(2, 0xff00ff, 1);
    g.fillStyle(0x220022, 0.9);

    g.beginPath();
    g.moveTo(size, 0);
    g.lineTo(size / 2, size);
    g.lineTo(-size / 2, size);
    g.lineTo(-size, 0);
    g.lineTo(-size / 2, -size);
    g.lineTo(size / 2, -size);
    g.closePath();

    g.fillPath();
    g.strokePath();
    g.setBlendMode(Phaser.BlendModes.ADD);
    g.setPosition(x, 0);

    g.size   = size;
    g.speedY = Phaser.Math.Between(150, 250) + this.level * 20;
    g.speedX = Phaser.Math.Between(1, 3);
    g.offset = Math.random() * 10;

    this.enemies.push(g);
  }

  // ── JEFE ──────────────────────────────────────────────────────
  spawnBoss() {
    const x    = this.scale.width / 2;
    const size = 45;

    const g = this.add.graphics();
    g.lineStyle(4, 0xff0044, 1);
    g.fillStyle(0x330000, 0.95);

    g.beginPath();
    g.moveTo(size, 0);
    g.lineTo(size / 2, size);
    g.lineTo(-size / 2, size);
    g.lineTo(-size, 0);
    g.lineTo(-size / 2, -size);
    g.lineTo(size / 2, -size);
    g.closePath();

    g.fillPath();
    g.strokePath();
    g.setBlendMode(Phaser.BlendModes.ADD);
    g.setPosition(x, 100);

    g.size       = size;
    g.hp         = 20;
    g.maxHp      = 20;
    g.isBoss     = true;
    g.speed      = 150;
    g.directionX = 1;
    g.directionY = 1;

    this.enemies.push(g);
    this.boss = g;

    this.time.addEvent({
      delay: 800,
      loop: true,
      callback: this.bossShoot,
      callbackScope: this
    });
  }

  // ── DISPARO JEFE ──────────────────────────────────────────────
  bossShoot() {
    if (!this.boss) return;

    const angle = Phaser.Math.Angle.Between(
      this.boss.x, this.boss.y,
      this.player.x, this.player.y
    );

    const speed = 300;
    const size  = 6;

    const g = this.add.graphics();
    g.lineStyle(1, 0xff0044, 1);
    g.fillStyle(0xff0044, 1);

    g.beginPath();
    g.moveTo(size, 0);
    g.lineTo(size / 2, size);
    g.lineTo(-size / 2, size);
    g.lineTo(-size, 0);
    g.lineTo(-size / 2, -size);
    g.lineTo(size / 2, -size);
    g.closePath();

    g.fillPath();
    g.strokePath();
    g.setBlendMode(Phaser.BlendModes.ADD);
    g.setPosition(this.boss.x, this.boss.y);

    g.vx = Math.cos(angle) * speed;
    g.vy = Math.sin(angle) * speed;

    this.enemyBullets.push(g);
  }

  createExplosion(x, y) {
    for (let i = 0; i < 20; i++) {
      const p     = this.add.circle(x, y, 2, 0x00ffff);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(50, 200);

      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        duration: 500,
        onComplete: () => p.destroy()
      });
    }
  }

  flashEnemy(e) {
    e.setAlpha(0.3);
    this.time.delayedCall(100, () => e.setAlpha(1));
  }

  checkDifficulty() {
    const newLevel = Math.floor(this.score / 100) + 1;

    if (newLevel > this.level) {
      this.level = newLevel;
      this.levelText.setText("Level: " + this.level);
      this.spawnBoss();
    }
  }

  updateBossBar() {
    if (!this.boss) return;

    const barWidth = 300;
    const x = this.scale.width / 2 - barWidth / 2;

    this.bossBarBg.clear();
    this.bossBarBg.fillStyle(0x222222);
    this.bossBarBg.fillRect(x, 20, barWidth, 20);

    const ratio = this.boss.hp / this.boss.maxHp;
    this.bossBar.clear();
    this.bossBar.fillStyle(0xff0000);
    this.bossBar.fillRect(x, 20, barWidth * ratio, 20);
  }

  clearBossBar() {
    this.bossBar.clear();
    this.bossBarBg.clear();
  }
}