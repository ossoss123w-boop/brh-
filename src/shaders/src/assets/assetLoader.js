import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const glbCache = {};

export async function preloadModels() {
  const files = ['guts', 'horse', 'knight', 'boss'];
  await Promise.all(
    files.map(
      (name) =>
        new Promise((resolve) => {
          loader.load(
            `/models/${name}.glb`,
            (gltf) => {
              glbCache[name] = gltf;
              resolve();
            },
            undefined,
            () => resolve() // Si no existe aún en /public/models/, usa malla articulada detallada
          );
        })
    )
  );
}

export function createCharacterRig(type = 'guts', colorHex = 0x18181b) {
  // Si el usuario subió el archivo .glb real, clona su esqueleto y animaciones
  if (glbCache[type]) {
    const gltf = glbCache[type];
    const model = SkeletonUtils.clone(gltf.scene);
    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
    const actions = {};
    if (mixer) {
      gltf.animations.forEach((clip) => {
        actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
      });
    }
    return { root: model, mixer, actions, isGLB: true, parts: {} };
  }

  // Fallback articulado detallado (no bloques planos)
  const root = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.78, roughness: 0.32 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd6a584, roughness: 0.65 });
  const capeMat = new THREE.MeshStandardMaterial({ color: type === 'griffith' ? 0xf8fafc : type === 'casca' ? 0xb91c1c : 0x111113, roughness: 0.9, side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.92, roughness: 0.18 });

  // Torso esculpido
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.65, 8, 16), armorMat);
  torso.position.y = 1.25;
  torso.castShadow = true;
  root.add(torso);

  // Hombreras escalonadas
  [-0.4, 0.4].forEach((x) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), armorMat);
    pauldron.position.set(x, 1.56, 0);
    pauldron.castShadow = true;
    root.add(pauldron);
  });

  // Cabeza + Pelo
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), skinMat);
  head.position.y = 1.85;
  head.castShadow = true;
  root.add(head);

  const hairColor = type === 'griffith' ? 0xf1f5f9 : type === 'serpico' ? 0xd4b483 : 0x09090b;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 }));
  hair.position.set(0, 1.88, -0.02);
  root.add(hair);

  // Yelmo Berserker oculto hasta activar R
  const berserkHelm = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.42, 6), new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.9, roughness: 0.2 }));
  berserkHelm.rotation.x = Math.PI * 0.35;
  berserkHelm.position.set(0, 1.92, 0.05);
  berserkHelm.visible = false;
  root.add(berserkHelm);

  // Capa física
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.35, 6, 10), capeMat);
  cape.position.set(0, 1.0, -0.26);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  root.add(cape);

  // Brazos y Piernas articulados
  const armR = new THREE.Group();
  armR.position.set(0.42, 1.5, 0);
  const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 10), armorMat);
  armRMesh.position.y = -0.25;
  armR.add(armRMesh);
  root.add(armR);

  const armL = new THREE.Group();
  armL.position.set(-0.42, 1.5, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 10), type === 'guts' ? steelMat : armorMat);
  armLMesh.position.y = -0.25;
  armL.add(armLMesh);
  root.add(armL);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.65, 6, 10), armorMat);
  legL.position.set(-0.18, 0.48, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.65, 6, 10), armorMat);
  legR.position.set(0.18, 0.48, 0);
  root.add(legL, legR);

  // Espada Matadragones (o arma correspondiente)
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.52, 0.08);
  armR.add(weaponPivot);

  if (type === 'guts') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x3f2e21 }));
    hilt.rotation.x = Math.PI / 2;
    hilt.position.z = 0.18;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 2.35), new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.9, roughness: 0.25 }));
    blade.position.z = 1.45;
    blade.castShadow = true;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.015, 2.32), steelMat);
    edge.position.z = 1.45;
    weaponPivot.add(hilt, blade, edge);
  } else {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 1.35), steelMat);
    blade.position.z = 0.75;
    weaponPivot.add(blade);
  }

  return {
    root,
    mixer: null,
    actions: {},
    isGLB: false,
    parts: { torso, head, cape, armR, armL, legL, legR, weaponPivot, berserkHelm }
  };
}

export function createHorseRig() {
  if (glbCache.horse) {
    const gltf = glbCache.horse;
    const model = SkeletonUtils.clone(gltf.scene);
    model.scale.setScalar(0.014);
    model.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    const mixer = gltf.animations?.length ? new THREE.AnimationMixer(model) : null;
    if (mixer) mixer.clipAction(gltf.animations[0]).play();
    return { root: model, mixer, legs: [] };
  }

  const root = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45, metalness: 0.15 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.25, 10, 16), coat);
  body.rotation.x = Math.PI / 2;
  body.position.y = 1.25;
  body.castShadow = true;

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.7, 8, 12), coat);
  neck.position.set(0, 1.75, 0.72);
  neck.rotation.x = -0.45;

  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.45, 8, 12), coat);
  head.position.set(0, 2.05, 1.02);
  head.rotation.x = 0.65;

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.75), leather);
  saddle.position.set(0, 1.66, -0.05);

  root.add(body, neck, head, saddle);

  const legOffsets = [[-0.28, 0.62], [0.28, 0.62], [-0.28, -0.62], [0.28, -0.62]];
  const legs = legOffsets.map(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.1, 8), coat);
    leg.position.set(x, 0.55, z);
    leg.castShadow = true;
    root.add(leg);
    return leg;
  });

  return { root, mixer: null, legs };
}
