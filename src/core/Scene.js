// File: src/core/Scene.js

/**
 * CYBER HEIST 2089
 * Scene Manager
 * Handles Three.js scene setup, lighting, fog, and environment
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game.config.js";

export default class Scene {
  constructor() {
    // Three.js scene
    this.scene = null;

    // Lighting
    this.ambientLight = null;
    this.directionalLight = null;
    this.pointLights = [];

    // Environment
    this.fog = null;

    // Animation states
    this.lightPulse = 0;
    this.pointLightDrift = [];

    // Initialize
    this.initialize();
  }

  // ============================================
  // Initialization
  // ============================================

  initialize() {
    console.log("Initializing Scene...");

    // Create Three.js scene
    this.scene = new THREE.Scene();

    // Set initial fog (will be configured per level)
    this.scene.fog = new THREE.Fog(0x000011, 20, 100);

    console.log("✓ Scene initialized");
  }

  // ============================================
  // Level Setup
  // ============================================

  setupLevel(levelConfig) {
    console.log(`Setting up scene for: ${levelConfig.name}`);

    // Clear existing setup
    this.clearLights();

    // Configure environment
    this.setupEnvironment(levelConfig.environment);

    // Setup lighting
    this.setupLighting(levelConfig.environment);

    console.log("✓ Level scene configured");
  }

  setupEnvironment(envConfig) {
    // Configure fog
    if (envConfig.fogColor !== undefined) {
      this.scene.fog = new THREE.Fog(
        envConfig.fogColor,
        envConfig.fogNear || 10,
        envConfig.fogFar || 80
      );
    }

    // Set background color if specified
    if (envConfig.skybox) {
      if (envConfig.skybox.type === "gradient") {
        // Create gradient background
        this.createGradientBackground(
          envConfig.skybox.topColor,
          envConfig.skybox.bottomColor
        );
      } else if (envConfig.skybox.type === "solid") {
        this.scene.background = new THREE.Color(envConfig.skybox.color);
      }
    }
  }

  setupLighting(envConfig) {
    // Ambient light
    if (envConfig.ambientLight !== undefined) {
      this.ambientLight = new THREE.AmbientLight(
        envConfig.ambientLight,
        envConfig.ambientIntensity || 0.3
      );
      this.scene.add(this.ambientLight);
    }

    // Main directional light (sun/moon)
    if (envConfig.directionalLight) {
      const dlConfig = envConfig.directionalLight;
      this.directionalLight = new THREE.DirectionalLight(
        dlConfig.color || 0xffffff,
        dlConfig.intensity || 1.0
      );

      // Position
      if (dlConfig.position) {
        this.directionalLight.position.set(
          dlConfig.position.x,
          dlConfig.position.y,
          dlConfig.position.z
        );
      }

      // Configure shadows
      this.directionalLight.castShadow = true;
      this.directionalLight.shadow.mapSize.width = 2048;
      this.directionalLight.shadow.mapSize.height = 2048;
      this.directionalLight.shadow.camera.near = 0.5;
      this.directionalLight.shadow.camera.far = 50;
      this.directionalLight.shadow.camera.left = -20;
      this.directionalLight.shadow.camera.right = 20;
      this.directionalLight.shadow.camera.top = 20;
      this.directionalLight.shadow.camera.bottom = -20;

      this.scene.add(this.directionalLight);
    }

    // Point lights (neon accents)
    if (envConfig.pointLights && Array.isArray(envConfig.pointLights)) {
      envConfig.pointLights.forEach((plConfig, index) => {
        const pointLight = new THREE.PointLight(
          plConfig.color,
          plConfig.intensity || 0.5,
          plConfig.distance || 50,
          plConfig.decay || 2
        );

        if (plConfig.position) {
          pointLight.position.set(
            plConfig.position.x,
            plConfig.position.y,
            plConfig.position.z
          );
        }

        // Store original position for animation
        pointLight.userData.originalPosition = pointLight.position.clone();
        pointLight.userData.driftOffset = Math.random() * Math.PI * 2;
        pointLight.userData.driftSpeed = 0.5 + Math.random() * 0.5;
        pointLight.userData.driftRadius = 1 + Math.random() * 2;

        this.pointLights.push(pointLight);
        this.scene.add(pointLight);
      });
    }

    // Add rim light for player (always present)
    this.createRimLight();
  }

  createRimLight() {
    // Subtle rim light to highlight the player
    const rimLight = new THREE.SpotLight(
      0x00ffff,
      0.3,
      20,
      Math.PI / 4,
      0.5,
      2
    );
    rimLight.position.set(0, 10, 10);
    rimLight.target.position.set(0, 0, 0);

    this.scene.add(rimLight);
    this.scene.add(rimLight.target);
  }

  createGradientBackground(topColor, bottomColor) {
    // Create gradient background using a large sphere
    const geometry = new THREE.SphereGeometry(500, 32, 32);

    // Create gradient material
    const material = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(topColor) },
        bottomColor: { value: new THREE.Color(bottomColor) },
        offset: { value: 33 },
        exponent: { value: 0.6 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          h = pow(max(0.0, h), exponent);
          gl_FragColor = vec4(mix(bottomColor, topColor, h), 1.0);
        }
      `,
      side: THREE.BackSide,
    });

    const skybox = new THREE.Mesh(geometry, material);
    this.scene.add(skybox);
  }

  // ============================================
  // Animation
  // ============================================

  updateLighting(deltaTime, elapsedTime) {
    // Pulse ambient light slightly
    if (this.ambientLight) {
      const pulse = Math.sin(elapsedTime * 0.5) * 0.05 + 1;
      this.ambientLight.intensity =
        (GAME_CONFIG.LANES.ELEVATED.SCORE_MULTIPLIER || 0.3) * pulse;
    }

    // Animate point lights (drift animation)
    this.pointLights.forEach((light, index) => {
      if (light.userData.originalPosition) {
        const driftTime =
          elapsedTime * light.userData.driftSpeed + light.userData.driftOffset;

        // Circular drift pattern
        light.position.x =
          light.userData.originalPosition.x +
          Math.sin(driftTime) * light.userData.driftRadius;
        light.position.y =
          light.userData.originalPosition.y +
          Math.sin(driftTime * 1.3) * light.userData.driftRadius * 0.5;
        light.position.z =
          light.userData.originalPosition.z +
          Math.cos(driftTime) * light.userData.driftRadius;

        // Subtle intensity variation
        const intensityPulse = Math.sin(elapsedTime * 2 + index) * 0.1 + 1;
        light.intensity =
          (light.userData.baseIntensity || 0.8) * intensityPulse;
      }
    });
  }

  // Beat-reactive lighting (for when music is added)
  pulseLightsOnBeat(intensity = 1.0) {
    // Quick pulse effect
    this.pointLights.forEach((light) => {
      const originalIntensity = light.userData.baseIntensity || light.intensity;
      light.intensity = originalIntensity * (1 + intensity);

      // Fade back to normal
      setTimeout(() => {
        light.intensity = originalIntensity;
      }, 100);
    });

    // Flash directional light
    if (this.directionalLight) {
      const originalIntensity = this.directionalLight.intensity;
      this.directionalLight.intensity = originalIntensity * 1.2;

      setTimeout(() => {
        this.directionalLight.intensity = originalIntensity;
      }, 100);
    }
  }

  // Color shift for special events
  shiftLightColors(targetColor, duration = 1000) {
    const color = new THREE.Color(targetColor);

    this.pointLights.forEach((light) => {
      const startColor = light.color.clone();
      const startTime = Date.now();

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        light.color.lerpColors(startColor, color, progress);

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };

      animate();
    });
  }

  // ============================================
  // Effects
  // ============================================

  createLightning(startPos, endPos, color = 0x00ffff) {
    // Quick lightning effect for impacts
    const points = [];
    const divisions = 10;

    for (let i = 0; i <= divisions; i++) {
      const t = i / divisions;
      const point = new THREE.Vector3().lerpVectors(startPos, endPos, t);

      // Add random offset for jagged look
      if (i > 0 && i < divisions) {
        point.x += (Math.random() - 0.5) * 2;
        point.y += (Math.random() - 0.5) * 2;
        point.z += (Math.random() - 0.5) * 2;
      }

      points.push(point);
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: color,
      linewidth: 2,
      transparent: true,
      opacity: 1,
    });

    const lightning = new THREE.Line(geometry, material);
    this.scene.add(lightning);

    // Animate and remove
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.3) {
        this.scene.remove(lightning);
        geometry.dispose();
        material.dispose();
        return;
      }

      material.opacity = 1 - elapsed / 0.3;
      requestAnimationFrame(animate);
    };

    animate();
  }

  // ============================================
  // Cleanup
  // ============================================

  clearLights() {
    // Remove ambient light
    if (this.ambientLight) {
      this.scene.remove(this.ambientLight);
      this.ambientLight = null;
    }

    // Remove directional light
    if (this.directionalLight) {
      this.scene.remove(this.directionalLight);
      this.directionalLight = null;
    }

    // Remove point lights
    this.pointLights.forEach((light) => {
      this.scene.remove(light);
    });
    this.pointLights = [];
  }

  clear() {
    // Clear all children except camera
    while (this.scene.children.length > 0) {
      const child = this.scene.children[0];
      this.scene.remove(child);

      // Dispose of geometries and materials
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => mat.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    this.clearLights();
  }

  // ============================================
  // Update
  // ============================================

  update(deltaTime, elapsedTime) {
    // Update animated lighting
    this.updateLighting(deltaTime, elapsedTime);
  }

  // ============================================
  // Getters
  // ============================================

  getScene() {
    return this.scene;
  }

  add(object) {
    if (this.scene) {
      this.scene.add(object);
    }
  }

  remove(object) {
    if (this.scene) {
      this.scene.remove(object);
    }
  }

  // ============================================
  // Destroy
  // ============================================

  destroy() {
    this.clear();
    this.scene = null;
    console.log("Scene destroyed");
  }
}
