import * as THREE from 'three';
import { createRealisticSky } from './shaders/skyShader.js';
import { preloadModels } from './assets/assetLoader.js';
import { MISSIONS } from './data/missions.js';
import { buildOpenWorld } from './world/openWorld.js';
import { HorseSystem } from './entities/horse.js';
import { PlayerController } from './entities/playerCombat.js';
import { CombatBot } from './entities/aiBots.js';

let scene, camera, renderer, sky, sunLight;
let player, horse;
let enemies = [];
let allies = [];
let squadOrder = 'CHARGE';
let currentMissionIdx = 0;
let missionPhase = 'TRAVEL'; // TRAVEL | INTRO | COMBAT | OUTRO
let survivalTimer = 0;
let dialogueQueue = [];
let cameraYaw = Math.PI;
let cameraPitch = 0.28;
const keys = {};

// Audio procedural ligero (Web Audio API)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSFX(freq, type = 'sawtooth', dur = 0.14) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(45, audioCtx.currentTime + dur);
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + dur);
}

// Selector inicial de misiones
const grid = document.getElementById('mission-grid');
MISSIONS.forEach((m, idx) => {
  const btn = document.createElement('button');
  btn.className = 'm-btn' + (idx === 0 ? ' selected' : '');
  btn.innerHTML = `<b>${m.title}</b><br/><span style="color:#a1a1aa">${m.locationName}</span>`;
  btn.onclick = () => {
    document.querySelectorAll('.m-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    currentMissionIdx = idx;
  };
  grid.appendChild(btn);
});

document.getElementById('play-btn').onclick = async () => {
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  await initGame();
};

async function initGame() {
  await preloadModels();

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x607d8b, 0.0016);

  camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 3500);
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  document.body.appendChild(renderer.domElement);

  sky = createRealisticSky();
  scene.add(sky.mesh);

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x3f2e21, 0.75);
  scene.add(hemi);

  sunLight = new THREE.DirectionalLight(0xfff3d1, 2.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 220;
  const d = 65;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight, sunLight.target);

  buildOpenWorld(scene);
  player = new PlayerController(scene);
  horse = new HorseSystem(scene);

  setupControls();
  loadMissionStage(currentMissionIdx);

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
}

function loadMissionStage(idx) {
  currentMissionIdx = idx;
  const m = MISSIONS[idx];
  missionPhase = 'TRAVEL';

  // Aplicar atmósfera y cielo de la región
  sky.material.uniforms.uTopColor.value.setHex(m.sky.top);
  sky.material.uniforms.uHorizonColor.value.setHex(m.sky.horizon);
  sky.material.uniforms.uSunColor.value.setHex(m.sky.sun);
  sky.material.uniforms.uEclipseMode.value = m.sky.eclipse;
  scene.fog.color.setHex(m.sky.fog);

  // Colocar a Guts y su caballo cerca de la ruta hacia el punto lógico de la misión
  player.mesh.position.set(m.pos.x, 0, m.pos.z + 55);
  horse.mesh.position.set(m.pos.x + 4, 0, m.pos.z + 55);
  player.hp = player.maxHp;

  document.getElementById('mission-title').textContent = m.title;
  document.getElementById('mission-obj').textContent = `Cabalga hasta: ${m.locationName}`;
}

function startMissionBattle(m) {
  missionPhase = 'INTRO';
  enemies.forEach((e) => scene.remove(e.mesh));
  allies.forEach((a) => scene.remove(a.mesh));
  enemies = [];
  allies = [];

  for (let i = 0; i < m.enemyCount; i++) {
    const angle = (i / Math.max(1, m.enemyCount)) * Math.PI * 2;
    const pos = new THREE.Vector3(m.pos.x + Math.cos(angle) * 22, 0, m.pos.z + Math.sin(angle) * 22);
    enemies.push(new CombatBot(scene, { pos, hp: 95, damage: 12 }));
  }

  for (let i = 0; i < m.alliesCount; i++) {
    const pos = new THREE.Vector3(player.mesh.position.x + (i - 1) * 3, 0, player.mesh.position.z - 4);
    allies.push(new CombatBot(scene, { isAlly: true, pos, hp: 140, damage: 16 }));
  }

  if (m.boss) {
    enemies.push(
      new CombatBot(scene, {
        ...m.boss,
        isBoss: true,
        pos: new THREE.Vector3(m.pos.x, 0, m.pos.z - 12)
      })
    );
  }

  survivalTimer = m.survivalTime || 0;
  playCutscene(m.introDialogue, () => {
    missionPhase = 'COMBAT';
    document.getElementById('mission-obj').textContent = m.objective;
  });
}

function playCutscene(lines, onFinish) {
  document.body.classList.add('cutscene-active');
  dialogueQueue = [...lines];
  const box = document.getElementById('dialogue-box');
  const nextBtn = document.getElementById('dialogue-next');
  box.style.display = 'block';

  const showNext = () => {
    if (!dialogueQueue.length) {
      box.style.display = 'none';
      document.body.classList.remove('cutscene-active');
      onFinish();
      return;
    }
    const line = dialogueQueue.shift();
    document.getElementById('dialogue-speaker').textContent = line.speaker;
    document.getElementById('dialogue-text').textContent = line.text;
    playSFX(220, 'triangle', 0.08);
  };

  nextBtn.onclick = showNext;
  showNext();
}

function update(dt) {
  sky.material.uniforms.uTime.value += dt;

  if (player.hitstop > 0) {
    player.hitstop -= dt;
    return;
  }

  const m = MISSIONS[currentMissionIdx];

  // Actualizar sol y sombras siguiendo al jugador
  sunLight.position.copy(player.mesh.position).add(new THREE.Vector3(35, 55, 30));
  sunLight.target.position.copy(player.mesh.position);

  if (missionPhase === 'TRAVEL' || missionPhase === 'COMBAT') {
    player.update(dt, keys, cameraYaw, horse);
    horse.update(dt, keys, cameraYaw, player.mesh.position);
    enemies.forEach((e) => e.update(dt, player, allies, enemies, squadOrder));
    allies.forEach((a) => a.update(dt, player, allies, enemies, squadOrder));
  }

  // Comprobar llegada al punto de misión en el mapa
  if (missionPhase === 'TRAVEL') {
    const distToGoal = player.mesh.position.distanceTo(m.pos);
    document.getElementById('compass-dir').textContent = `OBJETIVO • ${Math.round(distToGoal)}m`;
    if (distToGoal < 36) {
      startMissionBattle(m);
    }
  }

  // Progreso de combate
  if (missionPhase === 'COMBAT') {
    const alive = enemies.filter((e) => e.hp > 0).length;
    if (m.survivalTime) {
      survivalTimer -= dt;
      document.getElementById('compass-dir').textContent = `SOBREVIVE • ${Math.max(0, Math.ceil(survivalTimer))}s`;
      if (survivalTimer <= 0) finishMission(m);
    } else {
      document.getElementById('compass-dir').textContent = `ENEMIGOS RESTANTES: ${alive}`;
      if (alive === 0) finishMission(m);
    }
  }

  // Cámara en tercera persona con sacudida y zoom cinemático
  const camDist = missionPhase === 'INTRO' || missionPhase === 'OUTRO' ? 5.5 : horse.mounted ? 9.5 : 7.5;
  const shakeVec = new THREE.Vector3((Math.random() - 0.5) * player.shake, (Math.random() - 0.5) * player.shake, 0);
  const desiredCam = new THREE.Vector3(
    player.mesh.position.x + Math.sin(cameraYaw) * Math.cos(cameraPitch) * camDist,
    player.mesh.position.y + 2.4 + Math.sin(cameraPitch) * camDist,
    player.mesh.position.z + Math.cos(cameraYaw) * Math.cos(cameraPitch) * camDist
  ).add(shakeVec);

  camera.position.lerp(desiredCam, dt * 10);
  camera.lookAt(player.mesh.position.x, player.mesh.position.y + 1.5, player.mesh.position.z);

  // Actualizar HUD
  document.getElementById('hp-fill').style.width = `${(player.hp / player.maxHp) * 100}%`;
  document.getElementById('hp-txt').textContent = Math.ceil(player.hp);
  document.getElementById('stamina-fill').style.width = `${player.stamina}%`;
  document.getElementById('st-txt').textContent = Math.ceil(player.stamina);
  document.getElementById('rage-fill').style.width = `${player.rage}%`;
  document.getElementById('rg-txt').textContent = `${Math.floor(player.rage)}%`;
  document.getElementById('horse-wrap').style.display = horse.mounted ? 'block' : 'none';
  document.getElementById('horse-fill').style.width = `${horse.stamina}%`;
  document.getElementById('hs-txt').textContent = Math.ceil(horse.stamina);
}

function finishMission(m) {
  missionPhase = 'OUTRO';
  playCutscene(m.outroDialogue, () => {
    const nextIdx = (currentMissionIdx + 1) % MISSIONS.length;
    loadMissionStage(nextIdx);
  });
}

function setupControls() {
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyH') { horse.whistle(player.mesh.position); playSFX(680, 'sine', 0.25); }
    if (e.code === 'KeyG') horse.toggleMount(player.mesh.position);
    if (e.code === 'KeyQ') { player.useCrossbow(enemies); playSFX(420, 'square', 0.08); }
    if (e.code === 'KeyE') { player.useArmCannon(enemies); playSFX(95, 'sawtooth', 0.35); }
    if (e.code === 'KeyR') { player.toggleBerserker(); playSFX(140, 'sawtooth', 0.4); }
    if (e.code === 'ShiftLeft' && !horse.mounted && player.stamina > 15) {
      player.stamina -= 15;
      player.dodgeTimer = 0.28;
    }
    if (e.code === 'KeyF') {
      // Ejecución brutal a enemigo con poca vida
      enemies.forEach((en) => {
        if (en.hp > 0 && en.hp < 45 && player.mesh.position.distanceTo(en.mesh.position) < 3.6) {
          en.takeDamage(999, player.mesh.position, 12);
          player.spawnBlood(en.mesh.position);
          player.rage = Math.min(100, player.rage + 25);
          playSFX(110, 'sawtooth', 0.25);
        }
      });
    }
    if (e.code === 'Digit1') squadOrder = 'FOLLOW';
    if (e.code === 'Digit2') squadOrder = 'CHARGE';
    if (e.code === 'Digit3') squadOrder = 'SHIELD';
  });

  window.addEventListener('keyup', (e) => (keys[e.code] = false));

  renderer.domElement.addEventListener('mousedown', (e) => {
    if (document.pointerLockElement !== renderer.domElement && missionPhase !== 'INTRO' && missionPhase !== 'OUTRO') {
      renderer.domElement.requestPointerLock();
    }
    if (missionPhase !== 'COMBAT' && missionPhase !== 'TRAVEL') return;
    if (e.button === 0) {
      player.triggerAttack(enemies, () => playSFX(160, 'sawtooth', 0.16));
    } else if (e.button === 2) {
      player.blocking = true;
      player.parryTimer = 0.18;
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) player.blocking = false;
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === renderer.domElement) {
      cameraYaw -= e.movementX * 0.0028;
      cameraPitch = THREE.MathUtils.clamp(cameraPitch + e.movementY * 0.0022, 0.05, 1.15);
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
