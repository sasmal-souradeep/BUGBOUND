import Phaser from 'phaser';
import audioManager from '../systems/audioManager.js';
import {
  CHALLENGE_META,
  CHALLENGE_ORDER,
  areAllChallengesAttempted,
} from '../systems/challengeManager.js';

const WORLD_WIDTH = 2780;
const WORLD_HEIGHT = 540;
const FLOOR_Y = 476;
const GRAVITY = 1120;
const MOVE_SPEED = 245;
const JUMP_VELOCITY = -490;
const COYOTE_TIME_MS = 115;
const JUMP_BUFFER_MS = 115;
const MAX_HP = 3;

export default class DungeonScene extends Phaser.Scene {
  constructor() {
    super('DungeonScene');
  }

  init() {
    this.callbacks = this.game.registry.get('callbacks') || {};
    this.attempts = { ...(this.game.registry.get('attempts') || {}) };
    this.inputLocked = Boolean(this.game.registry.get('inputLocked'));
    this.isPaused = false;
    this.isDead = false;
    this.hp = MAX_HP;
    this.invulnerableUntil = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.wasGrounded = false;
    this.lastStepAt = 0;
    this.checkpoint = { x: 120, y: FLOOR_Y - 40 };
    this.nearbyTerminalId = null;
    this.gates = {};
    this.terminals = {};
    this.checkpointSprites = [];
    this.movingPlatforms = [];
    this.glitchTexts = [];
    this.rainColumns = [];
    this.portalTriggered = false;
    this.currentSector = 'SECTOR 01';
    this.worldRestored = false;
    this.lastMovingX = 0;
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 160);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor('#040712');

    this.buildBackground();
    this.buildLevelGeometry();
    this.buildHazards();
    this.buildCheckpoints();
    this.buildTerminalsAndGates();
    this.buildExitPortal();
    this.buildPlayer();
    this.buildAmbientEffects();
    this.bindControls();
    this.setupRegistryListeners();

    // Follow player smoothly
    this.cameras.main.startFollow(this.player, true, 0.1, 0.08);
    this.cameras.main.setDeadzone(80, 40);

    // Sync initial state from registry (in case challenges were already attempted)
    this.syncWorldWithAttempts();

    // Notify React of initial HP & sector
    this.emitHealth();
    this.emitSector('SECTOR 01');
  }

  buildBackground() {
    // Deep cyber gradient sky
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x030510, 0x030510, 0x091330, 0x160a2e, 1);
    sky.fillRect(0, 0, 960, 540);
    sky.setScrollFactor(0);
    sky.setDepth(-30);

    // Distant neon moon / core ring
    const core = this.add.graphics();
    core.fillStyle(0x22d3ee, 0.06);
    core.fillCircle(740, 140, 110);
    core.lineStyle(2, 0x22d3ee, 0.18);
    core.strokeCircle(740, 140, 92);
    core.lineStyle(1, 0xa855f7, 0.25);
    core.strokeCircle(740, 140, 68);
    core.setScrollFactor(0.05);
    core.setDepth(-28);

    // Parallax far skyline / server megastructures
    const farCity = this.add.graphics();
    farCity.setScrollFactor(0.18);
    farCity.setDepth(-25);
    const farColors = [0x091129, 0x0c1633, 0x111235];
    for (let x = -40; x < 1600; x += 68) {
      const h = 110 + ((x * 37) % 190);
      const w = 42 + ((x * 13) % 28);
      const color = farColors[Math.abs(x) % farColors.length];
      farCity.fillStyle(color, 1);
      farCity.fillRect(x, 540 - h, w, h);
      // Glowing server window strips
      for (let wy = 540 - h + 12; wy < 470; wy += 18) {
        if ((wy + x) % 3 === 0) {
          farCity.fillStyle(wy % 2 === 0 ? 0x22d3ee : 0xa855f7, 0.18);
          farCity.fillRect(x + 8, wy, w - 16, 3);
        }
      }
    }

    // Parallax mid-ground server racks & hanging cables
    const midCity = this.add.graphics();
    midCity.setScrollFactor(0.4);
    midCity.setDepth(-20);
    for (let x = 20; x < 2100; x += 150) {
      const pillarH = 260 + ((x * 19) % 140);
      midCity.fillStyle(0x070d20, 0.95);
      midCity.fillRect(x, 540 - pillarH, 52, pillarH);
      midCity.lineStyle(1, 0x1e3a5f, 0.45);
      midCity.strokeRect(x, 540 - pillarH, 52, pillarH);
      // Blinking accent strips
      for (let y = 540 - pillarH + 14; y < 480; y += 22) {
        const c = (x + y) % 5 === 0 ? 0xff3b5c : (x + y) % 2 === 0 ? 0x22f58f : 0x22d3ee;
        midCity.fillStyle(c, 0.32);
        midCity.fillRect(x + 10, y, 8, 3);
        midCity.fillRect(x + 24, y, 18, 3);
      }
    }

    // Faint horizon grid
    const grid = this.add.graphics();
    grid.setScrollFactor(0.5);
    grid.setDepth(-15);
    grid.lineStyle(1, 0x22d3ee, 0.05);
    for (let x = 0; x < WORLD_WIDTH; x += 64) {
      grid.lineBetween(x, 0, x, WORLD_HEIGHT);
    }
    for (let y = 0; y < WORLD_HEIGHT; y += 64) {
      grid.lineBetween(0, y, WORLD_WIDTH, y);
    }

    // World sector neon wall signs
    const signs = [
      { x: 140, y: 260, title: 'BOOT // 00', sub: 'RESTORE THE LAST COMMIT', color: '#22f58f' },
      { x: 640, y: 225, title: 'SECTOR 01', sub: 'SYNTAX GATE', color: '#22d3ee' },
      { x: 1240, y: 215, title: 'SECTOR 02', sub: 'LOGIC MAZE', color: '#a855f7' },
      { x: 2110, y: 205, title: 'SECTOR 03', sub: 'RUNTIME CORE', color: '#ff3b5c' },
    ];
    signs.forEach((s) => {
      this.add
        .text(s.x, s.y, s.title, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '14px',
          color: s.color,
        })
        .setAlpha(0.32)
        .setDepth(-10);
      this.add
        .text(s.x, s.y + 24, s.sub, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '11px',
          color: '#94a3b8',
        })
        .setAlpha(0.4)
        .setDepth(-10);
    });

    // World ambient tint overlay (subtle red corruption until all 3 solved)
    this.corruptionOverlay = this.add
      .rectangle(480, 270, 960, 540, 0xff2244, 0.04)
      .setScrollFactor(0)
      .setDepth(40);
  }

  addSolidRow(startX, y, count, texture = 'tile-floor', fillBelow = true) {
    for (let i = 0; i < count; i++) {
      const tx = startX + i * 32 + 16;
      const tile = this.solidPlatforms.create(tx, y + 16, texture);
      tile.refreshBody();
      if (fillBelow && y + 32 < WORLD_HEIGHT) {
        const sub = this.add.image(tx, y + 48, 'tile-under').setDepth(-1);
        sub.setDisplaySize(32, 32);
        if (y + 64 < WORLD_HEIGHT) {
          this.add.image(tx, y + 80, 'tile-under').setDepth(-1);
        }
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
    this.solidPlatforms = this.physics.add.staticGroup();

    // Sector 0 & 1 main floors
    this.addSolidRow(0, FLOOR_Y, 16); // x: 0 .. 512
    // Gap with glitch pit at 512..608 (width = 96, easy jump!)
    this.addFloatingPlatform(528, 434, 2); // safety stepping stone
    this.addSolidRow(608, FLOOR_Y, 14); // x: 608 .. 1056

    // Step up to Terminal 1 deck
    this.addFloatingPlatform(648, 436, 3); // x: 648..744
    this.addSolidRow(768, 396, 7); // x: 768..992 (Terminal 1 sits at 850, 396)
    // Solid bridge under Terminal 1 deck (prevents bypassing Gate 1 underneath)
    for (let x = 768; x < 992; x += 32) {
      const sub1 = this.solidPlatforms.create(x + 16, 444, 'tile-under');
      sub1.refreshBody();
      sub1.setDepth(-1);
      const sub2 = this.solidPlatforms.create(x + 16, 476, 'tile-under');
      sub2.refreshBody();
      sub2.setDepth(-1);
    }

    // Sector 2: Logic Maze
    this.addSolidRow(992, FLOOR_Y, 6); // x: 992 .. 1184 (checkpoint at 1045)
    // Glitch zone below 1184..1664
    this.addSolidRow(1184, FLOOR_Y + 12, 15, 'tile-under', true);

    this.addFloatingPlatform(1152, 420, 4); // x: 1152..1280
    this.addFloatingPlatform(1344, 368, 5); // x: 1344..1504

    // Moving horizontal data bridge between 1516..1650
    const bridge = this.physics.add.image(1580, 386, 'tile-moving');
    bridge.setImmovable(true);
    bridge.body.setAllowGravity(false);
    bridge.setDepth(2);
    this.movingPlatforms.push({
      sprite: bridge,
      minX: 1554,
      maxX: 1620,
      speed: 55,
      dir: 1,
      prevX: 1580,
    });

    // Terminal 2 deck
    this.addSolidRow(1664, 360, 7); // x: 1664..1888 (Terminal 2 at 1740, 360)
    for (let x = 1664; x < 1888; x += 32) {
      const sub1 = this.solidPlatforms.create(x + 16, 408, 'tile-under');
      sub1.refreshBody();
      sub1.setDepth(-1);
      const sub2 = this.solidPlatforms.create(x + 16, 440, 'tile-under');
      sub2.refreshBody();
      sub2.setDepth(-1);
      const sub3 = this.solidPlatforms.create(x + 16, 472, 'tile-under');
      sub3.refreshBody();
      sub3.setDepth(-1);
    }

    // Sector 3: Runtime Core
    this.addSolidRow(1888, FLOOR_Y, 5); // x: 1888..2048 (checkpoint at 1945)
    // Glitch hazard floor below 2048..2352
    this.addSolidRow(2048, FLOOR_Y + 12, 10, 'tile-under', true);

    this.addFloatingPlatform(2016, 420, 4); // x: 2016..2144
    this.addFloatingPlatform(2192, 376, 4); // x: 2192..2320

    // Core Deck (Terminal 3 at 2470, Exit Portal at 2628)
    this.addSolidRow(2352, 340, 13); // x: 2352..2768
    for (let x = 2352; x < 2768; x += 32) {
      for (let y = 388; y < 520; y += 32) {
        if (x === 2352) {
          const wall = this.solidPlatforms.create(x + 16, y + 16, 'tile-under');
          wall.refreshBody();
          wall.setDepth(-1);
        } else {
          this.add.image(x + 16, y + 16, 'tile-under').setDepth(-1);
        }
      }
    }

    // Subtle neon guide arrows painted on world floor
    const hints = [
      { x: 240, y: 446, text: '[D / →] MOVE   [SPACE] JUMP' },
      { x: 790, y: 318, text: 'PRESS [E]' },
      { x: 1682, y: 282, text: 'PRESS [E]' },
      { x: 2412, y: 262, text: 'PRESS [E]' },
    ];
    hints.forEach((h) => {
      this.add
        .text(h.x, h.y, h.text, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          color: '#22d3ee',
        })
        .setAlpha(0.65)
        .setDepth(1);
    });
  }

  buildHazards() {
    this.hazards = this.physics.add.staticGroup();

    const addSpikeStrip = (startX, y, count) => {
      for (let i = 0; i < count; i++) {
        const s = this.hazards.create(startX + i * 32 + 16, y - 10, 'hazard-spike');
        s.setSize(26, 14);
        s.setOffset(3, 10);
        s.refreshBody();
        s.setDepth(3);
      }
    };

    // Sector 1 small pit hazard
    addSpikeStrip(512, FLOOR_Y + 38, 3);
    // Sector 2 logic maze floor hazard
    addSpikeStrip(1184, FLOOR_Y + 14, 15);
    // Sector 3 runtime core floor hazard
    addSpikeStrip(2048, FLOOR_Y + 14, 10);
  }

  buildCheckpoints() {
    const locs = [
      { x: 1050, y: FLOOR_Y, id: 'cp-1' },
      { x: 1945, y: FLOOR_Y, id: 'cp-2' },
    ];
    locs.forEach((loc) => {
      const sprite = this.add.image(loc.x, loc.y - 18, 'checkpoint-off').setDepth(2);
      this.checkpointSprites.push({ ...loc, sprite, activated: false });
    });
  }

  buildTerminalsAndGates() {
    CHALLENGE_ORDER.forEach((id, idx) => {
      const meta = CHALLENGE_META[id];
      const sprite = this.add
        .image(meta.terminalX, meta.terminalY - 26, 'terminal-corrupted')
        .setDepth(4);

      // Soft pulsing halo behind terminal
      const halo = this.add
        .circle(meta.terminalX, meta.terminalY - 28, 34, meta.accentInt, 0.14)
        .setDepth(2);
      this.tweens.add({
        targets: halo,
        scale: { from: 0.9, to: 1.2 },
        alpha: { from: 0.08, to: 0.24 },
        duration: 1400,
        yoyo: true,
        repeat: -1,
      });

      // Floating prompt badge above terminal (visible when nearby)
      const promptContainer = this.add
        .container(meta.terminalX, meta.terminalY - 76)
        .setDepth(20)
        .setVisible(false);
      const badgeBg = this.add
        .rectangle(0, 0, 134, 24, 0x050a1b, 0.92)
        .setStrokeStyle(2, meta.accentInt, 1);
      const badgeText = this.add
        .text(0, 0, '[E] DEBUG NODE', {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e2e8f0',
        })
        .setOrigin(0.5);
      promptContainer.add([badgeBg, badgeText]);

      this.tweens.add({
        targets: promptContainer,
        y: meta.terminalY - 82,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      // Static label beneath terminal
      const tag = this.add
        .text(meta.terminalX, meta.terminalY + 14, `0${idx + 1} · ${id.toUpperCase()}`, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '9px',
          color: meta.accentHex,
        })
        .setOrigin(0.5)
        .setDepth(5);

      this.terminals[id] = {
        id,
        meta,
        sprite,
        halo,
        promptContainer,
        badgeBg,
        badgeText,
        tag,
      };
    });

    // Laser firewall gates after Terminal 1 and Terminal 2 (unlock once attempted)
    this.gateGroup = this.physics.add.staticGroup();

    const makeGate = (challengeId, x, bottomY) => {
      // Visual emitter pylon cap above gate
      this.add
        .rectangle(x, bottomY - 128, 22, 10, 0x1e293b)
        .setStrokeStyle(1, 0x475569)
        .setDepth(7);
      const beam = this.gateGroup.create(x, bottomY - 64, 'gate-beam');
      beam.refreshBody();
      beam.setDepth(6);
      const label = this.add
        .text(x, bottomY - 144, 'LOCKED', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '7px',
          color: '#ff3b5c',
        })
        .setOrigin(0.5)
        .setDepth(7);
      this.gates[challengeId] = { beam, label, open: false };
    };

    makeGate('syntax-01', 964, 396);
    makeGate('logic-01', 1860, 360);
  }

  buildExitPortal() {
    this.portalX = 2640;
    this.portalY = 340;
    this.portalSprite = this.add
      .image(this.portalX, this.portalY - 42, 'portal-locked')
      .setDepth(3);
    this.portalHalo = this.add
      .circle(this.portalX, this.portalY - 42, 48, 0xff3b5c, 0.1)
      .setDepth(2);
    this.portalLabel = this.add
      .text(this.portalX, this.portalY - 96, 'CORE LOCKED', {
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

  buildPlayer() {
    this.player = this.physics.add.sprite(this.checkpoint.x, this.checkpoint.y, 'player-idle-0');
    this.player.setDepth(10);
    this.player.body.setGravityY(GRAVITY);
    this.player.body.setSize(14, 28);
    this.player.body.setOffset(5, 4);
    this.player.setCollideWorldBounds(true);
    this.player.play('hero-idle');

    // Collisions
    this.physics.add.collider(this.player, this.solidPlatforms);
    this.physics.add.collider(this.player, this.gateGroup);
    this.movingPlatforms.forEach((mp) => {
      this.physics.add.collider(this.player, mp.sprite);
    });
    this.physics.add.overlap(this.player, this.hazards, () => this.onHitHazard());

    // Particle emitters
    this.dustEmitter = this.add.particles(0, 0, 'pixel-blue', {
      speed: { min: 20, max: 70 },
      angle: { min: 200, max: 340 },
      lifespan: 280,
      scale: { start: 0.9, end: 0 },
      emitting: false,
    });
    this.dustEmitter.setDepth(9);

    this.glitchBurst = this.add.particles(0, 0, 'pixel-red', {
      speed: { min: 60, max: 200 },
      angle: { min: 0, max: 360 },
      lifespan: 450,
      scale: { start: 1.2, end: 0 },
      emitting: false,
    });
    this.glitchBurst.setDepth(15);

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
    // Digital rain particles across the viewport
    this.rainEmitter = this.add.particles(0, 0, 'pixel-blue', {
      x: { min: 0, max: 960 },
      y: -10,
      speedY: { min: 90, max: 170 },
      alpha: { start: 0.25, end: 0 },
      scale: { start: 0.6, end: 0.3 },
      lifespan: 3400,
      frequency: 110,
      quantity: 1,
    });
    this.rainEmitter.setScrollFactor(0);
    this.rainEmitter.setDepth(-5);

    // Floating corrupted code snippets in the dungeon
    const snippets = [
      { x: 420, y: 150, text: 'ERR_SYNTAX', color: '#ff3b5c' },
      { x: 910, y: 190, text: 'unexpected EOF', color: '#22d3ee' },
      { x: 1380, y: 170, text: 'if (true == false)', color: '#a855f7' },
      { x: 1780, y: 150, text: '0xDEADBEEF', color: '#ff3b5c' },
      { x: 2220, y: 165, text: 'TypeError: null', color: '#ff3b5c' },
    ];
    snippets.forEach((s, idx) => {
      const t = this.add
        .text(s.x, s.y, s.text, {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          color: s.color,
        })
        .setAlpha(0.24)
        .setDepth(-4);
      this.tweens.add({
        targets: t,
        y: s.y - 12,
        alpha: { from: 0.14, to: 0.38 },
        duration: 2200 + idx * 320,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.glitchTexts.push(t);
    });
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

    // Clear stuck keys when window loses focus
    this.game.events.on('blur', () => {
      this.input.keyboard.resetKeys();
    });
  }

  setupRegistryListeners() {
    const onAttemptsChange = (_, value) => {
      this.attempts = { ...(value || {}) };
      this.syncWorldWithAttempts(true);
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
    this.registry.events.on('changedata-inputLocked', onInputLockChange);
    this.registry.events.on('changedata-isPaused', onPausedChange);
    this.registry.events.on('changedata-rebootCounter', onRebootTrigger);

    this.events.once('shutdown', () => {
      this.registry.events.off('changedata-attempts', onAttemptsChange);
      this.registry.events.off('changedata-inputLocked', onInputLockChange);
      this.registry.events.off('changedata-isPaused', onPausedChange);
      this.registry.events.off('changedata-rebootCounter', onRebootTrigger);
    });
  }

  syncWorldWithAttempts(withEffects = false) {
    CHALLENGE_ORDER.forEach((id) => {
      const term = this.terminals[id];
      const attempt = this.attempts[id];
      if (!term) return;

      if (attempt) {
        const isCorrect = Boolean(attempt.correct);
        term.sprite.setTexture(isCorrect ? 'terminal-solved' : 'terminal-patched');
        term.halo.setFillStyle(isCorrect ? 0x22f58f : 0xfbbf24, 0.22);
        term.badgeText.setText(isCorrect ? '[E] VIEW LOG (OK)' : '[E] VIEW LOG');
        term.badgeBg.setStrokeStyle(2, isCorrect ? 0x22f58f : 0xfbbf24, 1);

        if (withEffects && this.gates[id] && !this.gates[id].open) {
          this.openGate(id);
          this.healBurst.emitParticleAt(term.meta.terminalX, term.meta.terminalY - 30, 18);
        } else if (this.gates[id] && !this.gates[id].open) {
          this.openGate(id, true);
        }
      } else {
        term.sprite.setTexture('terminal-corrupted');
        term.halo.setFillStyle(term.meta.accentInt, 0.14);
        term.badgeText.setText('[E] DEBUG NODE');
        term.badgeBg.setStrokeStyle(2, term.meta.accentInt, 1);
      }
    });

    if (areAllChallengesAttempted(this.attempts) && !this.worldRestored) {
      this.restoreWorld(withEffects);
    }
  }

  openGate(challengeId, silent = false) {
    const gate = this.gates[challengeId];
    if (!gate || gate.open) return;
    gate.open = true;
    if (!silent) {
      audioManager.playGateOpen();
    }
    this.tweens.add({
      targets: gate.beam,
      alpha: 0,
      scaleY: 0,
      duration: silent ? 1 : 450,
      onComplete: () => {
        gate.beam.disableBody(true, true);
      },
    });
    gate.label.setText('OPEN').setColor('#22f58f');
  }

  restoreWorld(withEffects = false) {
    this.worldRestored = true;
    this.portalSprite.setTexture('portal-active');
    this.portalHalo.setFillStyle(0x22f58f, 0.28);
    this.portalLabel.setText('ENTER CORE →').setColor('#22f58f');
    this.corruptionOverlay.setFillStyle(0x22f58f, 0.04);

    if (withEffects) {
      this.cameras.main.flash(450, 34, 245, 143, false);
      this.healBurst.emitParticleAt(this.portalX, this.portalY - 40, 32);
    }
  }

  onHitHazard() {
    if (this.isDead || this.inputLocked || this.isPaused) return;
    const now = this.time.now;
    if (now < this.invulnerableUntil) return;

    this.invulnerableUntil = now + 1100;
    this.hp = Math.max(0, this.hp - 1);
    audioManager.playDamage();
    this.glitchBurst.emitParticleAt(this.player.x, this.player.y, 20);
    this.cameras.main.shake(180, 0.012);
    this.cameras.main.flash(140, 255, 59, 92, false);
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

    // Bounce back to safe checkpoint
    this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
    this.player.setVelocity(0, -140);
    this.tweens.add({
      targets: this.player,
      alpha: { from: 0.35, to: 1 },
      duration: 120,
      repeat: 7,
      yoyo: true,
      onComplete: () => this.player.setAlpha(1),
    });
  }

  rebootAtCheckpoint() {
    this.isDead = false;
    this.hp = MAX_HP;
    this.invulnerableUntil = this.time.now + 800;
    this.player.clearTint();
    this.player.setAlpha(1);
    this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
    this.player.setVelocity(0, 0);
    this.emitHealth();
  }

  emitHealth() {
    if (this.callbacks?.onHealthChange) {
      this.callbacks.onHealthChange(this.hp, MAX_HP);
    }
  }

  emitSector(sector) {
    if (this.currentSector !== sector) {
      this.currentSector = sector;
      if (this.callbacks?.onSectorChange) {
        this.callbacks.onSectorChange(sector);
      }
    }
  }

  update(time, delta) {
    if (this.isPaused || this.isDead) return;

    // Update moving data bridges
    const dt = delta / 1000;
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
      // Carry player horizontally if standing on top of the bridge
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

    // Determine sector
    if (this.player.x > 1890) {
      this.emitSector('SECTOR 03');
    } else if (this.player.x > 990) {
      this.emitSector('SECTOR 02');
    } else {
      this.emitSector('SECTOR 01');
    }

    // Activate checkpoints
    this.checkpointSprites.forEach((cp) => {
      if (!cp.activated && Math.abs(this.player.x - cp.x) < 42) {
        cp.activated = true;
        cp.sprite.setTexture('checkpoint-on');
        this.checkpoint = { x: cp.x, y: cp.y - 42 };
        this.healBurst.emitParticleAt(cp.x, cp.y - 24, 12);
        audioManager.playOptionTick();
      }
    });

    // Fall into abyss check
    if (this.player.y > WORLD_HEIGHT + 80) {
      this.onHitHazard();
      return;
    }

    // Detect nearby terminals
    this.updateTerminalProximity();

    // Detect exit portal interaction when all 3 challenges are attempted
    if (this.worldRestored && !this.portalTriggered && !this.inputLocked) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.portalX,
        this.portalY - 36
      );
      if (dist < 46) {
        this.portalTriggered = true;
        this.player.setVelocityX(0);
        if (this.callbacks?.onPortalEnter) {
          this.callbacks.onPortalEnter();
        }
        return;
      }
    }

    // Stop movement processing when React modal/terminal is open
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

    // Grounded, coyote time, and jump buffering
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

    // Player animation state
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
    } else {
      if (this.player.anims.currentAnim?.key !== 'hero-idle') {
        this.player.play('hero-idle', true);
      }
    }

    // Interact with nearby terminal
    if (Phaser.Input.Keyboard.JustDown(this.keys.e) && this.nearbyTerminalId) {
      audioManager.playTerminalOpen();
      if (this.callbacks?.onOpenTerminal) {
        this.callbacks.onOpenTerminal(this.nearbyTerminalId);
      }
    }
  }

  updateTerminalProximity() {
    let closestId = null;
    let closestDist = 72;

    CHALLENGE_ORDER.forEach((id) => {
      const term = this.terminals[id];
      if (!term) return;
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        term.meta.terminalX,
        term.meta.terminalY - 24
      );
      if (dist < closestDist) {
        closestDist = dist;
        closestId = id;
      }
      term.promptContainer.setVisible(dist < 72 && !this.inputLocked);
    });

    if (closestId !== this.nearbyTerminalId) {
      this.nearbyTerminalId = closestId;
      if (this.callbacks?.onNearbyTerminalChange) {
        this.callbacks.onNearbyTerminalChange(closestId);
      }
    }
  }
}
