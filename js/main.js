import * as THREE from 'three';
import { SpaceScene } from './scene.js';
import { Spaceship } from './spaceship.js';
import { CameraController } from './camera.js';
import { AsteroidManager } from './asteroids.js';
import { LaserManager } from './lasers.js';
import { ExplosionManager } from './explosions.js';
import { BoostEffects } from './boost.js';
import { ParallaxWorld } from './world.js';

class Game {
    constructor() {
        this.spaceScene = null;
        this.spaceship = null;
        this.cameraController = null;
        this.asteroidManager = null;
        this.laserManager = null;
        this.explosionManager = null;
        this.boostEffects = null;
        this.world = null;
        
        this.score = 0;
        this.scoreElement = document.getElementById('score-value');
        
        this.clock = new THREE.Clock();
        this.time = 0;
        
        this.shootHeld = false;
        this.shootCooldown = 0;
        this.shootRate = 0.1;
        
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
        
        this.asteroidManager = new AsteroidManager(this.spaceScene.scene);
        this.laserManager = new LaserManager(this.spaceScene.scene);
        this.explosionManager = new ExplosionManager(this.spaceScene.scene);
        this.boostEffects = new BoostEffects(this.spaceScene.scene, this.spaceship);
        
        // Asteroids disabled for now
        // for (let i = 0; i < 10; i++) {
        //     const asteroid = this.asteroidManager.createAsteroid(this.spaceship.getBaseZ());
        //     asteroid.position.z = this.spaceship.getBaseZ() - 30 - i * 15;
        // }
        
        this.animate();
    }
    
    updateScore(points) {
        this.score += points;
        this.scoreElement.textContent = this.score;
        
        this.scoreElement.classList.remove('score-pop');
        void this.scoreElement.offsetWidth;
        this.scoreElement.classList.add('score-pop');
    }
    
    handleShooting(deltaTime) {
        if (this.spaceship.isShooting()) {
            if (!this.shootHeld || this.shootCooldown <= 0) {
                const shootPos = this.spaceship.getForwardPosition();
                this.laserManager.shoot(shootPos, this.spaceship.getBaseZ());
                this.shootCooldown = this.shootRate;
            }
            this.shootHeld = true;
        } else {
            this.shootHeld = false;
        }
        
        if (this.shootCooldown > 0) {
            this.shootCooldown -= deltaTime;
        }
    }
    
    handleCollisions(hits) {
        hits.forEach(hit => {
            const result = this.asteroidManager.destroyAsteroid(hit.asteroid);
            
            if (result) {
                this.explosionManager.createExplosion(result.position, result.size);
                this.updateScore(result.points);
                
                this.cameraController.shake(Math.min(0.4, result.size * 0.08));
                
                setTimeout(() => {
                    const index = this.asteroidManager.asteroids.indexOf(hit.asteroid);
                    if (index > -1) {
                        this.asteroidManager.removeAsteroid(index);
                    }
                }, 50);
            }
        });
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
        
        // this.asteroidManager.update(deltaTime, playerZ);
        
        this.handleShooting(deltaTime);
        
        const activeAsteroids = this.asteroidManager.getActiveAsteroids();
        const hits = this.laserManager.update(deltaTime, activeAsteroids);
        
        this.handleCollisions(hits);
        
        this.explosionManager.update(deltaTime, this.time);
        
        this.boostEffects.update(deltaTime, boostAmount, this.spaceship.getPosition());
        
        this.spaceScene.render();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
