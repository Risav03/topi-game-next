/**
 * Game State Manager
 * Handles game states, scoring, and difficulty progression
 */

// Simple lerp utility
function lerp(a, b, t) {
    return a + (b - a) * t;
}

export const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    GAMEOVER: 'gameover'
};

export class Game {
    constructor() {
        this.state = GameState.MENU;
        
        // Score tracking
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.bonusScore = 0; // Separate bonus from near misses etc
        
        // Multiplier system
        this.multiplier = 1;
        this.maxMultiplier = 5;
        this.multiplierProgress = 0;
        this.multiplierThreshold = 400; // Distance to increase multiplier (was 100)
        this.lastMultiplierDistance = 0;
        
        // Near miss tracking
        this.nearMissBonus = 50;
        this.lastNearMissTime = 0;
        this.nearMissCooldown = 500; // ms
        
        // Speed and difficulty - smooth progression only
        this.baseSpeed = 18;
        this.currentSpeed = this.baseSpeed;
        this.maxSpeed = 55;
        this.speedIncreaseRate = 0.3; // Very gradual speed increase
        
        // Difficulty phases
        this.phases = [
            { distance: 0, name: 'WARM UP', speedMod: 1.0 },
            { distance: 200, name: 'GETTING STARTED', speedMod: 1.1 },
            { distance: 500, name: 'PICKING UP PACE', speedMod: 1.25 },
            { distance: 1000, name: 'INTENSE', speedMod: 1.4 },
            { distance: 2000, name: 'EXTREME', speedMod: 1.6 },
            { distance: 3500, name: 'INSANE', speedMod: 1.8 },
            { distance: 5000, name: 'LEGENDARY', speedMod: 2.0 }
        ];
        this.currentPhase = 0;
        
        // Milestones - only major distances
        this.milestones = [500, 1000, 2000, 5000, 10000];
        this.nextMilestoneIndex = 0;
        
        // Obstacle spawning - gets tighter over time
        this.lastObstacleZ = -50;
        this.baseMinSpacing = 28;
        this.baseMaxSpacing = 45;
        this.minObstacleSpacing = this.baseMinSpacing;
        this.maxObstacleSpacing = this.baseMaxSpacing;
        
        // Coin spawning
        this.lastCoinZ = -30;
        this.baseCoinSpacing = 35;
        this.coinSpacing = this.baseCoinSpacing;
        
        // UI Elements
        this.ui = {
            score: document.getElementById('score'),
            coins: document.getElementById('coins'),
            multiplier: document.getElementById('multiplier'),
            multiplierValue: document.getElementById('multiplier-value'),
            speedBar: document.getElementById('speed-bar'),
            speedText: document.getElementById('speed-text'),
            milestone: document.getElementById('milestone'),
            milestoneText: document.getElementById('milestone-text'),
            nearMiss: document.getElementById('near-miss'),
            startScreen: document.getElementById('start-screen'),
            gameoverScreen: document.getElementById('gameover-screen'),
            finalDistance: document.getElementById('final-distance'),
            finalCoins: document.getElementById('final-coins'),
            finalScore: document.getElementById('final-score'),
            startBtn: document.getElementById('start-btn'),
            restartBtn: document.getElementById('restart-btn')
        };
        
        // Callbacks
        this.onStart = null;
        this.onRestart = null;
        this.onNearMiss = null;
        
        this.setupUI();
    }
    
    setupUI() {
        this.ui.startBtn.addEventListener('click', () => {
            this.start();
        });
        
        this.ui.restartBtn.addEventListener('click', () => {
            this.restart();
        });
        
        // Allow starting with any key
        document.addEventListener('keydown', (e) => {
            if (this.state === GameState.MENU && e.code === 'Space') {
                this.start();
            }
        });
        
        // Listen for messages from parent window (for Farcaster Mini App integration)
        window.addEventListener('message', (event) => {
            if (event.data?.type === 'RESTART_GAME') {
                this.restart();
            }
        });
    }
    
    start() {
        if (this.state !== GameState.MENU) return;
        
        this.state = GameState.PLAYING;
        this.ui.startScreen.classList.add('hidden');
        
        if (this.onStart) {
            this.onStart();
        }
    }
    
    restart() {
        this.reset();
        this.state = GameState.PLAYING;
        this.ui.gameoverScreen.classList.add('hidden');
        
        if (this.onRestart) {
            this.onRestart();
        }
    }
    
    gameOver() {
        if (this.state !== GameState.PLAYING) return;
        
        this.state = GameState.GAMEOVER;
        this.calculateFinalScore();
        
        // Update game over screen
        this.ui.finalDistance.textContent = Math.floor(this.distance);
        this.ui.finalCoins.textContent = this.coins;
        this.ui.finalScore.textContent = this.score;
        
        // Show multiplier achieved
        const finalMultiplier = document.getElementById('final-multiplier');
        if (finalMultiplier) {
            finalMultiplier.textContent = this.multiplier.toFixed(1);
        }
        
        // Send game over data to parent window (for Farcaster Mini App integration)
        if (window.parent !== window) {
            window.parent.postMessage({
                type: 'GAME_OVER',
                score: this.score,
                coins: this.coins,
                distance: Math.floor(this.distance)
            }, '*');
        }
        
        this.ui.gameoverScreen.classList.remove('hidden');
    }
    
    calculateFinalScore() {
        this.score = Math.floor(this.distance * this.multiplier) + (this.coins * 10 * this.multiplier) + this.bonusScore;
    }
    
    /**
     * Update game state
     * @param {number} deltaTime 
     */
    update(deltaTime) {
        if (this.state !== GameState.PLAYING) return;
        
        // Update distance
        this.distance += this.currentSpeed * deltaTime;
        
        // Smooth speed increase - no sudden jumps
        const targetSpeed = this.baseSpeed + (this.distance / 100) * this.speedIncreaseRate;
        this.currentSpeed = lerp(this.currentSpeed, Math.min(this.maxSpeed, targetSpeed), deltaTime * 0.5);
        
        // Very gradual obstacle spacing reduction
        const spacingReduction = Math.min(0.3, this.distance / 8000);
        this.minObstacleSpacing = this.baseMinSpacing * (1 - spacingReduction);
        this.maxObstacleSpacing = this.baseMaxSpacing * (1 - spacingReduction * 0.5);
        
        // More coins at higher speeds (reward for surviving)
        this.coinSpacing = Math.max(25, this.baseCoinSpacing - (this.currentSpeed - this.baseSpeed) * 0.2);
        
        // Update multiplier progress
        this.updateMultiplier();
        
        // Check milestones
        this.checkMilestones();
        
        // Update UI
        this.updateUI();
    }
    
    updatePhase() {
        // Removed - no more phase jumps
    }
    
    updateMultiplier() {
        // Increase multiplier based on survival distance
        if (this.distance - this.lastMultiplierDistance >= this.multiplierThreshold) {
            this.lastMultiplierDistance = this.distance;
            if (this.multiplier < this.maxMultiplier) {
                this.multiplier = Math.min(this.maxMultiplier, this.multiplier + 0.5);
                this.showMultiplierToast();
            }
        }
    }
    
    showMultiplierToast() {
        if (this.multiplier > 1) {
            this.ui.multiplierValue.textContent = this.multiplier.toFixed(1);
            this.ui.multiplier.classList.remove('hidden');
            
            // Auto-hide after delay
            clearTimeout(this.multiplierTimeout);
            this.multiplierTimeout = setTimeout(() => {
                this.ui.multiplier.classList.add('hidden');
            }, 2000);
        }
    }
    
    updateMultiplierUI() {
        // Now only used for hiding on reset
        this.ui.multiplier.classList.add('hidden');
    }
    
    checkMilestones() {
        if (this.nextMilestoneIndex < this.milestones.length) {
            const milestone = this.milestones[this.nextMilestoneIndex];
            if (this.distance >= milestone) {
                this.showMilestone(`${milestone}m`);
                this.nextMilestoneIndex++;
            }
        }
    }
    
    showMilestone(text) {
        // Clear any pending hide
        clearTimeout(this.milestoneTimeout);
        
        this.ui.milestoneText.textContent = text;
        this.ui.milestone.classList.remove('hidden', 'fade-out');
        
        // Start fade out after delay
        this.milestoneTimeout = setTimeout(() => {
            this.ui.milestone.classList.add('fade-out');
            setTimeout(() => {
                this.ui.milestone.classList.add('hidden');
                this.ui.milestone.classList.remove('fade-out');
            }, 300);
        }, 1200);
    }
    
    /**
     * Register a near miss (close call with obstacle)
     */
    registerNearMiss() {
        // Disabled - no longer shows UI or gives bonus
    }
    
    /**
     * Called when player gets hit - reduces multiplier
     */
    onHit() {
        this.multiplier = 1;
        this.updateMultiplierUI();
    }
    
    updateUI() {
        this.ui.score.textContent = Math.floor(this.distance);
        this.ui.coins.textContent = this.coins;
        
        // Update speed indicator
        const speedPercent = ((this.currentSpeed - this.baseSpeed) / (this.maxSpeed - this.baseSpeed)) * 100;
        this.ui.speedBar.style.setProperty('--speed-percent', `${speedPercent}%`);
        
        // Speed text
        if (speedPercent < 20) this.ui.speedText.textContent = 'SLOW';
        else if (speedPercent < 40) this.ui.speedText.textContent = 'NORMAL';
        else if (speedPercent < 60) this.ui.speedText.textContent = 'FAST';
        else if (speedPercent < 80) this.ui.speedText.textContent = 'BLAZING';
        else this.ui.speedText.textContent = 'INSANE';
    }
    
    /**
     * Add collected coins
     * @param {number} count 
     */
    addCoins(count) {
        this.coins += count;
        this.updateUI();
    }
    
    /**
     * Get current game speed
     * @returns {number}
     */
    getSpeed() {
        return this.currentSpeed;
    }
    
    /**
     * Get player Z position (negative, moving forward)
     * @returns {number}
     */
    getPlayerZ() {
        return -this.distance;
    }
    
    /**
     * Check if should spawn obstacle
     * @returns {number|null} Z position for new obstacle, or null
     */
    shouldSpawnObstacle() {
        const playerZ = this.getPlayerZ();
        const spawnDistance = 100;
        
        if (this.lastObstacleZ > playerZ - spawnDistance) {
            const spacing = this.minObstacleSpacing + 
                Math.random() * (this.maxObstacleSpacing - this.minObstacleSpacing);
            
            // Decrease spacing as speed increases (harder)
            const difficultyMod = 1 - ((this.currentSpeed - this.baseSpeed) / (this.maxSpeed - this.baseSpeed)) * 0.3;
            const adjustedSpacing = spacing * difficultyMod;
            
            this.lastObstacleZ -= adjustedSpacing;
            return this.lastObstacleZ;
        }
        return null;
    }
    
    /**
     * Check if should spawn coins
     * @returns {number|null} Z position for new coins, or null
     */
    shouldSpawnCoins() {
        const playerZ = this.getPlayerZ();
        const spawnDistance = 80;
        
        if (this.lastCoinZ > playerZ - spawnDistance) {
            this.lastCoinZ -= this.coinSpacing;
            return this.lastCoinZ;
        }
        return null;
    }
    
    /**
     * Get current difficulty (0-1) - smooth curve based on distance
     * @returns {number}
     */
    getDifficulty() {
        // Smooth curve: starts slow, increases gradually
        // Reaches 0.5 at ~2000m, 0.8 at ~5000m, never quite hits 1.0
        return 1 - Math.exp(-this.distance / 4000);
    }
    
    reset() {
        this.distance = 0;
        this.coins = 0;
        this.score = 0;
        this.bonusScore = 0;
        this.currentSpeed = this.baseSpeed;
        this.lastObstacleZ = -50;
        this.lastCoinZ = -30;
        
        // Reset multiplier
        this.multiplier = 1;
        this.lastMultiplierDistance = 0;
        this.multiplierProgress = 0;
        
        // Reset phase
        this.currentPhase = 0;
        this.nextMilestoneIndex = 0;
        
        // Reset spacing
        this.minObstacleSpacing = this.baseMinSpacing;
        this.maxObstacleSpacing = this.baseMaxSpacing;
        this.coinSpacing = this.baseCoinSpacing;
        
        // Hide UI elements
        this.ui.multiplier.classList.add('hidden');
        this.ui.milestone.classList.add('hidden');
        this.ui.nearMiss.classList.add('hidden');
        
        this.updateUI();
    }
    
    isPlaying() {
        return this.state === GameState.PLAYING;
    }
}
