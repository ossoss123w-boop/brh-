import * as THREE from 'three';
import { MISSIONS } from '../data/missions.js';

export function getTerrainHeight(x, z) {
  const n1 = Math.sin(x * 0.008) * Math.cos(z * 0.008) * 6.5;
  const n2 = Math.sin(x * 0.025 + z * 0.02) * 1.8;
  // Aplanar ligeramente cerca de las zonas de misión para combates limpios
  let flatFactor = 1.0;
  for (const m of MISSIONS) {
    const d = Math.hypot(x - m.pos.x, z - m.pos.z);
    if (d < 90) flatFactor = Math.min(flatFactor, Math.max(0.1, d / 90));
  }
  return (n1 + n2) * flatFactor;
}

export function buildOpenWorld(scene) {
  // Terreno 4000x4000 con color por altura y caminos
  const size = 4000;
  const segs = 180;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position;
  const colors = [];
  const cGrass = new THREE.Color(0x2f5d28);
  const cMud = new THREE.Color(0x4a3b2c);
  const cSnow = new THREE.Color(0xdbeafe);
  const cAsh = new THREE.Color(0x3f2323);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    let col = cGrass.clone();
    if (Math.abs(x) < 18) col.lerp(cMud, 0.85); // Camino real central
    if (z < -850 && z > -1100 && x < -350) col.lerp(cSnow, 0.9); // Zona nevada M5
    if (z < -1120 && z > -1360 && Math.abs(x) < 220) col.lerp(cAsh, 0.9); // Eclipse M6
    colors.push(col.r, col.g, col.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const ground = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05 })
  );
  ground.receiveShadow = true;
  scene.add(ground);

  // Bosques instanciados (1.200 árboles con tronco y copa frondosa a 60 FPS)
  const treeCount = 1200;
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 5.5, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 });
  const crownGeo = new THREE.DodecahedronGeometry(3.4, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.8 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let i = 0; i < treeCount * 2 && placed < treeCount; i++) {
    const x = (Math.random() - 0.5) * 3200;
    const z = -Math.random() * 2300 + 200;
    if (Math.abs(x) < 35) continue; // Dejar camino despejado
    if (MISSIONS.some((m) => Math.hypot(x - m.pos.x, z - m.pos.z) < 75)) continue;

    const y = getTerrainHeight(x, z);
    const s = 0.8 + Math.random() * 0.9;
    dummy.position.set(x, y + 2.6 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(x, y + 6.2 * s, z);
    dummy.updateMatrix();
    crowns.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  scene.add(trunks, crowns);

  // Estructuras emblemáticas en cada región de misión (Castillos, Pilares, Hogueras)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });
  MISSIONS.forEach((m) => {
    const y = getTerrainHeight(m.pos.x, m.pos.z);
    // Baliza / Hoguera de punto de misión
    const fireLight = new THREE.PointLight(0xf97316, 18, 45);
    fireLight.position.set(m.pos.x + 10, y + 3, m.pos.z + 10);
    scene.add(fireLight);

    // Torres/Murallas en misiones de fortaleza
    if ([0, 2, 3, 8].includes(m.id)) {
      [-28, 28].forEach((ox) => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 22, 12), stoneMat);
        tower.position.set(m.pos.x + ox, y + 11, m.pos.z - 25);
        tower.castShadow = true;
        tower.receiveShadow = true;
        scene.add(tower);
      });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(56, 14, 4), stoneMat);
      wall.position.set(m.pos.x, y + 7, m.pos.z - 25);
      wall.castShadow = true;
      scene.add(wall);
    }
  });
}
