// File: src/core/Camera.js

/**
 * CYBER HEIST 2089
 * Camera Manager
 * Dynamic camera with smooth follow, look-ahead, and cinematic effects
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game.config.js";

export default class Camera {
  constructor(aspectRatio) {
    // Three.js camera
    this.camera = null;
    this.aspectRatio = aspectRatio;

    // Camera configuration
    this.config = GAME_CONFIG.CAMERA;

    // Target tracking
    this.target = null;
    this.targetPosition = new THREE.Vector3();
    this.currentPosition = new THREE.Vector3();
    this.lookAtPosition = new THREE.Vector3();

    // Smooth follow
    this.smoothFactorX = 0.15; // Faster X follow for lane changes
    this.smoothFactorY = 0.08; // Slower Y to reduce bounce
    this.smoothFactorZ = 0.1; // Moderate Z follow

    // Look-ahead based on speed
    this.lookAheadDistance = 0;
    this.currentSpeed = 0;

    // Camera effects
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeOffset = new THREE.Vector3();

    // FOV effects for speed
    this.baseFOV = this.config.FOV;
    this.currentFOV = this.baseFOV;
    this.targetFOV = this.baseFOV;

    // Cinematic mode
    this.cinematicMode = false;
    this.cinematicTarget = new THREE.Vector3();

    // Initialize
    this.initialize();
  }

  // ============================================
  // Initialization
  // ============================================

  initialize() {
    console.log("Initializing Camera...");

    // Create perspective camera
    this.camera = new THREE.PerspectiveCamera(
      this.config.FOV,
      this.aspectRatio,
      this.config.NEAR,
      this.config.FAR
    );

    // Set initial position
    this.camera.position.set(
      this.config.POSITION_OFFSET.x,
      this.config.POSITION_OFFSET.y,
      this.config.POSITION_OFFSET.z
    );

    // Store current position
    this.currentPosition.copy(this.camera.position);

    // Initial look at
    this.camera.lookAt(
      this.config.LOOK_AT_OFFSET.x,
      this.config.LOOK_AT_OFFSET.y,
      this.config.LOOK_AT_OFFSET.z
    );

    console.log("✓ Camera initialized");
  }

  // ============================================
  // Target Management
  // ============================================

  setTarget(target) {
    this.target = target;
    console.log("Camera target set");
  }

  // ============================================
  // Dynamic Follow System
  // ============================================

  updateFollow(deltaTime) {
    if (!this.target) return;

    // Get target position (player)
    const targetPos = this.target.position || this.target;

    // Calculate desired camera position with offset
    this.targetPosition.set(
      targetPos.x + this.config.POSITION_OFFSET.x,
      targetPos.y + this.config.POSITION_OFFSET.y,
      targetPos.z + this.config.POSITION_OFFSET.z
    );

    // Add vertical offset based on jump
    if (this.target.isJumping || this.target.isDoubleJumping) {
      this.targetPosition.y += this.config.JUMP_RISE;
    }

    // Look-ahead based on speed
    this.updateLookAhead();

    // Smooth interpolation with different factors per axis
    this.currentPosition.x = THREE.MathUtils.lerp(
      this.currentPosition.x,
      this.targetPosition.x,
      this.smoothFactorX
    );

    this.currentPosition.y = THREE.MathUtils.lerp(
      this.currentPosition.y,
      this.targetPosition.y,
      this.smoothFactorY
    );

    this.currentPosition.z = THREE.MathUtils.lerp(
      this.currentPosition.z,
      this.targetPosition.z + this.lookAheadDistance,
      this.smoothFactorZ
    );

    // Apply position (before shake)
    this.camera.position.copy(this.currentPosition);

    // Update look at position
    this.lookAtPosition.set(
      targetPos.x + this.config.LOOK_AT_OFFSET.x,
      targetPos.y + this.config.LOOK_AT_OFFSET.y,
      targetPos.z + this.config.LOOK_AT_OFFSET.z + this.lookAheadDistance * 0.5
    );

    // Apply camera shake if active
    if (this.shakeIntensity > 0) {
      this.applyShake(deltaTime);
    }

    // Look at target
    this.camera.lookAt(this.lookAtPosition);

    // Add subtle tilt during lane changes
    if (this.target.isTransitioning) {
      const tiltAmount =
        (this.target.targetLane - this.target.lane) *
        THREE.MathUtils.degToRad(this.config.LANE_SWITCH_TILT);
      this.camera.rotation.z = THREE.MathUtils.lerp(
        this.camera.rotation.z,
        tiltAmount * 0.3,
        0.1
      );
    } else {
      // Reset tilt
      this.camera.rotation.z = THREE.MathUtils.lerp(
        this.camera.rotation.z,
        0,
        0.1
      );
    }
  }

  updateLookAhead() {
    // Calculate look-ahead distance based on speed
    const maxLookAhead = 5;
    const speedFactor = this.currentSpeed / GAME_CONFIG.OBSTACLES.BASE_SPEED;

    this.lookAheadDistance = THREE.MathUtils.lerp(
      this.lookAheadDistance,
      speedFactor * maxLookAhead,
      0.05
    );
  }

  // ============================================
  // FOV Effects
  // ============================================

  updateFOV(deltaTime) {
    // Speed-based FOV
    if (this.target && this.target.isBraking) {
      // Zoom in slightly when braking
      this.targetFOV = this.baseFOV * this.config.BRAKE_ZOOM;
    } else if (this.currentSpeed > GAME_CONFIG.OBSTACLES.BASE_SPEED * 1.5) {
      // Widen FOV at high speed
      this.targetFOV = this.baseFOV + 10;
    } else {
      this.targetFOV = this.baseFOV;
    }

    // Smooth FOV transition
    this.currentFOV = THREE.MathUtils.lerp(
      this.currentFOV,
      this.targetFOV,
      deltaTime * 2
    );

    this.camera.fov = this.currentFOV;
    this.camera.updateProjectionMatrix();
  }

  // ============================================
  // Camera Shake
  // ============================================

  shake(intensity = 0.2, duration = 300) {
    if (!this.config.SHAKE_ENABLED) return;

    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
  }

  applyShake(deltaTime) {
    this.shakeDuration -= deltaTime * 1000;

    if (this.shakeDuration <= 0) {
      this.shakeIntensity = 0;
      this.shakeOffset.set(0, 0, 0);
      return;
    }

    // Calculate shake falloff
    const falloff = this.shakeDuration / (this.config.SHAKE_DURATION || 300);

    // Random shake offset
    this.shakeOffset.set(
      (Math.random() - 0.5) * this.shakeIntensity * falloff,
      (Math.random() - 0.5) * this.shakeIntensity * falloff * 0.5, // Less vertical shake
      0 // No Z shake
    );

    // Apply shake to camera position
    this.camera.position.add(this.shakeOffset);
  }

  // ============================================
  // Cinematic Effects
  // ============================================

  cinematicLook(target, duration = 2000) {
    this.cinematicMode = true;
    this.cinematicTarget.copy(target);

    const startPos = this.camera.position.clone();
    const startRot = this.camera.quaternion.clone();
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease in-out
      const eased = this.easeInOutCubic(progress);

      // Look at target gradually
      const tempCamera = this.camera.clone();
      tempCamera.lookAt(this.cinematicTarget);
      const endRot = tempCamera.quaternion;

      this.camera.quaternion.slerpQuaternions(startRot, endRot, eased);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.cinematicMode = false;
      }
    };

    animate();
  }

  cinematicZoom(targetFOV, duration = 1000) {
    const startFOV = this.camera.fov;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease in-out
      const eased = this.easeInOutCubic(progress);

      this.camera.fov = THREE.MathUtils.lerp(startFOV, targetFOV, eased);
      this.camera.updateProjectionMatrix();

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  // Death/victory camera pull back
  pullBack(distance = 10, height = 5, duration = 2000) {
    const startPos = this.camera.position.clone();
    const endPos = new THREE.Vector3(
      startPos.x,
      startPos.y + height,
      startPos.z + distance
    );

    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const eased = this.easeInOutCubic(progress);

      this.camera.position.lerpVectors(startPos, endPos, eased);

      if (this.target) {
        this.camera.lookAt(this.target.position);
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  // ============================================
  // Utilities
  // ============================================

  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  setSpeed(speed) {
    this.currentSpeed = speed;
  }

  // ============================================
  // Resize
  // ============================================

  resize(aspectRatio) {
    this.aspectRatio = aspectRatio;
    this.camera.aspect = aspectRatio;
    this.camera.updateProjectionMatrix();
  }

  // ============================================
  // Update
  // ============================================

  update(deltaTime) {
    // Update camera follow
    this.updateFollow(deltaTime);

    // Update FOV effects
    this.updateFOV(deltaTime);
  }

  // ============================================
  // Getters
  // ============================================

  getCamera() {
    return this.camera;
  }

  getPosition() {
    return this.camera.position.clone();
  }

  // ============================================
  // Destroy
  // ============================================

  destroy() {
    this.target = null;
    this.camera = null;
    console.log("Camera destroyed");
  }
}
