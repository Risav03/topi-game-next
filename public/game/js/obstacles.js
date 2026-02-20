/**
 * Obstacles System
 * Handles obstacle spawning, types, and management
 */

import * as THREE from 'three';

// Obstacle types
export const ObstacleType = {
    LOW_BARRIER: 'low',      // Jump over
    HIGH_BARRIER: 'high',    // Slide under
    LEFT_WALL: 'left',       // Avoid by going right
    RIGHT_WALL: 'right',     // Avoid by going left
    MIDDLE_WALL: 'middle'    // Avoid by going left or right
};

export class ObstaclesManager {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.obstaclePool = new Map();
        
        // Materials
        this.materials = {
            stone: new THREE.MeshStandardMaterial({
                color: 0x5a5a5a,
                roughness: 0.8,
                metalness: 0.2
            }),
            gold: new THREE.MeshStandardMaterial({
                color: 0xc9a227,
                roughness: 0.4,
                metalness: 0.6
            }),
            danger: new THREE.MeshStandardMaterial({
                color: 0x8b0000,
                roughness: 0.6,
                metalness: 0.3
            })
        };
        
        this.initPools();
    }
    
    initPools() {
        const poolSize = 10;
        
        // Create pools for each obstacle type
        for (const type of Object.values(ObstacleType)) {
            this.obstaclePool.set(type, []);
            for (let i = 0; i < poolSize; i++) {
                const obstacle = this.createObstacle(type);
                obstacle.visible = false;
                this.obstaclePool.get(type).push(obstacle);
                this.scene.add(obstacle);
            }
        }
    }
    
    createObstacle(type) {
        let geometry, material, mesh;
        const group = new THREE.Group();
        
        switch (type) {
            case ObstacleType.LOW_BARRIER:
                // Low barrier to jump over
                geometry = new THREE.BoxGeometry(5, 1, 0.8);
                mesh = new THREE.Mesh(geometry, this.materials.stone);
                mesh.position.y = 0.5;
                group.add(mesh);
                
                // Decorative top
                const topGeo = new THREE.BoxGeometry(5.2, 0.2, 1);
                const topMesh = new THREE.Mesh(topGeo, this.materials.gold);
                topMesh.position.y = 1.1;
                group.add(topMesh);
                break;
                
            case ObstacleType.HIGH_BARRIER:
                // High barrier to slide under (gate-like)
                const pillarGeo = new THREE.BoxGeometry(0.5, 4, 0.5);
                
                // Left pillar
                const leftPillar = new THREE.Mesh(pillarGeo, this.materials.stone);
                leftPillar.position.set(-2.5, 2, 0);
                group.add(leftPillar);
                
                // Right pillar
                const rightPillar = new THREE.Mesh(pillarGeo, this.materials.stone);
                rightPillar.position.set(2.5, 2, 0);
                group.add(rightPillar);
                
                // Top beam (the actual obstacle)
                const beamGeo = new THREE.BoxGeometry(5.5, 1.5, 0.6);
                const beam = new THREE.Mesh(beamGeo, this.materials.danger);
                beam.position.y = 2.5;
                group.add(beam);
                break;
                
            case ObstacleType.LEFT_WALL:
                // Wall on left side
                geometry = new THREE.BoxGeometry(2.5, 3, 0.8);
                mesh = new THREE.Mesh(geometry, this.materials.stone);
                mesh.position.set(-1.75, 1.5, 0);
                group.add(mesh);
                
                // Warning stripes
                const stripeGeo1 = new THREE.BoxGeometry(0.2, 3, 0.85);
                const stripe1 = new THREE.Mesh(stripeGeo1, this.materials.danger);
                stripe1.position.set(-0.5, 1.5, 0);
                group.add(stripe1);
                break;
                
            case ObstacleType.RIGHT_WALL:
                // Wall on right side
                geometry = new THREE.BoxGeometry(2.5, 3, 0.8);
                mesh = new THREE.Mesh(geometry, this.materials.stone);
                mesh.position.set(1.75, 1.5, 0);
                group.add(mesh);
                
                // Warning stripes
                const stripeGeo2 = new THREE.BoxGeometry(0.2, 3, 0.85);
                const stripe2 = new THREE.Mesh(stripeGeo2, this.materials.danger);
                stripe2.position.set(0.5, 1.5, 0);
                group.add(stripe2);
                break;
                
            case ObstacleType.MIDDLE_WALL:
                // Wall in the middle
                geometry = new THREE.BoxGeometry(2, 3, 0.8);
                mesh = new THREE.Mesh(geometry, this.materials.stone);
                mesh.position.set(0, 1.5, 0);
                group.add(mesh);
                
                // Top decoration
                const midTopGeo = new THREE.ConeGeometry(1.2, 1, 4);
                const midTop = new THREE.Mesh(midTopGeo, this.materials.gold);
                midTop.position.y = 3.5;
                midTop.rotation.y = Math.PI / 4;
                group.add(midTop);
                break;
        }
        
        group.userData = {
            type: type,
            active: false
        };
        
        // Enable shadows for all children
        group.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        
        return group;
    }
    
    getFromPool(type) {
        const pool = this.obstaclePool.get(type);
        for (const obstacle of pool) {
            if (!obstacle.visible) {
                return obstacle;
            }
        }
        
        // Expand pool if needed
        const obstacle = this.createObstacle(type);
        pool.push(obstacle);
        this.scene.add(obstacle);
        return obstacle;
    }
    
    /**
     * Spawn an obstacle at a position
     * @param {string} type - ObstacleType
     * @param {number} z - Z position
     * @param {number} lane - Lane offset (-1, 0, 1) - only for wall types
     */
    spawn(type, z, lane = 0) {
        const obstacle = this.getFromPool(type);
        obstacle.position.set(lane * 2, 0, z);
        obstacle.visible = true;
        obstacle.userData.active = true;
        this.obstacles.push(obstacle);
        return obstacle;
    }
    
    /**
     * Spawn a random obstacle configuration
     * Ensures obstacles are always passable with proper reactions
     * @param {number} z - Z position
     * @param {number} difficulty - 0-1, affects obstacle complexity
     */
    spawnRandom(z, difficulty = 0.5) {
        // Track last obstacle type to avoid impossible sequences
        const lastType = this.lastObstacleType || null;
        
        // Easy patterns (always available)
        const easyPatterns = [
            { type: 'single', obstacles: [{ type: ObstacleType.LEFT_WALL }] },
            { type: 'single', obstacles: [{ type: ObstacleType.RIGHT_WALL }] },
            { type: 'single', obstacles: [{ type: ObstacleType.MIDDLE_WALL }] },
            { type: 'jump', obstacles: [{ type: ObstacleType.LOW_BARRIER }] },
            { type: 'slide', obstacles: [{ type: ObstacleType.HIGH_BARRIER }] },
        ];
        
        // Medium difficulty patterns
        const mediumPatterns = [
            // Two walls leaving one lane open
            { type: 'single', obstacles: [
                { type: ObstacleType.LEFT_WALL },
                { type: ObstacleType.MIDDLE_WALL }
            ]}, // Right lane open
            { type: 'single', obstacles: [
                { type: ObstacleType.RIGHT_WALL },
                { type: ObstacleType.MIDDLE_WALL }
            ]}, // Left lane open
            { type: 'single', obstacles: [
                { type: ObstacleType.LEFT_WALL },
                { type: ObstacleType.RIGHT_WALL }
            ]}, // Center lane open
        ];
        
        // Hard patterns - require quick reactions
        const hardPatterns = [
            // Jump then dodge
            { type: 'combo', obstacles: [
                { type: ObstacleType.LOW_BARRIER },
            ], followUp: { type: ObstacleType.LEFT_WALL, offset: -18 }},
            { type: 'combo', obstacles: [
                { type: ObstacleType.LOW_BARRIER },
            ], followUp: { type: ObstacleType.RIGHT_WALL, offset: -18 }},
            // Slide then dodge
            { type: 'combo', obstacles: [
                { type: ObstacleType.HIGH_BARRIER },
            ], followUp: { type: ObstacleType.MIDDLE_WALL, offset: -20 }},
            // Zigzag walls
            { type: 'zigzag', obstacles: [
                { type: ObstacleType.LEFT_WALL },
            ], followUp: { type: ObstacleType.RIGHT_WALL, offset: -16 }},
            { type: 'zigzag', obstacles: [
                { type: ObstacleType.RIGHT_WALL },
            ], followUp: { type: ObstacleType.LEFT_WALL, offset: -16 }},
        ];
        
        // Extreme patterns
        const extremePatterns = [
            // Triple sequence
            { type: 'sequence', obstacles: [
                { type: ObstacleType.LEFT_WALL },
            ], followUps: [
                { type: ObstacleType.RIGHT_WALL, offset: -14 },
                { type: ObstacleType.LOW_BARRIER, offset: -28 }
            ]},
            // Slide then jump
            { type: 'sequence', obstacles: [
                { type: ObstacleType.HIGH_BARRIER },
            ], followUps: [
                { type: ObstacleType.LOW_BARRIER, offset: -22 }
            ]},
        ];
        
        // Select pattern pool based on difficulty - gradual unlocks
        let patterns = [...easyPatterns];
        
        // Medium patterns unlock gradually starting at 0.25
        if (difficulty >= 0.25) {
            patterns = patterns.concat(mediumPatterns);
        }
        // Hard patterns unlock gradually starting at 0.5
        if (difficulty >= 0.5) {
            patterns = patterns.concat(hardPatterns);
        }
        // Extreme patterns only at very high difficulty
        if (difficulty >= 0.8) {
            patterns = patterns.concat(extremePatterns);
        }
        
        // Filter out action combos after recent action
        if (lastType === 'jump' || lastType === 'slide' || lastType === 'combo' || lastType === 'sequence') {
            patterns = patterns.filter(p => p.type === 'single' || p.type === 'zigzag');
        }
        
        // Select random pattern
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        
        // Spawn primary obstacles
        for (const obs of pattern.obstacles) {
            this.spawn(obs.type, z, obs.lane || 0);
        }
        
        // Spawn follow-up obstacle if pattern has one
        if (pattern.followUp) {
            this.spawn(pattern.followUp.type, z + pattern.followUp.offset, pattern.followUp.lane || 0);
        }
        
        // Spawn multiple follow-ups for sequence patterns
        if (pattern.followUps) {
            for (const followUp of pattern.followUps) {
                this.spawn(followUp.type, z + followUp.offset, followUp.lane || 0);
            }
        }
        
        // Remember this pattern type
        this.lastObstacleType = pattern.type;
    }
    
    /**
     * Check collision with player
     * @param {THREE.Object3D} player 
     * @param {Function} collisionChecker 
     * @returns {boolean} True if collision detected
     */
    checkCollisions(player, collisionChecker) {
        for (const obstacle of this.obstacles) {
            if (!obstacle.visible || !obstacle.userData.active) continue;
            
            // Check each mesh in the obstacle group
            for (const child of obstacle.children) {
                if (child instanceof THREE.Mesh) {
                    // Update world matrix for accurate collision
                    child.updateMatrixWorld();
                    if (collisionChecker(player, child)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    /**
     * Get active obstacles for collision checking
     * @returns {Array} Array of obstacle meshes
     */
    getActiveObstacles() {
        const meshes = [];
        for (const obstacle of this.obstacles) {
            if (!obstacle.visible || !obstacle.userData.active) continue;
            obstacle.children.forEach(child => {
                if (child instanceof THREE.Mesh) {
                    meshes.push(child);
                }
            });
        }
        return meshes;
    }
    
    /**
     * Remove obstacles behind the player
     * @param {number} playerZ 
     * @param {number} buffer 
     */
    cleanup(playerZ, buffer = 20) {
        this.obstacles = this.obstacles.filter(obstacle => {
            if (obstacle.position.z > playerZ + buffer) {
                obstacle.visible = false;
                obstacle.userData.active = false;
                return false;
            }
            return true;
        });
    }
    
    reset() {
        for (const obstacle of this.obstacles) {
            obstacle.visible = false;
            obstacle.userData.active = false;
        }
        this.obstacles = [];
        this.lastObstacleType = null;
    }
}
