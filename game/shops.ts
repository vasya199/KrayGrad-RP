import * as THREE from 'three';
import { GUNS, CATS, model } from './weapons';

type Row = [string, number, () => unknown];
// свои модели: имя, цена, макс. скорость (м/с), цвет, длина, высота кабины
export const DEALERS: [string, number, number, number, number, number, string?][][] = [
  [['Степняк 2107', 100000, 20, 0x8a2f2f, 3.6, 0.65], ['Логика', 450000, 24, 0x9aa3ad, 3.9, 0.7], ['Шестёрка 07', 180000, 21, 0x7a1f2b, 3.7, 0.65], ['Прима', 420000, 27, 0x3a3f4a, 4, 0.6], ['Солнце', 700000, 26, 0x2f6fb0, 3.9, 0.65], ['Вектор Спорт', 950000, 30, 0xd35400, 3.8, 0.5, 'sport'], ['Трудяга Пикап', 800000, 23, 0x3d6b45, 4.8, 0.8, 'pickup']],
  [['Камея 35', 1500000, 30, 0x1d1f24, 4.5, 0.65], ['Бавар 5', 3200000, 34, 0x274b7a, 4.6, 0.6], ['Камея 3.5', 2600000, 35, 0xe9e9ea, 4.6, 0.6], ['Квадро RS', 7800000, 44, 0x30343a, 4.7, 0.5, 'sport'], ['Тайга Кросс', 4000000, 30, 0x33503a, 4.4, 1], ['Сапсан GT', 5500000, 38, 0xb01e28, 4.5, 0.5, 'sport'], ['Атлант 4x4', 6500000, 32, 0x8a7a5a, 4.7, 1.05, 'suv']],
  [['Глыба 63', 10000000, 36, 0x111214, 4.4, 1.15], ['Молния V12', 25000000, 48, 0xe8c21a, 4.3, 0.4], ['Кортеж Люкс', 90000000, 40, 0x1a1030, 5.6, 0.8, 'suv'], ['Бавар 5 CS', 14000000, 42, 0x3a5f4a, 4.7, 0.6], ['Фантом RS', 40000000, 55, 0x6a1b9a, 4.4, 0.38, 'sport'], ['Император', 60000000, 40, 0x0b0b0d, 5.8, 0.7]],
];
const FORCE = ['МВД', 'ФСБ', 'Росгвардия', 'ГИБДД', 'ФСО', 'ВП', 'Армия'];

export function createShops(c: any) {
  const $ = (id: string) => document.getElementById(id) as HTMLElement;
  const st = c.st;
  let target: any = null, current = '', gunModel: THREE.Group | null = null, ready = false, lastShot = 0, audio: AudioContext | undefined;
  const names = ['СТО и тюнинг', 'Автосалон «Эконом»', 'Автосалон «Комфорт»', 'Автосалон «Люкс»', 'Магазин 24/7', 'Магазин одежды', 'Аксессуары', 'Оружейный'];
  const points = names.map((name, i) => ({ name, x: (i < 4 ? 1 : -1) * [150, 175, 225, 250][i % 4], z: -9.5 }));
  points.splice(4); // магазины теперь разбросаны по районам
  points.forEach((p, i) => {
    c.box(p.x, 3, -18, 16, 6, 9, [0xd98a2b, 0x8fa8bf, 0x55657a, 0x2b2b33, 0x3f8f5a, 0xb0607a, 0x7a62a8, 0x5a5f45][i]);
    c.walls.push({ x: p.x, z: -18, w: 16, d: 9, h: 6 });
    c.box(p.x, 1.4, -13.45, i ? 2.6 : 6, 2.8, 0.12, 0x1c1c20);
    if (!i) c.box(p.x, 0.15, p.z, 3, 0.12, 5, 0x6d7076); // подъёмник
    const sign = c.label([p.name]);
    sign.scale.set(12, 3, 1);
    sign.position.set(p.x, 6.6, -13);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(i ? 1.3 : 3, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: i ? 0x39d0ff : 0xffb020 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(p.x, 0.2, p.z);
    c.scene.add(sign, ring);
  });
  const KINDS = [['24/7', 0x3f8f5a], ['Одежда', 0xb0607a], ['Аксессуары', 0x7a62a8], ['Оружейный', 0x5a5f45], ['АЗС', 0xd23b2f], ['Банкомат', 0x2457c5]] as const;
  const net: { k: number; x: number; z: number }[] = [];
  const signs = KINDS.map(([n]) => { const s = c.label([n, 'E']); s.scale.set(6, 1.5, 1); return s; });
  const list: [number, number, number, number][] = []; // вид, x, z, дорога
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
    const xs = sx ? [40, 110, 160, 235, 310, 440].map((x) => x * sx) : [-118, -64, -40, 40, 64, 118];
    const rows = sz ? [200, 350, 480].map((v) => [v * sz + 10, v * sz]) : [[-60, -70], [60, 70], [80, 70]];
    for (let n = 0; n < 10; n++) { const s = (n * 7) % 18, [z, road] = rows[Math.floor(s / 6)]; list.push([n % 5, xs[s % 6], z, road]); }
    for (let n = 0; n < 2; n++) list.push([5, xs[2 + n] + 14, (rows[0][1]) - 7, rows[0][1]]);
  }
  for (const [k, x, z, road] of list) {
    const dir = Math.sign(z - road);
    if (k < 4) {
      c.box(x, 2, z, 8, 4, 6, KINDS[k][1]);
      c.box(x, 1.5, z - dir * 3.05, 5, 2.2, 0.1, 0x9fd4f0);
      c.box(x, 1.1, z - dir * 3.1, 1.2, 2.2, 0.1, 0x2a2018);
      c.walls.push({ x, z, w: 8, d: 6, h: 4 });
    } else if (k === 4) {
      c.box(x, 4, z, 9, 0.4, 6, KINDS[k][1]);
      for (const dx of [-4, 4]) c.box(x + dx, 2, z, 0.3, 4, 0.3, 0xdddddd);
      for (const dx of [-1.5, 1.5]) c.box(x + dx, 0.8, z, 0.6, 1.6, 0.5, 0xf2f2f2);
    } else c.box(x, 1, z, 1, 2, 0.7, KINDS[k][1]);
    const p = { k, x, z: road + dir * 5.8 };
    net.push(p);
    c.box(x, 0.12, p.z, 1.2, 0.14, 1.2, 0xffd21f);
    const s = signs[k].clone();
    s.position.set(x, k === 5 ? 2.8 : 5.2, z - dir * 3);
    c.scene.add(s);
  }
  function openNet(k: number) {
    if (k < 4) return open(4 + k);
    const me = c.me();
    if (k === 4) return menu('АЗС', [['Полный бак', 2000, () => c.refuel()], ['Канистра', 800, () => { me.inv.push('Канистра'); c.redraw(); }]]);
    const move = (sum: number) => () => { if (sum > me.cash || -sum > me.bank) return msg('Недостаточно денег'); me.cash -= sum; me.bank += sum; msg(`На счёте ${me.bank} ₽, наличные ${me.cash} ₽`); };
    menu('Банкомат', [['Положить 10 000', 0, move(10000)], ['Снять 10 000', 0, move(-10000)]]);
  }
  const nearest = (k: number) => () => {
    const p = c.player().position;
    const best = net.filter((n) => n.k === k).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    target = { ...best, name: KINDS[k][0] };
    c.close();
  };
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3df0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, fog: false }));
  beacon.visible = false;
  c.scene.add(beacon);

  const msg = (t: string) => { c.print('Сервер', t); $('smsg').textContent = t; };
  function pay(price: number) {
    const me = c.me();
    if (me.cash + me.bank < price) { msg(`Не хватает денег: нужно ${price} ₽ (для проверки: /givemoney 30000000)`); return false; }
    const fromCash = Math.min(me.cash, price);
    me.cash -= fromCash;
    me.bank -= price - fromCash;
    c.save();
    return true;
  }
  function menu(title: string, rows: Row[]) {
    $('shop').className = 'panel';
    $('stitle').textContent = title;
    $('smsg').textContent = '';
    $('slist').textContent = '';
    for (const [text, price, run] of rows) {
      const b = document.createElement('button');
      b.textContent = price ? `${text}: ${price.toLocaleString('ru-RU')} ₽` : text;
      b.onclick = () => { if (!price || pay(price)) { run(); c.save(); if (price) msg(`Готово: ${text}`); } };
      $('slist').append(b);
    }
    c.open('shop');
  }
  const item = (n: string, price: number): Row => [n, price, () => { c.me().inv.push(n); c.redraw(); }];
  function paint(color: number) {
    const k = c.kroha;
    c.car()?.traverse((o: any) => { if (o.material?.color?.getHex() === k.color) { o.material = o.material.clone(); o.material.color.setHex(color); } });
    k.color = color;
    c.me().car = { ...k };
  }
  function neon() {
    const car = c.car();
    if (!car || car.getObjectByName('neon')) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, c.kroha.len + 1), new THREE.MeshBasicMaterial({ color: 0x8a3dff, transparent: true, opacity: 0.6 }));
    m.name = 'neon';
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.12;
    car.add(m);
  }
  function give(name: string) {
    const g = GUNS[name] ? name : Object.keys(GUNS).find((k) => k.toLowerCase() === name.toLowerCase()) ?? 'Пистолет';
    if (GUNS[g].armour) { st.armour = GUNS[g].armour; return msg(`Надет: ${g}`); }
    const guns = (c.me().guns ??= {});
    guns[g] ??= { clip: GUNS[g].mag, ammo: 0 };
    guns[g].ammo += GUNS[g].mag * 4;
    c.save();
    msg(`Оружие: ${g}. Клавиши 1–5 или колёсико`);
  }
  const clothes = (n: string, color: string): Row => [n, 5000, () => { c.me().color = color; c.refresh(); }];
  const wear = (n: string, price: number): Row => [n, price, () => { (c.me().acc ??= []).push(n); c.refresh(); }];
  function open(i: number) {
    const k = c.kroha, tune = (key: string, val: unknown) => () => { k[key] = val; c.me().car = { ...k }; };
    const needCar = (rows: Row[]) => (c.car() ? rows : []);
    if (i === 0) {
      menu(c.car() ? 'СТО и тюнинг' : 'СТО: сначала вызовите машину', needCar([
        ['Починить и заправить', 2000, () => c.refuel()],
        ...['В888ВВ 777', 'А777АА 96', 'О001ОО 99'].map((n): Row => [`Номер ГИБДД: ${n}`, 100000, tune('plate', n)]),
        ['Мигалка / СГУ (для служебных)', 50000, () => (['МВД', 'ГИБДД', 'ФСБ', 'МЧС', 'Росгвардия'].includes(c.factions[c.me().faction]?.name) ? tune('siren', true)() : msg('Только для службы'))],
        ...([['Золотые диски', 0xd4a017], ['Красные диски', 0xc62828]] as const).map(([n, col]): Row => [n, 20000, () => c.car()?.traverse((o: any) => { if (o.geometry?.type === 'CylinderGeometry') { o.material = o.material.clone(); o.material.color.setHex(col); } })]),
        ...([['Красный', 0xc62828], ['Белый', 0xf5f5f5], ['Чёрный', 0x111111], ['Синий', 0x1e5bd6]] as const).map(([n, col]): Row => [`Покраска: ${n}`, 15000, () => paint(col)]),
        ['Двигатель Stage 1', 50000, tune('stage', 1)], ['Двигатель Stage 2', 150000, tune('stage', 2)], ['Двигатель Stage 3', 400000, tune('stage', 3)],
        ['Нитро (Shift)', 100000, tune('nitro', true)], ['Неон', 30000, () => { tune('neon', true)(); neon(); }],
      ]));
    } else if (i < 4) {
      menu(names[i], DEALERS[i - 1].map(([name, price, top, color, len, tall, body]): Row => [`${name}, ${Math.round(top * 3.6)} км/ч`, price, () => {
        st.locked = st.off = false;
        c.addCar({ name, top, color, len, tall, body });
      }]));
    } else if (i === 4) menu(names[i], [['Еда (голод +40)', 300, () => (st.food = Math.min(100, st.food + 40))], item('Вода', 100), item('Аптечка', 1500), item('Ремкомплект', 2500), item('Канистра', 800), item('Маска', 500), item('Сим-карта', 200), ['Ограбить кассу', 0, () => { c.close(); c.rob('Магазин 24/7'); }]]);
    else if (i === 5) menu(names[i], [clothes('Деловой костюм', '#22252e'), clothes('Спортивка', '#1f6fd0'), clothes('Уличная одежда', '#4c6b3c'), clothes('Красная куртка', '#b83b3b'), ...([['Летняя', 'summer'], ['Зимняя', 'winter'], ['Парадная', 'parad']] as const).map(([n, v]): Row => [`Служебная форма: ${n}`, 0, () => (st.form = v)])]);
    else if (i === 6) menu(names[i], [wear('Очки', 4000), wear('Часы', 25000), wear('Рюкзак', 7000), wear('Кейс', 9000)]);
    else menu(names[i], [['Лицензия на оружие', 20000, () => (c.me().license = true)], ['Бронежилет', 15000, () => (st.armour = 100)],
      ...CATS.map(([cat, title]): Row => [title, 0, () => menu(title, Object.entries(GUNS).filter(([, g]) => g.cat === cat).map(([n, g]): Row => [n, g.price, () => give(n)]))])]);
  }
  const gps = () => menu('GPS: куда едем?', [...KINDS.map(([n], k): Row => [`Ближайший: ${n}`, 0, nearest(k)]), ...points.map((p): Row => [p.name, 0, () => { target = p; c.close(); }]), ['Выключить маршрут', 0, () => { target = null; c.close(); }]]);
  $('sclose').onclick = () => c.close();

  function equip(name: string) {
    current = current === name || !c.me().guns?.[name] ? '' : name;
    gunModel?.removeFromParent();
    gunModel = null;
  }
  function reload() {
    const g = current && c.me().guns[current];
    if (!g) return;
    const n = Math.min(GUNS[current].mag - g.clip, g.ammo);
    g.clip += n;
    g.ammo -= n;
  }
  function sound() {
    audio ??= new AudioContext();
    const buf = audio.createBuffer(1, audio.sampleRate * 0.15, audio.sampleRate);
    buf.getChannelData(0).forEach((_, i, d) => (d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3));
    const src = audio.createBufferSource(), gain = audio.createGain();
    src.buffer = buf;
    gain.gain.value = (c.s.master / 100) * (c.s.effects / 100) * 0.4;
    src.connect(gain).connect(audio.destination);
    src.start();
  }
  function flash(obj: THREE.Object3D, ms: number) { c.scene.add(obj); setTimeout(() => c.scene.remove(obj), ms); }
  function shoot() {
    const w = GUNS[current], g = c.me().guns[current], now = performance.now();
    if (now - lastShot < w.delay) return;
    if (w.mag && !g.clip) return reload();
    lastShot = now;
    if (w.mag) g.clip--;
    const from = c.player().position.clone().setY(c.player().position.y + 1.5);
    for (let n = 0; n < (w.pellets ?? 1); n++) {
      const dir = c.camera.getWorldDirection(new THREE.Vector3());
      dir.x += (Math.random() - 0.5) * w.spread;
      dir.y += (Math.random() - 0.5) * w.spread;
      const ray = new THREE.Ray(c.camera.position, dir.normalize());
      let end = ray.at(w.range, new THREE.Vector3()), best = Infinity;
      for (const b of c.bots) {
        const at = b.g.position.clone().setY(1.2), d = at.distanceTo(from);
        if (!b.down && d < w.range && d < best && ray.distanceSqToPoint(at) < 0.5) { best = d; end = at; b.hit = true; }
      }
      if (w.mag) flash(new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, end]), new THREE.LineBasicMaterial({ color: 0xffe08a })), 60);
    }
    for (const b of c.bots) {
      if (b.hit) { b.hit = false; b.down = 6; b.g.rotation.z = Math.PI / 2; }
      else if (w.mag && b.g.position.distanceTo(from) < 40) {
        if (FORCE.includes(b.f.name)) b.follow = true; else b.flee = 5;
      }
    }
    if (w.mag) {
      sound();
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.15), new THREE.MeshBasicMaterial({ color: 0xffc040 }));
      f.position.copy(from).addScaledVector(c.camera.getWorldDirection(new THREE.Vector3()), 0.9);
      flash(f, 50);
    }
  }
  const free = () => c.player() && !c.busy();
  addEventListener('mousedown', (e) => { if (e.button === 0 && (e.target as HTMLElement).id === 'view' && current && free()) shoot(); });
  addEventListener('wheel', (e) => {
    const own = Object.keys(c.me()?.guns ?? {});
    if (free() && own.length) equip(own[(own.indexOf(current) + (e.deltaY > 0 ? 1 : own.length - 1)) % own.length]);
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !$('shop').hidden) return c.close();
    if (e.repeat || !free()) return;
    const n = Number(e.code.replace('Digit', ''));
    if (n >= 1 && n <= 5) equip(Object.keys(c.me().guns ?? {})[n - 1]);
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyE') {
      const i = points.findIndex((p, k) => c.player().position.distanceTo(new THREE.Vector3(p.x, 0, p.z)) < (k ? 2.5 : 4.5));
      if (i >= 0) return open(i);
      const n = net.find((n) => Math.hypot(c.player().position.x - n.x, c.player().position.z - n.z) < 2.5);
      if (n) openNet(n.k);
    }
  });

  function update(dt: number) {
    const me = c.me(), player = c.player();
    if (!player || !me) return;
    if (!ready) { ready = true; if (me.car) Object.assign(c.kroha, me.car); }
    const k = c.kroha, own = c.car() && c.carName() === k.name;
    st.max = own ? (k.top ?? 18) * (1 + 0.15 * (k.stage ?? 0)) * (k.nitro && c.keys.has('ShiftLeft') ? 1.4 : 1) : 24;
    if (own && k.neon) neon();
    st.armed = !!current && !c.driving();
    const arm = c.arm();
    if (current && arm && gunModel?.parent !== arm) {
      gunModel?.removeFromParent();
      gunModel = new THREE.Group();
      model(c.box, gunModel, GUNS[current]);
      arm.add(gunModel);
    }
    if (st.armed && arm) { arm.rotation.x = -1.57; player.rotation.y = c.yaw() + Math.PI; }
    // аксессуары на персонаже
    if (me.acc?.length && !player.userData.acc) {
      player.userData.acc = true;
      if (me.acc.includes('Очки')) c.box(0, 1.87, 0.23, 0.3, 0.07, 0.04, 0x0c0c10, player);
      if (me.acc.includes('Часы') && c.leftArm()) c.box(0, -0.55, 0, 0.22, 0.07, 0.22, 0xe0b030, c.leftArm());
      if (me.acc.includes('Рюкзак')) c.box(0, 1.25, -0.32, 0.45, 0.55, 0.25, 0x3a4a2a, player);
      if (me.acc.includes('Кейс') && c.leftArm()) c.box(0, -0.9, 0, 0.1, 0.3, 0.45, 0x5a3a20, c.leftArm());
    }
    for (const b of c.bots) {
      if (b.down) { b.down = Math.max(0, b.down - dt); if (!b.down) b.g.rotation.z = 0; b.follow = false; }
      else if (b.flee) {
        b.flee = Math.max(0, b.flee - dt);
        const away = b.g.position.clone().sub(player.position).setY(0).normalize();
        b.g.position.addScaledVector(away, dt * 5);
      }
    }
    beacon.visible = !!target;
    if (target) {
      beacon.position.set(target.x, 60, target.z);
      const d = Math.hypot(target.x - player.position.x, target.z - player.position.z);
      // куда повернуть относительно камеры
      const a = Math.atan2(target.x - player.position.x, target.z - player.position.z) - c.yaw() - Math.PI;
      const arrow = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
      $('route').textContent = `${arrow} ${target.name}: ${d.toFixed(0)} м`;
      if (d < 4) target = null;
    } else $('route').textContent = '';
    const g = current && me.guns[current];
    $('ammo').textContent = g ? `${current}  ${GUNS[current].mag ? `${g.clip} / ${g.ammo}` : ''}` : '';
    $('cross').hidden = !st.armed;
  }
  return { update, points, gps, give, open, menu, equip, armed: () => !!current, route: (p: any) => { target = p; }, target: () => target };
}
