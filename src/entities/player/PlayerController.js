// File: src/entities/player/PlayerController.js

/**
 * CYBER HEIST 2089
 * Player Controller
 * FIXED: Single key press for lane switching, no holding
 */

import { GAME_CONFIG } from "../../config/game.config.js";

export default class PlayerController {
  constructor(player, inputManager, stateManager, audioManager = null) {
    this.player = player;
    this.inputManager = inputManager;
    this.stateManager = stateManager;
    this.audioManager = audioManager;

    // Control state
    this.isEnabled = true;
    this.inputBuffer = [];

    // LANE SWITCHING - Track key states to prevent holding
    this.leftKeyWasPressed = false;
    this.rightKeyWasPressed = false;

    // Audio feedback flags
    this.lastJumpSound = 0;
    this.lastBrakeSound = 0;
    this.lastLaneSwitchSound = 0;

    // Setup callbacks
    this.setupPlayerCallbacks();

    // Bind methods
    this.update = this.update.bind(this);
    this.handleInput = this.handleInput.bind(this);
  }

  // ============================================
  // Setup
  // ============================================

  setupPlayerCallbacks() {
    // Connect player events to state manager
    this.player.onElevatedLaneEnter = () => {
      if (this.stateManager && this.stateManager.playerData) {
        this.stateManager.playerData.isOnElevatedLane = true;
        this.stateManager.playerData.elevatedLaneTimer =
          GAME_CONFIG.LANES.ELEVATED.TIMER_DURATION;
      }

      // Show elevated timer UI
      this.showElevatedTimer();

      // Play elevation sound
      this.playSound("elevate");
    };

    this.player.onElevatedLaneExit = () => {
      if (this.stateManager && this.stateManager.playerData) {
        this.stateManager.playerData.isOnElevatedLane = false;
        this.stateManager.playerData.elevatedLaneTimer = 0;
      }

      // Hide elevated timer UI
      this.hideElevatedTimer();

      // Play exit sound
      this.playSound("descend");
    };

    // Listen for forced return from state manager
    if (this.stateManager && this.stateManager.on) {
      this.stateManager.on("forceReturnToNormalLane", () => {
        this.player.forceReturnFromElevated();
      });
    }
  }

  // ============================================
  // Input Handling - FIXED VERSION
  // ============================================

  handleInput(deltaTime) {
    if (!this.isEnabled) return;

    const input = this.inputManager.getInputState();

    // LANE SWITCHING - Only allow one switch per key press
    // Check if left key is NEWLY pressed (wasn't pressed last frame)
    if (input.moveLeft && !this.leftKeyWasPressed) {
      // Check if we CAN move left
      if (this.player.lane > 0 && !this.player.isTransitioning) {
        if (this.player.switchLane(-1)) {
          this.onLaneSwitch(-1);
        }
      }
      this.leftKeyWasPressed = true; // Mark as pressed
    } else if (!input.moveLeft) {
      this.leftKeyWasPressed = false; // Reset when released
    }

    // Check if right key is NEWLY pressed (wasn't pressed last frame)
    if (input.moveRight && !this.rightKeyWasPressed) {
      // Check if we CAN move right (lanes are 0-4, so max is 4)
      if (this.player.lane < 4 && !this.player.isTransitioning) {
        if (this.player.switchLane(1)) {
          this.onLaneSwitch(1);
        }
      }
      this.rightKeyWasPressed = true; // Mark as pressed
    } else if (!input.moveRight) {
      this.rightKeyWasPressed = false; // Reset when released
    }

    // Jumping
    if (this.inputManager.isJumping()) {
      if (this.player.jump()) {
        this.onJump();
      }
    } else if (this.inputManager.isDoubleJumping()) {
      if (this.player.jump()) {
        this.onDoubleJump();
      }
    }

    // Braking
    if (input.brake) {
      if (!this.player.isBraking) {
        if (this.player.startBrake()) {
          this.onBrakeStart();
        }
      }
    } else {
      if (this.player.isBraking) {
        this.player.stopBrake();
        this.onBrakeStop();
      }
    }

    // Update state manager with player state
    this.updateStateManager();
  }

  // ============================================
  // State Updates
  // ============================================

  updateStateManager() {
    // Check if stateManager and playerData exist
    if (!this.stateManager || !this.stateManager.playerData) {
      return; // Exit early if not ready
    }

    const playerData = this.stateManager.playerData;

    // Update position
    playerData.lane = this.player.lane;
    playerData.isJumping = this.player.isJumping;
    playerData.isDoubleJumping = this.player.isDoubleJumping;
    playerData.isBraking = this.player.isBraking;
    playerData.isInvulnerable = this.player.isInvulnerable;

    // Update brake display ONLY - no scoring
    const brakePercentage =
      (this.player.brakeAmount / GAME_CONFIG.PLAYER.MAX_BRAKE) * 100;

    // Update UI directly for brake
    const brakeFill = document.getElementById("brakeFill");
    if (brakeFill) {
      brakeFill.style.width = `${brakePercentage}%`;
    }

    // Show overheat warning
    const brakeOverheat = document.getElementById("brakeOverheat");
    if (brakeOverheat) {
      if (this.player.isOverheated) {
        brakeOverheat.classList.add("active");
      } else {
        brakeOverheat.classList.remove("active");
      }
    }

    // Update elevated timer display
    if (this.player.isOnElevatedLane) {
      this.updateElevatedTimer();
    }
  }

  // ============================================
  // UI Updates
  // ============================================

  showElevatedTimer() {
    const timerElement = document.getElementById("elevatedTimer");
    if (timerElement) {
      timerElement.style.display = "block";
      setTimeout(() => {
        timerElement.style.opacity = "1";
      }, 10);
    }
  }

  hideElevatedTimer() {
    const timerElement = document.getElementById("elevatedTimer");
    if (timerElement) {
      timerElement.style.opacity = "0";
      setTimeout(() => {
        timerElement.style.display = "none";
      }, 300);
    }
  }

  updateElevatedTimer() {
    const timerFill = document.getElementById("timerFill");
    const timerText = document.getElementById("timerText");

    if (timerFill && timerText) {
      const percentage =
        (this.player.elevatedLaneTimer /
          GAME_CONFIG.LANES.ELEVATED.TIMER_DURATION) *
        100;
      timerFill.style.width = `${percentage}%`;
      timerText.textContent = `${this.player.elevatedLaneTimer.toFixed(1)}s`;

      // Warning color when low
      if (
        this.player.elevatedLaneTimer < GAME_CONFIG.LANES.ELEVATED.WARNING_TIME
      ) {
        timerFill.style.background =
          "linear-gradient(90deg, #FF00FF 0%, #FF0044 100%)";
      } else {
        timerFill.style.background =
          "linear-gradient(90deg, #00FFFF 0%, #FF00FF 100%)";
      }
    }
  }

  // ============================================
  // Action Callbacks
  // ============================================

  onLaneSwitch(direction) {
    // REMOVED: Combo update - we don't have scoring yet
    // this.stateManager.updateCombo();

    // Play sound
    this.playSound("switch");

    // Haptic feedback for mobile
    if (this.inputManager.isMobile) {
      this.inputManager.triggerHaptic("light");
    }

    // Camera shake (very subtle)
    this.triggerCameraShake(0.05, 50);
  }

  onJump() {
    // Play jump sound
    this.playSound("jump");

    // Trigger VFX
    if (window.game && window.game.vfxManager) {
      window.game.vfxManager.spawnJumpRing(this.player.position, 0x00ffff);
    }

    // REMOVED: State updates - no scoring yet
  }

  onDoubleJump() {
    // Play enhanced jump sound
    this.playSound("doubleJump");

    // Trigger VFX
    if (window.game && window.game.vfxManager) {
      window.game.vfxManager.spawnJumpRing(this.player.position, 0xff00ff);
    }

    // REMOVED: Bonus points - no scoring yet
  }

  onBrakeStart() {
    // Play brake sound
    this.playSound("brake");

    // Slow time effect
    if (window.game) {
      window.game.timeScale = GAME_CONFIG.PLAYER.BRAKE_TIME_SCALE;
    }
  }

  onBrakeStop() {
    // Stop brake sound
    this.stopSound("brake");

    // Reset time
    if (window.game) {
      window.game.timeScale = 1.0;
    }
  }

  // ============================================
  // Audio
  // ============================================

  playSound(soundName) {
    if (!this.audioManager) {
      // No audio manager yet - that's Phase 8
      return;
    }

    // Audio implementation will come in Phase 8
  }

  stopSound(soundName) {
    if (!this.audioManager) return;
    // Audio implementation will come in Phase 8
  }

  createWhooshSound() {
    // Simple whoosh sound for lane switching
    // Disabled for now - will implement properly in Phase 8
    return;
  }

  // ============================================
  // Camera Effects
  // ============================================

  triggerCameraShake(intensity, duration) {
    // Use the new refactored camera shake method
    if (window.game && window.game.shakeCamera) {
      window.game.shakeCamera(intensity, duration);
    }
  }

  // ============================================
  // Collision Callbacks (For Phase 6)
  // ============================================

  onObstacleHit(obstacle) {
    // Will implement in Phase 6 with obstacles
    if (window.game) {
      window.game.spawnDamageEffect(this.player.position);
    }
  }

  onFragmentCollect(fragment) {
    // Will implement in Phase 7 with collectibles
    if (window.game) {
      window.game.spawnCollectionEffect(this.player.position);
    }
  }

  onNearMiss(obstacle) {
    // Will implement in Phase 6 with obstacles
  }

  updateFragmentCounter() {
    // Will implement in Phase 7 with collectibles
  }

  // ============================================
  // Control Management
  // ============================================

  enable() {
    this.isEnabled = true;
  }

  disable() {
    this.isEnabled = false;

    // Stop any ongoing actions
    if (this.player.isBraking) {
      this.player.stopBrake();
      this.onBrakeStop();
    }
  }

  // ============================================
  // Update
  // ============================================

  update(deltaTime) {
    if (!this.player || !this.inputManager) return;

    // Process input
    this.handleInput(deltaTime);

    // Update player
    this.player.update(deltaTime, window.game?.clock.getElapsedTime() || 0);
  }

  fixedUpdate(deltaTime) {
    if (this.player) {
      this.player.fixedUpdate(deltaTime);
    }
  }

  // ============================================
  // Cleanup
  // ============================================

  destroy() {
    this.disable();

    // Remove event listeners
    if (this.stateManager && this.stateManager.off) {
      this.stateManager.off("forceReturnToNormalLane");
    }

    console.log("PlayerController destroyed");
  }
}
