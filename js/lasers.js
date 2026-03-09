import * as THREE from 'three';
import { distance3D } from './utils.js';

export class LaserManager {
    constructor(scene) {
        this.scene = scene;
        this.lasers = [];
        this.laserSpeed = 120;
        this.maxDistance = 200;
        this.cooldown = 0;
        this.cooldownTime = 0.12;
    }
    
    shoot(position, shipZ) {
        if (this.cooldown > 0) return null;
        
        const laserGroup = new THREE.Group();
        
        const laserMaterial = new THREE.MeshBasicMaterial({
            color: 0xffcc44,
            transparent: true,
            opacity: 1
        });
        
        const laserGeometry = new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6);
        const laser = new THREE.Mesh(laserGeometry, laserMaterial);
        laser.rotation.x = Math.PI / 2;
        laserGroup.add(laser);
        
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xffaa22,
            transparent: true,
            opacity: 0.4
        });
        const glowGeometry = new THREE.CylinderGeometry(0.12, 0.12, 1.8, 6);
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        glow.rotation.x = Math.PI / 2;
        laserGroup.add(glow);
        
        const light = new THREE.PointLight(0xffaa44, 0.5, 4);
        laserGroup.add(light);
        
        laserGroup.position.copy(position);
        
        laserGroup.userData = {
            startZ: position.z,
            active: true
        };
        
        this.scene.add(laserGroup);
        this.lasers.push(laserGroup);
        
        this.cooldown = this.cooldownTime;
        
        return laserGroup;
    }
    
    update(deltaTime, asteroids) {
        if (this.cooldown > 0) {
            this.cooldown -= deltaTime;
        }
        
        const hits = [];
        
        for (let i = this.lasers.length - 1; i >= 0; i--) {
            const laser = this.lasers[i];
            
            if (!laser.userData.active) {
                this.removeLaser(i);
                continue;
            }
            
            laser.position.z -= this.laserSpeed * deltaTime;
            
            const distanceTraveled = Math.abs(laser.position.z - laser.userData.startZ);
            if (distanceTraveled > this.maxDistance) {
                this.removeLaser(i);
                continue;
            }
            
            for (const asteroid of asteroids) {
                if (!asteroid.userData.active) continue;
                
                const distance = distance3D(laser.position, asteroid.position);
                const hitRadius = asteroid.userData.size * 1.3;
                
                if (distance < hitRadius) {
                    hits.push({
                        laser: laser,
                        asteroid: asteroid,
                        laserIndex: i
                    });
                    laser.userData.active = false;
                    break;
                }
            }
        }
        
        return hits;
    }
    
    removeLaser(index) {
        const laser = this.lasers[index];
        this.scene.remove(laser);
        
        laser.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
        
        this.lasers.splice(index, 1);
    }
    
    clearAll() {
        for (let i = this.lasers.length - 1; i >= 0; i--) {
            this.removeLaser(i);
        }
    }
}
