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

export class Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  dirX: number;
  dirY: number;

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

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.width = 24;
    this.height = 24;
    this.speed = 3.2;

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

  update() {
    if (this.stamina < this.maxStamina) this.stamina = Math.min(this.maxStamina, this.stamina + 0.25);
    if (this.mana < this.maxMana) this.mana = Math.min(this.maxMana, this.mana + 0.15);

    if (this.isAttacking) {
      this.attackTimer--;
      if (this.attackTimer <= 0) this.isAttacking = false;
    }
  }
}
