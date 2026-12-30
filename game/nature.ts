import * as THREE from 'three';

const LX = 0, LZ = -660, R = 120;
const NOISE = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}`;

export function createNature(c: any) {
  const u = { time: { value: 0 }, light: { value: 1 }, cover: { value: 0.48 }, fogColor: { value: new THREE.Color() }, fogNear: { value: 70 }, fogFar: { value: 180 } };

  // вода: волны, отражение неба и блики
  const water = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `uniform float time; varying vec3 wp;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); w.y+=sin(w.x*.25+time*1.4)*.08+sin(w.z*.35+time*1.1)*.06; wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float time, light, fogNear, fogFar; uniform vec3 fogColor; varying vec3 wp; ${NOISE}
      void main(){
        vec2 p=wp.xz*.18;
        float a=fbm(p+time*.25), b=fbm(p*1.7-time*.2);
        vec3 n=normalize(vec3((a-.5)*.9,1.,(b-.5)*.9));
        vec3 v=normalize(cameraPosition-wp);
        float fres=pow(1.-max(dot(n,v),0.),3.);
        vec3 col=mix(vec3(.02,.17,.24),vec3(.55,.75,.92),fres);
        col+=vec3(1.,.95,.8)*pow(max(dot(reflect(-normalize(vec3(.4,.7,.25)),n),v),0.),80.)*1.2;
        col*=.2+.8*light;
        col=mix(col,fogColor,smoothstep(fogNear,fogFar,distance(cameraPosition,wp)));
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(LX, 0.18, LZ);
  c.scene.add(water);

  // облака на куполе, который ездит за камерой
  const sky = new THREE.Mesh(new THREE.SphereGeometry(270, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 dir; void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float time, light, cover; varying vec3 dir; ${NOISE}
      void main(){
        vec3 d=normalize(dir);
        vec2 p=d.xz/(d.y+.18)*1.6+vec2(time*.012,time*.005);
        float n=fbm(p+fbm(p*1.3));
        float a=smoothstep(cover,cover+.28,n)*smoothstep(.02,.22,d.y);
        vec3 col=mix(vec3(.62,.67,.76),vec3(1.),smoothstep(cover,.95,n))*(.14+.86*light);
        gl_FragColor=vec4(col,a*.95);
      }`,
  }));
  sky.frustumCulled = false;
  c.scene.add(sky);

  // берег, дорога к озеру, пирс и деревья
  const sand = new THREE.Mesh(new THREE.RingGeometry(R - 1, R + 9, 96), new THREE.MeshStandardMaterial({ color: 0xd9c48f, roughness: 1 }));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(LX, 0.1, LZ);
  c.scene.add(sand);
  c.box(0, 0.04, -515, 10, 0.06, 32, 0x45484e);
  for (let z = -534; z > -576; z -= 1.2) c.box(0, 0.4, z, 5, 0.2, 1.05, 0x8a5a33);
  for (let z = -538; z > -576; z -= 6) for (const x of [-2.5, 2.5]) c.box(x, 0.6, z, 0.3, 1.2, 0.3, 0x6b4426);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, x = LX + Math.cos(a) * (R + 16), z = LZ + Math.sin(a) * (R + 16);
    if (Math.abs(x) < 14 && z > LZ) continue;
    c.box(x, 1.4, z, 0.5, 2.8, 0.5, 0x6b4a32);
    c.box(x, 3.8, z, 3, 2.6, 3, 0x3f7a35);
    c.box(x, 5.6, z, 1.8, 1.4, 1.8, 0x548c3a);
  }
  // в воду пешком не зайти, кроме как по пирсу
  for (let z = LZ - R + 4; z < LZ + R; z += 8) {
    const half = Math.sqrt(Math.max(0, R * R - (z - LZ) ** 2));
    const parts = z > -580 ? [[-half, -2.6], [2.6, half]] : [[-half, half]];
    for (const [a, b] of parts) if (b > a) c.walls.push({ x: (a + b) / 2, z, w: b - a, d: 8, h: 1.5, water: true });
  }

  function update(dt: number) {
    const fog = c.scene.fog as THREE.Fog;
    u.time.value += dt;
    u.light.value = THREE.MathUtils.clamp((c.sun.intensity - 0.1) / 1.6, 0, 1);
    u.cover.value = c.st.weather === 'ясно' ? 0.48 : 0.25;
    u.fogColor.value.copy(fog.color);
    u.fogNear.value = fog.near;
    u.fogFar.value = fog.far;
    sky.position.set(c.camera.position.x, 0, c.camera.position.z);
    sky.visible = !c.st.room;
  }
  return { update };
}
