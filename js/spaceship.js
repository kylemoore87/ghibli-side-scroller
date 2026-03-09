import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { lerp, clamp } from './utils.js';

export class Spaceship {
    constructor(scene) {
        this.scene = scene;
        this.ship = new THREE.Group();
        this.model = null;
        this.mixer = null;
        
        // Position - Y moves up/down, X moves toward/away from camera
        this.positionY = 0;
        this.targetY = 0;
        this.positionX = 0;
        this.targetX = 0;
        
        // Vertical movement bounds
        this.minY = -5;
        this.maxY = 5;
        this.minX = -3;
        this.maxX = 3;
        this.moveSpeed = 0.3;
        
        // Pitch animation (nose up/down) - spring physics
        this.pitch = 0;
        this.pitchVelocity = 0;
        this.pitchInput = 0;
        this.prevPitchInput = 0;
        
        // Roll animation (tilt toward/away) - spring physics
        this.roll = 0;
        this.rollVelocity = 0;
        this.rollInput = 0;
        this.prevRollInput = 0;
        
        // Forward movement
        this.baseZ = 0;
        this.forwardSpeed = 30;
        
        // Boost
        this.isBoosting = false;
        this.boostSpeed = 0;
        this.maxBoostSpeed = 2;
        this.boostAcceleration = 3;
        this.boostDeceleration = 1.5;
        
        this.modelLoaded = false;
        
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false,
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
                
                // Scale - 3x larger
                this.model.scale.set(4.5, 4.5, 4.5);
                
                // Rotate to face right (flip 180 from current)
                this.model.rotation.y = -Math.PI / 2;
                
                // Flat/unlit materials
                this.model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = false;
                        child.receiveShadow = false;
                        
                        if (child.material) {
                            const oldMaterial = child.material;
                            child.material = new THREE.MeshBasicMaterial({
                                map: oldMaterial.map || null,
                                color: oldMaterial.map ? 0xffffff : oldMaterial.color,
                                transparent: oldMaterial.transparent || false,
                                opacity: oldMaterial.opacity || 1,
                                side: oldMaterial.side || THREE.FrontSide
                            });
                        }
                    }
                });
                
                this.ship.add(this.model);
                
                // Animations
                if (gltf.animations && gltf.animations.length > 0) {
                    this.mixer = new THREE.AnimationMixer(this.model);
                    gltf.animations.forEach((clip) => {
                        this.mixer.clipAction(clip).play();
                    });
                }
                
                this.modelLoaded = true;
                console.log('Model loaded!');
            },
            null,
            (error) => {
                console.error('Error loading model:', error);
                this.createFallback();
            }
        );
    }
    
    createFallback() {
        const geometry = new THREE.ConeGeometry(0.5, 2, 8);
        const material = new THREE.MeshBasicMaterial({ color: 0x4488ff });
        const cone = new THREE.Mesh(geometry, material);
        cone.rotation.z = -Math.PI / 2;
        this.ship.add(cone);
        this.modelLoaded = true;
    }
    
    setupControls() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keys.up = true;
            if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keys.down = true;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                this.keys.boost = true;
                e.preventDefault();
            }
        });
        
        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keys.up = false;
            if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keys.down = false;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.boost = false;
        });
    }
    
    update(deltaTime, time) {
        if (this.mixer) {
            this.mixer.update(deltaTime);
        }
        
        // Vertical movement (up/down)
        if (this.keys.up) this.targetY += this.moveSpeed;
        if (this.keys.down) this.targetY -= this.moveSpeed;
        
        this.targetY = clamp(this.targetY, this.minY, this.maxY);
        this.positionY = lerp(this.positionY, this.targetY, 0.08);
        
        // Horizontal movement (left/right = closer/further from camera)
        if (this.keys.left) this.targetX -= this.moveSpeed;
        if (this.keys.right) this.targetX += this.moveSpeed;
        
        this.targetX = clamp(this.targetX, this.minX, this.maxX);
        this.positionX = lerp(this.positionX, this.targetX, 0.08);
        
        // Boost
        if (this.keys.boost) {
            this.boostSpeed = Math.min(this.boostSpeed + this.boostAcceleration * deltaTime, this.maxBoostSpeed);
            this.isBoosting = true;
        } else {
            this.boostSpeed = Math.max(this.boostSpeed - this.boostDeceleration * deltaTime, 0);
            this.isBoosting = this.boostSpeed > 0.1;
        }
        
        // Forward movement
        const currentSpeed = this.forwardSpeed + this.boostSpeed * 50;
        this.baseZ -= currentSpeed * deltaTime;
        
        // Pitch spring physics (up/down tilt)
        this.prevPitchInput = this.pitchInput;
        this.pitchInput = 0;
        if (this.keys.up) this.pitchInput = -1;
        if (this.keys.down) this.pitchInput = 1;
        
        const pitchJustStarted = this.pitchInput !== 0 && this.prevPitchInput === 0;
        if (pitchJustStarted) {
            this.pitchVelocity = this.pitchInput * -6;  // Softer initial kick
        }
        
        const targetPitch = this.pitchInput * 0.18;  // Half the tilt
        const pitchReturnToNeutral = this.pitchInput === 0;
        const pitchSpring = pitchReturnToNeutral ? 20 : 5;  // Snappier return, easier ease-in
        const pitchDamping = pitchReturnToNeutral ? 4 : 2;  // More damping on return
        
        const pitchForce = (targetPitch - this.pitch) * pitchSpring;
        this.pitchVelocity += pitchForce * deltaTime;
        this.pitchVelocity *= (1 - pitchDamping * deltaTime);
        this.pitch += this.pitchVelocity * deltaTime;
        this.pitch = clamp(this.pitch, -0.25, 0.25);
        
        // Roll spring physics (left/right tilt)
        this.prevRollInput = this.rollInput;
        this.rollInput = 0;
        if (this.keys.left) this.rollInput = -1;
        if (this.keys.right) this.rollInput = 1;
        
        const rollJustStarted = this.rollInput !== 0 && this.prevRollInput === 0;
        if (rollJustStarted) {
            this.rollVelocity = this.rollInput * -12;
        }
        
        const targetRoll = this.rollInput * 0.35;
        const rollReturnToNeutral = this.rollInput === 0;
        const rollSpring = rollReturnToNeutral ? 15 : 8;
        const rollDamping = 3;
        
        const rollForce = (targetRoll - this.roll) * rollSpring;
        this.rollVelocity += rollForce * deltaTime;
        this.rollVelocity *= (1 - rollDamping * deltaTime);
        this.roll += this.rollVelocity * deltaTime;
        this.roll = clamp(this.roll, -0.5, 0.5);
        
        // Apply position and rotation
        this.ship.position.set(this.positionX, this.positionY, this.baseZ);
        this.ship.rotation.x = this.pitch;
        this.ship.rotation.z = this.roll;
    }
    
    getPosition() {
        return this.ship.position.clone();
    }
    
    getBaseZ() {
        return this.baseZ;
    }
    
    getBoostSpeed() {
        return this.boostSpeed;
    }
    
    isBoostActive() {
        return this.isBoosting;
    }
}
