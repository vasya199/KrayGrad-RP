import * as THREE from 'three';

export function createHud(c: any) {
  const $ = (id: string) => document.getElementById(id)!;
  const st = c.st;
  const map = $('radar') as HTMLCanvasElement, g = map.getContext('2d')!;
  const schools = [['Школа №1', 300, 'Школа'], ['Школа №2', -300, 'Школа'], ['Университет Крайграда', 325, 'Университет'], ['Технический университет', -325, 'Университет']] as const;
  for (const [name, x, type] of schools) {
    c.box(x, type === 'Школа' ? 4 : 6, -18, 18, type === 'Школа' ? 8 : 12, 9, type === 'Школа' ? 0xd9a35c : 0x8c4a3c);
    c.walls.push({ x, z: -18, w: 18, d: 9, h: 12 });
    c.box(x, 1.4, -13.45, 2.6, 2.8, 0.12, 0x2a2018);
    c.box(x, 0.12, -9.5, 2, 0.1, 2, 0xffd21f);
    const sign = c.label([name, 'E: учиться']);
    sign.scale.set(10, 2.5, 1);
    sign.position.set(x, type === 'Школа' ? 10 : 14, -13);
    c.scene.add(sign);
  }
  const rain = new THREE.BufferGeometry();
  rain.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 4500 }, (_, i) => Math.random() * (i % 3 === 1 ? 20 : 50) - (i % 3 === 1 ? 0 : 25)), 3));
  const drops = new THREE.Points(rain, new THREE.PointsMaterial({ color: 0xaac8ff, size: 0.08 }));
  drops.visible = false;
  c.scene.add(drops);
  const dayColor = new THREE.Color(0xc4d9ea), nightColor = new THREE.Color(0x141b2b);
  let study = '', left = 0, pay = 3600, saving = 0, loaded = false;
  st.clock = 12;
  st.weather = 'ясно';

  function payday() {
    const me = c.me();
    const base = 5000 + (me.faction != null ? me.rank * 1500 : 0);
    const bonus = me.diplomas?.length ? 1.25 : 1;
    const sum = Math.round(base * bonus * (st.x2 ? 2 : 1) * (me.vip ? 2 : 1));
    me.bank += sum;
    c.save();
    c.print('PayDay', `На счёт зачислено ${sum} ₽`);
  }
  function begin(type: string) {
    if (c.me().diplomas?.includes(type)) return c.print('Сервер', `Диплом (${type}) уже есть`);
    study = type;
    left = type === 'Школа' ? 10 : 20;
    c.print('Сервер', `Учёба началась: ${left} секунд`);
  }
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE' || e.repeat || !c.player() || c.busy() || study) return;
    const p = c.player().position;
    const s = schools.find(([, x]) => Math.hypot(p.x - x, p.z + 9.5) < 3);
    if (!s) return;
    if (c.me().diplomas?.includes(s[2])) return c.print('Сервер', `Диплом (${s[2]}) уже есть`);
    study = s[2];
    left = study === 'Школа' ? 10 : 20;
    c.print('Сервер', `Учёба началась: ${left} секунд. Не уходите далеко`);
  });

  function radar() {
    const p = c.player().position, k = 1.3, W = map.width, H = map.height;
    const X = (x: number) => W / 2 + (x - p.x) * k, Y = (z: number) => H / 2 + (z - p.z) * k;
    g.fillStyle = '#38573a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#6b6f76';
    for (const v of [-480, -350, -200, -70, 0, 70, 200, 350, 480]) {
      g.fillRect(X(v - 5), 0, 10 * k, H);
      g.fillRect(0, Y(v - 5), W, 10 * k);
    }
    g.fillStyle = '#c9bfae';
    for (const w of c.walls) if (w.w > 3 && Math.abs(w.x - p.x) < 110 + w.w / 2 && Math.abs(w.z - p.z) < 90) (g.fillStyle = w.water ? '#3d86c6' : '#c9bfae'), g.fillRect(X(w.x - w.w / 2), Y(w.z - w.d / 2), w.w * k, w.d * k);
    for (const b of c.bots) { g.fillStyle = b.f.color; g.fillRect(X(b.g.position.x) - 2, Y(b.g.position.z) - 2, 4, 4); }
    const t = c.target();
    if (t) {
      g.fillStyle = '#ff3df0';
      g.beginPath(); g.arc(Math.min(W - 6, Math.max(6, X(t.x))), Math.min(H - 6, Math.max(6, Y(t.z))), 6, 0, 7); g.fill();
    }
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(-c.yaw());
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(0, -8); g.lineTo(5, 6); g.lineTo(-5, 6); g.fill();
    g.restore();
  }

  function update(dt: number) {
    const me = c.me();
    if (!c.player() || !me) return;
    if (!loaded) { loaded = true; st.hp = me.hp ?? 100; st.armour = me.armour ?? 0; st.food = me.food ?? 100; me.donate ??= 0; }
    st.food = Math.max(0, st.food - dt / 20);
    if (!st.food && !st.gm) st.hp = Math.max(10, st.hp - dt / 5);
    if ((saving += dt) > 5) { saving = 0; Object.assign(me, { hp: Math.round(st.hp), armour: st.armour, food: Math.round(st.food) }); c.save(); }
    if ((pay -= dt) <= 0) { pay = 3600; payday(); }
    if (study && (left -= dt) <= 0) {
      (me.diplomas ??= []).push(study);
      c.save();
      c.print('Сервер', `Диплом получен: ${study}. Зарплата +25%`);
      study = '';
    }
    // сутки длятся 12 минут
    st.clock = (st.clock + dt / 30) % 24;
    const light = THREE.MathUtils.clamp(Math.sin(((st.clock - 6) / 12) * Math.PI) * 2, 0, 1);
    const clear = st.weather === 'ясно';
    c.sun.intensity = 0.1 + 1.7 * light * (clear ? 1 : 0.5);
    c.scene.backgroundIntensity = 0.12 + 0.88 * light * (clear ? 1 : 0.6);
    const fog = c.scene.fog as THREE.Fog;
    fog.color.lerpColors(nightColor, dayColor, light);
    fog.near = st.weather === 'туман' ? 8 : 70;
    fog.far = st.weather === 'туман' ? 60 : 180;
    drops.visible = st.weather === 'дождь' || st.weather === 'снег';
    if (drops.visible) {
      const snow = st.weather === 'снег', a = rain.attributes.position as THREE.BufferAttribute;
      (drops.material as THREE.PointsMaterial).color.set(snow ? 0xffffff : 0x9ab8ff);
      (drops.material as THREE.PointsMaterial).size = snow ? 0.16 : 0.08;
      for (let i = 0; i < a.count; i++) a.setY(i, (a.getY(i) - dt * (snow ? 2 : 18) + 20) % 20);
      a.needsUpdate = true;
      drops.position.set(c.player().position.x, 0, c.player().position.z);
    }
    if (!map.hidden) radar();
    const hh = String(Math.floor(st.clock)).padStart(2, '0');
    $('wallet').textContent = `${(me.cash + me.bank).toLocaleString('ru-RU')} ₽ | Донат: ${me.donate} | ${(st.searching && performance.now() % 800 < 400 ? '☆' : '★').repeat(Math.min(5, st.wanted))}${'☆'.repeat(5 - Math.min(5, st.wanted))} | ${hh}:00`;
    $('nickname').textContent = me.nick;
    for (const [id, v] of [['hp', st.hp], ['ar', st.armour], ['fd', st.food]] as const) $(id).style.width = `${v}%`;
  }
  return { update, payday, study: begin };
}
