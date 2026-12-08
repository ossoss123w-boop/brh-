import * as THREE from 'three';
import { createHorseRig } from '../assets/assetLoader.js';
import { getTerrainHeight } from '../world/openWorld.js';

export class HorseSystem {
  constructor(scene) {
    this.rig = createHorseRig();
    this.mesh = this.rig.root;
    this.mesh.position.set(5, getTerrainHeight(5, 8), 8);
    scene.add(this.mesh);

    this.mounted = false;
    this.whistled = false;
    this.speed = 0;
    this.gait = 0; // 0: parado, 1: paso, 2: trote, 3: galope, 4: galope tendido
    this.stamina = 100;
    this.animTime = 0;
  }

  whistle(playerPos) {
    this.whistled = true;
    const dist = this.mesh.position.distanceTo(playerPos);
    if (dist > 95) {
      // Si está muy lejos, aparece galopando desde la retaguardia como en RDR2
      this.mesh.position.set(playerPos.x - 18, getTerrainHeight(playerPos.x - 18, playerPos.z + 18), playerPos.z + 18);
    }
  }

  toggleMount(playerPos) {
    if (this.mounted) {
      this.mounted = false;
      this.speed = 0;
      this.gait = 0;
      return false;
    }
    if (this.mesh.position.distanceTo(playerPos) < 4.5) {
      this.mounted = true;
      this.whistled = false;
      return true;
    }
    return false;
  }

  update(dt, keys, cameraYaw, playerPos) {
    if (this.rig.mixer) this.rig.mixer.update(dt);

    if (!this.mounted && this.whistled) {
      const toPlayer = new THREE.Vector3().subVectors(playerPos, this.mesh.position);
      toPlayer.y = 0;
      if (toPlayer.length() > 3.5) {
        toPlayer.normalize();
        this.mesh.position.addScaledVector(toPlayer, 15 * dt);
        this.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        this.animateLegs(dt, 14);
      } else {
        this.whistled = false;
      }
    }

    if (this.mounted) {
      const forward = keys['KeyW'] ? 1 : keys['KeyS'] ? -0.5 : 0;
      const turn = (keys['KeyA'] ? 1 : 0) - (keys['KeyD'] ? 1 : 0);

      if (forward > 0) {
        this.gait = keys['ShiftLeft'] && this.stamina > 5 ? 4 : 3;
      } else if (forward < 0) {
        this.gait = 1;
      } else {
        this.gait = 0;
      }

      const targetSpeed = [0, -6, 12, 19, 28][this.gait];
      this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, dt * 4.5);

      if (this.gait === 4) this.stamina = Math.max(0, this.stamina - 16 * dt);
      else this.stamina = Math.min(100, this.stamina + 12 * dt);

      if (Math.abs(this.speed) > 0.5) {
        const targetYaw = cameraYaw + Math.PI + turn * 0.65;
        this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, targetYaw, dt * 4.2);
      }

      const dir = new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
      this.mesh.position.addScaledVector(dir, this.speed * dt);
      this.animateLegs(dt, Math.abs(this.speed));
    }

    const groundY = getTerrainHeight(this.mesh.position.x, this.mesh.position.z);
    this.mesh.position.y = groundY;
  }

  animateLegs(dt, spd) {
    if (this.rig.mixer || !this.rig.legs.length) return;
    if (spd < 0.3) {
      this.rig.legs.forEach((l) => (l.rotation.x = 0));
      return;
    }
    this.animTime += dt * spd * 0.9;
    this.rig.legs[0].rotation.x = Math.sin(this.animTime) * 0.65;
    this.rig.legs[1].rotation.x = -Math.sin(this.animTime) * 0.65;
    this.rig.legs[2].rotation.x = -Math.sin(this.animTime) * 0.65;
    this.rig.legs[3].rotation.x = Math.sin(this.animTime) * 0.65;
  }
}
