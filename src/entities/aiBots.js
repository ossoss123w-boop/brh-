import * as THREE from 'three';
import { createCharacterRig } from '../assets/assetLoader.js';
import { getTerrainHeight } from '../world/openWorld.js';

export class CombatBot {
  constructor(scene, options) {
    this.scene = scene;
    this.isAlly = !!options.isAlly;
    this.isBoss = !!options.isBoss;
    this.name = options.name || (this.isAlly ? 'Soldado del Halcón' : 'Soldado Enemigo');
    this.hp = options.hp || 100;
    this.maxHp = this.hp;
    this.speed = options.speed || 5.2;
    this.damage = options.damage || 12;
    this.attackCd = 0;
    this.stunTimer = 0;
    this.knockback = new THREE.Vector3();

    this.rig = createCharacterRig(options.type || 'knight', options.color || (this.isAlly ? 0x991b1b : 0x3f3f46));
    this.mesh = this.rig.root;
    if (options.scale) this.mesh.scale.setScalar(options.scale);
    this.mesh.position.copy(options.pos);
    scene.add(this.mesh);
  }

  takeDamage(amount, sourcePos, pushForce = 6) {
    if (this.hp <= 0) return;
    this.hp -= amount;
    this.stunTimer = 0.25;
    const push = new THREE.Vector3().subVectors(this.mesh.position, sourcePos).setY(0).normalize();
    this.knockback.copy(push).multiplyScalar(pushForce);

    if (this.hp <= 0) {
      this.mesh.rotation.x = -Math.PI / 2;
      this.mesh.position.y += 0.25;
    }
  }

  update(dt, player, allies, enemies, squadOrder) {
    if (this.rig.mixer) this.rig.mixer.update(dt);
    if (this.hp <= 0) return;

    this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.knockback.lengthSq() > 0.05) {
      this.mesh.position.addScaledVector(this.knockback, dt);
      this.knockback.multiplyScalar(0.84);
    }

    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }

    // Selección de objetivo
    let targetPos = null;
    let targetEntity = null;

    if (this.isAlly) {
      if (squadOrder === 'FOLLOW') {
        targetPos = player.mesh.position;
      } else {
        let bestD = 38;
        enemies.forEach((e) => {
          if (e.hp <= 0) return;
          const d = this.mesh.position.distanceTo(e.mesh.position);
          if (d < bestD) { bestD = d; targetEntity = e; targetPos = e.mesh.position; }
        });
        if (!targetPos) targetPos = player.mesh.position;
      }
    } else {
      // Enemigo busca al jugador o aliado cercano
      let bestD = 48;
      const dPlayer = this.mesh.position.distanceTo(player.mesh.position);
      if (dPlayer < bestD) { bestD = dPlayer; targetEntity = player; targetPos = player.mesh.position; }

      allies.forEach((a) => {
        if (a.hp <= 0) return;
        const d = this.mesh.position.distanceTo(a.mesh.position);
        if (d < bestD) { bestD = d; targetEntity = a; targetPos = a.mesh.position; }
      });
    }

    if (!targetPos) return;

    const toTarget = new THREE.Vector3().subVectors(targetPos, this.mesh.position).setY(0);
    const dist = toTarget.length();
    const stopDist = this.isBoss ? 3.1 : 2.3;

    if (dist > stopDist) {
      toTarget.normalize();
      this.mesh.position.addScaledVector(toTarget, this.speed * dt);
      this.mesh.rotation.y = Math.atan2(toTarget.x, toTarget.z);
    } else if (targetEntity && this.attackCd <= 0) {
      this.attackCd = this.isBoss ? 1.25 : 1.65;
      if (targetEntity === player) {
        if (player.dodgeTimer > 0) return; // Esquive con i-frames
        if (player.parryTimer > 0) {
          this.stunTimer = 1.4; // Parry perfecto aturde al enemigo
          player.rage = Math.min(100, player.rage + 18);
          return;
        }
        const dmg = player.blocking ? this.damage * 0.25 : this.damage;
        if (!player.berserkerActive) player.hp = Math.max(0, player.hp - dmg);
        else player.hp = Math.max(1, player.hp - dmg * 0.35);
      } else {
        targetEntity.takeDamage(this.damage, this.mesh.position, 4);
      }
    }

    this.mesh.position.y = getTerrainHeight(this.mesh.position.x, this.mesh.position.z);
  }
}
