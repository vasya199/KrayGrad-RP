import * as THREE from 'three';

const FIRST = 'Arthur,Dmitry,Mikhail,Alexey,Kirill,Maxim,Sergey,Artem,Nikita,Ivan,John,Victor,Egor,Daniel,Roman'.split(',');
const LAST = 'Morgan,Volkov,Degtyarev,Gromov,Sokolov,Belov,Orlov,Kovalev,Morozov,Tarasov'.split(',');
const RANK = ['', 'Хелпер', 'Мл. модератор', 'Модератор', 'Ст. модератор', 'Администратор', 'Администратор', 'Куратор', 'ЗГА'];
const CHAT: [string, string][] = [['Общий', 'всем привет'], ['Крик', 'ПРОДАМ ТАЧКУ, ПИШИТЕ!!'], ['Действия', 'достал телефон и посмотрел время'], ['Действия', 'поправил куртку'], ['Общий', 'кто в такси свободен?'], ['Рация', '[R] Докладываю: пост сдан, нарушений нет'], ['Мегафон', 'Водитель, прижмитесь к обочине!'], ['Объявление', 'Куплю квартиру в центре'], ['Общий', 'где тут оружейный?']];

export function createServer(c: any) {
  const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
  const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  let ready = false, chat = 3, admin = 8, scene = 12, time = 0;
  const bots: any[] = c.bots;
  bots.forEach((b, i) => (b.name = `${FIRST[i % 15]}_${LAST[Math.floor(i / 15) % 10]}`));
  const cars = Array.from({ length: 26 }, (_, i) => {
    const g = new THREE.Group(), color = i % 4 ? [0xb01e28, 0x2457c5, 0xd9dde3, 0x33503a][i % 4] : 0xf2c21a;
    c.box(0, 0.7, 0, 1.8, 0.6, 4, color, g);
    c.box(0, 1.3, -0.3, 1.7, 0.6, 2, color, g);
    c.box(0, 1.35, -0.3, 1.74, 0.35, 1.7, 0x2a3f58, g);
    for (const x of [-0.9, 0.9]) for (const z of [-1.3, 1.3]) c.box(x, 0.35, z, 0.3, 0.65, 0.65, 0x17181c, g);
    c.scene.add(g);
    return { g, horizontal: i % 2 === 0, road: [0, -200, 200, -350, 350][i % 5], dir: i % 4 < 2 ? 1 : -1, at: -480 + i * 37 };
  });
  const lv = () => (c.me().admins ??= Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i * 7 + 5, (i % 8) + 1])));
  const log = (t: string) => { const d = document.createElement('div'); d.textContent = `[${new Date().toLocaleTimeString('ru-RU')}] ${t}`; $('clog').append(d); while ($('clog').children.length > 60) $('clog').firstChild!.remove(); $('clog').scrollTop = 1e6; };
  const alert = (t: string) => { c.print('ВНИМАНИЕ', t); log(t); };
  const save = () => c.save();
  const jail = (b: any, min: number) => { b.follow = false; b.frozen = true; b.sentence = min * 60; b.g.position.set(-22, 0, -9); };
  const ban = (b: any) => { c.scene.remove(b.g); bots.splice(bots.indexOf(b), 1); c.st.banned.push(b); };
  function setAdmin(b: any, level: number) {
    if (!c.founder()) return c.print('ВНИМАНИЕ', 'Ошибка: У вас нет прав администратора!');
    if (level) lv()[b.id] = level; else delete lv()[b.id];
    c.retag(b);
    save();
  }
  function act(kind: string) {
    if (!c.founder()) return c.print('ВНИМАНИЕ', 'Ошибка: У вас нет прав администратора!');
    if (kind === 'x2') { c.st.x2 = !c.st.x2; $('x2').hidden = !c.st.x2; $('bx2').textContent = `X2: ${c.st.x2 ? 'ВКЛЮЧЕНО' : 'ВЫКЛЮЧЕНО'}`; return alert(`Основатель ${c.me().nick} ${c.st.x2 ? 'включил' : 'выключил'} X2`); }
    if (kind === 'clear') { $('clog').textContent = ''; $('log').textContent = ''; return alert(`Основатель ${c.me().nick} очистил чат и консоль`); }
    if (kind === 'payday') return c.payday();
    if (kind === 'backup') { c.backup(); return log('Бэкап сохранён'); }
    if (kind === 'restart') { save(); let n = 5; alert(`Основатель ${c.me().nick} запустил рестарт сервера через 5 секунд!`); const t = setInterval(() => { if (--n) return alert(`${n}...`); clearInterval(t); sessionStorage.setItem('quiet', '1'); location.reload(); }, 1000); return; }
    if (kind === 'unban') { const b = c.st.banned.pop(); if (!b) return log('Банов нет'); bots.push(b); c.scene.add(b.g); return alert(`${b.name} разбанен`); }
    const b = bots.find((x) => x.name === $('ctarget').value), num = Number($('cnum').value), why = $('cwhy').value || 'не указана', who = `Основатель ${c.me().nick}`;
    if (!b) return log('Выберите игрока из списка');
    const max = kind === 'admin' ? 8 : kind === 'ban' ? 10000 : 1440;
    const forever = kind === 'ban' && $('ctype').value === 'PermBan';
    if (kind !== 'warn' && !forever && !(Number.isInteger(num) && num >= (kind === 'admin' ? 0 : 1) && num <= max)) return log(`Число должно быть не больше ${max}`);
    if (kind === 'admin') { setAdmin(b, num); return alert(num ? `${who} назначил игрока ${b.name} на пост Администратора ${num} уровня!` : `${who} снял ${b.name} с поста администратора`); }
    if (kind === 'jail') { jail(b, num); alert(`${who} посадил ${b.name} в Деморган на ${num} мин. Причина: ${why}`); }
    if (kind === 'ban') { ban(b); alert(`${who} выдал ${$('ctype').value} игроку ${b.name} ${forever ? 'бессрочно' : `на ${num} дней`}. Причина: ${why}`); }
    if (kind === 'mute') { b.muted = time + num * 60; alert(`${who} выдал мут ${b.name} на ${num} мин. Причина: ${why}`); }
    if (kind === 'warn') { b.warns = (b.warns ?? 0) + 1; alert(`${who} выдал варн ${b.name} (${b.warns}/3). Причина: ${why}`); }
  }
  function open() {
    if (!c.founder()) return c.print('ВНИМАНИЕ', 'Ошибка: У вас нет прав администратора!');
    $('names').textContent = '';
    for (const b of bots) { const o = document.createElement('option'); o.value = b.name; $('names').append(o); }
    c.open('console');
  }
  document.querySelectorAll<HTMLElement>('#console [data-a]').forEach((b) => (b.onclick = () => act(b.dataset.a!)));
  $('cclose2').onclick = () => c.close();
  $('console').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'F10') c.close(); };
  addEventListener('keydown', (e) => { if (e.code === 'F10' && c.player() && !c.busy()) { e.preventDefault(); open(); } });

  function update(dt: number) {
    const me = c.me(), player = c.player();
    if (!me || !player) return;
    if (!ready) { ready = true; lv(); bots.forEach(c.retag); }
    time += dt;
    const staff = bots.filter((b) => lv()[b.id]), free = bots.filter((b) => !lv()[b.id] && !b.frozen && !b.incar);
    if ((chat -= dt) <= 0 && free.length) { chat = 4 + Math.random() * 4; const b = pick(free.filter((x) => !(x.muted > time))), [tag, text] = pick(CHAT); if (b) c.print(tag, `${b.name}: ${text}`); }
    if ((admin -= dt) <= 0 && staff.length && free.length) {
      admin = 10 + Math.random() * 5;
      const a = pick(staff), v = pick(free), who = `${RANK[lv()[a.id]]} ${a.name}`, r = Math.random();
      if (r < 0.25) { if (c.founder()) c.print('Админ-чат', `[A] ${who} ответил ${v.name}`); }
      else if (r < 0.45) { a.g.position.y = 25; c.print('Действия', `${who} летает на /fly над городом`); }
      else if (r < 0.65) c.print('ВНИМАНИЕ', `${who} вызвал ${v.name} на проверку читов`);
      else if (r < 0.92) { jail(v, 2); alert(`${who} посадил ${v.name} в Деморган на 60 минут. Причина: DM`); }
      else { ban(v); alert(`${who} выдал HardBan игроку ${v.name} на 10000 дней. Причина: Читы`); }
    }
    if ((scene -= dt) <= 0) {
      scene = 15 + Math.random() * 5;
      const hurt = bots.find((b) => b.down), medic = free.find((b) => b.f.name === 'МЗ'), cop = pick(free.filter((b) => ['ГИБДД', 'МВД'].includes(b.f.name))), civ = pick(free.filter((b) => !['ГИБДД', 'МВД'].includes(b.f.name)));
      if (hurt && medic) { medic.g.position.copy(hurt.g.position).x += 1; hurt.down = 0.1; c.print('Действия', `${medic.name} реанимировал ${hurt.name}`); }
      else if (cop && civ) {
        civ.g.position.copy(cop.g.position).x += 1.5;
        c.print('Общий', `${cop.name}: Здравия желаю, ваши документы!`);
        c.print('Действия', `${cop.name} проверил документы у ${civ.name}`);
        if (civ.wanted) { civ.wanted = 0; jail(civ, 2); c.print('Действия', `${cop.name} надел наручники на ${civ.name} и отвёл в КПЗ`); }
        else if (Math.random() < 0.3) civ.wanted = 1;
      }
    }
    const green = time % 12 < 6;
    for (const k of cars) {
      const next = k.at + k.dir * 12 * dt;
      // стоп перед перекрёстком на красный
      const stop = k.horizontal === green && [0, -200, 200, -350, 350].some((x) => (x - k.dir * 9 - k.at) * k.dir >= 0 && (x - k.dir * 9 - next) * k.dir < 0);
      if (!stop) k.at = Math.abs(next) > 490 ? -k.dir * 490 : next;
      const lane = k.road + (k.horizontal ? k.dir : -k.dir) * 2.6;
      k.g.position.set(k.horizontal ? k.at : lane, 0, k.horizontal ? lane : k.at);
      k.g.rotation.y = k.horizontal ? (k.dir * Math.PI) / 2 : k.dir > 0 ? 0 : Math.PI;
      k.g.visible = !c.st.room && k.g.position.distanceTo(player.position) < 180;
    }
  }
  const staff = () => bots.filter((b) => lv()[b.id]).map((b): [any, number] => [b, lv()[b.id]]);
  return { update, open, staff, setAdmin, level: (b: any) => c.me()?.admins?.[b.id] ?? 0 };
}
