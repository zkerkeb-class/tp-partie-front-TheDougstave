const Stats = ({ stats }) => {
  const size = 120;          // taille du radar
  const pad = 28;            // espace pour le texte autour
  const view = size + pad * 2;

  const c = view / 2;
  const r = size / 2 - 10;   // rayon du radar dans la zone utile
  const max = 255;
  const gamma = 3;

  const labels = ["HP", "ATK", "DEF", "SpA", "SpD", "SPD"];
  //const labels = ["", "", "", "", "", ""];

  const scale = (v) => {
    const x = Math.max(0, Math.min(1, v / max));
    return 1 - Math.pow(1 - x, gamma);
  };

  const ang = (i) => (Math.PI * 2 / 6) * i - Math.PI / 2;

  const hex = (k) =>
    [...Array(6)]
      .map((_, i) => {
        const a = ang(i);
        return `${c + Math.cos(a) * r * k},${c + Math.sin(a) * r * k}`;
      })
      .join(" ");

  const points = stats
    .map((v, i) => {
      const a = ang(i);
      const k = scale(v);
      return `${c + Math.cos(a) * r * k},${c + Math.sin(a) * r * k}`;
    })
    .join(" ");

  // placement texte propre : ancre selon le côté
  const textAnchorFor = (cos) => (cos > 0.35 ? "start" : cos < -0.35 ? "end" : "middle");
  const baselineFor = (sin) => (sin > 0.35 ? "hanging" : sin < -0.35 ? "alphabetic" : "middle");

  return (
    <svg
      width={view}
      height={view}
      viewBox={`0 0 ${view} ${view}`}
      style={{ overflow: "visible" }} // sécurité anti-crop
    >
      {[1, 2, 3].map((n) => (
        <polygon key={n} points={hex(n / 3)} fill="none" stroke="#ccc" />
      ))}

      <polygon points={points} fill="rgba(212,0,255,0.6)" stroke="rgba(255,0,255,1)" />

      {stats.map((v, i) => {
        const a = ang(i);
        const cos = Math.cos(a);
        const sin = Math.sin(a);

        // plus loin que le radar = pas de collision
        const labelR = r * 1.25;

        const x = c + cos * labelR;
        const y = c + sin * labelR;

        return (
          <text
            key={i}
            x={x}
            y={y}
            fontSize="10"
            fill="#000"
            textAnchor={textAnchorFor(cos)}
            dominantBaseline={baselineFor(sin)}
          >
            {labels[i]}
          </text>
        );
      })}
    </svg>
  );
};

export default Stats;
