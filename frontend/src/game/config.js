import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import DungeonScene from './scenes/DungeonScene.js';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const MAX_HP = 3;

export function createPhaserGame(parent, initialData = {}) {
  const config = {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#040712',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 0 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, DungeonScene],
  };

  const game = new Phaser.Game(config);
  game.registry.set('callbacks', initialData.callbacks || {});
  game.registry.set('challenges', initialData.challenges || []);
  game.registry.set('attempts', initialData.attempts || {});
  game.registry.set('currentLevel', initialData.currentLevel || 1);
  game.registry.set('committedLevels', initialData.committedLevels || []);
  game.registry.set('hp', initialData.hp ?? MAX_HP);
  game.registry.set('inputLocked', Boolean(initialData.inputLocked));
  game.registry.set('isPaused', Boolean(initialData.isPaused));
  game.registry.set('rebootCounter', 0);

  return game;
}
