export const CIVIL = { name: 'Гражданский', color: '#6b7280', ranks: Array.from({ length: 20 }, () => 'без работы') };
type Row = [string, number, () => unknown];
const POLICE = ['МВД', 'ГИБДД', 'ФСБ', 'Росгвардия', 'ФССП', 'ФСО', 'ФСИН', 'ВП', 'Армия'];

export function createFaction(c: any) {
  let ready = false;
  const me = () => c.me();
  const menu = (title: string, rows: Row[]) => { c.shop().menu(title, rows); document.getElementById('shop')!.classList.add('phone'); };
  // машины по рангам: имя, минимальный ранг, цвет, длина, высота кабины, макс. скорость
  function fleet(f: any) {
    const p = POLICE.includes(f.name), color = Number('0x' + f.color.slice(1));
    const car = (name: string, min: number, col: number, len: number, tall: number, top: number) => ({ name, min, color: col, len, tall, top, lights: p, stripe: color });
    return [
      car(p ? 'Патриот ППС' : 'Служебная Прима', 1, p ? 0xf2f4f8 : color, 4.2, p ? 1 : 0.65, 25),
      car(p ? 'Октава ДПС' : 'Служебная Камея', 6, p ? 0xf2f4f8 : 0x1d1f24, 4.5, 0.6, 33),
      car(p ? 'Бавар M5 ДПС' : 'Глыба 63 (служебная)', 12, p ? 0x1a2b55 : 0x0c0c0e, 4.6, p ? 0.55 : 1.15, 44),
      ...(p ? [car('Броневик Барс', 12, 0x39452f, 5.2, 1.3, 28)] : []),
    ];
  }
  function canDrive(car: any) {
    const u = car.userData, f = c.factions[me().faction];
    if (!u.min || c.founder()) return true;
    if (f?.name === u.faction && me().rank + 1 >= u.min) return true;
    c.print('ВНИМАНИЕ', `Эта машина доступна фракции «${u.faction}» с ${u.min} ранга`);
    return false;
  }
  const log = (text: string) => { (me().logs ??= []).push({ t: new Date().toLocaleTimeString('ru-RU'), type: 'Админ/Фракции', text }); c.print('Рация', `[R] ${text}`); c.save(); };
  function set(b: any, f: any, r: number) {
    b.f = f;
    b.r = r;
    b.g.userData.key = '';
    (me().roster ??= {})[b.id] = { f: f.name, r };
    c.retag(b);
  }
  const byName = (n: string) => (n === CIVIL.name ? CIVIL : c.factions.find((f: any) => f.name === n));
  function open() {
    const f = c.factions[me().faction];
    if (!f) return c.print('Сервер', 'Вы не состоите во фракции');
    const mine = c.founder() ? 20 : me().rank + 1;
    const staff = c.bots.filter((b: any) => b.f === f).sort((a: any, b: any) => b.r - a.r);
    const member = (b: any) => () => {
      if (mine < 18 || (b.r + 1 >= mine && !c.founder())) return c.print('Сервер', 'Управлять можно с 18 ранга и только младшими');
      const change = (r: number, word: string) => () => { set(b, f, r); log(`${me().nick} ${word} ${b.name}: ${f.ranks[r]} [${r + 1}/20]`); open(); };
      const rows: Row[] = [['⬆️ Повысить', 0, change(Math.min(Math.min(mine, 20) - 2, b.r + 1), 'повысил')], ['⬇️ Понизить', 0, change(Math.max(0, b.r - 1), 'понизил')]];
      if (mine >= 20) rows.push(['🚪 Уволить', 0, () => menu('Причина увольнения', ['Прогул', 'Нарушение устава', 'По собственному желанию'].map((why): Row => [why, 0, () => {
        if (me().leaders?.[f.name] === b.id) me().leaders[f.name] = 0;
        set(b, CIVIL, 0);
        log(`${me().nick} уволил ${b.name} из «${f.name}». Причина: ${why}`);
        open();
      }]))]);
      menu(`${b.name}, ранг ${b.r + 1}`, rows);
    };
    menu(`🏛️ ${f.name}`, [
      ['🚗 Автопарк по рангам', 0, () => menu('Автопарк', fleet(f).map((m): Row => [`${m.name} (с ${m.min} ранга)`, 0, () => {
        c.close();
        c.print('Сервер', c.callCar(m));
        if (c.car()) Object.assign(c.car().userData, { min: m.min, faction: f.name });
      }]))],
      ...(mine >= 20 ? [['➕ Пригласить в организацию', 0, () => menu('Без работы', c.bots.filter((b: any) => b.f === CIVIL).map((b: any): Row => [`Пригласить ${b.name}`, 0, () => { set(b, f, 0); log(`${me().nick} принял ${b.name} в «${f.name}» на 1 ранг`); open(); }]))] as Row] : []),
      [`${me().nick} (вы): ${me().rank + 1}/20`, 0, () => {}],
      ...staff.map((b: any): Row => [`${b.name}: ${f.ranks[b.r]} ${b.r + 1}/20`, 0, member(b)]),
    ]);
  }
  function update() {
    if (ready || !me()) return;
    ready = true;
    // в первый раз 12 ботов остаются без работы
    me().roster ??= Object.fromEntries(c.bots.filter((b: any) => b.id > 138).map((b: any) => [b.id, { f: CIVIL.name, r: 0 }]));
    for (const b of c.bots) { const s = me().roster[b.id]; if (s && byName(s.f)) set(b, byName(s.f), s.r); }
    c.save();
  }
  return { open, update, canDrive };
}
