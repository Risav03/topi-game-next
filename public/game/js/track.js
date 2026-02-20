/**
 * Track Generation System
 * Creates procedural endless track segments
 */

import * as THREE from 'three';

export class TrackManager {
    constructor(scene) {
        this.scene = scene;
        this.segments = [];
        this.segmentPool = [];
        
        // Track properties
        this.segmentLength = 50;
        this.trackWidth = 6;
        this.wallHeight = 4;
        this.wallThickness = 0.5;
        
        // Generation settings
        this.visibleSegments = 8;
        this.lastSegmentZ = 0;
        
        // Materials
        this.materials = {
            floor: new THREE.MeshStandardMaterial({
                color: 0x8b7355,
                roughness: 0.9,
                metalness: 0.1
            }),
            floorPattern: new THREE.MeshStandardMaterial({
                color: 0x6b5344,
                roughness: 0.9,
                metalness: 0.1
            }),
            wall: new THREE.MeshStandardMaterial({
                color: 0x5a5a5a,
                roughness: 0.8,
                metalness: 0.2
            }),
            wallTrim: new THREE.MeshStandardMaterial({
                color: 0xc9a227,
                roughness: 0.4,
                metalness: 0.6
            }),
            pillar: new THREE.MeshStandardMaterial({
                color: 0x4a4a4a,
                roughness: 0.7,
                metalness: 0.3
            })
        };
        
        // Create initial pool
        this.initPool();
    }
    
    initPool() {
        for (let i = 0; i < this.visibleSegments + 2; i++) {
            const segment = this.createSegment();
            segment.visible = false;
            this.segmentPool.push(segment);
            this.scene.add(segment);
        }
    }
    
    createSegment() {
        const segment = new THREE.Group();
        
        // Floor
        const floorGeo = new THREE.PlaneGeometry(this.trackWidth, this.segmentLength);
        const floor = new THREE.Mesh(floorGeo, this.materials.floor);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0;
        floor.position.z = -this.segmentLength / 2;
        floor.receiveShadow = true;
        segment.add(floor);
        
        // Floor pattern (center line)
        const patternGeo = new THREE.PlaneGeometry(0.5, this.segmentLength);
        const pattern = new THREE.Mesh(patternGeo, this.materials.floorPattern);
        pattern.rotation.x = -Math.PI / 2;
        pattern.position.y = 0.01;
        pattern.position.z = -this.segmentLength / 2;
        segment.add(pattern);
        
        // Lane dividers
        for (let i = -1; i <= 1; i += 2) {
            const dividerGeo = new THREE.PlaneGeometry(0.1, this.segmentLength);
            const divider = new THREE.Mesh(dividerGeo, this.materials.wallTrim);
            divider.rotation.x = -Math.PI / 2;
            divider.position.set(i * 2, 0.01, -this.segmentLength / 2);
            segment.add(divider);
        }
        
        // Left wall
        const leftWall = this.createWall();
        leftWall.position.set(-this.trackWidth / 2 - this.wallThickness / 2, 0, -this.segmentLength / 2);
        segment.add(leftWall);
        
        // Right wall
        const rightWall = this.createWall();
        rightWall.position.set(this.trackWidth / 2 + this.wallThickness / 2, 0, -this.segmentLength / 2);
        segment.add(rightWall);
        
        // Add pillars at intervals
        const pillarSpacing = 10;
        for (let z = 0; z < this.segmentLength; z += pillarSpacing) {
            // Left pillar
            const leftPillar = this.createPillar();
            leftPillar.position.set(-this.trackWidth / 2 - 0.3, 0, -z);
            segment.add(leftPillar);
            
            // Right pillar
            const rightPillar = this.createPillar();
            rightPillar.position.set(this.trackWidth / 2 + 0.3, 0, -z);
            segment.add(rightPillar);
        }
        
        // Add torches for atmosphere
        this.addTorches(segment);
        
        return segment;
    }
    
    createWall() {
        const wall = new THREE.Group();
        
        // Main wall
        const wallGeo = new THREE.BoxGeometry(this.wallThickness, this.wallHeight, this.segmentLength);
        const wallMesh = new THREE.Mesh(wallGeo, this.materials.wall);
        wallMesh.position.y = this.wallHeight / 2;
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        wall.add(wallMesh);
        
        // Top trim
        const trimGeo = new THREE.BoxGeometry(this.wallThickness + 0.2, 0.3, this.segmentLength);
        const trim = new THREE.Mesh(trimGeo, this.materials.wallTrim);
        trim.position.y = this.wallHeight;
        wall.add(trim);
        
        // Bottom trim
        const bottomTrimGeo = new THREE.BoxGeometry(this.wallThickness + 0.1, 0.2, this.segmentLength);
        const bottomTrim = new THREE.Mesh(bottomTrimGeo, this.materials.wallTrim);
        bottomTrim.position.y = 0.1;
        wall.add(bottomTrim);
        
        return wall;
    }
    
    createPillar() {
        const pillar = new THREE.Group();
        
        // Pillar base
        const baseGeo = new THREE.BoxGeometry(0.8, 0.3, 0.8);
        const base = new THREE.Mesh(baseGeo, this.materials.wallTrim);
        base.position.y = 0.15;
        pillar.add(base);
        
        // Pillar shaft
        const shaftGeo = new THREE.BoxGeometry(0.5, this.wallHeight - 0.6, 0.5);
        const shaft = new THREE.Mesh(shaftGeo, this.materials.pillar);
        shaft.position.y = this.wallHeight / 2;
        shaft.castShadow = true;
        pillar.add(shaft);
        
        // Pillar capital
        const capitalGeo = new THREE.BoxGeometry(0.7, 0.3, 0.7);
        const capital = new THREE.Mesh(capitalGeo, this.materials.wallTrim);
        capital.position.y = this.wallHeight - 0.15;
        pillar.add(capital);
        
        return pillar;
    }
    
    addTorches(segment) {
        const torchSpacing = 20;
        const torchHeight = 2.5;
        
        for (let z = 5; z < this.segmentLength; z += torchSpacing) {
            // Left torch
            const leftTorch = this.createTorch();
            leftTorch.position.set(-this.trackWidth / 2 + 0.3, torchHeight, -z);
            segment.add(leftTorch);
            
            // Right torch
            const rightTorch = this.createTorch();
            rightTorch.position.set(this.trackWidth / 2 - 0.3, torchHeight, -z);
            segment.add(rightTorch);
        }
    }
    
    createTorch() {
        const torch = new THREE.Group();
        
        // Bracket
        const bracketGeo = new THREE.BoxGeometry(0.3, 0.1, 0.4);
        const bracket = new THREE.Mesh(bracketGeo, this.materials.pillar);
        torch.add(bracket);
        
        // Flame (point light)
        const light = new THREE.PointLight(0xff6600, 0.5, 8);
        light.position.y = 0.3;
        torch.add(light);
        
        // Flame mesh (simple)
        const flameGeo = new THREE.ConeGeometry(0.15, 0.4, 8);
        const flameMat = new THREE.MeshBasicMaterial({ 
            color: 0xff6600,
            transparent: true,
            opacity: 0.8
        });
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.y = 0.3;
        torch.add(flame);
        
        return torch;
    }
    
    getSegmentFromPool() {
        for (const segment of this.segmentPool) {
            if (!segment.visible) {
                return segment;
            }
        }
        
        // Expand pool if needed
        const segment = this.createSegment();
        this.segmentPool.push(segment);
        this.scene.add(segment);
        return segment;
    }
    
    /**
     * Generate track segments ahead of the player
     * @param {number} playerZ - Player's current Z position
     */
    generateAhead(playerZ) {
        const aheadDistance = this.segmentLength * this.visibleSegments;
        
        while (this.lastSegmentZ > playerZ - aheadDistance) {
            const segment = this.getSegmentFromPool();
            segment.position.z = this.lastSegmentZ;
            segment.visible = true;
            this.segments.push(segment);
            this.lastSegmentZ -= this.segmentLength;
        }
    }
    
    /**
     * Remove segments behind the player
     * @param {number} playerZ - Player's current Z position
     */
    cleanup(playerZ) {
        const buffer = this.segmentLength * 2;
        
        this.segments = this.segments.filter(segment => {
            if (segment.position.z > playerZ + buffer) {
                segment.visible = false;
                return false;
            }
            return true;
        });
    }
    
    /**
     * Update track generation
     * @param {number} playerZ 
     */
    update(playerZ) {
        this.generateAhead(playerZ);
        this.cleanup(playerZ);
    }
    
    /**
     * Reset track for new game
     */
    reset() {
        for (const segment of this.segments) {
            segment.visible = false;
        }
        this.segments = [];
        this.lastSegmentZ = this.segmentLength;
    }
    
    /**
     * Get the furthest segment Z position
     * @returns {number}
     */
    getFurthestZ() {
        return this.lastSegmentZ;
    }
}
