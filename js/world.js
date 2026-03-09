import * as THREE from 'three';
import { randomRange, randomInt } from './utils.js';

export class ParallaxWorld {
    constructor(scene) {
        this.scene = scene;
        this.playerZ = 0;
        this.time = 0;
        this.groundY = -6;
        
        this.init();
    }
    
    init() {
        this.createGround();
    }
    
    createGround() {
        // Simple ground plane
        const geometry = new THREE.PlaneGeometry(100, 2000);
        const material = new THREE.MeshBasicMaterial({ color: 0x7cb342 });
        
        this.ground = new THREE.Mesh(geometry, material);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.position.y = this.groundY;
        this.scene.add(this.ground);
    }
    
    update(deltaTime, playerZ, boostAmount) {
        this.playerZ = playerZ;
        this.time += deltaTime;
        
        if (this.ground) {
            this.ground.position.z = playerZ;
        }
    }
    
    getGroundY() {
        return this.groundY;
    }
}
