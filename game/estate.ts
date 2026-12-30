import * as THREE from 'three';
import { dress } from './uniform';

export const PARKS: [number, number][] = [[-275, -275], [275, 275], [-275, 275]];
const OUTFITS: [string, string][] = [['Повседневная форма', 'summer'], ['Парадная с фуражкой', 'parad'], ['Тактический спецназ', 'tactical'], ['Зимний бушлат', 'winter'], ['Форма ДПС (жилет)', 'dps'], ['Гражданская (снять форму)', 'civil']];

export function createEstate(c: any) {
  const $ = (id: string) => document.getElementById(id)!;
  // все дома и подъезды: зелёный маркер, покупка и интерьер
  let houses = 0, flats = 0;
  for (const w of [...c.walls]) {
    const house = (w.w === 7 && w.d === 7) || (w.w === 10 && w.d === 9), tower = w.w === 20 && w.d === 11;
    if (!house && !tower) continue;
    for (const dx of house ? [0] : [-6, 0, 6]) {
      if (house ? houses >= 25 : flats >= 60) break;
      const x = w.x + dx, z = w.z + w.d / 2 + 1;
      c.doors.push([house ? 'house' : 'apt', house ? `Дом №${++houses}` : `Квартира №${++flats}`, x, z]);
      c.box(x, 0.12, z, 1.2, 0.14, 1.2, 0x35e06a);
      c.box(x, 1.2, z - 0.95, 1.2, 2.4, 0.12, 0x4a3226);
    }
  }
  for (const [name, x, z] of [['ТРЦ Крайград Молл', 118, 24], ['ТЦ Заречье Плаза', 375, -18]] as const) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(22, 11, 9), c.facade('#5f8fb0', 8, 3));
    m.position.set(x, 5.5, z);
    c.scene.add(m);
    c.walls.push({ x, z, w: 22, d: 9, h: 11 });
    const door = z - Math.sign(z) * 4.55;
    c.box(x, 1.6, door, 5, 3.2, 0.12, 0x123048);
    c.box(x, 11.3, z, 23, 0.6, 10, 0xe8e8ee);
    const sign = c.label([name]);
    sign.scale.set(20, 5, 1);
    sign.position.set(x, 14, z);
    c.scene.add(sign);
    c.doors.push(['mall', name, x, door - Math.sign(z) * 1]);
  }
  // парки с фонтанами
  const jets: { geo: THREE.BufferGeometry; seed: number[] }[] = [];
  PARKS.forEach(([x, z], i) => {
    c.box(x, 0.09, z, 56, 0.03, 4, 0xbdb4a0);
    c.box(x, 0.095, z, 4, 0.03, 56, 0xbdb4a0);
    for (const [y, w, col] of [[0.35, 9, 0xe8e4da], [0.6, 8, 0x3fc7f0], [1.4, 1, 0xe8e4da]]) c.box(x, y, z, w, y > 1 ? 2 : 0.4, w, col);
    for (let a = -24; a <= 24; a += 8) for (const s of [-5, 5]) if (Math.abs(a) > 6) {
      c.box(x + a, 1.3, z + s * 2.4, 0.4, 2.6, 0.4, 0x6b4a32);
      c.box(x + a, 3.4, z + s * 2.4, 2.8, 2.2, 2.8, 0x3f7a35);
      c.box(x + a, 0.5, z + s * 0.6, 2.2, 0.15, 0.6, 0x8a5a33);
    }
    const sign = c.label([`Городской парк №${i + 1}`]);
    sign.scale.set(14, 3.5, 1);
    sign.position.set(x, 8, z + 26);
    c.scene.add(sign);
    const geo = new THREE.BufferGeometry(), seed = Array.from({ length: 160 }, () => Math.random());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(480), 3));
    const drops = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfeaff, size: 0.18 }));
    drops.position.set(x, 2.4, z);
    drops.frustumCulled = false;
    c.scene.add(drops);
    jets.push({ geo, seed });
  });

  // аварии: вмятины, разбитые фары, искры и дым
  const smoke = new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 50 }, () => new THREE.Vector3())), new THREE.PointsMaterial({ color: 0x555555, size: 0.45, transparent: true, opacity: 0.6 }));
  smoke.visible = false;
  smoke.frustumCulled = false;
  c.scene.add(smoke);
  let sparks = 0, time = 0;
  function crash() {
    const car = c.car();
    if (!car || car.userData.damaged) return;
    car.userData.damaged = true;
    const body = car.children[0], cabin = car.children[1];
    car.userData.old = [body.scale.z, cabin.rotation.z];
    body.scale.z *= 0.9;
    cabin.rotation.z = 0.07;
    car.traverse((o: any) => { if (o.material?.color?.getHex() === 0xfff2b0) { o.userData.mat = o.material; o.material = new THREE.MeshStandardMaterial({ color: 0x222222 }); } });
    sparks = 0.6;
    c.print('Сервер', 'ДТП! Кузов помят. Почините: /repair или ремкомплект');
  }
  function repair() {
    const car = c.car();
    if (!car?.userData.damaged) return;
    car.userData.damaged = false;
    [car.children[0].scale.z, car.children[1].rotation.z] = car.userData.old;
    car.traverse((o: any) => { if (o.userData.mat) { o.material = o.userData.mat; delete o.userData.mat; } });
  }

  // гардероб с вращающимся манекеном
  let view: THREE.WebGLRenderer | undefined;
  const stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 260 / 360, 0.1, 20), doll = new THREE.Group();
  cam.position.set(0, 1.3, 4.2);
  cam.lookAt(0, 1.05, 0);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 3, 4);
  stage.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.8), sun, doll);
  function put(season: string) {
    const me = c.me();
    dress(doll, c.factions[me.faction], me.rank ?? 0, season, null, 1);
  }
  function wardrobe() {
    if (!c.factions[c.me().faction]) return c.print('Сервер', 'Гардероб только для сотрудников фракций');
    view ??= new THREE.WebGLRenderer({ canvas: $('doll') as HTMLCanvasElement, antialias: true, alpha: true });
    $('wlist').textContent = '';
    for (const [name, season] of OUTFITS) {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = () => { c.st.form = season; put(season); };
      $('wlist').append(b);
    }
    put(c.st.form ?? 'summer');
    c.open('ward');
  }
  $('wclose').onclick = () => c.close();

  function update(dt: number) {
    time += dt;
    for (const { geo, seed } of jets) {
      const a = geo.attributes.position as THREE.BufferAttribute;
      seed.forEach((s, i) => { const t = (time * 0.8 + s) % 1, ang = i * 2.4; a.setXYZ(i, Math.cos(ang) * t * 3.4, t * 7 - t * t * 8.6, Math.sin(ang) * t * 3.4); });
      a.needsUpdate = true;
    }
    const car = c.car();
    smoke.visible = !!car?.userData.damaged && !c.st.room;
    if (smoke.visible) {
      sparks = Math.max(0, sparks - dt);
      (smoke.material as THREE.PointsMaterial).color.set(sparks ? 0xffa020 : 0x555555);
      const a = smoke.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) { const t = (time * 0.7 + i / a.count) % 1; a.setXYZ(i, Math.sin(i * 7) * t, 1.2 + t * 2.5, Math.cos(i * 5) * t); }
      a.needsUpdate = true;
      smoke.position.set(car.position.x + Math.sin(car.rotation.y) * 1.3, 0, car.position.z + Math.cos(car.rotation.y) * 1.3);
    }
    if (view && !$('ward').hidden) { doll.rotation.y += dt; view.render(stage, cam); }
  }
  return { update, crash, repair, wardrobe };
}
