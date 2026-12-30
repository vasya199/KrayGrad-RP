import * as THREE from 'three';
import { ranks, notState } from './ranks';
import { createCommands, user, admin } from './commands';
import { createShops } from './shops';
import { createHud } from './hud';
import { createInteriors } from './interiors';
import { createJobs } from './jobs';
import { createPhone } from './phone';
import { createDecor } from './decor';
import { createFaction } from './faction';
import { createTouch } from './touch';
import { createEstate, PARKS } from './estate';
import { createAdmin } from './admin';
import { createEvents } from './events';
import { createNature } from './nature';
import { createFx, surface } from './fx';
import { createServer } from './server';
import { ADMINS, authenticateFounder, isFounder, revokeFounder } from './mainmenu';
import { createMainMenu } from './mainmenu';
import { createInteract } from './interact';
import { createBotAI } from './ai';
import { createChase } from './chase';
import { dress, blink } from './uniform';

// без Electron (телефон, браузер) настройки лежат в localStorage
const read = () => { try { return JSON.parse(localStorage.getItem('kraygrad') ?? '{}'); } catch { return {}; } };
const api = (window as any).api ?? {
  loadSettings: async () => ({ nick: '', quality: 'low', resolution: '1280x720', fps: 60, master: 80, music: 50, effects: 70, sens: 1, fullscreen: false, ...read() }),
  saveSettings: async (v: object) => { try { localStorage.setItem('kraygrad', JSON.stringify({ ...read(), ...v })); } catch {} },
  verifyFounderPassword: async (password: string) => {
    const response = await fetch('/api/founder/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return response.ok;
  },
  applyWindow: async () => {}, quit: () => {},
};
const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;

async function main() {
  const s = await api.loadSettings();
  const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('view'), antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc4d9ea, 70, 180);
  const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 300);
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x4a5a3a, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.8);
  sun.position.set(40, 70, 25);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, far: 180 });
  scene.add(sun, sun.target);

  // Карта. walls: прямоугольники, сквозь которые нельзя пройти
  const walls: { x: number; z: number; w: number; d: number; h: number }[] = [];
  const unit = new THREE.BoxGeometry(1, 1, 1);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  // Свои текстуры: рисуем их кодом на холсте
  function texture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d')!);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 8;
    return tex;
  }
  const noise = (base: string, rx: number, ry: number, tile = false) =>
    new THREE.MeshStandardMaterial({ roughness: 0.95, map: texture(256, 256, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.13)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
      g.strokeStyle = 'rgba(0,0,0,.25)';
      if (tile) for (let i = 0; i < 256; i += 64) for (let j = 0; j < 256; j += 64) g.strokeRect(i, j, 64, 64);
    }, rx, ry) });
  const facade = (wall: string, cols: number, floors: number) =>
    new THREE.MeshStandardMaterial({ roughness: 0.85, map: texture(128, 128, (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 128, 4); g.fillRect(0, 0, 3, 128);
      g.fillStyle = '#e9e6dc'; g.fillRect(28, 28, 72, 76);
      const glass = g.createLinearGradient(0, 30, 128, 100);
      glass.addColorStop(0, '#8fb4d4'); glass.addColorStop(1, '#263a52');
      g.fillStyle = glass; g.fillRect(33, 33, 62, 66);
      g.fillStyle = '#e9e6dc'; g.fillRect(62, 33, 4, 66); g.fillRect(33, 55, 62, 4);
    }, cols, floors) });

  // Небо с облаками
  scene.background = texture(1024, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#3f7fca'); sky.addColorStop(0.5, '#a9cdec'); sky.addColorStop(1, '#dfe9f0');
    g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let c = 0; c < 26; c++) {
      const x = Math.random() * 1024, y = 40 + Math.random() * 190;
      for (let i = 0; i < 12; i++) {
        g.beginPath(); g.ellipse(x + Math.random() * 90, y + Math.random() * 14, 26, 11, 0, 0, 7); g.fill();
      }
    }
  });
  (scene.background as THREE.Texture).mapping = THREE.EquirectangularReflectionMapping;

  function mesh(geo: THREE.BufferGeometry, color: number | THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) {
    const mat = typeof color === 'number' ? new THREE.MeshStandardMaterial({ color, roughness: 0.8 }) : color;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, parent: THREE.Object3D = scene) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, ...surface(color) }));
    const m = new THREE.Mesh(unit, materials.get(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = h > 0.3;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const solid = (x: number, z: number, w: number, d: number, h: number, color: number) => {
    box(x, h / 2, z, w, h, d, color);
    walls.push({ x, z, w, d, h });
  };
  const ground = (w: number, d: number, y: number, mat: THREE.Material) => {
    const m = mesh(new THREE.PlaneGeometry(w, d), mat, 0, y, 0);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  };
  ground(2000, 2000, 0, noise('#5d8a43', 400, 400));
  ground(130, 16, 0.02, noise('#a9a59c', 40, 5, true));
  ground(16, 130, 0.025, noise('#a9a59c', 5, 40, true));
  ground(130, 10, 0.04, noise('#45484e', 26, 2));
  ground(10, 130, 0.045, noise('#45484e', 2, 26));
  for (let i = -63; i <= 63; i += 6) if (Math.abs(i) > 9) {
    box(i, 0.06, 0, 3, 0.02, 0.2, 0xe8e8e0);
    box(0, 0.06, i, 0.2, 0.02, 3, 0xe8e8e0);
  }
  for (let i = -4; i <= 4; i += 1.6) for (const s2 of [-7, 7]) { // зебры
    box(i, 0.065, s2, 0.8, 0.02, 2.6, 0xf2f2ea);
    box(s2, 0.065, i, 2.6, 0.02, 0.8, 0xf2f2ea);
  }
  const walls_ = ['#cdb99c', '#b9c6cc', '#c98f74', '#c3c7a8'];
  const roof = new THREE.MeshStandardMaterial({ color: 0x55585e });
  let n = 0;
  for (const x of [-45, -22, 22, 45]) for (const z of [-42, -18, 18, 42]) {
    if (z === -18 || (z === 18 && x !== 45)) continue; // здесь стоят здания фракций
    const floors = 3 + (n % 3), h = floors * 3, c = walls_[n++ % 4];
    const long = facade(c, 6, floors), short = facade(c, 3, floors);
    const house = new THREE.Mesh(unit, [short, short, roof, roof, long, long]);
    house.position.set(x, h / 2, z);
    house.scale.set(14, h, 9);
    house.castShadow = house.receiveShadow = true;
    scene.add(house);
    walls.push({ x, z, w: 14, d: 9, h });
    box(x, h + 0.15, z, 14.5, 0.3, 9.5, 0x6d7076);
    box(x + 3, h + 0.9, z, 2.5, 1.2, 2.5, 0x8a8d92);
    const front = z + (z > 0 ? -4.55 : 4.55);
    box(x, 1.2, front, 1.8, 2.4, 0.12, 0x4a3226);
    box(x, 2.65, front + (z > 0 ? -0.5 : 0.5), 3, 0.18, 1.2, 0x6d7076);
  }
  const leaves = [0x3f7a35, 0x548c3a, 0x356b30].map((c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true }));
  const crown = new THREE.IcosahedronGeometry(1, 1);
  for (let i = -56; i <= 56; i += 14) if (Math.abs(i) > 12) for (const side of [-9.5, 9.5]) {
    mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.8, 8), 0x6b4a32, i, 1.4, side);
    [[0, 3.6, 0, 1.6], [0.8, 3.1, 0.3, 1.1], [-0.7, 3.2, -0.4, 1.2], [0, 4.6, 0, 1]].forEach(([dx, y, dz, r], k) =>
      mesh(crown, leaves[k % 3], i + dx, y, side + dz).scale.setScalar(r));
    walls.push({ x: i, z: side, w: 0.6, d: 0.6, h: 2.4 });
    mesh(new THREE.CylinderGeometry(0.08, 0.14, 5.2, 8), 0x30343a, side, 2.6, i + 5);
    mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffd58a }), side, 5.4, i + 5);
    walls.push({ x: side, z: i + 5, w: 0.3, d: 0.3, h: 5 });
  }

  // Фракции: свой дом, цвет формы и 5 рангов
  // Большая карта 1000 × 1000 м: дороги и четыре новых района
  const lines = [-480, -350, -200, 200, 350, 480];
  const asphalt = (w: number, d: number, x: number, z: number, y: number) => {
    ground(w, d, y, noise('#45484e', Math.ceil(w / 5), Math.ceil(d / 5)));
    scene.children[scene.children.length - 1].position.set(x, y, z);
  };
  for (const v of lines) { asphalt(1000, 10, 0, v, 0.07); asphalt(10, 1000, v, 0, 0.075); }
  for (const s4 of [-1, 1]) { asphalt(375, 10, s4 * 312, 0, 0.065); asphalt(10, 375, 0, s4 * 312, 0.066); }
  const kinds = [
    { name: 'Северный', w: 20, h: 27, d: 11, wall: '#b4bfc9', cols: 8, floors: 9, at: [-300, -270] },
    { name: 'Заречье', w: 10, h: 4, d: 9, wall: '#d9c195', cols: 3, floors: 1, at: [300, -270] },
    { name: 'Промзона', w: 26, h: 8, d: 18, wall: '#8d8f93', cols: 4, floors: 2, at: [-300, 270] },
    { name: 'Южный', w: 18, h: 15, d: 10, wall: '#c98f74', cols: 6, floors: 5, at: [300, 270] },
  ];
  const spots: [number, number][][] = [[], [], [], []];
  for (let x = -450; x <= 450; x += 42) for (let z = -450; z <= 450; z += 42) {
    if ((Math.abs(x) < 145 && Math.abs(z) < 145) || (x > -410 && x < -340 && Math.abs(z) < 60) || (x > 130 && x < 200 && z > 0 && z < 60) || PARKS.some(([px, pz]) => Math.abs(x - px) < 40 && Math.abs(z - pz) < 40) || [0, ...lines].some((v) => Math.abs(x - v) < 20 || Math.abs(z - v) < 16)) continue;
    spots[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)].push([x, z]);
  }
  const place = new THREE.Object3D();
  const roofCone = new THREE.ConeGeometry(7, 2.8, 4);
  kinds.forEach((k, i) => {
    const front = facade(k.wall, k.cols, k.floors), side = facade(k.wall, Math.ceil(k.cols / 2), k.floors);
    const houses = new THREE.InstancedMesh(unit, [side, side, roof, roof, front, front], spots[i].length);
    houses.castShadow = houses.receiveShadow = true;
    spots[i].forEach(([x, z], n2) => {
      place.position.set(x, k.h / 2, z);
      place.scale.set(k.w, k.h, k.d);
      place.updateMatrix();
      houses.setMatrixAt(n2, place.matrix);
      walls.push({ x, z, w: k.w, d: k.d, h: k.h });
      if (i === 1) mesh(roofCone, 0x8c3f33, x, 5.3, z).rotation.y = Math.PI / 4;
    });
    scene.add(houses);
    const sign = label([`Район ${k.name}`]);
    sign.scale.set(30, 7.5, 1);
    sign.position.set(k.at[0], 34, k.at[1]);
    scene.add(sign);
  });

  const factions = [
    { name: 'Мэрия', x: -45, z: -18, color: '#6b3fa0', ranks: [] as string[] },
    { name: 'МВД', x: -22, z: -18, color: '#1f3a8a', ranks: [] as string[] },
    { name: 'МЗ', x: 22, z: -18, color: '#e8eef2', ranks: [] as string[] },
    { name: 'Армия', x: 45, z: -18, color: '#4b5d2a', ranks: [] as string[] },
    { name: 'МЧС', x: -45, z: 18, color: '#d9661f', ranks: [] as string[] },
    { name: 'ГИБДД', x: -22, z: 18, color: '#2f6f8f', ranks: [] as string[] },
    { name: 'СМИ', x: 22, z: 18, color: '#8a3f8f', ranks: [] as string[] },
    { name: 'ФССП', x: -90, z: 18, color: '#24304a', ranks: [] as string[] },
    { name: 'Суд', x: -114, z: 18, color: '#202024', ranks: [] as string[] },
    { name: 'Росгвардия', x: -90, z: -18, color: '#3d4a3a', ranks: [] as string[] },
    { name: 'ФСБ', x: -114, z: -18, color: '#14233d', ranks: [] as string[] },
    { name: 'Прокуратура', x: 90, z: 18, color: '#1d3557', ranks: [] as string[] },
    { name: 'СК', x: 114, z: 18, color: '#4a2030', ranks: [] as string[] },
  ];
  // ещё 17 фракций стоят двумя рядами на новых улицах
  ['ФСО', 'ФСИН', 'ВП', 'Таможня', 'Налоговая', 'Автошкола', 'Банк', 'РЖД', 'Почта', 'Такси', 'ЖКХ', 'ЧОП', 'ОПГ', 'Мафия', 'Картель', 'Байкеры', 'Гонщики']
    .forEach((name, i) => {
      const colors = ['#2a3b5c', '#4a5560', '#5a6b3a', '#2f6b5e', '#7a5c2e', '#c98a1f', '#1f7a4a', '#b0362f'];
      const x = [12, -12, 36, -36, 60, -60, 84, -84, 108, -108, 132, -132][i % 12];
      factions.push({ name, x, z: i < 12 ? -140 : 140, color: colors[i % 8], ranks: [] });
    });
  for (const f of factions) f.ranks = ranks[f.name];
  for (const z of [-128, 128]) {
    ground(290, 8, 0.08, noise('#45484e', 58, 2));
    scene.children[scene.children.length - 1].position.z = z;
  }

  // Боты у входов: случайное звание из 20
  const body = new THREE.CapsuleGeometry(0.3, 0.6, 4, 8), legsGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.8, 8), headGeo = new THREE.SphereGeometry(0.23, 12, 10);
  const bots: any[] = [];
  let srv: any;
  let botId = 0;
  function retag(b: any) {
    if (b.tag) b.g.remove(b.tag);
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 64;
    const g2 = c.getContext('2d')!;
    g2.font = 'bold 36px sans-serif'; g2.textAlign = 'center'; g2.lineWidth = 6;
    const lvl = srv?.level(b) ?? 0;
    const text = `${lvl ? `[Admin Lvl ${lvl}] ` : ''}${b.name ?? ''} [ID: ${b.id}] ${b.f.name} ${b.r + 1}/20`;
    g2.strokeText(text, 512, 46, 1000);
    g2.fillStyle = lvl ? '#ff5a5a' : '#fff'; g2.fillText(text, 512, 46, 1000);
    b.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
    b.tag.scale.set(6.4, 0.4, 1);
    b.tag.position.set(0, b.id % 2 ? 2.55 : 3, 0);
    b.g.add(b.tag);
  }
  function addBot(f: any, x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    const b = { id: ++botId, f, r: Math.floor(Math.random() * 20), g, home: g.position.clone() } as any;
    retag(b);
    bots.push(b);
  }
  for (const f of factions) for (const dx of [-3.5, 3.5]) addBot(f, f.x + dx, f.z - Math.sign(f.z) * 5.7);
  // ещё 90 ботов: всего 150 (силовики, крайм, работяги)
  const POWER = ['ГИБДД', 'МВД', 'ФСБ', 'Росгвардия', 'ФССП', 'Суд', 'Прокуратура', 'Армия'];
  const groups: [any[], number][] = [[factions.filter((f) => POWER.includes(f.name)), 34], [factions.filter((f) => f.name === 'ОПГ' || f.name === 'Мафия'), 26], [factions.filter((f) => !POWER.includes(f.name) && !['ОПГ', 'Мафия', 'Картель'].includes(f.name)), 30]];
  for (const [list, count] of groups) for (let i = 0; i < count; i++) {
    const f = list[i % list.length];
    addBot(f, f.x + ((i * 7) % 17) - 8, f.z - Math.sign(f.z) * (6 + (i % 3)));
  }
  function label(lines: string[], color = '#fff') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d')!;
    g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.lineWidth = 6;
    lines.forEach((text, i) => {
      g.fillStyle = color;
      g.strokeText(text, 256, 50 + i * 50, 500); g.fillText(text, 256, 50 + i * 50, 500);
    });
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  }
  for (const f of factions) {
    const z = f.z - Math.sign(f.z) * 5.7; // вход смотрит на дорогу
    const base = { 'Мэрия': '#e6d7ae', 'МВД': '#8aa0c8', 'МЗ': '#f2f2ee', 'Армия': '#7c8558', 'МЧС': '#e08a4a', 'ГИБДД': '#9cc3d4', 'СМИ': '#b79ac4', 'ФССП': '#8fa0bd', 'Суд': '#d9cbb0', 'Росгвардия': '#8b9a7e', 'ФСБ': '#7d8ca6', 'Прокуратура': '#a7b8d0', 'СК': '#b89aa2' }[f.name] ?? f.color;
    const front6 = facade(base, 6, 3), side = facade(base, 3, 3);
    const hall = new THREE.Mesh(unit, [side, side, roof, roof, front6, front6]);
    hall.position.set(f.x, 4, f.z);
    hall.scale.set(16, 8, 9);
    hall.castShadow = hall.receiveShadow = true;
    scene.add(hall);
    walls.push({ x: f.x, z: f.z, w: 16, d: 9, h: 8 });
    box(f.x, 8.2, f.z, 16.6, 0.4, 9.6, Number('0x' + f.color.slice(1)));
    box(f.x, 1.3, f.z - Math.sign(f.z) * 4.55, 2.6, 2.6, 0.12, 0x33261e);
    if (f.name === 'Мэрия') {
      for (const dx of [-5, -2.5, 2.5, 5]) mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 12), 0xfaf6ea, f.x + dx, 3, -13);
      [0xffffff, 0x2457c5, 0xc92f2f].forEach((c, k) => box(f.x + 1, 11 - k * 0.4, f.z, 2, 0.4, 0.1, c));
      box(f.x, 9.8, f.z, 0.12, 3.2, 0.12, 0x666666);
    }
    if (f.name === 'МВД') { box(f.x - 1, 8.7, -14, 1.6, 0.6, 0.6, 0x2457ff); box(f.x + 1, 8.7, -14, 1.6, 0.6, 0.6, 0xff3030); }
    if (f.name === 'МЗ') { box(f.x, 6, -13.4, 0.8, 2.6, 0.15, 0xd42a2a); box(f.x, 6, -13.4, 2.6, 0.8, 0.15, 0xd42a2a); }
    if (f.name === 'Армия') for (const dx of [-6, 6]) solid(f.x + dx, -12.6, 2.5, 1, 1.2, 0x4b5d2a);
    const sign = label([f.name, 'вход']);
    sign.scale.set(6, 1.5, 1);
    sign.position.set(f.x, 4.2, z);
    scene.add(sign);
    const mark = mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 24), Number('0x' + f.color.slice(1)), f.x, 0.08, z);
    mark.castShadow = false;
  }

  // Большая карта: новые дороги, частный сектор и парк
  for (const v of [-70, 70]) {
    ground(250, 8, 0.05, noise('#45484e', 50, 2));
    scene.children[scene.children.length - 1].position.z = v;
    ground(8, 250, 0.055, noise('#45484e', 2, 50));
    scene.children[scene.children.length - 1].position.x = v;
  }
  for (const s3 of [-1, 1]) {
    ground(60, 10, 0.04, noise('#45484e', 12, 2));
    scene.children[scene.children.length - 1].position.x = s3 * 95;
    ground(10, 60, 0.045, noise('#45484e', 2, 12));
    scene.children[scene.children.length - 1].position.z = s3 * 95;
  }
  const pitched = new THREE.ConeGeometry(5.2, 2.6, 4);
  for (const x of [-108, -92]) for (const z of [32, 50, 90, 108]) { // частный сектор
    solid(x, z, 7, 7, 3.4, z % 4 ? 0xd9c7a0 : 0x9db8a0);
    mesh(pitched, 0x8c3f33, x, 4.7, z).rotation.y = Math.PI / 4;
    box(x + 3.55, 1.1, z, 0.12, 2.2, 1.3, 0x4a3226);
  }
  for (let x = 28; x <= 112; x += 12) for (const z of [84, 96, 110]) { // парк
    mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.8, 8), 0x6b4a32, x, 1.4, z);
    mesh(crown, leaves[(x + z) % 3], x, 3.8, z).scale.setScalar(1.8);
    walls.push({ x, z, w: 0.6, d: 0.6, h: 2.4 });
  }

  // Новый район: улицы и кирпичные дома
  for (const [w, d, x, z] of [[128, 8, 0, -97], [8, 48, -32, -98], [8, 48, 32, -98]]) {
    ground(w, d, 0.06 + w / 100000, noise('#45484e', Math.ceil(w / 5), Math.ceil(d / 5)));
    scene.children[scene.children.length - 1].position.x = x;
    scene.children[scene.children.length - 1].position.z = z;
  }
  [-48, -16, 16, 48].forEach((x, i) => [-84, -110].forEach((z) => {
    const floors = i % 2 ? 3 : 2, h = floors * 3;
    const long = facade(i % 2 ? '#b4694f' : '#d9b36c', 6, floors), short = facade(i % 2 ? '#b4694f' : '#d9b36c', 3, floors);
    const house = new THREE.Mesh(unit, [short, short, roof, roof, long, long]);
    house.position.set(x, h / 2, z);
    house.scale.set(14, h, 9);
    house.castShadow = house.receiveShadow = true;
    scene.add(house);
    walls.push({ x, z, w: 14, d: 9, h });
    box(x, h + 0.25, z, 15, 0.5, 10, 0x7a3b30);
    box(x, 1.2, z + (z < -97 ? 4.55 : -4.55), 1.8, 2.4, 0.12, 0x3b2a20);
  }));

  // Персонаж
  let player: THREE.Group | undefined;
  let legs: THREE.Object3D[] = [];
  function spawn(c: any) {
    const faction = factions[c.faction];
    const old = player;
    if (old) scene.remove(old);
    player = new THREE.Group();
    const clothes = Number('0x' + (faction?.color ?? c.color).slice(1));
    const capsule = (r: number, len: number, color: number, y: number, x = 0, parent: THREE.Object3D = player!) =>
      mesh(new THREE.CapsuleGeometry(r, len, 6, 12), color, x, y, 0, parent);
    const limb = (x: number, y: number, r: number, len: number, color: number, end: number) => {
      const joint = new THREE.Group();
      joint.position.set(x, y, 0);
      const knee = new THREE.Group();
      knee.position.y = -(len + r) / 2;
      capsule(r, len / 2 - r / 2, color, -(len + r) / 4, 0, joint);
      capsule(r * 0.9, len / 2 - r / 2, color, -(len + r) / 4, 0, knee);
      mesh(new THREE.SphereGeometry(r * 1.15, 10, 8), end, 0, -(len + r) / 2, 0.03, knee);
      joint.add(knee);
      joint.userData.knee = knee;
      player!.add(joint);
      return joint;
    };
    const f = c.gender === 'f';
    // порядок: левая нога, правая нога, правая рука, левая рука
    legs = [
      limb(-0.15, 0.85, 0.12, 0.62, 0x2c3444, 0x1d1d22), limb(0.15, 0.85, 0.12, 0.62, 0x2c3444, 0x1d1d22),
      limb(f ? -0.34 : -0.4, 1.52, 0.09, 0.55, clothes, 0xe0b08c), limb(f ? 0.34 : 0.4, 1.52, 0.09, 0.55, clothes, 0xe0b08c),
    ];
    capsule(f ? 0.24 : 0.29, 0.36, clothes, 1.22).scale.z = 0.7;
    mesh(new THREE.SphereGeometry(0.23, 20, 16), 0xe0b08c, 0, 1.84, 0, player);
    mesh(new THREE.SphereGeometry(0.25, 20, 16, 0, Math.PI * 2, 0, Math.PI * (f ? 0.62 : 0.42)), 0x4a3020, 0, 1.86, -0.03, player).rotation.x = -0.3;
    for (const x of [-0.08, 0.08]) mesh(new THREE.SphereGeometry(0.028, 8, 8), 0x1d1d22, x, 1.86, 0.215, player);
    const tag = label(faction ? [c.shown ?? c.nick, `${faction.name}: ${faction.ranks[c.rank]} [${c.rank + 1}/20]`] : [c.shown ?? c.nick]);
    tag.scale.set(3, 0.75, 1);
    tag.position.y = faction ? 2.55 : 2.35;
    player.add(tag);
    player.position.set(7, 0, 12);
    player.rotation.y = Math.PI; // спиной к камере
    if (old) { player.position.copy(old.position); player.rotation.copy(old.rotation); }
    scene.add(player);
    setup(c);
  }

  // Предметы и инвентарь
  let me: any;
  const items = new THREE.Group();
  scene.add(items);
  const save = () => api.saveSettings({ character: me });
  async function setNick(nick: string) {
    s.nick = nick;
    if (me) {
      if (!ADMINS.includes(nick)) revokeFounder(me);
      me.nick = nick;
      delete me.shown;
    }
    if (!me && s.character) s.character.nick = nick;
    await api.saveSettings({ nick, character: me ?? s.character ?? null });
    if (me && player) {
      const old = player;
      scene.remove(old);
      spawn(me);
      player!.position.copy(old.position);
      player!.rotation.copy(old.rotation);
    } else ($('register-nick') as HTMLInputElement).value = nick;
  }
  function drawItems() {
    items.clear();
    for (const it of me.world) {
      box(it.x, 0.35, it.z, 0.5, 0.5, 0.5, 0xf2b632, items);
      const tag = label([it.name]);
      tag.scale.set(3, 0.75, 1);
      tag.position.set(it.x, 0.9, it.z);
      items.add(tag);
    }
    $('guns').textContent = '';
    for (const n of Object.keys(me.guns ?? {})) {
      const b = document.createElement('button');
      b.textContent = `В руки: ${n}`;
      b.onclick = () => { shop.equip(n); show(''); lock(); };
      $('guns').append(b);
    }
    $('slots').textContent = '';
    for (let i = 0; i < 12; i++) {
      const b = document.createElement('button');
      b.textContent = me.inv[i] ?? '';
      b.onclick = () => {
        if (!me.inv[i]) return;
        if (me.inv[i] === 'Телефон') return openPhone();
        if (me.inv[i] === 'Паспорт') {
          $('passport').textContent = `${me.nick}, возраст ${me.age}, пол ${me.gender === 'f' ? 'женский' : 'мужской'}`;
          return;
        }
        const [name] = me.inv.splice(i, 1);
        say('action', `выбросил предмет «${name}»`);
        me.world.push({ name, x: player!.position.x, z: player!.position.z });
        drawItems(); save();
      };
      $('slots').append(b);
    }
  }
  function setup(c: any) {
    me = c;
    me.inv ??= [];
    me.id ??= `${100 + Math.floor(Math.random() * 900)}-${100 + Math.floor(Math.random() * 900)}`;
    me.cash ??= 1000;
    me.bank ??= 5000;
    me.world ??= ['Паспорт', 'Телефон', 'Вода', 'Ключ', 'Аптечка', 'Рация']
      .map((name, i) => ({ name, x: 7, z: 16 + i * 4 }));
    for (const name of ['Телефон', 'Паспорт']) { // выдаются сразу
      me.world = me.world.filter((it: any) => it.name !== name);
      if (!me.inv.includes(name)) me.inv.unshift(name);
    }
    save();
    drawItems();
  }
  function money(message = '') {
    $('balance').textContent = `На счёте: ${me.bank} ₽. Наличные: ${me.cash} ₽.`;
    $('bmsg').textContent = message;
  }
  function openPhone() {
    money();
    app('bank');
    show('phone');
    keys.clear();
    document.exitPointerLock();
  }
  function transfer(sign: number) {
    const sum = Number($('sum').value);
    if (!Number.isInteger(sum) || sum <= 0) return money('Введите сумму целым числом.');
    if (sum > (sign > 0 ? me.cash : me.bank)) return money('Не хватает денег.');
    me.cash -= sign * sum;
    me.bank += sign * sum;
    save();
    money('Готово.');
  }
  $('put').onclick = () => transfer(1);
  $('take').onclick = () => transfer(-1);
  $('pclose').onclick = () => { show(''); lock(); };
  addEventListener('keydown', (e) => {
    if (e.code !== 'Tab') return;
    e.preventDefault();
    if (!player || e.repeat) return;
    if (!$('phone').hidden) { show(''); lock(); }
    else if ($('menu').hidden && $('register').hidden && $('faction').hidden) openPhone();
  });
  const nearItem = () => me.world.findIndex((it: any) =>
    Math.hypot(it.x - player!.position.x, it.z - player!.position.z) < 2);


  // Настройки
  function apply() {
    const [w, h] = String(s.resolution).split('x').map(Number);
    renderer.setSize(w, h, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    sun.castShadow = s.quality !== 'low';
    const size = s.quality === 'high' ? 4096 : 1024;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  }
  addEventListener('resize', apply);
  for (const id of ['quality', 'resolution', 'fps', 'fullscreen', 'sens', 'master', 'music', 'effects']) {
    const input = $(id);
    if (input.type === 'checkbox') input.checked = s[id]; else input.value = String(s[id]);
    input.onchange = async () => {
      s[id] = input.type === 'checkbox' ? input.checked
        : ['fps', 'sens', 'master', 'music', 'effects'].includes(id) ? Number(input.value) : input.value;
      await api.saveSettings({ [id]: s[id] });
      if (id === 'resolution' || id === 'fullscreen') await api.applyWindow();
      apply();
    };
  }
  apply();

  // Регистрация и меню
  const lock = () => Promise.resolve(renderer.domElement.requestPointerLock()).catch(() => {});
  const show = (id: string) => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward', 'nickname-modal'].forEach((p) => ($(p).hidden = p !== id));
  if (s.character?.nick === s.nick && s.nick) { spawn(s.character); show('menu'); }
  else { ($('register-nick') as HTMLInputElement).value = s.nick ?? ''; show('register'); }
  $('create').onclick = async () => {
    const nick = ($('register-nick') as HTMLInputElement).value.trim();
    if (!/^[A-Z][a-z]+_([A-Z][a-z]+|\d{4})$/.test(nick)) {
      $('error').textContent = 'Ник пишется латиницей в формате Ivan_Petrov или Player_1000.';
      return;
    }
    const age = Number($('age').value);
    if (!Number.isInteger(age) || age < 18 || age > 70) {
      $('error').textContent = 'Возраст персонажа: от 18 до 70.';
      return;
    }
    const character = { nick, age, gender: $('gender').value, color: $('color').value };
    s.nick = nick;
    await api.saveSettings({ nick, character });
    s.character = character;
    spawn(character);
    callCar(kroha); // подарок при регистрации
    show('');
    lock();
  };
  $('resume').onclick = () => { show(''); lock(); };
  $('exit').onclick = () => close();
  $('quit').onclick = () => api.quit();
  // Esc работает и тогда, когда мышь не захвачена
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || !player || document.pointerLockElement) return;
    keys.clear();
    show($('menu').hidden && $('faction').hidden && $('inventory').hidden && $('phone').hidden && $('main').hidden ? 'main' : '');
  });
  addEventListener('blur', () => keys.clear()); // чтобы персонаж не бежал сам после Alt+Tab
  renderer.domElement.onclick = () => { if (player && $('menu').hidden && $('faction').hidden && $('inventory').hidden && $('phone').hidden) lock(); };
  document.addEventListener('pointerlockchange', () => {
    keys.clear();
    if (!document.pointerLockElement && player && $('faction').hidden && $('inventory').hidden && $('phone').hidden && $('chatbar').hidden && $('cmds').hidden && $('shop').hidden && $('rad').hidden) show('main');
  });

  // Управление
  const keys = new Set<string>();
  let yaw = 0, pitch = 0.3, speedY = 0, step = 0, last = performance.now();
  addEventListener('keydown', (e) => keys.add(e.code));
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('mousemove', (e) => {
    if (!document.pointerLockElement) return;
    yaw -= e.movementX * 0.0025 * s.sens;
    pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.0025 * s.sens, -0.1, 1.2);
  });
  const hit = (x: number, z: number, r: number, y = 0) =>
    st?.room ? Math.abs(x - 400) > 17.5 || Math.abs(z - 400) > 13.5 || (st.solids ?? []).some((b: any) => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) :
    Math.abs(x) > 800 || Math.abs(z) > 800 ||
    walls.some((b) => y < b.h && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);

  // Транспорт: свои модели из простых фигур
  const service: Record<string, any> = {
    'Мэрия': { name: 'Служебный седан', color: 0x15161a, len: 4.2, tall: 0.6 },
    'МВД': { name: 'Патрульная машина', color: 0xf2f4f8, len: 4, tall: 0.65, stripe: 0x2457c5, lights: true },
    'МЗ': { name: 'Скорая помощь', color: 0xf5f5f0, len: 4.6, tall: 1.3, stripe: 0xd42a2a, lights: true },
    'МЧС': { name: 'Машина спасателей', color: 0xd9661f, len: 5, tall: 1.3, lights: true },
    'ГИБДД': { name: 'Машина ДПС', color: 0xf2f4f8, len: 4, tall: 0.65, stripe: 0x2f6f8f, lights: true },
    'СМИ': { name: 'Фургон телевидения', color: 0x8a3f8f, len: 4.4, tall: 1.2, stripe: 0xf2f4f8 },
    'ФССП': { name: 'Машина приставов', color: 0x24304a, len: 4, tall: 0.65, stripe: 0xc9a227, lights: true },
    'Суд': { name: 'Служебный седан суда', color: 0x202024, len: 4.2, tall: 0.6 },
    'Росгвардия': { name: 'Фургон Росгвардии', color: 0x3d4a3a, len: 4.6, tall: 1.2, lights: true },
    'ФСБ': { name: 'Служебный внедорожник', color: 0x101116, len: 4.3, tall: 0.9 },
    'Прокуратура': { name: 'Седан прокуратуры', color: 0x1d3557, len: 4.2, tall: 0.6 },
    'СК': { name: 'Машина следователей', color: 0xdfe3e8, len: 4.2, tall: 0.75, stripe: 0x8a2432, lights: true },
    'Армия': { name: 'Армейский грузовик', color: 0x4b5d2a, len: 5, tall: 1.4 },
  };
  const serviceCar = (f: any) => service[f.name] ?? { name: `Служебная машина: ${f.name}`, color: Number('0x' + f.color.slice(1)), len: 4.2, tall: 0.7 };
  const kroha = { name: 'Кроха', color: 0xe8a93a, len: 2.8, tall: 0.75 };
  let car: THREE.Group | undefined, driving = false, v = 0, carName = '';
  const tyre = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
  function callCar(m: any) {
    if (driving) return 'Сначала выйдите из машины.';
    const p = player!.position;
    const a = [0, 1.57, -1.57, 3.14].map((d) => d + player!.rotation.y)
      .find((a) => [3, 4.5, 6].every((d) => !hit(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 1.2)));
    if (a === undefined) return 'Здесь нет места для машины.';
    if (car) scene.remove(car);
    car = new THREE.Group();
    carName = m.name;
    box(0, 0.75, 0, 1.9, 0.6, m.len, m.color, car);
    box(0, 1.05 + m.tall / 2, -0.3, 1.8, m.tall, m.len * 0.55, m.color, car);
    box(0, 1.05 + m.tall / 2, -0.3, 1.84, m.tall * 0.6, m.len * 0.45, 0x2a3f58, car);
    if (m.stripe) box(0, 0.8, 0, 1.94, 0.18, m.len + 0.02, m.stripe, car);
    if (m.lights) for (const [x, c] of [[-0.4, 0x2457ff], [0.4, 0xff3030]]) box(x, 1.15 + m.tall, -0.3, 0.6, 0.2, 0.3, c, car);
    for (const x of [-0.6, 0.6]) box(x, 0.8, m.len / 2 + 0.02, 0.35, 0.2, 0.05, 0xfff2b0, car);
    for (const x of [-0.95, 0.95]) for (const z of [-m.len * 0.32, m.len * 0.32]) mesh(tyre, 0x17181c, x, 0.4, z, car).rotation.z = Math.PI / 2;
    const half = m.len / 2;
    for (const x of [-0.6, 0.6]) box(x, 0.8, -half - 0.02, 0.35, 0.18, 0.05, 0xc0141c, car);
    box(0, 0.55, half + 0.03, 1.9, 0.25, 0.08, 0x22242a, car);
    box(0, 0.55, -half - 0.03, 1.9, 0.25, 0.08, 0x22242a, car);
    for (const x of [-1.04, 1.04]) box(x, 1.15, m.len * 0.16, 0.22, 0.14, 0.18, m.color, car);
    if (m.body === 'sport') { box(0, 1.35, -half + 0.2, 1.9, 0.08, 0.4, 0x141418, car); for (const x of [-0.7, 0.7]) box(x, 1.18, -half + 0.2, 0.1, 0.3, 0.15, 0x141418, car); }
    if (m.body === 'pickup') { for (const x of [-0.9, 0.9]) box(x, 1.25, -half + 0.8, 0.12, 0.45, 1.5, m.color, car); box(0, 1.25, -half + 0.1, 1.9, 0.45, 0.12, m.color, car); }
    if (m.body === 'suv') { for (const x of [-0.7, 0.7]) box(x, 1.12 + m.tall, -0.3, 0.08, 0.08, m.len * 0.45, 0x9aa0a8, car); box(0, 1.1, -half - 0.2, 0.7, 0.7, 0.3, 0x17181c, car); }
    if (Object.values(service).includes(m)) for (let x = -0.7; x <= 0.7; x += 0.28) box(x, 1.05 + m.tall / 2, -0.3 - m.len * 0.277, 0.05, m.tall * 0.65, 0.04, 0x22242a, car);
    car.position.set(p.x + Math.sin(a) * 4.5, 0, p.z + Math.cos(a) * 4.5);
    car.rotation.y = a;
    scene.add(car);
    say('action', `вызвал транспорт: ${m.name}`);
    return `${m.name}: подана. Подойдите и нажмите F.`;
  }
  const nearCar = () => car && player!.position.distanceTo(car.position) < 3.5;
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat || !player || !car) return;
    if (['register', 'menu', 'faction', 'inventory', 'phone'].some((id) => !$(id).hidden)) return;
    const p = player.position, h = car.rotation.y;
    if (driving) {
      const side = [2.2, -2.2].find((d) => !hit(car!.position.x + Math.cos(h) * d, car!.position.z - Math.sin(h) * d, 0.4));
      if (side === undefined) return;
      p.set(car.position.x + Math.cos(h) * side, 0, car.position.z - Math.sin(h) * side);
      driving = false;
      say('action', 'вышел(а) из транспорта');
    } else if (nearCar() && !st.locked && fac.canDrive(car)) {
      driving = true;
      say('action', `сел(а) за руль: ${carName}`);
      yaw = h + Math.PI;
      p.copy(car.position);
    }
    player.visible = !driving;
    v = 0;
  });
  function drive(dt: number, gas: number, steer: number, brake: boolean) {
    v += gas * 11 * dt;
    if (!gas || brake) v *= Math.max(0, 1 - (brake ? 4 : 1) * dt);
    v = THREE.MathUtils.clamp(v, -6, st.max ?? 18);
    const turn = steer * dt * 1.8 * THREE.MathUtils.clamp(v / 5, -1, 1);
    car!.rotation.y += turn;
    yaw += turn;
    const x = car!.position.x + Math.sin(car!.rotation.y) * v * dt;
    const z = car!.position.z + Math.cos(car!.rotation.y) * v * dt;
    if (hit(x, z, 1.2)) { if (Math.abs(v) > 8) estate.crash(); v = 0; } else car!.position.set(x, 0, z);
    player!.position.copy(car!.position);
  }

  // Приложения телефона
  function app(id: string) {
    for (const a of ['bank', 'fapp', 'cars']) $('app-' + a).hidden = a !== id;
    const f = factions[me.faction];
    $('myf').textContent = f ? `${f.name}. Ранг: ${f.ranks[me.rank]}` : 'Вы не состоите во фракции. Вступить можно у входа в её здание.';
    $('scar').hidden = !f;
    if (f) $('scar').textContent = `Вызвать: ${serviceCar(f).name}`;
    $('cmsg').textContent = '';
  }
  for (const a of ['bank', 'fapp', 'cars']) $('tab-' + a).onclick = () => app(a);
  $('scar').onclick = () => { $('cmsg').textContent = callCar(serviceCar(factions[me.faction])); };
  $('mycar').onclick = () => { $('cmsg').textContent = callCar(kroha); };

  // Чат
  const names: Record<string, string> = { action: 'Действия', all: 'Общий', nrp: 'НРП', gov: 'Гос', radio: 'Рация' };
  let channel = 'all';
  const input = $('msg');
  function say(ch: string, text: string) {
    const f = factions[me.faction];
    const line = document.createElement('div');
    const tag = document.createElement('b');
    tag.className = ch;
    tag.textContent = names[ch];
    const rank = f ? f.ranks[me.rank] : '';
    const who = ch === 'radio' ? `${f.name}, ${rank} ${me.nick}` : ch === 'gov' ? `${rank} ${me.nick}` : `${me.nick} ${me.id}`;
    line.append(tag, ` ${who}${ch === 'action' ? '' : ':'} ${ch === 'nrp' ? `(( ${text} ))` : text}`);
    $('log').append(line);
    while ($('log').children.length > 9) $('log').firstChild!.remove();
  }
  function pick(ch: string) {
    channel = ch;
    for (const c in names) $('ch-' + c).classList.toggle('on', c === ch);
    input.placeholder = `${names[ch]}: напишите и нажмите Enter`;
  }
  for (const c in names) {
    $('ch-' + c).onmousedown = (e) => { e.preventDefault(); pick(c); };
  }
  const closeChat = () => { $('chatbar').hidden = true; keys.clear(); };
  addEventListener('keydown', (e) => {
    if (!['KeyT', 'Enter', 'NumpadEnter'].includes(e.code) || !player || !$('chatbar').hidden || !$('cmds').hidden || ['register', 'menu', 'faction', 'inventory', 'phone'].some((id) => !$(id).hidden)) return;
    e.preventDefault();
    const gov = !!factions[me.faction];
    $('ch-radio').hidden = !gov;
    $('ch-gov').hidden = !gov || notState.includes(factions[me.faction].name);
    if ($('ch-gov').hidden && channel === 'gov') channel = 'all';
    pick(!gov && (channel === 'gov' || channel === 'radio') ? 'all' : channel);
    show('chatbar');
    keys.clear();
    document.exitPointerLock();
    input.focus();
  });
  input.addEventListener('keydown', (e) => {
    e.stopPropagation(); // пока печатаем, клавиши игры не срабатывают
    if (e.code === 'Tab') e.preventDefault();
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    const text = e.key === 'Enter' ? input.value.trim() : '';
    if (text.startsWith('/')) {
      closeChat();
      input.value = '';
      lock();
      run(text);
      return;
    }
    if (text && !st.mute) say(channel, text);
    input.value = '';
    closeChat();
    lock();
  });
  input.onblur = closeChat;

  // Команды
  const st = { wanted: 0, km: 0, hp: 100, armour: 0, banned: [] as any[], recon: null as any, fly: false, fast: false, freeze: false, off: false, locked: false, mute: false } as any;
  function print(tag: string, text: string) {
    const line = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = tag;
    if (tag === 'ВНИМАНИЕ') line.style.color = '#ff6b6b';
    line.append(b, ` ${text}`);
    $('log').append(line);
    while ($('log').children.length > 10) $('log').firstChild!.remove();
  }
  let page = 0, tab = 0;
  function help() {
    const cmds = tab ? admin : user;
    $('clist').textContent = '';
    for (const [name] of cmds.slice(page * 25, page * 25 + 25)) {
      const b = document.createElement('button');
      b.textContent = '/' + name;
      b.onclick = () => {
        show('chatbar');
        input.value = `/${name} `;
        input.focus();
      };
      $('clist').append(b);
    }
    $('cpage').textContent = `Страница ${page + 1} из ${Math.ceil(cmds.length / 25)}`;
    $('tabu').textContent = `Обычные команды (${user.length})`;
    $('taba').textContent = `Админ-команды (${admin.length})`;
    show('cmds');
    keys.clear();
    document.exitPointerLock();
  }
  $('tabu').onclick = () => { tab = 0; page = 0; help(); };
  $('taba').onclick = () => { tab = 1; page = 0; help(); };
  $('prev').onclick = () => { page = Math.max(0, page - 1); help(); };
  $('next').onclick = () => { page = Math.min(Math.ceil((tab ? admin : user).length / 25) - 1, page + 1); help(); };
  $('cclose').onclick = () => { show(''); lock(); };
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('cmds').hidden) { e.stopImmediatePropagation(); show(''); } }, true);
  const run = createCommands({
    mm: () => mm, setNick, refuel: () => phone.refuel(), repair: () => estate.repair(), st, bots, factions, scene, addBot, retag, print, say, save, help: () => { tab = 0; page = 0; help(); },
    me: () => me, player: () => player, car: () => car,
    reset: async () => { me = s.character = null; await api.saveSettings({ character: null }); location.reload(); },
    menu: () => { show('menu'); document.exitPointerLock(); },
    redraw: () => { drawItems(); save(); },
    refresh: () => {
      const old = player!;
      scene.remove(old);
      const real = me;
      spawn(real);
      me = real;
      player!.position.copy(old.position);
      player!.rotation.copy(old.rotation);
      save();
    },
    veh: (name: string) => callCar(Object.values(service).find((m: any) => name && m.name.toLowerCase().includes(name.toLowerCase())) ?? kroha),
    shop: () => shop, payday: () => hud.payday(),
    delveh: () => { if (car && !driving) { scene.remove(car); car = undefined; } },
    lights: (on: boolean) => { car?.traverse((o: any) => { if (o.material?.color?.getHex() === 0xfff2b0) o.material.emissive.setHex(on ? 0xfff2b0 : 0); }); },
    wipe: () => { $('log').textContent = ''; },
    weather: (v: string) => { const fog = scene.fog as THREE.Fog; fog.near = v === 'туман' ? 8 : 70; fog.far = v === 'туман' ? 60 : 180; print('Сервер', 'Погода: /setweather туман или ясно'); },
    daytime: (h: number) => { const day = h >= 7 && h < 20; sun.intensity = day ? 1.8 : 0.2; scene.backgroundIntensity = day ? 1 : 0.15; (scene.fog as THREE.Fog).color.setHex(day ? 0xc4d9ea : 0x1a2233); },
  });

  // Магазины, автосалоны, СТО, оружие, GPS
  const shop = createShops({
    addCar: (m: any) => phone.addCar(m), refuel: () => phone.refuel(), factions,
    st, s, bots, walls, scene, camera, keys, box, label, print, save, kroha, callCar,
    me: () => me, player: () => player, car: () => car, driving: () => driving, carName: () => carName,
    yaw: () => yaw, arm: () => legs[2], leftArm: () => legs[3],
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward'].some((id) => !$(id).hidden),
    open: (id: string) => { show(id); keys.clear(); document.exitPointerLock(); }, rob: (p: string) => jobs.rob(p),
    close: () => { show(''); lock(); },
    redraw: () => { drawItems(); save(); },
    refresh: () => {
      const old = player!, real = me;
      scene.remove(old);
      spawn(real);
      player!.position.copy(old.position);
      player!.rotation.copy(old.rotation);
    },
  });
  $('tab-gps').onclick = () => shop.gps();
  const hud = createHud({
    st, bots, walls, scene, sun, box, label, print, save,
    me: () => me, player: () => player, yaw: () => yaw, target: () => shop.target(),
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward'].some((id) => !$(id).hidden),
  });

  const interiors = createInteriors({
    st, scene, box, label, walls, bots, factions, print, save,
    me: () => me, player: () => player, driving: () => driving, shop: () => shop,
    study: (t: string) => hud.study(t), ward: () => estate.wardrobe(), doc: (k: string) => { mm.doc(k); print('Сервер', 'Документ выдан'); }, rob: (p: string) => jobs.rob(p),
    phone: () => { money(); app('bank'); show('phone'); keys.clear(); document.exitPointerLock(); },
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward'].some((id) => !$(id).hidden),
  });

  const jobs = createJobs({
    st, bots, scene, box, label, print, save, callCar,
    me: () => me, player: () => player, driving: () => driving, shop: () => shop, armed: () => shop.armed(),
    close: () => { show(''); lock(); },
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward'].some((id) => !$(id).hidden),
  });

  const phone = createPhone({
    faction: () => fac.open(), st, s, factions, bots, box, print, save, callCar, kroha, donate: () => { show('main'); }, shop: () => shop, doors: () => interiors.doors,
    me: () => me, player: () => player, car: () => car, carName: () => carName, driving: () => driving, speed: () => v,
    close: () => { show(''); lock(); },
    bank: () => { money(); app('bank'); show('phone'); },
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward'].some((id) => !$(id).hidden),
    refresh: () => { const old = player!; scene.remove(old); spawn(me); player!.position.copy(old.position); },
  });

  (window as any).sc = scene;
  const decor = createDecor({ scene, walls, label, facade });

  const ai = createBotAI({
    st, scene, bots, print, box, label, hit, save,
    me: () => me, player: () => player, driving: () => driving, speed: () => v,
    stopDriving: () => { driving = false; v = 0; player!.visible = true; },
  });

  const chase = createChase({
    st, s, hit, scene, box, label, walls, bots, print, save,
    arrest: () => {
      if (driving) { driving = false; v = 0; }
      player!.visible = true;
      me.cash = Math.floor(me.cash / 2);
      st.wanted = 0;
      for (const b of bots) b.follow = false;
      player!.position.set(-22, 0, -9);
      save();
      print('ВНИМАНИЕ', 'Вас задержали: изъята половина наличных');
    },
    me: () => me, player: () => player, speed: () => (driving ? v : 0),
    leaveCar: () => { driving = false; v = 0; if (player) player.visible = true; },
  });


  const interact = createInteract({
    st, bots, factions, box, label, print, save, run: (t: string) => run(t), lock,
    me: () => me, player: () => player, car: () => car, driving: () => driving, kroha, arm: () => legs[2],
    clearKeys: () => keys.clear(), refuel: () => phone.refuel(), repair: () => estate.repair(), redraw: () => { drawItems(); save(); },
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop'].some((id) => !$(id).hidden),
  });

  const mm = createMainMenu({
    logs: (el: any) => adm.logs(el), ward: () => estate.wardrobe(), faction: () => fac.open(), reports: () => events.reports, st, srv: () => srv, quit: () => api.quit(), bots, factions, keys, print, save, run: (t: string) => run(t),
    me: () => me, authenticateFounder: (password: string, nick?: string) => authenticateFounder(me, password, api.verifyFounderPassword, nick), player: () => player, driving: () => driving, speed: () => v, nearName: () => factions[near]?.name,
    open: (id: string) => { show(id); keys.clear(); document.exitPointerLock(); },
    close: () => { show(''); lock(); },
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad', 'main', 'console', 'ward'].some((id) => !$(id).hidden),
    addCar: (m: any) => phone.addCar(m), cases: () => phone.cases(),
  });

  srv = createServer({
    st, bots, scene, box, print, save, retag, me: () => me, player: () => player,
    founder: () => isFounder(me), payday: () => hud.payday(), backup: () => api.saveSettings({ backup: me }),
    open: (id: string) => { show(id); keys.clear(); document.exitPointerLock(); },
    close: () => { show(''); lock(); },
    busy: () => ['register', 'menu', 'faction', 'inventory', 'phone', 'chatbar', 'cmds', 'shop', 'rad'].some((id) => !$(id).hidden),
  });

  const fx = createFx({ sun, renderer, scene, camera, st, s, kroha, player: () => player, car: () => car });

  const nature = createNature({ scene, camera, sun, st, box, walls });

  const events = createEvents({ st, scene, bots, box, label, print, player: () => player, founder: () => isFounder(me) });

  const adm = createAdmin({
    st, bots, factions, scene, box, print, save, retag, me: () => me, player: () => player, srv: () => srv,
    founder: () => isFounder(me), menu: (t: number) => mm.show(t), veh: (n: string) => callCar(Object.values(service).find((m: any) => n && m.name.toLowerCase().includes(n.toLowerCase())) ?? kroha),
    stopDriving: () => { driving = false; v = 0; if (player) player.visible = true; },
  });

  const estate = createEstate({
    st, scene, walls, box, label, facade, print, factions, doors: interiors.doors, me: () => me, car: () => car,
    open: (id: string) => { show(id); keys.clear(); document.exitPointerLock(); },
    close: () => { show(''); lock(); },
  });

  const fac = createFaction({
    factions, bots, print, retag, callCar, me: () => me, car: () => car, shop: () => shop, save, founder: () => isFounder(me),
    close: () => { show(''); lock(); },
  });
  const touch = createTouch({
    st, s, bots, keys, player: () => player, save: (v: object) => api.saveSettings(v),
    getNick: () => me?.nick ?? s.nick, setNick,
    look: (dx: number, dy: number) => { yaw -= dx * 0.006 * s.sens; pitch = THREE.MathUtils.clamp(pitch + dy * 0.004 * s.sens, -0.1, 1.2); },
  });

  // Окно фракции
  let near = -1;
  addEventListener('keydown', (e) => {
    if (e.repeat || !player || !$('menu').hidden || !$('register').hidden || !$('faction').hidden || !$('phone').hidden) return;
    if (e.code === 'KeyI') {
      const open = $('inventory').hidden;
      show(open ? 'inventory' : '');
      keys.clear();
      if (open) { drawItems(); document.exitPointerLock(); } else lock();
    } else if (e.code === 'KeyE' && !driving && near < 0 && $('inventory').hidden) {
      const i = nearItem();
      if (i < 0 || me.inv.length >= 12) return;
      const got = me.world.splice(i, 1)[0].name;
      me.inv.push(got);
      say('action', `подобрал(а): ${got}`);
      drawItems(); save();
    }
  });
  function panel(message = '') {
    const c = s.character, f = factions[near], mine = c.faction === near;
    $('fname').textContent = f.name;
    $('finfo').textContent = mine ? `Ваш ранг: ${c.rank + 1} из ${f.ranks.length}, ${f.ranks[c.rank]}`
      : factions[c.faction] ? `Сначала увольтесь из фракции «${factions[c.faction].name}».` : 'Вы здесь не служите.';
    $('join').hidden = Boolean(factions[c.faction]);
    $('up').hidden = !mine || c.rank >= f.ranks.length - 1;
    $('leave').hidden = !mine;
    $('fmsg').textContent = message;
  }
  async function change(data: object, message: string) {
    Object.assign(s.character, data);
    await api.saveSettings({ character: s.character });
    spawn(s.character);
    if (car && carName !== kroha.name && s.character.faction == null) { scene.remove(car); car = undefined; }
    say('action', message);
    panel(message);
  }
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyE' || near < 0 || driving || !$('inventory').hidden || !$('phone').hidden || !$('menu').hidden || !$('register').hidden) return;
    show('faction');
    panel();
    document.exitPointerLock();
  });
  $('join').onclick = () => change({ faction: near, rank: 0, since: Date.now() }, 'Вы приняты на службу.');
  $('leave').onclick = () => change({ faction: null, rank: 0 }, 'Вы уволились.');
  $('up').onclick = () => {
    if (s.character.rank >= 14 && !s.character.diplomas?.includes('Университет')) return panel('Для ранга выше 15 нужен диплом университета.');
    const left = Math.ceil((60000 - (Date.now() - s.character.since)) / 1000);
    if (left > 0) return panel(`Повышение будет доступно через ${left} с.`);
    change({ rank: s.character.rank + 1, since: Date.now() }, 'Вас повысили!');
  };
  $('fclose').onclick = () => { show(''); lock(); };

  function frame(now: number) {
    requestAnimationFrame(frame);
    if (now - last < 1000 / s.fps - 2) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (player) {
      const p = player.position;
      const down = (k: string) => (keys.has(k) && $('menu').hidden && $('faction').hidden && $('inventory').hidden && $('phone').hidden ? 1 : 0);
      const f = down('KeyW') - down('KeyS') + (st.stick?.f ?? 0), r = down('KeyD') - down('KeyA') + (st.stick?.r ?? 0);
      if (driving) drive(dt, st.off ? 0 : f, -r, down('Space') === 1);
      else if ((f || r) && !st.freeze) {
        const speed = (st.fast ? 30 : keys.has('ShiftLeft') ? 9 : 4.5) * dt / Math.hypot(f, r);
        const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * speed;
        const dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * speed;
        if (!hit(p.x + dx, p.z, 0.4)) p.x += dx;
        if (!hit(p.x, p.z + dz, 0.4)) p.z += dz;
        player.rotation.y = Math.atan2(dx, dz);
        step += speed * 2.2;
      }
      legs.forEach((leg, i) => (leg.rotation.x = f || r ? Math.sin(step + i * Math.PI) * 0.6 : 0));
      if (!driving && down('Space') && p.y === (st.floor ?? 0)) speedY = 6;
      speedY = st.fly ? (down('Space') - down('KeyC')) * 10 : speedY - 18 * dt;
      p.y = Math.max(st.floor ?? 0, p.y + speedY * dt);
      const jumping = p.y > (st.floor ?? 0) + 0.05, walking = !driving && !!(f || r);
      legs.forEach((joint, i) => {
        const knee = joint.userData.knee;
        if (knee) knee.rotation.x = i < 2 ? (jumping ? 1.1 : walking ? Math.max(0, Math.cos(step + i * Math.PI)) * 1.1 : 0) : st.armed ? 0 : jumping ? -0.9 : walking ? -0.6 : -0.1;
      });
      // камера не проходит сквозь стены
      const side = st.armed ? 0.8 : 0;
      const at = new THREE.Vector3(p.x + Math.cos(yaw) * side, p.y + 1.8, p.z - Math.sin(yaw) * side);
      const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      let dist = 0.5;
      while (dist < (driving ? 9 : 6)) {
        const q = at.clone().addScaledVector(dir, dist + 0.25);
        if (hit(q.x, q.z, 0.2, q.y)) break;
        dist += 0.25;
      }
      camera.position.copy(at).addScaledVector(dir, dist);
      camera.lookAt(at);
      for (const b of bots) {
        if (b.spin) b.g.rotation.y += dt * 6;
        if (b.g.position.y > 0) b.g.position.y = Math.max(0, b.g.position.y - 6 * dt);
        if (b.follow && !b.frozen && !st.room) {
          const q = b.g.position, d = Math.hypot(p.x - q.x, p.z - q.z), aim = Math.atan2(p.x - q.x, p.z - q.z);
          if (d > 2.5) {
            const a = [0, 0.8, -0.8, 1.6, -1.6].map((t) => aim + t).find((a) => !hit(q.x + Math.sin(a), q.z + Math.cos(a), 0.4));
            if (a !== undefined) { q.x += Math.sin(a) * 5 * dt; q.z += Math.cos(a) * 5 * dt; b.g.rotation.y = a; }
          }
        }
        const far = Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z);
        if (b.tag) b.tag.visible = far < 60;
        b.g.visible = !!b.incar || !!b.jail || (far < 170 && !b.hide);
      }
      if (st.recon) { camera.position.copy(st.recon.g.position).add(new THREE.Vector3(0, 4, 7)); camera.lookAt(st.recon.g.position); }
      sun.position.set(p.x + 40, 70, p.z + 25);
      sun.target.position.copy(p);
      const i = nearItem();
      $('hint').textContent = driving ? `F: выйти. ${Math.round(Math.abs(v) * 3.6)} км/ч`
        : nearCar() ? `F: сесть за руль (${carName})` : i >= 0 ? `E: подобрать «${me.world[i].name}»` : '';
      near = factions.findIndex((o) => Math.hypot(p.x - o.x, p.z - (o.z - Math.sign(o.z) * 5.7)) < 2);
      $('prompt').hidden = near < 0 || !$('faction').hidden || !$('menu').hidden;
    } else {
      camera.position.set(30, 25, 50);
      camera.lookAt(0, 3, 0);
    }
    shop.update(dt);
    const inside = interiors.hint();
    if (inside) $('hint').textContent = inside;
    hud.update(dt);
    jobs.update(dt);
    srv.update(dt);
    if (player && me) { let t = player.getObjectByName('founder'); if (isFounder(me) && !t) { t = label(['[Основатель]']); t.name = 'founder'; (t as any).material.color.set(0xffc400); t.scale.set(2, 0.5, 1); t.position.y = 3; player.add(t); } else if (!isFounder(me) && t) player.remove(t); }
    mm.update(dt);
    interact.update(dt);
    ai.update(dt);
    chase.update(dt);
    const weather = st.weather === 'снег' ? 'winter' : 'summer', season = st.form ?? weather;
    blink(now / 1000);
    for (const b of bots) {
      const key = b.r + weather;
      if (b.g.visible && b.g.userData.key !== key) { b.g.userData.key = key; dress(b.g, b.f, b.r, weather, null, b.id); }
    }
    if (player && me) {
      const f = factions[me.faction], key = `${me.faction}/${me.rank}/${season}`;
      if (player.userData.key !== key) { player.userData.key = key; dress(player, f, me.rank ?? 0, season, legs, 1); }
    }
    decor.update(dt);
    phone.update(dt);
    if (st.selfie && player) {
      const q = player.position, r = player.rotation.y;
      camera.position.set(q.x + Math.sin(r) * 2.2, q.y + 1.9, q.z + Math.cos(r) * 2.2);
      camera.lookAt(q.x, q.y + 1.6, q.z);
    }
    fx.update(dt);
    nature.update(dt);
    events.update(dt);
    estate.update(dt);
    adm.update(dt);
    fac.update();
    touch.update(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
main();
