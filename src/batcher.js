import * as THREE from 'three';

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _invGroup = new THREE.Matrix4();

// Batches N transforms of the same Geometry + Material into a single fast GPU draw call!
export function createInstancedBatch(geometry, material, transforms, castShadow = true, receiveShadow = true) {
  const count = transforms.length;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;

  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);

  for (let i = 0; i < count; i++) {
    const t = transforms[i];
    _pos.set(t.x || 0, t.y || 0, t.z || 0);
    _euler.set(t.rx || 0, t.ry || 0, t.rz || 0);
    _quat.setFromEuler(_euler);
    _scale.set(
      t.sx !== undefined ? t.sx : (t.s !== undefined ? t.s : 1),
      t.sy !== undefined ? t.sy : (t.s !== undefined ? t.s : 1),
      t.sz !== undefined ? t.sz : (t.s !== undefined ? t.s : 1)
    );
    _mat4.compose(_pos, _quat, _scale);
    mesh.setMatrixAt(i, _mat4);

    min.min(_pos);
    max.max(_pos);
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (count > 0) {
    // Expand bounding sphere so directional shadow & main camera never prematurely cull dispersed instances
    const center = min.clone().add(max).multiplyScalar(0.5);
    const radius = min.distanceTo(max) * 0.5 + 18.0;
    mesh.boundingSphere = new THREE.Sphere(center, radius);
  }
  mesh.frustumCulled = true;
  return mesh;
}

/**
 * Batches N transforms with optional per-instance `.color` (hex or THREE.Color)
 * into a single GPU InstancedMesh draw call.
 */
export function createColoredInstancedBatch(geometry, material, transforms, castShadow = true, receiveShadow = true) {
  const mesh = createInstancedBatch(geometry, material, transforms, castShadow, receiveShadow);
  let hasColor = false;
  for (let i = 0; i < transforms.length; i++) {
    const c = transforms[i].color;
    if (c !== undefined) {
      hasColor = true;
      _color.set(c);
      mesh.setColorAt(i, _color);
    } else {
      _color.setHex(0xffffff);
      mesh.setColorAt(i, _color);
    }
  }
  if (hasColor && mesh.instanceColor) {
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}

/**
 * Zero-dependency attribute-normalized BufferGeometry merger (Three.js r170 compatible).
 * Accepts an array of `{ geometry, flipWinding }` where geometries are already in target space.
 * Normalizes `position`, `normal`, `uv` (if any source has UVs), and `color` (if any source has colors),
 * and produces a single indexed BufferGeometry with tight bounding box/sphere.
 */
export function mergeNormalizedGeometries(items) {
  if (!items || items.length === 0) return null;

  let totalVerts = 0;
  let totalIndices = 0;
  let hasUv = false;
  let hasColor = false;

  for (let i = 0; i < items.length; i++) {
    const g = items[i].geometry;
    const pos = g.attributes.position;
    if (!pos || pos.count === 0) continue;
    totalVerts += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
    if (g.attributes.uv) hasUv = true;
    if (g.attributes.color) hasColor = true;
  }

  if (totalVerts === 0 || totalIndices === 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;
  const IndexArray = totalVerts > 65535 ? Uint32Array : Uint16Array;
  const indices = new IndexArray(totalIndices);

  let vertOffset = 0;
  let indexOffset = 0;

  for (let i = 0; i < items.length; i++) {
    const { geometry: g, flipWinding } = items[i];
    const pos = g.attributes.position;
    if (!pos || pos.count === 0) continue;

    const vCount = pos.count;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const col = g.attributes.color;

    for (let v = 0; v < vCount; v++) {
      const o3 = (vertOffset + v) * 3;
      positions[o3] = pos.getX(v);
      positions[o3 + 1] = pos.getY(v);
      positions[o3 + 2] = pos.getZ(v);

      if (norm) {
        normals[o3] = norm.getX(v);
        normals[o3 + 1] = norm.getY(v);
        normals[o3 + 2] = norm.getZ(v);
      } else {
        normals[o3] = 0;
        normals[o3 + 1] = 1;
        normals[o3 + 2] = 0;
      }

      if (uvs) {
        const o2 = (vertOffset + v) * 2;
        if (uv) {
          uvs[o2] = uv.getX(v);
          uvs[o2 + 1] = uv.getY(v);
        } else {
          uvs[o2] = 0;
          uvs[o2 + 1] = 0;
        }
      }

      if (colors) {
        if (col) {
          colors[o3] = col.getX(v);
          colors[o3 + 1] = col.getY(v);
          colors[o3 + 2] = col.getZ(v);
        } else {
          colors[o3] = 1;
          colors[o3 + 1] = 1;
          colors[o3 + 2] = 1;
        }
      }
    }

    if (g.index) {
      const srcIdx = g.index;
      const idxCount = srcIdx.count;
      if (flipWinding) {
        for (let k = 0; k < idxCount; k += 3) {
          indices[indexOffset + k] = vertOffset + srcIdx.getX(k);
          if (k + 2 < idxCount) {
            indices[indexOffset + k + 1] = vertOffset + srcIdx.getX(k + 2);
            indices[indexOffset + k + 2] = vertOffset + srcIdx.getX(k + 1);
          } else if (k + 1 < idxCount) {
            indices[indexOffset + k + 1] = vertOffset + srcIdx.getX(k + 1);
          }
        }
      } else {
        for (let k = 0; k < idxCount; k++) {
          indices[indexOffset + k] = vertOffset + srcIdx.getX(k);
        }
      }
      indexOffset += idxCount;
    } else {
      if (flipWinding) {
        for (let k = 0; k < vCount; k += 3) {
          indices[indexOffset + k] = vertOffset + k;
          if (k + 2 < vCount) {
            indices[indexOffset + k + 1] = vertOffset + k + 2;
            indices[indexOffset + k + 2] = vertOffset + k + 1;
          } else if (k + 1 < vCount) {
            indices[indexOffset + k + 1] = vertOffset + k + 1;
          }
        }
      } else {
        for (let k = 0; k < vCount; k++) {
          indices[indexOffset + k] = vertOffset + k;
        }
      }
      indexOffset += vCount;
    }

    vertOffset += vCount;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Recursively collects static Mesh descendants inside `group`, bakes transforms relative
 * to `group`, merges meshes sharing the same material into a single indexed Mesh per material,
 * preserves shadow & renderOrder flags, skips any node/subtree marked `userData.dynamic = true`
 * (or `userData.noMerge = true`), skips InstancedMesh / SkinnedMesh / multi-material meshes,
 * and safely disposes source geometries that are no longer referenced.
 *
 * @param {THREE.Object3D} group - Root group whose static children should be merged in place.
 * @param {object} [options]
 * @param {boolean} [options.disposeSourceGeometries=true] - Dispose merged source geometries not used elsewhere in group.
 * @param {boolean} [options.includeInvisible=false] - Include meshes with visible === false.
 * @param {boolean} [options.mergeSingle=false] - Also bake/replace single-mesh material buckets.
 * @param {boolean} [options.splitByShadow=false] - Keep separate buckets for different castShadow/receiveShadow pairs.
 * @param {boolean} [options.castShadow] - Optional override for merged mesh castShadow.
 * @param {boolean} [options.receiveShadow] - Optional override for merged mesh receiveShadow.
 * @param {Set<THREE.BufferGeometry>} [options.keepGeometries] - Optional geometries to never dispose.
 * @param {(mesh: THREE.Mesh) => boolean} [options.filter] - Optional predicate; return false to leave mesh unmerged.
 * @returns {{ mergedMeshes: THREE.Mesh[], mergedGeometries: THREE.BufferGeometry[], removedCount: number, drawCallsSaved: number }}
 */
export function mergeStaticGroupByMaterial(group, options = {}) {
  const result = {
    mergedMeshes: [],
    mergedGeometries: [],
    removedCount: 0,
    drawCallsSaved: 0
  };
  if (!group) return result;

  const {
    disposeSourceGeometries = true,
    includeInvisible = false,
    mergeSingle = false,
    splitByShadow = false,
    castShadow,
    receiveShadow,
    keepGeometries = null,
    filter = null
  } = options;

  group.updateMatrixWorld(true);
  _invGroup.copy(group.matrixWorld).invert();

  // Map<THREE.Material, Map<string, Array<{ mesh, matrix }>>>
  const buckets = new Map();
  const retainedGeos = new Set();

  const markSubtreeRetained = (node) => {
    if (node.geometry) retainedGeos.add(node.geometry);
    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      markSubtreeRetained(children[i]);
    }
  };

  const collect = (node, isRoot) => {
    if (!isRoot) {
      const ud = node.userData;
      if (ud && (ud.dynamic === true || ud.noMerge === true || ud.skipMerge === true)) {
        markSubtreeRetained(node);
        return;
      }
      if (!includeInvisible && node.visible === false) {
        markSubtreeRetained(node);
        return;
      }
    }

    if (node.isMesh) {
      const eligible =
        !isRoot &&
        !node.isInstancedMesh &&
        !node.isSkinnedMesh &&
        node.material &&
        !Array.isArray(node.material) &&
        !(node.material.userData && node.material.userData.noMerge === true) &&
        node.geometry &&
        node.geometry.attributes &&
        node.geometry.attributes.position &&
        node.geometry.attributes.position.count > 0 &&
        (!filter || filter(node));

      if (eligible) {
        const mat = node.material;
        const subKey = splitByShadow
          ? `${node.renderOrder || 0}_${node.castShadow ? 1 : 0}_${node.receiveShadow ? 1 : 0}`
          : String(node.renderOrder || 0);

        let matBuckets = buckets.get(mat);
        if (!matBuckets) {
          matBuckets = new Map();
          buckets.set(mat, matBuckets);
        }
        let list = matBuckets.get(subKey);
        if (!list) {
          list = [];
          matBuckets.set(subKey, list);
        }
        const relMatrix = new THREE.Matrix4().multiplyMatrices(_invGroup, node.matrixWorld);
        list.push({ mesh: node, matrix: relMatrix });
      } else if (node.geometry) {
        retainedGeos.add(node.geometry);
      }
    } else if (node.geometry) {
      retainedGeos.add(node.geometry);
    }

    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      collect(children[i], false);
    }
  };

  collect(group, true);

  const sourceGeosToDispose = new Set();

  for (const [material, matBuckets] of buckets.entries()) {
    for (const entries of matBuckets.values()) {
      if (!mergeSingle && entries.length < 2) {
        if (entries.length === 1 && entries[0].mesh.geometry) {
          retainedGeos.add(entries[0].mesh.geometry);
        }
        continue;
      }

      const prepared = [];
      let anyCast = false;
      let anyReceive = false;
      let allUnculled = true;
      const renderOrder = entries[0].mesh.renderOrder || 0;

      for (let i = 0; i < entries.length; i++) {
        const { mesh, matrix } = entries[i];
        const cloned = mesh.geometry.clone();
        const flipWinding = matrix.determinant() < 0;

        if (!cloned.attributes.normal) {
          cloned.computeVertexNormals();
        }
        cloned.applyMatrix4(matrix);
        // Re-normalize transformed normals when non-uniform scaling was baked
        const normAttr = cloned.attributes.normal;
        if (normAttr) {
          for (let v = 0; v < normAttr.count; v++) {
            const nx = normAttr.getX(v);
            const ny = normAttr.getY(v);
            const nz = normAttr.getZ(v);
            const len = Math.hypot(nx, ny, nz);
            if (len > 1e-6 && Math.abs(len - 1.0) > 1e-3) {
              normAttr.setXYZ(v, nx / len, ny / len, nz / len);
            }
          }
        }

        prepared.push({ geometry: cloned, flipWinding });

        if (mesh.castShadow) anyCast = true;
        if (mesh.receiveShadow) anyReceive = true;
        if (mesh.frustumCulled !== false) allUnculled = false;
      }

      const mergedGeo = mergeNormalizedGeometries(prepared);
      for (let i = 0; i < prepared.length; i++) {
        prepared[i].geometry.dispose();
      }
      if (!mergedGeo) continue;

      const mergedMesh = new THREE.Mesh(mergedGeo, material);
      mergedMesh.castShadow = typeof castShadow === 'boolean' ? castShadow : anyCast;
      mergedMesh.receiveShadow = typeof receiveShadow === 'boolean' ? receiveShadow : anyReceive;
      mergedMesh.renderOrder = renderOrder;
      mergedMesh.frustumCulled = !allUnculled;
      mergedMesh.userData.isMergedBatch = true;
      mergedMesh.name = `merged_${material.name || material.type || 'static'}`;

      for (let i = 0; i < entries.length; i++) {
        const srcMesh = entries[i].mesh;
        if (srcMesh.parent) {
          srcMesh.parent.remove(srcMesh);
        }
        if (srcMesh.geometry) {
          sourceGeosToDispose.add(srcMesh.geometry);
        }
      }

      group.add(mergedMesh);
      result.mergedMeshes.push(mergedMesh);
      result.mergedGeometries.push(mergedGeo);
      result.removedCount += entries.length;
      result.drawCallsSaved += Math.max(0, entries.length - 1);
    }
  }

  if (disposeSourceGeometries) {
    for (const geo of sourceGeosToDispose) {
      if (!retainedGeos.has(geo) && !(keepGeometries && keepGeometries.has(geo))) {
        geo.dispose();
      }
    }
  }

  return result;
}
