// File: src/entities/player/Player.js

/**
 * CYBER HEIST 2089
 * Player Entity - ENHANCED ANIMATIONS VERSION
 * Features: Dynamic banking, energy surges, smooth transitions, particle effects
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../../config/game.config.js";

export default class Player {
  constructor(scene, levelConfig) {
    this.scene = scene;
    this.levelConfig = levelConfig;

    // State
    this.lane = GAME_CONFIG.PLAYER.STARTING_LANE;
    this.targetLane = this.lane;
    this.isTransitioning = false;
    this.transitionProgress = 0;

    // Position and physics
    const startX = this.getLanePosition(GAME_CONFIG.PLAYER.STARTING_LANE);
    this.position = new THREE.Vector3(startX, 0.75, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.rotation = new THREE.Euler(0, 0, 0);

    // Target positions for smooth transitions
    this.targetX = startX;
    this.targetY = 0.75;
    this.currentBaseY = 0;

    // Jump state
    this.isGrounded = true;
    this.isJumping = false;
    this.isDoubleJumping = false;
    this.canDoubleJump = false;
    this.jumpVelocity = 0;
    this.jumpProgress = 0;

    // Brake state
    this.isBraking = false;
    this.brakeAmount = GAME_CONFIG.PLAYER.MAX_BRAKE;
    this.isOverheated = false;
    this.overheatCooldown = 0;

    // Elevated lane state
    this.isOnElevatedLane = false;
    this.elevatedLaneTimer = 0;
    this.elevatedTransition = 0;
    this.wasOnElevatedLane = false;

    // Invulnerability
    this.isInvulnerable = false;
    this.invulnerabilityTimer = 0;

    // Visual components
    this.mesh = null;
    this.trail = [];
    this.glow = null;
    this.energyField = null;
    this.speedLines = [];

    // ENHANCED ANIMATION VALUES
    this.animations = {
      // Banking and tilting
      laneBankAngle: 0,
      targetBankAngle: 0,
      verticalTilt: 0,

      // Squash and stretch
      squashAmount: new THREE.Vector3(1, 1, 1),
      stretchVelocity: 0,

      // Energy and glow
      glowIntensity: 0.4,
      energyPulse: 0,
      energyFrequency: 2,

      // Trail effects
      trailIntensity: 1,
      trailSpread: 0,

      // Elevated lane effects
      elevatedGlow: 0,
      elevatedFloat: 0,
      elevatedParticles: [],

      // Speed effects
      speedWobble: 0,
      speedScale: 1,

      // Impact and landing
      landingSquash: 0,
      impactWave: 0,

      // Brake effects
      brakeStretch: new THREE.Vector3(1, 1, 1),
      brakeGlow: 0,
      brakeParticles: [],
    };

    // Create enhanced player
    this.createMesh();
    this.createTrail();
    this.createGlow();
    this.createEnergyField();
    this.createSpeedLines();

    // Collision
    this.boundingBox = new THREE.Box3();
    this.updateBoundingBox();

    console.log("Enhanced Player created with animations");
  }

  // ============================================
  // Enhanced Mesh Creation
  // ============================================

  createMesh() {
    const config = this.levelConfig.player;

    // Create pyramid geometry
    const geometry = new THREE.ConeGeometry(
      config.geometry.radiusBottom || 0.5,
      config.geometry.height || 1.0,
      config.geometry.radialSegments || 4
    );

    // Enhanced material with more dynamic properties
    this.material = new THREE.MeshStandardMaterial({
      color: GAME_CONFIG.PLAYER.PLAYER_COLOR || 0xffd700,
      emissive: GAME_CONFIG.PLAYER.PLAYER_COLOR || 0xffd700,
      emissiveIntensity: this.animations.glowIntensity,
      metalness: config.material.metalness || 0.8,
      roughness: config.material.roughness || 0.2,
      transparent: false,
      opacity: 1.0,
    });

    this.materialEmissiveIntensity = config.material.emissiveIntensity || 0.4;

    // Create mesh
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = false;

    // Point downward
    this.mesh.rotation.z = Math.PI;

    // Add to scene
    this.updateMeshPosition();
    this.scene.add(this.mesh);

    // Create inner core for additional effects
    const coreGeometry = new THREE.ConeGeometry(
      (config.geometry.radiusBottom || 0.5) * 0.7,
      (config.geometry.height || 1.0) * 0.9,
      config.geometry.radialSegments || 4
    );

    this.coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
    });

    this.core = new THREE.Mesh(coreGeometry, this.coreMaterial);
    this.core.rotation.z = Math.PI;
    this.mesh.add(this.core);
  }

  createTrail() {
    const config = this.levelConfig.player.trail || {};
    const particleCount = GAME_CONFIG.PLAYER.TRAIL_LENGTH || 8;

    for (let i = 0; i < particleCount; i++) {
      // Varied sizes for more dynamic trail
      const size = (config.particleSize || 0.3) * (1 - i / particleCount) * 0.7;
      const geometry = new THREE.SphereGeometry(size, 8, 8);

      const material = new THREE.MeshBasicMaterial({
        color: GAME_CONFIG.PLAYER.PLAYER_COLOR || 0xffd700,
        transparent: true,
        opacity: 0.6 * (1 - i / particleCount),
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);

      this.trail.push({
        mesh: particle,
        targetPosition: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        baseSize: size,
        oscillation: Math.random() * Math.PI * 2,
      });

      this.scene.add(particle);
    }
  }

  createGlow() {
    // Primary glow sphere
    const geometry = new THREE.SphereGeometry(0.7, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: GAME_CONFIG.PLAYER.PLAYER_COLOR || 0xffd700,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });

    this.glow = new THREE.Mesh(geometry, material);
    this.glow.scale.set(1.2, 1.2, 1.2);
    this.mesh.add(this.glow);

    // Secondary pulsing glow
    const pulseGeometry = new THREE.SphereGeometry(0.9, 12, 12);
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.05,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });

    this.pulseGlow = new THREE.Mesh(pulseGeometry, pulseMaterial);
    this.pulseGlow.scale.set(1.5, 1.5, 1.5);
    this.mesh.add(this.pulseGlow);
  }

  createEnergyField() {
    // Create rotating energy rings around player
    this.energyRings = [];

    for (let i = 0; i < 3; i++) {
      const ringGeometry = new THREE.TorusGeometry(0.8 + i * 0.2, 0.02, 8, 32);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x00ffff : 0xffd700,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });

      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.userData = {
        baseRotation: i * (Math.PI / 3),
        rotationSpeed: 2 + i * 0.5,
        opacity: 0,
      };

      this.energyRings.push(ring);
      this.mesh.add(ring);
    }
  }

  createSpeedLines() {
    // Create speed line particles for motion blur effect
    for (let i = 0; i < 10; i++) {
      const geometry = new THREE.BoxGeometry(0.05, 0.05, 2);
      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });

      const line = new THREE.Mesh(geometry, material);
      line.position.set(
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 2,
        -Math.random() * 5
      );

      this.speedLines.push(line);
      this.mesh.add(line);
    }
  }

  // ============================================
  // Enhanced Movement with Animations
  // ============================================

  switchLane(direction) {
    if (this.isTransitioning) return false;

    const newLane = this.lane + direction;

    if (newLane < 0 || newLane > 4) {
      // Hit edge - add wobble effect
      this.animations.speedWobble = 0.3;
      return false;
    }

    // Check elevated lane transitions
    if (this.isOnElevatedLane && !this.isElevatedLane(newLane)) {
      this.exitElevatedLane();
    }
    if (!this.isOnElevatedLane && this.isElevatedLane(newLane)) {
      this.enterElevatedLane();
    }

    // Start transition
    this.targetLane = newLane;
    this.isTransitioning = true;
    this.transitionProgress = 0;
    this.targetX = this.getLanePosition(newLane);

    // Set banking angle based on direction
    this.animations.targetBankAngle = direction * 0.4; // Bank into the turn

    // Add stretch effect for lane change
    this.animations.stretchVelocity = Math.abs(direction) * 0.3;

    // Trigger lane switch particles
    this.createLaneSwitchEffect(direction);

    console.log(`Lane switch: ${this.lane} -> ${newLane}`);
    return true;
  }

  enterElevatedLane() {
    this.isOnElevatedLane = true;
    this.elevatedLaneTimer = GAME_CONFIG.LANES.ELEVATED.TIMER_DURATION;
    this.currentBaseY = GAME_CONFIG.LANES.ELEVATED.HEIGHT_OFFSET;

    // Enhanced visual feedback
    this.animations.elevatedGlow = 1;
    this.animations.energyFrequency = 4; // Faster pulse

    // Activate energy rings
    this.energyRings.forEach((ring, i) => {
      ring.userData.opacity = 0.3 - i * 0.08;
    });

    // Create elevation particles
    this.createElevationEffect();

    if (this.onElevatedLaneEnter) {
      this.onElevatedLaneEnter();
    }
  }

  exitElevatedLane() {
    this.isOnElevatedLane = false;
    this.elevatedLaneTimer = 0;
    this.currentBaseY = 0;

    // Reset visual effects
    this.animations.elevatedGlow = 0;
    this.animations.energyFrequency = 2;

    // Deactivate energy rings
    this.energyRings.forEach((ring) => {
      ring.userData.opacity = 0;
    });

    if (this.onElevatedLaneExit) {
      this.onElevatedLaneExit();
    }
  }

  jump() {
    if (!this.isGrounded && !this.canDoubleJump) return false;

    if (this.isGrounded) {
      this.isGrounded = false;
      this.isJumping = true;
      this.canDoubleJump = GAME_CONFIG.PLAYER.DOUBLE_JUMP_ENABLED;
      this.velocity.y = GAME_CONFIG.PLAYER.JUMP_VELOCITY;

      // Animation effects
      this.animations.squashAmount.set(1.3, 0.7, 1.3); // Squash before jump
      this.animations.stretchVelocity = 0.5; // Stretch during ascent

      this.createJumpEffect();
      return true;
    } else if (this.canDoubleJump) {
      this.isDoubleJumping = true;
      this.canDoubleJump = false;
      this.velocity.y = GAME_CONFIG.PLAYER.DOUBLE_JUMP_VELOCITY;

      // More dramatic double jump animation
      this.animations.squashAmount.set(1.5, 0.5, 1.5);
      this.animations.energyPulse = 1;

      this.createDoubleJumpEffect();
      return true;
    }

    return false;
  }

  startBrake() {
    if (this.isOverheated || this.brakeAmount <= 0) return false;

    this.isBraking = true;

    // Enhanced brake animations
    this.animations.brakeStretch.set(1.8, 0.6, 1.4);
    this.animations.brakeGlow = 1;

    // Speed lines become visible
    this.speedLines.forEach((line) => {
      line.material.opacity = 0.3;
    });

    return true;
  }

  stopBrake() {
    this.isBraking = false;

    // Reset brake animations
    this.animations.brakeStretch.set(1, 1, 1);
    this.animations.brakeGlow = 0;

    // Hide speed lines
    this.speedLines.forEach((line) => {
      line.material.opacity = 0;
    });
  }

  // ============================================
  // Enhanced Physics Update
  // ============================================

  updatePhysics(deltaTime) {
    // Lane switching with smooth animations
    if (this.isTransitioning) {
      this.transitionProgress +=
        deltaTime / GAME_CONFIG.PLAYER.LANE_SWITCH_SPEED;

      if (this.transitionProgress >= 1) {
        this.transitionProgress = 1;
        this.lane = this.targetLane;
        this.isTransitioning = false;
        this.position.x = this.targetX;
        this.animations.targetBankAngle = 0; // Reset banking
      } else {
        // Smooth S-curve interpolation
        const eased = this.easeInOutCubic(this.transitionProgress);
        const startX = this.getLanePosition(this.lane);
        const endX = this.getLanePosition(this.targetLane);

        this.position.x = startX + (endX - startX) * eased;
      }
    } else {
      // Ensure centered when not transitioning
      const correctX = this.getLanePosition(this.lane);
      if (Math.abs(this.position.x - correctX) > 0.01) {
        this.position.x = THREE.MathUtils.lerp(
          this.position.x,
          correctX,
          deltaTime * 10
        );
      }
    }

    // Smooth banking animation
    this.animations.laneBankAngle = THREE.MathUtils.lerp(
      this.animations.laneBankAngle,
      this.animations.targetBankAngle,
      deltaTime * 8
    );

    // Height transitions for elevated lanes
    const targetBaseY = this.isElevatedLane(this.lane)
      ? GAME_CONFIG.LANES.ELEVATED.HEIGHT_OFFSET
      : 0;

    if (Math.abs(this.currentBaseY - targetBaseY) > 0.01) {
      this.currentBaseY = THREE.MathUtils.lerp(
        this.currentBaseY,
        targetBaseY,
        deltaTime * 5
      );

      // Add floating effect when elevated
      if (this.isOnElevatedLane) {
        this.animations.elevatedFloat = Math.sin(Date.now() * 0.003) * 0.1;
      }
    }

    // Enhanced jumping physics
    if (!this.isGrounded) {
      this.velocity.y += GAME_CONFIG.PLAYER.GRAVITY * deltaTime;
      this.position.y += this.velocity.y * deltaTime;

      // Add vertical tilt based on velocity
      this.animations.verticalTilt = Math.min(
        Math.max(this.velocity.y * 0.02, -0.3),
        0.3
      );

      const groundY = this.currentBaseY + 0.75;

      if (this.position.y <= groundY && this.velocity.y <= 0) {
        // Landing
        this.position.y = groundY;
        this.velocity.y = 0;
        this.isGrounded = true;
        this.isJumping = false;
        this.isDoubleJumping = false;
        this.canDoubleJump = false;

        // Landing animation
        this.animations.landingSquash = 1;
        this.animations.squashAmount.set(1.5, 0.5, 1.5);

        this.createLandingEffect();
      }
    } else {
      // Reset vertical tilt when grounded
      this.animations.verticalTilt = THREE.MathUtils.lerp(
        this.animations.verticalTilt,
        0,
        deltaTime * 5
      );
    }

    // Update brake and elevated timers
    this.updateTimers(deltaTime);
  }

  updateTimers(deltaTime) {
    // Brake system
    if (this.isBraking && !this.isOverheated) {
      this.brakeAmount -= GAME_CONFIG.PLAYER.BRAKE_DRAIN_RATE * deltaTime;

      if (this.brakeAmount <= 0) {
        this.brakeAmount = 0;
        this.isOverheated = true;
        this.overheatCooldown = GAME_CONFIG.PLAYER.BRAKE_COOLDOWN_TIME / 1000;
        this.stopBrake();
        this.createOverheatEffect();
      }
    } else if (!this.isBraking) {
      if (this.isOverheated) {
        this.overheatCooldown -= deltaTime;
        if (this.overheatCooldown <= 0) {
          this.isOverheated = false;
        }
      } else {
        this.brakeAmount = Math.min(
          GAME_CONFIG.PLAYER.MAX_BRAKE,
          this.brakeAmount + GAME_CONFIG.PLAYER.BRAKE_RECOVERY_RATE * deltaTime
        );
      }
    }

    // Elevated lane timer
    if (this.isOnElevatedLane && this.elevatedLaneTimer > 0) {
      this.elevatedLaneTimer -= deltaTime;
      if (this.elevatedLaneTimer <= 0) {
        this.forceReturnFromElevated();
      }
    }

    // Invulnerability timer
    if (this.isInvulnerable && this.invulnerabilityTimer > 0) {
      this.invulnerabilityTimer -= deltaTime;
      if (this.invulnerabilityTimer <= 0) {
        this.isInvulnerable = false;
        this.mesh.material.opacity = 1;
      }
    }
  }

  // ============================================
  // Enhanced Visual Updates
  // ============================================

  updateVisuals(deltaTime, elapsedTime) {
    this.updateMeshPosition();

    // Apply all animation transforms
    this.applyAnimationTransforms(deltaTime, elapsedTime);

    // Update effects
    this.updateTrail(deltaTime, elapsedTime);
    this.updateGlowEffects(deltaTime, elapsedTime);
    this.updateEnergyRings(deltaTime, elapsedTime);
    this.updateSpeedLines(deltaTime);

    // Invulnerability flashing
    if (this.isInvulnerable) {
      const flash = Math.sin(elapsedTime * 15) > 0;
      this.mesh.material.opacity = flash ? 0.4 : 1;
      this.core.material.opacity = flash ? 0.1 : 0.3;
    }
  }

  applyAnimationTransforms(deltaTime, elapsedTime) {
    // Smooth squash and stretch
    this.animations.squashAmount.x = THREE.MathUtils.lerp(
      this.animations.squashAmount.x,
      1,
      deltaTime * 8
    );
    this.animations.squashAmount.y = THREE.MathUtils.lerp(
      this.animations.squashAmount.y,
      1,
      deltaTime * 8
    );
    this.animations.squashAmount.z = THREE.MathUtils.lerp(
      this.animations.squashAmount.z,
      1,
      deltaTime * 8
    );

    // Apply stretch from velocity
    const stretchFactor = 1 + this.animations.stretchVelocity;
    this.animations.squashAmount.y *= stretchFactor;
    this.animations.squashAmount.x /= Math.sqrt(stretchFactor);
    this.animations.squashAmount.z /= Math.sqrt(stretchFactor);

    // Decay stretch velocity
    this.animations.stretchVelocity *= 0.95;

    // Apply brake stretch
    if (this.isBraking) {
      this.mesh.scale.x =
        this.animations.brakeStretch.x * this.animations.squashAmount.x;
      this.mesh.scale.y =
        this.animations.brakeStretch.y * this.animations.squashAmount.y;
      this.mesh.scale.z =
        this.animations.brakeStretch.z * this.animations.squashAmount.z;
    } else {
      this.mesh.scale.copy(this.animations.squashAmount);
    }

    // Apply rotations
    this.mesh.rotation.y = this.animations.laneBankAngle;
    this.mesh.rotation.x = this.animations.verticalTilt;

    // Add subtle wobble when at high speed or hitting edges
    if (this.animations.speedWobble > 0) {
      this.mesh.rotation.z =
        Math.PI + Math.sin(elapsedTime * 20) * this.animations.speedWobble;
      this.animations.speedWobble *= 0.92;
    } else {
      this.mesh.rotation.z = Math.PI;
    }

    // Floating effect when elevated
    if (this.isOnElevatedLane) {
      this.mesh.position.y += this.animations.elevatedFloat;
    }

    // Landing squash decay
    if (this.animations.landingSquash > 0) {
      this.animations.landingSquash -= deltaTime * 3;
    }

    // Running bob
    if (this.isGrounded && !this.isBraking) {
      const bobAmount = Math.sin(elapsedTime * 8) * 0.02;
      const sideAmount = Math.sin(elapsedTime * 4) * 0.01;
      this.mesh.position.y += bobAmount;
      this.mesh.position.x += sideAmount;
    }

    // Spin during jumps
    if ((this.isJumping || this.isDoubleJumping) && !this.isGrounded) {
      this.mesh.rotation.x += deltaTime * 2;
    }
  }

  updateGlowEffects(deltaTime, elapsedTime) {
    // Energy pulse
    this.animations.energyPulse = Math.max(
      0,
      this.animations.energyPulse - deltaTime
    );

    // Calculate glow intensity
    const basePulse =
      Math.sin(elapsedTime * this.animations.energyFrequency) * 0.1 + 0.4;
    const elevatedBoost = this.animations.elevatedGlow * 0.3;
    const brakeBoost = this.animations.brakeGlow * 0.4;
    const energyBoost = this.animations.energyPulse * 0.5;

    const totalIntensity = basePulse + elevatedBoost + brakeBoost + energyBoost;

    // Apply to materials
    this.material.emissiveIntensity = totalIntensity;
    this.glow.material.opacity = Math.min(0.4, totalIntensity * 0.3);
    this.pulseGlow.material.opacity = Math.min(0.2, totalIntensity * 0.15);

    // Scale glow based on state
    const glowScale = 1.2 + totalIntensity * 0.5;
    this.glow.scale.set(glowScale, glowScale, glowScale);

    // Pulse the inner core
    this.core.material.opacity =
      0.3 + Math.sin(elapsedTime * 10) * 0.1 + energyBoost * 0.3;
  }

  updateEnergyRings(deltaTime, elapsedTime) {
    this.energyRings.forEach((ring, i) => {
      // Rotate rings
      ring.rotation.z += deltaTime * ring.userData.rotationSpeed;
      ring.rotation.y = ring.userData.baseRotation + elapsedTime * 0.5;

      // Fade opacity
      ring.material.opacity = THREE.MathUtils.lerp(
        ring.material.opacity,
        ring.userData.opacity,
        deltaTime * 5
      );

      // Scale based on elevated state
      const targetScale = this.isOnElevatedLane ? 1 + i * 0.1 : 0.8;
      ring.scale.setScalar(
        THREE.MathUtils.lerp(ring.scale.x, targetScale, deltaTime * 3)
      );
    });
  }

  updateSpeedLines(deltaTime) {
    if (this.isBraking) {
      this.speedLines.forEach((line, i) => {
        // Animate speed lines during brake
        line.position.z += deltaTime * 10;
        if (line.position.z > 2) {
          line.position.z = -5;
        }

        // Fade based on distance
        const fade = 1 - (line.position.z + 5) / 7;
        line.material.opacity = fade * 0.3;
      });
    }
  }

  updateTrail(deltaTime, elapsedTime) {
    const config = this.levelConfig.player.trail || {};

    for (let i = 0; i < this.trail.length; i++) {
      const particle = this.trail[i];

      if (i === 0) {
        particle.targetPosition.copy(this.position);
        particle.targetPosition.y -= 0.3;
        particle.targetPosition.z -= 0.5;
      } else {
        particle.targetPosition.copy(this.trail[i - 1].mesh.position);
      }

      // Spring physics for smooth follow
      const dx = particle.targetPosition.x - particle.mesh.position.x;
      const dy = particle.targetPosition.y - particle.mesh.position.y;
      const dz = particle.targetPosition.z - particle.mesh.position.z;

      particle.velocity.x += dx * deltaTime * 15;
      particle.velocity.y += dy * deltaTime * 15;
      particle.velocity.z += dz * deltaTime * 15;

      particle.velocity.multiplyScalar(0.92);

      particle.mesh.position.add(
        particle.velocity.clone().multiplyScalar(deltaTime)
      );

      // Dynamic sizing based on speed and state
      const speed = particle.velocity.length();
      const sizeMult = 1 + speed * 0.5 + (this.isBraking ? 0.3 : 0);
      particle.mesh.scale.setScalar(particle.baseSize * sizeMult);

      // Oscillating side movement for more organic trail
      particle.oscillation += deltaTime * 3;
      particle.mesh.position.x += Math.sin(particle.oscillation) * 0.02;

      // Opacity based on speed and position
      const opacity = Math.min(0.6, speed * 1.5) * (1 - i / this.trail.length);
      particle.mesh.material.opacity = opacity * this.animations.trailIntensity;

      // Color variation based on state
      if (this.isOnElevatedLane) {
        particle.mesh.material.color.setHex(0x00ffff);
      } else if (this.isBraking) {
        particle.mesh.material.color.setHex(0xff00ff);
      } else {
        particle.mesh.material.color.setHex(
          GAME_CONFIG.PLAYER.PLAYER_COLOR || 0xffd700
        );
      }
    }
  }

  // ============================================
  // Enhanced Effects
  // ============================================

  createLaneSwitchEffect(direction) {
    // Create swoosh particles
    for (let i = 0; i < 5; i++) {
      const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.5);
      const material = new THREE.MeshBasicMaterial({
        color: 0x00ffff,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);
      particle.position.x -= direction * 0.5;
      particle.position.y += Math.random() * 0.5;

      this.scene.add(particle);

      // Animate
      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 0.5) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        particle.position.x -= direction * elapsed * 8;
        particle.material.opacity = 0.6 * (1 - elapsed * 2);
        particle.scale.z = 1 + elapsed * 3;

        requestAnimationFrame(animate);
      };
      animate();
    }
  }

  createElevationEffect() {
    // Rising energy particles
    for (let i = 0; i < 10; i++) {
      const geometry = new THREE.SphereGeometry(0.05, 6, 6);
      const material = new THREE.MeshBasicMaterial({
        color: 0x00ffff,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      const angle = (i / 10) * Math.PI * 2;
      particle.position.set(
        this.position.x + Math.cos(angle) * 0.5,
        this.position.y,
        this.position.z + Math.sin(angle) * 0.5
      );

      this.scene.add(particle);

      // Animate upward spiral
      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 1) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        particle.position.y += elapsed * 3;
        particle.position.x =
          this.position.x + Math.cos(angle + elapsed * 5) * (0.5 + elapsed);
        particle.position.z =
          this.position.z + Math.sin(angle + elapsed * 5) * (0.5 + elapsed);
        particle.material.opacity = 0.8 * (1 - elapsed);

        requestAnimationFrame(animate);
      };
      animate();
    }
  }

  createJumpEffect() {
    // Enhanced jump ring with particles
    const ringCount = 3;
    for (let r = 0; r < ringCount; r++) {
      setTimeout(() => {
        const geometry = new THREE.RingGeometry(0.2, 0.6 + r * 0.2, 16);
        const material = new THREE.MeshBasicMaterial({
          color: r === 0 ? 0xffd700 : 0x00ffff,
          transparent: true,
          opacity: 0.8 - r * 0.2,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });

        const ring = new THREE.Mesh(geometry, material);
        ring.position.copy(this.position);
        ring.position.y = this.currentBaseY + 0.1;
        ring.rotation.x = -Math.PI / 2;

        this.scene.add(ring);

        const startTime = Date.now();
        const animate = () => {
          const elapsed = (Date.now() - startTime) / 1000;
          if (elapsed > 0.6) {
            this.scene.remove(ring);
            ring.geometry.dispose();
            ring.material.dispose();
            return;
          }

          ring.scale.set(1 + elapsed * 4, 1 + elapsed * 4, 1);
          ring.material.opacity = (0.8 - r * 0.2) * (1 - elapsed * 1.5);
          ring.position.y = this.currentBaseY + 0.1 - elapsed * 0.5;

          requestAnimationFrame(animate);
        };
        animate();
      }, r * 50);
    }
  }

  createDoubleJumpEffect() {
    // Spiral burst effect
    const particleCount = 12;
    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.TetrahedronGeometry(0.1, 0);
      const material = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff00ff : 0x00ffff,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);

      const angle = (i / particleCount) * Math.PI * 2;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * 2,
        Math.random() * 2 + 1,
        Math.sin(angle) * 2
      );

      this.scene.add(particle);

      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 1) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        velocity.y -= elapsed * 4;
        particle.position.add(velocity.clone().multiplyScalar(0.016));
        particle.rotation.x += elapsed * 10;
        particle.rotation.y += elapsed * 5;
        particle.material.opacity = 1 - elapsed;
        particle.scale.setScalar(1 - elapsed * 0.5);

        requestAnimationFrame(animate);
      };
      animate();
    }

    // Energy wave
    const waveGeometry = new THREE.SphereGeometry(1, 16, 8);
    const waveMaterial = new THREE.MeshBasicMaterial({
      color: 0xff00ff,
      transparent: true,
      opacity: 0.5,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });

    const wave = new THREE.Mesh(waveGeometry, waveMaterial);
    wave.position.copy(this.position);
    this.scene.add(wave);

    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.5) {
        this.scene.remove(wave);
        wave.geometry.dispose();
        wave.material.dispose();
        return;
      }

      wave.scale.setScalar(1 + elapsed * 8);
      wave.material.opacity = 0.5 * (1 - elapsed * 2);

      requestAnimationFrame(animate);
    };
    animate();
  }

  createLandingEffect() {
    // Impact shockwave
    const shockwave = new THREE.RingGeometry(0.1, 1, 32);
    const shockMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    const shock = new THREE.Mesh(shockwave, shockMaterial);
    shock.position.copy(this.position);
    shock.position.y = this.currentBaseY + 0.01;
    shock.rotation.x = -Math.PI / 2;
    this.scene.add(shock);

    // Dust particles
    for (let i = 0; i < 8; i++) {
      const geometry = new THREE.BoxGeometry(0.08, 0.08, 0.08);
      const material = new THREE.MeshBasicMaterial({
        color: 0x888888,
        transparent: true,
        opacity: 0.6,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);
      particle.position.y = this.currentBaseY;

      const angle = (i / 8) * Math.PI * 2;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * 2,
        Math.random() * 2,
        Math.sin(angle) * 2
      );

      this.scene.add(particle);

      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 0.6) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        velocity.y -= elapsed * 10;
        particle.position.add(velocity.clone().multiplyScalar(0.016));
        particle.material.opacity = 0.6 - elapsed;
        particle.rotation.x += elapsed * 5;
        particle.rotation.z += elapsed * 3;

        requestAnimationFrame(animate);
      };
      animate();
    }

    // Animate shockwave
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.4) {
        this.scene.remove(shock);
        shock.geometry.dispose();
        shock.material.dispose();
        return;
      }

      shock.scale.set(1 + elapsed * 8, 1 + elapsed * 8, 1);
      shock.material.opacity = 0.6 - elapsed * 1.5;

      requestAnimationFrame(animate);
    };
    animate();
  }

  createOverheatEffect() {
    // Steam/smoke effect
    for (let i = 0; i < 15; i++) {
      const geometry = new THREE.SphereGeometry(
        0.1 + Math.random() * 0.1,
        6,
        6
      );
      const material = new THREE.MeshBasicMaterial({
        color: 0xff4444,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);
      particle.position.y += Math.random() * 0.5;

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 3 + 1,
        (Math.random() - 0.5) * 2
      );

      this.scene.add(particle);

      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 1) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        particle.position.add(velocity.clone().multiplyScalar(0.016));
        particle.scale.setScalar(1 + elapsed * 2);
        particle.material.opacity = 0.4 * (1 - elapsed);

        requestAnimationFrame(animate);
      };
      animate();
    }

    console.log("Brake overheated with enhanced effect!");
  }

  // ============================================
  // Helper Methods
  // ============================================

  updateMeshPosition() {
    if (this.mesh) {
      this.mesh.position.x = this.position.x;
      this.mesh.position.y =
        this.position.y + (this.levelConfig.player.geometry.height || 1.0) / 2;
      this.mesh.position.z = this.position.z;
    }
  }

  getLanePosition(lane) {
    return GAME_CONFIG.LANES.POSITIONS[lane] || 0;
  }

  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  isElevatedLane(lane) {
    return GAME_CONFIG.LANES.ELEVATED.INDICES.includes(lane);
  }

  forceReturnFromElevated() {
    if (!this.isOnElevatedLane) return;

    const centerLane = Math.floor(GAME_CONFIG.LANES.LANES_COUNT / 2);
    this.targetLane = centerLane;
    this.targetX = this.getLanePosition(centerLane);
    this.isTransitioning = true;
    this.transitionProgress = 0;

    this.exitElevatedLane();
  }

  updateBoundingBox() {
    if (!this.mesh) return;

    const size = GAME_CONFIG.COLLISION.PLAYER_HITBOX;
    const center = this.position.clone();
    center.y += size.HEIGHT / 2;

    this.boundingBox.setFromCenterAndSize(
      center,
      new THREE.Vector3(size.WIDTH, size.HEIGHT, size.DEPTH)
    );
  }

  takeDamage(amount) {
    if (this.isInvulnerable) return false;

    this.isInvulnerable = true;
    this.invulnerabilityTimer = GAME_CONFIG.PLAYER.INVULNERABILITY_TIME / 1000;

    // Damage animation
    this.animations.squashAmount.set(0.7, 1.3, 0.7);
    this.animations.speedWobble = 0.5;

    this.createDamageEffect();
    return true;
  }

  createDamageEffect() {
    // Flash red
    const originalEmissive = this.material.emissive.getHex();
    this.material.emissive.setHex(0xff0000);

    // Red damage particles
    for (let i = 0; i < 8; i++) {
      const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
      const material = new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        Math.random() * 2,
        (Math.random() - 0.5) * 4
      );

      this.scene.add(particle);

      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 0.5) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        particle.position.add(velocity.clone().multiplyScalar(0.016));
        particle.material.opacity = 0.8 * (1 - elapsed * 2);
        particle.rotation.x += elapsed * 10;
        particle.rotation.z += elapsed * 10;

        requestAnimationFrame(animate);
      };
      animate();
    }

    setTimeout(() => {
      this.material.emissive.setHex(originalEmissive);
    }, 150);
  }

  collectFragment() {
    // Collection animation
    this.animations.energyPulse = 1;
    this.animations.squashAmount.set(1.2, 0.8, 1.2);

    this.createCollectEffect();
  }

  createCollectEffect() {
    // Cyan burst
    const burstCount = 8;
    for (let i = 0; i < burstCount; i++) {
      const geometry = new THREE.SphereGeometry(0.05, 6, 6);
      const material = new THREE.MeshBasicMaterial({
        color: 0x00ffff,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(this.position);

      const angle = (i / burstCount) * Math.PI * 2;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * 3,
        Math.random() * 2,
        Math.sin(angle) * 3
      );

      this.scene.add(particle);

      const startTime = Date.now();
      const animate = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed > 0.6) {
          this.scene.remove(particle);
          particle.geometry.dispose();
          particle.material.dispose();
          return;
        }

        particle.position.add(velocity.clone().multiplyScalar(0.016));
        particle.material.opacity = 1 - elapsed * 1.5;
        particle.scale.setScalar(1 + elapsed * 2);

        requestAnimationFrame(animate);
      };
      animate();
    }

    // Flash the material
    const originalIntensity = this.material.emissiveIntensity;
    this.material.emissiveIntensity = originalIntensity * 2;

    setTimeout(() => {
      this.material.emissiveIntensity = originalIntensity;
    }, 200);
  }

  // ============================================
  // Update Methods
  // ============================================

  update(deltaTime, elapsedTime) {
    this.updatePhysics(deltaTime);
    this.updateVisuals(deltaTime, elapsedTime);
    this.updateBoundingBox();
  }

  fixedUpdate(deltaTime) {
    this.updatePhysics(deltaTime);
  }

  // ============================================
  // Cleanup
  // ============================================

  destroy() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }

    this.trail.forEach((particle) => {
      if (particle && particle.mesh) {
        this.scene.remove(particle.mesh);
        particle.mesh.geometry.dispose();
        particle.mesh.material.dispose();
      }
    });

    if (this.glow) {
      this.glow.geometry.dispose();
      this.glow.material.dispose();
    }

    if (this.pulseGlow) {
      this.pulseGlow.geometry.dispose();
      this.pulseGlow.material.dispose();
    }

    if (this.core) {
      this.core.geometry.dispose();
      this.coreMaterial.dispose();
    }

    this.energyRings.forEach((ring) => {
      ring.geometry.dispose();
      ring.material.dispose();
    });

    this.speedLines.forEach((line) => {
      line.geometry.dispose();
      line.material.dispose();
    });
  }
}
