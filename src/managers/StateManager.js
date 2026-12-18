// File: src/managers/StateManager.js

/**
 * CYBER HEIST 2089
 * State Manager
 * Handles game state transitions and flow
 */

import { GAME_CONFIG } from "../config/game.config.js";

class StateManager {
  constructor(game) {
    this.game = game;

    // State machine
    this.states = {
      MENU: "menu",
      LOADING: "loading",
      COUNTDOWN: "countdown",
      PLAYING: "playing",
      PAUSED: "paused",
      GAME_OVER: "gameover",
      VICTORY: "victory",
      TRANSITIONING: "transitioning",
    };

    this.currentState = this.states.MENU;
    this.previousState = null;
    this.nextState = null;

    // Game session data
    this.sessionData = {
      level: 1,
      score: 0,
      fragments: 0,
      maxCombo: 0,
      startTime: 0,
      endTime: 0,
      pausedTime: 0,
      attempts: 0,
      damageEvents: [],
      collectEvents: [],
    };

    // Player data
    this.playerData = {
      health: GAME_CONFIG.PLAYER.MAX_HEALTH,
      brake: GAME_CONFIG.PLAYER.MAX_BRAKE,
      lane: GAME_CONFIG.PLAYER.STARTING_LANE,
      isJumping: false,
      isDoubleJumping: false,
      isBraking: false,
      isInvulnerable: false,
      isOnElevatedLane: false,
      elevatedLaneTimer: 0,
      combo: 0,
      comboTimer: 0,
    };

    // Level progress
    this.levelProgress = {
      distance: 0,
      time: 0,
      obstaclesPassed: 0,
      fragmentsCollected: 0,
      nearMisses: 0,
      perfectDodges: 0,
    };

    // State transition callbacks
    this.stateCallbacks = new Map();
    this.setupStateCallbacks();

    // Event emitter for UI updates
    this.listeners = new Map();
  }

  // ============================================
  // State Management
  // ============================================

  setState(newState, data = {}) {
    if (this.currentState === newState) return;

    console.log(`State transition: ${this.currentState} → ${newState}`);

    // Store previous state
    this.previousState = this.currentState;

    // Exit current state
    this.exitState(this.currentState);

    // Update state
    this.currentState = newState;

    // Enter new state
    this.enterState(newState, data);

    // Emit state change event
    this.emit("stateChange", {
      previous: this.previousState,
      current: this.currentState,
      data,
    });
  }

  enterState(state, data) {
    const callback = this.stateCallbacks.get(`enter_${state}`);
    if (callback) callback(data);

    switch (state) {
      case this.states.MENU:
        this.enterMenu();
        break;

      case this.states.LOADING:
        this.enterLoading(data);
        break;

      case this.states.COUNTDOWN:
        this.enterCountdown();
        break;

      case this.states.PLAYING:
        this.enterPlaying();
        break;

      case this.states.PAUSED:
        this.enterPaused();
        break;

      case this.states.GAME_OVER:
        this.enterGameOver(data);
        break;

      case this.states.VICTORY:
        this.enterVictory(data);
        break;
    }
  }

  exitState(state) {
    const callback = this.stateCallbacks.get(`exit_${state}`);
    if (callback) callback();

    switch (state) {
      case this.states.PLAYING:
        this.exitPlaying();
        break;

      case this.states.PAUSED:
        this.exitPaused();
        break;
    }
  }

  // ============================================
  // State Enter Functions
  // ============================================

  enterMenu() {
    // Reset session data
    this.resetSession();

    // Show main menu UI
    this.updateUI("showMenu");
  }

  enterLoading(data) {
    const { level = 1 } = data;

    // Set loading state
    this.sessionData.level = level;
    this.sessionData.attempts++;

    // Show loading UI
    this.updateUI("showLoading", { level });

    // Load level
    this.game.loadLevel(level).then(() => {
      // Transition to countdown
      setTimeout(() => {
        this.setState(this.states.COUNTDOWN);
      }, 1000);
    });
  }

  enterCountdown() {
    // Reset player data for new attempt
    this.resetPlayer();

    // Show countdown UI
    this.updateUI("showCountdown");

    let count = 3;
    const countdownInterval = setInterval(() => {
      count--;
      this.updateUI("updateCountdown", { count });

      if (count <= 0) {
        clearInterval(countdownInterval);
        this.setState(this.states.PLAYING);
      }
    }, 1000);
  }

  enterPlaying() {
    // Record start time
    this.sessionData.startTime = Date.now();

    // Start game systems
    this.game.start();

    // Update UI
    this.updateUI("showGameHUD");
    this.updateUI("hideOverlays");

    // Start level timer
    this.startLevelTimer();
  }

  enterPaused() {
    // Record pause time
    this.pauseStartTime = Date.now();

    // Pause game systems
    this.game.pause();

    // Show pause menu
    this.updateUI("showPauseMenu");
  }

  exitPaused() {
    // Add to total paused time
    if (this.pauseStartTime) {
      this.sessionData.pausedTime += Date.now() - this.pauseStartTime;
      this.pauseStartTime = null;
    }

    // Resume game
    this.game.resume();

    // Hide pause menu
    this.updateUI("hidePauseMenu");
  }

  exitPlaying() {
    // Record end time
    this.sessionData.endTime = Date.now();

    // Stop level timer
    this.stopLevelTimer();
  }

  enterGameOver(data) {
    const { reason = "health" } = data;

    // Calculate final stats
    const stats = this.calculateFinalStats();

    // Show game over screen
    this.updateUI("showGameOver", {
      reason,
      stats,
      rank: this.calculateRank(stats.score),
    });

    // Save high score if applicable
    this.saveHighScore(stats.score);
  }

  enterVictory(data) {
    // Calculate final stats
    const stats = this.calculateFinalStats();

    // Perfect completion bonus
    stats.score += GAME_CONFIG.SCORING.PERFECT_DODGE_POINTS * 10;

    // Show victory screen
    this.updateUI("showVictory", {
      stats,
      rank: this.calculateRank(stats.score),
      nextLevel: this.sessionData.level + 1,
    });

    // Save progress
    this.saveProgress();
  }

  // ============================================
  // Player State Management
  // ============================================

  updatePlayerHealth(amount) {
    const oldHealth = this.playerData.health;
    this.playerData.health = Math.max(
      0,
      Math.min(GAME_CONFIG.PLAYER.MAX_HEALTH, this.playerData.health + amount)
    );

    // Update UI
    this.updateUI("updateHealth", {
      health: this.playerData.health,
      maxHealth: GAME_CONFIG.PLAYER.MAX_HEALTH,
      change: amount,
    });

    // Check for death
    if (
      this.playerData.health <= 0 &&
      this.currentState === this.states.PLAYING
    ) {
      this.setState(this.states.GAME_OVER, { reason: "health" });
    }

    // Track damage events
    if (amount < 0) {
      this.sessionData.damageEvents.push({
        time: Date.now() - this.sessionData.startTime,
        amount: Math.abs(amount),
        health: this.playerData.health,
      });

      // Trigger invulnerability
      this.setInvulnerable(GAME_CONFIG.PLAYER.INVULNERABILITY_TIME);
    }

    return this.playerData.health;
  }

  updateBrake(amount) {
    const oldBrake = this.playerData.brake;
    this.playerData.brake = Math.max(
      0,
      Math.min(GAME_CONFIG.PLAYER.MAX_BRAKE, this.playerData.brake + amount)
    );

    // Check for overheat
    const isOverheated = this.playerData.brake <= 0;

    // Update UI
    this.updateUI("updateBrake", {
      brake: this.playerData.brake,
      maxBrake: GAME_CONFIG.PLAYER.MAX_BRAKE,
      isOverheated,
    });

    return this.playerData.brake;
  }

  updateCombo(reset = false) {
    if (reset) {
      this.playerData.combo = 0;
      this.playerData.comboTimer = 0;
    } else {
      this.playerData.combo++;
      this.playerData.comboTimer = GAME_CONFIG.SCORING.COMBO_TIMEOUT;

      // Track max combo
      if (this.playerData.combo > this.sessionData.maxCombo) {
        this.sessionData.maxCombo = this.playerData.combo;
      }
    }

    // Calculate multiplier
    const multiplier = this.getComboMultiplier();

    // Update UI
    this.updateUI("updateCombo", {
      combo: this.playerData.combo,
      multiplier,
      show: this.playerData.combo > 0,
    });

    return this.playerData.combo;
  }

  getComboMultiplier() {
    const thresholds = GAME_CONFIG.SCORING.COMBO_MULTIPLIER_THRESHOLDS;
    let multiplier = 1.0;

    for (const threshold of thresholds) {
      if (this.playerData.combo >= threshold.threshold) {
        multiplier = threshold.multiplier;
      } else {
        break;
      }
    }

    return multiplier;
  }

  setInvulnerable(duration) {
    this.playerData.isInvulnerable = true;

    setTimeout(() => {
      this.playerData.isInvulnerable = false;
    }, duration);
  }

  // ============================================
  // Score Management
  // ============================================

  addScore(points, reason = "default") {
    const multiplier = this.getScoreMultiplier();
    const finalPoints = Math.floor(points * multiplier);

    this.sessionData.score += finalPoints;

    // Update UI
    this.updateUI("updateScore", {
      score: this.sessionData.score,
      added: finalPoints,
      reason,
    });

    // Check for milestones
    this.checkMilestones();

    return finalPoints;
  }

  getScoreMultiplier() {
    let multiplier = this.getComboMultiplier();

    // Elevated lane multiplier
    if (this.playerData.isOnElevatedLane) {
      multiplier *= GAME_CONFIG.LANES.ELEVATED.SCORE_MULTIPLIER;
    }

    return multiplier;
  }

  checkMilestones() {
    const milestones = GAME_CONFIG.SCORING.MILESTONES;

    for (const milestone of milestones) {
      if (
        this.sessionData.score >= milestone.score &&
        !this.achievedMilestones?.has(milestone.score)
      ) {
        if (!this.achievedMilestones) this.achievedMilestones = new Set();
        this.achievedMilestones.add(milestone.score);

        // Show milestone notification
        this.updateUI("showMilestone", {
          score: milestone.score,
          message: milestone.message,
        });
      }
    }
  }

  // ============================================
  // Level Timer
  // ============================================

  startLevelTimer() {
    const duration = GAME_CONFIG.GAME.LEVEL_DURATION * 1000; // Convert to ms
    const startTime = Date.now();

    this.levelTimerInterval = setInterval(() => {
      const elapsed = Date.now() - startTime - this.sessionData.pausedTime;
      const remaining = Math.max(0, duration - elapsed);

      this.levelProgress.time = elapsed / 1000;

      // Update UI
      this.updateUI("updateTimer", {
        remaining: remaining / 1000,
        total: duration / 1000,
      });

      // Check for level completion
      if (remaining <= 0) {
        this.stopLevelTimer();
        this.setState(this.states.VICTORY);
      }

      // Warning at 10 seconds
      if (remaining <= 10000 && remaining > 9900) {
        this.updateUI("timerWarning");
      }
    }, 100); // Update every 100ms for smooth display
  }

  stopLevelTimer() {
    if (this.levelTimerInterval) {
      clearInterval(this.levelTimerInterval);
      this.levelTimerInterval = null;
    }
  }

  // ============================================
  // Statistics
  // ============================================

  calculateFinalStats() {
    const playTime =
      (this.sessionData.endTime -
        this.sessionData.startTime -
        this.sessionData.pausedTime) /
      1000;

    return {
      score: this.sessionData.score,
      time: playTime,
      fragments: this.sessionData.fragments,
      maxCombo: this.sessionData.maxCombo,
      distance: this.levelProgress.distance,
      nearMisses: this.levelProgress.nearMisses,
      perfectDodges: this.levelProgress.perfectDodges,
      damageEvents: this.sessionData.damageEvents.length,
      attempts: this.sessionData.attempts,
    };
  }

  calculateRank(score) {
    // Calculate maximum possible score for the level
    const maxPossible = this.calculateMaxPossibleScore();
    const percentage = (score / maxPossible) * 100;

    if (percentage >= GAME_CONFIG.SCORING.RANK_S) return "S";
    if (percentage >= GAME_CONFIG.SCORING.RANK_A) return "A";
    if (percentage >= GAME_CONFIG.SCORING.RANK_B) return "B";
    if (percentage >= GAME_CONFIG.SCORING.RANK_C) return "C";
    return "D";
  }

  calculateMaxPossibleScore() {
    // This would be calculated based on level data
    // For now, return a reasonable estimate
    return 50000;
  }

  // ============================================
  // Data Persistence
  // ============================================

  saveHighScore(score) {
    const key = `cyberheist_highscore_level${this.sessionData.level}`;
    const currentHigh = parseInt(localStorage.getItem(key) || "0");

    if (score > currentHigh) {
      localStorage.setItem(key, score.toString());
      return true; // New high score
    }
    return false;
  }

  saveProgress() {
    const progress = {
      unlockedLevels: Math.max(
        this.sessionData.level + 1,
        parseInt(localStorage.getItem("cyberheist_unlocked_levels") || "1")
      ),
      totalScore:
        this.sessionData.score +
        parseInt(localStorage.getItem("cyberheist_total_score") || "0"),
      lastPlayed: Date.now(),
    };

    localStorage.setItem(
      "cyberheist_unlocked_levels",
      progress.unlockedLevels.toString()
    );
    localStorage.setItem(
      "cyberheist_total_score",
      progress.totalScore.toString()
    );
    localStorage.setItem(
      "cyberheist_last_played",
      progress.lastPlayed.toString()
    );
  }

  loadProgress() {
    return {
      unlockedLevels: parseInt(
        localStorage.getItem("cyberheist_unlocked_levels") || "1"
      ),
      totalScore: parseInt(
        localStorage.getItem("cyberheist_total_score") || "0"
      ),
      lastPlayed: parseInt(
        localStorage.getItem("cyberheist_last_played") || "0"
      ),
    };
  }

  // ============================================
  // Reset Functions
  // ============================================

  resetSession() {
    this.sessionData = {
      level: 1,
      score: 0,
      fragments: 0,
      maxCombo: 0,
      startTime: 0,
      endTime: 0,
      pausedTime: 0,
      attempts: 0,
      damageEvents: [],
      collectEvents: [],
    };

    this.achievedMilestones = new Set();
  }

  resetPlayer() {
    this.playerData = {
      health: GAME_CONFIG.PLAYER.MAX_HEALTH,
      brake: GAME_CONFIG.PLAYER.MAX_BRAKE,
      lane: GAME_CONFIG.PLAYER.STARTING_LANE,
      isJumping: false,
      isDoubleJumping: false,
      isBraking: false,
      isInvulnerable: false,
      isOnElevatedLane: false,
      elevatedLaneTimer: 0,
      combo: 0,
      comboTimer: 0,
    };

    this.levelProgress = {
      distance: 0,
      time: 0,
      obstaclesPassed: 0,
      fragmentsCollected: 0,
      nearMisses: 0,
      perfectDodges: 0,
    };
  }

  // ============================================
  // Event System
  // ============================================

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((callback) => callback(data));
    }
  }

  // ============================================
  // UI Communication
  // ============================================

  updateUI(action, data = {}) {
    this.emit("uiUpdate", { action, data });

    // Direct UI updates for critical elements
    switch (action) {
      case "updateHealth":
        this.updateHealthBar(data);
        break;
      case "updateScore":
        this.updateScoreDisplay(data);
        break;
      case "updateCombo":
        this.updateComboDisplay(data);
        break;
      case "updateTimer":
        this.updateTimerDisplay(data);
        break;
    }
  }

  updateHealthBar(data) {
    const healthFill = document.getElementById("healthFill");
    if (healthFill) {
      const percentage = (data.health / data.maxHealth) * 100;
      healthFill.style.width = `${percentage}%`;
    }
  }

  updateScoreDisplay(data) {
    const scoreValue = document.getElementById("scoreValue");
    if (scoreValue) {
      scoreValue.textContent = data.score.toLocaleString();
    }
  }

  updateComboDisplay(data) {
    const comboDisplay = document.getElementById("comboDisplay");
    const comboValue = document.getElementById("comboValue");

    if (comboDisplay && comboValue) {
      comboDisplay.style.opacity = data.show ? "1" : "0";
      comboValue.textContent = data.combo;
    }
  }

  updateTimerDisplay(data) {
    const minutes = Math.floor(data.remaining / 60);
    const seconds = Math.floor(data.remaining % 60);

    const timerMinutes = document.getElementById("timerMinutes");
    const timerSeconds = document.getElementById("timerSeconds");

    if (timerMinutes && timerSeconds) {
      timerMinutes.textContent = minutes;
      timerSeconds.textContent = seconds.toString().padStart(2, "0");

      // Add warning class if low time
      const mainTimer = document.getElementById("mainTimer");
      if (mainTimer) {
        if (data.remaining <= 10) {
          mainTimer.classList.add("critical");
        } else if (data.remaining <= 30) {
          mainTimer.classList.add("warning");
        } else {
          mainTimer.classList.remove("warning", "critical");
        }
      }
    }
  }

  // ============================================
  // State Callbacks Setup
  // ============================================

  setupStateCallbacks() {
    // Add custom callbacks for state transitions
    // These can be overridden by game systems
  }

  // ============================================
  // Update Loop
  // ============================================

  update(deltaTime) {
    // Update combo timer
    if (this.playerData.comboTimer > 0) {
      this.playerData.comboTimer -= deltaTime * 1000;
      if (this.playerData.comboTimer <= 0) {
        this.updateCombo(true); // Reset combo
      }
    }

    // Update elevated lane timer
    if (
      this.playerData.isOnElevatedLane &&
      this.playerData.elevatedLaneTimer > 0
    ) {
      this.playerData.elevatedLaneTimer -= deltaTime;

      // Update UI
      this.updateUI("updateElevatedTimer", {
        remaining: this.playerData.elevatedLaneTimer,
        total: GAME_CONFIG.LANES.ELEVATED.TIMER_DURATION,
      });

      if (this.playerData.elevatedLaneTimer <= 0) {
        // Force return to normal lane
        this.emit("forceReturnToNormalLane");
      }
    }
  }
}

// Export the class as default
export default StateManager;
