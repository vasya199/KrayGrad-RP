import * as THREE from 'three';
import { GUNS } from './weapons';
import { DEALERS } from './shops';
import { DOCS } from './mainmenu';

export function createPhone(c: any) {
  const $ = (id: string) => document.getElementById(id)!;
  const st = c.st;
  let audio: AudioContext | undefined, blink = 0;
  const say = (t: string) => c.print('Телефон', t);
  const menu = (title: string, rows: [string, number, () => unknown][]) => { c.shop().menu(title, rows); $('shop').classList.add('phone'); };
  const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  function beep() {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 425;
    g.gain.value = (c.s.master / 100) * 0.1;
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.8);
  }
  const call = (who: string, reply: string) => () => { c.close(); say(`Звонок: ${who}… гудки`); beep(); setTimeout(beep, 1200); setTimeout(() => say(`${who}: ${reply}`), 2500); };
  const bots = () => c.bots.slice(0, 6).map((b: any) => [b, `${b.name} (${b.f.name})`]);
  const places = () => [{ name: '🌊 Озеро', x: 0, z: -527 }, ...c.shop().points, ...c.doors().filter(([t]: any) => t !== 'house' && t !== 'apt').map(([, name, x, z]: any) => ({ name: `${name} (${x})`, x, z: z - Math.sign(z) * 3 }))];
  function go(p: any) {
    if (st.room || c.driving()) return say('Сначала выйдите из здания или машины');
    c.player().position.set(p.x, 0, p.z);
  }
  function addCar(m: any) {
    const me = c.me(), car = { fuel: 100, ...m };
    (me.cars ??= []).push(car);
    Object.assign(c.kroha, { plate: '', siren: false, body: '', stage: 0, nitro: false, neon: false }, car);
    me.car = { ...c.kroha };
    st.pending = true;
    c.save();
  }
  function spin(title: string, names: string[], win: () => string) {
    menu(title, []);
    let n = 0;
    const timer = setInterval(() => {
      $('stitle').textContent = `▶ ${pick(names)}`;
      if (++n < 20) return;
      clearInterval(timer);
      const prize = win();
      c.save();
      $('stitle').textContent = `Выигрыш: ${prize}`;
      say(`Кейс: ${prize}`);
    }, 100);
  }
  const autoCase = () => {
    const all = DEALERS.flat(), m = Math.random() < 0.9 ? pick(DEALERS[0].concat(DEALERS[1])) : pick(DEALERS[2]);
    spin('Автокейс', all.map((x) => x[0]), () => { const [name, , top, color, len, tall, body] = m; addCar({ name, top, color, len, tall, body }); return name; });
  };
  const moneyCase = () => spin('Блатной кейс', ['50 000 ₽', '1 000 000 ₽', 'Очки', 'Номер А777АА'], () => {
    const me = c.me(), r = Math.random();
    if (r < 0.05) { me.cash += 1000000; return '1 000 000 ₽'; }
    if (r < 0.6) { me.cash += 50000; return '50 000 ₽'; }
    if (r < 0.8) { (me.acc ??= []).push('Очки'); c.refresh(); return 'Очки'; }
    c.kroha.plate = 'А777АА 96'; me.car = { ...c.kroha }; return 'Номер А777АА 96';
  });
  const gunCase = () => { const names = Object.keys(GUNS); spin('Оружейный кейс', names, () => { const g = pick(names); c.shop().give(g); return g; }); };
  const cases = () => menu('Кейсы', [['Автокейс (₽)', 1500000, autoCase], ['Блатной кейс (₽)', 100000, moneyCase], ['Оружейный кейс (₽)', 150000, gunCase],
    ...([['Автокейс', autoCase], ['Блатной кейс', moneyCase], ['Оружейный кейс', gunCase]] as const).map(([n, run]): [string, number, () => unknown] => [`${n} за 50 доната`, 0, () => {
      if ((c.me().donate ?? 0) < 50) return say('Мало доната (для проверки: /givedonate 500)');
      c.me().donate -= 50;
      run();
    }])]);
  const home = () => menu(`Смартфон | ${c.me().donate ?? 0} RC`, [
    ['💎 Донат (RC)', 0, () => { c.close(); c.donate(); }],
    ['📄 Мои документы', 0, () => menu('Мои документы', [...Object.entries(DOCS).map(([k, [n]]): [string, number, () => unknown] => [`${c.me().docs?.[k] ? '✅' : '❌'} ${n}`, 0, () => {}]), [`УДО: ${c.factions[c.me().faction]?.name ?? 'нет'}`, 0, () => {}]])],
    ['🚓 База МВД', 0, () => menu(`Розыск в базе: ${c.me().record ?? 0} ★`, [['Дать взятку', 50000, () => (c.me().record = 0)], ['Взломать базу (шанс 50%)', 0, () => { if (Math.random() < 0.5) { c.me().record = 0; say('Запись удалена'); } else { st.wanted = 3; say('Взлом замечен!'); } c.save(); c.close(); }]])],
    ['🏛️ Фракция / Работа', 0, () => c.faction()],
    ['Звонилка', 0, () => { menu('Звонилка', [['102 Полиция', 0, call('102', 'Наряд выехал.')], ['103 Скорая', 0, call('103', 'Бригада выехала.')], ['112 Спасатели', 0, call('112', 'Что у вас случилось?')],
      ...(c.me().contacts ?? []).map((x: any): [string, number, () => unknown] => [`Контакт ID ${x.id}: ${x.number}`, 0, call(`ID ${x.id}`, 'Да, это я.')]),
      ['101 Пожарные', 0, call('101', 'Расчёт выехал.')], ...bots().map(([, n]: any): [string, number, () => unknown] => [n, 0, call(n, 'Алло, слушаю.')])]);
      const num = document.createElement('input');
      num.type = 'tel';
      num.placeholder = 'Наберите номер и Enter';
      num.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && num.value) call(num.value, 'Абонент ответил: «Алло?»')(); };
      $('slist').prepend(num);
    }],
    ['SMS', 0, () => menu('SMS', bots().map(([b, n]: any): [string, number, () => unknown] => [`${n}: «Привет, ты где?»`, 0, () => { c.close(); say(`SMS → ${n}`); setTimeout(() => say(`${n}: я на точке, x ${b.g.position.x.toFixed(0)}, z ${b.g.position.z.toFixed(0)}`), 1500); }]))],
    ['Банк', 0, () => c.bank()],
    ['GPS / Навигатор', 0, () => menu('GPS', places().map((p: any): [string, number, () => unknown] => [p.name, 0, () => menu(p.name, [['Маршрут с маяком', 0, () => { c.shop().route(p); c.close(); }], ['Телепорт', 0, () => { c.close(); go(p); }]])]))],
    ['Мои авто', 0, () => menu('Мои авто', (c.me().cars ?? []).map((m: any): [string, number, () => unknown] => [`${m.name} ${m.plate ?? ''}`, 0, () => { c.close(); Object.assign(c.kroha, { body: '' }, m); c.me().car = { ...m }; st.locked = st.off = false; say(c.callCar(c.kroha)); }]))],
    ['Такси', 0, () => menu('Такси: 500 ₽', places().slice(0, 12).map((p: any): [string, number, () => unknown] => [p.name, 500, () => { c.close(); go(p); }]))],
    ['Объявления', 0, () => menu('Объявления', ['Куплю авто', 'Продам дом', 'Ищу работу'].map((t): [string, number, () => unknown] => [t, 1000, () => { c.close(); c.print('Объявление', `${t}. Отправил ${c.me().nick}`); }]))],
    ['Кейсы', 0, cases],
    ['Камера (селфи)', 0, () => { c.close(); st.selfie = true; say('Селфи. Esc или P: выйти'); }],
  ]);
  const toggle = () => {
    if (st.selfie) { st.selfie = false; return; }
    if (!$('shop').hidden) return c.close();
    if (c.player() && !c.busy()) home();
  };
  $('pbtn').onclick = toggle;
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape') st.selfie = false;
    if (e.code === 'KeyP' && !e.repeat && ($('chatbar').hidden)) toggle();
  });

  function plate(car: THREE.Object3D, text: string, len: number) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#000'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.fillText(text, 128, 46, 250);
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) });
    for (const side of [1, -1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), mat);
      m.name = 'plate';
      m.position.set(0, 0.65, side * (len / 2 + 0.07));
      if (side < 0) m.rotation.y = Math.PI;
      car.add(m);
    }
  }
  function update(dt: number) {
    const me = c.me(), car = c.car(), k = c.kroha;
    if (!me) return;
    if (st.pending && !st.room && !c.driving()) { st.pending = false; say(c.callCar(k)); return; }
    const own = car && c.carName() === k.name;
    const i = (me.cars ?? []).findIndex((m: any) => m.name === me.car?.name);
    if (i >= 0) me.cars[i] = me.car;
    if (own && k.plate && !car.getObjectByName('plate')) plate(car, k.plate, k.len);
    if (own && k.siren) {
      let lamp = car.getObjectByName('siren') as any;
      if (!lamp) { lamp = c.box(0, 1.2 + k.tall, -0.3, 1, 0.2, 0.3, 0x2457ff, car); lamp.material = lamp.material.clone(); lamp.name = 'siren'; }
      blink += dt;
      lamp.material.color.setHex(blink % 0.6 < 0.3 ? 0x2457ff : 0xff2020);
    }
    if (c.driving() && own) {
      k.fuel = Math.max(0, (k.fuel ?? 100) - Math.abs(c.speed()) * dt / 60);
      if (!k.fuel) st.off = true;
      me.car = { ...k };
    }
    $('speedo').textContent = c.driving() ? `${Math.round(Math.abs(c.speed()) * 3.6)} км/ч${own ? ` | бензин ${Math.ceil(k.fuel ?? 100)}%` : ''}` : '';
  }
  const refuel = () => { c.kroha.fuel = 100; st.off = false; if (c.me().car) c.me().car.fuel = 100; c.save(); };
  return { update, addCar, refuel, cases };
}
