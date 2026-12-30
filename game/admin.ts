import * as THREE from 'three';

export function createAdmin(c: any) {
  const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
  const st = c.st;
  const click = (sel: string) => (document.querySelector(sel) as HTMLElement).click();
  let ready = false, down = false, timer = 0, medics: THREE.Group | null = null;
  const bot = (name: string) => c.bots.find((b: any) => b.name === name);
  const who = () => `Основатель ${c.me().nick}`;
  const alert = (t: string) => c.print('ВНИМАНИЕ', t);
  const out = (t: string) => { const d = document.createElement('div'); d.textContent = t; $('clog').append(d); $('clog').scrollTop = 1e6; };

  // Логи: всё важное из чата с точным временем
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      const text = n.textContent ?? '', me = c.me();
      if (!me || !/^(ВНИМАНИЕ|Репорт|Админ-чат)|Дом куплен/.test(text)) continue;
      const type = /посадил|бан|мут|варн|Деморган/i.test(text) ? 'Наказания' : /назнач|лидер|администратор|снял|повыс|уволил/i.test(text) ? 'Админ/Фракции' : /дом|купи/i.test(text) ? 'Имущество' : 'Прочее';
      (me.logs ??= []).push({ t: new Date().toLocaleTimeString('ru-RU'), type, text });
      if (me.logs.length > 200) me.logs.shift();
      c.save();
    }
  }).observe($('log'), { childList: true });
  const canLog = () => c.founder() || (c.me().adminLvl ?? 0) >= 6;
  function logs(el: (tag: string, text: string, fn?: () => void) => HTMLElement) {
    if (!canLog()) return el('p', 'Логи доступны с 6 уровня администратора');
    const q = el('input', '') as HTMLInputElement, bar = el('div', ''), list = el('div', '');
    q.placeholder = 'Поиск по нику';
    let filter = 'Все';
    const show = () => {
      list.textContent = '';
      for (const l of [...(c.me().logs ?? [])].reverse()) {
        if ((filter !== 'Все' && l.type !== filter) || !l.text.toLowerCase().includes(q.value.toLowerCase())) continue;
        const p = document.createElement('p');
        p.textContent = `[${l.t}] ${l.text}`;
        list.append(p);
      }
    };
    bar.id = 'lawtabs';
    for (const f of ['Все', 'Наказания', 'Админ/Фракции', 'Имущество']) { const b = document.createElement('button'); b.textContent = f; b.onclick = () => { filter = f; show(); }; bar.append(b); }
    q.oninput = show;
    show();
  }

  // Лидеры фракций (20 ранг)
  const leaders = () => (c.me().leaders ??= {});
  function place(b: any, faction: any, rank: number) {
    b.f = faction;
    b.r = rank;
    b.g.userData.key = '';
    c.retag(b);
  }
  function setLeader(b: any, f: any) {
    const old = c.bots.find((x: any) => x.id === leaders()[f.name]);
    if (old && old !== b) place(old, f, 17);
    for (const k of Object.keys(leaders())) if (leaders()[k] === b.id) delete leaders()[k];
    leaders()[f.name] = b.id;
    place(b, f, 19);
  }
  function initLeaders() {
    for (const f of c.factions) {
      if (leaders()[f.name] === 0) continue; // лидера сняли вручную
      const b = c.bots.find((x: any) => x.id === leaders()[f.name]) ?? c.bots.find((x: any) => x.f === f);
      if (b) setLeader(b, f);
    }
    c.save();
  }
  function staff(kind: string) {
    if (!c.founder()) return out('Ошибка: У вас нет прав администратора');
    const b = bot($('ctarget').value);
    if (!b) return out('Выберите игрока из списка');
    if (kind === 'unadmin') { c.srv().setAdmin(b, 0); return alert(`${who()} снял ${b.name} с поста администратора`); }
    if (kind === 'leader') { const f = c.factions[Number($('cfac').value)]; setLeader(b, f); c.save(); return alert(`${who()} назначил ${b.name} лидером фракции «${f.name}»`); }
    const name = Object.keys(leaders()).find((k) => leaders()[k] === b.id);
    if (!name) return out(`${b.name} не лидер`);
    leaders()[name] = 0;
    place(b, b.f, 0);
    c.save();
    alert(`${who()} снял ${b.name} с должности лидера «${name}» в гражданские`);
  }
  c.factions.forEach((f: any, i: number) => { const o = document.createElement('option'); o.value = String(i); o.textContent = f.name; $('cfac').append(o); });
  document.querySelectorAll<HTMLElement>('#console [data-b]').forEach((b) => (b.onclick = () => staff(b.dataset.b!)));

  // Команды без «/» в консоли
  const HELP = 'help, makeadmin ник lvl, unadmin ник, makeleader ник фракция, unleader ник, jail ник мин причина, ban/hardban ник дни причина, permban ник причина, unban, mute ник мин причина, givemoney ник сумма, givecar название, x2, payday, restart, clear';
  const history: string[] = [];
  let pos = 0;
  function run(line: string) {
    if (!c.founder()) return;
    out(`> ${line}`);
    const [cmd, nick = '', ...rest] = line.trim().split(/\s+/);
    const form = (num: string, why: string, type = 'Ban') => { $('ctarget').value = nick; $('cnum').value = num; $('cwhy').value = why; $('ctype').value = type; };
    if (cmd === 'help') return out(HELP);
    if (['unban', 'x2', 'payday', 'restart', 'clear'].includes(cmd)) return click(`#console [data-a="${cmd}"]`);
    if (cmd === 'givecar') return out(c.veh([nick, ...rest].join(' ')));
    if (cmd === 'givemoney') {
      if (nick !== c.me().nick) return out('Деньги есть только у игрока: укажите свой ник');
      c.me().cash += Number(rest[0]) || 0; c.save(); return out(`Наличные: ${c.me().cash}`);
    }
    if (!bot(nick)) return out('Нет такого ника');
    if (cmd === 'makeadmin') { form(rest[0] ?? '1', ''); return click('#console [data-a="admin"]'); }
    if (cmd === 'makeleader') { const i = c.factions.findIndex((f: any) => f.name.toLowerCase() === rest.join(' ').toLowerCase()); if (i < 0) return out('Нет такой фракции'); $('ctarget').value = nick; $('cfac').value = String(i); return staff('leader'); }
    if (cmd === 'unadmin' || cmd === 'unleader') { $('ctarget').value = nick; return staff(cmd); }
    if (cmd === 'jail' || cmd === 'mute') { form(rest[0], rest.slice(1).join(' ')); return click(`#console [data-a="${cmd}"]`); }
    if (cmd === 'ban' || cmd === 'hardban') { form(rest[0], rest.slice(1).join(' '), cmd === 'ban' ? 'Ban' : 'HardBan'); return click('#console [data-a="ban"]'); }
    if (cmd === 'permban') { form('1', rest.join(' '), 'PermBan'); return click('#console [data-a="ban"]'); }
    out('Неизвестная команда. help: список');
  }
  const exec = () => { const v = $('ccmd').value.trim(); if (!v) return; history.push(v); pos = history.length; $('ccmd').value = ''; run(v); };
  $('crun').onclick = exec;
  $('ccmd').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') exec();
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); pos = Math.max(0, Math.min(history.length, pos + (e.key === 'ArrowUp' ? -1 : 1))); $('ccmd').value = history[pos] ?? ''; }
  });

  // /logs и /reports из чата
  addEventListener('keydown', (e) => {
    const v = $('msg')?.value.trim();
    if (e.key !== 'Enter' || (e.target as HTMLElement).id !== 'msg' || (v !== '/logs' && v !== '/reports')) return;
    e.stopPropagation();
    e.preventDefault();
    $('msg').value = '';
    $('chatbar').hidden = true;
    c.menu(v === '/logs' ? -3 : -2);
  }, true);

  // Тяжёлое ранение
  function getUp(hp: number) {
    down = false;
    st.freeze = false;
    st.hp = hp;
    $('death').hidden = true;
    c.player().rotation.z = 0;
    if (medics) c.scene.remove(medics);
    medics = null;
  }
  const hospital = () => { c.player().position.set(22, 0, -9); getUp(100); c.print('Сервер', 'Вы очнулись в больнице'); };
  $('dmed').onclick = () => {
    if (medics) return;
    medics = new THREE.Group();
    c.box(0, 1.2, 0, 2, 1.6, 4.6, 0xf5f5f0, medics);
    c.box(0, 1, 0, 2.04, 0.25, 4.62, 0xd42a2a, medics);
    c.box(0, 2.15, 0, 1.2, 0.25, 0.4, 0x2457ff, medics);
    medics.position.copy(c.player().position).x += 30;
    medics.rotation.y = -Math.PI / 2;
    c.scene.add(medics);
    timer = 60;
    c.print('Рация', '[D] МЗ: экипаж выехал на вызов');
  };
  $('dsleep').onclick = hospital;
  function update(dt: number) {
    const player = c.player(), me = c.me();
    if (!player || !me) return;
    if (!ready) { ready = true; initLeaders(); }
    if (st.hp <= 0 && !down && !st.gm) {
      down = true;
      timer = 60;
      st.freeze = true;
      c.stopDriving();
      $('death').hidden = false;
      document.exitPointerLock();
    }
    if (!down) return;
    st.hp = 0;
    player.rotation.z = Math.PI / 2;
    timer -= dt;
    $('dtime').textContent = `Осталось: ${Math.ceil(timer)} с`;
    if (medics) {
      medics.position.x = Math.max(player.position.x + 3, medics.position.x - 10 * dt);
      if (medics.position.x <= player.position.x + 3.1) { c.print('Действия', 'Врач МЗ оказал первую помощь и ввёл адреналин'); getUp(60); }
    } else if (timer <= 0) hospital();
  }
  return { update, logs };
}
