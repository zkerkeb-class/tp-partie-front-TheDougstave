import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildFromGeo } from "../modelParser";
import { bedrockAnimationsToClips, pickBestClip } from "../modelAnim";

export default function ModelView({ geoUrl, textureUrl, animUrl }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      mount.clientWidth / mount.clientHeight,
      0.001,
      5000
    );
    camera.position.set(0, 10, 200);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 1));
    const dir = new THREE.DirectionalLight(0xffffff, 1);
    dir.position.set(0, 0, 0);
    scene.add(dir);

    const root = new THREE.Group();
    scene.add(root);

    let disposed = false;
    let raf = 0;
    const clock = new THREE.Clock();
    let mixer = null;

    (async () => {
      const [geoJson, animJson, texture] = await Promise.all([
        fetch(geoUrl).then((r) => r.json()),
        animUrl ? fetch(animUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null),
        new Promise((resolve, reject) => {
          new THREE.TextureLoader().load(textureUrl, resolve, undefined, reject);
        }),
      ]);
      if (disposed) return;

      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;

      const { model, boneMap } = buildFromGeo(geoJson, texture);
      root.add(model);

      model.position.set(0, -20, 0);
      model.scale.set(2, 2, 2);

      // if (animJson) {
      //   const clips = bedrockAnimationsToClips(animJson, boneMap, { fps: 30 });

      //   if (clips.length > 0) {
      //       mixer = new THREE.AnimationMixer(model);
      //       const action = mixer.clipAction(clips[0]); // 🔥 première anim
      //       action.setLoop(THREE.LoopPingPong, Infinity);
      //       action.play();

      //       console.log("Animation jouée :", clips[0].name);
      //   }
      // }

    })().catch(console.error);

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      if (mixer) mixer.update(dt);
      root.rotation.y = 2.40;
      //root.rotation.y += 0.01;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement?.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [geoUrl, textureUrl, animUrl]);

  return <div ref={mountRef} style={{ width: "100%", height: 360 }} />;
}
