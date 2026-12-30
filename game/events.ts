import * as THREE from 'three';

const ASK = ['меня убили без причины, накажите', 'застрял в текстурах, помогите', 'игрок ездит по тротуару на машине', 'где получить паспорт?', 'пропали деньги после покупки', 'ОПГ стреляют у банка', 'можно сменить ник?'];
const LOOP: [number, number][] = [[-200, -200], [200, -200], [200, 200], [-200, 200]];

export function createEvents(c: any) {
  const reports: { from: string; text: string; bot?: any }[] = [];
  const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  let ask = 5, wait = 45, shot = 0, fight = 0, attacked = false;
  let convoy: THREE.Group[] = [], crew: { b: any; from: THREE.Vector3; side: number }[] = [];

  function vehicle(color: number, stripe: number, name: string, truck: boolean) {
    const g = new THREE.Group();
    c.box(0, 0.8, 0, 2.1, 0.7, truck ? 5.5 : 4.2, color, g);
    c.box(0, 1.7, truck ? 1.7 : -0.2, 2, 1.1, truck ? 1.8 : 2.2, color, g);
    if (truck) c.box(0, 1.9, -1, 2.2, 1.5, 3.2, 0x5a6b3a, g);
    c.box(0, 0.85, 0, 2.14, 0.2, truck ? 5.52 : 4.22, stripe, g);
    for (const x of [-1, 1]) for (const z of [-1.6, 1.6]) c.box(x, 0.45, z, 0.35, 0.85, 0.85, 0x17181c, g);
    const tag = c.label([name]);
    tag.scale.set(4, 1, 1);
    tag.position.y = 3.4;
    g.add(tag);
    c.scene.add(g);
    return g;
  }
  // патрули: едут по кругу с мигалками
  const patrols = ['МВД', 'ДПС', 'МВД', 'ДПС'].map((name, i) => {
    const g = vehicle(0xf2f4f8, name === 'ДПС' ? 0x2f8f5a : 0x1f3a73, `Патруль ${name}`, false);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.3), new THREE.MeshBasicMaterial());
    lamp.position.set(0, 2.35, -0.2);
    g.add(lamp);
    g.position.set(LOOP[i][0], 0, LOOP[i][1]);
    return { g, lamp, next: (i + 1) % 4 };
  });

  function tracer(a: THREE.Vector3, b: THREE.Vector3) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone().setY(1.4), b.clone().setY(1.2)]), new THREE.LineBasicMaterial({ color: 0xffe08a }));
    c.scene.add(line);
    setTimeout(() => { c.scene.remove(line); line.geometry.dispose(); }, 90);
  }
  function attack() {
    attacked = true;
    fight = 22;
    const x = convoy[0].position.x;
    const free = (names: string[]) => c.bots.filter((b: any) => names.includes(b.f.name) && !b.frozen && !b.incar && !b.jail && !b.follow).slice(0, 6);
    const put = (list: any[], side: number) => list.forEach((b: any, i: number) => {
      crew.push({ b, from: b.g.position.clone(), side });
      b.event = true;
      b.g.position.set(x - 14 + i * 5, 0, side * (8 + (i % 2) * 2));
    });
    put(free(['Армия']), -1);
    put(free(['ОПГ', 'Мафия']), 1);
    c.print('ВНИМАНИЕ', `ОПГ напали на военную колонну! Место: x ${x.toFixed(0)}, z 0`);
  }
  function finish() {
    const alive = (side: number) => crew.filter((m) => m.side === side && !m.b.down).length;
    c.print('ВНИМАНИЕ', alive(1) > alive(-1) ? 'ОПГ ограбили колонну и ушли с ящиками оружия' : 'Военные отбили колонну');
    for (const m of crew) { m.b.event = false; m.b.down = 0; m.b.g.rotation.z = 0; m.b.g.position.copy(m.from); }
    crew = [];
  }

  function update(dt: number) {
    const player = c.player();
    if (!player) return;
    if ((ask -= dt) <= 0) {
      ask = 30;
      const b = pick<any>(c.bots);
      if (b && reports.length < 8) { reports.push({ from: b.name, text: pick(ASK), bot: b }); if (c.founder()) c.print('Репорт', `Новое обращение от ${b.name}. Меню Esc, «Список репортов»`); }
    }
    for (const p of patrols) {
      const [tx, tz] = LOOP[p.next], pos = p.g.position, dx = tx - pos.x, dz = tz - pos.z, d = Math.hypot(dx, dz);
      if (d < 1) p.next = (p.next + 1) % 4;
      else { const s = Math.min(d, 11 * dt); pos.x += (dx / d) * s; pos.z += (dz / d) * s; p.g.rotation.y = Math.atan2(dx, dz); }
      p.lamp.material.color.setHex(performance.now() % 600 < 300 ? 0x2457ff : 0xff2020);
      p.g.visible = !c.st.room && pos.distanceTo(player.position) < 200;
    }
    if (!convoy.length) {
      if ((wait -= dt) > 0) return;
      convoy = [0, 1, 2].map((i) => { const g = vehicle(0x4b5d2a, 0x2c3618, i === 1 ? 'Военная поставка' : 'Военная колонна', true); g.position.set(-300 - i * 12, 0, 2.6); g.rotation.y = Math.PI / 2; return g; });
      attacked = false;
      c.print('Рация', '[D] Армия: военная колонна с поставкой выехала по главной дороге');
      return;
    }
    if (fight > 0) {
      fight -= dt;
      if ((shot -= dt) <= 0) {
        shot = 0.18;
        const a = pick(crew), foes = crew.filter((m) => m.side !== a?.side && !m.b.down);
        if (a && !a.b.down && foes.length) {
          const t = pick(foes);
          a.b.g.lookAt(t.b.g.position);
          tracer(a.b.g.position, t.b.g.position);
          if (Math.random() < 0.07) { t.b.down = 30; t.b.g.rotation.z = Math.PI / 2; }
        }
      }
      if (fight <= 0) finish();
      return;
    }
    for (const g of convoy) { g.position.x += 9 * dt; g.visible = !c.st.room && g.position.distanceTo(player.position) < 220; }
    if (!attacked && convoy[0].position.x > -120) attack();
    if (convoy[2].position.x > 320) { for (const g of convoy) c.scene.remove(g); convoy = []; wait = 150; }
  }
  return { update, reports };
}
