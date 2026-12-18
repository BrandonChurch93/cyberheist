// File: src/core/Game.js

/**
 * CYBER HEIST 2089
 * Main Game Engine (REFACTORED)
 * Now focuses on orchestration, delegates to specialized managers
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game.config.js";
import { getLevelConfig } from "../config/levels.config.js";

// Core Systems
import Scene from "./Scene.js";
import Camera from "./Camera.js";
import Renderer from "./Renderer.js";

// Managers
import VFXManager from "../managers/VFXManager.js";

export default class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.isInitialized = false;
    this.isRunning = false;
    this.isPaused = false;

    // Debug mode
    this.debugMode = true;

    // Check canvas validity
    if (!canvas) {
      throw new Error("Canvas element is required");
    }

    console.log("🎮 Initializing CYBER HEIST 2089...");

    // Timing
    this.clock = new THREE.Clock();
    this.deltaTime = 0;
    this.elapsedTime = 0;
    this.fixedTimeStep = GAME_CONFIG.GAME.FIXED_TIME_STEP / 1000;
    this.accumulator = 0;
    this.timeScale = 1.0; // For brake slow-motion

    // Game State
    this.currentLevel = 1;
    this.levelConfig = null;
    this.gameState = "menu";

    // Core Systems (will be initialized)
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.vfxManager = null;

    // Game Systems
    this.stateManager = null;
    this.inputManager = null;
    this.player = null;
    this.playerController = null;
    this.lane = null;

    // System collections
    this.systems = new Map();
    this.entities = new Set();

    // Bind methods
    this.update = this.update.bind(this);
    this.handleResize = this.handleResize.bind(this);

    // Setup debug listener
    this.setupDebugListener();
  }

  // ============================================
  // Debug
  // ============================================

  setupDebugListener() {
    window.addEventListener("keydown", (e) => {
      if (e.key === "F1") {
        e.preventDefault();
        const overlay = document.getElementById("debugOverlay");
        if (overlay) {
          overlay.style.display =
            overlay.style.display === "none" ? "block" : "none";
        }
      }
    });
  }

  // ============================================
  // Initialization
  // ============================================

  async initialize() {
    console.log("Initializing game systems...");

    try {
      // Initialize core rendering systems
      this.initializeCore();

      // Initialize game systems
      await this.initializeSystems();

      // Load initial level
      await this.loadLevel(this.currentLevel);

      // Setup event listeners
      this.setupEventListeners();

      // Mark as initialized
      this.isInitialized = true;

      console.log("✅ Game initialized successfully");
      return true;
    } catch (error) {
      console.error("❌ Failed to initialize game:", error);
      throw error;
    }
  }

  initializeCore() {
    // Create Scene manager
    this.scene = new Scene();

    // Create Camera manager
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new Camera(aspect);

    // Create Renderer manager
    this.renderer = new Renderer(this.canvas);

    // Create VFX Manager
    this.vfxManager = new VFXManager(this.scene.getScene());
    this.systems.set("vfx", this.vfxManager);

    console.log("✓ Core systems initialized");
  }

  async initializeSystems() {
    // Import and initialize game systems
    const StateManager = await import("../managers/StateManager.js");
    this.stateManager = new StateManager.default(this);
    this.systems.set("state", this.stateManager);

    const Input = await import("./Input.js");
    this.inputManager = new Input.default(this);
    this.systems.set("input", this.inputManager);

    // Make game instance globally accessible for debugging
    window.game = this;

    console.log("✓ Game systems initialized");
  }

  // ============================================
  // Level Management
  // ============================================

  async loadLevel(levelId) {
    console.log(`Loading level ${levelId}...`);

    this.currentLevel = levelId;
    this.levelConfig = getLevelConfig(levelId);

    // Clear existing level
    this.clearLevel();

    // Setup scene for new level
    this.scene.setupLevel(this.levelConfig);

    // Enable rain for Level 1
    if (levelId === 1) {
      this.vfxManager.enableRain(true);
    } else {
      this.vfxManager.enableRain(false);
    }

    // Create track and player
    await this.createGameEntities();

    console.log(`✓ Level ${levelId} loaded: ${this.levelConfig.name}`);
  }

  async createGameEntities() {
    // Create Lane system
    const LaneModule = await import("../entities/environment/Lane.js");
    this.lane = new LaneModule.default(this.scene.getScene(), this.levelConfig);
    this.entities.add(this.lane);

    // Create Player
    const PlayerModule = await import("../entities/player/Player.js");
    const ControllerModule = await import(
      "../entities/player/PlayerController.js"
    );

    this.player = new PlayerModule.default(
      this.scene.getScene(),
      this.levelConfig
    );
    this.entities.add(this.player);

    // Set camera target to player
    this.camera.setTarget(this.player);

    // Create player controller
    this.playerController = new ControllerModule.default(
      this.player,
      this.inputManager,
      this.stateManager,
      null // AudioManager will come in Phase 8
    );
    this.systems.set("playerController", this.playerController);

    console.log("✓ Game entities created");
  }

  clearLevel() {
    // Clear VFX
    this.vfxManager.clear();

    // Remove all entities
    this.entities.forEach((entity) => {
      if (entity.destroy) entity.destroy();
    });
    this.entities.clear();

    // Clear scene
    this.scene.clear();
  }

  // ============================================
  // Game Loop
  // ============================================

  startRenderLoop() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.clock.start();
    this.update();

    console.log("✅ Render loop started");
  }

  update() {
    if (!this.isRunning) return;

    // Calculate delta time with time scale
    const rawDelta = Math.min(
      this.clock.getDelta(),
      GAME_CONFIG.GAME.MAX_DELTA_TIME / 1000
    );
    this.deltaTime = rawDelta * this.timeScale;
    this.elapsedTime = this.clock.getElapsedTime();

    // Fixed timestep for physics
    this.accumulator += this.deltaTime;

    while (this.accumulator >= this.fixedTimeStep) {
      if (!this.isPaused && this.gameState === "playing") {
        this.fixedUpdate(this.fixedTimeStep);
      }
      this.accumulator -= this.fixedTimeStep;
    }

    // Variable timestep updates
    if (!this.isPaused) {
      this.variableUpdate(this.deltaTime);
    }

    // Render
    this.render();

    // Continue loop
    requestAnimationFrame(this.update);
  }

  fixedUpdate(dt) {
    // Physics updates with fixed timestep
    this.systems.forEach((system) => {
      if (system.fixedUpdate) system.fixedUpdate(dt);
    });

    this.entities.forEach((entity) => {
      if (entity.fixedUpdate) entity.fixedUpdate(dt);
    });
  }

  variableUpdate(dt) {
    // Update all systems
    this.systems.forEach((system) => {
      if (system && system.update) {
        system.update(dt, this.elapsedTime);
      }
    });

    // Update entities
    this.entities.forEach((entity) => {
      if (entity && entity.update) {
        entity.update(dt, this.elapsedTime);
      }
    });

    // Update scene (animated lights)
    this.scene.update(dt, this.elapsedTime);

    // Update camera
    this.camera.setSpeed(GAME_CONFIG.OBSTACLES.BASE_SPEED);
    this.camera.update(dt);

    // Update VFX with player data
    const currentSpeed = this.player?.isBraking
      ? GAME_CONFIG.PLAYER.BASE_SPEED * GAME_CONFIG.PLAYER.BRAKE_TIME_SCALE
      : GAME_CONFIG.PLAYER.BASE_SPEED;

    this.vfxManager.update(dt, this.elapsedTime, {
      position: this.player?.position,
      speed: currentSpeed,
      isJumping: this.player?.isJumping,
    });
  }

  render() {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene.getScene(), this.camera.getCamera());
    }
  }

  // ============================================
  // Game Control
  // ============================================

  start() {
    console.log("🎮 Starting game...");

    this.gameState = "playing";
    this.isPaused = false;

    if (this.stateManager) {
      this.stateManager.resetSession();
      this.stateManager.currentState = "playing";
    }

    this.startRenderLoop();

    console.log("✅ Game started");
  }

  pause() {
    this.isPaused = true;
    this.gameState = "paused";
    console.log("⏸️ Game paused");
  }

  resume() {
    this.isPaused = false;
    this.gameState = "playing";
    console.log("▶️ Game resumed");
  }

  restart() {
    console.log("🔄 Restarting level...");
    this.loadLevel(this.currentLevel);
    this.start();
  }

  // ============================================
  // Camera Effects (Public API)
  // ============================================

  shakeCamera(intensity = 0.1, duration = 200) {
    if (this.camera) {
      this.camera.shake(intensity, duration);
    }
  }

  // ============================================
  // VFX Effects (Public API)
  // ============================================

  spawnCollectionEffect(position) {
    if (this.vfxManager) {
      this.vfxManager.spawnCollectionBurst(position);
      this.vfxManager.spawnJumpRing(position);
    }
  }

  spawnDamageEffect(position) {
    if (this.vfxManager) {
      this.vfxManager.spawnDamageEffect(position);
      this.renderer.flashScreen(0xff0000, 100);
    }
  }

  // ============================================
  // Event Handlers
  // ============================================

  setupEventListeners() {
    window.addEventListener("resize", this.handleResize);
  }

  handleResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Update camera
    this.camera.resize(width / height);

    // Update renderer
    this.renderer.resize(width, height);
  }

  // ============================================
  // Cleanup
  // ============================================

  destroy() {
    console.log("Destroying game instance...");

    this.isRunning = false;
    this.isPaused = true;

    // Clean up event listeners
    window.removeEventListener("resize", this.handleResize);

    // Destroy all systems
    this.systems.forEach((system) => {
      if (system.destroy) system.destroy();
    });
    this.systems.clear();

    // Clear level
    this.clearLevel();

    // Destroy core systems
    if (this.vfxManager) this.vfxManager.destroy();
    if (this.scene) this.scene.destroy();
    if (this.camera) this.camera.destroy();
    if (this.renderer) this.renderer.destroy();

    console.log("Game instance destroyed");
  }
}
