/**
 * Controls Handler
 * Manages keyboard and touch input for the game
 */

export class Controls {
    constructor() {
        this.actions = {
            left: false,
            right: false,
            jump: false,
            slide: false
        };
        
        // Touch tracking
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchStartTime = 0;
        this.minSwipeDistance = 50;
        this.maxSwipeTime = 300;
        
        // Debounce timers
        this.lastActionTime = {
            left: 0,
            right: 0,
            jump: 0,
            slide: 0
        };
        this.debounceDelay = 200; // ms
        
        this.enabled = false;
        
        this.setupKeyboard();
        this.setupTouch();
    }
    
    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (!this.enabled) return;
            
            const now = Date.now();
            
            switch (e.code) {
                case 'ArrowLeft':
                case 'KeyA':
                    if (now - this.lastActionTime.left > this.debounceDelay) {
                        this.actions.left = true;
                        this.lastActionTime.left = now;
                    }
                    break;
                case 'ArrowRight':
                case 'KeyD':
                    if (now - this.lastActionTime.right > this.debounceDelay) {
                        this.actions.right = true;
                        this.lastActionTime.right = now;
                    }
                    break;
                case 'ArrowUp':
                case 'KeyW':
                case 'Space':
                    if (now - this.lastActionTime.jump > this.debounceDelay) {
                        this.actions.jump = true;
                        this.lastActionTime.jump = now;
                    }
                    e.preventDefault();
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    if (now - this.lastActionTime.slide > this.debounceDelay) {
                        this.actions.slide = true;
                        this.lastActionTime.slide = now;
                    }
                    break;
            }
        });
    }
    
    setupTouch() {
        const container = document.getElementById('game-container');
        
        container.addEventListener('touchstart', (e) => {
            if (!this.enabled) return;
            
            const touch = e.touches[0];
            this.touchStartX = touch.clientX;
            this.touchStartY = touch.clientY;
            this.touchStartTime = Date.now();
        }, { passive: true });
        
        container.addEventListener('touchend', (e) => {
            if (!this.enabled) return;
            
            const touch = e.changedTouches[0];
            const deltaX = touch.clientX - this.touchStartX;
            const deltaY = touch.clientY - this.touchStartY;
            const deltaTime = Date.now() - this.touchStartTime;
            
            // Check if it's a valid swipe
            if (deltaTime > this.maxSwipeTime) return;
            
            const absX = Math.abs(deltaX);
            const absY = Math.abs(deltaY);
            
            const now = Date.now();
            
            // Determine swipe direction
            if (absX > absY && absX > this.minSwipeDistance) {
                // Horizontal swipe
                if (deltaX > 0 && now - this.lastActionTime.right > this.debounceDelay) {
                    this.actions.right = true;
                    this.lastActionTime.right = now;
                } else if (deltaX < 0 && now - this.lastActionTime.left > this.debounceDelay) {
                    this.actions.left = true;
                    this.lastActionTime.left = now;
                }
            } else if (absY > this.minSwipeDistance) {
                // Vertical swipe
                if (deltaY < 0 && now - this.lastActionTime.jump > this.debounceDelay) {
                    this.actions.jump = true;
                    this.lastActionTime.jump = now;
                } else if (deltaY > 0 && now - this.lastActionTime.slide > this.debounceDelay) {
                    this.actions.slide = true;
                    this.lastActionTime.slide = now;
                }
            }
        }, { passive: true });
    }
    
    enable() {
        this.enabled = true;
    }
    
    disable() {
        this.enabled = false;
        this.resetActions();
    }
    
    /**
     * Get current actions and reset them
     * @returns {Object} Current action states
     */
    consume() {
        const consumed = { ...this.actions };
        this.resetActions();
        return consumed;
    }
    
    resetActions() {
        this.actions.left = false;
        this.actions.right = false;
        this.actions.jump = false;
        this.actions.slide = false;
    }
}
