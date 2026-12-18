// File: src/main.js

/**
 * CYBER HEIST 2089
 * Main Application Entry Point
 * Handles routing, initialization, and core setup
 */

// ============================================
// Constants
// ============================================

const APP_CONFIG = {
  VERSION: "1.0.0",
  DEBUG: import.meta.env.VITE_DEBUG_MODE === "true",
  SHOW_FPS: import.meta.env.VITE_SHOW_FPS === "true",
  SKIP_INTRO: import.meta.env.VITE_SKIP_INTRO === "true",
};

// ============================================
// Application State
// ============================================

class AppState {
  constructor() {
    this.currentPage = this.detectCurrentPage();
    this.gameInstance = null;
    this.isLoading = false;
    this.audioEnabled = this.loadAudioPreference();
    this.quality = this.loadQualityPreference();
    this.hasInitialized = false;
  }

  detectCurrentPage() {
    const path = window.location.pathname;
    if (path.includes("game.html")) return "game";
    return "landing";
  }

  loadAudioPreference() {
    const stored = localStorage.getItem("cyberheist_audio");
    return stored !== "false"; // Default to true
  }

  loadQualityPreference() {
    return localStorage.getItem("cyberheist_quality") || "auto";
  }

  savePreferences() {
    localStorage.setItem("cyberheist_audio", this.audioEnabled);
    localStorage.setItem("cyberheist_quality", this.quality);
  }
}

// ============================================
// Performance Monitor
// ============================================

class PerformanceMonitor {
  constructor() {
    this.fps = 60;
    this.frameCount = 0;
    this.lastTime = performance.now();
    this.fpsElement = null;
    this.isMonitoring = false;
  }

  start() {
    if (!APP_CONFIG.SHOW_FPS && !APP_CONFIG.DEBUG) return;

    this.fpsElement = document.getElementById("fpsMonitor");
    if (this.fpsElement) {
      this.fpsElement.style.display = "block";
      this.isMonitoring = true;
      this.update();
    }
  }

  update() {
    if (!this.isMonitoring) return;

    this.frameCount++;
    const currentTime = performance.now();
    const delta = currentTime - this.lastTime;

    if (delta >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / delta);
      this.frameCount = 0;
      this.lastTime = currentTime;
      this.updateDisplay();
    }

    requestAnimationFrame(() => this.update());
  }

  updateDisplay() {
    if (!this.fpsElement) return;

    const fpsValue = document.getElementById("fpsValue");
    if (fpsValue) {
      fpsValue.textContent = this.fps;

      // Color coding for performance
      fpsValue.classList.remove("warning", "critical");
      if (this.fps < 30) {
        fpsValue.classList.add("critical");
      } else if (this.fps < 50) {
        fpsValue.classList.add("warning");
      }
    }
  }

  stop() {
    this.isMonitoring = false;
  }
}

// ============================================
// Page Router
// ============================================

class Router {
  static navigateToGame(levelId = 1) {
    // Save current state
    appState.savePreferences();

    // Store level selection
    sessionStorage.setItem("cyberheist_selected_level", levelId);

    // Navigate with loading transition
    this.transitionToPage("/game.html");
  }

  static navigateToMenu() {
    this.transitionToPage("/");
  }

  static transitionToPage(url) {
    // Create or show loading overlay
    const loadingOverlay = document.getElementById("loadingOverlay");
    if (loadingOverlay) {
      loadingOverlay.classList.add("active");

      // Animate loading progress
      const progress = document.getElementById("loadingProgress");
      const percent = document.getElementById("loadingPercent");
      let value = 0;

      const interval = setInterval(() => {
        value += Math.random() * 30;
        value = Math.min(value, 90);

        if (progress) progress.style.width = `${value}%`;
        if (percent) percent.textContent = `${Math.round(value)}%`;

        if (value >= 90) {
          clearInterval(interval);

          // Complete loading and navigate
          setTimeout(() => {
            if (progress) progress.style.width = "100%";
            if (percent) percent.textContent = "100%";

            setTimeout(() => {
              window.location.href = url;
            }, 200);
          }, 100);
        }
      }, 100);
    } else {
      // Direct navigation if no loading overlay
      window.location.href = url;
    }
  }
}

// ============================================
// Landing Page Controller
// ============================================

class LandingController {
  constructor() {
    this.initializeEventListeners();
    this.startBackgroundAnimation();
  }

  initializeEventListeners() {
    // Breach button - start game
    const breachBtn = document.getElementById("breachButton");
    if (breachBtn) {
      breachBtn.addEventListener("click", () => {
        this.playClickSound();
        Router.navigateToGame(1);
      });
    }

    // Controls button
    const controlsBtn = document.getElementById("controlsBtn");
    if (controlsBtn) {
      controlsBtn.addEventListener("click", () => {
        this.playClickSound();
        this.showControlsModal();
      });
    }

    // Audio toggle
    const audioBtn = document.getElementById("audioBtn");
    if (audioBtn) {
      audioBtn.addEventListener("click", () => {
        this.toggleAudio();
      });
    }

    // Quality selector
    const qualityBtn = document.getElementById("qualityBtn");
    if (qualityBtn) {
      qualityBtn.addEventListener("click", () => {
        this.cycleQuality();
      });
    }

    // Modal close
    const modalClose = document.getElementById("modalClose");
    if (modalClose) {
      modalClose.addEventListener("click", () => {
        this.hideControlsModal();
      });
    }

    // Close modal on background click
    const modal = document.getElementById("controlsModal");
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          this.hideControlsModal();
        }
      });
    }
  }

  showControlsModal() {
    const modal = document.getElementById("controlsModal");
    if (modal) {
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
  }

  hideControlsModal() {
    const modal = document.getElementById("controlsModal");
    if (modal) {
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      this.playClickSound();
    }
  }

  toggleAudio() {
    appState.audioEnabled = !appState.audioEnabled;
    appState.savePreferences();

    const audioBtn = document.getElementById("audioBtn");
    if (audioBtn) {
      const span = audioBtn.querySelector("span");
      if (appState.audioEnabled) {
        audioBtn.classList.add("active");
        if (span) span.textContent = "AUDIO: ON";
      } else {
        audioBtn.classList.remove("active");
        if (span) span.textContent = "AUDIO: OFF";
      }
    }

    this.playClickSound();
  }

  cycleQuality() {
    const qualities = ["auto", "high", "medium", "low"];
    const currentIndex = qualities.indexOf(appState.quality);
    const nextIndex = (currentIndex + 1) % qualities.length;

    appState.quality = qualities[nextIndex];
    appState.savePreferences();

    const qualityBtn = document.getElementById("qualityBtn");
    if (qualityBtn) {
      const span = qualityBtn.querySelector("span");
      if (span) span.textContent = `QUALITY: ${appState.quality.toUpperCase()}`;
    }

    this.playClickSound();
  }

  playClickSound() {
    if (!appState.audioEnabled) return;

    // Create a simple click sound using Web Audio API
    try {
      const audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = "sine";

      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.05
      );

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.05);
    } catch (e) {
      console.log("Audio context not available");
    }
  }

  startBackgroundAnimation() {
    // Create floating particles
    const particleField = document.getElementById("particleField");
    if (particleField) {
      for (let i = 0; i < 20; i++) {
        const particle = document.createElement("div");
        particle.className = "particle";
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.animationDelay = `${Math.random() * 15}s`;
        particle.style.animationDuration = `${15 + Math.random() * 10}s`;
        particleField.appendChild(particle);
      }
    }
  }
}

// ============================================
// Game Page Controller
// ============================================

class GameController {
  constructor() {
    this.performanceMonitor = new PerformanceMonitor();
    this.initializeGame();
  }

  async initializeGame() {
    try {
      // Show loading state
      console.log("Initializing CYBER HEIST 2089 Game Engine...");

      // Start performance monitoring
      this.performanceMonitor.start();

      // Initialize game systems
      const Game = await import("./core/Game.js");
      const canvas = document.getElementById("gameCanvas");

      if (!canvas) {
        throw new Error("Game canvas not found");
      }

      appState.gameInstance = new Game.default(canvas);
      await appState.gameInstance.initialize();

      // Start the game after a short delay for loading
      setTimeout(() => {
        appState.gameInstance.start();
        console.log("✅ Game started successfully");
      }, 1000);

      // Initialize HUD event listeners
      this.initializeHUD();

      // Check for mobile
      this.checkMobileDevice();

      console.log("Game initialization complete");
    } catch (error) {
      console.error("Failed to initialize game:", error);
      this.showError("Failed to initialize game engine");
    }
  }

  initializeHUD() {
    // Pause/Resume functionality
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        this.togglePause();
      }
    });

    // Pause menu buttons
    const resumeBtn = document.getElementById("resumeBtn");
    if (resumeBtn) {
      resumeBtn.addEventListener("click", () => this.resumeGame());
    }

    const restartBtn = document.getElementById("restartBtn");
    if (restartBtn) {
      restartBtn.addEventListener("click", () => this.restartLevel());
    }

    const quitBtn = document.getElementById("quitBtn");
    if (quitBtn) {
      quitBtn.addEventListener("click", () => Router.navigateToMenu());
    }

    // Game over buttons
    const retryBtn = document.getElementById("retryBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => this.restartLevel());
    }

    const nextBtn = document.getElementById("nextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => this.nextLevel());
    }

    const menuBtn = document.getElementById("menuBtn");
    if (menuBtn) {
      menuBtn.addEventListener("click", () => Router.navigateToMenu());
    }
  }

  checkMobileDevice() {
    const isMobile =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );

    if (isMobile || window.innerWidth < 768) {
      const mobileControls = document.getElementById("mobileControls");
      if (mobileControls) {
        mobileControls.style.display = "block";
        this.initializeTouchControls();
      }
    }
  }

  initializeTouchControls() {
    // Touch control implementation will be added with Input system
    console.log("Mobile controls initialized");
  }

  togglePause() {
    const pauseOverlay = document.getElementById("pauseOverlay");
    if (pauseOverlay) {
      if (pauseOverlay.style.display === "none") {
        this.pauseGame();
      } else {
        this.resumeGame();
      }
    }
  }

  pauseGame() {
    const pauseOverlay = document.getElementById("pauseOverlay");
    if (pauseOverlay) {
      pauseOverlay.style.display = "flex";
    }

    // Pause game logic (to be implemented)
    if (appState.gameInstance) {
      // appState.gameInstance.pause();
    }
  }

  resumeGame() {
    const pauseOverlay = document.getElementById("pauseOverlay");
    if (pauseOverlay) {
      pauseOverlay.style.display = "none";
    }

    // Resume game logic (to be implemented)
    if (appState.gameInstance) {
      // appState.gameInstance.resume();
    }
  }

  restartLevel() {
    console.log("Restarting level...");
    // Implementation will be added with game logic
  }

  nextLevel() {
    console.log("Loading next level...");
    // Implementation will be added with level system
  }

  showError(message) {
    console.error(message);
    // Could show error in UI
  }
}

// ============================================
// Initialize Application
// ============================================

const appState = new AppState();

// Initialize based on current page
function initializeApp() {
  console.log(`CYBER HEIST 2089 v${APP_CONFIG.VERSION}`);
  console.log(`Current page: ${appState.currentPage}`);

  if (appState.currentPage === "landing") {
    new LandingController();
  } else if (appState.currentPage === "game") {
    new GameController();
  }

  // Mark as initialized
  appState.hasInitialized = true;
}

// Wait for DOM to be ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp);
} else {
  initializeApp();
}

// Export for game.html
export { Router, appState };
export function initGame() {
  if (!appState.hasInitialized) {
    new GameController();
    appState.hasInitialized = true;
  }
}
