/**
 * Temple Runner - Main Entry Point
 * Three.js Endless Runner Game
 */

import * as THREE from 'three';
import { Game } from './game.js';
import { Player } from './player.js';
import { TrackManager } from './track.js';
import { ObstaclesManager } from './obstacles.js';
import { CoinsManager } from './coins.js';
import { Controls } from './controls.js';
import { checkCollision } from './collision.js';

class TempleRunner {
    constructor() {
        // Three.js core
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        
        // Game systems
        this.game = null;
        this.player = null;
        this.track = null;
        this.obstacles = null;
        this.coins = null;
        this.controls = null;
        
        // Timing
        this.clock = new THREE.Clock();
        this.elapsedTime = 0;
        
        // Camera settings
        this.cameraOffset = new THREE.Vector3(0, 5, 8);
        this.cameraLookOffset = new THREE.Vector3(0, 1, -10);
        this.baseFOV = 75;
        this.maxFOV = 95;
        
        // Camera shake
        this.cameraShake = 0;
        this.cameraShakeDecay = 5;
        
        // Near miss detection
        this.nearMissThreshold = 2.0;
        this.recentlyPassed = new Set();
        
        this.init();
    }
    
    init() {
        this.setupRenderer();
        this.setupScene();
        this.setupCamera();
        this.setupLighting();
        this.setupFog();
        
        // Initialize game systems
        this.game = new Game();
        this.player = new Player(this.scene);
        this.track = new TrackManager(this.scene);
        this.obstacles = new ObstaclesManager(this.scene);
        this.coins = new CoinsManager(this.scene);
        this.controls = new Controls();
        
        // Set up game callbacks
        this.game.onStart = () => this.onGameStart();
        this.game.onRestart = () => this.onGameRestart();
        this.game.onNearMiss = () => this.onNearMiss();
        
        // Initial track generation
        this.track.generateAhead(0);
        
        // Handle window resize
        window.addEventListener('resize', () => this.onResize());
        
        // Start render loop
        this.animate();
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1;
        
        document.getElementById('game-container').appendChild(this.renderer.domElement);
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e);
    }
    
    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            500
        );
        this.camera.position.set(0, 5, 8);
        this.camera.lookAt(0, 1, -10);
    }
    
    setupLighting() {
        // Ambient light for base illumination
        const ambient = new THREE.AmbientLight(0x404060, 0.5);
        this.scene.add(ambient);
        
        // Main directional light (sun/moon)
        const directional = new THREE.DirectionalLight(0xffeedd, 1);
        directional.position.set(5, 20, 10);
        directional.castShadow = true;
        directional.shadow.mapSize.width = 2048;
        directional.shadow.mapSize.height = 2048;
        directional.shadow.camera.near = 0.5;
        directional.shadow.camera.far = 100;
        directional.shadow.camera.left = -30;
        directional.shadow.camera.right = 30;
        directional.shadow.camera.top = 30;
        directional.shadow.camera.bottom = -30;
        this.scene.add(directional);
        
        // Hemisphere light for sky/ground color variation
        const hemisphere = new THREE.HemisphereLight(0x606080, 0x404020, 0.5);
        this.scene.add(hemisphere);
        
        // Front light to illuminate the player
        const frontLight = new THREE.DirectionalLight(0xffffff, 0.3);
        frontLight.position.set(0, 5, -10);
        this.scene.add(frontLight);
    }
    
    setupFog() {
        // Fog for depth perception and hiding distant geometry
        this.scene.fog = new THREE.Fog(0x1a1a2e, 20, 150);
    }
    
    onGameStart() {
        this.controls.enable();
        this.clock.start();
    }
    
    onGameRestart() {
        // Reset all systems
        this.player.reset();
        this.track.reset();
        this.obstacles.reset();
        this.coins.reset();
        this.controls.enable();
        
        // Regenerate initial track
        this.track.generateAhead(0);
        
        // Reset camera
        this.camera.position.set(0, 5, 8);
        this.camera.fov = this.baseFOV;
        this.camera.updateProjectionMatrix();
        this.cameraShake = 0;
        
        // Reset near miss tracking
        this.recentlyPassed.clear();
        
        // Restart clock
        this.clock.start();
        this.elapsedTime = 0;
    }
    
    update(deltaTime) {
        if (!this.game.isPlaying()) return;
        
        this.elapsedTime += deltaTime;
        
        // Process player input
        const actions = this.controls.consume();
        if (actions.left) this.player.moveLeft();
        if (actions.right) this.player.moveRight();
        if (actions.jump) this.player.jump();
        if (actions.slide) this.player.slide();
        
        // Update game state
        this.game.update(deltaTime);
        const speed = this.game.getSpeed();
        const playerZ = this.game.getPlayerZ();
        
        // Update player
        this.player.update(deltaTime, speed);
        
        // Move player forward (visually the world moves back)
        this.player.mesh.position.z = playerZ;
        
        // Update track
        this.track.update(playerZ);
        
        // Spawn obstacles
        const obstacleZ = this.game.shouldSpawnObstacle();
        if (obstacleZ !== null) {
            this.obstacles.spawnRandom(obstacleZ, this.game.getDifficulty());
        }
        
        // Spawn coins
        const coinZ = this.game.shouldSpawnCoins();
        if (coinZ !== null) {
            const patterns = ['line', 'arc', 'diagonal'];
            const pattern = patterns[Math.floor(Math.random() * patterns.length)];
            const lane = Math.floor(Math.random() * 3) - 1;
            this.coins.spawnPattern(coinZ, lane, pattern, 5);
        }
        
        // Update coins
        this.coins.update(deltaTime, this.elapsedTime);
        
        // Check coin collection
        const collected = this.coins.checkCollection(this.player.getPosition());
        if (collected > 0) {
            this.game.addCoins(collected);
        }
        
        // Check obstacle collisions and near misses
        const hitbox = this.player.getHitbox();
        this.player.mesh.updateMatrixWorld(true);
        
        let collided = false;
        const playerPos = this.player.getPosition();
        
        for (const obstacle of this.obstacles.getActiveObstacles()) {
            if (checkCollision(hitbox, obstacle, 0.15)) {
                collided = true;
                this.onCollision();
                break;
            }
            
            // Near miss detection - check if obstacle just passed player
            const obstacleId = obstacle.uuid;
            const obstacleZ = obstacle.parent ? obstacle.parent.position.z + obstacle.position.z : obstacle.position.z;
            
            // Check if obstacle is right behind player (just passed)
            if (obstacleZ > playerPos.z && obstacleZ < playerPos.z + 3) {
                // Check horizontal proximity
                const obstacleX = obstacle.parent ? obstacle.parent.position.x + obstacle.position.x : obstacle.position.x;
                const horizontalDist = Math.abs(playerPos.x - obstacleX);
                
                if (horizontalDist < this.nearMissThreshold && !this.recentlyPassed.has(obstacleId)) {
                    this.recentlyPassed.add(obstacleId);
                    this.game.registerNearMiss();
                }
            }
        }
        
        // Clear old entries from recently passed
        if (this.recentlyPassed.size > 20) {
            this.recentlyPassed.clear();
        }
        
        // Cleanup passed objects
        this.obstacles.cleanup(playerZ);
        this.coins.cleanup(playerZ);
        
        // Update camera
        this.updateCamera(playerZ, deltaTime);
    }
    
    updateCamera(playerZ, deltaTime) {
        // Fixed camera follow - no dynamic effects
        const targetX = this.player.mesh.position.x * 0.3;
        const targetY = 5 + (this.player.mesh.position.y - 0.75) * 0.5;
        const targetZ = playerZ + this.cameraOffset.z;
        
        this.camera.position.x = THREE.MathUtils.lerp(
            this.camera.position.x,
            targetX,
            8 * deltaTime
        );
        this.camera.position.y = THREE.MathUtils.lerp(
            this.camera.position.y,
            targetY,
            8 * deltaTime
        );
        this.camera.position.z = targetZ; // Direct assignment - no lerp
        
        // Look ahead
        const lookTarget = new THREE.Vector3(
            this.player.mesh.position.x * 0.5,
            1,
            playerZ + this.cameraLookOffset.z
        );
        this.camera.lookAt(lookTarget);
    }
    
    onNearMiss() {
        // No camera effects
    }
    
    onCollision() {
        this.controls.disable();
        this.game.gameOver();
        
        // Collision feedback - flash screen
        const flash = document.createElement('div');
        flash.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 0, 0, 0.3);
            pointer-events: none;
            z-index: 1000;
            animation: flash 0.3s ease-out forwards;
        `;
        document.body.appendChild(flash);
        
        // Add flash animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes flash {
                0% { opacity: 1; }
                100% { opacity: 0; }
            }
        `;
        document.head.appendChild(style);
        
        setTimeout(() => {
            flash.remove();
            style.remove();
        }, 300);
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = Math.min(this.clock.getDelta(), 0.1);
        
        this.update(deltaTime);
        this.renderer.render(this.scene, this.camera);
    }
    
    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// Start the game
window.addEventListener('DOMContentLoaded', () => {
    new TempleRunner();
});
