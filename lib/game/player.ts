export interface Skill {
  level: number;
  xp: number;
  maxXp: number;
}

export interface Item {
  name: string;
  type?: 'heal' | 'mana';
  val?: number;
  power?: number;
  rarity: string;
}

const SCIVOLO = 17;          // quanto si guarda di lato, in unità del mondo, per aggirare lo spigolo di un ostacolo
const FIANCO = 0.75;         // parte della velocità usata per scivolare di lato
export const ALTO_BASSI = 14;   // altezza di sassi e tronchi su cui si può salire, in unità del mondo
const SALTO = 3.05, ARRAMPICATA = 2.55, PESO = 0.19; // spinta del salto, di chi si arrampica, e forza che riporta a terra
const ATTESA_ARRAMPICATA = 11;  // aggiornamenti passati a spingere contro un ostacolo basso prima di salirci
const COSTO_SALTO = 10, COSTO_ARRAMPICATA = 4, COSTO_SCATTO = 0.62; // fiato consumato
const SCATTO = 1.5, RIPRESA = 25; // quanto si corre scattando e fiato necessario per ricominciare dopo averlo finito
const AVVIO = 0.16; // quanto si avvicina alla velocità voluta a ogni aggiornamento: parte e si ferma con dolcezza

// Il personaggio del giocatore: posizione, movimento, statistiche e zaino
export class Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  vx: number;      // velocità attuale, in unità del mondo per aggiornamento
  vy: number;
  dirX: number;    // verso in cui è girato
  dirY: number;
  z: number;       // altezza da terra: salto, o piedi sopra un sasso
  vz: number;
  scatta: boolean; // true mentre sta scattando
  private spinge = 0;       // aggiornamenti passati a spingere contro un ostacolo basso
  private sfiatato = false; // fiato finito: niente scatto finché non ne torna un po'

  level: number;
  xp: number;
  maxXp: number;

  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;

  gold: number;
  skills: {
    oneHanded: Skill;
    destruction: Skill;
    voice: Skill;
  };

  isAttacking: boolean;
  attackTimer: number;
  shoutCooldown: number;

  weapon: Item;
  armor: Item;
  inventory: Item[];

  // Mette il personaggio nel punto dato con le statistiche iniziali
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.width = 20;
    this.height = 20;
    this.z = 0;
    this.vz = 0;
    this.scatta = false;
    this.speed = 2.47;
    this.vx = 0;
    this.vy = 0;

    this.dirX = 0;
    this.dirY = 1;

    this.level = 1;
    this.xp = 0;
    this.maxXp = 100;

    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.mana = 100;
    this.maxMana = 100;

    this.gold = 50;

    this.skills = {
      oneHanded: { level: 1, xp: 0, maxXp: 100 },
      destruction: { level: 1, xp: 0, maxXp: 100 },
      voice: { level: 1, xp: 0, maxXp: 100 }
    };

    this.isAttacking = false;
    this.attackTimer = 0;
    this.shoutCooldown = 0;

    this.weapon = { name: 'Spada di Ferro', power: 12, rarity: '#bdc3c7' };
    this.armor = { name: 'Armatura in Pelle', rarity: '#bdc3c7' };
    this.inventory = [
      { name: 'Pozione di Salute Piccola', type: 'heal', val: 30, rarity: '#2ecc71' },
      { name: 'Pozione di Mana', type: 'mana', val: 40, rarity: '#3498db' }
    ];
  }

  // Muove il personaggio verso la direzione data (al massimo lunga 1); con 0, 0 rallenta fino a fermarsi.
  // "libero" dice se in quel punto si può stare, "resa" quanta velocità lascia il terreno (1 = tutta).
  // Contro uno spigolo scivola di lato, così non resta mai incastrato
  muovi(dx: number, dy: number, libero: (x: number, y: number) => boolean, resa = 1) {
    if (dx || dy) { this.dirX = dx; this.dirY = dy; }
    this.vx += (dx * this.speed * resa - this.vx) * AVVIO;
    this.vy += (dy * this.speed * resa - this.vy) * AVVIO;
    if (!dx && !dy && Math.hypot(this.vx, this.vy) < 0.08) this.vx = this.vy = 0;
    const { vx, vy } = this, daX = this.x, daY = this.y;
    if (vx) { if (libero(this.x + vx, this.y)) this.x += vx; else this.vx = 0; }
    if (vy) { if (libero(this.x, this.y + vy)) this.y += vy; else this.vy = 0; }
    // Se il varco sta dalla parte opposta smette di spingere contro lo spigolo, altrimenti resterebbe lì in bilico.
    // Un asse è bloccato e sull'altro non ci si muove abbastanza: cerca il varco più vicino, prima dal lato verso cui si va
    const passo = Math.hypot(vx, vy) * FIANCO;
    if (passo < 0.2) return;
    if (this.vx !== vx && Math.abs(this.y - daY) < passo) this.aggira(Math.sign(vy) || 1, passo, (l) => libero(daX + vx, this.y + l), (l) => (libero(this.x, this.y + l) ? ((this.y += l), l * vy < 0 && (this.vy = 0), true) : false));
    if (this.vy !== vy && Math.abs(this.x - daX) < passo) this.aggira(Math.sign(vx) || 1, passo, (l) => libero(this.x + l, daY + vy), (l) => (libero(this.x + l, this.y) ? ((this.x += l), l * vx < 0 && (this.vx = 0), true) : false));
  }

  // Scivola di lato di un passo se poco più in là, da una parte o dall'altra, la via è libera
  private aggira(prima: number, passo: number, varco: (l: number) => boolean, sposta: (l: number) => boolean) {
    for (let l = 2; l <= SCIVOLO; l += 3) for (const verso of [prima, -prima]) if (varco(l * verso)) { sposta(Math.min(passo, l) * verso); return; }
  }

  // Dice se può superare gli ostacoli bassi: è abbastanza in alto
  get sopra(): boolean {
    return this.z >= ALTO_BASSI - 3;
  }

  // Salta, se è a terra e ha fiato
  salta() {
    if (this.vz || this.stamina < COSTO_SALTO) return;
    this.vz = SALTO;
    this.stamina -= COSTO_SALTO;
  }

  // Porta avanti salto e arrampicata: "appoggio" è l'altezza di ciò che ha sotto i piedi, "davanti" dice se spinge contro un ostacolo basso
  solleva(appoggio: number, davanti: boolean) {
    this.spinge = davanti && !this.vz ? this.spinge + 1 : 0;
    if (this.spinge > ATTESA_ARRAMPICATA && this.stamina >= COSTO_ARRAMPICATA) { this.vz = ARRAMPICATA; this.stamina -= COSTO_ARRAMPICATA; this.spinge = 0; }
    if (!this.vz && this.z === appoggio) return;
    this.z += this.vz;
    this.vz -= PESO;
    if (this.z <= appoggio && this.vz <= 0) { this.z = appoggio; this.vz = 0; }
  }

  // Decide se scatta e consuma fiato; restituisce quanto va più veloce
  corri(vuole: boolean): number {
    if (this.stamina <= 0) this.sfiatato = true; else if (this.stamina > RIPRESA) this.sfiatato = false;
    this.scatta = vuole && !this.sfiatato;
    if (this.scatta) this.stamina = Math.max(0, this.stamina - COSTO_SCATTO);
    return this.scatta ? SCATTO : 1;
  }

  // Aggiunge esperienza a un'abilità e la fa salire di livello
  addSkillXP(skillName: keyof typeof this.skills, amount: number) {
    const sk = this.skills[skillName];
    if (!sk) return;
    sk.xp += amount;
    if (sk.xp >= sk.maxXp) {
      sk.xp -= sk.maxXp;
      sk.level++;
      sk.maxXp = Math.floor(sk.maxXp * 1.4);
    }
  }

  // Aggiunge esperienza al personaggio e lo fa salire di livello
  addXP(amount: number) {
    this.xp += amount;
    if (this.xp >= this.maxXp) {
      this.xp -= this.maxXp;
      this.level++;
      this.maxXp = Math.floor(this.maxXp * 1.5);
      this.maxHp += 15;
      this.maxStamina += 10;
      this.maxMana += 10;
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      this.mana = this.maxMana;
    }
  }

  // Usa un oggetto dello zaino: pozione da bere o arma da impugnare
  useItem(index: number) {
    const item = this.inventory[index];
    if (!item) return;

    if (item.type === 'heal') {
      this.hp = Math.min(this.maxHp, this.hp + (item.val || 0));
      this.inventory.splice(index, 1);
    } else if (item.type === 'mana') {
      this.mana = Math.min(this.maxMana, this.mana + (item.val || 0));
      this.inventory.splice(index, 1);
    } else if (item.power) {
      const oldWpn = this.weapon;
      this.weapon = item;
      this.inventory[index] = oldWpn;
    }
  }

  // Recupera vigore e mana e fa finire l'attacco in corso
  update() {
    if (this.stamina < this.maxStamina) this.stamina = Math.min(this.maxStamina, this.stamina + 0.25);
    if (this.mana < this.maxMana) this.mana = Math.min(this.maxMana, this.mana + 0.15);

    if (this.isAttacking) {
      this.attackTimer--;
      if (this.attackTimer <= 0) this.isAttacking = false;
    }
  }
}
