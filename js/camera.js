import * as THREE from 'three';
import { lerp } from './utils.js';

export class CameraController {
    constructor(camera, target) {
        this.camera = camera;
        this.target = target;
        
        this.offset = new THREE.Vector3(0, 1.5, 6);
        this.currentPosition = new THREE.Vector3();
        this.currentLookAt = new THREE.Vector3();
        
        this.positionLag = 0.04;
        this.lookAtLag = 0.06;
        
        this.boostOffset = new THREE.Vector3(0, 2, 8);
        this.normalOffset = new THREE.Vector3(0, 1.5, 6);
        
        this.shakeIntensity = 0;
        this.shakeDecay = 0.92;
        
        this.currentPosition.copy(this.target.getPosition()).add(this.offset);
        this.currentLookAt.copy(this.target.getPosition());
    }
    
    update(deltaTime) {
        const targetPos = this.target.getPosition();
        const boostAmount = this.target.getBoostSpeed() / this.target.maxBoostSpeed;
        
        this.offset.x = lerp(this.normalOffset.x, this.boostOffset.x, boostAmount);
        this.offset.y = lerp(this.normalOffset.y, this.boostOffset.y, boostAmount);
        this.offset.z = lerp(this.normalOffset.z, this.boostOffset.z, boostAmount);
        
        const desiredPosition = new THREE.Vector3(
            targetPos.x * 0.3,
            targetPos.y * 0.5 + this.offset.y,
            targetPos.z + this.offset.z
        );
        
        const currentLag = this.positionLag * (1 + boostAmount * 0.5);
        this.currentPosition.x = lerp(this.currentPosition.x, desiredPosition.x, currentLag);
        this.currentPosition.y = lerp(this.currentPosition.y, desiredPosition.y, currentLag);
        this.currentPosition.z = lerp(this.currentPosition.z, desiredPosition.z, currentLag * 1.5);
        
        const desiredLookAt = new THREE.Vector3(
            targetPos.x * 0.5,
            targetPos.y * 0.3,
            targetPos.z - 20
        );
        
        this.currentLookAt.x = lerp(this.currentLookAt.x, desiredLookAt.x, this.lookAtLag);
        this.currentLookAt.y = lerp(this.currentLookAt.y, desiredLookAt.y, this.lookAtLag);
        this.currentLookAt.z = lerp(this.currentLookAt.z, desiredLookAt.z, this.lookAtLag * 2);
        
        let finalPosition = this.currentPosition.clone();
        
        if (this.shakeIntensity > 0.001) {
            finalPosition.x += (Math.random() - 0.5) * this.shakeIntensity;
            finalPosition.y += (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeIntensity *= this.shakeDecay;
        }
        
        if (this.target.isBoostActive()) {
            const boostShake = this.target.getBoostSpeed() * 0.05;
            finalPosition.x += (Math.random() - 0.5) * boostShake;
            finalPosition.y += (Math.random() - 0.5) * boostShake;
        }
        
        this.camera.position.copy(finalPosition);
        this.camera.lookAt(this.currentLookAt);
    }
    
    shake(intensity) {
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }
    
    getPosition() {
        return this.camera.position.clone();
    }
}
