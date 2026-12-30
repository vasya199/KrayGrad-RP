import * as THREE from 'three';

type Item = [string, string, () => unknown]; // значок, текст, действие
export function createInteract(c: any) {
  const $ = (id: string) => document.getElementById(id)!;
  const st = c.st;
  let bot: any = null, keys: Item[] = [], shake = 0;
  const say = (t: string) => c.print('Действия', `${c.me().nick} ${t}`);
  const info = (t: string) => c.print('Сервер', t);
  const run = (cmd: string) => { close(); c.run(`/${cmd}`); };
  const role = (...names: string[]) => names.includes(c.factions[c.me().faction]?.name);
  const POLICE = ['МВД', 'ГИБДД', 'ФСБ', 'ФССП', 'Росгвардия', 'ФСИН', 'ВП'], CRIME = ['ОПГ', 'Мафия', 'Картель'];
  const passport = (b: any) => `${b.name}, ${20 + (b.id % 30)} лет. Место работы: ${b.f.name}`;

  function close() { $('rad').hidden = true; keys = []; c.lock(); }
  function show(title: string, items: Item[]) {
    $('rid').textContent = title;
    $('rleft').textContent = $('rright').textContent = '';
    keys = items.slice(0, 8);
    keys.forEach(([icon, text, fn], i) => {
      const b = document.createElement('button');
      b.textContent = `${icon} ${text}`;
      const n = document.createElement('i');
      n.textContent = String(i + 1);
      b.append(n);
      b.style.marginInline = [40, 0, 0, 40][i % 4] + 'px';
      b.onclick = fn;
      $(i < 4 ? 'rleft' : 'rright').append(b);
    });
    $('doc').hidden = true;
    $('rad').hidden = false;
    c.clearKeys();
    document.exitPointerLock();
  }
  // бланк с печатью
  function doc(title: string, text: string) {
    show($('rid').textContent!, []);
    $('doct').textContent = title;
    $('docb').textContent = text;
    $('doc').hidden = false;
  }
  const papers = (title: string, list: [string, string][]): Item => ['📄', title, () => show(title, list.map(([n, text]): Item => ['📄', n, () => { doc(n, text); say(`показал документ «${n}» ID ${bot.id}`); }]))];

  function give() {
    doc('Передать деньги', `Получатель: ID ${bot.id}. Наличные: ${c.me().cash} ₽`);
    const input = document.createElement('input'), ok = document.createElement('button');
    input.type = 'number';
    input.value = '1000';
    ok.textContent = 'Передать';
    ok.onclick = () => {
      const sum = Number(input.value), me = c.me();
      if (!(sum > 0 && sum <= me.cash)) return info('Неверная сумма');
      me.cash -= sum;
      c.save();
      say(`передал ${sum} ₽ ID ${bot.id}`);
      close();
    };
    $('docb').append(document.createElement('br'), input, ok);
  }
  function search() {
    bot.inv ??= ['Паспорт', 'Телефон', 'Ключи', ...(CRIME.includes(bot.f.name) || bot.id % 3 === 0 ? ['Нелегал: нож', 'Нелегал: пакет'] : [])];
    doc(`Обыск ID ${bot.id}`, bot.inv.join(', '));
    const b = document.createElement('button');
    b.textContent = 'Изъять нелегал';
    b.onclick = () => { bot.inv = bot.inv.filter((x: string) => !x.startsWith('Нелегал')); say(`изъял нелегальные предметы у ID ${bot.id}`); close(); };
    $('docb').append(document.createElement('br'), b);
  }
  function cuffs() {
    const id = bot.id;
    if (bot.cuffed) { bot.cuffTag?.removeFromParent(); return run(`uncuff ${id}`); }
    const tag = c.label(['[В наручниках]']);
    tag.scale.set(2.4, 0.6, 1);
    tag.position.y = 3.5;
    const ring = new THREE.Group();
    c.box(0, 0.95, -0.28, 0.4, 0.09, 0.09, 0xc0c6cc, ring);
    ring.add(tag);
    bot.g.add(ring);
    bot.cuffTag = ring;
    run(`cuff ${id}`);
  }
  const prison = () => show('Срок заключения', [5, 10, 15, 30].map((m): Item => ['⏱', `${m} минут`, () => { bot.sentence = m * 60; bot.cuffTag?.removeFromParent(); run(`arrest ${bot.id}`); }]));

  function work() {
    const items: Item[] = [];
    if (role(...POLICE)) items.push(['🔗', bot.cuffed ? 'Снять наручники' : 'Надеть наручники', cuffs],
      ['🚶', bot.follow ? 'Отпустить' : 'Вести за собой', () => { if (bot.follow) { bot.follow = false; close(); } else run(`gotome ${bot.id}`); }],
      ['🔍', 'Обыск и изъятие', search], ['🧾', 'Выписать штраф', () => run(`ticket ${bot.id} 5000`)], ['⭐', 'Выдать розыск', () => run(`su ${bot.id}`)], ['🏛', 'КПЗ / ФСИН', prison]);
    if (role('МЗ')) items.push(['💊', 'Выдать медкарту', () => { say(`выдал медкарту ID ${bot.id}`); close(); }], ['📋', 'Справка нарколога', () => { say(`выдал справку нарколога ID ${bot.id}`); close(); }], ['❤', 'Вылечить', () => { bot.down = 0; bot.g.rotation.z = 0; say(`вылечил ID ${bot.id}`); close(); }]);
    if (role('Армия')) items.push(['🎖', 'Выдать военный билет', () => { say(`выдал военный билет ID ${bot.id}`); close(); }]);
    if (!items.length) return info('Раздел для полиции, врачей и армии. Для проверки: /setleader 1 2');
    show('Работа', items);
  }
  function crime() {
    if (!role(...CRIME)) return info('Раздел для ОПГ и мафии');
    show('Крайм', [['🪢', 'Связать стяжками', cuffs], ['🛍', 'Мешок на голову', () => { c.box(0, 1.9, 0, 0.6, 0.6, 0.6, 0x6b5a3a, bot.g); say(`надел мешок на голову ID ${bot.id}`); close(); }],
      ['💰', 'Ограбить', () => { if (bot.robbed) return info('У него уже пусто'); bot.robbed = true; c.me().cash += 3000; st.wanted = Math.min(5, st.wanted + 1); c.save(); say(`ограбил ID ${bot.id}: +3000 ₽`); close(); }]]);
  }
  function person(b: any) {
    bot = b;
    const me = c.me();
    show(`#${80000 + b.id * 37}`, [
      ['🪪', 'Показать документы', () => show('Документы', [['📕', 'Паспорт', () => doc('ПАСПОРТ', `${me.nick}, ${me.age} лет`)], ['🛡', 'УДО фракции', () => doc('УДОСТОВЕРЕНИЕ', c.factions[me.faction] ? `${c.factions[me.faction].name}, ${c.factions[me.faction].ranks[me.rank]}` : 'Вы не состоите во фракции')], ['🔎', 'Потребовать у бота', () => doc('ПАСПОРТ', passport(b))]])],
      ['💵', 'Передать деньги', give],
      ['🤝', 'Поздороваться', () => { shake = 1.2; b.g.lookAt(c.player().position); say(`пожал руку ID ${b.id}`); close(); }],
      ['📱', 'Обмен контактами', () => { (me.contacts ??= []); if (!me.contacts.some((x: any) => x.id === b.id)) me.contacts.push({ id: b.id, number: `8-900-${String(b.id).padStart(3, '0')}-00` }); c.save(); info(`Контакт ID ${b.id} сохранён в телефоне`); close(); }],
      ['👥', b.squad ? 'Убрать из группы' : 'Создать группу', () => { b.squad = !b.squad; b.follow = b.squad; b.frozen = false; say(b.squad ? `взял в группу ID ${b.id}` : `отпустил из группы ID ${b.id}`); close(); }],
      papers('Мед. справка', [['Медкарта', `${me.nick}. Здоров, годен.`], ['Справка от нарколога', `${me.nick}. На учёте не состоит.`]]),
      papers('Лицензии', [['Военный билет', `${me.nick}. Категория годности А.`], ['Водительское удостоверение', `${me.nick}. Категории B, C.`], ['Лицензия на оружие', me.license ? `${me.nick}. Разрешено.` : 'Не оформлена (купите в оружейном)'], ['Лицензия на рыбалку', `${me.nick}. Действует.`]]),
      ['⋯', 'Ещё...', () => show('Ещё', [['💼', 'Работа', work], ['🕶', 'Крайм', crime]])],
    ]);
  }
  function lid(car: THREE.Object3D, name: string, z: number) {
    const old = car.getObjectByName(name);
    if (old) car.remove(old);
    else {
      const m = c.box(0, 1.5, z, 1.7, 0.08, 1, c.kroha.color, car);
      m.name = name;
      m.rotation.x = z > 0 ? -0.9 : 0.9;
    }
    close();
  }
  function vehicle(car: THREE.Object3D) {
    const inside = c.bots.find((b: any) => b.incar), led = c.bots.find((b: any) => b.cuffed && b.follow && !b.incar) ?? c.bots.find((b: any) => b.cuffed && !b.incar && b.g.position.distanceTo(c.player().position) < 6);
    const use = (item: string, done: () => void, text: string) => () => {
      const i = c.me().inv.indexOf(item);
      if (i < 0) return info(`Нужен предмет «${item}» (продаётся в 24/7)`);
      c.me().inv.splice(i, 1);
      done();
      c.redraw();
      say(text);
      close();
    };
    const half = c.kroha.len / 2;
    show('🚗 Транспорт', [
      ['🚓', inside ? 'Высадить' : 'Посадить задержанного', () => (inside ? run(`eject ${inside.id}`) : led ? run(`incar ${led.id}`) : info('Нет задержанного рядом'))],
      ['🔒', st.locked ? 'Открыть двери' : 'Закрыть двери', () => run('lock')],
      ['🧳', 'Багажник', () => lid(car, 'trunk', -half)],
      ['🔧', 'Капот', () => lid(car, 'hood', half)],
      ['🛠', 'Починить ремкой', use('Ремкомплект', () => { st.km = 0; c.repair(); }, 'починил машину')],
      ['⛽', 'Заправить канистрой', use('Канистра', c.refuel, 'заправил машину')],
      ['🧍', 'Вытащить водителя', () => info('За рулём никого нет')],
      ['⋯', 'Ещё...', () => show('Ещё', [['🔑', 'Двигатель', () => run('engine')], ['💡', 'Фары', () => run('lights')]])],
    ]);
  }
  function drive(car: THREE.Object3D) {
    const inside = c.bots.find((b: any) => b.incar);
    show('🚗 За рулём', [
      ['🔑', st.off ? 'Завести двигатель' : 'Заглушить двигатель', () => run('engine')],
      ['🔒', st.locked ? 'Открыть двери' : 'Закрыть двери', () => run('lock')],
      ['💡', 'Фары', () => run('lights')],
      ['🚨', car.userData.sgu ? 'Выключить СГУ' : 'Включить СГУ', () => { car.userData.sgu = !car.userData.sgu; close(); }],
      ['✨', 'Неон', () => { const old = car.getObjectByName('neon'); if (old) { car.remove(old); c.kroha.neon = false; } else { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5), new THREE.MeshBasicMaterial({ color: 0x8a3dff, transparent: true, opacity: 0.6 })); m.name = 'neon'; m.rotation.x = -Math.PI / 2; m.position.y = 0.12; car.add(m); } close(); }],
      ['🧳', 'Багажник', () => lid(car, 'trunk', -c.kroha.len / 2)],
      ['🔧', 'Капот', () => lid(car, 'hood', c.kroha.len / 2)],
      ['🚓', 'Высадить задержанного', () => (inside ? run(`eject ${inside.id}`) : info('В машине никого нет'))],
    ]);
  }
  let beat = 0, audio: AudioContext | undefined;
  function siren(dt: number) {
    const car = c.car();
    if (!car) return;
    let lamp = car.getObjectByName('sgu');
    if (!car.userData.sgu) { if (lamp) car.remove(lamp); return; }
    if (!lamp) { lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.3), new THREE.MeshBasicMaterial()); lamp.name = 'sgu'; lamp.position.set(0, 2.1, -0.3); car.add(lamp); }
    const before = beat;
    beat = (beat + dt) % 0.6;
    lamp.material.color.setHex(beat < 0.3 ? 0x2457ff : 0xff2020);
    if (beat >= before || !c.driving()) return;
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.setValueAtTime(650, audio.currentTime);
    o.frequency.linearRampToValueAtTime(950, audio.currentTime + 0.5);
    g.gain.value = 0.05;
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.55);
  }
  function open() {
    if (!$('rad').hidden) return close();
    const p = c.player()?.position;
    if (!p || st.room || c.busy()) return;
    if (c.driving()) return drive(c.car());
    const near = c.bots.map((b: any) => [b.g.position.distanceTo(p), b]).filter(([d, b]: any) => d < 4.5 && !b.incar).sort((a: any, b: any) => a[0] - b[0])[0];
    const car = c.car(), dc = car ? car.position.distanceTo(p) : 99;
    if (near && near[0] < dc) person(near[1]);
    else if (dc < 4.5) vehicle(car);
    else info('Рядом никого нет (нужно ближе 4.5 м)');
  }
  addEventListener('keydown', (e) => {
    if (e.repeat || !$('chatbar').hidden) return;
    if (e.code === 'KeyG') return open();
    if ($('rad').hidden) return;
    if (e.code === 'Escape') return close();
    if ((e.target as HTMLElement).tagName !== 'INPUT') keys[Number(e.key) - 1]?.[2]();
  });
  addEventListener('mousedown', (e) => { if (e.button === 2) open(); });
  $('rx').onclick = close;

  function update(dt: number) {
    siren(dt);
    const arm = c.arm();
    if (shake > 0 && arm) { shake -= dt; arm.rotation.x = -1.1 + Math.sin(shake * 18) * 0.2; }
    for (const b of c.bots) if (b.sentence > 0 && (b.sentence -= dt) <= 0) { b.frozen = false; b.g.position.copy(b.home); info(`ID ${b.id} вышел на свободу`); }
  }
  return { update };
}
