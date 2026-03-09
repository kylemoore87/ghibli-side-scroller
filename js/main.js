import * as THREE from 'three';
import { SpaceScene } from './scene.js';
import { Spaceship } from './spaceship.js';
import { CameraController } from './camera.js';
import { BoostEffects } from './boost.js';
import { ParallaxWorld } from './world.js';

class Game {
    constructor() {
        this.spaceScene = null;
        this.spaceship = null;
        this.cameraController = null;
        this.boostEffects = null;
        this.world = null;
        
        this.clock = new THREE.Clock();
        this.time = 0;
        
        this.init();
    }
    
    init() {
        this.spaceScene = new SpaceScene();
        
        this.world = new ParallaxWorld(this.spaceScene.scene);
        
        this.spaceship = new Spaceship(this.spaceScene.scene);
        
        this.cameraController = new CameraController(
            this.spaceScene.camera,
            this.spaceship
        );
        
        this.boostEffects = new BoostEffects(this.spaceScene.scene, this.spaceship);
        
        this.animate();
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = Math.min(this.clock.getDelta(), 0.1);
        this.time += deltaTime;
        
        const playerZ = this.spaceship.getBaseZ();
        const boostAmount = this.spaceship.getBoostSpeed();
        
        this.spaceScene.update(deltaTime, boostAmount, playerZ);
        this.spaceship.update(deltaTime, this.time);
        this.cameraController.update(deltaTime);
        
        this.world.update(deltaTime, playerZ, boostAmount);
        
        this.boostEffects.update(deltaTime, boostAmount, this.spaceship.getPosition());
        
        this.spaceScene.render();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
