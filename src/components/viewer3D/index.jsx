import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const BACKEND = "http://localhost:3000";

const Viewer3d = ({ pokemon, interactive = false, clipName, onClips }) => {
  const mountRef = useRef(null);
  const rafRef = useRef(null);

  const [glbUrl, setGlbUrl] = useState(null);

  // refs pour changer d’anim sans rerender
  const mixerRef = useRef(null);
  const clipsRef = useRef([]);
  const actionsRef = useRef(new Map());

  // 1) URL GLB (on utilise la route /:name.glb => slug côté backend)
  useEffect(() => {
    const name = pokemon?.name?.english;
    if (!name) return setGlbUrl(null);

    const url = pokemon?.modelUrl || `${BACKEND}/${name.toLowerCase()}.glb`;
    fetch(url, { method: "HEAD" })
      .then((res) => setGlbUrl(res.ok ? url : null))
      .catch(() => setGlbUrl(null));
  }, [pokemon]);

  // helper play (stable via refs)
  const playClip = (name) => {
    const mixer = mixerRef.current;
    const clips = clipsRef.current;
    if (!mixer || !clips?.length || !name) return false;

    const clip = clips.find((c) => c.name === name);
    if (!clip) return false;

    let action = actionsRef.current.get(clip.name);
    if (!action) {
      action = mixer.clipAction(clip);
      actionsRef.current.set(clip.name, action);
    }

    actionsRef.current.forEach((a) => a.stop());
    action.reset().play();
    return true;
  };

  // 2) Three.js (load + anim par défaut) + drag rotate + wheel zoom
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !glbUrl) return;

    // Nettoyage DOM propre (au cas où)
    while (container.firstChild) container.removeChild(container.firstChild);

    const scene = new THREE.Scene();
    const width = container.clientWidth || 260;
    const height = container.clientHeight || 180;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // meilleure gestion des gestes
    renderer.domElement.style.touchAction = "none";

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 1);
    dir.position.set(2, 3, 2);
    scene.add(dir);

    const clock = new THREE.Clock();
    let model = null;

    // reset refs
    mixerRef.current = null;
    clipsRef.current = [];
    actionsRef.current = new Map();
    onClips?.([]);

    // état caméra orbit
    let yaw = 0; // angle horizontal
    let radius = 2.0; // sera recalculé après cadrage
    let minR = 0.8;
    let maxR = 6.0;

    const applyOrbit = () => {
      // on garde un peu de hauteur relative
      const y = camera.position.y;
      camera.position.x = Math.sin(yaw) * radius;
      camera.position.z = Math.cos(yaw) * radius;
      camera.position.y = y;
      camera.lookAt(0, 0, 0);
    };

    const loader = new GLTFLoader();
    loader.load(
      glbUrl,
      (gltf) => {
        model = gltf.scene;
        scene.add(model);

        // cadrage / centrage
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        model.position.sub(center);
        model.rotation.y = THREE.MathUtils.degToRad(160);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;

        // position caméra initiale
        camera.position.set(0, maxDim * 0.2, maxDim * 1.3);
        camera.lookAt(0, 0, 0);

        // init zoom clamp
        radius = Math.sqrt(camera.position.x ** 2 + camera.position.z ** 2);
        minR = radius * 0.6;
        maxR = radius * 2.2;

        // animations
        const clips = gltf.animations || [];
        clipsRef.current = clips;
        onClips?.(clips.map((c) => c.name));

        if (clips.length) {
          mixerRef.current = new THREE.AnimationMixer(model);

          const pokeName = (pokemon?.name?.english || "").toLowerCase();
          const forced = `animation.${pokeName}.battle_idle`;
          const wanted = clipName || forced;

          const ok = playClip(wanted);
          if (!ok) playClip(clips[0].name);
        }
      },
      undefined,
      () => {
        // erreur chargement: on laisse juste vide
      }
    );

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      if (mixerRef.current) mixerRef.current.update(dt);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = container.clientWidth || 260;
      const h = container.clientHeight || 180;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // ---- Drag rotate (pointer)
    let dragging = false;
    let lastX = 0;

    const onDown = (e) => {
      if (!interactive) return;
      dragging = true;
      lastX = e.clientX;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const onUp = () => {
      dragging = false;
    };

    const onMove = (e) => {
      if (!interactive || !dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;

      yaw += dx * 0.01;
      applyOrbit();
    };

    // ---- Wheel zoom
    const onWheel = (e) => {
      if (!interactive) return;
      e.preventDefault();

      const delta = Math.sign(e.deltaY) * 0.15; // 0.08 si tu veux plus lent
      radius = THREE.MathUtils.clamp(radius * (1 + delta), minR, maxR);
      applyOrbit();
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      window.removeEventListener("resize", onResize);

      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("wheel", onWheel);

      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      // retirer canvas
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }

      renderer.dispose();
    };
  }, [glbUrl, pokemon, interactive]); // clipName pas ici

  // 3) si le parent change le clip → on le joue
  useEffect(() => {
    if (!clipName) return;
    playClip(clipName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clipName]);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height: "100%",
        borderRadius: 8,
        overflow: "hidden",
      }}
    />
  );
};

export default Viewer3d;
