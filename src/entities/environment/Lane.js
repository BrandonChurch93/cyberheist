// File: src/entities/environment/Lane.js

/**
 * CYBER HEIST 2089
 * Lane Entity
 * Creates the 5-lane track system with separated lanes
 */

import * as THREE from "three";
import { GAME_CONFIG } from "../../config/game.config.js";

export default class Lane {
  constructor(scene, levelConfig) {
    this.scene = scene;
    this.levelConfig = levelConfig;

    // Track configuration from GAME_CONFIG
    this.laneCount = GAME_CONFIG.LANES.LANES_COUNT || 5;
    this.laneWidth = GAME_CONFIG.LANES.WIDTH || 2.5;
    this.laneSpacing = GAME_CONFIG.LANES.SPACING || 3.0;
    this.trackLength = GAME_CONFIG.LANES.LENGTH || 100;
    this.lanePositions = GAME_CONFIG.LANES.POSITIONS || [-6, -3, 0, 3, 6];

    // Elevated lanes
    this.elevatedIndices = GAME_CONFIG.LANES.ELEVATED.INDICES || [0, 4];
    this.elevatedHeight = GAME_CONFIG.LANES.ELEVATED.HEIGHT_OFFSET || 3.0;

    // Visual components
    this.lanes = [];
    this.laneLines = [];
    this.elevatedPlatforms = [];
    this.gridLines = [];
    this.laneTiles = [];

    // Animation
    this.scrollSpeed = 0;
    this.pulsePhase = 0;
    this.glowIntensity = 1;

    // Create track
    this.createSeparatedLanes();
    this.createElevatedPlatforms();
    this.createLaneEdges();
    this.createGrid();
  }

  // ============================================
  // Track Creation - SEPARATED LANES STYLE
  // ============================================

  createSeparatedLanes() {
    // Create individual lanes as separate tracks
    for (let laneIndex = 0; laneIndex < this.laneCount; laneIndex++) {
      const laneX = this.lanePositions[laneIndex];
      const isElevated = this.elevatedIndices.includes(laneIndex);

      // Create lane tiles for scrolling effect
      const tilesPerLane = 20;
      const tileLength = 5;

      for (let tileIndex = 0; tileIndex < tilesPerLane; tileIndex++) {
        // Main lane surface - darker and more defined
        const geometry = new THREE.BoxGeometry(
          this.laneWidth,
          0.05,
          tileLength
        );

        // Use very dark material with subtle emissive
        const material = new THREE.MeshLambertMaterial({
          color: GAME_CONFIG.LANES.LANE_CORE_COLOR || 0x0a0a0f,
          emissive: isElevated ? 0x001133 : 0x000511,
          emissiveIntensity: 0.3,
        });

        const tile = new THREE.Mesh(geometry, material);
        tile.position.set(
          laneX,
          isElevated ? this.elevatedHeight : 0,
          -tileIndex * tileLength
        );

        tile.receiveShadow = true;

        // Add center guide line every 3 tiles
        if (tileIndex % 3 === 0) {
          const guideGeometry = new THREE.PlaneGeometry(0.02, tileLength * 0.5);
          const guideMaterial = new THREE.MeshBasicMaterial({
            color: GAME_CONFIG.LANES.LANE_EDGE_COLOR || 0x00ffff,
            opacity: 0.1,
            transparent: true,
          });
          const guide = new THREE.Mesh(guideGeometry, guideMaterial);
          guide.rotation.x = -Math.PI / 2;
          guide.position.y = 0.03;
          tile.add(guide);
        }

        this.scene.add(tile);
        this.laneTiles.push({
          mesh: tile,
          material: material,
          laneIndex: laneIndex,
          isElevated: isElevated,
          tileIndex: tileIndex,
        });
      }

      // Store lane info
      this.lanes.push({
        index: laneIndex,
        position: laneX,
        isElevated: isElevated,
      });
    }
  }

  createLaneEdges() {
    // Create glowing edges for each lane
    for (let laneIndex = 0; laneIndex < this.laneCount; laneIndex++) {
      const laneX = this.lanePositions[laneIndex];
      const isElevated = this.elevatedIndices.includes(laneIndex);
      const laneY = isElevated ? this.elevatedHeight : 0;

      // Left edge
      this.createEdgeLine(laneX - this.laneWidth / 2, laneY, isElevated);

      // Right edge
      this.createEdgeLine(laneX + this.laneWidth / 2, laneY, isElevated);
    }
  }

  createEdgeLine(x, y, isElevated) {
    // Create a glowing edge line
    const geometry = new THREE.BoxGeometry(0.05, 0.02, this.trackLength);

    const material = new THREE.MeshBasicMaterial({
      color: GAME_CONFIG.LANES.LANE_EDGE_COLOR || 0x00ffff,
      transparent: true,
      opacity: isElevated ? 0.5 : 0.3,
    });

    const edge = new THREE.Mesh(geometry, material);
    edge.position.set(x, y + 0.02, 0);

    this.laneLines.push(edge);
    this.scene.add(edge);

    // Add glow effect
    if (GAME_CONFIG.LANES.EDGE_GLOW) {
      const glowGeometry = new THREE.BoxGeometry(0.3, 0.01, this.trackLength);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: GAME_CONFIG.LANES.LANE_EDGE_COLOR || 0x00ffff,
        transparent: true,
        opacity: isElevated ? 0.2 : 0.1,
        blending: THREE.AdditiveBlending,
      });

      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.position.set(x, y + 0.01, 0);

      this.scene.add(glow);
    }
  }

  createElevatedPlatforms() {
    // Create elevated lane platforms with supports
    this.elevatedIndices.forEach((laneIndex) => {
      const x = this.lanePositions[laneIndex];

      // Platform base - more substantial
      const platformGeometry = new THREE.BoxGeometry(
        this.laneWidth,
        0.3,
        this.trackLength
      );

      const platformMaterial = new THREE.MeshStandardMaterial({
        color: 0x001144,
        emissive: GAME_CONFIG.LANES.ELEVATED.GLOW_COLOR || 0x00ffff,
        emissiveIntensity: 0.2,
        metalness: 0.8,
        roughness: 0.2,
      });

      const platform = new THREE.Mesh(platformGeometry, platformMaterial);
      platform.position.set(x, this.elevatedHeight - 0.15, 0);
      platform.castShadow = true;
      platform.receiveShadow = true;

      // Top edge glow
      const edgeGeometry = new THREE.BoxGeometry(
        this.laneWidth,
        0.05,
        this.trackLength
      );

      const edgeMaterial = new THREE.MeshBasicMaterial({
        color: GAME_CONFIG.LANES.ELEVATED.GLOW_COLOR || 0x00ffff,
        transparent: true,
        opacity: 0.6,
      });

      const topEdge = new THREE.Mesh(edgeGeometry, edgeMaterial);
      topEdge.position.set(x, this.elevatedHeight + 0.03, 0);

      // Support pillars - more visible
      const pillarCount = 10;
      for (let i = 0; i < pillarCount; i++) {
        const pillarGeometry = new THREE.CylinderGeometry(
          0.15,
          0.2,
          this.elevatedHeight
        );
        const pillarMaterial = new THREE.MeshStandardMaterial({
          color: 0x003366,
          emissive: 0x001133,
          emissiveIntensity: 0.2,
          metalness: 0.9,
          roughness: 0.3,
        });

        const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
        const z = (i - pillarCount / 2) * (this.trackLength / pillarCount);
        pillar.position.set(x, this.elevatedHeight / 2, z);
        pillar.castShadow = true;

        this.scene.add(pillar);
      }

      this.elevatedPlatforms.push({
        platform,
        edge: topEdge,
        index: laneIndex,
      });

      this.scene.add(platform);
      this.scene.add(topEdge);
    });
  }

  createGrid() {
    // Create scrolling grid overlay on lanes only
    const gridSpacing = 2;
    const lineCount = Math.floor(this.trackLength / gridSpacing);

    // Create grid lines for each lane
    for (let laneIndex = 0; laneIndex < this.laneCount; laneIndex++) {
      const laneX = this.lanePositions[laneIndex];
      const isElevated = this.elevatedIndices.includes(laneIndex);
      const laneY = isElevated ? this.elevatedHeight : 0;

      for (let i = 0; i < lineCount; i++) {
        const z = (i - lineCount / 2) * gridSpacing;

        const geometry = new THREE.PlaneGeometry(this.laneWidth * 0.9, 0.02);

        const material = new THREE.MeshBasicMaterial({
          color: this.levelConfig.track.gridColor || 0x00ffff,
          transparent: true,
          opacity:
            (this.levelConfig.track.gridOpacity || 0.15) *
            (i % 4 === 0 ? 1 : 0.5),
        });

        const line = new THREE.Mesh(geometry, material);
        line.rotation.x = -Math.PI / 2;
        line.position.set(laneX, laneY + 0.03, z);

        this.gridLines.push({
          mesh: line,
          laneIndex: laneIndex,
          baseZ: z,
        });
        this.scene.add(line);
      }
    }
  }

  // ============================================
  // Animation
  // ============================================

  updateScrolling(deltaTime, speed) {
    // Use player base speed if no speed provided
    this.scrollSpeed = speed || GAME_CONFIG.PLAYER.BASE_SPEED;

    // Scroll lane tiles
    this.laneTiles.forEach((tile) => {
      tile.mesh.position.z += this.scrollSpeed * deltaTime;

      // Reset position when tile goes off screen
      if (tile.mesh.position.z > 10) {
        tile.mesh.position.z -= 100; // 20 tiles * 5 length
      }
    });

    // Scroll grid lines
    this.gridLines.forEach((grid) => {
      grid.mesh.position.z += this.scrollSpeed * deltaTime;

      // Reset position when line goes off screen
      if (grid.mesh.position.z > this.trackLength / 2) {
        grid.mesh.position.z -= this.trackLength;
      }
    });
  }

  updatePulse(deltaTime, elapsedTime) {
    if (!GAME_CONFIG.LANES.PULSE_WITH_BEAT) return;

    // Pulse effect synchronized with music (will be used later)
    this.pulsePhase += deltaTime * (this.levelConfig.track.pulseSpeed || 1.0);

    // Update lane edge glow
    const pulse = Math.sin(this.pulsePhase * Math.PI * 2) * 0.3 + 0.7;

    this.laneLines.forEach((line) => {
      if (line.material) {
        line.material.opacity = 0.3 * pulse;
      }
    });

    // Pulse elevated platforms
    this.elevatedPlatforms.forEach((elevated) => {
      if (elevated.edge.material) {
        elevated.edge.material.opacity = 0.4 + pulse * 0.3;
      }
    });
  }

  // ============================================
  // Visual Effects
  // ============================================

  highlightLane(laneIndex, color = 0x00ffff, duration = 0.3) {
    const laneTiles = this.laneTiles.filter((t) => t.laneIndex === laneIndex);

    laneTiles.forEach((tile) => {
      // Store original emissive
      const originalEmissive = tile.material.emissive.getHex();
      const originalIntensity = tile.material.emissiveIntensity;

      // Apply highlight
      tile.material.emissive.setHex(color);
      tile.material.emissiveIntensity = 0.8;

      // Fade back to original
      setTimeout(() => {
        tile.material.emissive.setHex(originalEmissive);
        tile.material.emissiveIntensity = originalIntensity;
      }, duration * 1000);
    });
  }

  createLaneChangeEffect(fromLane, toLane) {
    // Create swoosh effect between lanes
    const fromX = this.lanePositions[fromLane];
    const toX = this.lanePositions[toLane];

    const geometry = new THREE.PlaneGeometry(Math.abs(toX - fromX), 0.5);

    const material = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
    });

    const swoosh = new THREE.Mesh(geometry, material);
    swoosh.rotation.x = -Math.PI / 2;
    swoosh.position.set((fromX + toX) / 2, 0.1, 5);

    this.scene.add(swoosh);

    // Animate and remove
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.3) {
        this.scene.remove(swoosh);
        swoosh.geometry.dispose();
        swoosh.material.dispose();
        return;
      }

      swoosh.material.opacity = 0.5 * (1 - elapsed / 0.3);
      swoosh.position.z += elapsed * 10;
      swoosh.scale.y = 1 + elapsed * 2;

      requestAnimationFrame(animate);
    };
    animate();
  }

  showElevatedWarning(laneIndex) {
    // Flash elevated platform when timer is low
    const platform = this.elevatedPlatforms.find((p) => p.index === laneIndex);
    if (!platform) return;

    // Flash red warning
    const originalColor = platform.edge.material.color.getHex();
    platform.edge.material.color.setHex(0xff0044);

    setTimeout(() => {
      platform.edge.material.color.setHex(originalColor);
    }, 200);
  }

  // ============================================
  // Helpers
  // ============================================

  getLanePosition(laneIndex) {
    return this.lanePositions[laneIndex] || 0;
  }

  getLaneAtPosition(x) {
    // Find closest lane to position
    let closestLane = 0;
    let minDistance = Infinity;

    this.lanePositions.forEach((pos, index) => {
      const distance = Math.abs(x - pos);
      if (distance < minDistance) {
        minDistance = distance;
        closestLane = index;
      }
    });

    return closestLane;
  }

  isElevatedLane(laneIndex) {
    return this.elevatedIndices.includes(laneIndex);
  }

  getElevatedHeight(laneIndex) {
    return this.isElevatedLane(laneIndex) ? this.elevatedHeight : 0;
  }

  // ============================================
  // Update
  // ============================================

  update(deltaTime, elapsedTime) {
    // Update scrolling effect with proper speed
    const currentSpeed =
      window.player && window.player.isBraking
        ? GAME_CONFIG.PLAYER.BASE_SPEED * GAME_CONFIG.PLAYER.BRAKE_TIME_SCALE
        : GAME_CONFIG.PLAYER.BASE_SPEED;

    this.updateScrolling(deltaTime, currentSpeed);

    // Update pulse effects
    this.updatePulse(deltaTime, elapsedTime);
  }

  // ============================================
  // Cleanup
  // ============================================

  destroy() {
    // Remove lane tiles
    this.laneTiles.forEach((tile) => {
      this.scene.remove(tile.mesh);
      tile.mesh.geometry.dispose();
      tile.material.dispose();
    });

    // Remove lane lines
    this.laneLines.forEach((line) => {
      this.scene.remove(line);
      line.geometry.dispose();
      line.material.dispose();
    });

    // Remove elevated platforms
    this.elevatedPlatforms.forEach((elevated) => {
      this.scene.remove(elevated.platform);
      this.scene.remove(elevated.edge);
      elevated.platform.geometry.dispose();
      elevated.platform.material.dispose();
      elevated.edge.geometry.dispose();
      elevated.edge.material.dispose();
    });

    // Remove grid lines
    this.gridLines.forEach((grid) => {
      this.scene.remove(grid.mesh);
      grid.mesh.geometry.dispose();
      grid.mesh.material.dispose();
    });

    this.lanes = [];
    this.laneLines = [];
    this.elevatedPlatforms = [];
    this.gridLines = [];
    this.laneTiles = [];
  }
}
