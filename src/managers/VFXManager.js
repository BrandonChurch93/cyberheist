// File: src/managers/VFXManager.js

/**
 * CYBER HEIST 2089
 * VFX Manager
 * Handles all particle systems and visual effects
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game.config.js";

export default class VFXManager {
  constructor(scene) {
    this.scene = scene;

    // Particle pools
    this.particlePools = new Map();
    this.activeEffects = new Set();

    // Speed lines
    this.speedLines = null;
    this.speedLinesActive = false;

    // Rain system (for Level 1)
    this.rainSystem = null;
    this.rainActive = false;

    // Collection burst pool
    this.burstParticles = [];

    // Damage effects
    this.damageParticles = [];

    // Quality settings
    this.quality = GAME_CONFIG.PERFORMANCE.QUALITY_PRESETS.HIGH;
    this.maxParticles = this.quality.maxParticles || 1000;

    // Initialize systems
    this.initialize();
  }

  // ============================================
  // Initialization
  // ============================================

  initialize() {
    console.log("Initializing VFX Manager...");

    // Create particle pools
    this.createSpeedLines();
    this.createRainSystem();
    this.createBurstPool();
    this.createDamagePool();

    console.log("✓ VFX Manager initialized");
  }

  // ============================================
  // Speed Lines
  // ============================================

  createSpeedLines() {
    const count = 50;
    const geometry = new THREE.BufferGeometry();

    // Create line positions
    const positions = new Float32Array(count * 6); // 2 points per line * 3 coords
    const opacities = new Float32Array(count * 2); // 2 points per line

    for (let i = 0; i < count; i++) {
      const idx = i * 6;

      // Random position around camera view
      const x = (Math.random() - 0.5) * 20;
      const y = (Math.random() - 0.5) * 10;

      // Start point
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = 10;

      // End point (stretched back)
      positions[idx + 3] = x;
      positions[idx + 4] = y;
      positions[idx + 5] = -10;

      // Opacity
      opacities[i * 2] = 0;
      opacities[i * 2 + 1] = 0;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("opacity", new THREE.BufferAttribute(opacities, 1));

    // Shader material for speed lines
    const material = new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color(0x00ffff) },
        speed: { value: 0.0 },
      },
      vertexShader: `
        attribute float opacity;
        varying float vOpacity;
        varying float vZ;
        
        void main() {
          vOpacity = opacity;
          vZ = position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform float speed;
        varying float vOpacity;
        varying float vZ;
        
        void main() {
          float alpha = vOpacity * speed * (1.0 - abs(vZ) / 10.0);
          gl_FragColor = vec4(color, alpha * 0.3);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.speedLines = new THREE.LineSegments(geometry, material);
    this.speedLines.visible = false;
    this.scene.add(this.speedLines);
  }

  updateSpeedLines(speed, playerPosition, deltaTime) {
    if (!this.speedLines || !this.quality.particles) return;

    const threshold = GAME_CONFIG.VFX.SPEED_LINES_THRESHOLD || 30;
    const speedFactor = Math.min(speed / threshold, 1);

    // Show/hide based on speed - adjusted for new faster speeds
    if (speedFactor > 0.6 && !this.speedLinesActive) {
      this.speedLines.visible = true;
      this.speedLinesActive = true;
    } else if (speedFactor < 0.4 && this.speedLinesActive) {
      this.speedLines.visible = false;
      this.speedLinesActive = false;
    }

    if (!this.speedLinesActive) return;

    // Update shader uniform
    this.speedLines.material.uniforms.speed.value = speedFactor;

    // Update line positions
    const positions = this.speedLines.geometry.attributes.position.array;
    const opacities = this.speedLines.geometry.attributes.opacity.array;
    const count = positions.length / 6;

    for (let i = 0; i < count; i++) {
      const idx = i * 6;

      // Move lines backward
      positions[idx + 2] -= speed * deltaTime * 2;
      positions[idx + 5] -= speed * deltaTime * 2;

      // Reset if passed camera
      if (positions[idx + 5] < -20) {
        const x = (Math.random() - 0.5) * 20;
        const y = (Math.random() - 0.5) * 10;

        positions[idx] = x;
        positions[idx + 1] = y;
        positions[idx + 2] = 20;
        positions[idx + 3] = x;
        positions[idx + 4] = y;
        positions[idx + 5] = 15;
      }

      // Update opacity based on Z position
      opacities[i * 2] = speedFactor;
      opacities[i * 2 + 1] = speedFactor * 0.5;
    }

    this.speedLines.geometry.attributes.position.needsUpdate = true;
    this.speedLines.geometry.attributes.opacity.needsUpdate = true;

    // Position relative to player
    if (playerPosition) {
      this.speedLines.position.x = playerPosition.x;
      this.speedLines.position.y = playerPosition.y + 2;
    }
  }

  // ============================================
  // Rain System (Level 1)
  // ============================================

  createRainSystem() {
    const count = 500;
    const geometry = new THREE.BufferGeometry();

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const opacities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;

      // Random position in box
      positions[idx] = (Math.random() - 0.5) * 50;
      positions[idx + 1] = Math.random() * 30;
      positions[idx + 2] = (Math.random() - 0.5) * 50;

      // Downward velocity with slight angle
      velocities[idx] = (Math.random() - 0.5) * 0.5;
      velocities[idx + 1] = -10 - Math.random() * 5;
      velocities[idx + 2] = 0;

      opacities[i] = 0.3 + Math.random() * 0.3;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("velocity", new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute("opacity", new THREE.BufferAttribute(opacities, 1));

    // Rain material
    const material = new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color(0x4488ff) },
        size: { value: 2.0 },
      },
      vertexShader: `
        attribute vec3 velocity;
        attribute float opacity;
        varying float vOpacity;
        uniform float size;
        
        void main() {
          vOpacity = opacity;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        varying float vOpacity;
        
        void main() {
          float r = distance(gl_PointCoord, vec2(0.5, 0.5));
          if (r > 0.5) discard;
          
          float alpha = vOpacity * (1.0 - r * 2.0);
          gl_FragColor = vec4(color, alpha * 0.5);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.rainSystem = new THREE.Points(geometry, material);
    this.rainSystem.visible = false;
    this.scene.add(this.rainSystem);
  }

  updateRain(deltaTime, playerPosition) {
    if (!this.rainSystem || !this.rainActive || !this.quality.particles) return;

    const positions = this.rainSystem.geometry.attributes.position.array;
    const velocities = this.rainSystem.geometry.attributes.velocity.array;
    const count = positions.length / 3;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;

      // Update position
      positions[idx] += velocities[idx] * deltaTime;
      positions[idx + 1] += velocities[idx + 1] * deltaTime;
      positions[idx + 2] += velocities[idx + 2] * deltaTime;

      // Reset if below ground
      if (positions[idx + 1] < 0) {
        positions[idx] = (Math.random() - 0.5) * 50;
        positions[idx + 1] = 30;
        positions[idx + 2] = (Math.random() - 0.5) * 50;
      }
    }

    this.rainSystem.geometry.attributes.position.needsUpdate = true;

    // Follow player
    if (playerPosition) {
      this.rainSystem.position.x = playerPosition.x;
      this.rainSystem.position.z = playerPosition.z;
    }
  }

  enableRain(enable = true) {
    this.rainActive = enable;
    if (this.rainSystem) {
      this.rainSystem.visible = enable;
    }
  }

  // ============================================
  // Collection Effects
  // ============================================

  createBurstPool() {
    const poolSize = 20;

    for (let i = 0; i < poolSize; i++) {
      const particles = [];
      const particleCount = 20;

      for (let j = 0; j < particleCount; j++) {
        const geometry = new THREE.SphereGeometry(0.1, 4, 4);
        const material = new THREE.MeshBasicMaterial({
          color: 0x00ffff,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
        });

        const particle = new THREE.Mesh(geometry, material);
        particle.visible = false;

        particles.push({
          mesh: particle,
          velocity: new THREE.Vector3(),
          life: 0,
          maxLife: 0.5,
        });

        this.scene.add(particle);
      }

      this.burstParticles.push({
        particles,
        active: false,
      });
    }
  }

  spawnCollectionBurst(position, color = 0x00ffff) {
    // Find inactive burst
    const burst = this.burstParticles.find((b) => !b.active);
    if (!burst) return;

    burst.active = true;

    burst.particles.forEach((p) => {
      // Reset particle
      p.mesh.position.copy(position);
      p.mesh.visible = true;
      p.mesh.material.color.setHex(color);
      p.mesh.material.opacity = 1;
      p.life = p.maxLife;

      // Random burst velocity
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 3;
      const lift = Math.random() * 2;

      p.velocity.set(Math.cos(angle) * speed, lift, Math.sin(angle) * speed);
    });

    // Add to active effects
    this.activeEffects.add(burst);
  }

  updateBursts(deltaTime) {
    this.burstParticles.forEach((burst) => {
      if (!burst.active) return;

      let allDead = true;

      burst.particles.forEach((p) => {
        if (p.life <= 0) return;

        allDead = false;
        p.life -= deltaTime;

        // Update position
        p.mesh.position.add(p.velocity.clone().multiplyScalar(deltaTime));

        // Apply gravity
        p.velocity.y -= 5 * deltaTime;

        // Fade out
        const lifeRatio = p.life / p.maxLife;
        p.mesh.material.opacity = lifeRatio;
        p.mesh.scale.setScalar(lifeRatio);

        if (p.life <= 0) {
          p.mesh.visible = false;
        }
      });

      if (allDead) {
        burst.active = false;
        this.activeEffects.delete(burst);
      }
    });
  }

  // ============================================
  // Damage Effects
  // ============================================

  createDamagePool() {
    const poolSize = 30;

    for (let i = 0; i < poolSize; i++) {
      const geometry = new THREE.BoxGeometry(0.15, 0.15, 0.15);
      const material = new THREE.MeshBasicMaterial({
        color: 0xff0044,
        transparent: true,
        opacity: 1,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.visible = false;

      this.damageParticles.push({
        mesh: particle,
        velocity: new THREE.Vector3(),
        angularVelocity: new THREE.Vector3(),
        life: 0,
        active: false,
      });

      this.scene.add(particle);
    }
  }

  spawnDamageEffect(position, intensity = 1) {
    const count = Math.floor(10 * intensity);

    for (let i = 0; i < count; i++) {
      const particle = this.damageParticles.find((p) => !p.active);
      if (!particle) break;

      particle.active = true;
      particle.mesh.visible = true;
      particle.mesh.position.copy(position);
      particle.mesh.material.opacity = 1;
      particle.life = 0.5;

      // Random velocity
      particle.velocity.set(
        (Math.random() - 0.5) * 5,
        Math.random() * 3,
        (Math.random() - 0.5) * 5
      );

      // Random rotation
      particle.angularVelocity.set(
        Math.random() * 10,
        Math.random() * 10,
        Math.random() * 10
      );
    }
  }

  updateDamageParticles(deltaTime) {
    this.damageParticles.forEach((p) => {
      if (!p.active) return;

      p.life -= deltaTime;

      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        return;
      }

      // Update physics
      p.mesh.position.add(p.velocity.clone().multiplyScalar(deltaTime));
      p.velocity.y -= 10 * deltaTime; // Gravity

      p.mesh.rotation.x += p.angularVelocity.x * deltaTime;
      p.mesh.rotation.y += p.angularVelocity.y * deltaTime;
      p.mesh.rotation.z += p.angularVelocity.z * deltaTime;

      // Fade out
      p.mesh.material.opacity = p.life * 2;
    });
  }

  // ============================================
  // Jump Effects
  // ============================================

  spawnJumpRing(position, color = 0x00ffff) {
    const geometry = new THREE.RingGeometry(0.2, 0.6, 16);
    const material = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    const ring = new THREE.Mesh(geometry, material);
    ring.position.copy(position);
    ring.position.y = 0.1;
    ring.rotation.x = -Math.PI / 2;

    this.scene.add(ring);

    // Animate
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.4) {
        this.scene.remove(ring);
        ring.geometry.dispose();
        ring.material.dispose();
        return;
      }

      ring.scale.set(1 + elapsed * 3, 1 + elapsed * 3, 1);
      ring.material.opacity = 0.8 - elapsed * 2;

      requestAnimationFrame(animate);
    };
    animate();
  }

  // ============================================
  // Trail Effects
  // ============================================

  createTrail(startPos, endPos, color = 0x00ffff, width = 0.1) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      startPos,
      endPos,
    ]);
    const material = new THREE.LineBasicMaterial({
      color: color,
      linewidth: width,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });

    const trail = new THREE.Line(geometry, material);
    this.scene.add(trail);

    // Fade out
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.3) {
        this.scene.remove(trail);
        trail.geometry.dispose();
        trail.material.dispose();
        return;
      }

      trail.material.opacity = 0.8 - elapsed * 2.5;
      requestAnimationFrame(animate);
    };
    animate();
  }

  // ============================================
  // Quality Management
  // ============================================

  onQualityChange(preset) {
    this.quality = preset;
    this.maxParticles = preset.maxParticles || 1000;

    // Adjust particle counts
    if (this.rainSystem) {
      this.rainSystem.visible = preset.particles && this.rainActive;
    }

    if (this.speedLines) {
      this.speedLines.visible = preset.particles && this.speedLinesActive;
    }

    console.log(
      `VFX quality adjusted: ${preset.particles ? "Enabled" : "Disabled"}`
    );
  }

  // ============================================
  // Update
  // ============================================

  update(deltaTime, elapsedTime, playerData = {}) {
    // Update speed lines
    if (playerData.speed !== undefined) {
      this.updateSpeedLines(playerData.speed, playerData.position, deltaTime);
    }

    // Update rain
    this.updateRain(deltaTime, playerData.position);

    // Update particle effects
    this.updateBursts(deltaTime);
    this.updateDamageParticles(deltaTime);
  }

  // ============================================
  // Cleanup
  // ============================================

  clear() {
    // Clear all active effects
    this.activeEffects.clear();

    // Reset particle systems
    this.burstParticles.forEach((burst) => {
      burst.active = false;
      burst.particles.forEach((p) => {
        p.mesh.visible = false;
      });
    });

    this.damageParticles.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
  }

  destroy() {
    // Remove all particle systems
    if (this.speedLines) {
      this.scene.remove(this.speedLines);
      this.speedLines.geometry.dispose();
      this.speedLines.material.dispose();
    }

    if (this.rainSystem) {
      this.scene.remove(this.rainSystem);
      this.rainSystem.geometry.dispose();
      this.rainSystem.material.dispose();
    }

    // Clean up pools
    this.burstParticles.forEach((burst) => {
      burst.particles.forEach((p) => {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
      });
    });

    this.damageParticles.forEach((p) => {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    });

    this.clear();

    console.log("VFX Manager destroyed");
  }
}
