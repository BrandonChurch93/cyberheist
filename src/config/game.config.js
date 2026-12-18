// File: src/config/game.config.js

/**
 * CYBER HEIST 2089
 * Core Game Configuration
 * With user's custom jump values
 */

export const GAME_CONFIG = {
  // ============================================
  // Game Settings
  // ============================================
  GAME: {
    VERSION: "1.0.0",
    TARGET_FPS: 60,
    FIXED_TIME_STEP: 1000 / 60, // 16.67ms
    MAX_DELTA_TIME: 100, // Max ms between frames
    LEVEL_DURATION: 90, // seconds per level
    STARTING_LEVEL: 1,
    TOTAL_LEVELS: 4,
  },

  // ============================================
  // Player Configuration - WITH USER'S JUMP VALUES
  // ============================================
  PLAYER: {
    // Health
    MAX_HEALTH: 100,
    STARTING_HEALTH: 100,
    FRAGMENT_HEAL_AMOUNT: 3,
    INVULNERABILITY_TIME: 1000, // ms after taking damage

    // Movement - FIXED FOR SMOOTH TRANSITIONS
    LANE_SWITCH_SPEED: 0.3, // Time in seconds for full transition
    BASE_SPEED: 45, // Track scroll speed from prototype
    LANE_CHANGE_SPEED: 18, // Actual lane change speed
    LANES_COUNT: 5,
    STARTING_LANE: 2, // Center lane (0-4)

    // Jumping - USER'S VALUES
    JUMP_HEIGHT: 80, // Visual reference height
    JUMP_VELOCITY: 12, // Increased significantly to actually jump
    DOUBLE_JUMP_HEIGHT: 80,
    DOUBLE_JUMP_VELOCITY: 14, // Increased for visible double jump
    DOUBLE_JUMP_ENABLED: true,
    GRAVITY: -10, // Increased gravity for snappier feel

    // Brake System - MATCHED TO PROTOTYPE
    MAX_BRAKE: 100,
    BRAKE_DRAIN_RATE: 40, // units per second (100/2.5)
    BRAKE_RECOVERY_RATE: 25, // units per second
    BRAKE_OVERHEAT_THRESHOLD: 0,
    BRAKE_COOLDOWN_TIME: 5000, // ms (from prototype penalty time)
    BRAKE_TIME_SCALE: 0.25, // Speed multiplier when braking
    BRAKE_LANE_CHANGE_BOOST: 3.5, // Lane change speed boost

    // Visuals - UPDATED TO GOLDEN
    MODEL_SCALE: 1,
    GLOW_INTENSITY: 2,
    TRAIL_LENGTH: 8, // From prototype
    TRAIL_FADE_SPEED: 0.2,
    PLAYER_COLOR: 0xffd700, // Golden from prototype
  },

  // ============================================
  // Lane Configuration - MATCHED TO PROTOTYPE
  // ============================================
  LANES: {
    WIDTH: 2.5, // Wider lanes from prototype
    SPACING: 3.0, // Distance between lane centers
    LENGTH: 100, // Visual length of track
    LANES_COUNT: 5,

    // Lane positions from prototype
    POSITIONS: [-6, -3, 0, 3, 6],

    // Elevated Lanes - MATCHED TO PROTOTYPE
    ELEVATED: {
      INDICES: [0, 4], // Which lanes are elevated
      HEIGHT_OFFSET: 3.0, // Higher elevation from prototype
      TIMER_DURATION: 5.0, // Seconds before forced return
      TIMER_SHARED: true, // Both elevated lanes share one timer
      SCORE_MULTIPLIER: 2.0,
      FRAGMENT_MULTIPLIER: 2.0,
      GLOW_COLOR: 0x00ffff,
      WARNING_TIME: 2.0,
      RECOVERY_RATE: 1.0, // From prototype
      BROKEN_RECOVERY_TIME: 10.0, // From prototype
    },

    // Visual
    GRID_OPACITY: 0.15,
    EDGE_GLOW: true,
    PULSE_WITH_BEAT: true,
    LANE_CORE_COLOR: 0x1a1a2e, // Lighter for visibility
    LANE_EDGE_COLOR: 0x00ffff, // Cyan edges
  },

  // ============================================
  // Obstacles Configuration - UPDATED FROM PROTOTYPE
  // ============================================
  OBSTACLES: {
    // Spawn Settings
    SPAWN_DISTANCE: 50,
    DESPAWN_DISTANCE: -10,
    BASE_SPEED: 45, // Matched to player base speed
    SPEED_INCREASE_PER_LEVEL: 5,

    // Firewall (Lane Blocker) - FROM PROTOTYPE
    FIREWALL: {
      DAMAGE: 25,
      WIDTH: 0.9, // From prototype
      HEIGHT: 2.0,
      DEPTH: 0.3,
      COLOR: 0xff3366, // Bright red from prototype
      WARNING_COLOR: 0xff00ff,
      WARNING_TIME: 1000,
      CAN_JUMP_OVER: true,
      CAN_BRAKE_THROUGH: false,
    },

    // Laser Beam (Horizontal) - FROM PROTOTYPE
    LASER_BEAM: {
      DAMAGE: 25,
      LENGTH: 50, // From prototype
      HEIGHT: 0.2,
      HOVER_HEIGHT: 1.0,
      COLOR: 0xff3366,
      CHARGE_TIME: 500,
      PULSE_SPEED: 5, // From prototype
      CAN_JUMP_OVER: false,
      CAN_DUCK_UNDER: true,
      CAN_BRAKE_THROUGH: true,
    },

    // Mirror Clone (Tracking Enemy) - FROM PROTOTYPE
    MIRROR_CLONE: {
      DAMAGE: 30,
      SIZE: 0.6,
      MOVE_SPEED: 25, // From prototype
      CHARGE_SPEED: 50, // From prototype
      CHARGE_DELAY: 1.2, // From prototype
      AGGRESSIVE_DISTANCE: 20,
      COLOR_IDLE: 0x1a1a2e, // From prototype secondary
      COLOR_AGGRESSIVE: 0xff3366,
      PREDICTION_TIME: 0.5,
      CAN_JUMP_OVER: true,
      CAN_BRAKE_AVOID: true,
    },

    // Pooling
    POOL_SIZE: 30,
    MIN_SPACING: 3.0,
  },

  // ============================================
  // Fragments (Collectibles) - FROM PROTOTYPE
  // ============================================
  FRAGMENTS: {
    // Spawn Settings
    SPAWN_PATTERNS: ["single", "line", "arc", "zigzag"],
    SPAWN_CHANCE: 0.3,

    // Collection
    HEAL_AMOUNT: 2, // From prototype
    BASE_SCORE: 1,
    DANGER_VALUE: 2, // From prototype
    MAGNETIC_RANGE: 2.5, // From prototype
    MAGNETIC_FORCE: 0.15, // From prototype
    COLLECT_RANGE: 1.5, // From prototype

    // Near miss from prototype
    NEAR_MISS_DISTANCE: 1.5,
    NEAR_MISS_MIN_DISTANCE: 0.8,
    NEAR_MISS_BONUS: 5,

    // Visual from prototype
    SIZE: 0.4,
    ROTATION_SPEED: 1.5,
    FLOAT_AMPLITUDE: 0.2,
    FLOAT_SPEED: 2.0,
    COLOR_NORMAL: 0x00ffff,
    COLOR_DANGER: 0xff00ff,
    GLOW_INTENSITY: 3,

    // Pooling
    POOL_SIZE: 50,
  },

  // ============================================
  // Scoring System
  // ============================================
  SCORING: {
    // Base Points
    DISTANCE_POINTS: 10,
    FRAGMENT_POINTS: 100,
    NEAR_MISS_POINTS: 50,
    PERFECT_DODGE_POINTS: 200,

    // Combo System
    COMBO_INCREMENT: 1,
    COMBO_TIMEOUT: 2000, // From prototype (2 seconds)
    COMBO_MULTIPLIER_THRESHOLDS: [
      { threshold: 5, multiplier: 1.5 },
      { threshold: 10, multiplier: 2.0 },
      { threshold: 20, multiplier: 3.0 },
      { threshold: 50, multiplier: 5.0 },
    ],

    // Rank Thresholds
    RANK_S: 90,
    RANK_A: 75,
    RANK_B: 60,
    RANK_C: 40,

    // Milestones
    MILESTONES: [
      { score: 100, message: "WARMING UP" },
      { score: 250, message: "GETTING SERIOUS" },
      { score: 500, message: "IMPRESSIVE" },
      { score: 1000, message: "LEGENDARY" },
      { score: 2000, message: "TRANSCENDENT" },
    ],
  },

  // ============================================
  // Collision Detection
  // ============================================
  COLLISION: {
    PLAYER_HITBOX: {
      WIDTH: 0.8,
      HEIGHT: 1.8,
      DEPTH: 0.8,
    },
    NEAR_MISS_THRESHOLD: 1.5,
    DEBUG_HITBOXES: false,
  },

  // ============================================
  // Camera Configuration - UPDATED FOR BETTER VIEW
  // ============================================
  CAMERA: {
    FOV: 75,
    NEAR: 0.1,
    FAR: 500, // From prototype

    // Position - Matched to prototype
    POSITION_OFFSET: { x: 0, y: 5, z: 8 },
    LOOK_AT_OFFSET: { x: 0, y: 1, z: -5 },

    // Dynamic Movement
    LANE_SWITCH_TILT: 3, // Reduced for less motion
    JUMP_RISE: 0.3, // Subtle
    BRAKE_ZOOM: 0.9,

    // Effects
    SHAKE_ENABLED: true,
    SHAKE_INTENSITY: 0.3, // From prototype
    SHAKE_DURATION: 200,
    SMOOTH_FACTOR: 0.1,
  },

  // ============================================
  // Audio Configuration
  // ============================================
  AUDIO: {
    // Volume Levels (0-1)
    MASTER_VOLUME: 0.8,
    MUSIC_VOLUME: 0.7,
    SFX_VOLUME: 0.8,

    // Music
    BEAT_SYNC_ENABLED: true,
    BEAT_SYNC_THRESHOLD: 0.1,
    CROSSFADE_DURATION: 2000,

    // Sound Effects
    SFX: {
      COLLECT: "collect.mp3",
      DAMAGE: "damage.mp3",
      JUMP: "jump.mp3",
      BRAKE: "brake.mp3",
      COMBO: "combo.mp3",
      NEAR_MISS: "nearmiss.mp3",
      LEVEL_COMPLETE: "levelcomplete.mp3",
      OVERHEAT: "overheat.mp3",
      WARNING: "warning.mp3",
    },

    // 3D Audio
    SPATIAL_AUDIO: true,
    LISTENER_POSITION: "camera",
    MAX_DISTANCE: 50,
    REF_DISTANCE: 10,
  },

  // ============================================
  // Visual Effects
  // ============================================
  VFX: {
    // Particles
    PARTICLES_ENABLED: true,
    MAX_PARTICLES: 50, // From prototype (reduced for performance)

    // Post Processing
    BLOOM_ENABLED: true,
    BLOOM_INTENSITY: 1.0,
    BLOOM_THRESHOLD: 0.8,

    // Screen Effects
    CHROMATIC_ABERRATION: true,
    SCAN_LINES: false,
    VIGNETTE: true,
    VIGNETTE_INTENSITY: 0.3,

    // Motion
    MOTION_BLUR: false, // Disabled for clarity at high speed
    SPEED_LINES: true,
    SPEED_LINES_THRESHOLD: 30, // Adjusted for new speed
  },

  // ============================================
  // Performance Settings
  // ============================================
  PERFORMANCE: {
    // Quality Presets
    QUALITY_PRESETS: {
      LOW: {
        shadows: false,
        particles: false,
        bloom: false,
        motionBlur: false,
        maxParticles: 20,
        textureQuality: 0.5,
        renderScale: 0.75,
      },
      MEDIUM: {
        shadows: false,
        particles: true,
        bloom: true,
        motionBlur: false,
        maxParticles: 30,
        textureQuality: 0.75,
        renderScale: 1.0,
      },
      HIGH: {
        shadows: false, // Keep off for performance
        particles: true,
        bloom: true,
        motionBlur: false,
        maxParticles: 50,
        textureQuality: 1.0,
        renderScale: 1.0,
      },
      ULTRA: {
        shadows: true,
        particles: true,
        bloom: true,
        motionBlur: false,
        maxParticles: 100,
        textureQuality: 1.0,
        renderScale: 1.25,
      },
    },

    // Auto Quality
    AUTO_ADJUST: true,
    FPS_TARGET: 60,
    FPS_MIN_THRESHOLD: 45,
    QUALITY_CHECK_INTERVAL: 5000,

    // Optimization
    FRUSTUM_CULLING: true,
    LOD_ENABLED: true,
    INSTANCING_ENABLED: true,
  },

  // ============================================
  // Debug Settings
  // ============================================
  DEBUG: {
    ENABLED: false,
    SHOW_FPS: false,
    SHOW_HITBOXES: false,
    SHOW_STATS: false,
    INVINCIBLE: false,
    INFINITE_BRAKE: false,
    NO_OBSTACLES: false,
    SPEED_MULTIPLIER: 1.0,
    LOG_COLLISIONS: false,
    LOG_BEATS: false,
  },
};

// Freeze config to prevent accidental mutations
Object.freeze(GAME_CONFIG);
Object.keys(GAME_CONFIG).forEach((key) => {
  Object.freeze(GAME_CONFIG[key]);
});
