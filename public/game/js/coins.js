/**
 * Coins System
 * Handles coin spawning, animation, and collection
 */

import * as THREE from 'three';

export class CoinsManager {
    constructor(scene) {
        this.scene = scene;
        this.coins = [];
        this.coinPool = [];
        this.poolSize = 50;
        
        // Coin properties
        this.coinRadius = 0.4;
        this.coinThickness = 0.1;
        this.rotationSpeed = 3;
        this.bobSpeed = 2;
        this.bobAmount = 0.2;
        
        // Coin material (golden)
        this.coinMaterial = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            metalness: 0.8,
            roughness: 0.2,
            emissive: 0xffa500,
            emissiveIntensity: 0.3
        });
        
        // Coin geometry
        this.coinGeometry = new THREE.CylinderGeometry(
            this.coinRadius,
            this.coinRadius,
            this.coinThickness,
            16
        );
        
        this.initPool();
    }
    
    initPool() {
        for (let i = 0; i < this.poolSize; i++) {
            const coin = this.createCoin();
            coin.visible = false;
            this.coinPool.push(coin);
            this.scene.add(coin);
        }
    }
    
    createCoin() {
        const coin = new THREE.Mesh(this.coinGeometry, this.coinMaterial);
        coin.rotation.x = Math.PI / 2; // Rotate to face player
        coin.castShadow = true;
        coin.userData = {
            collected: false,
            baseY: 0,
            phase: Math.random() * Math.PI * 2
        };
        return coin;
    }
    
    getCoinFromPool() {
        for (const coin of this.coinPool) {
            if (!coin.visible) {
                return coin;
            }
        }
        // Expand pool if needed
        const coin = this.createCoin();
        this.coinPool.push(coin);
        this.scene.add(coin);
        return coin;
    }
    
    /**
     * Spawn coins in a pattern
     * @param {number} z - Start Z position
     * @param {number} lane - Lane (-1, 0, 1)
     * @param {string} pattern - Pattern type ('line', 'arc', 'random')
     * @param {number} count - Number of coins
     */
    spawnPattern(z, lane, pattern = 'line', count = 5) {
        const laneX = lane * 2;
        const baseY = 1;
        const spacing = 3;
        
        switch (pattern) {
            case 'line':
                for (let i = 0; i < count; i++) {
                    this.spawnCoin(laneX, baseY, z - i * spacing);
                }
                break;
                
            case 'arc':
                for (let i = 0; i < count; i++) {
                    const arcY = baseY + Math.sin(i / count * Math.PI) * 2;
                    this.spawnCoin(laneX, arcY, z - i * spacing);
                }
                break;
                
            case 'diagonal':
                const lanes = [-1, 0, 1];
                for (let i = 0; i < count; i++) {
                    const currentLane = lanes[i % 3];
                    this.spawnCoin(currentLane * 2, baseY, z - i * spacing);
                }
                break;
                
            case 'random':
                for (let i = 0; i < count; i++) {
                    const randLane = (Math.floor(Math.random() * 3) - 1) * 2;
                    this.spawnCoin(randLane, baseY, z - i * spacing);
                }
                break;
        }
    }
    
    spawnCoin(x, y, z) {
        const coin = this.getCoinFromPool();
        coin.position.set(x, y, z);
        coin.userData.collected = false;
        coin.userData.baseY = y;
        coin.userData.phase = Math.random() * Math.PI * 2;
        coin.scale.set(1, 1, 1);
        coin.visible = true;
        this.coins.push(coin);
    }
    
    /**
     * Update coins animation
     * @param {number} deltaTime 
     * @param {number} time - Total elapsed time
     */
    update(deltaTime, time) {
        for (const coin of this.coins) {
            if (!coin.visible || coin.userData.collected) continue;
            
            // Rotate coin
            coin.rotation.z += this.rotationSpeed * deltaTime;
            
            // Bob up and down
            coin.position.y = coin.userData.baseY + 
                Math.sin(time * this.bobSpeed + coin.userData.phase) * this.bobAmount;
        }
        
        // Update collection animations
        this.updateCollectionAnimations();
    }
    
    /**
     * Check if player collects any coins
     * @param {THREE.Vector3} playerPos 
     * @param {number} collectRadius 
     * @returns {number} Number of coins collected
     */
    checkCollection(playerPos, collectRadius = 1.5) {
        let collected = 0;
        
        for (const coin of this.coins) {
            if (!coin.visible || coin.userData.collected) continue;
            
            const dx = coin.position.x - playerPos.x;
            const dy = coin.position.y - playerPos.y;
            const dz = coin.position.z - playerPos.z;
            const distSq = dx * dx + dy * dy + dz * dz;
            
            if (distSq < collectRadius * collectRadius) {
                this.collectCoin(coin);
                collected++;
            }
        }
        
        return collected;
    }
    
    collectCoin(coin) {
        coin.userData.collected = true;
        coin.userData.collectTime = performance.now();
        coin.userData.collecting = true;
    }
    
    /**
     * Update collection animations (called from main update loop)
     */
    updateCollectionAnimations() {
        const duration = 150;
        const now = performance.now();
        
        for (const coin of this.coins) {
            if (!coin.userData.collecting) continue;
            
            const elapsed = now - coin.userData.collectTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Scale up and move up
            const scale = 1 + progress * 0.5;
            coin.scale.set(scale, scale, scale);
            coin.position.y += 0.15;
            
            if (progress >= 1) {
                coin.visible = false;
                coin.scale.set(1, 1, 1);
                coin.userData.collecting = false;
            }
        }
    }
    
    /**
     * Remove coins that are behind the player
     * @param {number} playerZ 
     * @param {number} buffer 
     */
    cleanup(playerZ, buffer = 20) {
        this.coins = this.coins.filter(coin => {
            if (coin.position.z > playerZ + buffer) {
                coin.visible = false;
                return false;
            }
            return true;
        });
    }
    
    reset() {
        for (const coin of this.coins) {
            coin.visible = false;
            coin.userData.collected = false;
            coin.userData.collecting = false;
            coin.scale.set(1, 1, 1);
        }
        this.coins = [];
    }
}
