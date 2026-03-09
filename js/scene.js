import * as THREE from 'three';
import { randomRange } from './utils.js';

export class SpaceScene {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = null;
        this.renderer = null;
        this.particles = [];
        this.time = 0;
        
        this.init();
    }
    
    init() {
        this.setupRenderer();
        this.setupCamera();
        this.setupBackground();
        this.setupLighting();
        this.setupFog();
        this.createFloatingParticles();
    }
    
    setupRenderer() {
        const canvas = document.getElementById('game-canvas');
        this.renderer = new THREE.WebGLRenderer({ 
            canvas, 
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        window.addEventListener('resize', () => this.onResize());
    }
    
    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            65,
            window.innerWidth / window.innerHeight,
            0.1,
            2000
        );
        this.camera.position.set(0, 5, 15);
        this.camera.lookAt(0, 0, -20);
    }
    
    setupBackground() {
        const vertexShader = `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;
        
        const fragmentShader = `
            uniform float time;
            varying vec3 vWorldPosition;
            
            // Deep Ghibli sky colors - matching reference
            vec3 horizonGlow = vec3(0.85, 0.92, 0.95);
            vec3 horizonBlue = vec3(0.55, 0.78, 0.88);
            vec3 skyBlue = vec3(0.25, 0.55, 0.75);
            vec3 deepBlue = vec3(0.12, 0.35, 0.58);
            vec3 zenith = vec3(0.08, 0.25, 0.48);
            
            float noise(vec2 p) {
                return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
            }
            
            void main() {
                vec3 direction = normalize(vWorldPosition);
                float y = direction.y;
                
                float wave1 = sin(direction.x * 1.2 + time * 0.02) * 0.015;
                float wave2 = cos(direction.z * 0.8 + time * 0.015) * 0.01;
                y += wave1 + wave2;
                
                vec3 color;
                
                if (y < 0.0) {
                    color = mix(horizonGlow, horizonBlue, clamp((y + 0.15) / 0.15, 0.0, 1.0));
                } else if (y < 0.1) {
                    color = mix(horizonBlue, skyBlue, y / 0.1);
                } else if (y < 0.35) {
                    color = mix(skyBlue, deepBlue, (y - 0.1) / 0.25);
                } else {
                    color = mix(deepBlue, zenith, (y - 0.35) / 0.65);
                }
                
                // Subtle sun glow
                float sunAngle = dot(direction, normalize(vec3(0.3, 0.2, -1.0)));
                if (sunAngle > 0.97) {
                    float sunIntensity = pow((sunAngle - 0.97) / 0.03, 2.0);
                    color = mix(color, vec3(1.0, 0.98, 0.95), sunIntensity * 0.7);
                } else if (sunAngle > 0.88) {
                    float glowIntensity = (sunAngle - 0.88) / 0.09;
                    color = mix(color, vec3(0.9, 0.92, 0.95), glowIntensity * 0.25);
                }
                
                gl_FragColor = vec4(color, 1.0);
            }
        `;
        
        const backgroundGeometry = new THREE.SphereGeometry(900, 64, 64);
        const backgroundMaterial = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: {
                time: { value: 0 }
            },
            side: THREE.BackSide
        });
        
        this.backgroundSphere = new THREE.Mesh(backgroundGeometry, backgroundMaterial);
        this.scene.add(this.backgroundSphere);
    }
    
    setupLighting() {
        const ambientLight = new THREE.AmbientLight(0xb0c4de, 0.5);
        this.scene.add(ambientLight);
        
        const sunLight = new THREE.DirectionalLight(0xfff8f0, 1.3);
        sunLight.position.set(150, 100, -300);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        sunLight.shadow.camera.near = 10;
        sunLight.shadow.camera.far = 1000;
        sunLight.shadow.camera.left = -200;
        sunLight.shadow.camera.right = 200;
        sunLight.shadow.camera.top = 200;
        sunLight.shadow.camera.bottom = -200;
        sunLight.shadow.bias = -0.0001;
        this.scene.add(sunLight);
        this.sunLight = sunLight;
        
        const fillLight = new THREE.HemisphereLight(0x87ceeb, 0x4a8a4a, 0.7);
        this.scene.add(fillLight);
        
        const backLight = new THREE.DirectionalLight(0xffeedd, 0.25);
        backLight.position.set(-80, 40, 150);
        this.scene.add(backLight);
    }
    
    setupFog() {
        this.scene.fog = new THREE.FogExp2(0x8ec8e8, 0.0008);
    }
    
    createFloatingParticles() {
        const particleCount = 100;
        
        for (let i = 0; i < particleCount; i++) {
            const size = randomRange(0.08, 0.25);
            const geometry = new THREE.SphereGeometry(size, 4, 4);
            
            const colorChoice = Math.random();
            let color;
            if (colorChoice < 0.5) {
                color = new THREE.Color(0xffffff);
            } else if (colorChoice < 0.8) {
                color = new THREE.Color(0xffeedd);
            } else {
                color = new THREE.Color(0xddeeff);
            }
            
            const material = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: randomRange(0.15, 0.4)
            });
            
            const particle = new THREE.Mesh(geometry, material);
            
            particle.position.x = randomRange(-120, 120);
            particle.position.y = randomRange(-10, 60);
            particle.position.z = randomRange(-250, 50);
            
            particle.userData = {
                baseY: particle.position.y,
                floatSpeed: randomRange(0.3, 0.8),
                floatOffset: randomRange(0, Math.PI * 2),
                driftSpeed: randomRange(6, 15)
            };
            
            this.particles.push(particle);
            this.scene.add(particle);
        }
    }
    
    update(deltaTime, boostAmount = 0, playerZ = 0) {
        this.time += deltaTime;
        
        if (this.backgroundSphere) {
            this.backgroundSphere.material.uniforms.time.value = this.time;
            this.backgroundSphere.position.z = playerZ;
        }
        
        if (this.sunLight) {
            this.sunLight.position.z = playerZ - 300;
            this.sunLight.target.position.z = playerZ;
        }
        
        this.particles.forEach(particle => {
            particle.position.z += particle.userData.driftSpeed * deltaTime;
            
            const float = Math.sin(this.time * particle.userData.floatSpeed + particle.userData.floatOffset);
            particle.position.y = particle.userData.baseY + float * 2;
            
            if (particle.position.z > playerZ + 40) {
                particle.position.z = playerZ + randomRange(-250, -180);
                particle.position.x = randomRange(-120, 120);
                particle.position.y = randomRange(-10, 60);
                particle.userData.baseY = particle.position.y;
            }
        });
    }
    
    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    
    render() {
        this.renderer.render(this.scene, this.camera);
    }
}
