import * as THREE from 'three';
import { lerp } from './utils.js';

export class CameraController {
    constructor(camera, target) {
        this.camera = camera;
        this.target = target;
        
        // Simple 2D side view - camera on X axis looking at origin
        this.distance = 15;
        
        this.shakeIntensity = 0;
        this.shakeDecay = 0.92;
    }
    
    update(deltaTime) {
        const targetPos = this.target.getPosition();
        
        // Camera positioned to the right, looking at character (flip direction)
        const cameraPos = new THREE.Vector3(
            this.distance,  // Positive X = camera on right, character goes right
            targetPos.y * 0.3 + 1,
            targetPos.z
        );
        
        // Screen shake
        if (this.shakeIntensity > 0.001) {
            cameraPos.y += (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeIntensity *= this.shakeDecay;
        }
        
        this.camera.position.copy(cameraPos);
        this.camera.lookAt(0, targetPos.y * 0.3, targetPos.z);
    }
    
    shake(intensity) {
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }
}
