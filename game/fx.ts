import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// какой материал у цвета: [металличность, шероховатость]
export function surface(color: number): { metalness: number; roughness: number } {
  if ([0x2a3f58, 0x9fd4f0, 0x8fd0f0, 0x46617a, 0x35516e, 0x123048, 0x33506b].includes(color)) return { metalness: 0.9, roughness: 0.08 }; // стекло
  if ([0x9aa0a8, 0xc9b27a, 0xb8bcc2, 0xc0c6cc, 0xe8c21a, 0xd4a017, 0xd9dde2].includes(color)) return { metalness: 0.85, roughness: 0.28 }; // металл
  if ([0x17181c, 0x141418, 0x1c1c20].includes(color)) return { metalness: 0, roughness: 0.95 }; // резина
  return { metalness: 0.05, roughness: 0.75 };
}

export function createFx(c: any) {
  const env = new THREE.PMREMGenerator(c.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  // штрихи воздуха вокруг камеры
  const pts: number[] = [];
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.8 + Math.random() * 3, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.7, z = -Math.random() * 16;
    pts.push(x, y, z, x, y, z - 1.4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const wind = new THREE.LineSegments(geo, mat);
  wind.frustumCulled = false;
  c.scene.add(wind);
  const last = new THREE.Vector3();
  let speed = 0, audio: AudioContext | undefined, gain: GainNode, filter: BiquadFilterNode;
  function sound() {
    audio = new AudioContext();
    const buf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    buf.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
    const src = audio.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    gain = audio.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(audio.destination);
    src.start();
  }
  function update(dt: number) {
    const player = c.player();
    if (!player || dt <= 0) return;
    const step = last.distanceTo(player.position) / dt;
    last.copy(player.position);
    speed += ((step > 80 ? 0 : step) - speed) * Math.min(1, dt * 4); // телепорт не считаем
    const k = c.st.room ? 0 : THREE.MathUtils.clamp((speed - 9) / 30, 0, 1);
    // отражения: только на среднем и высоком качестве
    c.scene.environment = c.s.quality === 'low' ? null : env;
    c.scene.environmentIntensity = (c.s.quality === 'high' ? 0.25 : 0.16) * THREE.MathUtils.clamp(c.sun.intensity / 1.8, 0.15, 1);
    const car = c.car();
    if (car && !car.userData.paint) {
      car.userData.paint = true;
      car.traverse((o: any) => { if (o.material?.color?.getHex() === c.kroha.color) { o.material = o.material.clone(); o.material.metalness = 0.6; o.material.roughness = 0.22; } });
    }
    wind.visible = k > 0;
    mat.opacity = k * 0.55;
    wind.position.copy(c.camera.position);
    wind.quaternion.copy(c.camera.quaternion);
    const a = geo.attributes.position as THREE.BufferAttribute;
    if (k > 0) {
      for (let i = 0; i < a.count; i += 2) {
        let z = a.getZ(i) + speed * dt;
        if (z > 0) z -= 16;
        a.setZ(i, z);
        a.setZ(i + 1, z - 0.4 - k * 2);
      }
      a.needsUpdate = true;
      if (!audio) sound();
    }
    c.camera.fov = 65 + k * 12;
    c.camera.updateProjectionMatrix();
    if (audio) {
      gain.gain.setTargetAtTime(k * (c.s.master / 100) * (c.s.effects / 100) * 0.35, audio.currentTime, 0.1);
      filter.frequency.setTargetAtTime(400 + k * 1400, audio.currentTime, 0.1);
    }
  }
  return { update };
}
