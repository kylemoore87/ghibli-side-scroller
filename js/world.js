import * as THREE from 'three';
import { randomRange, randomInt } from './utils.js';

export class ParallaxWorld {
    constructor(scene) {
        this.scene = scene;
        
        this.clouds = [];
        this.grassPatches = [];
        this.trees = [];
        
        this.playerZ = 0;
        this.time = 0;
        
        this.groundY = -12;
        
        this.init();
    }
    
    init() {
        this.createDistantMountains();
        this.createGrassyTerrain();
        this.createGrassBlades();
        this.createFences();
        this.createDirtPaths();
        this.createScatteredTrees();
        this.createFarmBuildings();
        this.createFluffyClouds();
    }
    
    createGrassyTerrain() {
        const terrainGeometry = new THREE.PlaneGeometry(800, 2000, 80, 200);
        
        const positions = terrainGeometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i);
            const z = positions.getY(i);
            
            const height = 
                Math.sin(x * 0.015) * 8 +
                Math.sin(z * 0.008) * 12 +
                Math.sin(x * 0.03 + z * 0.02) * 4 +
                Math.cos(x * 0.02) * Math.sin(z * 0.015) * 6;
            
            positions.setZ(i, height);
        }
        terrainGeometry.computeVertexNormals();
        
        const terrainMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                grassColor1: { value: new THREE.Color(0x7cb342) },
                grassColor2: { value: new THREE.Color(0x8bc34a) },
                grassColor3: { value: new THREE.Color(0x9ccc65) },
                shadowColor: { value: new THREE.Color(0x558b2f) },
                wheatColor: { value: new THREE.Color(0xc9a227) },
                dryGrassColor: { value: new THREE.Color(0xa08050) }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vNormal;
                varying float vHeight;
                varying vec3 vWorldPos;
                
                void main() {
                    vUv = uv;
                    vNormal = normalize(normalMatrix * normal);
                    vHeight = position.z;
                    
                    vec4 worldPos = modelMatrix * vec4(position, 1.0);
                    vWorldPos = worldPos.xyz;
                    
                    gl_Position = projectionMatrix * viewMatrix * worldPos;
                }
            `,
            fragmentShader: `
                uniform float time;
                uniform vec3 grassColor1;
                uniform vec3 grassColor2;
                uniform vec3 grassColor3;
                uniform vec3 shadowColor;
                uniform vec3 wheatColor;
                uniform vec3 dryGrassColor;
                
                varying vec2 vUv;
                varying vec3 vNormal;
                varying float vHeight;
                varying vec3 vWorldPos;
                
                float noise(vec2 p) {
                    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
                }
                
                float smoothNoise(vec2 p) {
                    vec2 i = floor(p);
                    vec2 f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    float a = noise(i);
                    float b = noise(i + vec2(1.0, 0.0));
                    float c = noise(i + vec2(0.0, 1.0));
                    float d = noise(i + vec2(1.0, 1.0));
                    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
                }
                
                void main() {
                    float n = noise(vWorldPos.xz * 0.1);
                    float n2 = noise(vWorldPos.xz * 0.3 + time * 0.5);
                    
                    // Field patches - larger scale noise for wheat/crop fields
                    float fieldNoise = smoothNoise(vWorldPos.xz * 0.02);
                    float fieldNoise2 = smoothNoise(vWorldPos.xz * 0.035 + 50.0);
                    
                    vec3 baseColor = mix(grassColor1, grassColor2, n);
                    baseColor = mix(baseColor, grassColor3, n2 * 0.3);
                    
                    // Add wheat/golden patches
                    float wheatMask = smoothstep(0.55, 0.7, fieldNoise);
                    baseColor = mix(baseColor, wheatColor, wheatMask * 0.8);
                    
                    // Add dry grass patches
                    float dryMask = smoothstep(0.6, 0.75, fieldNoise2);
                    baseColor = mix(baseColor, dryGrassColor, dryMask * 0.5);
                    
                    // Lighting
                    float light = dot(vNormal, normalize(vec3(0.5, 1.0, 0.3)));
                    light = light * 0.5 + 0.5;
                    baseColor = mix(shadowColor, baseColor, light);
                    
                    // Wind effect
                    float wind = sin(vWorldPos.x * 0.1 + vWorldPos.z * 0.05 + time * 2.0) * 0.5 + 0.5;
                    baseColor = mix(baseColor, baseColor * 1.1, wind * 0.15);
                    
                    // Distance fog
                    float dist = length(vWorldPos.xz) * 0.0015;
                    vec3 fogColor = vec3(0.7, 0.82, 0.92);
                    baseColor = mix(baseColor, fogColor, clamp(dist, 0.0, 0.5));
                    
                    gl_FragColor = vec4(baseColor, 1.0);
                }
            `,
            side: THREE.DoubleSide
        });
        
        this.terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
        this.terrain.rotation.x = -Math.PI / 2;
        this.terrain.position.y = this.groundY;
        this.terrain.receiveShadow = true;
        this.scene.add(this.terrain);
    }
    
    createGrassBlades() {
        const bladeCount = 3000;
        const grassGeometry = new THREE.BufferGeometry();
        
        const positions = [];
        const colors = [];
        const randoms = [];
        
        for (let i = 0; i < bladeCount; i++) {
            const x = randomRange(-150, 150);
            const z = randomRange(-400, 100);
            const y = this.groundY + this.getTerrainHeight(x, z);
            
            const height = randomRange(1, 3);
            const width = randomRange(0.1, 0.2);
            
            positions.push(x - width, y, z);
            positions.push(x + width, y, z);
            positions.push(x, y + height, z);
            
            const green = randomRange(0.4, 0.6);
            const colorVariation = randomRange(0.9, 1.1);
            
            for (let j = 0; j < 3; j++) {
                colors.push(0.45 * colorVariation, green * colorVariation, 0.25 * colorVariation);
            }
            
            const rand = randomRange(0, Math.PI * 2);
            randoms.push(rand, rand, rand);
        }
        
        grassGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        grassGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        grassGeometry.setAttribute('random', new THREE.Float32BufferAttribute(randoms, 1));
        
        const grassMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                attribute float random;
                varying vec3 vColor;
                varying float vRandom;
                uniform float time;
                
                void main() {
                    vColor = color;
                    vRandom = random;
                    
                    vec3 pos = position;
                    
                    float isTop = step(0.5, fract(float(gl_VertexID) / 3.0 + 0.66));
                    float wind = sin(pos.x * 0.1 + pos.z * 0.1 + time * 3.0 + random) * 0.5;
                    wind += sin(pos.x * 0.05 + time * 2.0 + random * 2.0) * 0.3;
                    pos.x += wind * isTop;
                    
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                
                void main() {
                    gl_FragColor = vec4(vColor, 1.0);
                }
            `,
            vertexColors: true,
            side: THREE.DoubleSide
        });
        
        this.grassMesh = new THREE.Mesh(grassGeometry, grassMaterial);
        this.scene.add(this.grassMesh);
    }
    
    getTerrainHeight(x, z) {
        return Math.sin(x * 0.015) * 8 +
               Math.sin(z * 0.008) * 12 +
               Math.sin(x * 0.03 + z * 0.02) * 4 +
               Math.cos(x * 0.02) * Math.sin(z * 0.015) * 6;
    }
    
    createScatteredTrees() {
        for (let i = 0; i < 25; i++) {
            const tree = this.createGhibliTree();
            
            const side = Math.random() > 0.5 ? 1 : -1;
            const x = side * randomRange(60, 180);
            const z = randomRange(-500, 50);
            const y = this.groundY + this.getTerrainHeight(x, z);
            
            tree.position.set(x, y, z);
            tree.scale.setScalar(randomRange(0.8, 1.5));
            
            this.trees.push(tree);
            this.scene.add(tree);
        }
    }
    
    createGhibliTree() {
        const group = new THREE.Group();
        
        const trunkHeight = randomRange(4, 8);
        const trunkGeometry = new THREE.CylinderGeometry(0.4, 0.7, trunkHeight, 6);
        const trunkMaterial = new THREE.MeshStandardMaterial({
            color: 0x5d4037,
            roughness: 0.9
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.y = trunkHeight / 2;
        trunk.castShadow = true;
        group.add(trunk);
        
        const foliageColors = [0x2e7d32, 0x388e3c, 0x43a047, 0x4caf50];
        
        for (let i = 0; i < 3; i++) {
            const size = randomRange(4, 7) * (1 - i * 0.2);
            const foliageGeometry = new THREE.SphereGeometry(size, 8, 6);
            
            const positions = foliageGeometry.attributes.position;
            for (let j = 0; j < positions.count; j++) {
                const x = positions.getX(j);
                const y = positions.getY(j);
                const z = positions.getZ(j);
                positions.setX(j, x * randomRange(0.8, 1.2));
                positions.setY(j, y * randomRange(0.6, 1.0));
                positions.setZ(j, z * randomRange(0.8, 1.2));
            }
            foliageGeometry.computeVertexNormals();
            
            const foliageMaterial = new THREE.MeshStandardMaterial({
                color: foliageColors[randomInt(0, foliageColors.length - 1)],
                roughness: 0.8,
                flatShading: true
            });
            
            const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
            foliage.position.y = trunkHeight + i * 2 + size * 0.3;
            foliage.position.x = randomRange(-1, 1);
            foliage.position.z = randomRange(-1, 1);
            foliage.castShadow = true;
            group.add(foliage);
        }
        
        return group;
    }
    
    createFluffyClouds() {
        // More clouds, bigger and more dramatic
        for (let i = 0; i < 18; i++) {
            const cloud = this.createFluffyCloud();
            
            const side = (i % 2 === 0) ? -1 : 1;
            cloud.position.x = side * randomRange(100, 500);
            cloud.position.y = randomRange(60, 200);
            cloud.position.z = randomRange(-800, -150);
            
            cloud.userData = {
                baseX: cloud.position.x,
                baseY: cloud.position.y,
                driftSpeed: randomRange(0.5, 1.5),
                floatOffset: randomRange(0, Math.PI * 2),
                floatSpeed: randomRange(0.1, 0.3)
            };
            
            this.clouds.push(cloud);
            this.scene.add(cloud);
        }
    }
    
    createFluffyCloud() {
        const group = new THREE.Group();
        
        const cloudMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff
        });
        
        const cloudMaterialShaded = new THREE.MeshBasicMaterial({
            color: 0xe8e0d8
        });
        
        const puffCount = randomInt(12, 20);
        const baseSize = randomRange(35, 70);
        
        for (let i = 0; i < puffCount; i++) {
            const size = baseSize * randomRange(0.4, 1.0);
            const geometry = new THREE.SphereGeometry(size, 8, 6);
            
            // Use shaded material for bottom puffs
            const isBottom = Math.random() > 0.6;
            const puff = new THREE.Mesh(geometry, isBottom ? cloudMaterialShaded : cloudMaterial);
            
            const angle = (i / puffCount) * Math.PI * 2;
            const radius = baseSize * randomRange(0.3, 0.9);
            puff.position.x = Math.cos(angle) * radius + randomRange(-15, 15);
            puff.position.y = randomRange(-baseSize * 0.3, baseSize * 0.4);
            puff.position.z = Math.sin(angle) * radius * 0.7 + randomRange(-15, 15);
            
            puff.scale.y = randomRange(0.5, 0.8);
            
            group.add(puff);
        }
        
        // Large core
        const coreGeometry = new THREE.SphereGeometry(baseSize * 0.9, 8, 6);
        const core = new THREE.Mesh(coreGeometry, cloudMaterial);
        core.scale.y = 0.6;
        group.add(core);
        
        group.scale.setScalar(randomRange(1.0, 2.0));
        
        return group;
    }
    
    update(deltaTime, playerZ, boostAmount) {
        this.playerZ = playerZ;
        this.time += deltaTime;
        
        if (this.terrain) {
            this.terrain.material.uniforms.time.value = this.time;
            this.terrain.position.z = playerZ;
        }
        
        if (this.grassMesh) {
            this.grassMesh.material.uniforms.time.value = this.time;
            this.grassMesh.position.z = playerZ;
        }
        
        this.clouds.forEach(cloud => {
            cloud.position.y = cloud.userData.baseY + 
                Math.sin(this.time * cloud.userData.floatSpeed + cloud.userData.floatOffset) * 5;
            
            const parallax = 0.05;
            cloud.position.z = -500 + playerZ * parallax;
        });
    }
    
    getGroundY() {
        return this.groundY;
    }
    
    createDistantMountains() {
        const mountainMaterial = new THREE.MeshBasicMaterial({
            color: 0x4a6a8a,
            side: THREE.DoubleSide
        });
        
        const mountainMaterialFar = new THREE.MeshBasicMaterial({
            color: 0x6a8aaa,
            side: THREE.DoubleSide
        });
        
        // Far mountain range
        for (let i = 0; i < 8; i++) {
            const width = randomRange(150, 300);
            const height = randomRange(80, 150);
            const geometry = new THREE.ConeGeometry(width, height, 4);
            
            const mountain = new THREE.Mesh(geometry, mountainMaterialFar);
            mountain.position.set(
                randomRange(-600, 600),
                this.groundY + height * 0.3,
                -900 + randomRange(-100, 100)
            );
            mountain.rotation.y = randomRange(0, Math.PI);
            this.scene.add(mountain);
        }
        
        // Closer mountain range
        for (let i = 0; i < 6; i++) {
            const width = randomRange(100, 200);
            const height = randomRange(60, 120);
            const geometry = new THREE.ConeGeometry(width, height, 4);
            
            const mountain = new THREE.Mesh(geometry, mountainMaterial);
            mountain.position.set(
                randomRange(-500, 500),
                this.groundY + height * 0.3,
                -700 + randomRange(-50, 50)
            );
            mountain.rotation.y = randomRange(0, Math.PI);
            this.scene.add(mountain);
        }
    }
    
    createFences() {
        const fenceMaterial = new THREE.MeshBasicMaterial({ color: 0x5d4037 });
        
        // Create several fence lines
        for (let f = 0; f < 6; f++) {
            const startX = randomRange(-200, 200);
            const startZ = randomRange(-400, -50);
            const length = randomRange(30, 80);
            const angle = randomRange(-0.3, 0.3);
            
            for (let i = 0; i < length; i += 3) {
                const x = startX + Math.cos(angle) * i;
                const z = startZ + Math.sin(angle) * i;
                const y = this.groundY + this.getTerrainHeight(x, z);
                
                // Fence post
                const postGeometry = new THREE.BoxGeometry(0.3, 2, 0.3);
                const post = new THREE.Mesh(postGeometry, fenceMaterial);
                post.position.set(x, y + 1, z);
                this.scene.add(post);
                
                // Horizontal rails
                if (i < length - 3) {
                    const railGeometry = new THREE.BoxGeometry(3.2, 0.15, 0.1);
                    
                    const rail1 = new THREE.Mesh(railGeometry, fenceMaterial);
                    rail1.position.set(x + Math.cos(angle) * 1.5, y + 0.6, z + Math.sin(angle) * 1.5);
                    rail1.rotation.y = -angle;
                    this.scene.add(rail1);
                    
                    const rail2 = new THREE.Mesh(railGeometry, fenceMaterial);
                    rail2.position.set(x + Math.cos(angle) * 1.5, y + 1.4, z + Math.sin(angle) * 1.5);
                    rail2.rotation.y = -angle;
                    this.scene.add(rail2);
                }
            }
        }
    }
    
    createDirtPaths() {
        const pathMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x8b7355,
            side: THREE.DoubleSide
        });
        
        // Create winding paths
        for (let p = 0; p < 3; p++) {
            const pathGeometry = new THREE.PlaneGeometry(4, 200, 1, 50);
            const positions = pathGeometry.attributes.position;
            
            const startX = randomRange(-100, 100);
            const waveFreq = randomRange(0.02, 0.04);
            const waveAmp = randomRange(20, 40);
            
            for (let i = 0; i < positions.count; i++) {
                const z = positions.getY(i);
                const wave = Math.sin(z * waveFreq) * waveAmp;
                positions.setX(i, positions.getX(i) + wave + startX);
            }
            
            const path = new THREE.Mesh(pathGeometry, pathMaterial);
            path.rotation.x = -Math.PI / 2;
            path.position.y = this.groundY + 0.2;
            path.position.z = randomRange(-300, -100);
            this.scene.add(path);
        }
    }
    
    createFarmBuildings() {
        // Create multiple cottages/barns scattered around
        const buildingPositions = [
            { x: 120, z: -350 },
            { x: -150, z: -280 },
            { x: 80, z: -180 },
            { x: -100, z: -450 },
            { x: 200, z: -500 }
        ];
        
        buildingPositions.forEach((pos, index) => {
            const building = index % 2 === 0 ? this.createCottage() : this.createBarn();
            const y = this.groundY + this.getTerrainHeight(pos.x, pos.z);
            building.position.set(pos.x, y, pos.z);
            building.scale.setScalar(randomRange(0.8, 1.2));
            building.rotation.y = randomRange(0, Math.PI * 2);
            this.scene.add(building);
        });
    }
    
    createCottage() {
        const cottage = new THREE.Group();
        
        const houseMaterial = new THREE.MeshBasicMaterial({ color: 0xd4a574 });
        const roofMaterial = new THREE.MeshBasicMaterial({ color: 0x8b7355 });
        
        const house = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 10), houseMaterial);
        house.position.y = 3;
        cottage.add(house);
        
        const roof = new THREE.Mesh(new THREE.ConeGeometry(9, 5, 4), roofMaterial);
        roof.position.y = 8.5;
        roof.rotation.y = Math.PI / 4;
        cottage.add(roof);
        
        return cottage;
    }
    
    createBarn() {
        const barn = new THREE.Group();
        
        const wallMaterial = new THREE.MeshBasicMaterial({ color: 0x8b4513 });
        const roofMaterial = new THREE.MeshBasicMaterial({ color: 0x654321 });
        
        const walls = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 16), wallMaterial);
        walls.position.y = 4;
        barn.add(walls);
        
        const roofGeometry = new THREE.BoxGeometry(14, 2, 18);
        const roof = new THREE.Mesh(roofGeometry, roofMaterial);
        roof.position.y = 9;
        roof.rotation.z = 0.1;
        barn.add(roof);
        
        return barn;
    }
}
