import { useEffect, useState } from "react";

const BACKEND = "http://localhost:3000";

const Viewer3d = ({ pokemon }) => {
  const [glbUrl, setGlbUrl] = useState(null);

  useEffect(() => {
    if (!pokemon?.name) return;

    const url = `${BACKEND}/glb/${pokemon.name.toLowerCase()}.glb`;

    fetch(url, { method: "HEAD" })
      .then((res) => res.ok && setGlbUrl(url))
      .catch(() => {});
  }, [pokemon]);

  return (
    <div style={{ marginTop: 8 }}>
      {glbUrl ? "✅ Modèle 3D prêt" : "⏳ Modèle 3D indisponible"}
    </div>
  );
};

export default Viewer3d;
