import * as THREE from 'three';
import { randomRange } from './utils.js';

export class ExplosionManager {
    constructor(scene) {
        this.scene = scene;
        this.explosions = [];
        
        this.particleColors = [
            0xffdd66,
            0xffaa44,
            0xff8833,
            0xffcc88,
            0xffee99
        ];
        
        this.debrisColors = [
            0x5a4a3a,
            0x6b5b4b,
            0x4a3a2a
        ];
    }
    
    createExplosion(position, size) {
        const explosion = {
            particles: [],
            debris: [],
            flash: null,
            ring: null,
            age: 0,
            maxAge: 1.2,
            position: position.clone()
        };
        
        explosion.flash = this.createFlash(position, size);
        
        const particleCount = Math.floor(12 + size * 4);
        for (let i = 0; i < particleCount; i++) {
            const particle = this.createParticle(position, size);
            explosion.particles.push(particle);
            this.scene.add(particle);
        }
        
        const debrisCount = Math.floor(6 + size * 2);
        for (let i = 0; i < debrisCount; i++) {
            const debris = this.createDebris(position, size);
            explosion.debris.push(debris);
            this.scene.add(debris);
        }
        
        explosion.ring = this.createRing(position, size);
        
        this.explosions.push(explosion);
        
        return explosion;
    }
    
    createFlash(position, size) {
        const flashGeometry = new THREE.SphereGeometry(size * 1.5, 16, 16);
        const flashMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffcc,
            transparent: true,
            opacity: 0.9
        });
        
        const flash = new THREE.Mesh(flashGeometry, flashMaterial);
        flash.position.copy(position);
        
        const light = new THREE.PointLight(0xffaa44, 3, size * 10);
        light.position.copy(position);
        flash.userData.light = light;
        
        this.scene.add(flash);
        this.scene.add(light);
        
        return flash;
    }
    
    createParticle(position, size) {
        const particleSize = randomRange(0.1, 0.3) * (size / 2);
        const geometry = new THREE.SphereGeometry(particleSize, 6, 6);
        
        const color = this.particleColors[Math.floor(Math.random() * this.particleColors.length)];
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 1
        });
        
        const particle = new THREE.Mesh(geometry, material);
        particle.position.copy(position);
        
        const speed = randomRange(8, 20) * (size / 2);
        const theta = randomRange(0, Math.PI * 2);
        const phi = randomRange(0, Math.PI);
        
        particle.userData = {
            velocity: new THREE.Vector3(
                speed * Math.sin(phi) * Math.cos(theta),
                speed * Math.sin(phi) * Math.sin(theta),
                speed * Math.cos(phi)
            ),
            drag: 0.96
        };
        
        return particle;
    }
    
    createDebris(position, size) {
        const debrisSize = randomRange(0.1, 0.25) * size;
        const geometry = new THREE.IcosahedronGeometry(debrisSize, 0);
        
        const positions = geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i);
            const y = positions.getY(i);
            const z = positions.getZ(i);
            const noise = randomRange(0.8, 1.2);
            positions.setX(i, x * noise);
            positions.setY(i, y * noise);
            positions.setZ(i, z * noise);
        }
        geometry.computeVertexNormals();
        
        const color = this.debrisColors[Math.floor(Math.random() * this.debrisColors.length)];
        const material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.9,
            metalness: 0.1,
            flatShading: true,
            transparent: true,
            opacity: 1
        });
        
        const debris = new THREE.Mesh(geometry, material);
        debris.position.copy(position);
        debris.castShadow = true;
        
        const speed = randomRange(5, 12) * (size / 2);
        const theta = randomRange(0, Math.PI * 2);
        const phi = randomRange(0, Math.PI);
        
        debris.userData = {
            velocity: new THREE.Vector3(
                speed * Math.sin(phi) * Math.cos(theta),
                speed * Math.sin(phi) * Math.sin(theta),
                speed * Math.cos(phi)
            ),
            rotationSpeed: new THREE.Vector3(
                randomRange(-0.2, 0.2),
                randomRange(-0.2, 0.2),
                randomRange(-0.2, 0.2)
            ),
            drag: 0.97
        };
        
        return debris;
    }
    
    createRing(position, size) {
        const ringGeometry = new THREE.RingGeometry(size * 0.5, size * 0.8, 24);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0xffdd88,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.position.copy(position);
        ring.rotation.x = randomRange(-0.3, 0.3);
        ring.rotation.y = randomRange(-0.3, 0.3);
        
        ring.userData = {
            expandSpeed: 15 * (size / 2)
        };
        
        this.scene.add(ring);
        
        return ring;
    }
    
    update(deltaTime, time) {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            explosion.age += deltaTime;
            
            const lifeRatio = explosion.age / explosion.maxAge;
            
            if (explosion.flash) {
                const flashScale = 1 + lifeRatio * 2;
                explosion.flash.scale.setScalar(flashScale);
                explosion.flash.material.opacity = Math.max(0, 0.9 * (1 - lifeRatio * 2));
                
                if (explosion.flash.userData.light) {
                    explosion.flash.userData.light.intensity = Math.max(0, 3 * (1 - lifeRatio * 2));
                }
            }
            
            explosion.particles.forEach(particle => {
                particle.position.add(
                    particle.userData.velocity.clone().multiplyScalar(deltaTime)
                );
                particle.userData.velocity.multiplyScalar(particle.userData.drag);
                
                const scale = Math.max(0, 1 - lifeRatio);
                particle.scale.setScalar(scale);
                particle.material.opacity = scale;
            });
            
            explosion.debris.forEach(debris => {
                debris.position.add(
                    debris.userData.velocity.clone().multiplyScalar(deltaTime)
                );
                debris.userData.velocity.multiplyScalar(debris.userData.drag);
                debris.userData.velocity.y -= 2 * deltaTime;
                
                debris.rotation.x += debris.userData.rotationSpeed.x;
                debris.rotation.y += debris.userData.rotationSpeed.y;
                debris.rotation.z += debris.userData.rotationSpeed.z;
                
                debris.material.opacity = Math.max(0, 1 - lifeRatio);
            });
            
            if (explosion.ring) {
                const ringScale = 1 + explosion.age * explosion.ring.userData.expandSpeed;
                explosion.ring.scale.setScalar(ringScale);
                explosion.ring.material.opacity = Math.max(0, 0.7 * (1 - lifeRatio));
            }
            
            if (explosion.age >= explosion.maxAge) {
                this.removeExplosion(i);
            }
        }
    }
    
    removeExplosion(index) {
        const explosion = this.explosions[index];
        
        if (explosion.flash) {
            if (explosion.flash.userData.light) {
                this.scene.remove(explosion.flash.userData.light);
            }
            this.scene.remove(explosion.flash);
            explosion.flash.geometry.dispose();
            explosion.flash.material.dispose();
        }
        
        explosion.particles.forEach(particle => {
            this.scene.remove(particle);
            particle.geometry.dispose();
            particle.material.dispose();
        });
        
        explosion.debris.forEach(debris => {
            this.scene.remove(debris);
            debris.geometry.dispose();
            debris.material.dispose();
        });
        
        if (explosion.ring) {
            this.scene.remove(explosion.ring);
            explosion.ring.geometry.dispose();
            explosion.ring.material.dispose();
        }
        
        this.explosions.splice(index, 1);
    }
    
    clearAll() {
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            this.removeExplosion(i);
        }
    }
}
