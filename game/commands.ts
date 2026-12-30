import { ADMINS, isFounder } from './mainmenu';
// 200 команд. Формат: имя=что пишется в чат. Особые эффекты ниже в fx.
const U = `me=;do=;try=;todo=;b=;s=;w=;r=;rb=;d=;db=;ad=;gov=;news=;sms=;pass=паспорт;lic=лицензии;med=медкарту;showud=удостоверение;stats=;mn=;id=;members=;leaders=;deps=;time=;pay=;skill=;quest=;rep=
cuff=надел наручники на;uncuff=снял наручники с;gotome=повёл за собой;su=объявил в розыск;clear=снял розыск с;ticket=выписал штраф;arrest=посадил в КПЗ;frisk=обыскал;take=изъял права и оружие у;m=говорит в мегафон:;break=поставил ограждение;arest_im=арестовал имущество;dolg=проверил долги;sud=открыл судебное заседание;prigovor=вынес приговор;advokat=предложил услуги адвоката;heal=вылечил;medcard=выдал медкарту;fire=тушит пожар;tie=связал;untie=развязал;gag=вставил кляп;rob=ограбил;capture=начал капт;search=начал поиск;checkdoc=проверил документы у;wanted=;salute=отдал честь;report=сдал доклад начальству;siren=включил сирену
lock=;engine=;lights=;trunk=открыл багажник;hood=открыл капот;fixcar=;fuel=;park=;sellcar=;anim=;sit=сел;dance=танцует;hi=пожал руку;kiss=поцеловал;smoke=закурил;eat=;drink=;mask=;gps=;call=позвонил;radio=включил музыку в машине;belt=пристегнулся;window=опустил окно;horn=посигналил;wave=помахал рукой;clap=аплодирует;laugh=смеётся;cry=плачет;sleep=лёг спать;pushup=отжимается;squat=приседает;lean=облокотился на стену;point=указал пальцем на;handsup=поднял руки;photo=сделал фото;selfie=сделал селфи;incar=;eject=;nick=;form=`;
const A = `tp=;goto=;gethere=;tppos=;sp=;spawn=;fly=;slap=;freeze=;unfreeze=;gm=;invis=;jump=;speed=;flip=
veh=;delveh=;repair=;givegun=;givemoney=;setmoney=;setskin=;setnick=;setleader=;makeleader=;invite=;uninvite=;giverank=;sethp=;setarmour=;setweather=;settime=;givepass=;givelic=;clearinv=;giveitem=;delitem=;setbank=;setage=;setsex=
a=;ans=;kick=;ban=;unban=;warn=;unwarn=;jail=;unjail=;mute=;unmute=;skick=;sban=;offban=;resetdata=;cc=;msg=;mp=;startmp=;stopmp=;check=;recon=;reoff=;givedonate=;admins=
spawnbot=;delbots=;respawnbots=;botchat=;botsay=;botme=;botgoto=;botfollow=;botstop=;botwar=;botpeace=;event_crash=;event_fire=;event_court=;payday=;x2=;restart=;botcount=;botinfo=;botrank=;botfreeze=;botunfreeze=;botdance=;botsalute=;botheal=;botjail=;botkick=;botallgoto=;botallfollow=;botscatter=;botsize=;botrandom=;event_race=;event_robbery=;event_end=`;
const parse = (s: string) => s.split(/[;\n]/).map((x) => x.split('=') as [string, string]);
export const user = parse(U), admin = [...parse(A), ...parse('setdonate=;givealldocs=;givemed=;givemedcard=;givenarco=;givevb=;delo=;dopros=;vigovor=')];

export function createCommands(c: any) {
  const st = c.st, bots: any[] = c.bots;
  const out = (tag: string, text: string) => c.print(tag, text);
  const sys = (t: string) => out('Сервер', t);
  const act = (t: string) => out('Действия', `${c.me().nick} ${t}`);
  const P = () => c.player().position;
  const money = (n: number) => { c.me().cash = Math.max(0, n); c.save(); sys(`Наличные: ${c.me().cash} ₽`); };
  const bot = (a: string) => { const b = bots.find((x) => x.id === Number(a)); if (!b) sys('Нет бота с таким ID. Список: /members или /botcount'); return b; };
  const tp = (x: number, z: number) => P().set(x, 0, z);
  const info = (b: any) => `ID ${b.id}: ${b.f.name}: ${b.f.ranks[b.r]} [${b.r + 1}/20]`;
  const mine = () => c.factions[c.me().faction];
  const join = (i: number, r: number) => { if (!c.factions[i]) return sys('Фракция: номер от 1 до 30'); Object.assign(c.me(), { faction: i, rank: r }); c.refresh(); act(`теперь ${c.factions[i].name}: ${c.factions[i].ranks[r]} [${r + 1}/20]`); };
  const rnd = () => bots[Math.floor(Math.random() * bots.length)];
  const all = (fn: (b: any) => void) => { bots.forEach(fn); sys(`Выполнено для ботов: ${bots.length}`); };
  const car = () => { const v = c.car(); if (!v) sys('Сначала вызовите машину: /veh'); return v; };
  const toggle = (k: string, name: string) => { st[k] = !st[k]; sys(`${name}: ${st[k] ? 'вкл' : 'выкл'}`); };

  // эффекты: a — все слова после команды, t — они же строкой
  const fx: Record<string, (a: string[], t: string) => unknown> = {
    me: (_, t) => act(t), do: (_, t) => out('Действия', `${t} (( ${c.me().nick} ))`),
    try: (_, t) => act(`${t} | ${Math.random() < 0.5 ? 'Удачно' : 'Неудачно'}`),
    todo: (_, t) => { const [say, what] = t.split('*'); act(`сказал «${say}», ${what ?? ''}`); },
    b: (_, t) => c.say('nrp', t), s: (_, t) => out('Крик', `${c.me().nick}: ${t.toUpperCase()}!`), w: (_, t) => out('Шёпот', `${c.me().nick}: ${t}`),
    r: (_, t) => (mine() ? c.say('radio', t) : sys('Вы не во фракции')), rb: (_, t) => (mine() ? c.say('radio', `(( ${t} ))`) : sys('Вы не во фракции')),
    d: (_, t) => (mine() ? out('Департамент', `${mine().name} ${c.me().nick}: ${t}`) : sys('Вы не во фракции')),
    db: (_, t) => out('Департамент', `(( ${c.me().nick}: ${t} ))`), ad: (_, t) => out('Объявление', `${t}. Отправил ${c.me().nick}`),
    gov: (_, t) => (mine() ? out('Гос. волна', `${mine().name}: ${t}`) : sys('Вы не во фракции')), news: (_, t) => out('СМИ', `Эфир: ${t}`),
    sms: ([id, ...m]) => bot(id) && out('SMS', `→ ID ${id}: ${m.join(' ')}`),
    pass: () => act(`показал паспорт: ${c.me().nick}, возраст ${c.me().age}`),
    stats: () => sys(`${c.me().nick} | наличные ${c.me().cash} | банк ${c.me().bank} | ${mine()?.name ?? 'без фракции'} | розыск ${st.wanted}`),
    mn: () => c.menu(), id: (_, t) => bots.filter((b) => b.f.name.includes(t)).slice(0, 5).forEach((b) => sys(info(b))),
    members: () => bots.filter((b) => !mine() || b.f === mine()).slice(0, 8).forEach((b) => sys(info(b))),
    leaders: () => bots.filter((b) => b.r === 19).slice(0, 8).forEach((b) => sys(info(b))),
    deps: () => bots.filter((b) => b.r === 18).slice(0, 8).forEach((b) => sys(info(b))),
    time: () => sys(new Date().toLocaleString('ru-RU')),
    pay: ([id, n]) => { const s = Number(n); if (!bot(id)) return; if (!(s > 0 && s <= c.me().cash)) return sys('Неверная сумма'); money(c.me().cash - s); },
    skill: () => sys(`Навыки: вождение ${st.km.toFixed(0)}, служба ${c.me().rank ?? 0}`), quest: () => sys('Квест: проедьте по всем четырём районам'),
    rep: (_, t) => out('Репорт', `${c.me().nick}: ${t}`), wanted: () => sys(`Уровень розыска: ${st.wanted}`),
    su: ([id]) => bot(id) && (st.wanted++, act(`объявил в розыск ID ${id}`)), clear: ([id]) => bot(id) && ((st.wanted = 0), act(`снял розыск с ID ${id}`)),
    gotome: ([id]) => { const b = bot(id); if (b) b.follow = true; }, arrest: ([id]) => { const b = bot(id); if (b) { b.g.position.set(-22, 0, -30); b.follow = false; act(`посадил в КПЗ ID ${id}`); } },
    lock: () => car() && toggle('locked', 'Замок'), engine: () => car() && toggle('off', 'Двигатель заглушен'),
    lights: () => car() && (toggle('lights', 'Фары'), c.lights(st.lights)), fixcar: () => car() && act('починил машину'), fuel: () => car() && ((st.km = 0), c.refuel(), act('заправил машину')),
    park: () => car() && ((st.off = true), act('припарковал машину')), sellcar: () => car() && (c.delveh(), money(c.me().cash + 20000)),
    anim: () => sys('/sit /dance /wave /clap /laugh /cry /sleep /pushup /squat /bow /handsup'),
    eat: () => ((st.food = Math.min(100, st.food + 30)), (st.hp = Math.min(100, st.hp + 10)), act(`поел. Здоровье ${st.hp}`)), drink: () => ((st.hp = Math.min(100, st.hp + 5)), act(`попил. Здоровье ${st.hp}`)),
    mask: () => toggle('mask', 'Маска'), gps: () => setTimeout(() => c.shop().gps()),

    tp: () => sys('/goto ID или /tppos x z. Районы: -300 -270, 300 -270, -300 270, 300 270'),
    goto: ([id]) => { const b = bot(id); if (b) tp(b.g.position.x + 1.5, b.g.position.z); },
    gethere: ([id]) => bot(id)?.g.position.set(P().x + 2, 0, P().z),
    tppos: (a) => { const x = Number(a[0]), z = Number(a[a.length - 1]); if (Number.isFinite(x + z)) tp(x, z); }, sp: () => tp(7, 12), spawn: ([id]) => { const b = bot(id); if (b) b.g.position.copy(b.home); },
    fly: () => toggle('fly', 'Полёт (пробел вверх, C вниз)'), slap: ([id]) => { const b = bot(id); if (b) b.g.position.y += 3; },
    freeze: ([id]) => { if (!id) st.freeze = true; else { const b = bot(id); if (b) { b.follow = false; b.frozen = true; } } },
    unfreeze: ([id]) => { if (!id) st.freeze = false; else { const b = bot(id); if (b) b.frozen = false; } },
    gm: () => toggle('gm', 'Бессмертие'), invis: () => { c.player().visible = !c.player().visible; }, jump: () => (P().y += 6), speed: () => toggle('fast', 'Супер-скорость'),
    flip: () => car() && (c.car().rotation.y += Math.PI), veh: (_, t) => sys(c.veh(t)), delveh: () => c.delveh(), repair: () => car() && (c.repair(), sys('Машина починена')),
    givemoney: ([n]) => money(c.me().cash + (Number(n) || 0)), setmoney: ([n]) => money(Number(n) || 0), setbank: ([n]) => ((c.me().bank = Number(n) || 0), c.save()),
    givegun: (_, t) => c.shop().give(t), giveitem: (_, t) => { if (t) c.me().inv.push(t); c.redraw(); },
    delitem: (_, t) => { c.me().inv = c.me().inv.filter((x: string) => x !== t); c.redraw(); }, clearinv: () => { c.me().inv = ['Паспорт', 'Телефон']; c.redraw(); },
    givepass: () => fx.giveitem([], 'Паспорт'), givelic: () => fx.giveitem([], 'Права'),
    setskin: ([v]) => /^#[0-9a-f]{6}$/i.test(v) ? ((c.me().color = v), c.refresh()) : sys('Пример: /setskin #2255cc'),
    setnick: ([v]) => v && ((c.me().shown = v.slice(0, 24)), c.refresh()), setage: ([n]) => { c.me().age = Number(n) || c.me().age; c.save(); }, setsex: ([v]) => { c.me().gender = v === 'f' ? 'f' : 'm'; c.refresh(); },
    setleader: ([, f]) => join(Number(f) - 1, 19), makeleader: ([f]) => join(Number(f) - 1, 19), invite: ([, f]) => join(Number(f) - 1, 0),
    uninvite: () => { c.me().faction = null; c.refresh(); }, giverank: (a) => { const r = Number(a[a.length - 1]); mine() && r >= 1 && r <= 20 ? join(c.me().faction, r - 1) : sys('Нужна фракция и ранг 1-20'); },
    sethp: (a) => sys(`Здоровье: ${(st.hp = Number(a[a.length - 1]) || 100)}`), setarmour: (a) => sys(`Броня: ${(st.armour = Number(a[a.length - 1]) || 100)}`),
    setweather: ([w]) => ((v: string) => ['ясно', 'туман', 'дождь', 'снег'].includes(v) ? (st.weather = v) : sys('ясно, туман, дождь или снег'))(({ snow: 'снег', rain: 'дождь', fog: 'туман', clear: 'ясно' } as any)[w] ?? w), settime: ([h]) => (st.clock = (Number(h) || 0) % 24),
    a: (_, t) => out('Админ-чат', t), ans: ([id, ...m]) => (id ? out('Ответ', `ID ${id}: ${m.join(' ')}`) : sys('Пример: /ans 5 текст')), msg: (_, t) => out('ВНИМАНИЕ', t), cc: () => c.wipe(),
    jail: ([id, m]) => { const b = bot(id); if (b) { b.g.position.set(-22, 0, -30); b.frozen = true; sys(`ID ${id} в деморгане на ${m || 10} мин.`); } },
    unjail: ([id]) => { const b = bot(id); if (b) { b.frozen = false; b.g.position.copy(b.home); } },
    mute: () => toggle('mute', 'Мут вашего чата'), unmute: () => (st.mute = false),
    check: ([id]) => { const b = bot(id); if (b) sys(info(b)); }, recon: ([id]) => { st.recon = bot(id); }, reoff: () => (st.recon = null),
    givedonate: ([n]) => { c.me().donate = (c.me().donate ?? 0) + (Number(n) || 0); c.save(); }, resetdata: () => c.reset(), admins: () => sys(`Администраторы: ${c.me().nick}`),
    mp: (_, t) => sys(`Мероприятие создано: ${t}`), startmp: () => sys('Мероприятие началось'), stopmp: () => sys('Мероприятие окончено'),
    spawnbot: (_, t) => c.addBot(c.factions.find((f: any) => f.name === t) ?? mine() ?? c.factions[0], P().x + 2, P().z),
    delbots: () => { bots.forEach((b) => c.scene.remove(b.g)); bots.length = 0; }, respawnbots: () => all((b) => { b.g.position.copy(b.home); b.follow = b.frozen = false; }),
    botchat: (_, t) => { const b = rnd(); if (b) out('Общий', `${b.f.name} ${b.id}: ${t}`); }, botsay: ([id, ...m]) => bot(id) && out('Общий', `${bots.find((x) => x.id === +id)?.name}: ${m.join(' ')}`),
    botme: ([id, ...m]) => bot(id) && out('Действия', `${bots.find((x) => x.id === +id)?.name} ${m.join(' ')}`), botgoto: ([id]) => fx.gethere([id], ''),
    botfollow: ([id]) => fx.gotome([id], ''), botstop: ([id]) => { bots.forEach((b) => (!id || b.id === +id) && (b.follow = false)); },
    botwar: () => { const [x, z] = [P().x, P().z - 5]; bots.filter((b) => b.f.name === 'ОПГ' || b.f.name === 'МВД').forEach((b, i) => b.g.position.set(x + i * 1.5 - 2, 0, z)); out('Действия', 'ОПГ и МВД устроили потасовку'); },
    botpeace: () => fx.respawnbots([], ''), payday: () => c.payday(), x2: () => toggle('x2', 'X2'),
    restart: () => { sessionStorage.setItem('quiet', '1'); location.reload(); }, botcount: () => sys(`Ботов: ${bots.length}, ID от 1`),
    botinfo: ([id]) => fx.check([id], ''), botrank: ([id, r]) => { const b = bot(id); if (b && +r >= 1 && +r <= 20) { b.r = +r - 1; c.retag(b); } },
    botfreeze: ([id]) => fx.freeze([id || '0'], ''), botunfreeze: ([id]) => fx.unfreeze([id || '0'], ''),
    botdance: () => all((b) => (b.spin = !b.spin)), botsalute: () => all((b) => b.g.lookAt(P().x, 0, P().z)), botheal: () => sys('Боты здоровы'),
    botjail: ([id]) => fx.jail([id, '10'], ''), botkick: ([id]) => { const b = bot(id); if (b) { c.scene.remove(b.g); bots.splice(bots.indexOf(b), 1); } },
    botallgoto: () => all((b) => b.g.position.set(P().x + Math.random() * 16 - 8, 0, P().z + Math.random() * 16 - 8)), botallfollow: () => all((b) => (b.follow = true)),
    botscatter: () => all((b) => b.g.position.set(Math.random() * 200 - 100, 0, Math.random() * 20 - 10)), botsize: ([n]) => all((b) => b.g.scale.setScalar(Math.min(3, Math.max(0.5, +n || 1)))),
    botrandom: () => all((b) => { b.r = Math.floor(Math.random() * 20); c.retag(b); }),
  };
  fx.form = ([v]) => { const f = ['summer', 'winter', 'parad'].includes(v) ? v : undefined; st.form = f; sys(f ? `Форма: ${f}` : 'Форма по погоде. Ещё: /form summer, winter или parad'); };
  const rc = (n: number) => { c.me().donate = Math.max(0, n); c.save(); sys(`Донат: ${c.me().donate} RC`); };
  const give = (k: string) => (a: string[]) => { if (a[0]) return need(a[0], () => sys(`Документ выдан ID ${a[0]}`)); c.mm().doc(k); sys('Документ выдан вам'); };
  Object.assign(fx, {
    nick: async ([v, pass]: string[]) => {
      if (!/^[A-Z][a-z]+_([A-Z][a-z]+|\d{4})$/.test(v ?? '')) return sys('Пример: /nick Ivan_Petrov');
      if (ADMINS.includes(v)) {
        try {
          if (!(await c.authenticateFounder(pass, v))) return out('ВНИМАНИЕ', 'Нужен корректный пароль Основателя');
        } catch (error) {
          console.error('Ошибка проверки пароля Основателя:', error);
          return out('ВНИМАНИЕ', 'Не удалось проверить пароль на сервере');
        }
      }
      await c.setNick(v);
      sys(`Ваш ник: ${v}`);
      if (isFounder(c.me())) c.mm().cheer();
    },
    givedonate: ([a, b]: string[]) => { if (b) return need(a, (x) => out('Общий', `${x.name}: спасибо за ${b} RC!!`)); rc((c.me().donate ?? 0) + (Number(a) || 0)); },
    setdonate: ([n]: string[]) => rc(Number(n) || 0),
    givepass: give('pass'), givemed: give('med'), givemedcard: give('med'), givenarco: give('narco'), givevb: give('vb'),
    givealldocs: (a: string[]) => { if (a[0]) return need(a[0], () => sys(`Все документы выданы ID ${a[0]}`)); c.mm().allDocs(); sys('Все документы выданы вам'); },
    delo: ([id]: string[]) => need(id, (b) => out('СК', `Возбуждено дело на ID ${b.id}`)),
    dopros: ([id]: string[]) => need(id, (b) => out('СК', `Допрос ID ${b.id}: «Ничего не знаю, требую адвоката»`)),
    vigovor: ([id]: string[]) => need(id, (b) => { b.warns = (b.warns ?? 0) + 1; out('Действия', `Выговор ID ${b.id}: ${b.warns}/3`); }),
    setleader: ([, ...f]: string[]) => { const name = f.join(' '); const i = c.factions.findIndex((x: any) => x.name.toLowerCase() === name.toLowerCase()); join(i >= 0 ? i : Number(name) - 1, 19); },
  });
  // задержанные
  const need = (id: string, fn: (b: any) => unknown) => { const b = bot(id); if (b) fn(b); };
  const out_ = (b: any) => { if (!b.incar) return; b.incar = false; c.scene.add(b.g); const v = c.car()?.position ?? P(); b.g.position.set(v.x + 2.5, 0, v.z); b.g.scale.setScalar(1); };
  const jailBot = (b: any) => { out_(b); b.follow = false; b.cuffed = false; b.frozen = true; b.g.position.set(-22, 0, -9); };
  Object.assign(fx, {
    cuff: ([id]: string[]) => need(id, (b) => { b.cuffed = true; b.frozen = true; b.follow = false; act(`надел наручники на ID ${id}`); }),
    uncuff: ([id]: string[]) => need(id, (b) => { b.cuffed = b.frozen = false; act(`снял наручники с ID ${id}`); }),
    gotome: ([id]: string[]) => need(id, (b) => { out_(b); b.frozen = false; b.follow = true; act(`повёл за собой ID ${id}`); }),
    incar: ([id]: string[]) => need(id, (b) => {
      const v = c.car();
      if (!v) return sys('Сначала вызовите машину');
      b.incar = true; b.follow = false; b.frozen = true;
      v.add(b.g); b.g.position.set(0.4, 0.2, -0.8); b.g.scale.setScalar(0.55);
      act(`посадил ID ${id} на заднее сиденье`);
    }),
    eject: ([id]: string[]) => need(id, (b) => { out_(b); b.frozen = !!b.cuffed; act(`высадил из машины ID ${id}`); }),
    arrest: ([id]: string[]) => need(id, (b) => { jailBot(b); act(`посадил в КПЗ ID ${id}`); }),
    su: ([id]: string[]) => need(id, (b) => { b.wanted = Math.min(5, (b.wanted ?? 0) + 1); act(`объявил в розыск ID ${id}: ${'★'.repeat(b.wanted)}`); }),
    clear: ([id]: string[]) => need(id, (b) => { b.wanted = 0; act(`снял розыск с ID ${id}`); }),
    ticket: ([id, n]: string[]) => need(id, (b) => { const s = Number(n) || 5000; b.debt = (b.debt ?? 0) + s; act(`выписал штраф ${s} ₽ ID ${id}`); }),
    dolg: ([id]: string[]) => need(id, (b) => sys(`ID ${id}: долг ${b.debt ?? 0} ₽`)),
    arest_im: ([id]: string[]) => need(id, (b) => { act(`арестовал имущество ID ${id}, взыскано ${b.debt ?? 0} ₽`); b.debt = 0; }),
    sud: ([id]: string[]) => need(id, (b) => { out_(b); b.follow = false; b.frozen = true; b.court = true; out('Суд', `Открыто заседание по делу ID ${id}`); }),
    prigovor: ([id, n]: string[]) => need(id, (b) => { if (!b.court) return sys('Сначала /sud [ID]'); b.court = false; jailBot(b); out('Суд', `ID ${id} приговорён на ${Number(n) || 10} мин.`); }),
  });
  for (const k of ['ban', 'sban', 'kick', 'skick', 'offban', 'banip']) fx[k] = ([id, ...why]) => { const b = bot(id); if (!b) return; c.scene.remove(b.g); bots.splice(bots.indexOf(b), 1); st.banned.push(b); if (k[0] !== 's') out('ВНИМАНИЕ', `${bots.find((x) => x.id === +id)?.name}: /${k} ${why.join(' ')}`); };
  fx.unban = () => { const b = st.banned.pop(); if (b) { bots.push(b); c.scene.add(b.g); sys(`Разбанен ID ${b.id}`); } };
  fx.warn = ([id, ...why]) => bot(id) && sys(`Предупреждение ID ${id}: ${why.join(' ')}`); fx.unwarn = ([id]) => bot(id) && sys(`Варн снят с ID ${id}`);
  for (const k of ['event_crash', 'event_fire', 'event_court', 'event_race', 'event_robbery']) fx[k] = () => out('ВНИМАНИЕ', { event_crash: 'ДТП на главной: вызываются ГИБДД и МЗ', event_fire: 'Пожар в Промзоне: вызывается МЧС', event_court: 'Заседание суда: ждём ФССП', event_race: 'Гонка стартует на главной', event_robbery: 'Ограбление банка' }[k]!);
  fx.event_end = () => sys('Событие завершено');

  return (line: string) => {
    const [name, ...a] = line.slice(1).trim().split(/\s+/);
    if (name === 'help') return c.help();
    const found = [...user, ...admin].find((x) => x[0] === name);
    if (admin.some((x) => x[0] === name) && !isFounder(c.me())) return out('ВНИМАНИЕ', 'Ошибка: У вас нет прав администратора!');
    if (!found) return sys('Нет такой команды. Введите /help');
    if (fx[name]) return fx[name](a, a.join(' '));
    const verb = found[1];
    act(`${verb} ${a.join(' ')}`);
  };
}
