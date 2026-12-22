import Phaser from 'phaser';

/**
 * Generates crisp procedural pixel-art textures on offscreen canvases so the game
 * has authentic cyberpunk pixel-art sprites and zero broken asset paths.
 */
export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.generatePlayerSprites();
    this.generateTiles();
    this.generateTerminalSprites();
    this.generateEnemySprites();
    this.generateProps();
    this.generateParticles();

    // Inform React that game textures are ready
    const callbacks = this.game.registry.get('callbacks');
    if (callbacks?.onReady) {
      callbacks.onReady();
    }

    this.scene.start('DungeonScene');
  }

  makeCanvasTexture(key, width, height, drawFn) {
    if (this.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, width, height);
    this.textures.addCanvas(key, canvas);
  }

  px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  drawHeroFrame(ctx, opts = {}) {
    const {
      legOffset = 0,
      armOffset = 0,
      bob = 0,
      scarfWave = 0,
      airborne = false,
      falling = false,
    } = opts;

    const px = (x, y, w, h, c) => this.px(ctx, x, y + bob, w, h, c);

    // Subtle dark outline glow shadow under feet
    // Back scarf tail (neon green)
    px(4, 14 + scarfWave, 4, 3, '#10b981');
    px(2, 16 + scarfWave * 1.4, 4, 3, '#22f58f');
    if (airborne) {
      px(1, 13, 3, 2, '#22f58f');
    }

    // Hood / hair (deep indigo + purple rim)
    px(8, 2, 10, 8, '#0b1021');
    px(9, 1, 8, 2, '#1e1b4b');
    px(8, 2, 2, 6, '#7e22ce'); // purple neon rim highlight
    px(9, 3, 8, 6, '#131b36');

    // Face under hood + glowing cyan visor
    px(11, 5, 7, 4, '#090d1f');
    px(12, 6, 6, 2, '#22d3ee'); // electric blue visor
    px(15, 6, 2, 1, '#e0faff'); // visor glint

    // Neck scarf (neon green)
    px(8, 10, 10, 3, '#10b981');
    px(10, 10, 7, 2, '#22f58f');

    // Cyber trench coat torso
    px(8, 13, 9, 11, '#0f172a');
    px(9, 13, 7, 10, '#162040');
    px(12, 13, 2, 10, '#0a0f1f'); // coat split / zipper
    px(13, 15, 1, 1, '#22d3ee'); // glowing button
    px(13, 18, 1, 1, '#22d3ee');
    px(8, 13, 2, 10, '#2e1065'); // purple edge

    // Back arm
    px(6, 14 - armOffset, 2, 6, '#1e293b');
    // Front arm + glowing cyber glove
    px(16, 14 + armOffset, 3, 5, '#1e293b');
    px(17, 18 + armOffset, 2, 2, '#22f58f');

    // Coat flare bottom
    px(7, 21, 11, 3, '#0f172a');
    px(7, 23, 11, 1, '#22d3ee'); // cyber hem glow

    // Legs & boots
    if (airborne) {
      if (falling) {
        // Extended legs falling
        px(9, 24, 3, 6, '#0b1021');
        px(13, 24, 3, 5, '#0b1021');
        px(9, 28, 4, 3, '#334155');
        px(13, 27, 4, 3, '#334155');
        px(12, 29, 1, 2, '#22d3ee');
      } else {
        // Tucked legs jumping
        px(9, 24, 3, 4, '#0b1021');
        px(13, 23, 3, 4, '#0b1021');
        px(8, 27, 4, 3, '#334155');
        px(13, 26, 4, 3, '#334155');
        px(11, 28, 1, 2, '#22d3ee');
      }
    } else {
      // Left leg
      px(9 + legOffset, 24, 3, 6, '#0b1021');
      px(9 + legOffset, 29, 4, 3, '#334155');
      px(11 + legOffset, 30, 2, 1, '#22d3ee');
      // Right leg
      px(13 - legOffset, 24, 3, 6, '#0b1021');
      px(13 - legOffset, 29, 4, 3, '#334155');
      px(15 - legOffset, 30, 2, 1, '#22d3ee');
    }
  }

  generatePlayerSprites() {
    this.makeCanvasTexture('player-idle-0', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { bob: 0, scarfWave: 0 });
    });
    this.makeCanvasTexture('player-idle-1', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { bob: 1, scarfWave: 1 });
    });
    this.makeCanvasTexture('player-run-0', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { legOffset: 3, armOffset: 2, bob: 0, scarfWave: -1 });
    });
    this.makeCanvasTexture('player-run-1', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { legOffset: 1, armOffset: 0, bob: -1, scarfWave: 0 });
    });
    this.makeCanvasTexture('player-run-2', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { legOffset: -3, armOffset: -2, bob: 0, scarfWave: 1 });
    });
    this.makeCanvasTexture('player-run-3', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { legOffset: -1, armOffset: 0, bob: -1, scarfWave: 0 });
    });
    this.makeCanvasTexture('player-jump', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { airborne: true, falling: false, armOffset: -2, scarfWave: 1 });
    });
    this.makeCanvasTexture('player-fall', 24, 32, (ctx) => {
      this.drawHeroFrame(ctx, { airborne: true, falling: true, armOffset: 1, scarfWave: -2 });
    });

    // Register animations once
    if (!this.anims.exists('hero-idle')) {
      this.anims.create({
        key: 'hero-idle',
        frames: [{ key: 'player-idle-0' }, { key: 'player-idle-1' }],
        frameRate: 3,
        repeat: -1,
      });
    }
    if (!this.anims.exists('hero-run')) {
      this.anims.create({
        key: 'hero-run',
        frames: [
          { key: 'player-run-0' },
          { key: 'player-run-1' },
          { key: 'player-run-2' },
          { key: 'player-run-3' },
        ],
        frameRate: 10,
        repeat: -1,
      });
    }
  }

  generateTiles() {
    // Solid dungeon floor tile (32x32)
    this.makeCanvasTexture('tile-floor', 32, 32, (ctx) => {
      this.px(ctx, 0, 0, 32, 32, '#0a1228');
      // Top neon steel lip
      this.px(ctx, 0, 0, 32, 4, '#1b2b52');
      this.px(ctx, 0, 0, 32, 2, '#22d3ee');
      this.px(ctx, 4, 0, 8, 1, '#a5f3fc');
      // Plate grooves
      this.px(ctx, 0, 16, 32, 1, '#060a18');
      this.px(ctx, 16, 4, 1, 28, '#060a18');
      // Circuit traces
      this.px(ctx, 4, 10, 8, 2, '#134e4a');
      this.px(ctx, 10, 10, 2, 10, '#134e4a');
      this.px(ctx, 20, 22, 9, 2, '#3b0764');
      this.px(ctx, 20, 10, 2, 12, '#1e3a5f');
      // Glowing nodes
      this.px(ctx, 10, 20, 2, 2, '#22f58f');
      this.px(ctx, 28, 22, 2, 2, '#a855f7');
      // Rivets
      this.px(ctx, 2, 6, 2, 2, '#334155');
      this.px(ctx, 28, 6, 2, 2, '#334155');
    });

    // Sub-floor filler block (32x32)
    this.makeCanvasTexture('tile-under', 32, 32, (ctx) => {
      this.px(ctx, 0, 0, 32, 32, '#050916');
      this.px(ctx, 0, 0, 32, 1, '#0d1836');
      this.px(ctx, 15, 0, 1, 32, '#0d1836');
      this.px(ctx, 6, 12, 6, 2, '#0f2342');
      this.px(ctx, 20, 20, 8, 2, '#1a1033');
      this.px(ctx, 8, 24, 2, 2, '#164e63');
    });

    // Floating cyber deck platform (32x16)
    this.makeCanvasTexture('tile-platform', 32, 16, (ctx) => {
      this.px(ctx, 0, 0, 32, 14, '#101a38');
      this.px(ctx, 0, 0, 32, 2, '#a855f7');
      this.px(ctx, 2, 0, 10, 1, '#e9d5ff');
      this.px(ctx, 0, 2, 32, 2, '#1e293b');
      // Thruster vents underneath
      this.px(ctx, 4, 12, 6, 2, '#22d3ee');
      this.px(ctx, 22, 12, 6, 2, '#22d3ee');
      this.px(ctx, 12, 7, 8, 2, '#334155');
    });

    // Moving data bridge tile (96x18)
    this.makeCanvasTexture('tile-moving', 96, 18, (ctx) => {
      this.px(ctx, 0, 0, 96, 14, '#0f1d3d');
      this.px(ctx, 0, 0, 96, 3, '#22f58f');
      this.px(ctx, 2, 4, 92, 8, '#16284d');
      for (let x = 8; x < 88; x += 16) {
        this.px(ctx, x, 6, 8, 3, '#22d3ee');
      }
      this.px(ctx, 10, 14, 14, 3, '#10b981');
      this.px(ctx, 72, 14, 14, 3, '#10b981');
    });

    // Corrupted firewall glitch spike (32x24)
    this.makeCanvasTexture('hazard-spike', 32, 24, (ctx) => {
      // Base glow bar
      this.px(ctx, 0, 20, 32, 4, '#7f1d1d');
      this.px(ctx, 0, 18, 32, 2, '#ff3b5c');
      // Jagged pixel spikes
      const peaks = [4, 12, 20, 28];
      peaks.forEach((p, idx) => {
        const h = idx % 2 === 0 ? 16 : 12;
        this.px(ctx, p - 3, 20 - Math.floor(h * 0.4), 6, Math.floor(h * 0.4), '#be123c');
        this.px(ctx, p - 2, 20 - Math.floor(h * 0.75), 4, Math.floor(h * 0.35), '#ff3b5c');
        this.px(ctx, p - 1, 20 - h, 2, Math.floor(h * 0.35), '#fda4af');
      });
    });

    // Tall laser barrier gate (16x128)
    this.makeCanvasTexture('gate-beam', 16, 128, (ctx) => {
      this.px(ctx, 5, 0, 6, 128, 'rgba(255,59,92,0.28)');
      this.px(ctx, 7, 0, 2, 128, '#ff3b5c');
      for (let y = 0; y < 128; y += 16) {
        this.px(ctx, 3, y, 10, 3, '#fda4af');
        this.px(ctx, 1, y + 6, 14, 2, 'rgba(255,59,92,0.45)');
      }
    });
  }

  drawTerminal(ctx, screenColor, accentColor, statusIcon) {
    // Ground pedestal shadow
    this.px(ctx, 4, 48, 36, 4, '#050814');
    // Outer server chassis
    this.px(ctx, 6, 10, 32, 38, '#131d38');
    this.px(ctx, 8, 8, 28, 40, '#1e293b');
    this.px(ctx, 6, 10, 2, 36, accentColor);
    this.px(ctx, 36, 10, 2, 36, '#0b1224');

    // Antenna
    this.px(ctx, 21, 2, 2, 7, '#64748b');
    this.px(ctx, 20, 0, 4, 3, accentColor);

    // CRT Monitor bezel
    this.px(ctx, 10, 12, 24, 18, '#020617');
    this.px(ctx, 11, 13, 22, 16, screenColor);

    // Screen scanlines
    for (let y = 14; y < 29; y += 3) {
      this.px(ctx, 11, y, 22, 1, 'rgba(0,0,0,0.25)');
    }

    // Status glyph inside screen
    if (statusIcon === 'error') {
      // Exclamation / glitch X
      this.px(ctx, 20, 15, 4, 8, '#ffffff');
      this.px(ctx, 20, 25, 4, 2, '#ffffff');
      this.px(ctx, 13, 18, 4, 2, '#ffccd5');
      this.px(ctx, 27, 22, 4, 2, '#ffccd5');
    } else if (statusIcon === 'ok') {
      // Checkmark
      this.px(ctx, 15, 21, 3, 3, '#052e16');
      this.px(ctx, 18, 23, 3, 3, '#052e16');
      this.px(ctx, 21, 20, 3, 3, '#052e16');
      this.px(ctx, 24, 17, 3, 3, '#052e16');
      this.px(ctx, 15, 20, 3, 3, '#ffffff');
      this.px(ctx, 18, 22, 3, 3, '#ffffff');
      this.px(ctx, 21, 19, 3, 3, '#ffffff');
      this.px(ctx, 24, 16, 3, 3, '#ffffff');
    } else {
      // Patched / dash
      this.px(ctx, 16, 19, 12, 3, '#0f172a');
      this.px(ctx, 16, 18, 12, 3, '#fef3c7');
    }

    // Keyboard deck
    this.px(ctx, 8, 32, 28, 6, '#334155');
    this.px(ctx, 10, 33, 24, 3, '#0f172a');
    for (let x = 11; x < 33; x += 4) {
      this.px(ctx, x, 34, 2, 1, accentColor);
    }

    // Lower server vents & LED
    this.px(ctx, 12, 41, 12, 2, '#020617');
    this.px(ctx, 12, 44, 12, 2, '#020617');
    this.px(ctx, 28, 41, 4, 2, accentColor);
    this.px(ctx, 28, 44, 4, 2, '#22d3ee');
  }

  generateTerminalSprites() {
    this.makeCanvasTexture('terminal-corrupted', 44, 52, (ctx) => {
      this.drawTerminal(ctx, '#b91c1c', '#ff3b5c', 'error');
    });
    this.makeCanvasTexture('terminal-solved', 44, 52, (ctx) => {
      this.drawTerminal(ctx, '#10b981', '#22f58f', 'ok');
    });
    this.makeCanvasTexture('terminal-patched', 44, 52, (ctx) => {
      this.drawTerminal(ctx, '#d97706', '#fbbf24', 'patched');
    });
    // Git Commit Terminal sprites (48x58)
    this.makeCanvasTexture('commit-locked', 48, 58, (ctx) => {
      this.drawCommitTerminal(ctx, '#1e293b', '#475569', '#64748b');
    });
    this.makeCanvasTexture('commit-ready', 48, 58, (ctx) => {
      this.drawCommitTerminal(ctx, '#065f46', '#22f58f', '#fde047');
    });
    this.makeCanvasTexture('commit-pushed', 48, 58, (ctx) => {
      this.drawCommitTerminal(ctx, '#0e7490', '#22d3ee', '#22f58f');
    });
  }

  drawCommitTerminal(ctx, screenColor, accentColor, nodeColor) {
    // Base & tall kiosk chassis
    this.px(ctx, 4, 52, 40, 6, '#050814');
    this.px(ctx, 8, 8, 32, 44, '#0f172a');
    this.px(ctx, 10, 6, 28, 46, '#1e293b');
    this.px(ctx, 8, 10, 2, 40, accentColor);
    this.px(ctx, 38, 10, 2, 40, accentColor);
    // Top beacon bar
    this.px(ctx, 14, 2, 20, 4, accentColor);
    // Screen displaying a git branch icon
    this.px(ctx, 12, 12, 24, 22, '#020617');
    this.px(ctx, 13, 13, 22, 20, screenColor);
    // Branch line + nodes
    this.px(ctx, 18, 16, 2, 14, nodeColor);
    this.px(ctx, 20, 22, 6, 2, nodeColor);
    this.px(ctx, 26, 17, 2, 6, nodeColor);
    this.px(ctx, 17, 15, 4, 4, '#ffffff');
    this.px(ctx, 17, 27, 4, 4, nodeColor);
    this.px(ctx, 25, 16, 4, 4, '#ffffff');
    // Lower status slots
    this.px(ctx, 12, 38, 24, 4, '#0f172a');
    this.px(ctx, 14, 39, 6, 2, accentColor);
    this.px(ctx, 22, 39, 12, 2, nodeColor);
    this.px(ctx, 12, 45, 24, 3, '#020617');
  }

  generateEnemySprites() {
    const drawBug = (ctx, bodyMain, bodyDark, eyeColor, legShift) => {
      // Glowing antenna sparks
      this.px(ctx, 8, 2, 2, 4, eyeColor);
      this.px(ctx, 18, 2, 2, 4, eyeColor);
      // Shell / chassis
      this.px(ctx, 4, 8, 20, 14, bodyDark);
      this.px(ctx, 6, 6, 16, 14, bodyMain);
      this.px(ctx, 8, 8, 12, 4, '#0f172a');
      // Menacing pixel eyes
      this.px(ctx, 8, 12, 4, 3, eyeColor);
      this.px(ctx, 16, 12, 4, 3, eyeColor);
      this.px(ctx, 10, 13, 2, 1, '#ffffff');
      this.px(ctx, 18, 13, 2, 1, '#ffffff');
      // Teeth / glitch bar
      this.px(ctx, 9, 17, 10, 2, '#020617');
      this.px(ctx, 11, 17, 2, 2, '#fca5a5');
      this.px(ctx, 15, 17, 2, 2, '#fca5a5');
      // Animated spider legs
      this.px(ctx, 2 + legShift, 18, 3, 6, bodyDark);
      this.px(ctx, 8 - legShift, 20, 3, 6, eyeColor);
      this.px(ctx, 17 + legShift, 20, 3, 6, eyeColor);
      this.px(ctx, 23 - legShift, 18, 3, 6, bodyDark);
    };

    this.makeCanvasTexture('enemy-bug-0', 28, 28, (ctx) => {
      drawBug(ctx, '#e11d48', '#881337', '#fda4af', 0);
    });
    this.makeCanvasTexture('enemy-bug-1', 28, 28, (ctx) => {
      drawBug(ctx, '#f43f5e', '#881337', '#fde047', 1);
    });
    this.makeCanvasTexture('enemy-hunter-0', 28, 28, (ctx) => {
      drawBug(ctx, '#9333ea', '#3b0764', '#ff3b5c', 0);
    });
    this.makeCanvasTexture('enemy-hunter-1', 28, 28, (ctx) => {
      drawBug(ctx, '#a855f7', '#3b0764', '#fde047', 1);
    });

    if (!this.anims.exists('enemy-bug-walk')) {
      this.anims.create({
        key: 'enemy-bug-walk',
        frames: [{ key: 'enemy-bug-0' }, { key: 'enemy-bug-1' }],
        frameRate: 6,
        repeat: -1,
      });
    }
    if (!this.anims.exists('enemy-hunter-walk')) {
      this.anims.create({
        key: 'enemy-hunter-walk',
        frames: [{ key: 'enemy-hunter-0' }, { key: 'enemy-hunter-1' }],
        frameRate: 9,
        repeat: -1,
      });
    }
  }

  generateProps() {
    // Checkpoint beacon (18x36)
    this.makeCanvasTexture('checkpoint-off', 18, 36, (ctx) => {
      this.px(ctx, 7, 10, 4, 26, '#334155');
      this.px(ctx, 4, 32, 10, 4, '#1e293b');
      this.px(ctx, 5, 4, 8, 8, '#1e293b');
      this.px(ctx, 7, 6, 4, 4, '#64748b');
    });
    this.makeCanvasTexture('checkpoint-on', 18, 36, (ctx) => {
      this.px(ctx, 7, 10, 4, 26, '#334155');
      this.px(ctx, 4, 32, 10, 4, '#0f766e');
      this.px(ctx, 5, 4, 8, 8, '#022c22');
      this.px(ctx, 6, 5, 6, 6, '#22f58f');
      this.px(ctx, 8, 7, 2, 2, '#ffffff');
    });

    // Exit Restoration Core Portal (64x84)
    this.makeCanvasTexture('portal-locked', 64, 84, (ctx) => {
      this.px(ctx, 8, 8, 48, 76, '#0f172a');
      this.px(ctx, 12, 12, 40, 72, '#020617');
      this.px(ctx, 8, 8, 48, 4, '#334155');
      this.px(ctx, 8, 8, 4, 76, '#334155');
      this.px(ctx, 52, 8, 4, 76, '#334155');
      // Locked red X bars
      for (let i = 0; i < 36; i += 4) {
        this.px(ctx, 14 + i, 24 + i, 4, 4, '#7f1d1d');
        this.px(ctx, 46 - i, 24 + i, 4, 4, '#7f1d1d');
      }
      this.px(ctx, 20, 42, 24, 6, '#ff3b5c');
    });

    this.makeCanvasTexture('portal-active', 64, 84, (ctx) => {
      this.px(ctx, 8, 8, 48, 76, '#134e4a');
      this.px(ctx, 12, 12, 40, 72, '#042f2e');
      this.px(ctx, 8, 8, 48, 4, '#22f58f');
      this.px(ctx, 8, 8, 4, 76, '#22d3ee');
      this.px(ctx, 52, 8, 4, 76, '#22d3ee');
      // Swirling digital core rings
      this.px(ctx, 16, 18, 32, 60, '#0d9488');
      this.px(ctx, 20, 24, 24, 48, '#22d3ee');
      this.px(ctx, 24, 30, 16, 36, '#22f58f');
      this.px(ctx, 28, 36, 8, 24, '#ecfdf5');
    });
  }

  generateParticles() {
    const colors = {
      'pixel-green': '#22f58f',
      'pixel-blue': '#22d3ee',
      'pixel-purple': '#a855f7',
      'pixel-red': '#ff3b5c',
      'pixel-amber': '#fbbf24',
      'pixel-white': '#f8fafc',
    };
    Object.entries(colors).forEach(([key, color]) => {
      this.makeCanvasTexture(key, 4, 4, (ctx) => {
        this.px(ctx, 0, 0, 4, 4, color);
      });
    });
  }
}
