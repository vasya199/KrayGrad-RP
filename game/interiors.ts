import * as THREE from 'three';

const Y = 500, OX = 400, OZ = 400;
export function createInteriors(c: any) {
  const st = c.st;
  const $ = (id: string) => document.getElementById(id)!;
  let room: THREE.Group | null = null, back = new THREE.Vector3(), spots: { x: number; z: number; text: string; run: () => void }[] = [], jailed: any[] = [];
  const say = (t: string) => c.print('Сервер', t);

  // входы на улице: [тип, название, x, z двери]
  const doors: [string, string, number, number][] = [
    ['mall', 'ТЦ «Крайград»', -375, -23], ['metal', 'Металлургический завод', -150, 12.3], ['auto', 'Автозавод', -175, 12.3],
    ['arms', 'Оружейный завод', -225, 12.3], ['store', 'Склады', -250, 12.3], ['flat', 'Квартира', 150, 12.3], ['villa', 'Особняк', 175, 12.3],
  ];
  for (const [t, name, x, z] of doors) {
    if (t === 'mall' || t === 'flat' || t === 'villa') continue;
    c.box(x, 4, Math.sign(z) * 18, 16, 8, 9, t === 'mall' ? 0x4f8fb8 : t === 'flat' || t === 'villa' ? 0xd8c3a0 : 0x77797f);
    c.walls.push({ x, z: Math.sign(z) * 18, w: 16, d: 9, h: 8 });
    const s = c.label([name]);
    s.scale.set(12, 3, 1);
    s.position.set(x, 9.5, z);
    c.scene.add(s);
  }
  for (const [name, t] of [['Мэрия', 'mayor'], ['Суд', 'court'], ['ФССП', 'court'], ['МВД', 'police'], ['ГИБДД', 'police'], ['ФСБ', 'police'], ['Росгвардия', 'police'], ['МЧС', 'office'], ['СМИ', 'office'], ['СК', 'office'], ['Прокуратура', 'office'], ['Армия', 'office'], ['МЗ', 'hospital'], ['Банк', 'bank']]) {
    const f = c.factions.find((x: any) => x.name === name);
    doors.push([t, name === 'Армия' ? 'Военкомат' : name, f.x + 5, f.z - Math.sign(f.z) * 5.7]);
  }
  [175, 225, 250].forEach((x) => doors.push(['dealer', 'Автосалон', x + 5, -12.3]));
  for (const [t, name, x] of [['school', 'Школа', 300], ['school', 'Школа', -300], ['uni', 'Университет', 325], ['uni', 'Университет', -325]] as const) doors.push([t, name, x + 5, -12.3]);
  for (const [, , x, z] of doors) c.box(x, 0.12, z, 1.4, 0.14, 1.4, 0xffd21f);

  const B = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) => c.box(OX + x, Y + y, OZ + z, w, h, d, color, room);
  const sign = (text: string, x: number, y: number, z: number) => {
    const s = c.label([text]);
    s.scale.set(3, 0.75, 1);
    s.position.set(OX + x, Y + y, OZ + z);
    room!.add(s);
    return s;
  };
  const person = (x: number, z: number, color: number, name: string) => {
    B(x, 0.45, z, 0.4, 0.9, 0.3, 0x2c3444);
    B(x, 1.25, z, 0.65, 0.7, 0.35, color);
    B(x, 1.85, z, 0.4, 0.4, 0.4, 0xe0b08c);
    sign(name, x, 2.6, z);
  };
  const grid = (xs: number[], zs: number[], fn: (x: number, z: number) => void) => xs.forEach((x) => zs.forEach((z) => fn(x, z)));
  const spot = (x: number, z: number, text: string, run: () => void) => {
    B(x, 0.06, z, 1.2, 0.1, 1.2, 0x39d0ff);
    sign(text, x, 1.4, z);
    spots.push({ x: OX + x, z: OZ + z, text, run });
  };
  const desk = (x: number, z: number) => { B(x, 0.75, z, 1.6, 0.1, 0.9, 0x8a5a33); B(x, 0.35, z, 1.4, 0.7, 0.1, 0x6b4426); B(x, 0.4, z + 0.9, 0.6, 0.8, 0.5, 0x3a3f4a); };
  const bars = (x: number, z: number) => { for (let i = -3; i <= 3; i += 0.5) B(x + i, 1.5, z, 0.08, 3, 0.08, 0x9aa0a8); B(x, 3, z, 6.2, 0.12, 0.12, 0x9aa0a8); };

  const build: Record<string, (a?: any, b?: any) => void> = {
    mall() {
      // фонтан
      for (const [w, y, col] of [[5, 0.3, 0xe8e4da], [4.4, 0.62, 0x3fc7f0], [1.2, 1, 0xe8e4da], [0.4, 1.8, 0x9fe4ff]]) B(0, y, 1, w, w > 4 ? 0.3 : w, w, col);
      // второй этаж с перилами
      for (const x of [-14, 14]) { B(x, 3.2, -1, 8, 0.2, 24, 0xe6e1d6); const e = x - Math.sign(x) * 4; B(e, 4.3, -1, 0.1, 0.1, 24, 0xc9b27a); for (let z = -12; z <= 10; z += 2) B(e, 3.8, z, 0.08, 1, 0.08, 0xc9b27a); }
      // витрины с манекенами
      [-10, -4, 4, 10].forEach((x, i) => { B(x, 1.6, -13.6, 5, 3.2, 0.1, 0x9fd4f0); B(x, 3.5, -13.4, 5, 0.6, 0.2, [0xd23b6a, 0x2457c5, 0x2f8a5a, 0xe0a020][i]); for (const dx of [-1.3, 1.3]) { B(x + dx, 0.5, -12.9, 0.3, 1, 0.2, 0xeeeeee); B(x + dx, 1.35, -12.9, 0.55, 0.7, 0.25, [0xb83b3b, 0x1f6fd0, 0x22252e, 0x4c6b3c][i]); B(x + dx, 1.9, -12.9, 0.28, 0.3, 0.28, 0xeeeeee); } });
      // широкая лестница
      for (let i = 0; i < 10; i++) B(8.5, 0.16 + i * 0.32, -6 - i * 0.6, 3.5, 0.32, 0.6, 0xd6d0c4);
      grid([-14, -10, -6], [-4, 0, 4], (x, z) => { B(x, 0.75, z, 1.2, 0.1, 1.2, 0xffffff); B(x, 0.35, z, 0.15, 0.7, 0.15, 0x666666); });
      grid([8, 12], [8], (x, z) => { B(x, 1, z, 1.4, 2, 1, 0x7a2fd0); B(x, 1.5, z - 0.55, 1, 0.7, 0.05, 0x30e0ff); });
      spot(-10, -8, 'Фудкорт', () => c.shop().open(4));
      spot(0, -8, 'Бутик одежды', () => c.shop().open(5));
      spot(9, -8, 'Аксессуары', () => c.shop().open(6));
      spot(10, 5, 'Игровая зона', () => say(`Ваш счёт: ${Math.floor(Math.random() * 1000)}`));
    },
    school() { this.study('Школа'); },
    uni() { this.study('Университет'); },
    study(type?: any) {
      grid([-12, -9, -6], [-4, -1, 2], desk);
      B(-9, 2, -13.7, 8, 2, 0.1, 0x1f4d3a);
      person(-9, -10, 0x6b3f7a, 'Преподаватель');
      grid([6, 9, 12], [-12], (x, z) => { B(x, 1.5, z, 2, 3, 0.6, 0x6b4426); grid([0.6, 1.4, 2.2], [z + 0.35], (y, zz) => B(x, y, zz, 1.7, 0.45, 0.1, 0xb04a3a)); });
      sign('Библиотека', 9, 3.6, -12);
      B(10, 0.3, 9, 10, 0.6, 4, 0x8a5a33);
      sign('Актовый зал', 10, 3, 9);
      spot(-9, -7, 'E: учиться', () => c.study(type));
    },
    factory(color = 0xc05a2a) {
      for (const z of [-7, 0, 7]) { B(0, 0.8, z, 28, 0.3, 1.6, 0x30333a); for (let x = -12; x <= 12; x += 4) B(x, 1.2, z, 0.9, 0.6, 0.9, color); }
      grid([-15, 15], [-9, -3, 3], (x, z) => { B(x, 1.2, z, 2.2, 2.4, 2, 0x4a6b8a); B(x, 2.7, z, 0.5, 0.6, 0.5, 0xffb020); });
      person(0, 3.5, 0xd98a2b, 'Мастер смены');
      spot(0, 10, 'E: отработать смену', () => { c.me().cash += 3000; c.save(); say('Смена отработана: +3000 ₽'); });
    },
    metal() { this.factory(0xff6a20); },
    auto() { this.factory(0x2f6fb0); },
    arms() { this.factory(0x3d4a2a); },
    store() {
      grid([-12, -6, 0, 6, 12], [-9, -3, 3], (x, z) => { B(x, 1.5, z, 3, 0.12, 1.2, 0x555b66); B(x, 3, z, 3, 0.12, 1.2, 0x555b66); grid([0.5, 2, 3.5], [-0.8, 0.8], (y, dx) => B(x + dx, y, z, 1, 0.9, 1, 0xb58a54)); });
      spot(15, 9, 'E: взломать сейф', () => c.rob('Склады'));
    },
    mayor() {
      spot(-6, 4, 'E: получить паспорт', () => c.doc('pass'));
      desk(0, 0); person(0, -1.2, 0x2a2f3a, 'Секретарь');
      B(9, 1.5, -5, 0.3, 3, 10, 0x9b7a55); desk(14, -9); B(14, 2.6, -13.7, 2.4, 1.6, 0.1, 0xc92f2f);
      person(14, -11, 0x15161a, 'Губернатор');
    },
    court() {
      B(0, 0.5, -11, 10, 1, 4, 0x6b4426); B(0, 1.6, -10, 4, 1.2, 0.6, 0x8a5a33); person(0, -11.5, 0x101014, 'Судья');
      B(0, 3.8, -13.7, 2, 2.2, 0.1, 0xb01f24); B(0, 3.8, -13.6, 0.9, 1.1, 0.1, 0xe8c21a); sign('Герб РФ', 0, 5.4, -13);
      B(-8, 0.7, -6, 2, 1.4, 1, 0x8a5a33); person(-8, -7.2, 0x1f3a73, 'Прокурор');
      bars(9, -5); bars(9, -9); person(9, -7, 0x8a8a8a, 'Подсудимый');
      for (const x of [-5, 5]) person(x, -3, 0x23303a, 'Пристав ФССП');
      grid([-7, 0, 7], [2, 5, 8], (x, z) => B(x, 0.4, z, 5, 0.8, 0.8, 0x6b4426));
    },
    police() {
      spot(6, 6, 'E: раздевалка', () => c.ward());
      desk(0, -2); person(0, -3.2, 0x1f3a73, 'Дежурный');
      bars(-12, -7); B(-12, 0.3, -12, 4, 0.6, 1.2, 0x4a4f58); sign('КПЗ', -12, 3.8, -7);
      grid([10, 12, 14], [-13], (x, z) => B(x, 1.4, z, 1.6, 2.8, 0.8, 0x2f3a2f)); sign('Оружейная', 12, 3.6, -12);
      spot(-12, -4, 'E: посадить в КПЗ', () => {
        const b = c.bots.find((b: any) => !b.jail && (b.follow || b.f.name === 'ОПГ'));
        if (!b) return say('Нарушителей нет');
        b.jail = { pos: b.g.position.clone(), frozen: b.frozen };
        b.frozen = true; b.follow = false;
        b.g.position.set(OX - 12, Y, OZ - 9);
        jailed.push(b);
        say(`ID ${b.id} в КПЗ`);
      });
    },
    office() {
      spot(8, 6, 'E: раздевалка', () => c.ward());
      if (st.door === 'Военкомат') spot(-6, 7, 'E: получить военный билет', () => c.doc('vb'));
      desk(0, -4); person(0, -5.2, 0x2a3550, 'Дежурный');
      grid([-12, -6, 6, 12], [-4, 2], desk);
      for (const x of [-14, -7, 7, 14]) { B(x, 1.5, -13.4, 3, 3, 0.6, 0x6b4426); B(x, 2, -13, 2.6, 0.4, 0.1, 0x35516e); }
      spot(0, 4, 'E: получить справку', () => say('Справка выдана'));
    },
    hospital() {
      spot(-4, 4, 'E: медкарта', () => c.doc('med'));
      spot(4, 4, 'E: справка нарколога', () => c.doc('narco'));
      grid([-14, -10, -6], [-10, -5], (x, z) => { B(x, 0.5, z, 1.6, 0.4, 3, 0xffffff); B(x, 0.75, z - 1.1, 1.2, 0.2, 0.6, 0x8fc7e8); });
      B(10, 0.9, -8, 1.4, 0.2, 3, 0xaeb6bf); B(10, 3.4, -8, 1.6, 0.3, 1.6, 0xfff2b0); sign('Операционная', 10, 4.4, -8);
      person(8.5, -8, 0x6fc9b0, 'Хирург');
      spot(0, 0, 'E: лечиться (1000 ₽)', () => { if (c.me().cash < 1000) return say('Мало наличных'); c.me().cash -= 1000; st.hp = 100; c.save(); say('Здоровье восстановлено'); });
    },
    bank() {
      for (const x of [-9, -3, 3]) { B(x, 0.7, -5, 4, 1.4, 1, 0x35516e); person(x, -6.5, 0x1f7a4a, 'Кассир'); }
      bars(12, -6); grid([10, 12, 14], [-12, -10], (x, z) => B(x, 0.5, z, 1.2, 1, 1.2, 0xc9b27a)); sign('Хранилище ₽', 12, 3.8, -8);
      spot(-3, -2, 'E: касса', () => c.phone());
      spot(12, -2, 'E: взломать хранилище', () => c.rob('Банк'));
    },
    dealer() {
      for (const [x, color] of [[-10, 0xc62828], [0, 0x1e5bd6], [10, 0xe8c21a]]) { B(x, 0.2, -6, 6, 0.4, 7, 0xd9dde3); B(x, 1.1, -6, 2.2, 0.8, 4.4, color); B(x, 1.8, -6.3, 2, 0.6, 2.2, 0x2a3f58); }
      spot(0, 2, 'E: каталог и покупка', () => c.shop().open(st.dealer));
    },
    house() { this.home(st.homeId, 3000000); },
    apt() { this.home(st.homeId, 1500000); },
    flat() { this.home('flat', 15000000); },
    villa() { this.home('villa', 350000000); },
    home(id?: any, price?: any) {
      for (const x of [-12, 0, 12]) { B(x, 3.6, 13.75, 4, 2, 0.08, 0x9fd4f0); B(x, 3, 13.68, 4, 0.8, 0.06, 0x5d8a43); B(x, 3.6, 13.66, 0.12, 2, 0.06, 0xffffff); }
      // перегородки: [центр x, центр z, ширина, глубина]
      for (const [x, z, w, d] of [[-5, -10, 0.3, 8], [5, -10, 0.3, 8], [-14, -2, 8, 0.3], [-6.5, -2, 3, 0.3], [6.5, -2, 3, 0.3], [14, -2, 8, 0.3]]) { B(x, 1.6, z, w, 3.2, d, 0xf0e2c4); st.solids.push({ x: OX + x, z: OZ + z, w, d }); }
      // угловой диван, стол, картины
      B(-12, 0.45, 8, 5, 0.9, 1.4, 0x6a4a3a); B(-14, 0.45, 5.8, 1.4, 0.9, 3, 0x6a4a3a); B(-12, 1.1, 8.6, 5, 0.6, 0.3, 0x5a3a2c); B(-11, 0.4, 5.5, 1.8, 0.15, 1, 0x3a2416);
      B(-12, 1.8, 13.7, 3.4, 1.9, 0.12, 0x0b0b10);
      for (const [x, col] of [[-10, 0xc0562f], [0, 0x2f6fb0], [10, 0x3f8f5a]]) { B(x, 2.6, -13.7, 2, 1.3, 0.1, 0xc9b27a); B(x, 2.6, -13.6, 1.7, 1, 0.06, col); }
      // спальня, шкаф, кухня, сейф
      B(-10, 0.95, -11, 1.3, 0.25, 0.8, 0xffffff); B(-12, 0.95, -11, 1.3, 0.25, 0.8, 0xffffff); B(-16.6, 1.4, -5, 1.2, 2.8, 4, 0x6b4426);
      B(12, 0.5, -13, 8, 1, 1.2, 0xf4f4f4); B(12, 2.6, -13.3, 8, 1, 0.6, 0x8a5a33); B(16.5, 1.2, -12.5, 1.4, 2.4, 1.4, 0xd9dde2); B(16.6, 0.8, -8, 1, 1.4, 1.2, 0x3a3f4a);
      // люстры
      for (const [x, z] of [[-11, -8], [11, -8], [0, 5]]) { B(x, 4.4, z, 0.08, 1.2, 0.08, 0xc9b27a); B(x, 3.8, z, 1.2, 0.2, 1.2, 0xfff2b0); const l = new THREE.PointLight(0xffdca0, 15, 14); l.position.set(OX + x, Y + 3.6, OZ + z); room!.add(l); }
      const me = c.me(), homes = (me.homes ??= {});
      B(-11, 0.4, -9, 4, 0.8, 5, 0x7a4a8a); B(-11, 0.9, -11, 3, 0.3, 1, 0xffffff);
      B(6, 0.5, -6, 5, 1, 1.6, 0x3f6f9f); B(6, 1.8, -13.6, 4.5, 2.4, 0.15, 0x0b0b10);
      if (id === 'villa') B(0, 0.1, 4, 14, 0.15, 8, 0x8c3f4a);
      if (!homes[id]) return spot(0, 0, `E: купить за ${price.toLocaleString('ru-RU')} ₽`, () => {
        if (me.cash + me.bank < price) return say('Не хватает денег');
        const cash = Math.min(me.cash, price);
        me.cash -= cash; me.bank -= price - cash; homes[id] = { safe: 0, locked: false }; c.save(); say('Дом куплен'); exit(true);
      });
      const h = homes[id];
      const move = (sum: number) => { if (sum > me.cash || -sum > h.safe) return say('Недостаточно денег'); me.cash -= sum; h.safe += sum; c.save(); say(`В сейфе: ${h.safe} ₽`); };
      spot(14, -10, 'E: в сейф 1000', () => move(1000));
      spot(14, -6, 'E: из сейфа 1000', () => move(-1000));
      spot(-14, 0, 'E: шкаф', () => c.shop().open(5));
      spot(-11, -5, 'E: отдохнуть', () => { st.hp = 100; say('Вы отдохнули'); });
      spot(8, 9, 'E: замок двери', () => { h.locked = !h.locked; c.save(); say(h.locked ? 'Дверь закрыта на ключ' : 'Дверь открыта'); });
    },
  };

  function enter(type: string) {
    back.copy(c.player().position);
    room = new THREE.Group();
    c.scene.add(room);
    spots = [];
    st.solids = [];
    B(0, -0.25, 0, 36, 0.5, 28, type === 'court' || type === 'mayor' ? 0x9b7a55 : 0xb8bcc2);
    for (const [x, z, w, d] of [[0, -14, 36, 0.4], [-18, 0, 0.4, 28], [18, 0, 0.4, 28], [0, 14, 36, 0.4]]) B(x, 3, z, w, 6, d, 0xd9d2c3);
    st.room = true;
    st.floor = Y;
    build[type]();
    B(0, 0.06, 12, 1.6, 0.1, 1.6, 0x35e06a);
    sign('E: выход', 0, 0.6, 12).scale.set(1.25, 0.31, 1);
    for (const [x, z] of [[-9, -5], [9, -5], [0, 7]]) {
      const lamp = new THREE.PointLight(0xfff0d8, 40, 30);
      lamp.position.set(OX + x, Y + 5, OZ + z);
      room.add(lamp);
    }
    for (let x = -16; x < 18; x += 4) for (let z = -12; z < 14; z += 4) B(x, 0.01, z, 1.96, 0.02, 1.96, type === 'villa' || type === 'flat' || type === 'court' || type === 'mayor' ? 0x8a6038 : 0xd9dde2);
    c.player().position.set(OX, Y, OZ + 10);
  }
  function exit(force = false) {
    const h = c.me().homes;
    if (!force && room && (h?.flat?.locked || h?.villa?.locked) && st.home) return say('Сначала откройте дверь (замок)');
    c.scene.remove(room!);
    room = null;
    st.room = st.home = false;
    st.floor = 0;
    for (const b of jailed) { b.g.position.copy(b.jail.pos); b.frozen = b.jail.frozen; b.jail = null; }
    jailed = [];
    c.player().position.copy(back);
  }
  const near = (x: number, z: number, r: number) => Math.hypot(c.player().position.x - x, c.player().position.z - z) < r;
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE' || e.repeat || !c.player() || c.busy() || c.driving()) return;
    if (room) {
      if (near(OX, OZ + 12, 1.8)) return exit();
      return spots.find((s) => near(s.x, s.z, 1.8))?.run();
    }
    const d = doors.find(([, , x, z]) => near(x, z, 1.8));
    if (d) { st.home = d[0] === 'flat' || d[0] === 'villa'; st.homeId = d[1]; st.door = d[1]; st.dealer = d[2] < 200 ? 1 : d[2] < 240 ? 2 : 3; enter(d[0]); }
  });
  return {
    doors,
    hint: () => (!c.player() ? '' : room ? (near(OX, OZ + 12, 1.8) ? 'E: выйти' : spots.find((s) => near(s.x, s.z, 1.8))?.text ?? '') : doors.find(([, , x, z]) => near(x, z, 1.8)) ? `E: войти (${doors.find(([, , x, z]) => near(x, z, 1.8))![1]})` : ''),
  };
}
