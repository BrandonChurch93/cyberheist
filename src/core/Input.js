// File: src/core/Input.js

/**
 * CYBER HEIST 2089
 * Input System
 * FIXED: Prevent holding keys for lane switching
 */

import { GAME_CONFIG } from "../config/game.config.js";

export default class Input {
  constructor(game) {
    this.game = game;

    // Input states
    this.keys = new Map();
    this.keysPressed = new Map(); // For single press detection
    this.keysReleased = new Map();

    // Touch state
    this.touches = new Map();
    this.touchStartPos = null;
    this.touchCurrentPos = null;
    this.isTouching = false;

    // Mouse state
    this.mousePosition = { x: 0, y: 0 };
    this.mouseButtons = new Map();

    // Input mapping
    this.keyBindings = {
      // Movement
      moveLeft: ["ArrowLeft", "a", "A"],
      moveRight: ["ArrowRight", "d", "D"],

      // Actions
      jump: ["ArrowUp", "w", "W", " "], // Space included
      brake: ["ArrowDown", "s", "S", "Shift"],

      // System
      pause: ["Escape", "p", "P"],
      restart: ["r", "R"],

      // Debug
      debugMode: ["`"],
      showStats: ["Tab"],
    };

    // Touch zones for mobile
    this.touchZones = {
      left: { x: 0, y: 0.3, width: 0.25, height: 0.4 },
      right: { x: 0.75, y: 0.3, width: 0.25, height: 0.4 },
      jump: { x: 0.25, y: 0, width: 0.5, height: 0.4 },
      brake: { x: 0.25, y: 0.6, width: 0.5, height: 0.4 },
    };

    // Input state for game
    this.inputState = {
      moveLeft: false,
      moveRight: false,
      jump: false,
      brake: false,
      pause: false,
    };

    // LANE SWITCHING - Require key release between presses
    this.laneLeftPressed = false;
    this.laneRightPressed = false;
    this.laneLeftReleased = true;
    this.laneRightReleased = true;

    // Jump tracking
    this.jumpPressed = false;
    this.jumpReleased = true;
    this.canDoubleJump = false;
    this.lastJumpTime = 0;

    // Swipe detection
    this.swipeThreshold = 50; // pixels
    this.swipeStartTime = 0;
    this.swipeMaxTime = 300; // ms

    // Device detection
    this.isMobile = this.detectMobile();
    this.hasTouch = "ontouchstart" in window;

    // Gamepad support
    this.gamepads = new Map();
    this.gamepadDeadzone = 0.2;

    // Bind ALL methods that use 'this' BEFORE setting up listeners
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchMove = this.handleTouchMove.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
    this.handleGamepadConnected = this.handleGamepadConnected.bind(this);
    this.handleGamepadDisconnected = this.handleGamepadDisconnected.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    // Also bind helper methods
    this.isGameKey = this.isGameKey.bind(this);
    this.handleSpecialKeys = this.handleSpecialKeys.bind(this);
    this.updateInputState = this.updateInputState.bind(this);
    this.isActionPressed = this.isActionPressed.bind(this);
    this.detectMobile = this.detectMobile.bind(this);
    this.checkTouchZones = this.checkTouchZones.bind(this);
    this.handleTouchJump = this.handleTouchJump.bind(this);
    this.handleTap = this.handleTap.bind(this);
    this.detectSwipe = this.detectSwipe.bind(this);
    this.handleSwipeLeft = this.handleSwipeLeft.bind(this);
    this.handleSwipeRight = this.handleSwipeRight.bind(this);
    this.handleSwipeUp = this.handleSwipeUp.bind(this);
    this.handleSwipeDown = this.handleSwipeDown.bind(this);
    this.clearTouchInputs = this.clearTouchInputs.bind(this);
    this.triggerHaptic = this.triggerHaptic.bind(this);
    this.updateGamepads = this.updateGamepads.bind(this);
    this.processGamepadInput = this.processGamepadInput.bind(this);
    this.handleJumpInput = this.handleJumpInput.bind(this);
    this.toggleDebugMode = this.toggleDebugMode.bind(this);
    this.clearAllInputs = this.clearAllInputs.bind(this);
    this.update = this.update.bind(this);
    this.destroy = this.destroy.bind(this);

    // Initialize
    this.setupEventListeners();
  }

  // ============================================
  // Initialization
  // ============================================

  setupEventListeners() {
    // Keyboard events
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);

    // Mouse events
    window.addEventListener("mousedown", this.handleMouseDown);
    window.addEventListener("mouseup", this.handleMouseUp);
    window.addEventListener("mousemove", this.handleMouseMove);

    // Touch events
    if (this.hasTouch) {
      window.addEventListener("touchstart", this.handleTouchStart, {
        passive: false,
      });
      window.addEventListener("touchmove", this.handleTouchMove, {
        passive: false,
      });
      window.addEventListener("touchend", this.handleTouchEnd, {
        passive: false,
      });
      window.addEventListener("touchcancel", this.handleTouchEnd, {
        passive: false,
      });
    }

    // Gamepad events
    window.addEventListener("gamepadconnected", this.handleGamepadConnected);
    window.addEventListener(
      "gamepaddisconnected",
      this.handleGamepadDisconnected
    );

    // Prevent context menu on right click - DISABLED FOR DEBUGGING
    // window.addEventListener('contextmenu', (e) => e.preventDefault());

    // Handle visibility change (pause on tab switch)
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    console.log("✓ Input system initialized");
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.clearAllInputs();
      if (this.game.stateManager?.currentState === "playing") {
        this.game.stateManager.setState("paused");
      }
    }
  }

  detectMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  }

  // ============================================
  // Keyboard Input
  // ============================================

  handleKeyDown(event) {
    // Prevent default for game keys
    if (this.isGameKey(event.key)) {
      event.preventDefault();
    }

    // Track key state
    if (!this.keys.get(event.key)) {
      this.keys.set(event.key, true);
      this.keysPressed.set(event.key, true);

      // Log key press for debugging
      console.log("Key pressed:", event.key);
    }

    // Update input state
    this.updateInputState();

    // Handle special keys immediately
    this.handleSpecialKeys(event.key);
  }

  handleKeyUp(event) {
    // Track key state
    this.keys.set(event.key, false);
    this.keysReleased.set(event.key, true);

    // IMPORTANT: Reset lane switch states on key release
    if (this.keyBindings.moveLeft.includes(event.key)) {
      this.laneLeftReleased = true;
      this.laneLeftPressed = false;
    }
    if (this.keyBindings.moveRight.includes(event.key)) {
      this.laneRightReleased = true;
      this.laneRightPressed = false;
    }

    // Update input state
    this.updateInputState();

    // Reset jump state
    if (this.keyBindings.jump.includes(event.key)) {
      this.jumpReleased = true;
    }
  }

  isGameKey(key) {
    // Check if key is bound to any game action
    for (const binding of Object.values(this.keyBindings)) {
      if (binding.includes(key)) return true;
    }
    return false;
  }

  handleSpecialKeys(key) {
    // Pause
    if (this.keyBindings.pause.includes(key)) {
      if (this.game.stateManager) {
        const state = this.game.stateManager.currentState;
        if (state === "playing") {
          this.game.stateManager.setState("paused");
        } else if (state === "paused") {
          this.game.stateManager.setState("playing");
        }
      }
    }

    // Debug mode
    if (this.keyBindings.debugMode.includes(key) && GAME_CONFIG.DEBUG.ENABLED) {
      this.toggleDebugMode();
    }
  }

  updateInputState() {
    // LANE SWITCHING - Only trigger on fresh key press, not held keys
    const leftKeyPressed = this.isActionPressed("moveLeft");
    const rightKeyPressed = this.isActionPressed("moveRight");

    // Left lane switch - require release between presses
    if (leftKeyPressed && this.laneLeftReleased && !this.laneLeftPressed) {
      this.inputState.moveLeft = true;
      this.laneLeftPressed = true;
      this.laneLeftReleased = false;
    } else {
      this.inputState.moveLeft = false;
    }

    // Right lane switch - require release between presses
    if (rightKeyPressed && this.laneRightReleased && !this.laneRightPressed) {
      this.inputState.moveRight = true;
      this.laneRightPressed = true;
      this.laneRightReleased = false;
    } else {
      this.inputState.moveRight = false;
    }

    // Jump (edge detection for double jump)
    const jumpPressed = this.isActionPressed("jump");
    if (jumpPressed && this.jumpReleased) {
      this.inputState.jump = true;
      this.jumpPressed = true;
      this.jumpReleased = false;

      // Check for double jump
      const now = Date.now();
      if (now - this.lastJumpTime < 300 && this.canDoubleJump) {
        this.inputState.doubleJump = true;
      }
      this.lastJumpTime = now;
    } else if (!jumpPressed) {
      this.inputState.jump = false;
      this.inputState.doubleJump = false;
    }

    // Brake (can be held)
    this.inputState.brake = this.isActionPressed("brake");
  }

  isActionPressed(action) {
    const keys = this.keyBindings[action];
    if (!keys) return false;

    for (const key of keys) {
      if (this.keys.get(key)) return true;
    }
    return false;
  }

  wasActionJustPressed(action) {
    const keys = this.keyBindings[action];
    if (!keys) return false;

    for (const key of keys) {
      if (this.keysPressed.get(key)) return true;
    }
    return false;
  }

  // ============================================
  // Touch Input
  // ============================================

  handleTouchStart(event) {
    event.preventDefault();

    this.isTouching = true;
    this.swipeStartTime = Date.now();

    // Handle multiple touches
    for (const touch of event.changedTouches) {
      this.touches.set(touch.identifier, {
        startX: touch.clientX,
        startY: touch.clientY,
        currentX: touch.clientX,
        currentY: touch.clientY,
        startTime: Date.now(),
      });
    }

    // Store first touch for swipe detection
    if (event.touches.length === 1) {
      this.touchStartPos = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
      };
      this.touchCurrentPos = { ...this.touchStartPos };
    }

    // Check touch zones
    this.checkTouchZones(event.touches);

    // Haptic feedback
    this.triggerHaptic("light");
  }

  handleTouchMove(event) {
    event.preventDefault();

    // Update touch positions
    for (const touch of event.changedTouches) {
      const touchData = this.touches.get(touch.identifier);
      if (touchData) {
        touchData.currentX = touch.clientX;
        touchData.currentY = touch.clientY;
      }
    }

    // Update current position for swipe
    if (event.touches.length === 1 && this.touchCurrentPos) {
      this.touchCurrentPos.x = event.touches[0].clientX;
      this.touchCurrentPos.y = event.touches[0].clientY;
    }

    // Check for swipe
    this.detectSwipe();
  }

  handleTouchEnd(event) {
    event.preventDefault();

    // Check for tap
    for (const touch of event.changedTouches) {
      const touchData = this.touches.get(touch.identifier);
      if (touchData) {
        const duration = Date.now() - touchData.startTime;
        const distance = Math.sqrt(
          Math.pow(touchData.currentX - touchData.startX, 2) +
            Math.pow(touchData.currentY - touchData.startY, 2)
        );

        // Tap detection
        if (duration < 200 && distance < 10) {
          this.handleTap(touchData.currentX, touchData.currentY);
        }

        this.touches.delete(touch.identifier);
      }
    }

    // Reset if no touches
    if (event.touches.length === 0) {
      this.isTouching = false;
      this.touchStartPos = null;
      this.touchCurrentPos = null;
      this.clearTouchInputs();
    } else {
      // Update zones with remaining touches
      this.checkTouchZones(event.touches);
    }
  }

  checkTouchZones(touches) {
    // Reset touch inputs
    this.clearTouchInputs();

    // Check each touch against zones
    for (const touch of touches) {
      const x = touch.clientX / window.innerWidth;
      const y = touch.clientY / window.innerHeight;

      // Check each zone
      for (const [action, zone] of Object.entries(this.touchZones)) {
        if (
          x >= zone.x &&
          x <= zone.x + zone.width &&
          y >= zone.y &&
          y <= zone.y + zone.height
        ) {
          switch (action) {
            case "left":
              // Apply same single-press logic for touch
              if (this.laneLeftReleased) {
                this.inputState.moveLeft = true;
                this.laneLeftPressed = true;
                this.laneLeftReleased = false;
              }
              break;
            case "right":
              // Apply same single-press logic for touch
              if (this.laneRightReleased) {
                this.inputState.moveRight = true;
                this.laneRightPressed = true;
                this.laneRightReleased = false;
              }
              break;
            case "jump":
              this.handleTouchJump();
              break;
            case "brake":
              this.inputState.brake = true;
              break;
          }
        }
      }
    }
  }

  handleTouchJump() {
    if (this.jumpReleased) {
      this.inputState.jump = true;
      this.jumpPressed = true;
      this.jumpReleased = false;

      // Check for double jump (double tap)
      const now = Date.now();
      if (now - this.lastJumpTime < 300 && this.canDoubleJump) {
        this.inputState.doubleJump = true;
      }
      this.lastJumpTime = now;
    }
  }

  handleTap(x, y) {
    // Additional tap handling if needed
    const relX = x / window.innerWidth;
    const relY = y / window.innerHeight;

    // Central tap for jump
    if (relX > 0.3 && relX < 0.7 && relY < 0.5) {
      this.handleTouchJump();
    }
  }

  detectSwipe() {
    if (!this.touchStartPos || !this.touchCurrentPos) return;

    const deltaX = this.touchCurrentPos.x - this.touchStartPos.x;
    const deltaY = this.touchCurrentPos.y - this.touchStartPos.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    if (distance > this.swipeThreshold) {
      const duration = Date.now() - this.swipeStartTime;

      if (duration < this.swipeMaxTime) {
        // Determine swipe direction
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          // Horizontal swipe
          if (deltaX > 0) {
            this.handleSwipeRight();
          } else {
            this.handleSwipeLeft();
          }
        } else {
          // Vertical swipe
          if (deltaY > 0) {
            this.handleSwipeDown();
          } else {
            this.handleSwipeUp();
          }
        }

        // Reset swipe detection
        this.touchStartPos = { ...this.touchCurrentPos };
        this.swipeStartTime = Date.now();
      }
    }
  }

  handleSwipeLeft() {
    if (this.laneLeftReleased) {
      this.inputState.moveLeft = true;
      this.laneLeftPressed = true;
      this.laneLeftReleased = false;
      this.triggerHaptic("medium");

      // Reset after a short duration
      setTimeout(() => {
        this.inputState.moveLeft = false;
        this.laneLeftReleased = true;
        this.laneLeftPressed = false;
      }, 100);
    }
  }

  handleSwipeRight() {
    if (this.laneRightReleased) {
      this.inputState.moveRight = true;
      this.laneRightPressed = true;
      this.laneRightReleased = false;
      this.triggerHaptic("medium");

      setTimeout(() => {
        this.inputState.moveRight = false;
        this.laneRightReleased = true;
        this.laneRightPressed = false;
      }, 100);
    }
  }

  handleSwipeUp() {
    this.handleTouchJump();
    this.triggerHaptic("medium");
  }

  handleSwipeDown() {
    this.inputState.brake = true;
    this.triggerHaptic("medium");
  }

  clearTouchInputs() {
    this.inputState.moveLeft = false;
    this.inputState.moveRight = false;
    this.inputState.brake = false;
    this.jumpReleased = true;

    // Also reset lane states
    this.laneLeftReleased = true;
    this.laneRightReleased = true;
    this.laneLeftPressed = false;
    this.laneRightPressed = false;
  }

  triggerHaptic(style = "light") {
    if ("vibrate" in navigator) {
      switch (style) {
        case "light":
          navigator.vibrate(10);
          break;
        case "medium":
          navigator.vibrate(20);
          break;
        case "heavy":
          navigator.vibrate(40);
          break;
      }
    }
  }

  // ============================================
  // Mouse Input
  // ============================================

  handleMouseDown(event) {
    this.mouseButtons.set(event.button, true);
  }

  handleMouseUp(event) {
    this.mouseButtons.set(event.button, false);
  }

  handleMouseMove(event) {
    this.mousePosition.x = event.clientX;
    this.mousePosition.y = event.clientY;
  }

  // ============================================
  // Gamepad Input
  // ============================================

  handleGamepadConnected(event) {
    console.log(`Gamepad connected: ${event.gamepad.id}`);
    this.gamepads.set(event.gamepad.index, event.gamepad);
  }

  handleGamepadDisconnected(event) {
    console.log(`Gamepad disconnected: ${event.gamepad.id}`);
    this.gamepads.delete(event.gamepad.index);
  }

  updateGamepads() {
    // Get latest gamepad states
    const gamepads = navigator.getGamepads();

    for (const gamepad of gamepads) {
      if (!gamepad) continue;

      // Update stored gamepad
      this.gamepads.set(gamepad.index, gamepad);

      // Process input (using first connected gamepad)
      if (gamepad.index === 0) {
        this.processGamepadInput(gamepad);
      }
    }
  }

  processGamepadInput(gamepad) {
    // Left stick or D-pad for movement
    const leftStickX = gamepad.axes[0];
    const dpadLeft = gamepad.buttons[14]?.pressed;
    const dpadRight = gamepad.buttons[15]?.pressed;

    // Apply deadzone and single-press logic for gamepad too
    if (Math.abs(leftStickX) > this.gamepadDeadzone) {
      if (leftStickX < -this.gamepadDeadzone && this.laneLeftReleased) {
        this.inputState.moveLeft = true;
        this.inputState.moveRight = false;
        this.laneLeftPressed = true;
        this.laneLeftReleased = false;
      } else if (leftStickX > this.gamepadDeadzone && this.laneRightReleased) {
        this.inputState.moveRight = true;
        this.inputState.moveLeft = false;
        this.laneRightPressed = true;
        this.laneRightReleased = false;
      }
    } else if (dpadLeft || dpadRight) {
      if (dpadLeft && this.laneLeftReleased) {
        this.inputState.moveLeft = true;
        this.laneLeftPressed = true;
        this.laneLeftReleased = false;
      }
      if (dpadRight && this.laneRightReleased) {
        this.inputState.moveRight = true;
        this.laneRightPressed = true;
        this.laneRightReleased = false;
      }
    } else {
      // Reset when stick/dpad released
      this.inputState.moveLeft = false;
      this.inputState.moveRight = false;
      this.laneLeftReleased = true;
      this.laneRightReleased = true;
      this.laneLeftPressed = false;
      this.laneRightPressed = false;
    }

    // A button (0) for jump
    if (gamepad.buttons[0]?.pressed && this.jumpReleased) {
      this.handleJumpInput();
    } else if (!gamepad.buttons[0]?.pressed) {
      this.jumpReleased = true;
    }

    // Right trigger or B button for brake
    this.inputState.brake =
      gamepad.buttons[7]?.value > 0.5 || gamepad.buttons[1]?.pressed;

    // Start button for pause
    if (gamepad.buttons[9]?.pressed) {
      this.handleSpecialKeys("Escape");
    }
  }

  handleJumpInput() {
    this.inputState.jump = true;
    this.jumpPressed = true;
    this.jumpReleased = false;

    const now = Date.now();
    if (now - this.lastJumpTime < 300 && this.canDoubleJump) {
      this.inputState.doubleJump = true;
    }
    this.lastJumpTime = now;
  }

  // ============================================
  // Input State Access
  // ============================================

  getInputState() {
    return { ...this.inputState };
  }

  isMovingLeft() {
    return this.inputState.moveLeft && !this.inputState.moveRight;
  }

  isMovingRight() {
    return this.inputState.moveRight && !this.inputState.moveLeft;
  }

  isJumping() {
    const jumping = this.inputState.jump;
    this.inputState.jump = false; // Consume jump input
    return jumping;
  }

  isDoubleJumping() {
    const doubleJumping = this.inputState.doubleJump;
    this.inputState.doubleJump = false; // Consume double jump input
    return doubleJumping;
  }

  isBraking() {
    return this.inputState.brake;
  }

  // ============================================
  // Update Loop
  // ============================================

  update(deltaTime) {
    // Clear per-frame states
    this.keysPressed.clear();
    this.keysReleased.clear();

    // Update gamepad input
    if (this.gamepads.size > 0) {
      this.updateGamepads();
    }

    // Update jump availability
    if (this.game.player) {
      this.canDoubleJump = this.game.player.canDoubleJump || false;
    }
  }

  // ============================================
  // Debug
  // ============================================

  toggleDebugMode() {
    const currentDebug = GAME_CONFIG.DEBUG.ENABLED;
    GAME_CONFIG.DEBUG.ENABLED = !currentDebug;

    console.log(`Debug mode: ${GAME_CONFIG.DEBUG.ENABLED ? "ON" : "OFF"}`);

    // Show/hide debug UI
    const fpsMonitor = document.getElementById("fpsMonitor");
    if (fpsMonitor) {
      fpsMonitor.style.display = GAME_CONFIG.DEBUG.ENABLED ? "block" : "none";
    }
  }

  // ============================================
  // Cleanup
  // ============================================

  clearAllInputs() {
    this.keys.clear();
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.touches.clear();
    this.mouseButtons.clear();

    this.inputState = {
      moveLeft: false,
      moveRight: false,
      jump: false,
      brake: false,
      pause: false,
    };

    // Reset lane states
    this.laneLeftReleased = true;
    this.laneRightReleased = true;
    this.laneLeftPressed = false;
    this.laneRightPressed = false;
  }

  destroy() {
    // Remove event listeners
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("mousedown", this.handleMouseDown);
    window.removeEventListener("mouseup", this.handleMouseUp);
    window.removeEventListener("mousemove", this.handleMouseMove);

    if (this.hasTouch) {
      window.removeEventListener("touchstart", this.handleTouchStart);
      window.removeEventListener("touchmove", this.handleTouchMove);
      window.removeEventListener("touchend", this.handleTouchEnd);
    }

    window.removeEventListener("gamepadconnected", this.handleGamepadConnected);
    window.removeEventListener(
      "gamepaddisconnected",
      this.handleGamepadDisconnected
    );
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange
    );

    this.clearAllInputs();

    console.log("Input system destroyed");
  }
}
