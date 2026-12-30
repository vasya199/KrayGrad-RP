import * as THREE from 'three';

type P = [number, number];
// имя, где брать, куда нести, оплата, рабочая машина
const JOBS: [string, P, P, number, string?][] = [
  ['Стройка', [-330, 8], [-360, 8], 2500], ['Шахта', [-420, 8], [-395, 8], 3000], ['Лесопилка', [420, 8], [395, 8], 2800],
  ['Грузчик склада', [-250, 9], [-268, 8], 2200], ['Водитель погрузчика', [-262, 8], [-285, 8], 3200, 'Погрузчик'],
  ['Дальнобойщик: склад → ТЦ', [-250, 8], [-375, -8], 9000, 'Фура'], ['Развозчик продуктов', [-240, 8], [250, -8], 7000, 'Фургон'],
  ['Таксист', [60, 0], [-200, 0], 5000, 'Такси'], ['Инкассатор', [200, -8], [-200, -8], 8000, 'Броневик'],
  ['Пожарный МЧС', [-45, 8], [-300, 200], 7500, 'Пожарная'], ['Водитель автобуса', [20, 0], [300, 0], 6000, 'Автобус'],
];
export function createJobs(c: any) {
  const st = c.st;
  let job: (typeof JOBS)[number] | null = null, loaded = false, cargo: THREE.Object3D | null = null, hack = 0, cooldown = 0, decay = 0, loot = '';
  const say = (t: string) => c.print('Работа', t);
  const at = (p: P, r = 4) => Math.hypot(c.player().position.x - p[0], c.player().position.z - p[1]) < r;
  const BOARD: P = [-7, 9];
  c.box(BOARD[0], 0.15, BOARD[1], 1.6, 0.14, 1.6, 0x35e06a);
  const sign = c.label(['Биржа труда', 'E: работы']);
  sign.scale.set(6, 1.5, 1);
  sign.position.set(BOARD[0], 2.8, BOARD[1]);
  c.scene.add(sign);

  const route = (p: P, name: string) => c.shop().route({ x: p[0], z: p[1], name });
  function drop() { cargo?.removeFromParent(); cargo = null; loaded = false; }
  function start(j: (typeof JOBS)[number]) {
    drop();
    job = j;
    c.close();
    if (j[4]) say(c.callCar({ name: j[4], color: 0xd9861f, len: j[4] === 'Такси' ? 3.8 : 5.5, tall: 1.2 }));
    say(`${j[0]}: идите по метке и нажмите E`);
    route(j[1], 'Взять груз');
  }
  function work() {
    const j = job!;
    if (j[4] && !c.driving()) return say('Для этой работы сядьте в рабочую машину (F)');
    if (!loaded && at(j[1])) {
      loaded = true;
      if (!j[4]) {
        cargo = new THREE.Group();
        c.box(0, 1.25, 0.5, 0.7, 0.55, 0.6, 0xb58a54, cargo);
        c.player().add(cargo);
      }
      route(j[2], 'Доставить');
    } else if (loaded && at(j[2])) {
      const me = c.me(), done = (me.jobs ??= {});
      done[j[0]] = (done[j[0]] ?? 0) + 1;
      const level = Math.min(5, 1 + Math.floor(done[j[0]] / 5));
      const pay = Math.round(j[3] * (1 + (level - 1) * 0.15));
      me.cash += pay;
      c.save();
      say(`+${pay} ₽. Разряд ${level}${level === 5 && j[0] === 'Стройка' ? ' (прораб)' : ''}`);
      drop();
      route(j[1], 'Взять груз');
    }
  }
  function rob(place: string) {
    if (!c.armed()) return c.print('Сервер', 'Для ограбления возьмите оружие в руки (1–5)');
    if (cooldown > 0) return c.print('Сервер', `Полиция начеку. Подождите ${Math.ceil(cooldown)} с`);
    loot = place;
    hack = 8;
    st.wanted = Math.min(5, st.wanted + 3);
    st.chase = true;
    c.print('ВНИМАНИЕ', `Сигнализация: ${place}! Взлом сейфа: 8 секунд`);
  }
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE' || e.repeat || !c.player() || c.busy() || st.room) return;
    if (at(BOARD, 2)) return c.shop().menu('Биржа труда', [...JOBS.map((j) => [`${j[0]}: ${j[3]} ₽`, 0, () => start(j)]), ['Уволиться', 0, () => { drop(); job = null; c.shop().route(null); c.close(); }]]);
    if (job) work();
  });
  function update(dt: number) {
    if (!c.player()) return;
    cooldown -= dt;
    if (hack > 0 && (hack -= dt) <= 0) {
      const sum = loot === 'Банк' ? 250000 : loot === 'Склады' ? 90000 : 40000;
      c.me().cash += sum;
      cooldown = 300;
      c.save();
      c.print('ВНИМАНИЕ', `Мешки с деньгами ваши: +${sum} ₽. Уходите!`);
    }
    if (!st.wanted) return;
    if ((decay += dt) > 60) { decay = 0; st.wanted--; }
    const cop = !st.room && !st.gm && c.bots.find((b: any) => ['МВД', 'ФСБ'].includes(b.f.name) && b.follow && b.g.position.distanceTo(c.player().position) < 3);
    if (cop && !c.driving()) {
      c.me().cash = Math.floor(c.me().cash / 2);
      st.wanted = 0;
      hack = 0;
      for (const b of c.bots) b.follow = false;
      c.player().position.set(-22, 0, -9);
      c.save();
      c.print('ВНИМАНИЕ', 'Вас задержали: изъята половина наличных');
    }
  }
  return { update, rob };
}
