import * as THREE from 'three';
import { createCharacterRig } from '../assets/assetLoader.js';
import { getTerrainHeight } from '../world/openWorld.js';

export class PlayerController {
  constructor(scene) {
    this.scene = scene;
    this.rig = createCharacterRig('guts', 0x18181b);
    this.mesh = this.rig.root;
    scene.add(this.mesh);

    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 100;
    this.rage = 0;
    this.berserkerActive = false;

    this.comboStep = 0;
    this.attackTimer = 0;
    this.comboWindow = 0;
    this.blocking = false;
    this.parryTimer = 0;
    this.dodgeTimer = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.cdCrossbow = 0;
    this.cdCannon = 0;

    // Estela de corte luminosa (Slash Trail estilo Tears of Metal)
    const trailGeo = new THREE.RingGeometry(1.1, 2.7, 20, 1, 0, Math.PI * 1.15);
    trailGeo.rotateX(-Math.PI / 2);
    this.slashTrail = new THREE.Mesh(
      trailGeo,
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    this.slashTrail.position.y = 1.3;
    this.mesh.add(this.slashTrail);

    // Partículas de sangre / chispas
    this.particles = [];
  }

  triggerAttack(enemies, onHitCallback) {
    if (this.attackTimer > 0.08 || this.stamina < 12) return;
    this.stamina -= 12;
    this.comboStep = (this.comboStep % 4) + 1;
    this.attackTimer = this.berserkerActive ? 0.24 : 0.34;
    this.comboWindow = 0.85;

    // Orientar estela según golpe del combo (1: horizontal, 2: ascendente, 3: torbellino 360, 4: aplastante)
    this.slashTrail.material.color.setHex(this.berserkerActive ? 0xef4444 : 0xf8fafc);
    this.slashTrail.material.opacity = 0.88;
    this.slashTrail.rotation.z = this.comboStep === 2 ? 0.6 : this.comboStep === 4 ? Math.PI / 2 : 0;

    const range = this.comboStep === 3 ? 4.8 : 4.2;
    const baseDmg = [0, 34, 42, 55, 78][this.comboStep] * (this.berserkerActive ? 1.55 : 1.0);
    let hitAny = false;

    enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const dist = this.mesh.position.distanceTo(e.mesh.position);
      if (dist <= range) {
        e.takeDamage(baseDmg, this.mesh.position, this.comboStep === 4 ? 14 : 7);
        this.spawnBlood(e.mesh.position);
        hitAny = true;
      }
    });

    if (hitAny) {
      this.hitstop = this.comboStep === 4 ? 0.075 : 0.035;
      this.shake = this.comboStep === 4 ? 0.55 : 0.22;
      this.rage = Math.min(100, this.rage + 11);
      if (onHitCallback) onHitCallback(this.comboStep);
    }
  }

  useCrossbow(enemies) {
    if (this.cdCrossbow > 0) return;
    this.cdCrossbow = 2.5;
    const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const toE = new THREE.Vector3().subVectors(e.mesh.position, this.mesh.position);
      if (toE.length() < 18 && toE.normalize().dot(forward) > 0.78) {
        e.takeDamage(28, this.mesh.position, 4);
        this.spawnBlood(e.mesh.position);
      }
    });
  }

  useArmCannon(enemies) {
    if (this.cdCannon > 0) return;
    this.cdCannon = 8.0;
    this.shake = 0.85;
    this.hitstop = 0.06;
    const forward = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const toE = new THREE.Vector3().subVectors(e.mesh.position, this.mesh.position);
      if (toE.length() < 11 && toE.normalize().dot(forward) > 0.5) {
        e.takeDamage(120, this.mesh.position, 22);
        this.spawnBlood(e.mesh.position);
      }
    });
  }

  toggleBerserker() {
    if (this.berserkerActive || this.rage < 100) return;
    this.berserkerActive = true;
    document.getElementById('berserk-vignette').classList.add('active');
    if (this.rig.parts.berserkHelm) this.rig.parts.berserkHelm.visible = true;
  }

  spawnBlood(pos) {
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xb91c1c })
      );
      p.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0));
      this.scene.add(p);
      this.particles.push({
        mesh: p,
        vel: new THREE.Vector3((Math.random() - 0.5) * 8, 3 + Math.random() * 5, (Math.random() - 0.5) * 8),
        life: 0.55
      });
    }
  }

  update(dt, keys, cameraYaw, horse) {
    if (this.rig.mixer) this.rig.mixer.update(dt);
    this.cdCrossbow = Math.max(0, this.cdCrossbow - dt);
    this.cdCannon = Math.max(0, this.cdCannon - dt);
    this.parryTimer = Math.max(0, this.parryTimer - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);

    if (this.slashTrail.material.opacity > 0) {
      this.slashTrail.material.opacity = Math.max(0, this.slashTrail.material.opacity - dt * 4.5);
    }

    if (this.berserkerActive) {
      this.rage = Math.max(0, this.rage - 8.5 * dt);
      if (this.rage <= 0) {
        this.berserkerActive = false;
        document.getElementById('berserk-vignette').classList.remove('active');
        if (this.rig.parts.berserkHelm) this.rig.parts.berserkHelm.visible = false;
      }
    }

    // Actualizar partículas de sangre
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    if (horse.mounted) {
      this.mesh.position.copy(horse.mesh.position).add(new THREE.Vector3(0, 0.95, 0));
      this.mesh.rotation.y = horse.mesh.rotation.y;
      return;
    }

    // Movimiento a pie
    let moveX = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    let moveZ = (keys['KeyS'] ? 1 : 0) - (keys['KeyW'] ? 1 : 0);
    const moving = moveX !== 0 || moveZ !== 0;

    if (!this.blocking) {
      this.stamina = Math.min(100, this.stamina + 18 * dt);
    }

    if (moving) {
      const moveAngle = cameraYaw + Math.atan2(moveX, moveZ);
      this.mesh.rotation.y = moveAngle;
      const spd = (this.dodgeTimer > 0 ? 18 : this.berserkerActive ? 12.5 : 8.5);
      this.mesh.position.x += Math.sin(moveAngle) * spd * dt;
      this.mesh.position.z += Math.cos(moveAngle) * spd * dt;
    }

    this.mesh.position.y = getTerrainHeight(this.mesh.position.x, this.mesh.position.z);

    // Animación procedural de extremidades y postura de espada
    if (!this.rig.isGLB) {
      const t = performance.now() * 0.01;
      this.rig.parts.legL.rotation.x = moving ? Math.sin(t) * 0.65 : 0;
      this.rig.parts.legR.rotation.x = moving ? -Math.sin(t) * 0.65 : 0;
      this.rig.parts.cape.rotation.x = 0.16 + (moving ? 0.35 : 0) + Math.sin(t * 0.5) * 0.08;

      if (this.attackTimer > 0) {
        this.attackTimer -= dt;
        this.rig.parts.armR.rotation.x = -1.6 + Math.sin(this.attackTimer * 15) * 1.4;
        if (this.comboStep === 3) this.mesh.rotation.y += dt * 18;
      } else if (this.blocking) {
        this.rig.parts.armR.rotation.x = -1.1;
      } else {
        this.rig.parts.armR.rotation.x = -0.35;
      }
    }
  }
}
