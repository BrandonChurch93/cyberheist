// File: src/config/levels.config.js

/**
 * CYBER HEIST 2089
 * Level Configuration
 * All visual properties and themes for each level
 */

import * as THREE from "three";

export const LEVELS_CONFIG = {
  // ============================================
  // Level 1: NEON HIGHWAY
  // ============================================
  1: {
    name: "NEON HIGHWAY",
    description:
      "Escape through the rain-soaked streets of the cyber metropolis",

    // Music
    music: {
      file: "/audio/music/level1-neon-highway.mp3",
      bpm: 128,
      beatsPerBar: 4,
      offset: 0, // Audio delay compensation in seconds
    },

    // Environment
    environment: {
      fogColor: 0x000033,
      fogNear: 10,
      fogFar: 80,
      ambientLight: 0x0a0a1f,
      ambientIntensity: 0.3,

      // Directional Light (main)
      directionalLight: {
        color: 0x00ffff,
        intensity: 0.5,
        position: { x: 5, y: 10, z: 5 },
      },

      // Point Lights (accent)
      pointLights: [
        { color: 0xff00ff, intensity: 0.8, position: { x: -10, y: 5, z: 0 } },
        { color: 0x00ffff, intensity: 0.8, position: { x: 10, y: 5, z: 0 } },
      ],

      // Background elements
      skybox: {
        type: "gradient",
        topColor: 0x000033,
        bottomColor: 0x000000,
      },
    },

    // Track Visuals
    track: {
      material: {
        color: 0x0a0a1f,
        metalness: 0.9,
        roughness: 0.2,
        emissive: 0x000033,
        emissiveIntensity: 0.1,
      },
      gridColor: 0x00ffff,
      gridOpacity: 0.15,
      edgeGlow: 0x00ffff,
      pulseSpeed: 1.0,
    },

    // Lane Configuration
    lanes: {
      normalMaterial: {
        color: 0x111122,
        emissive: 0x00ffff,
        emissiveIntensity: 0.05,
      },
      elevatedMaterial: {
        color: 0x001133,
        emissive: 0x00ffff,
        emissiveIntensity: 0.2,
      },
      separatorColor: 0x00ffff,
      separatorGlow: true,
    },

    // Player Visuals
    player: {
      geometry: {
        type: "cone",
        radiusBottom: 0.5,
        radiusTop: 0,
        height: 1.5,
        radialSegments: 4,
        rotation: { x: 0, y: Math.PI / 4, z: 0 },
      },
      material: {
        color: 0xffffff,
        emissive: 0x00ffff,
        emissiveIntensity: 0.5,
        metalness: 0.8,
        roughness: 0.2,
      },
      trail: {
        color: 0x00ffff,
        fadeColor: 0xff00ff,
        particleCount: 5,
        particleSize: 0.3,
      },
      brakeEffect: {
        scaleMultiplier: { x: 1.5, y: 0.7, z: 1.2 },
        emissiveIntensity: 2.0,
        motionBlur: true,
      },
    },

    // Obstacle Visuals
    obstacles: {
      firewall: {
        geometry: {
          type: "box",
          width: 2.0,
          height: 3.0,
          depth: 0.2,
        },
        material: {
          color: 0x001155,
          emissive: 0x00ffff,
          emissiveIntensity: 0.8,
          transparent: true,
          opacity: 0.7,
          wireframe: false,
        },
        warningMaterial: {
          emissive: 0xff00ff,
          emissiveIntensity: 1.0,
        },
        animation: {
          pulseSpeed: 2.0,
          glitchIntensity: 0.1,
        },
      },

      laserBeam: {
        geometry: {
          type: "cylinder",
          radiusTop: 0.1,
          radiusBottom: 0.1,
          height: 12.5,
          radialSegments: 8,
          rotation: { x: 0, y: 0, z: Math.PI / 2 },
        },
        material: {
          color: 0xff00ff,
          emissive: 0xff00ff,
          emissiveIntensity: 2.0,
          transparent: true,
          opacity: 0.8,
        },
        chargeEffect: {
          scaleAnimation: true,
          particleCount: 20,
          warningColor: 0xffaa00,
        },
        coreGlow: {
          color: 0xffffff,
          size: 0.05,
        },
      },

      mirrorClone: {
        geometry: {
          type: "octahedron",
          radius: 0.6,
          detail: 0,
        },
        materialIdle: {
          color: 0x000000,
          emissive: 0x00ffff,
          emissiveIntensity: 0.3,
          wireframe: true,
        },
        materialAggressive: {
          color: 0x000000,
          emissive: 0xff00ff,
          emissiveIntensity: 1.0,
          wireframe: true,
        },
        animation: {
          rotationSpeed: 2.0,
          bobAmount: 0.3,
          bobSpeed: 1.5,
        },
        trail: {
          enabled: true,
          color: 0xff00ff,
          length: 3,
        },
      },
    },

    // Fragment Visuals
    fragments: {
      normal: {
        geometry: {
          type: "octahedron",
          radius: 0.3,
          detail: 0,
        },
        material: {
          color: 0x00ffff,
          emissive: 0x00ffff,
          emissiveIntensity: 1.0,
          metalness: 0.8,
          roughness: 0.2,
        },
        animation: {
          rotationSpeed: 2.0,
          floatAmplitude: 0.2,
          floatSpeed: 1.5,
        },
        ring: {
          enabled: true,
          color: 0x00ffff,
          radius: 0.6,
          thickness: 0.05,
        },
      },

      danger: {
        geometry: {
          type: "tetrahedron",
          radius: 0.4,
          detail: 0,
        },
        material: {
          color: 0xff00ff,
          emissive: 0xff00ff,
          emissiveIntensity: 1.5,
        },
        animation: {
          rotationSpeed: 4.0,
          pulseSpeed: 3.0,
        },
      },
    },

    // Particle Effects
    particles: {
      rain: {
        enabled: true,
        count: 500,
        color: 0x4488ff,
        size: 0.1,
        velocity: { x: 0, y: -10, z: 0 },
        area: { x: 50, y: 30, z: 50 },
      },

      collectEffect: {
        count: 20,
        color: 0x00ffff,
        size: 0.2,
        spread: 1.0,
        lifetime: 0.5,
      },

      damageEffect: {
        count: 30,
        color: 0xff0044,
        size: 0.3,
        spread: 2.0,
        lifetime: 0.3,
      },

      speedLines: {
        count: 50,
        color: 0x00ffff,
        opacity: 0.3,
        length: 5.0,
      },
    },

    // Background Elements
    background: {
      buildings: {
        count: 20,
        minHeight: 10,
        maxHeight: 50,
        minWidth: 5,
        maxWidth: 15,
        material: {
          color: 0x0a0a1f,
          emissive: 0x000033,
          emissiveIntensity: 0.1,
        },
        windows: {
          color: 0x00ffff,
          emissiveIntensity: 0.5,
          flickerChance: 0.01,
        },
      },

      neonSigns: {
        count: 10,
        colors: [0x00ffff, 0xff00ff, 0xffaa00],
        blinkSpeed: 1.0,
      },
    },
  },

  // ============================================
  // Level 2: CRYPTO MINES
  // ============================================
  2: {
    name: "CRYPTO MINES",
    description: "Navigate the dangerous underground data mining facility",

    music: {
      file: "/audio/music/level2-crypto-mines.mp3",
      bpm: 140,
      beatsPerBar: 4,
      offset: 0,
    },

    environment: {
      fogColor: 0x221100,
      fogNear: 8,
      fogFar: 60,
      ambientLight: 0x332211,
      ambientIntensity: 0.2,

      directionalLight: {
        color: 0xff6600,
        intensity: 0.4,
        position: { x: -5, y: 10, z: 5 },
      },

      pointLights: [
        { color: 0xff6600, intensity: 1.0, position: { x: 0, y: 3, z: -10 } },
        { color: 0xffaa00, intensity: 0.8, position: { x: 0, y: 3, z: 10 } },
      ],

      skybox: {
        type: "solid",
        color: 0x000000,
      },
    },

    track: {
      material: {
        color: 0x221100,
        metalness: 0.7,
        roughness: 0.5,
        emissive: 0x331100,
        emissiveIntensity: 0.1,
      },
      gridColor: 0xff6600,
      gridOpacity: 0.2,
      edgeGlow: 0xff6600,
      pulseSpeed: 1.2,
    },

    // ... Continue with industrial/mining theme
    // Different obstacle skins, particle effects (sparks instead of rain)
    // Orange/yellow color palette
  },

  // ============================================
  // Level 3: QUANTUM REALM
  // ============================================
  3: {
    name: "QUANTUM REALM",
    description: "Reality breaks down in the digital quantum space",

    music: {
      file: "/audio/music/level3-quantum-realm.mp3",
      bpm: 150,
      beatsPerBar: 4,
      offset: 0,
    },

    environment: {
      fogColor: 0x110022,
      fogNear: 5,
      fogFar: 40,
      ambientLight: 0x220044,
      ambientIntensity: 0.25,

      directionalLight: {
        color: 0x00ff88,
        intensity: 0.3,
        position: { x: 0, y: 10, z: 0 },
      },

      pointLights: [
        { color: 0x00ff88, intensity: 1.0, position: { x: -8, y: 4, z: 0 } },
        { color: 0xff00ff, intensity: 1.0, position: { x: 8, y: 4, z: 0 } },
      ],
    },

    // ... Glitchy, mathematical theme
    // Fractal patterns, phasing obstacles
    // Purple/green color palette
  },

  // ============================================
  // Level 4: SINGULARITY
  // ============================================
  4: {
    name: "SINGULARITY",
    description: "The final breach at the core of the system",

    music: {
      file: "/audio/music/level4-singularity.mp3",
      bpm: 140,
      beatsPerBar: 4,
      offset: 0,
    },

    environment: {
      fogColor: 0x000000,
      fogNear: 3,
      fogFar: 30,
      ambientLight: 0x111111,
      ambientIntensity: 0.1,

      directionalLight: {
        color: 0xffffff,
        intensity: 0.2,
        position: { x: 0, y: 10, z: 0 },
      },

      pointLights: [
        { color: 0x00ffff, intensity: 2.0, position: { x: -5, y: 5, z: 0 } },
        { color: 0xff00ff, intensity: 2.0, position: { x: 5, y: 5, z: 0 } },
      ],
    },

    // ... Reality-breaking theme
    // Intense cyan/magenta, RGB splitting
    // Impossible geometry
  },
};

// Helper function to get level config
export function getLevelConfig(levelId) {
  return LEVELS_CONFIG[levelId] || LEVELS_CONFIG[1];
}

// Freeze configs
Object.freeze(LEVELS_CONFIG);
Object.keys(LEVELS_CONFIG).forEach((key) => {
  Object.freeze(LEVELS_CONFIG[key]);
});
