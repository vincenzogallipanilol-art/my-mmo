import { Player } from './player';
import { Enemy } from './enemy';

export const TILE_SIZE = 32;
export const MAP_COLS = 40;
export const MAP_ROWS = 40;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

// Motore del mondo: mappa a caselle, eroe, nemici e collisioni
export class GameEngine {
  player: Player;
  enemies: Enemy[];
  map: number[][];
  
  // Crea la mappa casuale, mette l'eroe al centro e sparge i nemici
  constructor() {
    this.map = [];
    for (let r = 0; r < MAP_ROWS; r++) {
      const row = [];
      for (let c = 0; c < MAP_COLS; c++) {
        row.push((r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1 || Math.random() < 0.08) ? 1 : 0);
      }
      this.map.push(row);
    }

    // Libera le caselle attorno al centro: l'eroe non deve nascere dentro un ostacolo
    for (let r = MAP_ROWS / 2 - 2; r < MAP_ROWS / 2 + 2; r++) {
      for (let c = MAP_COLS / 2 - 2; c < MAP_COLS / 2 + 2; c++) this.map[r][c] = 0;
    }

    this.player = new Player(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
    this.enemies = [];
    for (let i = 0; i < 7; i++) {
      this.enemies.push(new Enemy(Math.random() * (WORLD_WIDTH - 200) + 100, Math.random() * (WORLD_HEIGHT - 200) + 100, 'bandit'));
      this.enemies.push(new Enemy(Math.random() * (WORLD_WIDTH - 200) + 100, Math.random() * (WORLD_HEIGHT - 200) + 100, 'draugr'));
    }
  }

  // Dice se un corpo in quel punto tocca un ostacolo o il bordo del mondo
  checkTileCollision = (x: number, y: number, w: number = this.player.width, h: number = this.player.height) => {
    const left = Math.floor((x - w / 2) / TILE_SIZE);
    const right = Math.floor((x + w / 2) / TILE_SIZE);
    const top = Math.floor((y - h / 2) / TILE_SIZE);
    const bottom = Math.floor((y + h / 2) / TILE_SIZE);

    if (left < 0 || right >= MAP_COLS || top < 0 || bottom >= MAP_ROWS) return true;
    return this.map[top][left] === 1 || this.map[top][right] === 1 || this.map[bottom][left] === 1 || this.map[bottom][right] === 1;
  }

  // Fa avanzare il mondo di un passo: la leva dà direzione e velocità (da -1 a 1), i tasti vanno sempre al massimo
  update(keys: { [key: string]: boolean }, leva: { x: number; y: number } = { x: 0, y: 0 }) {
    this.player.update();
    
    let dx = leva.x, dy = leva.y;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;

    if (dx !== 0 || dy !== 0) {
      // Oltre 1 riduce, così in diagonale non si corre più veloci
      const len = Math.max(1, Math.hypot(dx, dy));
      const newX = this.player.x + (dx / len) * this.player.speed;
      const newY = this.player.y + (dy / len) * this.player.speed;

      if (!this.checkTileCollision(newX, this.player.y)) this.player.x = newX;
      if (!this.checkTileCollision(this.player.x, newY)) this.player.y = newY;
    }

    this.enemies.forEach(enemy => enemy.update(this.player, this.checkTileCollision));
  }
}
