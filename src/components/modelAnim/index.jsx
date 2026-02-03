import * as THREE from "three";

const deg2rad = (d) => (d * Math.PI) / 180;

// -------------------- utils --------------------

function clamp(x, a, b) {
  return Math.min(Math.max(x, a), b);
}

// Proxy qui renvoie 0 pour toutes les propriétés inconnues
const zeroProxy = new Proxy({}, { get: () => 0 });

// Évaluation safe des expressions Molang-like
function evalExpr(expr, t) {
  const math = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    abs: Math.abs,
    min: Math.min,
    max: Math.max,
    sqrt: Math.sqrt,
    pow: Math.pow,
    clamp,
  };

  const q = {
    anim_time: t * 20, // accélération du temps Bedrock
    r: {
      yaw_change: 1,
      pitch_change: 0,
      roll_change: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
    },
    v: zeroProxy,
    s: zeroProxy,
  };

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function("math", "q", `"use strict"; return (${expr});`);
    const v = fn(math, q);
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

function toNumberMaybe(x, t) {
  if (typeof x === "number") return x;
  if (typeof x === "string") return evalExpr(x, t);
  return 0;
}

// -------------------- keyframes parsing --------------------

function parseKeyframes(value) {
  if (Array.isArray(value)) {
    return [{ t: 0, v: value }, { t: 1, v: value }];
  }

  if (value && typeof value === "object") {
    const frames = [];
    for (const [k, raw] of Object.entries(value)) {
      const t = Number(k);
      if (!Number.isFinite(t)) continue;

      if (Array.isArray(raw)) {
        frames.push({ t, v: raw });
      } else if (raw && typeof raw === "object") {
        const v = raw.post ?? raw.pre;
        if (Array.isArray(v)) frames.push({ t, v });
      }
    }
    frames.sort((a, b) => a.t - b.t);
    return frames;
  }

  return [];
}

// -------------------- ROTATION => QUATERNION --------------------

function buildQuaternionTrack(targetName, rotationValue, duration, fps) {
  const frames = parseKeyframes(rotationValue);
  if (!frames.length) return null;

  const times = [];
  const values = [];

  const euler = new THREE.Euler(0, 0, 0, "XYZ");
  const quat = new THREE.Quaternion();

  for (const f of frames) {
    const t = f.t;

    // Bedrock -> Three: rotations flip X/Y (keep Z)
    const rx = deg2rad(-toNumberMaybe(f.v?.[0], t));
    const ry = deg2rad(-toNumberMaybe(f.v?.[1], t));
    const rz = deg2rad(toNumberMaybe(f.v?.[2], t));

    euler.set(rx, ry, rz, "XYZ");
    quat.setFromEuler(euler);

    times.push(t);
    values.push(quat.x, quat.y, quat.z, quat.w);
  }

  return new THREE.QuaternionKeyframeTrack(
    `${targetName}.quaternion`,
    times,
    values
  );
}

// -------------------- VECTOR TRACK (position / scale) --------------------

function buildVectorTrack(targetName, kind, value, duration, fps) {
  const frames = parseKeyframes(value);
  if (!frames.length) return null;

  const times = [];
  const values = [];

  for (const f of frames) {
    const t = f.t;

    const x = toNumberMaybe(f.v?.[0], t);
    const y = toNumberMaybe(f.v?.[1], t);
    const z = toNumberMaybe(f.v?.[2], t);

    times.push(t);

    if (kind === "position") values.push(x, y, -z);
    else values.push(x, y, z); // scale
  }

  return new THREE.VectorKeyframeTrack(
    `${targetName}.${kind}`,
    times,
    values
  );
}

// -------------------- MAIN CONVERTER --------------------

export function bedrockAnimationsToClips(animJson, boneMap, opts = {}) {
  const fps = opts.fps ?? 30;
  const animations = animJson?.animations ?? {};
  const clips = [];

  for (const [animName, animData] of Object.entries(animations)) {
    const bones = animData?.bones ?? {};
    const duration = animData?.animation_length ?? 1.0;

    const tracks = [];

    for (const [boneName, boneAnim] of Object.entries(bones)) {
      if (!boneMap.has(boneName)) continue;

      if (boneAnim.rotation) {
        const tr = buildQuaternionTrack(
          boneName,
          boneAnim.rotation,
          duration,
          fps
        );
        if (tr) tracks.push(tr);
      }

      if (boneAnim.position) {
        const tp = buildVectorTrack(
          boneName,
          "position",
          boneAnim.position,
          duration,
          fps
        );
        if (tp) tracks.push(tp);
      }

      if (boneAnim.scale) {
        const ts = buildVectorTrack(
          boneName,
          "scale",
          boneAnim.scale,
          duration,
          fps
        );
        if (ts) tracks.push(ts);
      }
    }

    if (tracks.length) {
      const clip = new THREE.AnimationClip(animName, duration, tracks);
      clip.userData = { loop: !!animData.loop };
      clips.push(clip);
    }
  }

  return clips;
}

// -------------------- PICKER --------------------

export function pickBestClip(clips) {
  if (!clips.length) return null;
  return clips[0]; // première animation du fichier
}
