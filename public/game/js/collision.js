/**
 * Collision Detection Utilities
 * Simple AABB (Axis-Aligned Bounding Box) collision detection
 */

import * as THREE from 'three';

// Reusable bounding boxes
const box1 = new THREE.Box3();
const box2 = new THREE.Box3();

/**
 * Check if two meshes collide using their bounding boxes
 * @param {THREE.Object3D} object1 
 * @param {THREE.Object3D} object2 
 * @param {number} shrinkFactor - Shrink bounding box for more forgiving collision (0-1)
 * @returns {boolean}
 */
export function checkCollision(object1, object2, shrinkFactor = 0.1) {
    // Force update world matrices for accurate positions
    object1.updateWorldMatrix(true, true);
    object2.updateWorldMatrix(true, true);
    
    box1.setFromObject(object1);
    box2.setFromObject(object2);
    
    // Expand box2 (obstacle) slightly in Z direction to catch fast-moving player
    box2.min.z -= 0.5;
    box2.max.z += 0.5;
    
    // Shrink boxes slightly for more forgiving collision
    if (shrinkFactor > 0) {
        shrinkBox(box1, shrinkFactor);
        shrinkBox(box2, shrinkFactor);
    }
    
    return box1.intersectsBox(box2);
}

/**
 * Shrink a bounding box by a factor
 * @param {THREE.Box3} box 
 * @param {number} factor 
 */
function shrinkBox(box, factor) {
    const size = new THREE.Vector3();
    box.getSize(size);
    
    const shrink = size.multiplyScalar(factor * 0.5);
    box.min.add(shrink);
    box.max.sub(shrink);
}

/**
 * Check proximity-based collision (for coins)
 * @param {THREE.Vector3} pos1 
 * @param {THREE.Vector3} pos2 
 * @param {number} threshold 
 * @returns {boolean}
 */
export function checkProximity(pos1, pos2, threshold = 1.5) {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    return distSq < threshold * threshold;
}

/**
 * Check if player is within lane boundaries
 * @param {number} playerX 
 * @param {number} laneWidth 
 * @returns {number} Lane index (-1, 0, 1)
 */
export function getLaneFromPosition(playerX, laneWidth = 2) {
    if (playerX < -laneWidth / 2) return -1;
    if (playerX > laneWidth / 2) return 1;
    return 0;
}
