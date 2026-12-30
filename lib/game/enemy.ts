const GIRO = 90;        // quanto si allontana dalla sua tana, in unità del mondo
const PASSO = 0.45;     // velocità della passeggiata
const SOSTA = [120, 360]; // aggiornamenti di pausa tra un giro e l'altro, minimo e massimo

// Nemico del mondo: per ora passeggia attorno alla sua tana, senza inseguire né attaccare l'eroe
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

  // Crea un nemico del tipo richiesto nella sua tana
  constructor(x: number, y: number, type: string = 'bandit') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.tana = { x, y };
    this.meta = null;
    this.sosta = Math.random() * SOSTA[1];
    this.strada = 0;
    this.sinistra = Math.random() < 0.5;
    this.width = 24;
    this.height = 24;

    if (type === 'draugr') {
      this.name = 'Draugr Inquieto';
      this.maxHp = 80;
      this.color = '#7f8c8d';
    } else {
      this.name = 'Bandito';
      this.maxHp = 45;
      this.color = '#e67e22';
    }
    this.hp = this.maxHp;
  }

  // Un passo della passeggiata: sta fermo, sceglie un punto vicino alla tana, ci va piano
  update(checkTileCollision: (x: number, y: number, w: number, h: number) => boolean) {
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
