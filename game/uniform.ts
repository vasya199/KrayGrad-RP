import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
const DOT = new THREE.MeshBasicMaterial({ color: 0xff2020 }), dotGeo = new THREE.BoxGeometry(0.025, 0.025, 0.01);
const GOLD = 0xe8c21a, SKIN = 0xe0b08c, BLACK = 0x141418;
const UNIFORMED = ['МВД', 'ГИБДД', 'ФССП', 'Прокуратура', 'СК', 'Суд', 'Армия', 'ФСИН', 'ВП', 'ФСО', 'ФСБ', 'Росгвардия', 'МЧС', 'Таможня', 'Налоговая'];
const CASUAL = ['ОПГ', 'Мафия', 'Картель', 'Байкеры', 'Гонщики', 'Такси', 'Гражданский'];

function part(list: THREE.BufferGeometry[], g: THREE.BufferGeometry, color: number) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  list.push(g);
}
const builder = () => {
  const list: THREE.BufferGeometry[] = [];
  return {
    B: (x: number, y: number, z: number, w: number, h: number, d: number, col: number) => part(list, new THREE.BoxGeometry(w, h, d).translate(x, y, z), col),
    S: (x: number, y: number, z: number, r: number, col: number, top = Math.PI) => part(list, new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * 2, 0, top).translate(x, y, z), col),
    mesh: () => { const m = new THREE.Mesh(mergeGeometries(list), MAT); m.name = 'dress'; m.castShadow = true; return m; },
  };
};

// f: фракция, r: ранг 0..19, season: summer | winter | parad
export function dress(target: THREE.Object3D, f: any, r: number, season: string, limbs: THREE.Object3D[] | null, seed: number) {
  if (season === 'civil') f = null;
  for (const o of [target, ...(limbs ?? []), ...(limbs ?? []).map((l) => l.userData.knee).filter(Boolean)]) for (const m of [...o.children]) if (m.name === 'dress') { o.remove(m); if (m instanceof THREE.Mesh && m.material === MAT) m.geometry.dispose(); }
  const tier = r < 6 ? 0 : r < 15 ? 1 : 2, winter = season === 'winter', parad = season === 'parad';
  const uni = !!f && UNIFORMED.includes(f.name), casual = !!f && CASUAL.includes(f.name);
  const tactical = !!f && (season === 'tactical' || (tier === 0 && !parad && ['ФСБ', 'Росгвардия'].includes(f.name)));
  const police = !!f && ['МВД', 'ГИБДД', 'ФССП'].includes(f.name);
  const base = f ? new THREE.Color(f.color) : new THREE.Color(0x4a5568);
  if (winter) base.multiplyScalar(0.65);
  if (parad) base.multiplyScalar(0.8);
  const coat = base.getHex(), trousers = base.clone().multiplyScalar(0.55).getHex();
  const t = builder(), { B, S } = t;
  if (f) {
    B(0, 1.22, 0, 0.64, 0.7, 0.46, f.name === 'МЗ' ? 0xf4f6f8 : coat);
    if (winter) { B(0, 0.86, 0, 0.66, 0.2, 0.48, coat); B(0, 1.6, 0, 0.56, 0.12, 0.44, 0x6b5138); }
    if (season === 'dps') { B(0, 1.22, 0, 0.67, 0.52, 0.49, 0xd7f02a); B(0, 1.12, 0, 0.69, 0.06, 0.51, 0xe8ecf0); }
    B(0, 0.92, 0, 0.67, 0.09, 0.49, BLACK); B(0, 0.92, 0.25, 0.1, 0.08, 0.02, GOLD);
    if (!casual) {
      B(0, 1.45, 0.235, 0.16, 0.22, 0.01, 0xf2f2f2);
      if (tier > 0 || parad) { B(0, 1.4, 0.245, 0.055, 0.3, 0.01, BLACK); B(0, 1.42, 0.253, 0.08, 0.018, 0.01, GOLD); }
      // погоны: 1–6 ранг лычки, 7–15 звёздочки, 16–20 крупные звёзды
      const count = tier === 0 ? r + 1 : tier === 1 ? ((r - 6) % 5) + 1 : r - 14;
      for (const side of [-1, 1]) {
        B(side * 0.25, 1.585, 0, 0.16, 0.03, 0.34, tier === 2 ? GOLD : BLACK);
        for (let i = 0; i < count; i++) {
          const z = -0.13 + i * 0.052;
          if (tier === 0) B(side * 0.25, 1.605, z, 0.13, 0.012, 0.022, GOLD);
          else B(side * 0.25 + (tier === 1 && r > 10 ? side * 0.03 : 0), 1.61, z, tier === 2 ? 0.05 : 0.03, 0.02, tier === 2 ? 0.045 : 0.03, tier === 2 ? 0xffffff : GOLD);
        }
      }
    }
    if (uni) {
      B(-0.14, 0.82, 0.25, 0.09, 0.2, 0.07, BLACK); B(0.18, 0.86, 0.25, 0.09, 0.08, 0.04, 0xb8bcc2);
      B(0.22, 1.5, 0.25, 0.09, 0.14, 0.06, BLACK);
      B(-0.06, 1.2, 0.24, 0.05, 0.72, 0.015, BLACK);
    }
    if (tactical) { B(0, 1.2, 0, 0.7, 0.5, 0.54, 0x2b3128); for (const x of [-0.18, 0, 0.18]) B(x, 1.08, 0.29, 0.13, 0.17, 0.06, 0x1c2119); }
    if (police) B(0.15, 1.33, 0.26, 0.11, 0.13, 0.05, BLACK);
    if ((tier === 2 || parad) && !casual) for (let i = 0; i < 6; i++) { B(-0.22 + (i % 3) * 0.07, 1.36 - Math.floor(i / 3) * 0.08, 0.24, 0.045, 0.045, 0.015, [GOLD, 0xc0c4cc, 0xc92f2f][i % 3]); }
    if (parad && !casual) for (let i = 0; i < 6; i++) B(0.28 - i * 0.04, 1.5 - Math.sin(i / 1.6) * 0.12, 0.245, 0.045, 0.02, 0.015, GOLD);
  }
  // лицо
  for (const x of [-0.08, 0.08]) { B(x, 1.87, 0.215, 0.055, 0.035, 0.02, 0xffffff); B(x, 1.87, 0.228, 0.024, 0.028, 0.01, 0x2a1c12); B(x, 1.915, 0.222, 0.08, 0.018, 0.015, 0x3a2416); }
  B(0, 1.83, 0.235, 0.035, 0.06, 0.03, 0xd39c78); B(0, 1.76, 0.218, 0.09, 0.018, 0.012, 0x9a4a42);
  if (seed % 3 === 0) B(0, 1.788, 0.228, 0.13, 0.025, 0.02, 0x3a2416);
  // головной убор
  if (f && winter) { S(0, 1.93, 0, 0.27, 0x3b2f26, Math.PI / 2); for (const x of [-0.24, 0.24]) B(x, 1.85, 0, 0.07, 0.24, 0.2, 0x3b2f26); B(0, 1.99, 0.24, 0.3, 0.1, 0.07, 0x5a4636); if (uni) B(0, 2, 0.285, 0.06, 0.06, 0.02, GOLD); }
  else if (tactical) { S(0, 1.9, 0, 0.29, 0x15181c, Math.PI * 0.55); B(0, 1.87, 0.27, 0.4, 0.14, 0.03, 0x33506b); }
  else if (f?.name === 'МЧС') { S(0, 1.93, 0, 0.28, 0xe06a1f, Math.PI / 2); B(0, 1.95, 0, 0.6, 0.04, 0.6, 0xe06a1f); }
  else if (f?.name === 'МЗ') B(0, 2.08, 0, 0.36, 0.18, 0.36, 0xffffff);
  else if (casual) { S(0, 1.9, 0, 0.255, coat, Math.PI / 2); B(0, 1.95, 0.27, 0.28, 0.03, 0.18, coat); }
  else if (uni && (tier > 0 || parad)) { B(0, 2.04, 0, 0.4, 0.09, 0.4, trousers); B(0, 2.12, 0, 0.52, 0.08, 0.5, coat); B(0, 2.0, 0.23, 0.34, 0.025, 0.12, BLACK); B(0, 2.1, 0.26, 0.07, 0.07, 0.02, GOLD); if (tier === 2 || parad) B(0, 2.05, 0.205, 0.38, 0.03, 0.01, GOLD); }
  else S(0, 1.88, -0.02, 0.245, 0x4a3020, Math.PI * 0.45);

  const legs = (side: number, T: ReturnType<typeof builder>, x: number, y: number) => {
    T.B(x, y - 0.38, 0, 0.27, 0.72, 0.29, trousers);
    if (police || tier === 2) T.B(x + side * 0.14, y - 0.38, 0, 0.015, 0.72, 0.05, 0xc92f2f);
    T.B(x, y - (tier === 0 ? 0.7 : 0.8), 0.04, 0.29, tier === 0 ? 0.3 : 0.11, 0.37, BLACK);
  };
  const arm = (side: number, T: ReturnType<typeof builder>, x: number, y: number) => {
    const short = season === 'summer' && tier === 0 && !tactical;
    T.B(x, y - (short ? 0.16 : 0.29), 0, 0.2, short ? 0.34 : 0.6, 0.22, coat);
    if (short) T.B(x, y - 0.47, 0, 0.14, 0.3, 0.16, SKIN);
    if (uni) T.B(x + side * 0.105, y - 0.16, 0, 0.012, 0.13, 0.12, GOLD);
    T.B(x, y - 0.66, 0, 0.12, 0.13, 0.14, parad ? 0xffffff : SKIN);
  };
  if (limbs) {
    // игрок: руки и ноги двигаются, поэтому их части крепятся к суставам
    if (f) limbs.forEach((joint, i) => {
      const up = builder(), low = builder(), leg = i < 2;
      up.B(0, leg ? -0.19 : -0.15, 0, leg ? 0.27 : 0.2, leg ? 0.38 : 0.32, leg ? 0.29 : 0.22, leg ? trousers : coat);
      low.B(0, leg ? -0.18 : -0.13, 0, leg ? 0.26 : 0.19, leg ? 0.36 : 0.28, leg ? 0.28 : 0.21, leg ? trousers : coat);
      if (leg) low.B(0, tier === 0 ? -0.33 : -0.4, 0.04, 0.29, tier === 0 ? 0.3 : 0.12, 0.37, BLACK);
      else low.B(0, -0.33, 0, 0.12, 0.13, 0.14, parad ? 0xffffff : SKIN);
      joint.add(up.mesh());
      joint.userData.knee?.add(low.mesh());
    });
  } else {
    for (const side of [-1, 1]) { legs(side, t, side * 0.15, 0.85); arm(side, t, side * 0.42, 1.55); }
    S(0, 1.84, 0, 0.23, SKIN);
  }
  target.add(t.mesh());
  if (police) { const d = new THREE.Mesh(dotGeo, DOT); d.name = 'dress'; d.position.set(0.17, 1.37, 0.29); target.add(d); }
}
export const blink = (time: number) => DOT.color.setHex(time % 1 < 0.5 ? 0xff2020 : 0x400808);
