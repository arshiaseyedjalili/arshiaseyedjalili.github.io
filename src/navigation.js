import * as THREE from 'three';
import { WALK_ZONES, SPACES } from './worldConfig.js?v=3.7';

export class WorldNavigator {
  constructor() {
    this.zones = WALK_ZONES;
    this.colliders = [];
    this.boxColliders = [];
    this.lightAnchors = []; // Pooled dynamic point-light definitions: { x, y, z, color, intensity, distance, flicker }
  }

  addCircleCollider(x, z, r, yMin = -10, yMax = 20) {
    this.colliders.push({ x, z, r, yMin, yMax });
  }

  addBoxCollider(xMin, xMax, zMin, zMax, yMin = -10, yMax = 20) {
    this.boxColliders.push({ xMin, xMax, zMin, zMax, yMin, yMax });
  }

  addLightAnchor(x, y, z, colorHex, intensity = 5.0, distance = 15.0, flicker = false) {
    const anchor = {
      pos: new THREE.Vector3(x, y, z),
      color: new THREE.Color(colorHex),
      intensity,
      baseIntensity: intensity,
      distance,
      flicker
    };
    this.lightAnchors.push(anchor);
    return anchor;
  }

  zoneHeightAt(zone, x, z) {
    if (zone.y0 === zone.y1) return zone.y0;
    if (zone.axis === 'z') {
      const t = THREE.MathUtils.clamp((z - zone.zMin) / (zone.zMax - zone.zMin), 0, 1);
      return THREE.MathUtils.lerp(zone.y0, zone.y1, t);
    }
    const t = THREE.MathUtils.clamp((x - zone.xMin) / (zone.xMax - zone.xMin), 0, 1);
    return THREE.MathUtils.lerp(zone.y0, zone.y1, t);
  }

  findBestZone(x, z, currentY) {
    let best = null;
    let bestScore = Infinity;
    for (const zone of this.zones) {
      if (x >= zone.xMin && x <= zone.xMax && z >= zone.zMin && z <= zone.zMax) {
        const hy = this.zoneHeightAt(zone, x, z);
        const diff = Math.abs(hy - currentY);
        if (diff <= 1.2) {
          // Slight preference for smooth ramps when crossing stair boundaries so height never snaps!
          const score = diff - (zone.axis ? 0.08 : 0);
          if (score < bestScore) {
            best = { zone, y: hy };
            bestScore = score;
          }
        }
      }
    }
    return best;
  }

  nearestPointInZones(x, z, currentY) {
    let bestPt = { x, z, y: currentY };
    let bestDistSq = Infinity;
    for (const zone of this.zones) {
      const cx = THREE.MathUtils.clamp(x, zone.xMin, zone.xMax);
      const cz = THREE.MathUtils.clamp(z, zone.zMin, zone.zMax);
      const hy = this.zoneHeightAt(zone, cx, cz);
      if (Math.abs(hy - currentY) > 1.35) continue;
      const dSq = (cx - x) ** 2 + (cz - z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPt = { x: cx, z: cz, y: hy };
      }
    }
    return bestPt;
  }

  groundHeightAt(x, z, currentY = 0) {
    const match = this.findBestZone(x, z, currentY);
    if (match) return match.y;
    return this.nearestPointInZones(x, z, currentY).y;
  }

  teleportSafePoint(x, z, preferredY = null) {
    // Unconstrained height lookup across all zones so cross-gate fast-travel never fails height delta checks!
    let bestZone = null;
    let bestScore = Infinity;
    for (const zone of this.zones) {
      if (x >= zone.xMin && x <= zone.xMax && z >= zone.zMin && z <= zone.zMax) {
        const hy = this.zoneHeightAt(zone, x, z);
        const score = preferredY !== null ? Math.abs(hy - preferredY) : hy * 0.05;
        if (score < bestScore) {
          bestScore = score;
          bestZone = { zone, y: hy };
        }
      }
    }
    let startX = x;
    let startZ = z;
    let startY = bestZone ? bestZone.y : (preferredY !== null ? preferredY : 0);

    if (!bestZone) {
      let bestDistSq = Infinity;
      for (const zone of this.zones) {
        const cx = THREE.MathUtils.clamp(x, zone.xMin, zone.xMax);
        const cz = THREE.MathUtils.clamp(z, zone.zMin, zone.zMax);
        const hy = this.zoneHeightAt(zone, cx, cz);
        if (preferredY !== null && Math.abs(hy - preferredY) > 1.1) continue;
        const dSq = (cx - x) ** 2 + (cz - z) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          startX = cx;
          startZ = cz;
          startY = hy;
        }
      }
    }

    // Push out of any nearby pedestals, columns, or pools
    return this.resolveMovement(startX, startZ, startX, startZ, startY, 0.52);
  }

  resolveMovement(oldX, oldZ, newX, newZ, currentY, heroRadius = 0.44) {
    let rx = newX;
    let rz = newZ;
    let ry = currentY;

    let match = this.findBestZone(rx, rz, currentY);
    if (!match) {
      const slideX = this.findBestZone(rx, oldZ, currentY);
      const slideZ = this.findBestZone(oldX, rz, currentY);
      if (slideX) {
        rz = oldZ;
        match = slideX;
      } else if (slideZ) {
        rx = oldX;
        match = slideZ;
      } else {
        const clamped = this.nearestPointInZones(rx, rz, currentY);
        rx = clamped.x;
        rz = clamped.z;
        ry = clamped.y;
      }
    }
    if (match) ry = match.y;

    for (const c of this.colliders) {
      if (ry < c.yMin || ry > c.yMax) continue;
      const dx = rx - c.x;
      const dz = rz - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = c.r + heroRadius;
      if (dist < minD && dist > 0.0001) {
        const push = minD - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      }
    }

    for (const b of this.boxColliders) {
      if (ry < b.yMin || ry > b.yMax) continue;
      const exMin = b.xMin - heroRadius;
      const exMax = b.xMax + heroRadius;
      const ezMin = b.zMin - heroRadius;
      const ezMax = b.zMax + heroRadius;
      if (rx > exMin && rx < exMax && rz > ezMin && rz < ezMax) {
        const dLeft = rx - exMin;
        const dRight = exMax - rx;
        const dBack = rz - ezMin;
        const dFront = ezMax - rz;
        const minPen = Math.min(dLeft, dRight, dBack, dFront);
        if (minPen === dLeft) rx = exMin;
        else if (minPen === dRight) rx = exMax;
        else if (minPen === dBack) rz = ezMin;
        else rz = ezMax;
      }
    }

    const finalCheck = this.findBestZone(rx, rz, ry);
    if (!finalCheck) {
      return this.nearestPointInZones(rx, rz, ry);
    }
    return { x: rx, z: rz, y: finalCheck.y };
  }

  getAtmosphereAt(z) {
    for (let i = 0; i < SPACES.length; i++) {
      const s = SPACES[i];
      if (z >= s.zEnd || i === SPACES.length - 1) {
        if (i < SPACES.length - 1 && z < s.zEnd + 7) {
          const next = SPACES[i + 1];
          const t = THREE.MathUtils.clamp((s.zEnd + 7 - z) / 7, 0, 1);
          return {
            space: t < 0.5 ? s : next,
            spaceIndex: t < 0.5 ? i : i + 1,
            fogColor: [
              THREE.MathUtils.lerp(s.fogColor[0], next.fogColor[0], t),
              THREE.MathUtils.lerp(s.fogColor[1], next.fogColor[1], t),
              THREE.MathUtils.lerp(s.fogColor[2], next.fogColor[2], t)
            ],
            fogDensity: THREE.MathUtils.lerp(s.fogDensity, next.fogDensity, t),
            sunIntensity: THREE.MathUtils.lerp(s.sunIntensity, next.sunIntensity, t),
            sunColor: new THREE.Color(s.sunColor).lerp(new THREE.Color(next.sunColor), t),
            skyColor: new THREE.Color(s.skyColor).lerp(new THREE.Color(next.skyColor), t),
            groundColor: new THREE.Color(s.groundColor).lerp(new THREE.Color(next.groundColor), t)
          };
        }
        return {
          space: s,
          spaceIndex: i,
          fogColor: s.fogColor,
          fogDensity: s.fogDensity,
          sunIntensity: s.sunIntensity,
          sunColor: new THREE.Color(s.sunColor),
          skyColor: new THREE.Color(s.skyColor),
          groundColor: new THREE.Color(s.groundColor)
        };
      }
    }
    return null;
  }
}
