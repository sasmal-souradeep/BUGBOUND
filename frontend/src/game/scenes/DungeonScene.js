import Phaser from 'phaser';
import audioManager from '../systems/audioManager.js';
import { MAX_HP } from '../config.js';
import { FLOOR_Y, WORLD_HEIGHT, getLevelConfig } from '../levels.js';
import {
  areLevelChallengesAttempted,
  getCategoryMeta,
  getChallengesForLevel,
} from '../systems/challengeManager.js';

const GRAVITY = 1120;
const MOVE_SPEED = 250;
const JUMP_VELOCITY = -495;
const COYOTE_TIME_MS = 115;
const JUMP_BUFFER_MS = 115;
const INVULNERABLE_MS = 1500;

export default class DungeonScene extends Phaser.Scene {
  constructor() {
    super('DungeonScene');
  }

  init() {
    this.callbacks = this.game.registry.get('callbacks') || {};
    this.allChallenges = this.game.registry.get('challenges') || [];
    this.attempts = { ...(this.game.registry.get('attempts') || {}) };
    this.currentLevel = Number(this.game.registry.get('currentLevel')) || 1;
    this.committedLevels = [...(this.game.registry.get('committedLevels') || [])];
    this.levelConfig = getLevelConfig(this.currentLevel);
    this.levelChallenges = getChallengesForLevel(this.allChallenges, this.currentLevel);

    this.inputLocked = Boolean(this.game.registry.get('inputLocked'));
    this.isPaused = Boolean(this.game.registry.get('isPaused'));
    this.isDead = false;
    const savedHp = Number(this.game.registry.get('hp'));
    this.hp = Number.isFinite(savedHp) && savedHp > 0 ? Math.min(MAX_HP, savedHp) : MAX_HP;
    this.invulnerableUntil = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.wasGrounded = false;
    this.lastStepAt = 0;
    // Initial checkpoint for this floor is the level's spawn point
    this.checkpoint = { ...this.levelConfig.spawn };
    this.checkpointedTerminals = new Set();
    this.commitCheckpointed = this.committedLevels.includes(this.currentLevel);
    this.nearbyTerminalId = null;
    this.nearCommitTerminal = false;
    this.terminals = {};
    this.checkpointSprites = [];
    this.movingPlatforms = [];
    this.enemies = [];
    this.portalTriggered = false;
    this.portalUnlocked = false;
    this.commitReady = false;
  }

  create() {
    const cfg = this.levelConfig;
    this.physics.world.setBounds(0, 0, cfg.worldWidth, WORLD_HEIGHT + 180);
    this.cameras.main.setBounds(0, 0, cfg.worldWidth, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor('#040712');

    this.buildBackground();
    this.buildAlcoves();
    this.buildLevelGeometry();
    this.buildHazards();
    this.buildCheckpoints();
    this.buildTerminals();
    this.buildCommitTerminal();
    this.buildExitPortal();
    this.buildEnemies();
    this.buildPlayer();
    this.buildAmbientEffects();
    this.bindControls();
    this.setupRegistryListeners();

    // Smooth camera following across the expanded dungeon (horizontal + vertical)
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(70, 35);

    this.syncWorldState(false);

    this.emitHealth();
    this.emitSector(`LVL ${cfg.level} · ${cfg.name}`);
  }

  buildBackground() {
    const cfg = this.levelConfig;

    const sky = this.add.graphics();
    sky.fillGradientStyle(cfg.skyTop, cfg.skyTop, cfg.skyBottom, 0x100824, 1);
    sky.fillRect(0, 0, 960, 540);
    sky.setScrollFactor(0);
    sky.setDepth(-30);

    // Distant neon ring
    const core = this.add.graphics();
    core.fillStyle(cfg.accentInt, 0.07);
    core.fillCircle(740, 140, 110);
    core.lineStyle(2, cfg.accentInt, 0.22);
    core.strokeCircle(740, 140, 92);
    core.lineStyle(1, cfg.hazardTint, 0.22);
    core.strokeCircle(740, 140, 68);
    core.setScrollFactor(0.04);
    core.setDepth(-28);

    // Parallax far skyline wide enough for huge dungeons
    const farCity = this.add.graphics();
    farCity.setScrollFactor(0.16);
    farCity.setDepth(-25);
    const farMaxX = Math.ceil(cfg.worldWidth * 0.2) + 1200;
    const farColors = [0x091129, 0x0d1532, 0x141132];
    for (let x = -40; x < farMaxX; x += 68) {
      const h = 140 + (((x + cfg.level * 53) * 37) % 210);
      const w = 42 + ((x * 13) % 28);
      const color = farColors[Math.abs(x + cfg.level) % farColors.length];
      farCity.fillStyle(color, 1);
      farCity.fillRect(x, WORLD_HEIGHT - h, w, h);
      for (let wy = WORLD_HEIGHT - h + 14; wy < FLOOR_Y; wy += 18) {
        if ((wy + x) % 3 === 0) {
          farCity.fillStyle(wy % 2 === 0 ? cfg.accentInt : cfg.hazardTint, 0.16);
          farCity.fillRect(x + 8, wy, w - 16, 3);
        }
      }
    }

    // Parallax server pillars wide enough for entire dungeon
    const midCity = this.add.graphics();
    midCity.setScrollFactor(0.36);
    midCity.setDepth(-20);
    const midMaxX = Math.ceil(cfg.worldWidth * 0.4) + 1200;
    for (let x = 20; x < midMaxX; x += 155) {
      const pillarH = 290 + (((x + cfg.level * 41) * 19) % 160);
      midCity.fillStyle(0x070d20, 0.92);
      midCity.fillRect(x, WORLD_HEIGHT - pillarH, 54, pillarH);
      midCity.lineStyle(1, 0x1e3a5f, 0.45);
      midCity.strokeRect(x, WORLD_HEIGHT - pillarH, 54, pillarH);
      for (let y = WORLD_HEIGHT - pillarH + 14; y < FLOOR_Y; y += 22) {
        const c = (x + y) % 5 === 0 ? 0xff3b5c : (x + y) % 2 === 0 ? cfg.accentInt : 0x22d3ee;
        midCity.fillStyle(c, 0.28);
        midCity.fillRect(x + 10, y, 8, 3);
        midCity.fillRect(x + 24, y, 18, 3);
      }
    }

    // World cyber grid
    const grid = this.add.graphics();
    grid.setScrollFactor(0.5);
    grid.setDepth(-15);
    grid.lineStyle(1, cfg.accentInt, 0.05);
    const gridMaxX = Math.ceil(cfg.worldWidth * 0.55) + 1000;
    for (let x = 0; x < gridMaxX; x += 64) {
      grid.lineBetween(x, 0, x, WORLD_HEIGHT);
    }
    for (let y = 0; y < WORLD_HEIGHT; y += 64) {
      grid.lineBetween(0, y, gridMaxX, y);
    }

    // Level & room neon wall signage
    cfg.signs.forEach((s) => {
      this.add
        .text(s.x, s.y, s.title, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '13px',
          color: cfg.accentHex,
        })
        .setAlpha(0.36)
        .setDepth(-10);
      this.add
        .text(s.x, s.y + 22, s.sub, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '11px',
          color: '#cbd5e1',
        })
        .setAlpha(0.42)
        .setDepth(-10);
    });

    this.corruptionOverlay = this.add
      .rectangle(480, 270, 960, 540, cfg.hazardTint, 0.03)
      .setScrollFactor(0)
      .setDepth(40);
  }

  buildAlcoves() {
    const cfg = this.levelConfig;
    const g = this.add.graphics();
    g.setDepth(-6);

    (cfg.alcoves || []).forEach((alc) => {
      g.fillStyle(0x050b1d, 0.72);
      g.fillRect(alc.x, alc.y, alc.w, alc.h);
      g.lineStyle(2, cfg.accentInt, 0.25);
      g.strokeRect(alc.x, alc.y, alc.w, alc.h);
      // Inner decorative frame
      g.lineStyle(1, 0x1e3a5f, 0.4);
      g.strokeRect(alc.x + 10, alc.y + 10, alc.w - 20, alc.h - 20);
      // Ceiling lamp bar
      g.fillStyle(cfg.accentInt, 0.45);
      g.fillRect(alc.x + 30, alc.y + 6, alc.w - 60, 3);

      this.add
        .text(alc.x + alc.w / 2, alc.y + 22, alc.label, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '9px',
          color: cfg.accentHex,
        })
        .setOrigin(0.5)
        .setAlpha(0.5)
        .setDepth(-5);
    });

    // Archway pillars framing room entrances/exits
    (cfg.rooms || []).forEach((room) => {
      g.fillStyle(0x0f1a33, 0.85);
      g.fillRect(room.startX + 4, FLOOR_Y - 190, 14, 190);
      g.fillStyle(cfg.accentInt, 0.3);
      g.fillRect(room.startX + 10, FLOOR_Y - 190, 2, 190);
    });
  }

  addSolidSpan(startX, endX, y = FLOOR_Y, texture = 'tile-floor') {
    for (let x = startX; x < endX; x += 32) {
      const tx = x + 16;
      const tile = this.solidPlatforms.create(tx, y + 16, texture);
      tile.refreshBody();
      if (y + 48 < WORLD_HEIGHT + 32) {
        this.add.image(tx, y + 48, 'tile-under').setDepth(-1);
        this.add.image(tx, y + 80, 'tile-under').setDepth(-1);
      }
    }
  }

  addFloatingPlatform(startX, y, count) {
    for (let i = 0; i < count; i++) {
      const tx = startX + i * 32 + 16;
      const tile = this.solidPlatforms.create(tx, y + 8, 'tile-platform');
      tile.refreshBody();
    }
  }

  buildLevelGeometry() {
    const cfg = this.levelConfig;
    this.solidPlatforms = this.physics.add.staticGroup();

    cfg.floorSpans.forEach((span) => {
      this.addSolidSpan(span.startX, span.endX, FLOOR_Y, 'tile-floor');
    });

    cfg.floatingPlatforms.forEach((plat) => {
      this.addFloatingPlatform(plat.x, plat.y, plat.count);
    });

    cfg.movingPlatforms.forEach((mpCfg) => {
      const bridge = this.physics.add.image(mpCfg.x, mpCfg.y, 'tile-moving');
      bridge.setImmovable(true);
      bridge.body.setAllowGravity(false);
      bridge.setDepth(2);
      this.movingPlatforms.push({
        sprite: bridge,
        minX: mpCfg.minX,
        maxX: mpCfg.maxX,
        speed: mpCfg.speed,
        dir: 1,
        prevX: mpCfg.x,
      });
    });

    if (cfg.level === 1) {
      this.add
        .text(90, FLOOR_Y - 34, '[A/D] MOVE   [SPACE] JUMP   [E] TERMINAL / COMMIT', {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          color: '#22d3ee',
        })
        .setAlpha(0.75)
        .setDepth(1);
    }
  }

  buildHazards() {
    const cfg = this.levelConfig;
    this.hazards = this.physics.add.staticGroup();

    cfg.pits.forEach((pit) => {
      for (let x = pit.startX; x < pit.endX; x += 32) {
        const s = this.hazards.create(x + 16, FLOOR_Y + 34, 'hazard-spike');
        s.setSize(26, 14);
        s.setOffset(3, 10);
        s.refreshBody();
        s.setDepth(3);
      }
    });
  }

  buildCheckpoints() {
    const cfg = this.levelConfig;
    cfg.checkpoints.forEach((loc) => {
      const sprite = this.add.image(loc.x, loc.y - 18, 'checkpoint-off').setDepth(2);
      this.checkpointSprites.push({ ...loc, sprite, activated: false });
    });
  }

  buildTerminals() {
    const cfg = this.levelConfig;

    this.levelChallenges.forEach((challenge, idx) => {
      const spot = cfg.terminals[idx] || {
        x: 500 + idx * 600,
        y: FLOOR_Y,
      };
      const meta = getCategoryMeta(challenge.category);

      const sprite = this.add
        .image(spot.x, spot.y - 26, 'terminal-corrupted')
        .setDepth(4);

      const halo = this.add
        .circle(spot.x, spot.y - 28, 34, meta.accentInt, 0.16)
        .setDepth(2);
      this.tweens.add({
        targets: halo,
        scale: { from: 0.9, to: 1.2 },
        alpha: { from: 0.08, to: 0.26 },
        duration: 1350,
        yoyo: true,
        repeat: -1,
      });

      const promptContainer = this.add
        .container(spot.x, spot.y - 76)
        .setDepth(20)
        .setVisible(false);
      const badgeBg = this.add
        .rectangle(0, 0, 146, 24, 0x050a1b, 0.94)
        .setStrokeStyle(2, meta.accentInt, 1);
      const badgeText = this.add
        .text(0, 0, `[E] ${meta.short} TERMINAL`, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e2e8f0',
        })
        .setOrigin(0.5);
      promptContainer.add([badgeBg, badgeText]);

      this.tweens.add({
        targets: promptContainer,
        y: spot.y - 82,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      const tag = this.add
        .text(spot.x, spot.y + 13, meta.label, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '8px',
          color: meta.accentHex,
        })
        .setOrigin(0.5)
        .setDepth(5);

      this.terminals[challenge.id] = {
        id: challenge.id,
        meta,
        x: spot.x,
        y: spot.y,
        sprite,
        halo,
        promptContainer,
        badgeBg,
        badgeText,
        tag,
      };
    });
  }

  buildCommitTerminal() {
    const spot = this.levelConfig.commitTerminal;
    this.commitX = spot.x;
    this.commitY = spot.y;

    this.commitSprite = this.add
      .image(spot.x, spot.y - 29, 'commit-locked')
      .setDepth(5);
    this.commitHalo = this.add
      .circle(spot.x, spot.y - 30, 38, 0x475569, 0.12)
      .setDepth(2);

    this.tweens.add({
      targets: this.commitHalo,
      scale: { from: 0.92, to: 1.24 },
      alpha: { from: 0.1, to: 0.3 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
    });

    this.commitLabel = this.add
      .text(spot.x, spot.y - 72, 'CLEAR NODES', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.commitPrompt = this.add
      .container(spot.x, spot.y - 90)
      .setDepth(22)
      .setVisible(false);
    const bg = this.add
      .rectangle(0, 0, 152, 24, 0x052e16, 0.95)
      .setStrokeStyle(2, 0x22f58f, 1);
    const text = this.add
      .text(0, 0, this.currentLevel === 10 ? '[E] LAST COMMIT' : '[E] PUSH COMMIT', {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#bbf7d0',
      })
      .setOrigin(0.5);
    this.commitPrompt.add([bg, text]);

    this.add
      .text(spot.x, spot.y + 13, 'GIT COMMIT', {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '8px',
        color: '#22f58f',
      })
      .setOrigin(0.5)
      .setDepth(5);
  }

  buildExitPortal() {
    const spot = this.levelConfig.portal;
    this.portalX = spot.x;
    this.portalY = spot.y;

    this.portalSprite = this.add
      .image(this.portalX, this.portalY - 42, 'portal-locked')
      .setDepth(3);
    this.portalHalo = this.add
      .circle(this.portalX, this.portalY - 42, 48, 0xff3b5c, 0.12)
      .setDepth(2);
    this.portalLabel = this.add
      .text(this.portalX, this.portalY - 98, 'PORTAL LOCKED', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '8px',
        color: '#ff3b5c',
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.tweens.add({
      targets: this.portalHalo,
      scale: { from: 0.9, to: 1.25 },
      alpha: { from: 0.08, to: 0.25 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
    });
  }

  buildEnemies() {
    const cfg = this.levelConfig;
    this.enemyGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    cfg.enemies.forEach((eCfg) => {
      const isHunter = eCfg.kind === 'hunter';
      const sprite = this.enemyGroup.create(
        eCfg.x,
        eCfg.y,
        isHunter ? 'enemy-hunter-0' : 'enemy-bug-0'
      );
      sprite.setDepth(8);
      sprite.body.setAllowGravity(false);
      sprite.body.setSize(20, 20);
      sprite.body.setOffset(4, 6);
      sprite.play(isHunter ? 'enemy-hunter-walk' : 'enemy-bug-walk');

      const alert = this.add
        .text(eCfg.x, eCfg.y - 24, '!', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '10px',
          color: '#fde047',
        })
        .setOrigin(0.5)
        .setDepth(12)
        .setVisible(false);

      this.enemies.push({
        sprite,
        alert,
        minX: eCfg.minX,
        maxX: eCfg.maxX,
        leashMinX: Math.max(40, eCfg.minX - 75),
        leashMaxX: Math.min(cfg.worldWidth - 40, eCfg.maxX + 75),
        speed: eCfg.speed,
        chaseRange: eCfg.chaseRange || 0,
        dir: Math.random() > 0.5 ? 1 : -1,
        isChasing: false,
      });
    });
  }

  buildPlayer() {
    this.player = this.physics.add.sprite(
      this.checkpoint.x,
      this.checkpoint.y,
      'player-idle-0'
    );
    this.player.setDepth(10);
    this.player.body.setGravityY(GRAVITY);
    this.player.body.setSize(14, 28);
    this.player.body.setOffset(5, 4);
    this.player.setCollideWorldBounds(true);
    this.player.play('hero-idle');

    this.physics.add.collider(this.player, this.solidPlatforms);
    this.movingPlatforms.forEach((mp) => {
      this.physics.add.collider(this.player, mp.sprite);
    });
    this.physics.add.overlap(this.player, this.hazards, () => this.onHitHazard(false));
    this.physics.add.overlap(this.player, this.enemyGroup, () => this.onHitHazard(true));

    this.dustEmitter = this.add.particles(0, 0, 'pixel-blue', {
      speed: { min: 20, max: 70 },
      angle: { min: 200, max: 340 },
      lifespan: 280,
      scale: { start: 0.9, end: 0 },
      emitting: false,
    });
    this.dustEmitter.setDepth(9);

    this.glitchBurst = this.add.particles(0, 0, 'pixel-red', {
      speed: { min: 70, max: 220 },
      angle: { min: 0, max: 360 },
      lifespan: 460,
      scale: { start: 1.3, end: 0 },
      emitting: false,
    });
    this.glitchBurst.setDepth(15);

    this.teleportBurst = this.add.particles(0, 0, 'pixel-blue', {
      speed: { min: 60, max: 190 },
      angle: { min: 0, max: 360 },
      lifespan: 420,
      scale: { start: 1.2, end: 0 },
      emitting: false,
    });
    this.teleportBurst.setDepth(15);

    this.healBurst = this.add.particles(0, 0, 'pixel-green', {
      speed: { min: 40, max: 160 },
      angle: { min: 210, max: 330 },
      lifespan: 580,
      scale: { start: 1.3, end: 0 },
      emitting: false,
    });
    this.healBurst.setDepth(15);
  }

  buildAmbientEffects() {
    this.rainEmitter = this.add.particles(0, 0, 'pixel-blue', {
      x: { min: 0, max: 960 },
      y: -10,
      speedY: { min: 90, max: 170 },
      alpha: { start: 0.22, end: 0 },
      scale: { start: 0.6, end: 0.3 },
      lifespan: 3400,
      frequency: 115,
      quantity: 1,
    });
    this.rainEmitter.setScrollFactor(0);
    this.rainEmitter.setDepth(-5);
  }

  showFloatingText(x, y, text, color = '#22f58f') {
    const label = this.add
      .text(x, y, text, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '8px',
        color,
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 1100,
      ease: 'Sine.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  saveCheckpoint(x, y, labelText = 'CHECKPOINT SAVED') {
    this.checkpoint = { x, y };
    this.healBurst.emitParticleAt(x, y, 12);
    audioManager.playCheckpoint();
    this.showFloatingText(x, y - 38, labelText, '#22f58f');
  }

  bindControls() {
    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      e: Phaser.Input.Keyboard.KeyCodes.E,
    });

    this.game.events.on('blur', () => {
      this.input?.keyboard?.resetKeys();
    });
  }

  setupRegistryListeners() {
    const onAttemptsChange = (_, value) => {
      this.attempts = { ...(value || {}) };
      this.syncWorldState(true);
    };

    const onCommittedChange = (_, value) => {
      this.committedLevels = [...(value || [])];
      this.syncWorldState(true);
    };

    const onLevelChange = (_, value) => {
      const nextLevel = Number(value) || 1;
      if (nextLevel !== this.currentLevel) {
        this.scene.restart();
      }
    };

    const onInputLockChange = (_, locked) => {
      this.inputLocked = Boolean(locked);
      if (this.inputLocked && this.player?.body) {
        this.player.setVelocityX(0);
        this.input.keyboard.resetKeys();
      }
    };

    const onPausedChange = (_, paused) => {
      this.isPaused = Boolean(paused);
      if (this.isPaused) {
        this.physics.world.pause();
        this.input.keyboard.resetKeys();
      } else {
        this.physics.world.resume();
      }
    };

    const onRebootTrigger = () => {
      this.rebootAtCheckpoint();
    };

    this.registry.events.on('changedata-attempts', onAttemptsChange);
    this.registry.events.on('changedata-committedLevels', onCommittedChange);
    this.registry.events.on('changedata-currentLevel', onLevelChange);
    this.registry.events.on('changedata-inputLocked', onInputLockChange);
    this.registry.events.on('changedata-isPaused', onPausedChange);
    this.registry.events.on('changedata-rebootCounter', onRebootTrigger);

    this.events.once('shutdown', () => {
      this.registry.events.off('changedata-attempts', onAttemptsChange);
      this.registry.events.off('changedata-committedLevels', onCommittedChange);
      this.registry.events.off('changedata-currentLevel', onLevelChange);
      this.registry.events.off('changedata-inputLocked', onInputLockChange);
      this.registry.events.off('changedata-isPaused', onPausedChange);
      this.registry.events.off('changedata-rebootCounter', onRebootTrigger);
    });
  }

  syncWorldState(withEffects = false) {
    this.levelChallenges.forEach((challenge) => {
      const term = this.terminals[challenge.id];
      if (!term) return;
      const attempt = this.attempts[challenge.id];
      if (attempt) {
        const isCorrect = Boolean(attempt.correct);
        term.sprite.setTexture(isCorrect ? 'terminal-solved' : 'terminal-patched');
        term.halo.setFillStyle(isCorrect ? 0x22f58f : 0xfbbf24, 0.24);
        term.badgeText.setText(isCorrect ? '[E] LOG (OK)' : '[E] LOG');
        term.badgeBg.setStrokeStyle(2, isCorrect ? 0x22f58f : 0xfbbf24, 1);

        // Whenever the player fixes/attempts a terminal, update the active checkpoint to that spot
        if (withEffects && !this.checkpointedTerminals.has(challenge.id)) {
          this.checkpointedTerminals.add(challenge.id);
          this.saveCheckpoint(term.x, term.y - 42, 'CHECKPOINT SAVED');
        } else if (!withEffects) {
          this.checkpointedTerminals.add(challenge.id);
        }
      } else {
        term.sprite.setTexture('terminal-corrupted');
        term.halo.setFillStyle(term.meta.accentInt, 0.16);
        term.badgeText.setText(`[E] ${term.meta.short} TERMINAL`);
        term.badgeBg.setStrokeStyle(2, term.meta.accentInt, 1);
      }
    });

    const levelCleared = areLevelChallengesAttempted(
      this.allChallenges,
      this.currentLevel,
      this.attempts
    );
    const levelCommitted = this.committedLevels.includes(this.currentLevel);

    this.commitReady = levelCleared && !levelCommitted;

    if (levelCommitted) {
      this.commitSprite.setTexture('commit-pushed');
      this.commitHalo.setFillStyle(0x22d3ee, 0.26);
      this.commitLabel.setText('PUSHED!').setColor('#22d3ee');

      // Update checkpoint when the player commits on this level
      if (withEffects && !this.commitCheckpointed) {
        this.commitCheckpointed = true;
        this.saveCheckpoint(this.commitX, this.commitY - 42, 'COMMIT CHECKPOINT');
      }

      if (!this.portalUnlocked) {
        this.unlockPortal(withEffects);
      }
    } else if (levelCleared) {
      this.commitSprite.setTexture('commit-ready');
      this.commitHalo.setFillStyle(0x22f58f, 0.3);
      this.commitLabel.setText('READY TO PUSH').setColor('#22f58f');
      if (withEffects) {
        this.healBurst.emitParticleAt(this.commitX, this.commitY - 30, 14);
      }
    } else {
      this.commitSprite.setTexture('commit-locked');
      this.commitHalo.setFillStyle(0x475569, 0.12);
      this.commitLabel.setText('CLEAR NODES').setColor('#94a3b8');
    }
  }

  unlockPortal(withEffects = false) {
    this.portalUnlocked = true;
    this.portalSprite.setTexture('portal-active');
    this.portalHalo.setFillStyle(0x22f58f, 0.32);
    this.portalLabel
      .setText(this.currentLevel >= 10 ? 'FINISH CORE →' : `LVL ${this.currentLevel + 1} →`)
      .setColor('#22f58f');
    this.corruptionOverlay.setFillStyle(0x22f58f, 0.04);

    if (withEffects) {
      audioManager.playGateOpen();
      this.cameras.main.flash(360, 34, 245, 143, false);
      this.healBurst.emitParticleAt(this.portalX, this.portalY - 40, 28);
    }
  }

  /**
   * Immediately deduct 1 life (out of 3).
   * If lives remain (> 0): instant teleport back to the last checkpoint with glitch flash,
   * teleport particles, SFX, and 1.5 seconds of invulnerability frames.
   * If lives hit 0: trigger Game Over immediately.
   */
  onHitHazard(fromEnemy = false) {
    if (this.isDead || this.inputLocked || this.isPaused) return;
    const now = this.time.now;
    if (now < this.invulnerableUntil) return;

    this.invulnerableUntil = now + INVULNERABLE_MS;
    this.hp = Math.max(0, this.hp - 1);
    this.game.registry.set('hp', this.hp);

    // Burst at impact site
    this.glitchBurst.emitParticleAt(this.player.x, this.player.y, 24);
    this.cameras.main.shake(200, 0.015);
    this.cameras.main.flash(180, 255, 59, 92, false);
    this.emitHealth();

    if (this.hp <= 0) {
      this.isDead = true;
      this.player.setVelocity(0, 0);
      this.player.setTint(0xff3b5c);
      audioManager.playGameOver();
      if (this.callbacks?.onGameOver) {
        this.callbacks.onGameOver();
      }
      return;
    }

    // Play glitch teleport SFX & immediately warp back to last checkpoint
    if (fromEnemy) {
      audioManager.playTeleportGlitch();
    } else {
      audioManager.playDamage();
    }

    this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
    this.player.setVelocity(0, 0);
    this.teleportBurst.emitParticleAt(this.checkpoint.x, this.checkpoint.y, 22);
    this.cameras.main.flash(140, 34, 211, 238, false);
    this.showFloatingText(
      this.checkpoint.x,
      this.checkpoint.y - 36,
      fromEnemy ? 'GLITCH WARP!' : '-1 LIFE',
      '#22d3ee'
    );

    // ~1.5s invulnerability flicker so player can't be hit immediately on spawn
    this.tweens.killTweensOf(this.player);
    this.player.setTint(0x22d3ee);
    this.tweens.add({
      targets: this.player,
      alpha: { from: 0.25, to: 1 },
      duration: 115,
      repeat: 12,
      yoyo: true,
      onComplete: () => {
        this.player.setAlpha(1);
        this.player.clearTint();
      },
    });
  }

  rebootAtCheckpoint() {
    this.isDead = false;
    this.hp = MAX_HP;
    this.game.registry.set('hp', this.hp);
    this.invulnerableUntil = this.time.now + INVULNERABLE_MS;
    this.player.clearTint();
    this.player.setAlpha(1);
    this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
    this.player.setVelocity(0, 0);
    this.teleportBurst.emitParticleAt(this.checkpoint.x, this.checkpoint.y, 20);
    this.emitHealth();
  }

  emitHealth() {
    if (this.callbacks?.onHealthChange) {
      this.callbacks.onHealthChange(this.hp, MAX_HP);
    }
  }

  emitSector(sector) {
    if (this.callbacks?.onSectorChange) {
      this.callbacks.onSectorChange(sector);
    }
  }

  updateEnemies(dt) {
    if (this.inputLocked || this.isPaused) {
      return;
    }

    this.enemies.forEach((enemy) => {
      const distX = this.player.x - enemy.sprite.x;
      const distY = Math.abs(this.player.y - enemy.sprite.y);
      const canChase =
        enemy.chaseRange > 0 && Math.abs(distX) <= enemy.chaseRange && distY <= 120;

      enemy.isChasing = canChase;
      enemy.alert.setVisible(canChase);

      let moveDir = enemy.dir;
      let moveSpeed = enemy.speed;

      if (canChase) {
        moveDir = distX >= 0 ? 1 : -1;
        moveSpeed = enemy.speed * 1.22;
      }

      const nextX = enemy.sprite.x + moveDir * moveSpeed * dt;
      const minBound = canChase ? enemy.leashMinX : enemy.minX;
      const maxBound = canChase ? enemy.leashMaxX : enemy.maxX;

      if (nextX <= minBound) {
        enemy.sprite.x = minBound;
        enemy.dir = 1;
      } else if (nextX >= maxBound) {
        enemy.sprite.x = maxBound;
        enemy.dir = -1;
      } else {
        enemy.sprite.x = nextX;
        if (!canChase) {
          enemy.dir = moveDir;
        }
      }

      enemy.sprite.setFlipX(moveDir < 0);
      enemy.alert.setPosition(enemy.sprite.x, enemy.sprite.y - 24);
    });
  }

  update(time, delta) {
    if (this.isPaused || this.isDead) return;

    const dt = delta / 1000;

    // Moving data bridges
    this.movingPlatforms.forEach((mp) => {
      mp.prevX = mp.sprite.x;
      mp.sprite.x += mp.dir * mp.speed * dt;
      if (mp.sprite.x >= mp.maxX) {
        mp.sprite.x = mp.maxX;
        mp.dir = -1;
      } else if (mp.sprite.x <= mp.minX) {
        mp.sprite.x = mp.minX;
        mp.dir = 1;
      }
      const pb = this.player.body;
      const mb = mp.sprite.body;
      const onTop =
        Math.abs(pb.bottom - mb.top) <= 8 &&
        pb.right > mb.left + 2 &&
        pb.left < mb.right - 2;
      if (onTop) {
        this.player.x += mp.sprite.x - mp.prevX;
      }
    });

    this.updateEnemies(dt);

    // Checkpoints beacons along corridors
    this.checkpointSprites.forEach((cp) => {
      if (!cp.activated && Math.abs(this.player.x - cp.x) < 42) {
        cp.activated = true;
        cp.sprite.setTexture('checkpoint-on');
        this.saveCheckpoint(cp.x, cp.y - 42, 'CHECKPOINT SAVED');
      }
    });

    // Fall into void check
    if (this.player.y > WORLD_HEIGHT + 80) {
      this.onHitHazard(false);
      return;
    }

    this.updateProximity();

    // Exit portal check (only active AFTER level commit!)
    if (this.portalUnlocked && !this.portalTriggered && !this.inputLocked) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.portalX,
        this.portalY - 36
      );
      if (dist < 48) {
        this.portalTriggered = true;
        this.player.setVelocityX(0);
        if (this.callbacks?.onPortalEnter) {
          this.callbacks.onPortalEnter();
        }
        return;
      }
    }

    if (this.inputLocked) {
      this.player.setVelocityX(0);
      if (this.player.anims.currentAnim?.key !== 'hero-idle') {
        this.player.play('hero-idle', true);
      }
      return;
    }

    // Horizontal movement
    const left = this.keys.left.isDown || this.keys.a.isDown;
    const right = this.keys.right.isDown || this.keys.d.isDown;
    let vx = 0;
    if (left && !right) {
      vx = -MOVE_SPEED;
      this.player.setFlipX(true);
    } else if (right && !left) {
      vx = MOVE_SPEED;
      this.player.setFlipX(false);
    }
    this.player.setVelocityX(vx);

    // Coyote time + jump buffer
    const grounded = this.player.body.blocked.down || this.player.body.touching.down;
    if (grounded) {
      if (!this.wasGrounded) {
        audioManager.playLand();
        this.dustEmitter.emitParticleAt(this.player.x, this.player.body.bottom - 2, 5);
      }
      this.coyoteTimer = COYOTE_TIME_MS;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }
    this.wasGrounded = grounded;

    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w);

    if (jumpJustPressed) {
      this.jumpBufferTimer = JUMP_BUFFER_MS;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.player.setVelocityY(JUMP_VELOCITY);
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      audioManager.playJump();
      this.dustEmitter.emitParticleAt(this.player.x, this.player.body.bottom - 2, 6);
    }

    // Animations
    if (!grounded) {
      this.player.stop();
      this.player.setTexture(this.player.body.velocity.y < 0 ? 'player-jump' : 'player-fall');
    } else if (Math.abs(vx) > 10) {
      if (this.player.anims.currentAnim?.key !== 'hero-run') {
        this.player.play('hero-run', true);
      }
      if (time - this.lastStepAt > 260) {
        this.lastStepAt = time;
        audioManager.playStep();
      }
    } else if (this.player.anims.currentAnim?.key !== 'hero-idle') {
      this.player.play('hero-idle', true);
    }

    // Interact with Git Commit Terminal or Challenge Terminal
    if (Phaser.Input.Keyboard.JustDown(this.keys.e)) {
      if (this.nearCommitTerminal && this.commitReady) {
        if (this.callbacks?.onCommitLevel) {
          this.callbacks.onCommitLevel();
        }
      } else if (this.nearbyTerminalId) {
        audioManager.playTerminalOpen();
        if (this.callbacks?.onOpenTerminal) {
          this.callbacks.onOpenTerminal(this.nearbyTerminalId);
        }
      }
    }
  }

  updateProximity() {
    let closestId = null;
    let closestDist = 74;

    this.levelChallenges.forEach((challenge) => {
      const term = this.terminals[challenge.id];
      if (!term) return;
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        term.x,
        term.y - 24
      );
      if (dist < closestDist) {
        closestDist = dist;
        closestId = challenge.id;
      }
      term.promptContainer.setVisible(dist < 74 && !this.inputLocked);
    });

    const commitDist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.commitX,
      this.commitY - 26
    );
    const nearCommit = commitDist < 80 && this.commitReady && !this.inputLocked;
    this.nearCommitTerminal = nearCommit;
    this.commitPrompt.setVisible(nearCommit);

    const emittedId = nearCommit ? null : closestId;
    if (emittedId !== this.nearbyTerminalId) {
      this.nearbyTerminalId = emittedId;
      if (this.callbacks?.onNearbyTerminalChange) {
        this.callbacks.onNearbyTerminalChange(emittedId);
      }
    }
  }
}
