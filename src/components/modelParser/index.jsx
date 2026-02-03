import * as THREE from "three";

const deg2rad = (d) => (d * Math.PI) / 180;

// ⚠️ on ne scale PAS ici (tu veux garder la taille des cubes)
const BEDROCK_SCALE = 1.0;

// ✅ scale pour les positions de bones (1 = positions Bedrock telles quelles)
const BONE_POS_SCALE = 1.0;



function pxToUvRect(x, y, w, h, texW, texH) {
  const u0 = x / texW;
  const u1 = (x + w) / texW;

  const vTop = 1 - y / texH;
  const vBot = 1 - (y + h) / texH;

  return { u0, v0: vBot, u1, v1: vTop };
}

/**
 * -----------------------------
 *  BOX UV: c.uv = [u, v]
 * -----------------------------
 */
function applyBedrockBoxUV(boxGeo, uv, size, texW, texH, mirror = false) {
  const dx = Math.max(1, Math.abs(size[0]));
  const dy = Math.max(1, Math.abs(size[1]));
  const dz = Math.max(1, Math.abs(size[2]));
  const [u, v] = uv;

  const left = pxToUvRect(u + 0, v + dz, dz, dy, texW, texH);
  const front = pxToUvRect(u + dz, v + dz, dx, dy, texW, texH);
  const right = pxToUvRect(u + dz + dx, v + dz, dz, dy, texW, texH);
  const back = pxToUvRect(u + 2 * dz + dx, v + dz, dx, dy, texW, texH);
  const up = pxToUvRect(u + dz, v + 0, dx, dz, texW, texH);
  const down = pxToUvRect(u + dz + dx, v + 0, dx, dz, texW, texH);

  const uvAttr = boxGeo.attributes.uv;

  function setFaceUV(faceIndex, rect, flipU = false, flipV = false) {
    const i = faceIndex * 4;
    let { u0, v0, u1, v1 } = rect;

    if (flipV) {
      const tmp = v0;
      v0 = v1;
      v1 = tmp;
    }

    // ✅ ordre anti-diagonale
    if (!flipU) {
      uvAttr.setXY(i + 0, u1, v1);
      uvAttr.setXY(i + 1, u0, v1);
      uvAttr.setXY(i + 2, u1, v0);
      uvAttr.setXY(i + 3, u0, v0);
    } else {
      uvAttr.setXY(i + 0, u0, v1);
      uvAttr.setXY(i + 1, u1, v1);
      uvAttr.setXY(i + 2, u0, v0);
      uvAttr.setXY(i + 3, u1, v0);
    }
  }

  setFaceUV(0, right, mirror);
  setFaceUV(1, left, mirror);
  setFaceUV(2, up, false, false);
  setFaceUV(3, down, false, false);
  setFaceUV(4, front, mirror);
  setFaceUV(5, back, mirror);

  uvAttr.needsUpdate = true;
}

/**
 * -----------------------------
 *  PER-FACE UV: c.uv = { north: ..., south: ... }
 * -----------------------------
 */
function applyBedrockPerFaceUV(boxGeo, uvObj, size, texW, texH, mirror = false) {
  const uvAttr = boxGeo.attributes.uv;

  const dx = Math.max(1, Math.abs(size[0]));
  const dy = Math.max(1, Math.abs(size[1]));
  const dz = Math.max(1, Math.abs(size[2]));

  const rectFrom = (face, faceW, faceH) => {
    const info = uvObj?.[face];
    if (!info) return null;

    if (Array.isArray(info)) {
      const [u, v] = info;
      if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
      return {
        rect: pxToUvRect(u, v, faceW, faceH, texW, texH),
        flipU: false,
        flipV: false,
      };
    }

    if (typeof info === "object") {
      const uv = info.uv ?? info.UV;
      const sz = info.uv_size ?? info.size ?? info.uvSize;

      if (!Array.isArray(uv) || uv.length < 2) return null;

      const u = uv[0],
        v = uv[1];
      if (!Number.isFinite(u) || !Number.isFinite(v)) return null;

      let w = faceW,
        h = faceH;
      let flipU = false,
        flipV = false;

      if (Array.isArray(sz) && sz.length >= 2) {
        w = sz[0];
        h = sz[1];
        flipU = w < 0;
        flipV = h < 0;
        w = Math.abs(w);
        h = Math.abs(h);
      }

      return { rect: pxToUvRect(u, v, w, h, texW, texH), flipU, flipV };
    }

    return null;
  };

  function setFaceUV(faceIndex, faceName, faceW, faceH, defaultFlipU = false, defaultFlipV = false) {
    const out = rectFrom(faceName, faceW, faceH);
    if (!out) return;

    const i = faceIndex * 4;
    let { u0, v0, u1, v1 } = out.rect;

    const flipU = (defaultFlipU ^ out.flipU) || false;
    const flipV = (defaultFlipV ^ out.flipV) || false;

    if (flipV) {
      const tmp = v0;
      v0 = v1;
      v1 = tmp;
    }

    // ✅ ordre anti-diagonale
    if (!flipU) {
      uvAttr.setXY(i + 0, u1, v1);
      uvAttr.setXY(i + 1, u0, v1);
      uvAttr.setXY(i + 2, u1, v0);
      uvAttr.setXY(i + 3, u0, v0);
    } else {
      uvAttr.setXY(i + 0, u0, v1);
      uvAttr.setXY(i + 1, u1, v1);
      uvAttr.setXY(i + 2, u0, v0);
      uvAttr.setXY(i + 3, u1, v0);
    }
  }

  const swapNorthSouth = true;

  setFaceUV(0, "east", dz, dy, mirror, false);
  setFaceUV(1, "west", dz, dy, mirror, false);

  setFaceUV(2, "up", dx, dz, false, false);
  setFaceUV(3, "down", dx, dz, false, false);

  if (!swapNorthSouth) {
    setFaceUV(4, "south", dx, dy, mirror, false);
    setFaceUV(5, "north", dx, dy, mirror, false);
  } else {
    setFaceUV(4, "north", dx, dy, mirror, false);
    setFaceUV(5, "south", dx, dy, mirror, false);
  }

  uvAttr.needsUpdate = true;
}

function vecFromBedrock(p) {
  return new THREE.Vector3(
    (p?.[0] ?? 0) * BEDROCK_SCALE,
    (p?.[1] ?? 0) * BEDROCK_SCALE,
    -(p?.[2] ?? 0) * BEDROCK_SCALE
  );
}

function createCubeMesh(c, material, texW, texH) {
  const origin = c.origin ?? [0, 0, 0];
  const sizeRaw = c.size ?? [1, 1, 1];
  const inflate = c.inflate ?? 0;

  const eps = 0.001;

  const sx = Math.max(Math.abs(sizeRaw[0]) + inflate * 2, eps);
  const sy = Math.max(Math.abs(sizeRaw[1]) + inflate * 2, eps);
  const sz = Math.max(Math.abs(sizeRaw[2]) + inflate * 2, eps);

  const geo = new THREE.BoxGeometry(sx, sy, sz);

  if (c.uv && texW && texH) {
    if (Array.isArray(c.uv)) {
      applyBedrockBoxUV(
        geo,
        c.uv,
        [Math.abs(sizeRaw[0]), Math.abs(sizeRaw[1]), Math.abs(sizeRaw[2])],
        texW,
        texH,
        !!c.mirror
      );
    } else if (typeof c.uv === "object") {
      applyBedrockPerFaceUV(
        geo,
        c.uv,
        [Math.abs(sizeRaw[0]), Math.abs(sizeRaw[1]), Math.abs(sizeRaw[2])],
        texW,
        texH,
        !!c.mirror
      );
    }
  }

  const mesh = new THREE.Mesh(geo, material);

  // center local bone-space (Three coords)
  const center = vecFromBedrock([
    origin[0] + sizeRaw[0] / 2,
    origin[1] + sizeRaw[1] / 2,
    origin[2] + sizeRaw[2] / 2,
  ]);

  return { mesh, center };
}

export function buildFromGeo(geoJson, texture) {
  const group = new THREE.Group();

  const geometries = geoJson["minecraft:geometry"] ?? [];
  const geom = Array.isArray(geometries) ? geometries[0] : geometries;
  if (!geom) return { model: group, boneMap: new Map() };

  const bones = geom.bones ?? [];

  const texW = geom?.description?.texture_width ?? 64;
  const texH = geom?.description?.texture_height ?? 64;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
  });

  // --- 1) data bones
  const boneData = new Map();
  for (const b of bones) {
    boneData.set(b.name, {
      pivotModel: vecFromBedrock(b.pivot ?? [0, 0, 0]),
      parentName: b.parent ?? null,
      rot: b.rotation ?? [0, 0, 0],
      cubes: b.cubes ?? [],
    });
  }

  // --- 2) objects bones
  const boneObj = new Map();
  for (const [name, bd] of boneData.entries()) {
    const o = new THREE.Object3D();
    o.name = name;
    const r = bd.rot ?? [0, 0, 0];
    // Bedrock -> Three: positions flip Z, rotations flip X/Y (keep Z)
    o.rotation.set(deg2rad(-r[0]), deg2rad(-r[1]), deg2rad(r[2]));
    boneObj.set(name, o);
  }

  // --- 3) hierarchy : ✅ on scale UNIQUEMENT les positions des bones
  for (const [name, bd] of boneData.entries()) {
    const o = boneObj.get(name);
    if (!o) continue;

    const parentName = bd.parentName;
    if (parentName && boneObj.has(parentName) && boneData.has(parentName)) {
      const parentObj = boneObj.get(parentName);
      const parentPivot = boneData.get(parentName).pivotModel;

      const localPos = bd.pivotModel.clone().sub(parentPivot);
      o.position.copy(localPos.multiplyScalar(BONE_POS_SCALE));
      parentObj.add(o);
    } else {
      o.position.copy(bd.pivotModel.clone().multiplyScalar(BONE_POS_SCALE));
      group.add(o);
    }
  }

  // --- 4) cubes (✅ taille intacte, positions cubes inchangées)
  for (const [name, bd] of boneData.entries()) {
    const bone = boneObj.get(name);
    if (!bone) continue;
    const bonePivot = bd.pivotModel;

    for (const c of bd.cubes) {
      const { mesh, center } = createCubeMesh(c, material, texW, texH);

      // cubes définis en coords modèle => convertir en local du bone (pivot)
      const localCenter = center.clone().sub(bonePivot).multiplyScalar(BONE_POS_SCALE);
      mesh.position.copy(localCenter);

      if (c.rotation) {
        const pivotWorld = c.pivot ? vecFromBedrock(c.pivot) : bonePivot.clone();
        const pivotLocal = pivotWorld.clone().sub(bonePivot);

        const pivotObj = new THREE.Object3D();
        const pivotLocalScaled = pivotLocal.clone().multiplyScalar(BONE_POS_SCALE);

        // ✅ pivot réduit comme le bone
        pivotObj.position.copy(pivotLocalScaled);

        // mesh en local pivot (donc on soustrait aussi la version scaled)
        mesh.position.sub(pivotLocalScaled);
        pivotObj.add(mesh);

        const r = c.rotation;
        pivotObj.rotation.set(deg2rad(-r[0]), deg2rad(-r[1]), deg2rad(r[2]));

        bone.add(pivotObj);
      } else {
        bone.add(mesh);
      }
    }
  }

  return { model: group, boneMap: boneObj };
}
