// File: src/core/Renderer.js

/**
 * CYBER HEIST 2089
 * Renderer Manager
 * Handles WebGL rendering, quality settings, and post-processing
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game.config.js";

export default class Renderer {
  constructor(canvas) {
    // Canvas element
    this.canvas = canvas;

    // Three.js renderer
    this.renderer = null;

    // Quality settings
    this.currentQuality = "HIGH";
    this.qualityPresets = GAME_CONFIG.PERFORMANCE.QUALITY_PRESETS;

    // Performance monitoring
    this.performanceMonitor = {
      frames: 0,
      lastCheck: performance.now(),
      fps: 60,
      averageFps: 60,
      fpsHistory: [],
    };

    // Auto quality adjustment
    this.autoAdjust = GAME_CONFIG.PERFORMANCE.AUTO_ADJUST;
    this.lastQualityCheck = 0;
    this.qualityCheckInterval = GAME_CONFIG.PERFORMANCE.QUALITY_CHECK_INTERVAL;

    // Render settings
    this.pixelRatio = 1;
    this.renderScale = 1;

    // Initialize
    this.initialize();
  }

  // ============================================
  // Initialization
  // ============================================

  initialize() {
    console.log("Initializing Renderer...");

    if (!this.canvas) {
      throw new Error("Canvas element is required for Renderer");
    }

    // Create WebGL renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
    });

    // Configure renderer
    this.configureRenderer();

    // Set initial size
    this.resize(window.innerWidth, window.innerHeight);

    // Apply initial quality preset
    this.setQuality(this.detectInitialQuality());

    console.log(`✓ Renderer initialized (Quality: ${this.currentQuality})`);
  }

  configureRenderer() {
    // Basic settings
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Shadow configuration
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = true;

    // Set clear color - pure black for cyberpunk
    this.renderer.setClearColor(0x000000, 1);

    // Performance optimizations
    this.renderer.sortObjects = true;
    this.renderer.physicallyCorrectLights = true;
  }

  // ============================================
  // Quality Management
  // ============================================

  detectInitialQuality() {
    // Detect device capabilities
    const gl = this.renderer.getContext();
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");

    if (debugInfo) {
      const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
      const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);

      console.log(`GPU: ${vendor} - ${renderer}`);

      // Basic GPU detection
      if (renderer.includes("Intel")) {
        return "MEDIUM";
      } else if (renderer.includes("NVIDIA") || renderer.includes("AMD")) {
        return "HIGH";
      }
    }

    // Check device pixel ratio
    if (window.devicePixelRatio > 2) {
      return "MEDIUM"; // High DPI displays need more resources
    }

    // Default to HIGH and let auto-adjust handle it
    return "HIGH";
  }

  setQuality(qualityLevel) {
    if (!this.qualityPresets[qualityLevel]) {
      console.warn(`Invalid quality level: ${qualityLevel}`);
      return;
    }

    this.currentQuality = qualityLevel;
    const preset = this.qualityPresets[qualityLevel];

    // Apply shadow settings
    this.renderer.shadowMap.enabled = preset.shadows;

    // Apply render scale
    this.renderScale = preset.renderScale;
    this.updateRenderSize();

    // Apply pixel ratio (capped for performance)
    const maxPixelRatio = preset.textureQuality * 2;
    this.pixelRatio = Math.min(window.devicePixelRatio, maxPixelRatio);
    this.renderer.setPixelRatio(this.pixelRatio);

    // Notify other systems of quality change
    this.onQualityChange(preset);

    console.log(`Renderer quality set to: ${qualityLevel}`);
  }

  onQualityChange(preset) {
    // Emit event for other systems to adjust
    // VFXManager will listen to this to adjust particle counts
    if (window.game) {
      window.game.systems.forEach((system) => {
        if (system.onQualityChange) {
          system.onQualityChange(preset);
        }
      });
    }
  }

  // ============================================
  // Performance Monitoring
  // ============================================

  updatePerformance() {
    this.performanceMonitor.frames++;

    const now = performance.now();
    const delta = now - this.performanceMonitor.lastCheck;

    // Calculate FPS every second
    if (delta >= 1000) {
      this.performanceMonitor.fps = Math.round(
        (this.performanceMonitor.frames * 1000) / delta
      );

      // Add to history
      this.performanceMonitor.fpsHistory.push(this.performanceMonitor.fps);
      if (this.performanceMonitor.fpsHistory.length > 10) {
        this.performanceMonitor.fpsHistory.shift();
      }

      // Calculate average
      this.performanceMonitor.averageFps = Math.round(
        this.performanceMonitor.fpsHistory.reduce((a, b) => a + b, 0) /
          this.performanceMonitor.fpsHistory.length
      );

      // Reset counter
      this.performanceMonitor.frames = 0;
      this.performanceMonitor.lastCheck = now;

      // Update FPS display if it exists
      this.updateFPSDisplay();

      // Check for auto quality adjustment
      if (this.autoAdjust) {
        this.checkAutoQuality(now);
      }
    }
  }

  updateFPSDisplay() {
    const fpsElement = document.getElementById("fpsValue");
    if (fpsElement) {
      fpsElement.textContent = this.performanceMonitor.fps;

      // Color code based on performance
      if (this.performanceMonitor.fps < 30) {
        fpsElement.className = "fps-value critical";
      } else if (this.performanceMonitor.fps < 45) {
        fpsElement.className = "fps-value warning";
      } else {
        fpsElement.className = "fps-value";
      }
    }
  }

  checkAutoQuality(now) {
    // Only check every few seconds
    if (now - this.lastQualityCheck < this.qualityCheckInterval) {
      return;
    }

    this.lastQualityCheck = now;

    const avgFps = this.performanceMonitor.averageFps;
    const targetFps = GAME_CONFIG.PERFORMANCE.FPS_TARGET;
    const minFps = GAME_CONFIG.PERFORMANCE.FPS_MIN_THRESHOLD;

    // Downgrade if performance is poor
    if (avgFps < minFps) {
      if (this.currentQuality === "ULTRA") {
        this.setQuality("HIGH");
      } else if (this.currentQuality === "HIGH") {
        this.setQuality("MEDIUM");
      } else if (this.currentQuality === "MEDIUM") {
        this.setQuality("LOW");
      }
    }
    // Upgrade if performance is great
    else if (avgFps >= targetFps - 5) {
      if (
        this.currentQuality === "LOW" &&
        this.performanceMonitor.fpsHistory.every((fps) => fps >= targetFps)
      ) {
        this.setQuality("MEDIUM");
      } else if (
        this.currentQuality === "MEDIUM" &&
        this.performanceMonitor.fpsHistory.every((fps) => fps >= targetFps)
      ) {
        this.setQuality("HIGH");
      }
    }
  }

  // ============================================
  // Rendering
  // ============================================

  render(scene, camera) {
    if (!this.renderer || !scene || !camera) {
      return;
    }

    // Update performance counter
    this.updatePerformance();

    // Render the scene
    this.renderer.render(scene, camera);
  }

  // ============================================
  // Screen Effects (Preparation for post-processing)
  // ============================================

  flashScreen(color = 0xffffff, duration = 100) {
    // Create overlay div for flash effect
    const flash = document.createElement("div");
    flash.style.position = "fixed";
    flash.style.top = "0";
    flash.style.left = "0";
    flash.style.width = "100%";
    flash.style.height = "100%";
    flash.style.backgroundColor = `#${color.toString(16).padStart(6, "0")}`;
    flash.style.opacity = "0.5";
    flash.style.pointerEvents = "none";
    flash.style.zIndex = "9999";
    flash.style.mixBlendMode = "screen";

    document.body.appendChild(flash);

    // Fade out
    setTimeout(() => {
      flash.style.transition = `opacity ${duration}ms`;
      flash.style.opacity = "0";

      setTimeout(() => {
        document.body.removeChild(flash);
      }, duration);
    }, 10);
  }

  chromaticAberration(intensity = 1) {
    // This would be implemented with post-processing in Phase 11
    // For now, we'll prepare the structure
    console.log(`Chromatic aberration: ${intensity}`);
  }

  // ============================================
  // Resize
  // ============================================

  resize(width, height) {
    this.width = width;
    this.height = height;

    this.updateRenderSize();
  }

  updateRenderSize() {
    if (!this.renderer) return;

    // Apply render scale for performance
    const renderWidth = Math.floor(this.width * this.renderScale);
    const renderHeight = Math.floor(this.height * this.renderScale);

    this.renderer.setSize(renderWidth, renderHeight);

    // If using render scale, stretch canvas
    if (this.renderScale !== 1) {
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
  }

  // ============================================
  // Utilities
  // ============================================

  screenshot() {
    // Capture current frame
    this.renderer.preserveDrawingBuffer = true;
    const dataURL = this.renderer.domElement.toDataURL("image/png");
    this.renderer.preserveDrawingBuffer = false;

    // Download link
    const link = document.createElement("a");
    link.download = `cyber-heist-${Date.now()}.png`;
    link.href = dataURL;
    link.click();
  }

  getInfo() {
    return {
      memory: this.renderer.info.memory,
      render: this.renderer.info.render,
      fps: this.performanceMonitor.fps,
      averageFps: this.performanceMonitor.averageFps,
      quality: this.currentQuality,
    };
  }

  // ============================================
  // Getters
  // ============================================

  getRenderer() {
    return this.renderer;
  }

  getPixelRatio() {
    return this.pixelRatio;
  }

  // ============================================
  // Destroy
  // ============================================

  destroy() {
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }

    console.log("Renderer destroyed");
  }
}
