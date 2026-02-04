import * as THREE from "three";

const pixel_size = 0.5;
const deg2rad = (d) => (d * Math.PI) / 180;

// ✅ épaisseur minimale pour les cubes plats (en unités "model", avant *pixel_size)
const EPS_MODEL = 0.01; // tu peux tester 0.001 ou 0.05 selon le rendu
const ROT_ORDER = "ZYX"; // laisse comme ça pour l’instant

// Bedrock → Three (classique): Z inversé
function mapVec3BedrockToThree([x, y, z]) {
  return [-x, y, z];
}

function flipFaceU(uvAttr, faceIndex) {
  const i = faceIndex * 4;

  const u0 = uvAttr.getX(i + 0);
  const u1 = uvAttr.getX(i + 1);
  const u2 = uvAttr.getX(i + 2);
  const u3 = uvAttr.getX(i + 3);

  // swap U sur les 4 vertices
  uvAttr.setX(i + 0, u1);
  uvAttr.setX(i + 1, u0);
  uvAttr.setX(i + 2, u3);
  uvAttr.setX(i + 3, u2);
}



/* ======================= UV ======================= */
function setFaceUV(uvAttr, faceIndex, u0, v0, w, h, texW, texH) {
  const i = faceIndex * 4;

  const U0 = u0 / texW;
  const U1 = (u0 + w) / texW;
  const V0 = 1 - (v0 / texH);
  const V1 = 1 - ((v0 + h) / texH);

  uvAttr.setXY(i + 0, U0, V0);
  uvAttr.setXY(i + 1, U0, V1);
  uvAttr.setXY(i + 2, U1, V0);
  uvAttr.setXY(i + 3, U1, V1);
}

function applyBedrockBoxUV(geometry, cube, texW, texH) {
  if (!Array.isArray(cube.uv)) return;

  const [u, v] = cube.uv;
  const sx = cube.size[0];
  const sy = cube.size[1];
  const sz = cube.size[2];
  const uv = geometry.attributes.uv;

  // faces BoxGeometry: 0:+X 1:-X 2:+Y 3:-Y 4:+Z 5:-Z
  setFaceUV(uv, 0, u + sz + sx,        v + sz,  sz, sy, texW, texH);
  setFaceUV(uv, 1, u + 0,              v + sz,  sz, sy, texW, texH);
  setFaceUV(uv, 2, u + sz,             v + 0,   sx, sz, texW, texH);
  setFaceUV(uv, 3, u + sz + sx,        v + 0,   sx, sz, texW, texH);
  setFaceUV(uv, 4, u + sz + sx + sz,   v + sz,  sx, sy, texW, texH);
  setFaceUV(uv, 5, u + sz,             v + sz,  sx, sy, texW, texH);

    // miroir sur X => on flip U sur les faces X
  flipFaceU(uvAttr, 0); // +X
  flipFaceU(uvAttr, 1); // -X
  uvAttr.needsUpdate = true;
}

/* ======================= ROTATION ======================= */
function applyBedrockRotation(obj, rotDeg) {
  if (!Array.isArray(rotDeg) || rotDeg.length < 3) return;

  // cohérent avec ton modelAnim actuel (flip X/Y, Z gardé)
  const rx = deg2rad(-rotDeg[0]);
  const ry = deg2rad(-rotDeg[1]);
  const rz = deg2rad(rotDeg[2]);

  obj.quaternion.setFromEuler(new THREE.Euler(rx, ry, rz, ROT_ORDER));
}

/* ======================= GEOMETRY ======================= */
function safeSize3(size) {
  // remplace les 0 par un epsilon (sinon BoxGeometry dégénère)
  const sx = (size[0] === 0 ? EPS_MODEL : size[0]);
  const sy = (size[1] === 0 ? EPS_MODEL : size[1]);
  const sz = (size[2] === 0 ? EPS_MODEL : size[2]);
  return [sx, sy, sz];
}

function genCubeGeometry(cube, texW, texH) {
  const [sx, sy, sz] = safeSize3(cube.size);

  const g = new THREE.BoxGeometry(
    sx * pixel_size,
    sy * pixel_size,
    sz * pixel_size
  );

  // ⚠️ UV: on utilise les size d'origine (cube.size) car c’est ça qui définit le layout bedrock.
  // Mais ça marche mieux si on évite les 0 => on peut aussi donner safeSize, à tester.
  applyBedrockBoxUV(g, cube, texW, texH);

  return g;
}

/* ======================= HIERARCHIE ======================= */
function buildBoneHierarchy(bones, texW, texH) {
  const boneMap = {};
  const pivots = {};

  // 1) créer un Group par bone
  for (const b of bones) {
    const g = new THREE.Group();
    g.name = b.name;
    boneMap[b.name] = g;
    pivots[b.name] = Array.isArray(b.pivot) ? b.pivot : [0, 0, 0];

    // rest pose bone rotation
    if (b.rotation) applyBedrockRotation(g, b.rotation);
  }

  // 2) attacher parent/enfant + position relative via pivots
  const roots = [];
  for (const b of bones) {
    const g = boneMap[b.name];

    const p = mapVec3BedrockToThree(pivots[b.name]);

    if (b.parent && boneMap[b.parent]) {
      const pp = mapVec3BedrockToThree(pivots[b.parent]);

      g.position.set(
        (p[0] - pp[0]) * pixel_size,
        (p[1] - pp[1]) * pixel_size,
        (p[2] - pp[2]) * pixel_size
      );

      boneMap[b.parent].add(g);
    } else {
      g.position.set(p[0] * pixel_size, p[1] * pixel_size, p[2] * pixel_size);
      roots.push(g);
    }
  }

  // 3) ajouter les cubes (+ cube pivot/rotation)
  for (const b of bones) {
    if (!b.cubes || b.cubes.length === 0) continue;

    const bone = boneMap[b.name];
    const bonePivot = mapVec3BedrockToThree(pivots[b.name]);

    for (const cube of b.cubes) {
      const geo = genCubeGeometry(cube, texW, texH);
      const mesh = new THREE.Mesh(geo);

      // centre du cube (avec size d'origine, c'est OK)
      const centerB = [
        cube.origin[0] + cube.size[0] / 2,
        cube.origin[1] + cube.size[1] / 2,
        cube.origin[2] + cube.size[2] / 2,
      ];
      const center = mapVec3BedrockToThree(centerB);

      if (cube.pivot && cube.rotation) {
        const cubePivot = mapVec3BedrockToThree(cube.pivot);

        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(
          (cubePivot[0] - bonePivot[0]) * pixel_size,
          (cubePivot[1] - bonePivot[1]) * pixel_size,
          (cubePivot[2] - bonePivot[2]) * pixel_size
        );

        applyBedrockRotation(pivotGroup, cube.rotation);

        mesh.position.set(
          (center[0] - cubePivot[0]) * pixel_size,
          (center[1] - cubePivot[1]) * pixel_size,
          (center[2] - cubePivot[2]) * pixel_size
        );

        pivotGroup.add(mesh);
        bone.add(pivotGroup);
      } else {
        mesh.position.set(
          (center[0] - bonePivot[0]) * pixel_size,
          (center[1] - bonePivot[1]) * pixel_size,
          (center[2] - bonePivot[2]) * pixel_size
        );

        bone.add(mesh);
      }
    }
  }

  const model = new THREE.Group();
  model.name = "model_root";
  roots.forEach((r) => model.add(r));
  return { model, boneMap };
}

/* ======================= EXPORT ======================= */
export function buildFromGeo(geoJson, texture) {
  const geom = geoJson["minecraft:geometry"][0];
  const texW = geom.description.texture_width;
  const texH = geom.description.texture_height;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    transparent: true,
    side: THREE.DoubleSide, // ✅ très important pour les "planes" (cubes plats)
  });

  if (texture) {
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
  }

  const { model, boneMap } = buildBoneHierarchy(geom.bones, texW, texH);

  model.traverse((o) => {
    if (o.isMesh) o.material = material;
  });

  return { model, boneMap };
}
