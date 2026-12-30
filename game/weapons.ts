// 200 единиц оружия и спецсредств, названия свои
export type Gun = { cat: string; mag: number; delay: number; range: number; len: number; price: number; spread: number; pellets?: number; armour?: number };
export const GUNS: Record<string, Gun> = {};
const series = 'Сокол,Беркут,Ястреб,Кедр,Гранит,Вепрь,Шторм,Барс,Рысь,Заря,Тайфун,Кобальт,Ирбис,Буран,Витязь'.split(',');
function add(cat: string, count: number, first: string, base: Omit<Gun, 'cat'>) {
  for (let i = 0; i < count; i++) {
    const name = i ? `${series[i % 15]}-${cat}-${Math.floor(i / 15) + 1}` : first;
    GUNS[name] = { ...base, cat, mag: base.mag + (base.mag > 1 ? i % 5 : 0), delay: Math.max(70, base.delay - (i % 7) * 8), range: base.range + (base.range > 10 ? i % 9 * 3 : 0), len: base.len + (i % 4) * 0.04, price: base.price + i * Math.round(base.price / 12) };
  }
}
add('П', 35, 'Пистолет', { mag: 12, delay: 300, range: 60, len: 0.3, price: 25000, spread: 0.012 });
add('ПП', 30, 'Вихрь', { mag: 30, delay: 130, range: 50, len: 0.45, price: 60000, spread: 0.035 });
add('АВ', 45, 'Автомат', { mag: 30, delay: 140, range: 90, len: 0.85, price: 120000, spread: 0.022 });
add('ДР', 25, 'Дробовик', { mag: 6, delay: 800, range: 30, len: 0.8, price: 80000, spread: 0.08, pellets: 6 });
add('СН', 25, 'Снайперка', { mag: 5, delay: 1200, range: 200, len: 1.2, price: 300000, spread: 0 });
add('ПУЛ', 15, 'Пулемёт', { mag: 100, delay: 120, range: 110, len: 1.1, price: 600000, spread: 0.03 });
const melee = (names: string, range: number, len: number, price: number) => names.split(',').forEach((n, i) => (GUNS[n] = { cat: 'СПЕЦ', mag: 0, delay: 500, range, len, price: price + i * 700, spread: 0 }));
melee('Дубинка,Телескопическая дубинка,Дубинка ФССП,Резиновая палка,Штурмовой щуп', 2.8, 0.6, 3000);
melee('Электрошокер,Тайзер,Тайзер МВД,Электродубинка,Тайзер ФССП', 6, 0.3, 9000);
melee('Нож,Охотничий нож,Боевой нож,Кинжал,Мачете,Катана,Танто,Топорик,Лопатка,Монтировка,Бита,Кастет,Сабля', 2.5, 0.7, 2000);
GUNS['Лёгкий бронежилет'] = { cat: 'СПЕЦ', mag: 0, delay: 0, range: 0, len: 0, price: 8000, spread: 0, armour: 50 };
GUNS['Тяжёлый бронежилет'] = { cat: 'СПЕЦ', mag: 0, delay: 0, range: 0, len: 0, price: 20000, spread: 0, armour: 100 };
export const CATS: [string, string][] = [['П', 'Пистолеты'], ['ПП', 'Пистолеты-пулемёты'], ['АВ', 'Автоматы'], ['ДР', 'Дробовики'], ['СН', 'Снайперки'], ['ПУЛ', 'Пулемёты'], ['СПЕЦ', 'Спецсредства']];

export function model(box: any, group: any, g: Gun) {
  const tint = { 'П': 0x222226, 'ПП': 0x2b2f36, 'АВ': 0x2f2a20, 'ДР': 0x3a2416, 'СН': 0x2c3a2c, 'ПУЛ': 0x33363a, 'СПЕЦ': 0x8a9099 }[g.cat]!;
  box(0, -0.75 - g.len / 2, 0, 0.09, g.len, 0.11, tint, group); // ствол и корпус
  if (g.mag) box(0, -0.85, -0.14, 0.07, 0.12, g.mag > 40 ? 0.34 : 0.22, 0x111114, group);
  if (g.len > 0.7) box(0, -0.66, -0.05, 0.08, 0.3, 0.18, 0x4a2f1c, group);
  if (g.cat === 'СН') box(0, -1.05, 0.12, 0.08, 0.35, 0.08, 0x0a0a0a, group);
}
