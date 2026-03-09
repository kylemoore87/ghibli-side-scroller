import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lerp, clamp } from './utils.js';

export class Spaceship {
    constructor(scene) {
        this.scene = scene;
        this.ship = new THREE.Group();
        this.model = null;
        this.mixer = null;
        this.engineGlows = [];
        
        this.position = new THREE.Vector3(0, 0, 0);
        this.targetPosition = new THREE.Vector3(0, 0, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        
        this.moveSpeed = 0.4;
        this.maxOffset = { x: 25, yMin: -8, yMax: 6 };
        this.smoothing = 0.08;
        
        this.tilt = { x: 0, z: 0 };
        this.targetTilt = { x: 0, z: 0 };
        
        // Counter-steer banking system
        this.bankAngle = 0;
        this.bankVelocity = 0;
        this.turnInput = 0;
        this.prevTurnInput = 0;
        
        this.isBoosting = false;
        this.boostSpeed = 0;
        this.maxBoostSpeed = 2;
        this.boostAcceleration = 3;
        this.boostDeceleration = 1.5;
        
        this.baseZ = 0;
        this.forwardSpeed = 30;
        
        this.modelLoaded = false;
        
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false,
            shoot: false,
            boost: false
        };
        
        this.loadModel();
        this.setupControls();
        
        this.scene.add(this.ship);
    }
    
    loadModel() {
        const loader = new GLTFLoader();
        
        loader.load(
            'models/rocket-bike.glb',
            (gltf) => {
                this.model = gltf.scene;
                
                // Adjust scale - you may need to tweak this based on the model size
                this.model.scale.set(2, 2, 2);
                
                // Rotate to face forward (adjust as needed based on model orientation)
                this.model.rotation.y = -Math.PI / 2;
                
                // Convert all materials to flat/unlit using MeshBasicMaterial
                this.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = false;
                        child.receiveShadow = false;
                        
                        // Convert to unlit material preserving the texture
                        if (child.material) {
                            const oldMaterial = child.material;
                            const newMaterial = new THREE.MeshBasicMaterial({
                                map: oldMaterial.map || null,
                                color: oldMaterial.map ? 0xffffff : oldMaterial.color,
                                transparent: oldMaterial.transparent || false,
                                opacity: oldMaterial.opacity || 1,
                                side: oldMaterial.side || THREE.FrontSide
                            });
                            child.material = newMaterial;
                        }
                    }
                });
                
                this.ship.add(this.model);
                
                // Set up animations if the model has any
                if (gltf.animations && gltf.animations.length > 0) {
                    this.mixer = new THREE.AnimationMixer(this.model);
                    gltf.animations.forEach((clip) => {
                        const action = this.mixer.clipAction(clip);
                        action.play();
                    });
                }
                
                // Add engine glow effects behind the bike
                this.createEngineEffects();
                
                this.modelLoaded = true;
                console.log('Rocket bike model loaded successfully!');
            },
            (progress) => {
                const percent = (progress.loaded / progress.total * 100).toFixed(0);
                console.log(`Loading model: ${percent}%`);
            },
            (error) => {
                console.error('Error loading model:', error);
                // Fallback to simple placeholder if model fails to load
                this.createFallbackShip();
            }
        );
    }
    
    createEngineEffects() {
        // Add glowing engine effect behind the bike
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xff6622,
            transparent: true,
            opacity: 0.7
        });
        
        const glowGeometry = new THREE.SphereGeometry(0.15, 8, 8);
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        glow.position.set(0, 0.3, 1.2);
        this.ship.add(glow);
        
        const engineLight = new THREE.PointLight(0xff8833, 1, 8);
        engineLight.position.set(0, 0.3, 1.5);
        this.ship.add(engineLight);
        
        this.engineGlows.push({ glow, light: engineLight });
    }
    
    createFallbackShip() {
        // Simple placeholder if GLB fails to load
        const geometry = new THREE.ConeGeometry(0.5, 2, 8);
        const material = new THREE.MeshStandardMaterial({ color: 0x4488ff });
        const cone = new THREE.Mesh(geometry, material);
        cone.rotation.x = Math.PI / 2;
        this.ship.add(cone);
        this.modelLoaded = true;
    }
    
    setupControls() {
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }
    
    onKeyDown(e) {
        switch(e.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.keys.up = true;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.keys.down = true;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.keys.left = true;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.keys.right = true;
                break;
            case 'Space':
                this.keys.shoot = true;
                e.preventDefault();
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.keys.boost = true;
                e.preventDefault();
                break;
        }
    }
    
    onKeyUp(e) {
        switch(e.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.keys.up = false;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.keys.down = false;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.keys.left = false;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.keys.right = false;
                break;
            case 'Space':
                this.keys.shoot = false;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.keys.boost = false;
                break;
        }
    }
    
    update(deltaTime, time) {
        // Update animation mixer if model has animations
        if (this.mixer) {
            this.mixer.update(deltaTime);
        }
        
        if (this.keys.up) this.targetPosition.y += this.moveSpeed;
        if (this.keys.down) this.targetPosition.y -= this.moveSpeed;
        if (this.keys.left) this.targetPosition.x -= this.moveSpeed;
        if (this.keys.right) this.targetPosition.x += this.moveSpeed;
        
        this.targetPosition.x = clamp(this.targetPosition.x, -this.maxOffset.x, this.maxOffset.x);
        this.targetPosition.y = clamp(this.targetPosition.y, this.maxOffset.yMin, this.maxOffset.yMax);
        
        this.position.x = lerp(this.position.x, this.targetPosition.x, this.smoothing);
        this.position.y = lerp(this.position.y, this.targetPosition.y, this.smoothing);
        
        if (this.keys.boost) {
            this.boostSpeed = Math.min(this.boostSpeed + this.boostAcceleration * deltaTime, this.maxBoostSpeed);
            this.isBoosting = true;
        } else {
            this.boostSpeed = Math.max(this.boostSpeed - this.boostDeceleration * deltaTime, 0);
            this.isBoosting = this.boostSpeed > 0.1;
        }
        
        const currentSpeed = this.forwardSpeed + this.boostSpeed * 50;
        this.baseZ -= currentSpeed * deltaTime;
        
        // Counter-steer banking physics
        // Determine turn input: -1 for left, +1 for right, 0 for neutral
        this.prevTurnInput = this.turnInput;
        this.turnInput = 0;
        if (this.keys.left) this.turnInput = -1;
        if (this.keys.right) this.turnInput = 1;
        
        // Detect when turn starts (input just pressed)
        const turnJustStarted = this.turnInput !== 0 && this.prevTurnInput === 0;
        
        // Initial kick - tip INTO the turn direction (left key = tilt left first)
        if (turnJustStarted) {
            this.bankVelocity = this.turnInput * -14; // Tilt same direction as turn initially
        }
        
        // Target bank angle - dramatic counter-lean to balance momentum
        const targetBank = this.turnInput * 0.5; // Strong counter-lean after initial tilt
        
        // When no input, return to neutral
        const returnToNeutral = this.turnInput === 0;
        
        // Spring physics for smooth banking (bouncier settings)
        const springStrength = returnToNeutral ? 15 : 8;
        const damping = 3;
        
        // Calculate spring force toward target
        const springForce = (targetBank - this.bankAngle) * springStrength;
        this.bankVelocity += springForce * deltaTime;
        this.bankVelocity *= (1 - damping * deltaTime); // Damping
        this.bankAngle += this.bankVelocity * deltaTime;
        
        // Clamp bank angle
        this.bankAngle = clamp(this.bankAngle, -0.6, 0.6);
        
        // Simple tilt for up/down (original bouncy feel)
        this.targetTilt.x = (this.targetPosition.y - this.position.y) * 0.3;
        this.tilt.x = lerp(this.tilt.x, this.targetTilt.x, 0.1);
        
        this.ship.position.set(this.position.x, this.position.y, this.baseZ);
        this.ship.rotation.z = this.bankAngle;
        this.ship.rotation.x = this.tilt.x + (this.keys.up ? -0.1 : 0) + (this.keys.down ? 0.1 : 0);
        
        this.updateEngineGlow(time);
    }
    
    updateEngineGlow(time) {
        const flicker = Math.sin(time * 15) * 0.05 + Math.sin(time * 23) * 0.03;
        
        this.engineGlows.forEach(({ glow, light }) => {
            if (glow) {
                const scale = 1 + flicker;
                glow.scale.setScalar(scale);
                glow.material.opacity = 0.6 + flicker;
            }
            if (light) {
                light.intensity = 0.8 + flicker * 2;
            }
        });
    }
    
    getPosition() {
        return this.ship.position.clone();
    }
    
    getForwardPosition() {
        return new THREE.Vector3(
            this.position.x,
            this.position.y,
            this.baseZ - 3
        );
    }
    
    getBaseZ() {
        return this.baseZ;
    }
    
    getBoostSpeed() {
        return this.boostSpeed;
    }
    
    isShooting() {
        return this.keys.shoot;
    }
    
    isBoostActive() {
        return this.isBoosting;
    }
    
    // Method to adjust model scale after loading if needed
    setModelScale(scale) {
        if (this.model) {
            this.model.scale.set(scale, scale, scale);
        }
    }
    
    // Method to adjust model rotation if it's facing wrong direction
    setModelRotation(y) {
        if (this.model) {
            this.model.rotation.y = y;
        }
    }
}
