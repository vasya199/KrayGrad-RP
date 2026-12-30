import * as THREE from 'three';

export function createDecor(c: any) {
  // все одинаковые бруски рисуются пачкой по цветам: так город не тормозит
  const bins = new Map<number, THREE.Matrix4[]>(), o = new THREE.Object3D();
  const B = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, ry = 0, rz = 0) => {
    o.position.set(x, y, z); o.scale.set(w, h, d); o.rotation.set(0, ry, rz); o.updateMatrix();
    if (!bins.has(color)) bins.set(color, []);
    bins.get(color)!.push(o.matrix.clone());
  };
  const solid = (x: number, z: number, w: number, d: number, h: number) => c.walls.push({ x, z, w, d, h });
  const tree = (x: number, z: number) => { B(x, 1.2, z, 0.4, 2.4, 0.4, 0x6b4a32); B(x, 3.2, z, 2.4, 2, 2.4, 0x3f7a35, 0.6); B(x, 4.4, z, 1.5, 1, 1.5, 0x548c3a); };
  const block = (x: number, z: number, w: number, h: number, d: number, wall: string, floors: number, cols: number) => {
    const front = c.facade(wall, cols, floors), side = c.facade(wall, Math.ceil(cols / 2), floors), roof = new THREE.MeshStandardMaterial({ color: 0x55585e });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roof, roof, front, front]);
    m.position.set(x, h / 2, z);
    c.scene.add(m);
    solid(x, z, w, d, h);
  };

  // ТЦ: три этажа стекла, колонны, вывеска, флаги, парковка
  block(-375, -33, 42, 13, 18, '#5f8fb0', 3, 12);
  for (let x = -393; x <= -357; x += 6) { B(x, 2.2, -22.6, 0.7, 4.4, 0.7, 0xf2f2ee); solid(x, -22.6, 0.7, 0.7, 4.4); }
  B(-375, 4.6, -22.8, 40, 0.4, 2.4, 0xf2f2ee);
  B(-375, 13.3, -33, 43, 0.6, 19, 0xe8e8ee);
  B(-375, 1.6, -23.9, 6, 3.2, 0.15, 0x123048);
  const neon = c.label(['ТЦ КРАЙГРАД']);
  neon.scale.set(30, 7.5, 1); neon.position.set(-375, 16, -24);
  c.scene.add(neon);
  [-394, -356].forEach((x) => { B(x, 4, -22, 0.15, 8, 0.15, 0x888888); [0xffffff, 0x2457c5, 0xc92f2f].forEach((col, i) => B(x + 1.1, 7.8 - i * 0.45, -22, 2, 0.45, 0.06, col)); });
  B(-375, 0.09, -13.5, 46, 0.04, 15, 0x3b3f45);
  for (let x = -396; x <= -354; x += 3.5) if (Math.abs(x + 375) > 4) B(x, 0.13, -17, 0.12, 0.02, 5, 0xffffff);

  // квартира: подъездный дом с балконами
  block(150, 18, 16, 27, 9, '#d8c3a0', 9, 6);
  for (let y = 4; y < 26; y += 3) for (const x of [145, 155]) { B(x, y, 13, 3, 0.15, 1.1, 0x9a9a9a); B(x, y + 0.55, 12.5, 3, 0.9, 0.08, 0x6f7f8f); }
  B(150, 3, 12.6, 3.4, 0.2, 2, 0x55585e); B(150, 1.3, 13.4, 2, 2.6, 0.15, 0x4a3226);

  // особняк: два этажа, черепица, забор с воротами, бассейн
  block(171, 30, 14, 7, 10, '#f0e2c4', 2, 6);
  for (let i = 0; i < 6; i++) B(171, 7.2 + i * 0.45, 30, 15 - i * 0.6, 0.45, 11 - i * 1.9, 0xa5432f);
  B(171, 1.4, 24.9, 2, 2.8, 0.15, 0x5a3420);
  B(183.5, 0.15, 30, 6, 0.3, 10, 0xeeeeee); B(183.5, 0.32, 30, 5, 0.05, 9, 0x2ec4e8);
  B(175, 0.09, 19, 3, 0.03, 12, 0xbdb4a0);
  for (let x = 162; x <= 188; x += 1.3) { if (Math.abs(x - 175) > 3) B(x, 0.9, 14.5, 0.15, 1.8, 0.15, 0x2b2b30); B(x, 0.9, 40, 0.15, 1.8, 0.15, 0x2b2b30); }
  for (let z = 14.5; z <= 40; z += 1.3) for (const x of [162, 188]) B(x, 0.9, z, 0.15, 1.8, 0.15, 0x2b2b30);
  for (const x of [172, 178]) B(x, 1.3, 14.5, 0.6, 2.6, 0.6, 0xc9b27a);
  tree(165, 18); tree(185, 18);

  // фасады поверх простых коробок
  const front = (x: number, y: number, z: number, w: number, h: number, wall: string, cols: number, rows: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), c.facade(wall, cols, rows));
    m.position.set(x, y, z); c.scene.add(m);
  };
  const gable = (x: number, y: number, z: number, w: number, d: number) => { for (let i = 0; i < 7; i++) B(x, y + i * 0.4, z, w, 0.4, d - i * (d / 7), 0x9a3b2c); };
  // СТО: ворота, шины, подъёмник
  for (let y = 0.3; y < 3.6; y += 0.45) B(150, y, -13.4, 7, 0.4, 0.08, 0x9aa0a8);
  for (const x of [143.5, 156.5]) for (let y = 0.25; y < 1.4; y += 0.4) B(x, y, -12.8, 1, 0.35, 1, 0x17181c);
  for (const x of [148.3, 151.7]) B(x, 1, -9.5, 0.3, 2, 0.3, 0xffc020);
  // автосалоны: стекло от пола до потолка
  for (const x of [175, 225, 250]) {
    for (const dx of [-5, 5]) { B(x + dx, 2.6, -13.42, 5.6, 5, 0.06, 0x8fd0f0); for (const e of [-2.8, 0, 2.8]) B(x + dx + e, 2.6, -13.36, 0.12, 5, 0.06, 0x2b2b30); }
    B(x, 5.6, -13, 17, 0.5, 1.4, 0xe8e8ee);
  }
  // школы и университеты: окна, крыльцо, треугольные крыши
  for (const [x, h, wall] of [[300, 8, '#d9a35c'], [-300, 8, '#d9a35c'], [325, 12, '#8c4a3c'], [-325, 12, '#8c4a3c']] as const) {
    front(x, h / 2, -13.45, 18, h, wall, 7, h / 4);
    B(x, 1.4, -13.38, 2.6, 2.8, 0.06, 0x3a2416);
    for (const dx of [-3, -1.8, 1.8, 3]) B(x + dx, 1.7, -12.4, 0.35, 3.4, 0.35, 0xf2f2ee);
    B(x, 3.6, -12.7, 7.4, 0.35, 2, 0xf2f2ee);
    gable(x, h + 0.2, -18, 19, 10);
  }
  // заводы и склады: окна, трубы, ворота, контейнеры
  for (const x of [-150, -175, -225, -250]) {
    front(x, 5.3, 13.45, 16, 4.6, '#77797f', 8, 1);
    for (let y = 0.3; y < 3.2; y += 0.45) B(x - 5, y, 13.4, 4.4, 0.4, 0.08, 0x4a5560);
    for (const dx of [-5, 5]) { B(x + dx, 11, 20, 1.2, 6, 1.2, 0xa5432f); B(x + dx, 13.6, 20, 1.3, 0.6, 1.3, 0xf2f2ea); }
    B(x + 5, 1, 11.6, 5, 2, 1.8, x % 2 ? 0x2457c5 : 0xc0562f);
  }

  // разметка: [по оси x?, координата дороги, от, до, двойная сплошная?]
  const roads: [boolean, number, number, number, boolean][] = [];
  for (const h of [true, false]) {
    for (const v of [0, -200, 200, -350, 350, -480, 480]) roads.push([h, v, -500, 500, Math.abs(v) <= 200]);
    for (const v of [-70, 70]) roads.push([h, v, -125, 125, false]);
  }
  for (const v of [-30, 30]) roads.push([true, v, -66, 66, false]);
  for (const v of [-128, -96, 128]) roads.push([true, v, -125, 125, false]);
  const cross = [0, -200, 200, -350, 350, -480, 480];
  const put = (h: boolean, along: number, across: number, len: number, wid: number) => B(h ? along : across, 0.13, h ? across : along, h ? len : wid, 0.02, h ? wid : len, 0xf2f2ea);
  for (const [h, v, from, to, double] of roads) for (let a = from + 4; a < to; a += 8) {
    if (cross.some((x) => Math.abs(a - x) < 10)) continue;
    if (double) { put(h, a, v - 0.2, 8, 0.12); put(h, a, v + 0.2, 8, 0.12); } else put(h, a, v, 4, 0.18);
  }
  const lamps = [new THREE.MeshBasicMaterial({ color: 0xff3030 }), new THREE.MeshBasicMaterial({ color: 0x30ff60 })];
  const bulb = new THREE.SphereGeometry(0.25, 8, 6);
  for (const x of cross) for (const z of cross) {
    for (const d of [-7.5, 7.5]) for (let i = -3.5; i <= 3.5; i += 1.4) { B(x + i, 0.14, z + d, 0.7, 0.02, 2.6, 0xf2f2ea); B(x + d, 0.14, z + i, 2.6, 0.02, 0.7, 0xf2f2ea); }
    [[6, 6, 0], [-6, -6, 0], [6, -6, 1], [-6, 6, 1]].forEach(([dx, dz, m]) => {
      B(x + dx, 2, z + dz, 0.18, 4, 0.18, 0x30343a);
      const l = new THREE.Mesh(bulb, lamps[m]); l.position.set(x + dx, 4.2, z + dz); c.scene.add(l);
    });
  }
  for (const v of cross) for (let a = -480; a <= 480; a += 40) if (!cross.some((x) => Math.abs(a - x) < 15)) {
    for (const [x, z] of [[a, v + 6], [v - 6, a]]) { B(x, 2.6, z, 0.18, 5.2, 0.18, 0x30343a); B(x, 5.3, z, 0.6, 0.25, 0.6, 0xfff1c4); }
  }

  // дворы: заборы у частных домов, площадки у многоэтажек
  let n = 0;
  for (const w of [...c.walls]) {
    if ((w.w === 10 && w.d === 9) || (w.w === 7 && w.d === 7)) {
      const r = w.w === 7 ? 6 : 8;
      for (let i = -r; i <= r; i += 1.6) {
        B(w.x + i, 0.6, w.z - r, 1.4, 1, 0.1, 0x9a6b43);
        if (Math.abs(i) > 1.5) B(w.x + i, 0.6, w.z + r, 1.4, 1, 0.1, 0x9a6b43);
        for (const s of [-r, r]) B(w.x + s, 0.6, w.z + i, 0.1, 1, 1.4, 0x9a6b43);
      }
      B(w.x, 0.1, w.z + (w.d / 2 + r) / 2, 1.4, 0.04, r - w.d / 2, 0xbdb4a0);
      tree(w.x - r + 1.5, w.z + r - 2);
    } else if (w.w === 20 && w.d === 11) {
      const x = w.x, z = w.z + 15;
      B(x, 0.09, z, 24, 0.04, 14, 0xc7a46a);
      if (n++ % 2) {
        B(x, 0.12, z, 14, 0.03, 9, 0xb8562f);
        for (const s of [-1, 1]) { B(x + s * 6.5, 1.6, z, 0.15, 3.2, 0.15, 0xdddddd); B(x + s * 6.2, 3.2, z, 0.1, 0.9, 1.4, 0xffffff); for (const d of [-2, 2]) B(x + s * 10, 1, z + d, 0.12, 2, 0.12, 0xffffff); B(x + s * 10, 2, z, 0.12, 0.12, 4, 0xffffff); }
      } else {
        B(x - 7, 1, z, 3.5, 0.15, 1, 0xe03b3b, 0, 0.5); B(x - 8.6, 0.9, z, 0.15, 1.8, 0.9, 0x2457c5);
        for (const s of [-1.6, 1.6]) B(x + s, 1.3, z, 0.15, 2.6, 0.15, 0x2457c5);
        B(x, 2.6, z, 3.4, 0.15, 0.15, 0x2457c5); B(x, 1.4, z, 0.04, 2.4, 0.04, 0x333333); B(x, 0.55, z, 0.9, 0.1, 0.4, 0xffc020);
        B(x + 7, 0.2, z, 3, 0.4, 3, 0x8a5a33); B(x + 7, 0.42, z, 2.6, 0.05, 2.6, 0xead28a);
        for (const s of [-5, 5]) { B(x + s, 0.45, z + 5, 2.4, 0.12, 0.6, 0x8a5a33); B(x + s, 0.9, z + 5.35, 2.4, 0.5, 0.1, 0x8a5a33); }
      }
      tree(x - 11, z + 6); tree(x + 11, z + 6);
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  for (const [color, list] of bins) {
    const mesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }), list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    c.scene.add(mesh);
  }
  let t = 0;
  return { update(dt: number) { t = (t + dt) % 12; lamps[0].color.setHex(t < 6 ? 0xff3030 : 0x30ff60); lamps[1].color.setHex(t < 6 ? 0x30ff60 : 0xff3030); } };
}
