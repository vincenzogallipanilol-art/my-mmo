import { ALTO_BASSI, Player } from './player';
import { CREATURA, Enemy } from './enemy';
import { abitantiVicino, type Abitante } from './abitanti';
import { abitanteDellaTana, acquatico } from './fauna';
import { casella, passoInAcqua, passoInSalita, passoInStrada, TILE_SIZE, zona, ZONA, type Tana } from './mondo';
import { raccolteTra } from './raccolta';
import { attiva, giaFatta, scoperteTra, sediTra, type Scoperta } from './scoperte';
import { entraNelSotterraneo, lasciaSotterraneo, segnaVinto, sotterraneo, vinto, type Abitatore } from './sotterraneo';
import { cittadiniVicino } from './cittadini';
import { davantiACasa, fai } from './routine';
import { viandantiVicino } from './viandanti';
import { insediamentoVicino, MAP_COLS, MAP_ROWS } from './rilievo';

export { TILE_SIZE, MAP_COLS, MAP_ROWS };

const RAGGIO_NEMICI = 2; // zone attorno all'eroe in cui i nemici sono presenti
const SOTTILE = 3;       // mezzo spessore di un ostacolo sottile, in unità del mondo
const INGOMBRO = 25;     // distanza minima tra due corpi, in unità del mondo: non ci si passa attraverso
const A_PORTATA = 62;    // distanza entro cui si può interagire
const A_SCOPERTA = 74;   // lo stesso per casse, rovine e carovane, che sono più grandi
const ASSALTO = 34;      // distanza a cui un nemico che insegue ferma l'eroe
const TREGUA_AVVIO = 240, TREGUA_INCONTRO = 480; // aggiornamenti (60 al secondo) in cui nessuno insegue: all'apertura e dopo un incontro
const RITORNO = 480;     // aggiornamenti prima che una creatura delle missioni ricompaia
const PRESENTE = 60;     // caselle dall'eroe entro cui una creatura delle missioni è in gioco
const ARRETRA = 90;      // quanto ci si allontana dopo una fuga

export type Soggetto = Enemy | Abitante;

// Motore del mondo: eroe, nemici vicini e collisioni su tutta la mappa di Alyseum
export class GameEngine {
  player: Player;
  enemies: Enemy[] = [];
  abitanti: Abitante[] = [];
  private branchi = new Map<string, Enemy[]>();
  private sfida: { nome: string; x: number; y: number } | null = null; // creatura chiesta da una missione e il suo posto, in caselle
  private sfidante: Enemy | null = null;
  private attesaSfida = 0;
  private zonaEroe = '';
  private tregua = TREGUA_AVVIO;
  private sotterranei = new Map<Enemy, Abitatore>(); // chi vive nella galleria in cui si è entrati

  // Mette l'eroe nel punto di partenza (in caselle), o nella prima casella libera lì attorno
  constructor(partenza: { x: number; y: number }) {
    this.player = new Player(partenza.x * TILE_SIZE, partenza.y * TILE_SIZE);
    this.porta(partenza);
  }

  // Sposta l'eroe in un punto del mondo (in caselle), o nella prima casella libera lì attorno
  porta(partenza: { x: number; y: number }) {
    this.player.x = partenza.x * TILE_SIZE;
    this.player.y = partenza.y * TILE_SIZE;
    this.player.vx = this.player.vy = 0;
    for (let giro = 0; this.checkTileCollision(this.player.x, this.player.y) && giro < 4000; giro++) {
      const angolo = giro * 0.7, raggio = giro * 0.06;
      this.player.x = (Math.floor(partenza.x + Math.cos(angolo) * raggio) + 0.5) * TILE_SIZE;
      this.player.y = (Math.floor(partenza.y + Math.sin(angolo) * raggio) + 0.5) * TILE_SIZE;
    }
    this.chiamaNemici();
  }

  // Scende nel sotterraneo di una galleria: i suoi abitanti dipendono dal livello dell'eroe
  entra(galleria: Scoperta, livello: number) {
    const arrivo = entraNelSotterraneo(galleria, livello);
    this.branchi.clear();
    this.sfidante = null;
    this.sotterranei = new Map((sotterraneo()?.abitatori ?? []).filter((q) => !vinto(q)).map((q) => [new Enemy(q.x * TILE_SIZE, q.y * TILE_SIZE, CREATURA + q.nome, q.guardiano), q]));
    this.zonaEroe = '';
    this.daiTregua();
    this.porta(arrivo);
  }

  // Torna in superficie, se si è in una galleria
  esci() {
    if (!sotterraneo()) return;
    lasciaSotterraneo();
    this.sotterranei.clear();
    this.branchi.clear();
    this.zonaEroe = '';
  }

  // Dice se un corpo in quel punto tocca un ostacolo, l'acqua profonda o il bordo del mondo
  checkTileCollision = (x: number, y: number, w: number = this.player.width, h: number = this.player.height): boolean => this.tocca(x, y, w, h) > 0;

  // Dice cosa tocca un corpo in quel punto: 0 niente, 1 solo ostacoli bassi su cui si può salire, 2 qualcosa che ferma
  private tocca(x: number, y: number, w: number = this.player.width, h: number = this.player.height): number {
    const left = Math.floor((x - w / 2) / TILE_SIZE);
    const right = Math.floor((x + w / 2) / TILE_SIZE);
    const top = Math.floor((y - h / 2) / TILE_SIZE);
    const bottom = Math.floor((y + h / 2) / TILE_SIZE);
    if (left < 0 || right >= MAP_COLS || top < 0 || bottom >= MAP_ROWS) return 2;
    return Math.max(...[[left, top], [right, top], [left, bottom], [right, bottom]].map(([c, r]) => {
      const q = casella(c, r);
      // Tronchi, sassi e pali fermano solo al centro della casella: ci si passa accanto senza incastrarsi
      if (q === 4 || q === 6) return Math.abs(x - (c + 0.5) * TILE_SIZE) < w / 2 + SOTTILE && Math.abs(y - (r + 0.6) * TILE_SIZE) < h / 2 + SOTTILE ? (q === 4 ? 2 : 1) : 0;
      return q === 8 ? 1 : q % 2 ? 2 : 0;
    }));
  }

  // Dice se una creatura d'acqua uscirebbe dal mare
  private fuoriDallAcqua = (x: number, y: number, w: number, h: number): boolean =>
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([i, j]) => {
      const c = Math.floor((x + (i * w) / 2) / TILE_SIZE), r = Math.floor((y + (j * h) / 2) / TILE_SIZE);
      return c < 0 || c >= MAP_COLS || r < 0 || r >= MAP_ROWS || ![2, 3].includes(casella(c, r));
    });

  // Dice se andando in quel punto si finisce addosso a qualcuno; chi è già troppo vicino può solo allontanarsi
  private addosso(x: number, y: number, daX: number, daY: number, corpi: { x: number; y: number }[]): boolean {
    return corpi.some((q) => {
      const dopo = Math.hypot(q.x - x, q.y - y);
      return dopo < INGOMBRO && dopo < Math.hypot(q.x - daX, q.y - daY);
    });
  }

  // Dà gli NPC che occupano posto: chi è in casa non ferma nessuno
  private presenti = (): Abitante[] => this.abitanti.filter((a) => !a.vivo?.dentro);

  // Dice se l'eroe può stare in quel punto: niente ostacoli, NPC o nemici; sugli ostacoli bassi solo se è già in alto
  private libero = (x: number, y: number): boolean =>
    this.tocca(x, y) <= (this.player.sopra ? 1 : 0) && !this.addosso(x, y, this.player.x, this.player.y, this.presenti()) && !this.addosso(x, y, this.player.x, this.player.y, this.enemies);

  // Trova l'NPC o il nemico più vicino con cui si può interagire
  vicino(): Soggetto | null {
    let scelto: Soggetto | null = null, minima = A_PORTATA;
    for (const q of [...this.abitanti, ...this.enemies]) {
      const d = Math.hypot(q.x - this.player.x, q.y - this.player.y);
      if (d < minima) { minima = d; scelto = q; }
    }
    return scelto;
  }

  // Trova la scoperta più vicina con cui si può fare qualcosa: casse, rovine, carovane, gallerie, edifici, punti di raccolta...
  scopertaVicina(): Scoperta | null {
    const x = this.player.x / TILE_SIZE, y = this.player.y / TILE_SIZE;
    const sotto = sotterraneo(), qui = sotto ? [...sotto.uscite, ...sotto.vene, ...sotto.casse.filter((s) => !giaFatta(s))] : [scoperteTra, sediTra, raccolteTra].flatMap((elenca) => elenca(x - 5, y - 5, x + 5, y + 5));
    let scelta: Scoperta | null = null, minima = A_SCOPERTA / TILE_SIZE;
    for (const s of qui) {
      // La distanza si misura dal bordo delle caselle occupate
      const d = Math.hypot(Math.max(0, Math.abs(s.x - x) - s.largo / 2), s.y - y);
      if (d < minima && attiva(s)) { minima = d; scelta = s; }
    }
    return scelta;
  }

  // Restituisce il nemico che ha raggiunto l'eroe e lo costringe all'incontro
  assalitore(): Enemy | null {
    if (this.tregua > 0) return null;
    return this.enemies.find((e) => e.insegue && Math.hypot(e.x - this.player.x, e.y - this.player.y) < ASSALTO) ?? null;
  }

  // Lascia respirare l'eroe: per un po' nessun nemico lo insegue
  daiTregua(durata: number = TREGUA_INCONTRO) {
    this.tregua = Math.max(this.tregua, durata);
  }

  // Chiede una creatura in un punto del mondo, in caselle; null la toglie
  chiama(sfida: { nome: string; x: number; y: number } | null) {
    const q = this.sfida;
    if (q?.nome === sfida?.nome && q?.x === sfida?.x && q?.y === sfida?.y) return;
    this.sfida = sfida;
    this.sfidante = null;
    this.attesaSfida = 0;
    this.raduna();
  }

  // Fa comparire la creatura della missione quando l'eroe è abbastanza vicino, e la fa tornare dopo un po' se è stata sconfitta
  private seguiSfida() {
    if (!this.sfida || this.sfidante || sotterraneo()) return;
    if (this.attesaSfida > 0) { this.attesaSfida--; return; }
    if (Math.hypot(this.sfida.x - this.player.x / TILE_SIZE, this.sfida.y - this.player.y / TILE_SIZE) > PRESENTE) return;
    this.sfidante = new Enemy(this.sfida.x * TILE_SIZE, this.sfida.y * TILE_SIZE, CREATURA + this.sfida.nome, true);
    this.raduna();
  }

  // Mette insieme i nemici delle zone attorno e la creatura della missione
  private raduna() {
    if (sotterraneo()) { this.enemies = [...this.sotterranei.keys()]; return; }
    this.enemies = [...this.branchi.values()].flat();
    if (this.sfidante) this.enemies.push(this.sfidante);
  }

  // Toglie dal mondo un nemico sconfitto o convinto ad andarsene
  togli(nemico: Soggetto) {
    const abitatore = this.sotterranei.get(nemico as Enemy);
    if (abitatore) { segnaVinto(abitatore); this.sotterranei.delete(nemico as Enemy); }
    for (const [k, branco] of this.branchi) this.branchi.set(k, branco.filter((e) => e !== nemico));
    if (nemico === this.sfidante) { this.sfidante = null; this.attesaSfida = RITORNO; }
    this.raduna();
  }

  // Fa arretrare l'eroe da qualcuno, fin dove trova spazio
  allontana(da: Soggetto) {
    const p = this.player, dx = p.x - da.x, dy = p.y - da.y, n = Math.hypot(dx, dy) || 1;
    p.vx = p.vy = 0;
    for (let k = 0; k < ARRETRA; k += 2) {
      const x = p.x + (dx / n) * 2, y = p.y + (dy / n) * 2;
      if (this.libero(x, p.y)) p.x = x;
      if (this.libero(p.x, y)) p.y = y;
    }
    p.dirX = dx / n; p.dirY = dy / n;
  }

  // Mette in ogni tana la creatura che vive in quel territorio
  private popola(tane: Tana[]): Enemy[] {
    return tane.flatMap((t) => {
      const tipo = abitanteDellaTana(t);
      return tipo ? [new Enemy(t.x, t.y, tipo, false, acquatico(tipo))] : [];
    });
  }

  // Tiene in gioco solo NPC e nemici delle zone attorno all'eroe
  private chiamaNemici() {
    if (sotterraneo()) {
      if (this.zonaEroe !== 'sotto') { this.zonaEroe = 'sotto'; this.abitanti = []; this.raduna(); }
      return;
    }
    const zc = Math.floor(this.player.x / TILE_SIZE / ZONA), zr = Math.floor(this.player.y / TILE_SIZE / ZONA), qui = zc + ',' + zr;
    if (qui === this.zonaEroe) return;
    this.zonaEroe = qui;
    const vicini = new Map<string, Enemy[]>();
    for (let r = zr - RAGGIO_NEMICI; r <= zr + RAGGIO_NEMICI; r++) for (let c = zc - RAGGIO_NEMICI; c <= zc + RAGGIO_NEMICI; c++) {
      const k = c + ',' + r;
      vicini.set(k, this.branchi.get(k) ?? this.popola(zona(c, r).tane));
    }
    this.branchi = vicini;
    this.raduna();
    const x = this.player.x / TILE_SIZE, y = this.player.y / TILE_SIZE, conosciuti = abitantiVicino(x, y);
    // La folla lascia il posto a chi dà le missioni e a chi lavora
    const folla = [...cittadiniVicino(x, y), ...viandantiVicino(x, y)].filter((f) => !davantiACasa(f.x / TILE_SIZE, f.y / TILE_SIZE) && conosciuti.every((q) => Math.hypot(q.x - f.x, q.y - f.y) > TILE_SIZE * 1.6));
    this.abitanti = [...conosciuti, ...folla];
  }

  // Se il mondo è cambiato sotto i piedi dell'eroe, lo porta nel punto libero più vicino
  private liberaEroe() {
    const p = this.player;
    if (this.tocca(p.x, p.y) < 2) return;
    for (let g = 1; g < 400; g++) {
      const x = p.x + Math.cos(g * 0.7) * g * 0.5, y = p.y + Math.sin(g * 0.7) * g * 0.5;
      if (!this.tocca(x, y)) { p.x = x; p.y = y; return; }
    }
  }

  // Fa avanzare il mondo di un passo: la leva dà direzione e velocità (da -1 a 1), i tasti vanno sempre al massimo.
  // "scatto" chiede di correre finché c'è fiato
  update(keys: { [key: string]: boolean }, leva: { x: number; y: number } = { x: 0, y: 0 }, scatto = false) {
    this.player.update();
    this.liberaEroe();

    let dx = leva.x, dy = leva.y;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;

    // Oltre 1 riduce, così in diagonale non si corre più veloci
    const len = Math.max(1, Math.hypot(dx, dy));
    // Nell'acqua bassa si va più piano, sui ponti no; in salita si fatica: contano i piedi, come nel disegno
    const p = this.player, px = p.x / TILE_SIZE, py = (p.y + p.height / 2) / TILE_SIZE;
    const resa = passoInAcqua(px, py) * passoInStrada(px, py) * passoInSalita(px, py, dx / len, dy / len) * p.corri(!!(dx || dy) && (scatto || !!keys['shift']));
    if (keys[' ']) p.salta();
    p.muovi(dx / len, dy / len, this.libero, resa);
    // Spingendo contro un sasso o un tronco ci si arrampica
    const davanti = !p.sopra && !!(dx || dy) && Math.hypot(p.vx, p.vy) < p.speed * 0.35 && this.tocca(p.x + (dx / len) * 5, p.y + (dy / len) * 5) === 1;
    p.solleva(this.tocca(p.x, p.y) === 1 ? ALTO_BASSI : 0, davanti);

    this.chiamaNemici();
    this.seguiSfida();
    // Chi ha una routine va avanti con la sua giornata
    for (const a of this.abitanti) if (a.vivo) fai(a, p);
    // Anche i nemici si fermano davanti all'eroe e agli NPC
    const corpi = [this.player, ...this.presenti()];
    if (this.tregua > 0) this.tregua--;
    // Nei centri abitati e durante la tregua l'eroe non viene inseguito
    const preda = this.tregua > 0 || (!sotterraneo() && insediamentoVicino(this.player.x / TILE_SIZE, this.player.y / TILE_SIZE)) ? null : this.player;
    this.enemies.forEach((enemy) => enemy.update((x, y, w, h) => (enemy.nuota ? this.fuoriDallAcqua(x, y, w, h) : this.checkTileCollision(x, y, w, h)) || this.addosso(x, y, enemy.x, enemy.y, corpi), preda));
  }
}
