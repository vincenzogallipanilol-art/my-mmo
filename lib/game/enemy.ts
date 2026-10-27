export class Enemy {
  x: number;
  y: number;
  type: string;
  name: string;
  width: number;
  height: number;
  maxHp: number;
  hp: number;
  speed: number;
  damage: number;
  color: string;
  attackCooldown: number;

  constructor(x: number, y: number, type: string = 'bandit') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.attackCooldown = 0;

    if (type === 'dragon') {
      this.name = 'Drago Anziano';
      this.width = 40;
      this.height = 40;
      this.maxHp = 250;
      this.hp = 250;
      this.speed = 1.6;
      this.damage = 18;
      this.color = '#e74c3c';
    } else if (type === 'draugr') {
      this.name = 'Draugr Inquieto';
      this.width = 24;
      this.height = 24;
      this.maxHp = 80;
      this.hp = 80;
      this.speed = 1.9;
      this.damage = 10;
      this.color = '#7f8c8d';
    } else {
      this.name = 'Bandito';
      this.width = 24;
      this.height = 24;
      this.maxHp = 45;
      this.hp = 45;
      this.speed = 2.2;
      this.damage = 6;
      this.color = '#e67e22';
    }
  }

  update(player: any, checkTileCollision: Function) {
    if (this.attackCooldown > 0) this.attackCooldown--;

    const dist = Math.hypot(player.x - this.x, player.y - this.y);

    if (dist < 260 && dist > 20) {
      const dx = (player.x - this.x) / dist;
      const dy = (player.y - this.y) / dist;

      const nextX = this.x + dx * this.speed;
      const nextY = this.y + dy * this.speed;

      if (!checkTileCollision(nextX, this.y, this.width, this.height)) this.x = nextX;
      if (!checkTileCollision(this.x, nextY, this.width, this.height)) this.y = nextY;
    }

    if (dist <= 26 && this.attackCooldown <= 0) {
      this.attackCooldown = 50;
      const defense = player.armor ? player.armor.defense : 0;
      const effectiveDmg = Math.max(1, this.damage - defense);
      player.hp = Math.max(0, player.hp - effectiveDmg);
    }
  }
}
