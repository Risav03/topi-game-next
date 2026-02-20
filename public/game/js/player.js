/**
 * Player Character
 * Handles player mesh, movement, and animations
 */

import * as THREE from 'three';

export class Player {
    constructor(scene) {
        this.scene = scene;
        this.mesh = null;
        this.hitbox = null;
        
        // Movement properties
        this.lane = 0; // -1, 0, 1
        this.targetLane = 0;
        this.laneWidth = 2;
        this.laneSwitchSpeed = 10;
        
        // Jump properties
        this.isJumping = false;
        this.jumpVelocity = 0;
        this.jumpForce = 12;
        this.gravity = 30;
        this.groundY = 0.75;
        
        // Slide properties
        this.isSliding = false;
        this.slideTime = 0;
        this.slideDuration = 0.6;
        this.normalHeight = 1.5;
        this.slideHeight = 0.5;
        
        // Position
        this.position = new THREE.Vector3(0, this.groundY, 0);
        
        // Animation
        this.runCycle = 0;
        this.runSpeed = 15;
        
        this.createMesh();
    }
    
    createMesh() {
        // Create player group
        this.mesh = new THREE.Group();
        
        // Body (torso)
        const bodyGeo = new THREE.BoxGeometry(0.6, 0.8, 0.4);
        const bodyMat = new THREE.MeshStandardMaterial({ 
            color: 0x2e86ab,
            roughness: 0.7
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.4;
        body.name = 'body';
        this.mesh.add(body);
        
        // Head
        const headGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
        const headMat = new THREE.MeshStandardMaterial({ 
            color: 0xffdbac,
            roughness: 0.8
        });
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.y = 1;
        head.name = 'head';
        this.mesh.add(head);
        
        // Hair
        const hairGeo = new THREE.BoxGeometry(0.42, 0.15, 0.42);
        const hairMat = new THREE.MeshStandardMaterial({ 
            color: 0x3d2314,
            roughness: 0.9
        });
        const hair = new THREE.Mesh(hairGeo, hairMat);
        hair.position.y = 1.25;
        this.mesh.add(hair);
        
        // Arms
        const armGeo = new THREE.BoxGeometry(0.2, 0.6, 0.2);
        const armMat = new THREE.MeshStandardMaterial({ 
            color: 0x2e86ab,
            roughness: 0.7
        });
        
        const leftArm = new THREE.Mesh(armGeo, armMat);
        leftArm.position.set(-0.4, 0.5, 0);
        leftArm.name = 'leftArm';
        this.mesh.add(leftArm);
        
        const rightArm = new THREE.Mesh(armGeo, armMat);
        rightArm.position.set(0.4, 0.5, 0);
        rightArm.name = 'rightArm';
        this.mesh.add(rightArm);
        
        // Legs
        const legGeo = new THREE.BoxGeometry(0.25, 0.6, 0.25);
        const legMat = new THREE.MeshStandardMaterial({ 
            color: 0x4a4a4a,
            roughness: 0.8
        });
        
        const leftLeg = new THREE.Mesh(legGeo, legMat);
        leftLeg.position.set(-0.15, -0.3, 0);
        leftLeg.name = 'leftLeg';
        this.mesh.add(leftLeg);
        
        const rightLeg = new THREE.Mesh(legGeo, legMat);
        rightLeg.position.set(0.15, -0.3, 0);
        rightLeg.name = 'rightLeg';
        this.mesh.add(rightLeg);
        
        // Enable shadows
        this.mesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        
        // Create hitbox for collision detection
        const hitboxGeo = new THREE.BoxGeometry(0.6, 1.5, 0.4);
        const hitboxMat = new THREE.MeshBasicMaterial({ 
            color: 0xff0000,
            wireframe: true,
            visible: false // Set to true for debugging
        });
        this.hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
        this.hitbox.position.y = 0.75;
        this.mesh.add(this.hitbox);
        
        // Set initial position
        this.mesh.position.copy(this.position);
        this.scene.add(this.mesh);
    }
    
    /**
     * Move to the left lane
     */
    moveLeft() {
        if (this.targetLane > -1) {
            this.targetLane--;
        }
    }
    
    /**
     * Move to the right lane
     */
    moveRight() {
        if (this.targetLane < 1) {
            this.targetLane++;
        }
    }
    
    /**
     * Start a jump
     */
    jump() {
        if (!this.isJumping && !this.isSliding) {
            this.isJumping = true;
            this.jumpVelocity = this.jumpForce;
        }
    }
    
    /**
     * Start a slide
     */
    slide() {
        if (!this.isJumping && !this.isSliding) {
            this.isSliding = true;
            this.slideTime = 0;
            this.updateSlideScale(true);
        }
    }
    
    updateSlideScale(sliding) {
        const body = this.mesh.getObjectByName('body');
        const head = this.mesh.getObjectByName('head');
        const leftArm = this.mesh.getObjectByName('leftArm');
        const rightArm = this.mesh.getObjectByName('rightArm');
        
        if (sliding) {
            // Squash player down
            this.mesh.scale.y = 0.4;
            this.mesh.position.y = this.groundY * 0.4;
            
            // Update hitbox
            this.hitbox.scale.y = 0.4;
            this.hitbox.position.y = 0.3;
        } else {
            // Restore normal scale
            this.mesh.scale.y = 1;
            this.mesh.position.y = this.groundY;
            
            // Restore hitbox
            this.hitbox.scale.y = 1;
            this.hitbox.position.y = 0.75;
        }
    }
    
    /**
     * Update player state
     * @param {number} deltaTime 
     * @param {number} gameSpeed 
     */
    update(deltaTime, gameSpeed) {
        // Update lane position (smooth interpolation)
        const targetX = this.targetLane * this.laneWidth;
        const currentX = this.mesh.position.x;
        const newX = THREE.MathUtils.lerp(currentX, targetX, this.laneSwitchSpeed * deltaTime);
        this.mesh.position.x = newX;
        
        // Update jump
        if (this.isJumping) {
            this.jumpVelocity -= this.gravity * deltaTime;
            this.mesh.position.y += this.jumpVelocity * deltaTime;
            
            // Check ground collision
            if (this.mesh.position.y <= this.groundY) {
                this.mesh.position.y = this.groundY;
                this.isJumping = false;
                this.jumpVelocity = 0;
            }
        }
        
        // Update slide
        if (this.isSliding) {
            this.slideTime += deltaTime;
            if (this.slideTime >= this.slideDuration) {
                this.isSliding = false;
                this.updateSlideScale(false);
            }
        }
        
        // Update run animation
        this.runCycle += deltaTime * this.runSpeed * (gameSpeed / 20);
        this.animateRun();
        
        // Update stored position
        this.position.copy(this.mesh.position);
    }
    
    animateRun() {
        if (this.isSliding) return;
        
        const leftArm = this.mesh.getObjectByName('leftArm');
        const rightArm = this.mesh.getObjectByName('rightArm');
        const leftLeg = this.mesh.getObjectByName('leftLeg');
        const rightLeg = this.mesh.getObjectByName('rightLeg');
        
        const swing = Math.sin(this.runCycle) * 0.5;
        
        if (leftArm) leftArm.rotation.x = swing;
        if (rightArm) rightArm.rotation.x = -swing;
        if (leftLeg) leftLeg.rotation.x = -swing;
        if (rightLeg) rightLeg.rotation.x = swing;
        
        // Slight body bob
        if (!this.isJumping) {
            const bob = Math.abs(Math.sin(this.runCycle * 2)) * 0.05;
            this.mesh.position.y = this.groundY + bob;
        }
    }
    
    /**
     * Get current position
     * @returns {THREE.Vector3}
     */
    getPosition() {
        return this.mesh.position.clone();
    }
    
    /**
     * Get hitbox for collision detection
     * @returns {THREE.Mesh}
     */
    getHitbox() {
        return this.hitbox;
    }
    
    /**
     * Reset player to initial state
     */
    reset() {
        this.lane = 0;
        this.targetLane = 0;
        this.isJumping = false;
        this.isSliding = false;
        this.jumpVelocity = 0;
        this.slideTime = 0;
        this.runCycle = 0;
        
        this.mesh.position.set(0, this.groundY, 0);
        this.mesh.scale.set(1, 1, 1);
        this.updateSlideScale(false);
        
        this.position.copy(this.mesh.position);
    }
}
