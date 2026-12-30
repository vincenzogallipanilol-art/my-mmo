import { Player } from './player';
import { Enemy } from './enemy';
import { creaMondo, MAP_COLS, MAP_ROWS, TILE_SIZE, type Oggetto } from './mondo';

export { TILE_SIZE, MAP_COLS, MAP_ROWS };
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

const DISTANZA_NEMICI = 9; // caselle minime tra l'eroe e i nemici alla partenza

// Motore del mondo: mappa a caselle, eroe, nemici e collisioni
export class GameEngine {
  player: Player;
  enemies: Enemy[];
  map: number[][];
  oggetti: Oggetto[];

  // Crea la mappa, mette l'eroe al centro della piazza e sparge i nemici sulle caselle libere
  constructor() {
    const { map, oggetti, libere } = creaMondo();
    this.map = map;
    this.oggetti = oggetti;
    this.player = new Player(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
    this.enemies = [];

    const lontane = libere.filter(([r, c]) => Math.hypot(r - MAP_ROWS / 2, c - MAP_COLS / 2) > DISTANZA_NEMICI);
    for (let i = 0; i < 14; i++) {
      const [r, c] = lontane[Math.floor(Math.random() * lontane.length)];
      this.enemies.push(new Enemy((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, i % 2 ? 'draugr' : 'bandit'));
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
