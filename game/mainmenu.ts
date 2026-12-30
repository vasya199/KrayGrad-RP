import { DEALERS } from './shops';
import { notState } from './ranks';
import { LAWS } from './laws';

export const ADMINS = ['Adiscc_Admin'];
export const DOCS: Record<string, [string, number]> = { pass: ['Паспорт', 50], med: ['Медкарта', 80], narco: ['Справка от нарколога', 80], drive: ['Водительское удостоверение', 60], gun: ['Лицензия на оружие', 90], fish: ['Лицензия на рыбалку', 50], vb: ['Военный билет', 290], diploma: ['Диплом о высшем образовании', 200] };
const founderSessions = new WeakSet<object>();
export const isFounder = (me: any) => !!me && ADMINS.includes(me.nick) && founderSessions.has(me);
export async function authenticateFounder(me: any, password: string, verify: (password: string) => Promise<boolean>, nick = me?.nick) {
  if (!me || !ADMINS.includes(nick) || !(await verify(password))) return false;
  founderSessions.add(me);
  return true;
}
export function revokeFounder(me: any) {
  if (me && typeof me === 'object') founderSessions.delete(me);
}

export function createMainMenu(c: any) {
  const $ = (id: string) => document.getElementById(id)!;
  let tab = 0, loaded = false, law = 0;
  const me = () => c.me();
  const info = (t: string) => c.print('Сервер', t);
  const el = (tag: string, text: string, fn?: () => void) => {
    const e = document.createElement(tag);
    e.textContent = text;
    if (fn) e.onclick = fn;
    $('mbody').append(e);
    return e;
  };
  const save = () => { c.save(); render(); };
  const buy = (text: string, price: number, run: () => void) => el('button', `${text}: ${price} RC`, () => {
    if ((me().donate ?? 0) < price) return info('Не хватает RC');
    me().donate -= price;
    run();
    info(`Куплено: ${text}`);
    save();
  });
  const doc = (k: string) => { (me().docs ??= {})[k] = true; if (k === 'gun') me().license = true; if (k === 'diploma' && !(me().diplomas ??= []).includes('Университет')) me().diplomas.push('Университет'); c.save(); };
  const allDocs = () => Object.keys(DOCS).forEach(doc);
  const pack = (money: number) => { allDocs(); me().vip = true; me().bank += money; };

  const TABS: [string, () => void][] = [
    ['👤 Персонаж / Статистика', () => { if (ADMINS.includes(me().nick) && !isFounder(me())) { const i = el('input', '') as HTMLInputElement; i.type = 'password'; i.autocomplete = 'current-password'; i.placeholder = 'Пароль Основателя'; el('button', 'Подтвердить права', () => { void c.authenticateFounder(i.value, me().nick).then((ok: boolean) => { if (!ok) return info('Неверный пароль'); cheer(); save(); }).catch((error: unknown) => { console.error('Ошибка проверки пароля Основателя:', error); info('Не удалось проверить пароль на сервере'); }); }); } const m = me(), f = c.factions[m.faction]; [`Уровень: ${1 + Math.floor((m.skill?.drive ?? 0) / 100)}`, `Фракция: ${f?.name ?? 'нет'}`, `Ранг: ${f ? `${m.rank + 1}/20, ${f.ranks[m.rank]}` : '—'}`, `Выговоры: ${m.warns ?? 0}/3`, `Зарплата: ${5000 + (f ? m.rank * 1500 : 0)} ₽${m.vip ? ' (VIP x2)' : ''}`, `Наличные: ${m.cash} ₽`, `Банк: ${m.bank} ₽`, `Дипломы: ${m.diplomas?.join(', ') || 'нет'}`].forEach((t) => el('p', t)); }],
    ['📄 Мои документы', () => { Object.entries(DOCS).forEach(([k, [n]]) => el('p', `${me().docs?.[k] ? '✅' : '❌'} ${n}`)); el('p', `УДО: ${c.factions[me().faction]?.name ?? 'нет'}`); }],
    ['🏠 Имущество', () => { Object.keys(me().homes ?? {}).forEach((h) => el('p', h === 'villa' ? 'Особняк' : 'Квартира')); (me().cars ?? []).forEach((x: any) => el('p', `${x.name} ${x.plate ?? ''}`)); }],
    ['🎯 Навыки и Квесты', () => { const k = me().skill ?? {}; el('p', `Стрельба: ${Math.floor(k.shoot ?? 0)}`); el('p', `Вождение: ${Math.floor(k.drive ?? 0)}`); el('p', `Выносливость: ${Math.floor(k.run ?? 0)}`); el('button', 'Ежедневный бонус за вход: 10 000 ₽', () => { const d = new Date().toDateString(); if (me().daily === d) return info('Уже получен сегодня'); me().daily = d; me().cash += 10000; save(); }); }],
    ['💎 Донат-магазин (RC)', () => {
      el('h3', 'Документы и лицензии');
      Object.entries(DOCS).forEach(([k, [n, p]]) => buy(n, p, () => doc(k)));
      el('h3', 'Стартовые паки');
      buy('Пак «Новичок»', 199, () => { doc('pass'); doc('drive'); me().bank += 500000; });
      buy('Пак «Силовик / Госслужащий»', 490, () => pack(2000000));
      buy('Пак «Олигарх / Мажор»', 1490, () => { pack(15000000); const [name, , top, color, len, tall] = DEALERS[2][1]; c.addCar({ name, top, color, len, tall }); });
      el('h3', 'Услуги и валюта');
      buy('Обмен 100 RC на 1 000 000 ₽', 100, () => (me().bank += c.st.x2 ? 2000000 : 1000000));
      buy('VIP (зарплата x2)', 300, () => (me().vip = true));
      buy('Снять выговор', 150, () => (me().warns = Math.max(0, (me().warns ?? 0) - 1)));
      buy('Смена ника (затем /nick Имя_Фамилия)', 100, () => (me().nickTicket = true));
      el('h3', 'Транспорт и кейсы');
      buy('Кейс «Россия Онлайн»', 250, () => { const r = Math.random(); if (r < 0.1) { me().donate += 1000; info('Выпало: 1000 RC'); } else if (r < 0.5) { const k = Object.keys(DOCS)[Math.floor(Math.random() * 8)]; doc(k); info(`Выпало: ${DOCS[k][0]}`); } else { me().bank += 1500000; info('Выпало: 1 500 000 ₽'); } });
      el('button', 'Автокейс, Блатной и Оружейный кейсы', () => { close(); c.cases(); });
    }],
    ['✉ Репорт', () => { const i = el('input', '') as HTMLInputElement; i.placeholder = 'Ваш вопрос'; el('button', 'Отправить', () => { if (!i.value.trim()) return; c.print('Репорт', i.value); c.reports().push({ from: me().nick, text: i.value }); c.print('Админ-бот', 'Обращение принято. Ответы на частые вопросы есть в /help.'); i.value = ''; }); }],
    ['📚 Правила и Законодательство', () => {
      const bar = el('div', ''), q = el('input', '') as HTMLInputElement, list = el('div', '');
      bar.id = 'lawtabs';
      q.placeholder = 'Поиск по статьям';
      const show = () => { list.textContent = ''; for (const t of LAWS[law][1].filter((t) => t.toLowerCase().includes(q.value.toLowerCase()))) { const p = document.createElement('p'); p.textContent = t; list.append(p); } };
      LAWS.forEach(([name], i) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { law = i; q.value = ''; show(); }; bar.append(b); });
      q.oninput = show;
      show();
    }],
    ['⚙ Настройки и Помощь', () => { el('p', 'WASD: ходить | Shift: бежать | E: действие | G: взаимодействие | I: инвентарь | P: телефон | F: машина | T: чат | Esc: меню'); el('button', 'Графика и звук', () => c.open('menu')); el('button', 'Список команд', () => c.run('/help')); }],
  ];
  function render() {
    if ($('main').hidden || !me()) return;
    $('mside').textContent = $('mbody').textContent = '';
    TABS.forEach(([name], i) => { const b = document.createElement('button'); b.textContent = name; b.className = i === tab ? 'on' : ''; b.onclick = () => { tab = i; render(); }; $('mside').append(b); });
    const m = me(), card = document.createElement('div');
    m.static ??= `${100 + Math.floor(Math.random() * 900)}-${100 + Math.floor(Math.random() * 900)}`;
    card.id = 'card';
    card.textContent = `🙂 ${m.nick}\n${isFounder(m) ? '[Основатель Проекта]\n' : ''}Статик: #${m.static}\nДонат: ${m.donate ?? 0} RC`;
    if (isFounder(m)) card.className = 'admin';
    const plus = document.createElement('button');
    plus.textContent = '+';
    plus.onclick = () => { tab = 4; render(); };
    card.append(plus);
    const side = (text: string, fn: () => void) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; $('mside').append(b); };
    side('🏛️ Фракция / Работа', () => { close(); c.faction(); });
    side('👔 Гардероб фракции', () => c.ward());
    if (isFounder(m)) {
      side('💻 Консоль Основателя', () => c.srv().open());
      side('👑 Админ-состав', () => { tab = -1; render(); });
      side(`📩 Репорты (${c.reports().length})`, () => { tab = -2; render(); });
      side('📜 Логи сервера', () => { tab = -3; render(); });
      side('🚪 Выйти из игры', () => c.quit());
    }
    $('mside').append(card);
    if (tab >= 0) return TABS[tab][1]();
    if (tab === -3) return c.logs(el);
    if (tab === -2 && isFounder(m)) {
      const list = c.reports();
      if (!list.length) el('p', 'Обращений нет');
      for (const r of list) {
        el('p', `${r.from}: ${r.text}`);
        const input = el('input', '') as HTMLInputElement;
        input.placeholder = 'Ваш ответ';
        const done = () => { list.splice(list.indexOf(r), 1); render(); };
        el('button', 'Ответить', () => { c.print('Репорт', `${c.me().nick} → ${r.from}: ${input.value || 'Уже разбираемся'}`); c.print('Общий', `${r.from}: спасибо!`); done(); });
        if (r.bot) el('button', 'Телепорт к игроку', () => { c.player().position.set(r.bot.g.position.x + 2, 0, r.bot.g.position.z); c.close(); });
        if (r.bot) {
          el('button', '🧲 Телепортировать к себе', () => { const p = c.player().position; r.bot.g.position.set(p.x + 2, 0, p.z); c.close(); });
          el('button', '👁️ Следить (выход: /reoff)', () => { c.st.recon = r.bot; c.close(); });
        }
        el('button', '✅ Закрыть репорт', done);
      }
      return;
    }
    for (const [b, level] of c.srv().staff()) {
      el('p', `[Admin Lvl ${level}] ${b.name} [ID: ${b.id}]`);
      el('button', 'Повысить', () => { c.srv().setAdmin(b, Math.min(8, level + 1)); render(); });
      el('button', 'Снять', () => { c.srv().setAdmin(b, 0); render(); });
    }
    el('p', 'Назначить нового бота можно в Консоли Основателя.');
  }
  function close() { c.close(); }
  new MutationObserver(render).observe($('main'), { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).tagName === 'INPUT' || !c.player() || e.repeat) return;
    if (e.code === 'KeyM') return $('main').hidden ? c.busy() || c.open('main') : close();
    if (e.code === 'F6') { tab = 4; c.open('main'); render(); }
  });
  // при устройстве в госструктуру нужны документы
  addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id !== 'join' || notState.includes(c.nearName())) return;
    const miss = ['pass', 'med', 'narco', 'vb'].filter((k) => !me().docs?.[k]);
    if (!miss.length) return;
    e.stopPropagation();
    info(`Для трудоустройства не хватает: ${miss.map((k) => DOCS[k][0]).join(', ')}`);
  }, true);

  function cheer() {
    const lines = ['АААА АДМИН ЗАШЁЛ!!', 'Adiscc_Admin дай денег пж!!', 'Админ дай донат RC пжпж!', 'Adiscc_Admin привет, дай гелик!!', 'Ого, сам Adiscc_Admin в сети!'];
    const p = c.player().position;
    const list = [...c.bots].sort((a, b) => a.g.position.distanceTo(p) - b.g.position.distanceTo(p)).slice(0, 9);
    list.forEach((b, i) => setTimeout(() => { c.print('Общий', `${b.name}: ${lines[i % 5]}`); b.g.lookAt(p.x, b.g.position.y, p.z); b.g.position.y = 0.8; }, 400 + i * 500));
  }
  function update(dt: number) {
    if (!c.player() || !me()) return;
    if (!loaded) { loaded = true; if (isFounder(me()) && !sessionStorage.getItem('quiet')) cheer(); sessionStorage.removeItem('quiet'); }
    const k = (me().skill ??= {});
    if (c.driving()) k.drive = (k.drive ?? 0) + (Math.abs(c.speed()) * dt) / 50;
    else if (c.keys.has('ShiftLeft')) k.run = (k.run ?? 0) + dt / 5;
  }
  return { update, cheer, doc, allDocs, show: (t: number) => { tab = t; c.open('main'); render(); } };
}
