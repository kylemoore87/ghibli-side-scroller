import * as THREE from 'three';
import { randomRange, randomInt } from './utils.js';

export class AsteroidManager {
    constructor(scene) {
        this.scene = scene;
        this.asteroids = [];
        this.maxAsteroids = 25;
        this.spawnDistance = 180;
        this.despawnDistance = 40;
        this.spawnTimer = 0;
        this.spawnInterval = 0.4;
        
        this.playerZ = 0;
        
        this.rockColors = [
            0x7a6a5a,
            0x8a7a6a,
            0x6a5a4a,
            0x9a8a7a,
            0x8b7b6b,
            0x6b5b4b
        ];
        
        this.mossColors = [
            0x5a8a4a,
            0x4a7a3a,
            0x6a9a5a,
            0x3a6a2a
        ];
    }
    
    createAsteroid(playerZ) {
        const sizeCategory = randomInt(0, 4);
        let size, speed, points;
        
        switch(sizeCategory) {
            case 0:
                size = randomRange(0.4, 0.8);
                speed = randomRange(0, 3);
                points = 1;
                break;
            case 1:
                size = randomRange(0.8, 1.5);
                speed = randomRange(0, 2);
                points = 1;
                break;
            case 2:
                size = randomRange(1.5, 2.5);
                speed = randomRange(0, 1.5);
                points = 2;
                break;
            case 3:
                size = randomRange(2.5, 4);
                speed = randomRange(0, 1);
                points = 3;
                break;
            case 4:
                size = randomRange(4, 6);
                speed = randomRange(0, 0.5);
                points = 5;
                break;
        }
        
        const asteroid = this.createGhibliRock(size);
        
        asteroid.position.x = randomRange(-30, 30);
        asteroid.position.y = randomRange(-15, 20);
        asteroid.position.z = playerZ - this.spawnDistance;
        
        asteroid.rotation.x = randomRange(0, Math.PI * 2);
        asteroid.rotation.y = randomRange(0, Math.PI * 2);
        asteroid.rotation.z = randomRange(0, Math.PI * 2);
        
        asteroid.userData = {
            speed: speed,
            rotationSpeed: {
                x: randomRange(-0.015, 0.015),
                y: randomRange(-0.015, 0.015),
                z: randomRange(-0.01, 0.01)
            },
            size: size,
            points: points,
            active: true
        };
        
        this.scene.add(asteroid);
        this.asteroids.push(asteroid);
        
        return asteroid;
    }
    
    createGhibliRock(size) {
        const group = new THREE.Group();
        
        const detail = size > 2 ? 2 : 1;
        const geometry = new THREE.IcosahedronGeometry(size, detail);
        
        const positions = geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i);
            const y = positions.getY(i);
            const z = positions.getZ(i);
            
            const len = Math.sqrt(x*x + y*y + z*z);
            const nx = x/len, ny = y/len, nz = z/len;
            
            const noise = 
                Math.sin(nx * 3.5 + ny * 2.5) * 0.12 +
                Math.sin(nz * 4 + nx * 1.5) * 0.08 +
                Math.sin(ny * 5 + nz * 3) * 0.06;
            
            let factor = 1 + noise;
            
            factor *= 0.95 + Math.abs(ny) * 0.1;
            
            positions.setX(i, x * factor);
            positions.setY(i, y * factor * 0.85);
            positions.setZ(i, z * factor);
        }
        geometry.computeVertexNormals();
        
        const color = this.rockColors[randomInt(0, this.rockColors.length - 1)];
        const material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.88,
            metalness: 0.05,
            flatShading: true
        });
        
        const rock = new THREE.Mesh(geometry, material);
        rock.castShadow = true;
        rock.receiveShadow = true;
        group.add(rock);
        
        if (size > 1.2 && Math.random() > 0.3) {
            this.addMoss(group, size);
        }
        
        if (size > 2 && Math.random() > 0.6) {
            this.addSmallPlants(group, size);
        }
        
        if (Math.random() > 0.7) {
            this.addSmallRocks(group, size);
        }
        
        return group;
    }
    
    addMoss(group, size) {
        const mossCount = randomInt(3, 7);
        
        for (let i = 0; i < mossCount; i++) {
            const mossSize = size * randomRange(0.15, 0.35);
            const geometry = new THREE.SphereGeometry(mossSize, 6, 5);
            
            const positions = geometry.attributes.position;
            for (let j = 0; j < positions.count; j++) {
                const y = positions.getY(j);
                positions.setY(j, y * 0.5);
                positions.setX(j, positions.getX(j) * randomRange(0.8, 1.2));
                positions.setZ(j, positions.getZ(j) * randomRange(0.8, 1.2));
            }
            geometry.computeVertexNormals();
            
            const material = new THREE.MeshStandardMaterial({
                color: this.mossColors[randomInt(0, this.mossColors.length - 1)],
                roughness: 1,
                metalness: 0,
                flatShading: true
            });
            
            const moss = new THREE.Mesh(geometry, material);
            
            const theta = randomRange(0, Math.PI * 2);
            const phi = randomRange(0.2, Math.PI * 0.6);
            const radius = size * 0.85;
            
            moss.position.x = radius * Math.sin(phi) * Math.cos(theta);
            moss.position.y = radius * Math.cos(phi);
            moss.position.z = radius * Math.sin(phi) * Math.sin(theta);
            
            moss.lookAt(moss.position.clone().multiplyScalar(2));
            moss.castShadow = true;
            
            group.add(moss);
        }
    }
    
    addSmallPlants(group, size) {
        const plantCount = randomInt(1, 4);
        const plantColors = [0x5a8a4a, 0x7a6a8a, 0x8a5a7a, 0x4a7a5a];
        
        for (let i = 0; i < plantCount; i++) {
            const plantSize = size * randomRange(0.1, 0.25);
            const geometry = new THREE.ConeGeometry(plantSize * 0.4, plantSize, 5);
            const material = new THREE.MeshStandardMaterial({
                color: plantColors[randomInt(0, plantColors.length - 1)],
                roughness: 0.9,
                metalness: 0
            });
            
            const plant = new THREE.Mesh(geometry, material);
            
            const theta = randomRange(0, Math.PI * 2);
            const radius = size * 0.8;
            
            plant.position.x = Math.cos(theta) * radius * 0.5;
            plant.position.y = size * 0.7;
            plant.position.z = Math.sin(theta) * radius * 0.5;
            
            plant.rotation.x = randomRange(-0.2, 0.2);
            plant.rotation.z = randomRange(-0.2, 0.2);
            plant.castShadow = true;
            
            group.add(plant);
        }
    }
    
    addSmallRocks(group, size) {
        const rockCount = randomInt(1, 3);
        
        for (let i = 0; i < rockCount; i++) {
            const rockSize = size * randomRange(0.15, 0.3);
            const geometry = new THREE.IcosahedronGeometry(rockSize, 1);
            
            const positions = geometry.attributes.position;
            for (let j = 0; j < positions.count; j++) {
                const x = positions.getX(j);
                const y = positions.getY(j);
                const z = positions.getZ(j);
                const noise = randomRange(0.85, 1.15);
                positions.setX(j, x * noise);
                positions.setY(j, y * noise * 0.8);
                positions.setZ(j, z * noise);
            }
            geometry.computeVertexNormals();
            
            const material = new THREE.MeshStandardMaterial({
                color: this.rockColors[randomInt(0, this.rockColors.length - 1)],
                roughness: 0.9,
                metalness: 0.05,
                flatShading: true
            });
            
            const rock = new THREE.Mesh(geometry, material);
            
            const theta = randomRange(0, Math.PI * 2);
            const phi = randomRange(0, Math.PI);
            const radius = size * 1.1;
            
            rock.position.x = radius * Math.sin(phi) * Math.cos(theta);
            rock.position.y = radius * Math.sin(phi) * Math.sin(theta) * 0.5;
            rock.position.z = radius * Math.cos(phi);
            
            rock.castShadow = true;
            group.add(rock);
        }
    }
    
    update(deltaTime, playerZ) {
        this.playerZ = playerZ;
        this.spawnTimer += deltaTime;
        
        if (this.spawnTimer >= this.spawnInterval && this.asteroids.length < this.maxAsteroids) {
            this.createAsteroid(playerZ);
            this.spawnTimer = 0;
            this.spawnInterval = randomRange(0.3, 0.7);
        }
        
        for (let i = this.asteroids.length - 1; i >= 0; i--) {
            const asteroid = this.asteroids[i];
            
            if (!asteroid.userData.active) continue;
            
            asteroid.position.z += asteroid.userData.speed * deltaTime;
            
            asteroid.rotation.x += asteroid.userData.rotationSpeed.x;
            asteroid.rotation.y += asteroid.userData.rotationSpeed.y;
            asteroid.rotation.z += asteroid.userData.rotationSpeed.z;
            
            if (asteroid.position.z > playerZ + this.despawnDistance) {
                this.removeAsteroid(i);
            }
        }
    }
    
    removeAsteroid(index) {
        const asteroid = this.asteroids[index];
        this.scene.remove(asteroid);
        
        asteroid.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
        
        this.asteroids.splice(index, 1);
    }
    
    destroyAsteroid(asteroid) {
        const index = this.asteroids.indexOf(asteroid);
        if (index > -1) {
            asteroid.userData.active = false;
            return {
                position: asteroid.position.clone(),
                size: asteroid.userData.size,
                points: asteroid.userData.points
            };
        }
        return null;
    }
    
    getActiveAsteroids() {
        return this.asteroids.filter(a => a.userData.active);
    }
}
