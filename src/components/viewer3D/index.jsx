import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const BACKEND = "http://localhost:3000";

const Viewer3d = ({ pokemon }) => {
  const mountRef = useRef(null);
  const rafRef = useRef(null);

  const [glbUrl, setGlbUrl] = useState(null);
  const [status, setStatus] = useState("⏳ Modèle 3D indisponible");

  const [clipNames, setClipNames] = useState([]);
  const [selectedClip, setSelectedClip] = useState("");

  // 1) URL du GLB
  useEffect(() => {
    if (!pokemon?.name) return;

    const url = `${BACKEND}/glb/${pokemon.name.toLowerCase()}.glb`;
    fetch(url, { method: "HEAD" })
      .then((res) => setGlbUrl(res.ok ? url : null))
      .catch(() => setGlbUrl(null));
  }, [pokemon]);

  // 2) Three.js + animations
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !glbUrl) return;

    setStatus("⏳ Chargement du modèle...");
    setClipNames([]);
    setSelectedClip("");

    // Scene / Camera / Renderer
    const scene = new THREE.Scene();

    const width = container.clientWidth || 260;
    const height = container.clientHeight || 180;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 2.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 1.0);
    dir.position.set(2, 3, 2);
    scene.add(dir);

    // Animations
    const clock = new THREE.Clock();
    let mixer = null;
    let currentAction = null;
    let model = null;

    const playClipByName = (name, clips) => {
      if (!mixer) return;
      const clip = clips.find((c) => c.name === name);
      if (!clip) return;

      const nextAction = mixer.clipAction(clip);
      nextAction.reset().play();

      if (currentAction && currentAction !== nextAction) {
        // transition douce
        currentAction.crossFadeTo(nextAction, 0.25, false);
      }
      currentAction = nextAction;
    };

    // Loader
    const loader = new GLTFLoader();
    loader.load(
      glbUrl,
      (gltf) => {
        model = gltf.scene;
        scene.add(model);

        // centrer / cadrer
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        model.position.sub(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        camera.position.set(0, maxDim * 0.6, maxDim * 1.8);
        camera.lookAt(0, 0, 0);

        // animations
        const clips = gltf.animations || [];
        setClipNames(clips.map((c) => c.name));

        if (clips.length > 0) {
          mixer = new THREE.AnimationMixer(model);

          // jouer la première par défaut
          setSelectedClip(clips[0].name);
          playClipByName(clips[0].name, clips);
          setStatus("✅ Modèle chargé (animations dispo)");
        } else {
          setStatus("✅ Modèle chargé (aucune animation)");
        }

        // stocker clips en closure
        model.userData.__clips = clips;
      },
      undefined,
      () => setStatus("❌ Erreur de chargement du modèle")
    );

    // Loop
    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      if (mixer) mixer.update(dt);

      // option: rotation si pas d'anim
      if (model) model.rotation.y += dt * 0.6; //rotation du modele
      

      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const onResize = () => {
      const w = container.clientWidth || 260;
      const h = container.clientHeight || 180;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Exposer une fonction pour changer de clip via state
    const handleSelectedClipChange = (name) => {
      if (!model?.userData?.__clips) return;
      if (!mixer) return;
      playClipByName(name, model.userData.__clips);
    };

    // on écoute selectedClip (mais on ne peut pas mettre un useEffect interne),
    // donc on met une propriété sur container pour appeler depuis l’autre effect.
    container.__setClip = handleSelectedClipChange;

    // Cleanup
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      container.__setClip = null;
    };
  }, [glbUrl]);

  // 3) Quand l’utilisateur change le dropdown -> jouer l’animation
  useEffect(() => {
    const container = mountRef.current;
    if (!container?.__setClip) return;
    if (!selectedClip) return;
    container.__setClip(selectedClip);
  }, [selectedClip]);

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 12, marginBottom: 6 }}>{status}</div>

      {clipNames.length > 0 && (
        <select
          value={selectedClip}
          onChange={(e) => setSelectedClip(e.target.value)}
          style={{ marginBottom: 8, width: "100%" }}
        >
          {clipNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      )}

      <div
        ref={mountRef}
        style={{
          width: 600,
          height: 600,
          borderRadius: 8,
          border: "1px solid #ddd",
          overflow: "hidden",
        }}
      />
    </div>
  );
};

export default Viewer3d;
