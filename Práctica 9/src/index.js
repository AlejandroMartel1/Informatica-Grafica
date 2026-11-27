import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import Ammo from "ammojs-typed";

const MAP = [
  "###############",
  "#.....#.......#",
  "#.###.#.#####.#",
  "#.#...#.....#.#",
  "#.#.#####.#.#.#",
  "#...#..o..#...#",
  "###.#.#######.#",
  "#...#..o....#.#",
  "#.#######.#.#.#",
  "#...o...#.#...#",
  "#.#####.#.###.#",
  "#o#...#...#...#",
  "#.#.#.#####.###",
  "#...#.........#",
  "###############",
];
const CELL_SIZE = 2;
const ALTO_PARED = 2.5;
const ALTO_CUBO = 1;
const GRAVITY = 14.6;
const JUMP_SPEED = 7.5;
const VELOCIDAD = 4.5;
const GIRO = 2.2;
const INICIO = [1, 1];
const META = [13, 13];
const ASCENSOR = [13, 6];
const LOSA = [13, 8];
const GEMAS = [
  [1, 13],
  [5, 5],
  [7, 11],
  [9, 9],
  [6, 7, ALTO_PARED],
  [12, 6, ALTO_PARED],
];
const FAROLES = [
  [1, 3],
  [3, 9],
  [5, 1],
  [7, 3],
  [9, 13],
  [11, 4],
  [13, 10],
  [9, 6],
];

const DIR_SOL = new THREE.Vector3(0.78, 0.2, -0.6).normalize();
const COLOR_NIEBLA = 0xe3a07e;
let scene, renderer, camera, clock;
let physicsWorld, transformAux, velAux;
const dinamicos = [];
const paredes = [];
let jugador, personaje;
let ori = 0;
const teclas = {};
let modo = "intro";
let gemas = [];
let recogidas = 0;
let portal, ascensor, losa, flores, luciernagas;
let roca = null;
let rocaLanzada = false;
let aturdido = 0;
let temblor = { k: 0 };
let tiempoInicio = 0;
let tiempoFinal = 0;
let hud, titulo, mensaje;
let texturaHalo;
let posAux;

const grupoEscena = new TWEEN.Group();
const camSuave = { pos: new THREE.Vector3(), mira: new THREE.Vector3() };
const rig = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, mezcla: 0 };
let arrastrando = false;
let ratonX = 0;

function CeldaAPosicion(r, c) {
  return new THREE.Vector3((c - 7) * CELL_SIZE, 0, (r - 7) * CELL_SIZE);
}

function start() {
  initGraphics();
  initPhysics();
  CreaCielo();
  CreaSuelo();
  CreaLaberinto();
  CreaFlores();
  CreaPaisaje();
  CreaFaroles();
  CreaLuciernagas();
  CreaJugador();
  CreaGemas();
  CreaAscensor();
  CreaLosa();
  CreaPortal();
  CreaInterfaz();
  Presentacion();
  animationLoop();
}

function initGraphics() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOR_NIEBLA);
  scene.fog = new THREE.Fog(COLOR_NIEBLA, 35, 260);

  camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.05,
    600
  );

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0x9a9be0, 0x4a3a28, 0.8));
  const sol = new THREE.DirectionalLight(0xffb27a, 1.5);
  sol.position.copy(DIR_SOL).multiplyScalar(60);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, {
    left: -32,
    right: 32,
    top: 32,
    bottom: -32,
    near: 1,
    far: 140,
  });
  sol.shadow.bias = -0.0006;
  scene.add(sol);

  texturaHalo = TexturaHalo();
  clock = new THREE.Clock();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  window.addEventListener("keydown", (e) => {
    teclas[e.code] = true;
    if (e.code === "Space") e.preventDefault();
    if (modo === "intro" && e.code === "Enter") EmpiezaJuego(true);
  });
  window.addEventListener("keyup", (e) => (teclas[e.code] = false));
  renderer.domElement.addEventListener("pointerdown", (e) => {
    arrastrando = true;
    ratonX = e.clientX;
  });
  window.addEventListener("pointerup", () => (arrastrando = false));
  window.addEventListener("pointermove", (e) => {
    if (!arrastrando || modo !== "juego") return;
    ori += (e.clientX - ratonX) * 0.005;
    ratonX = e.clientX;
  });
}

function TexturaCanvas(base, manchas, n, tamMax, repeticion) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = manchas[Math.floor(Math.random() * manchas.length)];
    ctx.globalAlpha = 0.35 + Math.random() * 0.5;
    ctx.beginPath();
    ctx.arc(
      Math.random() * 256,
      Math.random() * 256,
      1 + Math.random() * tamMax,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeticion, repeticion);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function TexturaHalo() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function Halo(color, tam) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texturaHalo,
      color: color,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  s.scale.setScalar(tam);
  return s;
}

function initPhysics() {
  const collisionConfiguration = new Ammo.btDefaultCollisionConfiguration();
  const dispatcher = new Ammo.btCollisionDispatcher(collisionConfiguration);
  const broadphase = new Ammo.btDbvtBroadphase();
  const solver = new Ammo.btSequentialImpulseConstraintSolver();
  physicsWorld = new Ammo.btDiscreteDynamicsWorld(
    dispatcher,
    broadphase,
    solver,
    collisionConfiguration
  );
  physicsWorld.setGravity(new Ammo.btVector3(0, -GRAVITY, 0));
  transformAux = new Ammo.btTransform();
  velAux = new Ammo.btVector3(0, 0, 0);
  posAux = new Ammo.btVector3(0, 0, 0);
}

function CreaCuerpo(mesh, shape, masa, friccion = 0.8) {
  const transform = new Ammo.btTransform();
  transform.setIdentity();
  const p = mesh.position;
  const q = mesh.quaternion;
  transform.setOrigin(new Ammo.btVector3(p.x, p.y, p.z));
  transform.setRotation(new Ammo.btQuaternion(q.x, q.y, q.z, q.w));
  const motionState = new Ammo.btDefaultMotionState(transform);
  const inercia = new Ammo.btVector3(0, 0, 0);
  if (masa > 0) shape.calculateLocalInertia(masa, inercia);
  const info = new Ammo.btRigidBodyConstructionInfo(
    masa,
    motionState,
    shape,
    inercia
  );
  const body = new Ammo.btRigidBody(info);
  body.setFriction(friccion);
  physicsWorld.addRigidBody(body);
  if (masa > 0) dinamicos.push({ mesh, body });
  return body;
}

function Caja(sx, sy, sz) {
  const shape = new Ammo.btBoxShape(new Ammo.btVector3(sx / 2, sy / 2, sz / 2));
  shape.setMargin(0.04);
  return shape;
}

function CreaCielo() {
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { u_sol: { value: DIR_SOL } },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 u_sol;
        varying vec3 vPos;
        void main() {
          vec3 d = normalize(vPos);
          float h = d.y;
          vec3 horizonte = vec3(0.98, 0.64, 0.45);
          vec3 medio = vec3(0.78, 0.47, 0.60);
          vec3 cenit = vec3(0.17, 0.20, 0.45);
          vec3 color = mix(horizonte, medio, smoothstep(0.02, 0.2, h));
          color = mix(color, cenit, smoothstep(0.18, 0.7, h));
          // Disco y resplandor del sol
          float s = max(dot(d, normalize(u_sol)), 0.0);
          color += vec3(1.0, 0.85, 0.55) * pow(s, 300.0) * 2.0;
          color += vec3(1.0, 0.6, 0.3) * pow(s, 8.0) * 0.35;
          if (h < 0.0) color = horizonte * 0.95;
          gl_FragColor = vec4(color, 1.0);
        }`,
    })
  );
  scene.add(cielo);
}

function CreaSuelo() {
  const lado = 400;
  const suelo = new THREE.Mesh(
    new THREE.BoxGeometry(lado, 1, lado),
    new THREE.MeshLambertMaterial({
      map: TexturaCanvas(
        "#6a7f34",
        ["#566b28", "#7f9940", "#6f8a36", "#8ea64e"],
        2500,
        3,
        lado / 6
      ),
    })
  );
  suelo.position.y = -0.5;
  suelo.receiveShadow = true;
  scene.add(suelo);
  CreaCuerpo(suelo, Caja(lado, 1, lado), 0, 0.9);

  const tierra = TexturaCanvas(
    "#b59b6c",
    ["#a38a5d", "#c7b083", "#9c855a"],
    1800,
    2.5,
    1
  );
  const matCamino = new THREE.MeshLambertMaterial({ map: tierra });
  const geoLoseta = new THREE.BoxGeometry(CELL_SIZE, 0.02, CELL_SIZE);
  for (let r = 0; r < MAP.length; r++) {
    for (let c = 0; c < MAP[r].length; c++) {
      if (MAP[r][c] === "#") continue;
      const loseta = new THREE.Mesh(geoLoseta, matCamino);
      loseta.position.copy(CeldaAPosicion(r, c)).setY(0.01);
      loseta.receiveShadow = true;
      scene.add(loseta);
    }
  }
}

function CreaLaberinto() {
  const hojas = TexturaCanvas(
    "#2f5d23",
    ["#24491a", "#3c7a2c", "#4f8f36", "#1d3b15"],
    3500,
    4,
    1
  );
  const matSeto = new THREE.MeshLambertMaterial({ map: hojas });
  const matCubo = new THREE.MeshPhongMaterial({
    color: 0x3f7cff,
    emissive: 0x0a1f55,
    shininess: 80,
  });
  const geoSeto = new THREE.BoxGeometry(CELL_SIZE, ALTO_PARED, CELL_SIZE);

  for (let r = 0; r < MAP.length; r++) {
    for (let c = 0; c < MAP[r].length; c++) {
      const ch = MAP[r][c];
      const p = CeldaAPosicion(r, c);
      if (ch === "#") {
        const seto = new THREE.Mesh(geoSeto, matSeto);
        seto.position.set(p.x, ALTO_PARED / 2, p.z);
        seto.castShadow = true;
        seto.receiveShadow = true;
        scene.add(seto);
        const body = CreaCuerpo(
          seto,
          Caja(CELL_SIZE, ALTO_PARED, CELL_SIZE),
          0,
          0.2
        );
        paredes.push({ mesh: seto, body });
      } else if (ch === "o") {
        const lado = CELL_SIZE * 0.9;
        const cubo = new THREE.Mesh(
          new THREE.BoxGeometry(lado, ALTO_CUBO, lado),
          matCubo
        );
        cubo.position.set(p.x, ALTO_CUBO / 2 + 0.02, p.z);
        cubo.castShadow = true;
        cubo.receiveShadow = true;
        cubo.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(cubo.geometry),
            new THREE.LineBasicMaterial({ color: 0xbfd6ff })
          )
        );
        scene.add(cubo);
        const body = CreaCuerpo(cubo, Caja(lado, ALTO_CUBO, lado), 3, 0.4);
        body.setDamping(0.5, 0.95);
      }
    }
  }
}

function CreaFlores() {
  const porSeto = 10;
  const colores = [0xff8fb3, 0xffffff, 0xff5c8a, 0xc59bff];
  const geo = new THREE.IcosahedronGeometry(0.04, 0);
  const porColor = Math.ceil((paredes.length * porSeto) / colores.length);
  const mallas = colores.map(
    (col) =>
      new THREE.InstancedMesh(
        geo,
        new THREE.MeshLambertMaterial({ color: col }),
        porColor
      )
  );
  const usadas = colores.map(() => 0);
  flores = new THREE.Group();
  mallas.forEach((ma) => flores.add(ma));

  const m = new THREE.Matrix4();
  let i = 0;
  const mitad = CELL_SIZE / 2 + 0.02;
  for (let { mesh } of paredes) {
    for (let k = 0; k < porSeto; k++) {
      const a = (Math.random() - 0.5) * CELL_SIZE * 0.9;
      let x = mesh.position.x;
      let z = mesh.position.z;
      let y;
      const cara = Math.floor(Math.random() * 6);
      if (cara < 2) {
        x += a;
        z += (Math.random() - 0.5) * CELL_SIZE * 0.9;
        y = ALTO_PARED + 0.03;
      } else {
        y = 0.5 + Math.random() * 1.8;
        if (cara === 2) (x += mitad), (z += a);
        if (cara === 3) (x -= mitad), (z += a);
        if (cara === 4) (z += mitad), (x += a);
        if (cara === 5) (z -= mitad), (x += a);
      }
      m.makeTranslation(x, y, z);
      const c = i % colores.length;
      mallas[c].setMatrixAt(usadas[c]++, m);
      i++;
    }
  }
  mallas.forEach((ma, c) => (ma.count = usadas[c]));
  scene.add(flores);
}

function CreaPaisaje() {
  const n = 260;
  const troncos = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.2, 1.4, 6),
    new THREE.MeshLambertMaterial({ color: 0x5b3a22 }),
    n
  );
  const copas = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.0, 3.0, 7),
    new THREE.MeshLambertMaterial({ color: 0x2c5a2a, flatShading: true }),
    n
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 21 + Math.pow(Math.random(), 0.7) * 60;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const e = 0.8 + Math.random() * 0.9;
    s.set(e, e, e);
    m.compose(new THREE.Vector3(x, 0.7 * e, z), q, s);
    troncos.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, (1.4 + 1.3) * e, z), q, s);
    copas.setMatrixAt(i, m);
  }
  troncos.castShadow = copas.castShadow = true;
  scene.add(troncos, copas);

  const matMonte = new THREE.MeshLambertMaterial({
    color: 0x6b5866,
    flatShading: true,
  });
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + Math.random() * 0.2;
    const rad = 110 + Math.random() * 40;
    const alto = 12 + Math.random() * 20;
    const monte = new THREE.Mesh(
      new THREE.ConeGeometry(
        alto * 1.3,
        alto,
        6 + Math.floor(Math.random() * 3)
      ),
      matMonte
    );
    monte.position.set(Math.cos(ang) * rad, alto / 2 - 1, Math.sin(ang) * rad);
    monte.rotation.y = Math.random() * Math.PI;
    scene.add(monte);
  }

  const dirTeide = new THREE.Vector3(DIR_SOL.x, 0, DIR_SOL.z).normalize();
  const teide = new THREE.Group();
  const cono = new THREE.Mesh(
    new THREE.ConeGeometry(70, 48, 9),
    new THREE.MeshLambertMaterial({ color: 0x5a4652, flatShading: true })
  );
  cono.position.y = 24;
  const pico = new THREE.Mesh(
    new THREE.ConeGeometry(11, 14, 8),
    new THREE.MeshLambertMaterial({ color: 0x7a6670, flatShading: true })
  );
  pico.position.y = 50;
  teide.add(cono, pico);
  teide.position.copy(dirTeide).multiplyScalar(150);
  scene.add(teide);
  const nubes = new THREE.Group();
  const matNube = new THREE.MeshLambertMaterial({
    color: 0xffd3c4,
    emissive: 0x553333,
  });
  for (let i = 0; i < 9; i++) {
    const nube = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const bola = new THREE.Mesh(
        new THREE.SphereGeometry(4 + Math.random() * 3, 10, 8),
        matNube
      );
      bola.position.set(k * 4.5 - 9, Math.random() * 2, Math.random() * 3);
      bola.scale.y = 0.45;
      nube.add(bola);
    }
    const ang = Math.random() * Math.PI * 2;
    const rad = 70 + Math.random() * 60;
    nube.position.set(
      Math.cos(ang) * rad,
      38 + Math.random() * 20,
      Math.sin(ang) * rad
    );
    nube.rotation.y = Math.random() * Math.PI;
    nubes.add(nube);
  }
  nubes.userData.gira = true;
  scene.add(nubes);
  scene.userData.nubes = nubes;
}

function CreaFaroles() {
  const matPoste = new THREE.MeshLambertMaterial({ color: 0x2b2b2b });
  const matBombilla = new THREE.MeshBasicMaterial({ color: 0xffd28a });
  FAROLES.forEach(([r, c], i) => {
    const p = CeldaAPosicion(r, c);
    const farol = new THREE.Group();
    farol.position.set(p.x + 0.72, 0, p.z + 0.72);
    const poste = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 1.7, 8),
      matPoste
    );
    poste.position.y = 0.85;
    poste.castShadow = true;
    const bombilla = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 8),
      matBombilla
    );
    bombilla.position.y = 1.78;
    const halo = Halo(0xffc070, 1.6);
    halo.position.y = 1.78;
    farol.add(poste, bombilla, halo);
    if (i % 2 === 0) {
      const luz = new THREE.PointLight(0xffb86b, 1.4, 7);
      luz.position.y = 1.7;
      farol.add(luz);
    }
    scene.add(farol);
  });
}

function CreaLuciernagas() {
  const n = 160;
  const pos = new Float32Array(n * 3);
  const base = [];
  for (let i = 0; i < n; i++) {
    base.push({
      x: (Math.random() - 0.5) * 34,
      y: 0.5 + Math.random() * 3.5,
      z: (Math.random() - 0.5) * 34,
      f: Math.random() * 10,
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  luciernagas = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xfff1a0,
      size: 0.28,
      map: texturaHalo,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  luciernagas.userData.base = base;
  luciernagas.frustumCulled = false;
  scene.add(luciernagas);
}

function ActualizaLuciernagas(t) {
  const pos = luciernagas.geometry.attributes.position;
  luciernagas.userData.base.forEach((b, i) => {
    pos.setXYZ(
      i,
      b.x + Math.sin(t * 0.5 + b.f) * 0.8,
      b.y + Math.sin(t * 0.9 + b.f * 2) * 0.3,
      b.z + Math.cos(t * 0.4 + b.f) * 0.8
    );
  });
  pos.needsUpdate = true;
}

function CreaJugador() {
  const forma = new Ammo.btCapsuleShape(0.3, 1.0);
  const marcador = new THREE.Object3D();
  marcador.position.copy(CeldaAPosicion(...INICIO)).setY(1.0);
  scene.add(marcador);
  jugador = CreaCuerpo(marcador, forma, 2, 0.0);
  jugador.setAngularFactor(new Ammo.btVector3(0, 0, 0));
  jugador.setActivationState(4);
  jugador.userData = { marcador };
  ori = 0;

  personaje = new THREE.Group();
  const mat = (color) => new THREE.MeshLambertMaterial({ color: color });
  const pieza = (geo, color, x, y, z) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    personaje.add(m);
    return m;
  };
  // Cuerpo del personaje
  pieza(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 16), 0xd9732a, 0, 0.62, 0);
  pieza(new THREE.SphereGeometry(0.25, 16, 8), 0xd9732a, 0, 0.87, 0);
  pieza(new THREE.SphereGeometry(0.25, 16, 8), 0xd9732a, 0, 0.37, 0);
  pieza(new THREE.SphereGeometry(0.2, 16, 12), 0xf1c7a0, 0, 1.17, 0); // cabeza
  pieza(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 20), 0x8a5a2b, 0, 1.31, 0); // ala del sombrero
  pieza(new THREE.CylinderGeometry(0.16, 0.19, 0.18, 16), 0x8a5a2b, 0, 1.41, 0); // copa
  pieza(new THREE.SphereGeometry(0.032, 8, 6), 0x111111, 0.07, 1.2, 0.18); // ojos
  pieza(new THREE.SphereGeometry(0.032, 8, 6), 0x111111, -0.07, 1.2, 0.18);
  pieza(new THREE.BoxGeometry(0.32, 0.36, 0.16), 0x4f3d2a, 0, 0.72, -0.25); // mochila

  const farol = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe0a0 })
  );
  farol.position.set(0.3, 0.62, 0.15);
  const halo = Halo(0xffc070, 0.9);
  halo.position.copy(farol.position);
  const luz = new THREE.PointLight(0xffc27a, 1.3, 6);
  luz.position.set(0.3, 0.8, 0.2);
  personaje.add(farol, halo, luz);
  scene.add(personaje);
}

function EnElSuelo() {
  const p = jugador.userData.marcador.position;
  const desde = new Ammo.btVector3(p.x, p.y - 0.78, p.z);
  const hasta = new Ammo.btVector3(p.x, p.y - 0.95, p.z);
  const cb = new Ammo.ClosestRayResultCallback(desde, hasta);
  physicsWorld.rayTest(desde, hasta, cb);
  const toca = cb.hasHit();
  Ammo.destroy(cb);
  Ammo.destroy(desde);
  Ammo.destroy(hasta);
  return toca;
}

function MueveJugador(dt) {
  if (aturdido > 0) {
    aturdido -= dt;
    return;
  }
  if (teclas.ArrowLeft) ori -= GIRO * dt;
  if (teclas.ArrowRight) ori += GIRO * dt;

  const adelante = new THREE.Vector3(Math.cos(ori), 0, Math.sin(ori));
  const derecha = new THREE.Vector3(-Math.sin(ori), 0, Math.cos(ori));
  const mov = new THREE.Vector3();
  if (teclas.KeyW || teclas.ArrowUp) mov.add(adelante);
  if (teclas.KeyS || teclas.ArrowDown) mov.sub(adelante);
  if (teclas.KeyD) mov.add(derecha);
  if (teclas.KeyA) mov.sub(derecha);
  if (mov.lengthSq() > 0) mov.normalize().multiplyScalar(VELOCIDAD);

  const v = jugador.getLinearVelocity();
  let vy = v.y();
  if (teclas.Space && EnElSuelo() && vy < 1) vy = JUMP_SPEED;
  velAux.setValue(mov.x, vy, mov.z);
  jugador.setLinearVelocity(velAux);
}

function ActualizaPersonaje(t) {
  const pj = jugador.userData.marcador.position;
  const v = jugador.getLinearVelocity();
  const rapidez = Math.hypot(v.x(), v.z());
  const andando = Math.min(1, rapidez / VELOCIDAD);
  personaje.position.set(
    pj.x,
    pj.y - 0.8 + Math.abs(Math.sin(t * 11)) * 0.07 * andando,
    pj.z
  );
  personaje.rotation.y = Math.PI / 2 - ori;
  personaje.rotation.z = Math.sin(t * 11) * 0.06 * andando;
}

function CreaGemas() {
  const geo = new THREE.OctahedronGeometry(0.28);
  GEMAS.forEach(([r, c, base = 0]) => {
    const gema = new THREE.Mesh(
      geo,
      new THREE.MeshPhongMaterial({
        color: 0xffd24a,
        emissive: 0x9a6400,
        shininess: 120,
        flatShading: true,
      })
    );
    gema.position.copy(CeldaAPosicion(r, c)).setY(base + 0.8);
    gema.castShadow = true;
    gema.add(Halo(0xffc340, 1.4));
    scene.add(gema);
    new TWEEN.Tween(gema.position, grupoEscena)
      .to({ y: base + 1.1 }, 1200)
      .easing(TWEEN.Easing.Sinusoidal.InOut)
      .yoyo(true)
      .repeat(Infinity)
      .delay(Math.random() * 600)
      .start();
    gemas.push({ mesh: gema, recogida: false });
  });
}

function CreaAscensor() {
  const p = CeldaAPosicion(...ASCENSOR);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.2, 1.8),
    new THREE.MeshPhongMaterial({ color: 0xb08d57, emissive: 0x2a1a05 })
  );
  mesh.position.set(p.x, 0.1, p.z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color: 0xffe2a8 })
    )
  );
  scene.add(mesh);

  const body = CreaCuerpo(mesh, Caja(1.8, 0.2, 1.8), 0, 0.9);
  body.setCollisionFlags(body.getCollisionFlags() | 2);
  body.setActivationState(4);
  ascensor = { mesh, body };

  new TWEEN.Tween(mesh.position, grupoEscena)
    .to({ y: ALTO_PARED - 0.08 }, 2600)
    .easing(TWEEN.Easing.Sinusoidal.InOut)
    .delay(1500)
    .yoyo(true)
    .repeat(Infinity)
    .start();
}

function ActualizaAscensor() {
  transformAux.setIdentity();
  const p = ascensor.mesh.position;
  posAux.setValue(p.x, p.y, p.z);
  transformAux.setOrigin(posAux);
  ascensor.body.getMotionState().setWorldTransform(transformAux);
}

function CreaLosa() {
  const p = CeldaAPosicion(...LOSA);
  losa = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.08, 1.4),
    new THREE.MeshLambertMaterial({ color: 0x8c8378 })
  );
  losa.position.set(p.x, 0.05, p.z);
  losa.receiveShadow = true;
  scene.add(losa);
}

function CompruebaLosa(pj) {
  if (rocaLanzada) return;
  const d = Math.hypot(pj.x - losa.position.x, pj.z - losa.position.z);
  if (d < 0.8 && pj.y < 1.2) LanzaRoca();
}

function LanzaRoca() {
  rocaLanzada = true;
  new TWEEN.Tween(losa.position).to({ y: -0.02 }, 200).start(); // la losa se hunde

  const fin = CeldaAPosicion(13, 13);
  const piedra = TexturaCanvas(
    "#7d756c",
    ["#6a625a", "#948b80", "#5a534c"],
    1500,
    4,
    1
  );
  const mesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.85, 2),
    new THREE.MeshLambertMaterial({ map: piedra, flatShading: true })
  );
  mesh.position.set(fin.x, 6, fin.z);
  mesh.castShadow = true;
  scene.add(mesh);
  const shape = new Ammo.btSphereShape(0.85);
  const body = CreaCuerpo(mesh, shape, 40, 0.9);
  body.setActivationState(4);
  velAux.setValue(-7.5, 0, 0);
  body.setLinearVelocity(velAux);
  roca = { mesh, body, t0: clock.elapsedTime, golpeado: false };

  temblor.k = 0.25;
  new TWEEN.Tween(temblor).to({ k: 0 }, 4000).delay(600).start();
  Mensaje("¡Una roca! Corre a un hueco lateral para esquivarla");

  setTimeout(() => {
    const e = { s: 1 };
    new TWEEN.Tween(e)
      .to({ s: 0 }, 800)
      .onUpdate(() => mesh.scale.setScalar(e.s))
      .onComplete(() => {
        physicsWorld.removeRigidBody(body);
        scene.remove(mesh);
        dinamicos.splice(
          dinamicos.findIndex((d) => d.body === body),
          1
        );
        roca = null;
      })
      .start();
  }, 9000);
}

function CompruebaRoca(pj) {
  if (!roca || roca.golpeado) return;
  const rp = roca.mesh.position;
  if (rp.distanceTo(pj) < 1.2) {
    roca.golpeado = true;
    aturdido = 0.9;
    velAux.setValue(-9, 6, (pj.z > rp.z ? 1 : -1) * 2);
    jugador.setLinearVelocity(velAux);
    temblor.k = 0.35;
    new TWEEN.Tween(temblor).to({ k: 0 }, 900).start();
    Mensaje("¡Te ha arrollado la roca!");
  }
}

function CreaPortal() {
  const p = CeldaAPosicion(...META);
  portal = new THREE.Group();
  portal.position.set(p.x, 0, p.z);

  const aro = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.09, 12, 40),
    new THREE.MeshPhongMaterial({ color: 0x777777, emissive: 0x111111 })
  );
  aro.position.y = 1.0;
  aro.castShadow = true;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 0.08, 32),
    new THREE.MeshPhongMaterial({ color: 0x555555 })
  );
  base.position.y = 0.04;
  const halo = Halo(0x66ffcc, 0.01);
  halo.position.y = 1.0;
  const luz = new THREE.PointLight(0x66ffcc, 0, 7);
  luz.position.y = 1.0;
  portal.add(aro, base, halo, luz);
  portal.userData = { aro, luz, halo, activo: false };
  scene.add(portal);
}

function ActivaPortal() {
  const { aro, luz, halo } = portal.userData;
  portal.userData.activo = true;
  aro.material.color.set(0x66ffcc);
  const e = { k: 0 };
  new TWEEN.Tween(e)
    .to({ k: 1 }, 1500)
    .easing(TWEEN.Easing.Cubic.Out)
    .onUpdate(() => {
      aro.material.emissive.setRGB(0.1 * e.k, 0.6 * e.k, 0.45 * e.k);
      luz.intensity = 3 * e.k;
      aro.scale.setScalar(1 + 0.3 * e.k);
      halo.scale.setScalar(0.01 + 3.5 * e.k);
    })
    .start();
  Mensaje("Has abierto el portal, ¡búscalo!");
}

function Presentacion() {
  modo = "intro";
  Object.assign(rig, { x: -42, y: 9, z: 34, lx: 0, ly: 6, lz: 0, mezcla: 0 });

  const textos = { o: 0 };
  const aparece = new TWEEN.Tween(textos)
    .to({ o: 1 }, 1200)
    .delay(300)
    .onUpdate(() => (titulo.style.opacity = textos.o));
  const desaparece = new TWEEN.Tween(textos)
    .to({ o: 0 }, 1200)
    .delay(3000)
    .onUpdate(() => (titulo.style.opacity = textos.o));
  aparece.chain(desaparece);
  aparece.start();

  const p1 = new TWEEN.Tween(rig)
    .to({ x: -26, y: 22, z: 26, ly: 0 }, 4500)
    .easing(TWEEN.Easing.Sinusoidal.InOut);
  const p2 = new TWEEN.Tween(rig)
    .to({ x: -26, y: 16, z: -24 }, 3500)
    .easing(TWEEN.Easing.Sinusoidal.InOut);
  const p3 = new TWEEN.Tween(rig)
    .to({ mezcla: 1 }, 2500)
    .easing(TWEEN.Easing.Cubic.InOut)
    .onComplete(() => EmpiezaJuego(false));
  p1.chain(p2);
  p2.chain(p3);
  p1.start();
}

function EmpiezaJuego(saltada) {
  if (modo !== "intro") return;
  if (saltada) {
    TWEEN.removeAll();
    titulo.style.opacity = 0;
  }
  rig.mezcla = 1;
  modo = "juego";
  tiempoInicio = clock.elapsedTime;
  Mensaje("Recoge las 6 gemas y llega al portal");
}

function RecogeGema(g) {
  g.recogida = true;
  recogidas++;
  const m = g.mesh;
  const e = { s: 1, y: m.position.y, r: m.rotation.y };
  new TWEEN.Tween(e)
    .to({ s: 0, y: m.position.y + 1.5, r: m.rotation.y + Math.PI * 4 }, 700)
    .easing(TWEEN.Easing.Back.In)
    .onUpdate(() => {
      m.scale.setScalar(e.s);
      m.position.y = e.y;
      m.rotation.y = e.r;
    })
    .onComplete(() => (m.visible = false))
    .start();
  if (recogidas === gemas.length) ActivaPortal();
  else Mensaje(`Gema ${recogidas} de ${gemas.length}`);
}

function Final() {
  modo = "final";
  tiempoFinal = clock.elapsedTime - tiempoInicio;
  velAux.setValue(0, 0, 0);
  jugador.setLinearVelocity(velAux);
  Object.assign(rig, {
    x: camera.position.x,
    y: camera.position.y,
    z: camera.position.z,
    lx: camSuave.mira.x,
    ly: camSuave.mira.y,
    lz: camSuave.mira.z,
    mezcla: 0,
  });
  new TWEEN.Tween(rig)
    .to({ x: -30, y: 26, z: 30, lx: 0, ly: 0, lz: 0 }, 3500)
    .easing(TWEEN.Easing.Cubic.InOut)
    .start();

  setTimeout(Derrumbe, 1800);

  const min = Math.floor(tiempoFinal / 60);
  const seg = Math.floor(tiempoFinal % 60);
  Mensaje(
    `¡Has salido del laberinto! Tiempo: ${min}:${String(seg).padStart(2, "0")}`,
    0
  );
}

function Derrumbe() {
  flores.visible = false;
  temblor.k = 0.4;
  new TWEEN.Tween(temblor).to({ k: 0 }, 2500).start();
  const impulso = new Ammo.btVector3(0, 0, 0);
  for (let p of paredes) {
    physicsWorld.removeRigidBody(p.body);
    const body = CreaCuerpo(
      p.mesh,
      Caja(CELL_SIZE, ALTO_PARED, CELL_SIZE),
      2,
      0.6
    );
    const d = p.mesh.position.clone().setY(0).normalize();
    const fuerza = 10 + Math.random() * 14;
    impulso.setValue(d.x * fuerza, 18 + Math.random() * 16, d.z * fuerza);
    body.applyCentralImpulse(impulso);
    body.setAngularVelocity(
      new Ammo.btVector3(
        Math.random() * 4 - 2,
        Math.random() * 4 - 2,
        Math.random() * 4 - 2
      )
    );
  }
}

function CamaraJugador() {
  const pj = jugador.userData.marcador.position;
  const adelante = new THREE.Vector3(Math.cos(ori), 0, Math.sin(ori));
  return {
    pos: new THREE.Vector3(pj.x, pj.y + 3.1, pj.z).addScaledVector(
      adelante,
      -4.6
    ),
    mira: new THREE.Vector3(pj.x, pj.y + 0.4, pj.z).addScaledVector(
      adelante,
      2.2
    ),
  };
}

function ActualizaCamara() {
  const deseada = CamaraJugador();
  camSuave.pos.lerp(deseada.pos, modo === "juego" ? 0.12 : 1);
  camSuave.mira.lerp(deseada.mira, modo === "juego" ? 0.2 : 1);
  const m = rig.mezcla;
  camera.position.set(
    rig.x + (camSuave.pos.x - rig.x) * m,
    rig.y + (camSuave.pos.y - rig.y) * m,
    rig.z + (camSuave.pos.z - rig.z) * m
  );
  camera.lookAt(
    rig.lx + (camSuave.mira.x - rig.lx) * m,
    rig.ly + (camSuave.mira.y - rig.ly) * m,
    rig.lz + (camSuave.mira.z - rig.lz) * m
  );

  if (temblor.k > 0.001) {
    camera.position.x += (Math.random() - 0.5) * temblor.k;
    camera.position.y += (Math.random() - 0.5) * temblor.k;
  }
}

function CompruebaObjetivos() {
  const pj = jugador.userData.marcador.position;
  for (let g of gemas) {
    if (!g.recogida && g.mesh.position.distanceTo(pj) < 1.0) RecogeGema(g);
  }
  CompruebaLosa(pj);
  CompruebaRoca(pj);
  if (portal.userData.activo) {
    const d = Math.hypot(pj.x - portal.position.x, pj.z - portal.position.z);
    if (d < 0.8 && pj.y < 2) Final();
  }
}

function CreaInterfaz() {
  hud = document.createElement("div");
  hud.style.cssText =
    "position:fixed;top:14px;left:16px;color:#fff;font:15px/1.5 sans-serif;" +
    "text-shadow:0 0 6px #000;pointer-events:none;";
  document.body.appendChild(hud);

  mensaje = document.createElement("div");
  mensaje.style.cssText =
    "position:fixed;bottom:14%;width:100%;text-align:center;color:#fff;" +
    "font:22px sans-serif;text-shadow:0 0 8px #000;opacity:0;pointer-events:none;";
  document.body.appendChild(mensaje);

  titulo = document.createElement("div");
  titulo.style.cssText =
    "position:fixed;top:34%;width:100%;text-align:center;color:#fff;" +
    "font:300 54px/1.3 sans-serif;text-shadow:0 0 16px #000;opacity:0;pointer-events:none;";
  titulo.innerHTML =
    "!Te reto a escapar!" +
    "<div style='font-size:22px;margin-top:10px'>Alejandro José Martel Torres</div>";
  document.body.appendChild(titulo);

  const autoria = document.createElement("div");
  autoria.style.cssText =
    "position:fixed;bottom:12px;right:16px;color:#fff;font:13px sans-serif;" +
    "text-shadow:0 0 5px #000;opacity:.85;pointer-events:none;";
  autoria.textContent =
    "Alejandro José Martel Torres · Informática Gráfica · ULPGC";
  document.body.appendChild(autoria);
}

function Mensaje(texto, duracion = 1300) {
  mensaje.textContent = texto;
  const e = { o: 0 };
  const aparece = new TWEEN.Tween(e)
    .to({ o: 1 }, 400)
    .onUpdate(() => (mensaje.style.opacity = e.o));
  if (duracion > 0) {
    aparece.chain(
      new TWEEN.Tween(e)
        .to({ o: 0 }, 800)
        .delay(duracion)
        .onUpdate(() => (mensaje.style.opacity = e.o))
    );
  }
  aparece.start();
}

function ActualizaHUD() {
  let t = modo === "final" ? tiempoFinal : clock.elapsedTime - tiempoInicio;
  if (modo === "intro") t = 0;
  const min = Math.floor(t / 60);
  const seg = Math.floor(t % 60);
  let html = `<div style="font-size:20px"> <div>Gemas: ${recogidas} / ${
    gemas.length
  } · Tiempo: ${min}:${String(seg).padStart(2, "0")}</div>`;
  html += `<div style="opacity:.85;font-size:13px">W/S para avanzar · A/D movimineto lateral · ←/→ o arrastrar el ratón para girar · Espacio saltar</div>`;
  hud.innerHTML = html;
}

function animationLoop() {
  requestAnimationFrame(animationLoop);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;

  TWEEN.update();
  grupoEscena.update();

  if (modo === "juego") MueveJugador(dt);
  ActualizaAscensor();
  physicsWorld.stepSimulation(dt, 10);

  for (let { mesh, body } of dinamicos) {
    const ms = body.getMotionState();
    if (!ms) continue;
    ms.getWorldTransform(transformAux);
    const p = transformAux.getOrigin();
    const q = transformAux.getRotation();
    mesh.position.set(p.x(), p.y(), p.z());
    mesh.quaternion.set(q.x(), q.y(), q.z(), q.w());
  }

  for (let g of gemas) if (!g.recogida) g.mesh.rotation.y += dt * 1.5;
  portal.userData.aro.rotation.y += dt * (portal.userData.activo ? 2 : 0.3);
  scene.userData.nubes.rotation.y += dt * 0.004;
  ActualizaLuciernagas(t);
  ActualizaPersonaje(t);

  if (modo === "juego") CompruebaObjetivos();
  ActualizaCamara();
  ActualizaHUD();
  renderer.render(scene, camera);
}

Ammo(Ammo).then(start);
