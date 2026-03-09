import * as THREE from 'three';

export class BoostEffects {
    constructor(scene, ship) {
        this.scene = scene;
        this.ship = ship;
        
        this.trailLength = 60;
        this.trails = [];
        this.trailCount = 2;
        
        // Engine positions for side view (trails come out the back, which is positive Z)
        this.engineOffsets = [
            { x: 0, y: 0.2 },
            { x: 0, y: -0.2 }
        ];
        
        this.createTrails();
    }
    
    createTrails() {
        for (let i = 0; i < this.trailCount; i++) {
            const points = [];
            for (let j = 0; j < this.trailLength; j++) {
                points.push(new THREE.Vector3(0, 0, 0));
            }
            
            const curve = new THREE.CatmullRomCurve3(points);
            const geometry = new THREE.TubeGeometry(curve, this.trailLength * 2, 0.03, 6, false);
            
            const material = new THREE.MeshBasicMaterial({
                color: 0xff3311,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            
            const mesh = new THREE.Mesh(geometry, material);
            
            const glowGeometry = new THREE.TubeGeometry(curve, this.trailLength * 2, 0.08, 6, false);
            const glowMaterial = new THREE.MeshBasicMaterial({
                color: 0xff5522,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
            
            const trail = {
                points: points,
                mesh: mesh,
                glowMesh: glowMesh,
                material: material,
                glowMaterial: glowMaterial,
                engineOffset: this.engineOffsets[i]
            };
            
            this.scene.add(mesh);
            this.scene.add(glowMesh);
            this.trails.push(trail);
        }
    }
    
    update(deltaTime, boostAmount, shipPosition) {
        const isActive = boostAmount > 0.05;
        const targetOpacity = isActive ? Math.min(boostAmount * 0.8, 0.6) : 0;
        
        this.trails.forEach(trail => {
            const currentOpacity = trail.material.opacity;
            const newOpacity = currentOpacity + (targetOpacity - currentOpacity) * 0.1;
            trail.material.opacity = newOpacity;
            trail.glowMaterial.opacity = newOpacity * 0.4;
            
            const engineX = shipPosition.x + trail.engineOffset.x;
            const engineY = shipPosition.y + trail.engineOffset.y;
            const engineZ = shipPosition.z + 1.2;
            
            for (let i = trail.points.length - 1; i > 0; i--) {
                trail.points[i].copy(trail.points[i - 1]);
            }
            
            trail.points[0].set(engineX, engineY, engineZ);
            
            if (newOpacity > 0.01) {
                this.updateTrailGeometry(trail, boostAmount);
            }
        });
    }
    
    updateTrailGeometry(trail, boostAmount) {
        const curve = new THREE.CatmullRomCurve3(trail.points);
        
        const radiusFunc = (t) => {
            const taper = 1 - t;
            const base = 0.02 + boostAmount * 0.02;
            return base * taper * taper;
        };
        
        const segments = this.trailLength * 2;
        const radialSegments = 6;
        
        const frames = curve.computeFrenetFrames(segments, false);
        const positions = [];
        const indices = [];
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const radius = radiusFunc(t);
            const point = curve.getPointAt(t);
            const normal = frames.normals[i];
            const binormal = frames.binormals[i];
            
            for (let j = 0; j <= radialSegments; j++) {
                const angle = (j / radialSegments) * Math.PI * 2;
                const sin = Math.sin(angle);
                const cos = Math.cos(angle);
                
                const x = point.x + radius * (cos * normal.x + sin * binormal.x);
                const y = point.y + radius * (cos * normal.y + sin * binormal.y);
                const z = point.z + radius * (cos * normal.z + sin * binormal.z);
                
                positions.push(x, y, z);
            }
        }
        
        for (let i = 0; i < segments; i++) {
            for (let j = 0; j < radialSegments; j++) {
                const a = i * (radialSegments + 1) + j;
                const b = a + radialSegments + 1;
                const c = a + 1;
                const d = b + 1;
                
                indices.push(a, b, c);
                indices.push(b, d, c);
            }
        }
        
        trail.mesh.geometry.dispose();
        const newGeometry = new THREE.BufferGeometry();
        newGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        newGeometry.setIndex(indices);
        newGeometry.computeVertexNormals();
        trail.mesh.geometry = newGeometry;
        
        const glowRadiusFunc = (t) => {
            const taper = 1 - t;
            const base = 0.06 + boostAmount * 0.04;
            return base * taper * taper;
        };
        
        const glowPositions = [];
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const radius = glowRadiusFunc(t);
            const point = curve.getPointAt(t);
            const normal = frames.normals[i];
            const binormal = frames.binormals[i];
            
            for (let j = 0; j <= radialSegments; j++) {
                const angle = (j / radialSegments) * Math.PI * 2;
                const sin = Math.sin(angle);
                const cos = Math.cos(angle);
                
                const x = point.x + radius * (cos * normal.x + sin * binormal.x);
                const y = point.y + radius * (cos * normal.y + sin * binormal.y);
                const z = point.z + radius * (cos * normal.z + sin * binormal.z);
                
                glowPositions.push(x, y, z);
            }
        }
        
        trail.glowMesh.geometry.dispose();
        const newGlowGeometry = new THREE.BufferGeometry();
        newGlowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(glowPositions, 3));
        newGlowGeometry.setIndex(indices);
        newGlowGeometry.computeVertexNormals();
        trail.glowMesh.geometry = newGlowGeometry;
    }
    
    updateThrusterTrails(deltaTime) {
    }
    
    createThrusterBurst(position, intensity) {
    }
    
    cleanup() {
        this.trails.forEach(trail => {
            this.scene.remove(trail.mesh);
            this.scene.remove(trail.glowMesh);
            trail.mesh.geometry.dispose();
            trail.mesh.material.dispose();
            trail.glowMesh.geometry.dispose();
            trail.glowMesh.material.dispose();
        });
    }
}
