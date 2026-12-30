import { Player } from './player';
import { Enemy } from './enemy';
import { casella, TILE_SIZE, zona, ZONA } from './mondo';
import { MAP_COLS, MAP_ROWS } from './rilievo';

export { TILE_SIZE, MAP_COLS, MAP_ROWS };

const RAGGIO_NEMICI = 2; // zone attorno all'eroe in cui i nemici sono presenti
const SOTTILE = 3;       // mezzo spessore di un ostacolo sottile, in unità del mondo

// Motore del mondo: eroe, nemici vicini e collisioni su tutta la mappa di Alyseum
export class GameEngine {
  player: Player;
  enemies: Enemy[] = [];
  private branchi = new Map<string, Enemy[]>();
  private zonaEroe = '';

  // Mette l'eroe nel punto di partenza (in caselle), o nella prima casella libera lì attorno
  constructor(partenza: { x: number; y: number }) {
    this.player = new Player(partenza.x * TILE_SIZE, partenza.y * TILE_SIZE);
    for (let giro = 0; this.checkTileCollision(this.player.x, this.player.y) && giro < 4000; giro++) {
      const angolo = giro * 0.7, raggio = giro * 0.06;
      this.player.x = (Math.floor(partenza.x + Math.cos(angolo) * raggio) + 0.5) * TILE_SIZE;
      this.player.y = (Math.floor(partenza.y + Math.sin(angolo) * raggio) + 0.5) * TILE_SIZE;
    }
    this.chiamaNemici();
  }

  // Dice se un corpo in quel punto tocca un ostacolo, l'acqua profonda o il bordo del mondo
  checkTileCollision = (x: number, y: number, w: number = this.player.width, h: number = this.player.height): boolean => {
    const left = Math.floor((x - w / 2) / TILE_SIZE);
    const right = Math.floor((x + w / 2) / TILE_SIZE);
    const top = Math.floor((y - h / 2) / TILE_SIZE);
    const bottom = Math.floor((y + h / 2) / TILE_SIZE);
    if (left < 0 || right >= MAP_COLS || top < 0 || bottom >= MAP_ROWS) return true;
    return [[left, top], [right, top], [left, bottom], [right, bottom]].some(([c, r]) => {
      const q = casella(c, r);
      // Tronchi, sassi e pali fermano solo al centro della casella: ci si passa accanto senza incastrarsi
      if (q === 4) return Math.abs(x - (c + 0.5) * TILE_SIZE) < w / 2 + SOTTILE && Math.abs(y - (r + 0.6) * TILE_SIZE) < h / 2 + SOTTILE;
      return q % 2 === 1;
    });
  }

  // Tiene in gioco solo i nemici delle zone attorno all'eroe
  private chiamaNemici() {
    const zc = Math.floor(this.player.x / TILE_SIZE / ZONA), zr = Math.floor(this.player.y / TILE_SIZE / ZONA), qui = zc + ',' + zr;
    if (qui === this.zonaEroe) return;
    this.zonaEroe = qui;
    const vicini = new Map<string, Enemy[]>();
    for (let r = zr - RAGGIO_NEMICI; r <= zr + RAGGIO_NEMICI; r++) for (let c = zc - RAGGIO_NEMICI; c <= zc + RAGGIO_NEMICI; c++) {
      const k = c + ',' + r;
      vicini.set(k, this.branchi.get(k) ?? zona(c, r).tane.map((t) => new Enemy(t.x, t.y, t.tipo)));
    }
    this.branchi = vicini;
    this.enemies = [...vicini.values()].flat();
  }

  // Fa avanzare il mondo di un passo: la leva dà direzione e velocità (da -1 a 1), i tasti vanno sempre al massimo
  update(keys: { [key: string]: boolean }, leva: { x: number; y: number } = { x: 0, y: 0 }) {
    this.player.update();

    let dx = leva.x, dy = leva.y;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;

    // Oltre 1 riduce, così in diagonale non si corre più veloci
    const len = Math.max(1, Math.hypot(dx, dy));
    this.player.muovi(dx / len, dy / len, (x, y) => !this.checkTileCollision(x, y));

    this.chiamaNemici();
    this.enemies.forEach((enemy) => enemy.update(this.checkTileCollision));
  }
}
