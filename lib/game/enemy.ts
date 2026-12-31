import { getCreaturaByNome } from '../data/Creature';
import { passoInAcqua, TILE_SIZE } from './mondo';

export const CREATURA = 'creatura:'; // inizio del tipo di nemici e animali del foglio, seguito dal loro nome

const GIRO = 90;        // quanto si allontana dalla sua tana, in unità del mondo
const PASSO = 0.45;     // velocità della passeggiata
const CORSA = 1.6;      // velocità dell'inseguimento di banditi e draugr: l'eroe a piena velocità li semina
const CORSA_MIN = 1, CORSA_VEL = 0.1; // le altre creature corrono secondo la loro VEL: da 1,1 (VEL 1) a 2 (VEL 10)
const VEDE = 192;       // distanza a cui si accorge dell'eroe
const PERDE = 290;      // distanza a cui lo perde di vista
const CONFINE = 520;    // quanto si allontana al massimo dalla tana inseguendo
const SOSTA = [120, 360]; // aggiornamenti di pausa tra un giro e l'altro, minimo e massimo

// Nemico del mondo: passeggia attorno alla sua tana e, quando vede l'eroe, gli va incontro
export class Enemy {
  x: number;
  y: number;
  type: string;
  name: string;
  width: number;
  height: number;
  maxHp: number;
  hp: number;
  color: string;
  tana: { x: number; y: number };
  meta: { x: number; y: number } | null;
  sosta: number;
  strada: number;       // strada fatta, per animare il passo
  sinistra: boolean;    // verso in cui guarda
  insegue: boolean;     // true mentre va incontro all'eroe
  corsa: number;        // velocità dell'inseguimento
  quieto: boolean;      // true se aspetta l'eroe senza inseguirlo: le creature delle missioni
  nuota: boolean;       // true se vive nell'acqua e non può uscirne

  // Crea un nemico del tipo richiesto nella sua tana, con le statistiche della sua scheda
  constructor(x: number, y: number, type: string = 'bandit', quieto: boolean = false, nuota: boolean = false) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.tana = { x, y };
    this.meta = null;
    this.sosta = Math.random() * SOSTA[1];
    this.strada = 0;
    this.insegue = false;
    this.sinistra = Math.random() < 0.5;
    this.width = 24;
    this.height = 24;
    this.quieto = quieto;
    this.nuota = nuota;

    const creatura = type.startsWith(CREATURA);
    this.name = creatura ? type.slice(CREATURA.length) : type === 'draugr' ? 'Draugr Inquieto' : 'Bandito';
    const scheda = getCreaturaByNome(this.name);
    this.maxHp = scheda.hp_max;
    this.corsa = creatura ? CORSA_MIN + CORSA_VEL * scheda.velocita : CORSA;
    this.color = creatura ? '#9b59b6' : type === 'draugr' ? '#7f8c8d' : '#e67e22';
    this.hp = this.maxHp;
  }

  // Decide se inseguire: comincia quando l'eroe è vicino, smette se lo perde di vista o se è troppo lontano dalla tana
  private decide(preda: { x: number; y: number } | null) {
    const lontano = preda ? Math.hypot(preda.x - this.x, preda.y - this.y) : Infinity, casa = Math.hypot(this.tana.x - this.x, this.tana.y - this.y);
    const prima = this.insegue;
    this.insegue = !this.quieto && casa < (prima ? CONFINE : CONFINE / 2) && lontano < (prima ? PERDE : VEDE);
    if (prima && !this.insegue) { this.meta = null; this.sosta = SOSTA[0]; }
  }

  // Un passo verso l'eroe; se trova un ostacolo ci scivola accanto. Rallenta nell'acqua bassa, tranne chi ci vive
  private rincorri(preda: { x: number; y: number }, bloccato: (x: number, y: number) => boolean) {
    const corsa = this.corsa * (this.nuota ? 1 : passoInAcqua(this.x / TILE_SIZE, (this.y + this.height / 2) / TILE_SIZE));
    const dx = preda.x - this.x, dy = preda.y - this.y, dist = Math.hypot(dx, dy) || 1;
    const x = this.x + (dx / dist) * corsa, y = this.y + (dy / dist) * corsa, daX = this.x, daY = this.y;
    if (!bloccato(x, y)) { this.x = x; this.y = y; }
    else if (Math.abs(dx) > 2 && !bloccato(this.x + Math.sign(dx) * corsa, this.y)) this.x += Math.sign(dx) * corsa;
    else if (Math.abs(dy) > 2 && !bloccato(this.x, this.y + Math.sign(dy) * corsa)) this.y += Math.sign(dy) * corsa;
    if (Math.abs(dx) > 4) this.sinistra = dx < 0;
    const fatta = Math.hypot(this.x - daX, this.y - daY);
    this.strada = fatta ? this.strada + fatta : 0;
  }

  // Aggiorna il nemico: insegue la preda se la vede, altrimenti passeggia; senza preda è tranquillo.
  // Un passo della passeggiata: sta fermo, sceglie un punto vicino alla tana, ci va piano
  update(checkTileCollision: (x: number, y: number, w: number, h: number) => boolean, preda: { x: number; y: number } | null = null) {
    this.decide(preda);
    if (this.insegue && preda) return this.rincorri(preda, (x, y) => checkTileCollision(x, y, this.width, this.height));
    if (this.sosta > 0) { this.sosta--; this.strada = 0; return; }
    if (!this.meta) this.meta = { x: this.tana.x + (Math.random() - 0.5) * GIRO * 2, y: this.tana.y + (Math.random() - 0.5) * GIRO * 2 };
    const dx = this.meta.x - this.x, dy = this.meta.y - this.y, dist = Math.hypot(dx, dy);
    const x = this.x + (dx / (dist || 1)) * PASSO, y = this.y + (dy / (dist || 1)) * PASSO;
    // Arrivato o bloccato: si ferma a guardarsi attorno
    if (dist < 2 || checkTileCollision(x, y, this.width, this.height)) {
      this.meta = null;
      this.sosta = SOSTA[0] + Math.random() * (SOSTA[1] - SOSTA[0]);
      return;
    }
    if (Math.abs(dx) > 4) this.sinistra = dx < 0;
    this.x = x; this.y = y;
    this.strada += PASSO;
  }
}
