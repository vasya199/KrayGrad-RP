import * as THREE from 'three';

const COPS = ['МВД', 'ГИБДД', 'Росгвардия'], GANGS = ['ОПГ', 'Мафия', 'Картель'];
export function createBotAI(c: any) {
  let next = 20, fight = 0, shot = 0, hurt = 0, fighters: any[] = [];
  const busy = (b: any) => b.follow || b.frozen || b.incar || b.down || b.flee || b.jail || b.spin || b.event;
  const tracer = (a: THREE.Vector3, b: THREE.Vector3) => {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone().setY(1.4), b.clone().setY(1.2)]), new THREE.LineBasicMaterial({ color: 0xffe08a }));
    c.scene.add(line);
    setTimeout(() => { c.scene.remove(line); line.geometry.dispose(); }, 80);
  };
  // идём к точке шагом; возвращает true, когда дошли
  function walk(b: any, x: number, z: number, speed: number, dt: number) {
    const p = b.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.5) return true;
    const step = Math.min(d, speed * dt);
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
    b.g.rotation.y = Math.atan2(dx, dz);
    return false;
  }
  function startFight() {
    const gang = c.bots.filter((b: any) => GANGS.includes(b.f.name) && !busy(b)).slice(0, 3);
    const cops = c.bots.filter((b: any) => COPS.includes(b.f.name) && !busy(b)).slice(0, 3);
    if (!gang.length || !cops.length) return;
    fighters = [...gang.map((b: any, i: number) => ({ b, x: -12, z: 127 + i * 2, side: 0 })), ...cops.map((b: any, i: number) => ({ b, x: 12, z: 127 + i * 2, side: 1 }))];
    for (const f of fighters) f.b.g.position.set(f.x, 0, f.z);
    fight = 15;
    c.print('ВНИМАНИЕ', 'Перестрелка ОПГ и полиции на улице Бандитской (x 0, z 128)!');
  }
  function update(dt: number) {
    const player = c.player(), st = c.st;
    if ((next -= dt) <= 0) { next = 90; startFight(); }
    if (fight > 0) {
      fight -= dt;
      if ((shot -= dt) <= 0) {
        shot = 0.25;
        const a = fighters[Math.floor(Math.random() * fighters.length)];
        const foes = fighters.filter((f) => f.side !== a.side && !f.b.down);
        if (!a.b.down && foes.length) {
          const t = foes[Math.floor(Math.random() * foes.length)];
          a.b.g.lookAt(t.b.g.position);
          tracer(a.b.g.position, t.b.g.position);
          if (Math.random() < 0.08) { t.b.down = 6; t.b.g.rotation.z = Math.PI / 2; }
        }
      }
      if (fight <= 0) { c.print('Действия', 'Перестрелка закончилась'); fighters = []; }
    }
    const fighting = new Set(fighters.map((f) => f.b));
    for (const b of c.bots) {
      if (busy(b) || fighting.has(b)) continue;
      // каждый бот ходит по своему участку к случайной точке
      b.goal ??= { x: b.home.x + Math.random() * 70 - 35, z: b.home.z + Math.random() * 1.2 - 0.6 };
      if (walk(b, b.goal.x, b.goal.z, COPS.includes(b.f.name) ? 2.4 : 1.5, dt)) b.goal = null;
    }
    // полиция стреляет по игроку в розыске
    if (!player || st.room || !st.wanted || st.gm || st.hp <= 0 || (hurt -= dt) > 0) return;
    const cop = c.bots.find((b: any) => COPS.includes(b.f.name) && !b.down && !b.frozen && b.g.position.distanceTo(player.position) < 25);
    if (!cop) return;
    hurt = 1.5;
    tracer(cop.g.position, player.position);
    if (st.armour > 0) st.armour = Math.max(0, st.armour - 10); else st.hp -= 8;
  }
  return { update };
}
