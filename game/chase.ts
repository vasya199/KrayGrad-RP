import * as THREE from 'three';

export function createChase(c: any) {
  const st = c.st;
  let cars: any[] = [], heli: THREE.Group | null = null, caught = 0, lost = 0, time = 0, beep = 0, shot = 0, audio: AudioContext | undefined;
  function stop() {
    for (const k of cars) c.scene.remove(k.g);
    if (heli) c.scene.remove(heli);
    cars = []; heli = null; st.chase = st.searching = false; caught = lost = 0;
  }
  function spawn(name: string, color: number, stripe: number, van: boolean, angle: number) {
    const g = new THREE.Group(), p = c.player().position, h = van ? 1.4 : 0.65;
    c.box(0, 0.75, 0, 2, 0.6, 4.4, color, g);
    c.box(0, 1.05 + h / 2, -0.3, 1.85, h, van ? 3.2 : 2.2, color, g);
    c.box(0, 1.15 + h / 2, -0.3, 1.9, 0.35, 1.8, 0x2a3f58, g);
    c.box(0, 0.8, 0, 2.04, 0.2, 4.42, stripe, g);
    for (const x of [-1, 1]) for (const z of [-1.4, 1.4]) c.box(x, 0.4, z, 0.3, 0.75, 0.75, 0x17181c, g);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.35), new THREE.MeshBasicMaterial());
    lamp.position.set(0, 1.2 + h, -0.3);
    const sign = c.label([name]);
    sign.scale.set(4, 1, 1);
    sign.position.y = 2.2 + h;
    g.add(lamp, sign);
    let d = 40;
    while (d > 8 && c.hit(p.x + Math.sin(angle) * d, p.z + Math.cos(angle) * d, 1.5)) d -= 3;
    g.position.set(p.x + Math.sin(angle) * d, 0, p.z + Math.cos(angle) * d);
    c.scene.add(g);
    cars.push({ g, lamp });
  }
  function helicopter() {
    heli = new THREE.Group();
    c.box(0, 0, 0, 2, 1.6, 4.5, 0x1f3a73, heli);
    c.box(0, 0.3, -4, 0.5, 0.5, 4, 0x1f3a73, heli);
    const rotor = c.box(0, 1.1, 0, 10, 0.08, 0.4, 0x17181c, heli);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 22, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = -11.5;
    heli.add(beam);
    heli.userData.rotor = rotor;
    heli.position.copy(c.player().position).add(new THREE.Vector3(60, 23, 60));
    c.scene.add(heli);
    c.print('ВНИМАНИЕ', 'В небе полицейский вертолёт!');
  }
  function siren() {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), gain = audio.createGain();
    o.frequency.setValueAtTime(650, audio.currentTime);
    o.frequency.linearRampToValueAtTime(950, audio.currentTime + 0.45);
    gain.gain.value = (c.s.master / 100) * (c.s.effects / 100) * 0.08;
    o.connect(gain).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.5);
  }
  function tracer(a: THREE.Vector3, b: THREE.Vector3) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.clone().add(new THREE.Vector3(0, 1.4, 0)), b.clone().add(new THREE.Vector3(0, 1.2, 0))]), new THREE.LineBasicMaterial({ color: 0xffe08a }));
    c.scene.add(line);
    setTimeout(() => { c.scene.remove(line); line.geometry.dispose(); }, 80);
  }
  function update(dt: number) {
    const player = c.player();
    if (!player) return;
    if (st.wanted >= 3 && !st.searching && !st.hidden) st.chase = true;
    if (!st.wanted) st.hidden = false;
    if (!st.chase) return;
    if (!st.wanted || st.gm) return stop();
    if (st.room) return;
    const p = player.position, count = st.wanted >= 4 ? 6 : 4;
    if (!cars.length) c.print('ВНИМАНИЕ', 'За вами выехали МВД, ГИБДД и ОМОН!');
    while (cars.length < count) {
      const i = cars.length, a = player.rotation.y + Math.PI + (i - count / 2) * 0.5;
      if (i < 2) spawn('МВД', 0xf2f4f8, 0x1f3a73, false, a);
      else if (i < 4) spawn('ДПС', 0xf2f4f8, 0x2f8f5a, false, a);
      else spawn(i === 4 ? 'ОМОН' : 'ФСБ', 0x101114, 0x101114, true, a);
    }
    if (st.wanted >= 4 && !heli) helicopter();
    time += dt;
    if ((beep -= dt) <= 0) { beep = 0.55; siren(); }
    let near = Infinity;
    cars.forEach((k, i) => {
      const pos = k.g.position, d = Math.hypot(p.x - pos.x, p.z - pos.z);
      near = Math.min(near, d);
      k.lamp.material.color.setHex((time * 4 + i) % 2 < 1 ? 0x2457ff : 0xff2020);
      if (d < 5 + i * 1.8) return;
      // в режиме поиска машины едут медленно
      const aim = Math.atan2(p.x - pos.x, p.z - pos.z), step = (st.searching ? 5 : 17) * dt;
      const a = [0, 0.7, -0.7, 1.5, -1.5].map((t) => aim + t).find((a) => !c.hit(pos.x + Math.sin(a) * 2.5, pos.z + Math.cos(a) * 2.5, 1.1));
      if (a === undefined) return;
      pos.x += Math.sin(a) * step;
      pos.z += Math.cos(a) * step;
      k.g.rotation.y = a;
    });
    if (heli) {
      const goal = new THREE.Vector3(p.x + (st.searching ? Math.sin(time) * 40 : 0), 23, p.z + (st.searching ? Math.cos(time) * 40 : 0));
      heli.position.lerp(goal, Math.min(1, dt * 0.6));
      heli.userData.rotor.rotation.y += dt * 25;
      near = Math.min(near, Math.hypot(p.x - heli.position.x, p.z - heli.position.z));
    }
    if (near < 30 && st.hp > 0 && (shot -= dt) <= 0 && cars.length) {
      shot = 0.7;
      tracer(cars[Math.floor(Math.random() * cars.length)].g.position, p);
      if (Math.random() < 0.4) { if (st.armour > 0) st.armour = Math.max(0, st.armour - 8); else st.hp = Math.max(0, st.hp - 5); }
    }
    caught = (near < 7 && Math.abs(c.speed()) < 2) ? caught + dt : 0;
    if (caught > 3 && st.hp > 0) { stop(); return c.arrest(); }
    if (near > 90) {
      lost += dt;
      if (!st.searching) c.print('ВНИМАНИЕ', 'Вас потеряли из виду. Продержитесь 30 секунд');
      st.searching = true;
    } else { lost = 0; st.searching = false; }
    if (lost > 30) {
      c.me().record = st.wanted;
      stop();
      st.hidden = true;
      st.wanted = 0;
      for (const b of c.bots) b.follow = false;
      c.save();
      c.print('ВНИМАНИЕ', 'Вы скрылись. Запись о розыске осталась в базе МВД (телефон, «База МВД»)');
    }
  }
  return { update };
}
