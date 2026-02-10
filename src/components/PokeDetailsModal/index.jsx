import { useEffect, useMemo, useState } from "react";
import Viewer3d from "../viewer3D";
import Stats from "../stats";
import PokeCry from "../pokecry";

const API = "http://localhost:3000";
const MAX_STAT = 255;

const TYPES = [
  "Normal","Fire","Water","Electric","Grass","Ice","Fighting","Poison",
  "Ground","Flying","Psychic","Bug","Rock","Ghost","Dragon","Dark","Steel","Fairy"
];

const clamp255 = (v) => Math.min(255, Math.max(1, Number(v) || 1));

export default function PokeDetailsModal({ open, pokemon, onClose, onChanged, onDeleted }) {
  const [show3D, setShow3D] = useState(false);
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const [clips, setClips] = useState([]);
  const [selectedClip, setSelectedClip] = useState(""); // "" = Auto

  const base = pokemon?.base || {};
  const nameObj = pokemon?.name || {};
  const types = pokemon?.type || [];
  const bg = pokemon?.backgroundUrl || null;

  const [form, setForm] = useState(() => ({
    id: pokemon?.id ?? "",
    english: nameObj.english ?? "",
    french: nameObj.french ?? "",
    japanese: nameObj.japanese ?? "",
    chinese: nameObj.chinese ?? "",
    type: types.slice(0, 2),
    hp: base.HP ?? 1,
    atk: base.Attack ?? 1,
    def: base.Defense ?? 1,
    spAtk: base.SpecialAttack ?? 1,
    spDef: base.SpecialDefense ?? 1,
    speed: base.Speed ?? 1,
  }));

  // ✅ reset propre quand on ouvre / change de pokémon
  useEffect(() => {
    if (!open || !pokemon) return;

    setEdit(false);
    setErr("");
    setShow3D(false);
    setClips([]);
    setSelectedClip("");

    setForm({
      id: pokemon.id ?? "",
      english: pokemon?.name?.english ?? "",
      french: pokemon?.name?.french ?? "",
      japanese: pokemon?.name?.japanese ?? "",
      chinese: pokemon?.name?.chinese ?? "",
      type: (pokemon?.type || []).slice(0, 2),
      hp: pokemon?.base?.HP ?? 1,
      atk: pokemon?.base?.Attack ?? 1,
      def: pokemon?.base?.Defense ?? 1,
      spAtk: pokemon?.base?.SpecialAttack ?? 1,
      spDef: pokemon?.base?.SpecialDefense ?? 1,
      speed: pokemon?.base?.Speed ?? 1,
    });
  }, [open, pokemon]);

  const statsArray = useMemo(
    () => [base.HP, base.Attack, base.Defense, base.SpecialAttack, base.SpecialDefense, base.Speed].map((v) => v ?? 0),
    [base]
  );

  const statBars = useMemo(
    () => ([
      ["HP", base.HP],
      ["ATK", base.Attack],
      ["DEF", base.Defense],
      ["SpAtk", base.SpecialAttack],
      ["SpDef", base.SpecialDefense],
      ["Speed", base.Speed],
    ]),
    [base]
  );

  if (!open || !pokemon) return null;

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const toggleType = (t) => {
    setErr("");
    setForm((p) => {
      const has = p.type.includes(t);
      if (has) return { ...p, type: p.type.filter((x) => x !== t) };
      if (p.type.length >= 2) return p; // max 2
      return { ...p, type: [...p.type, t] };
    });
  };

  const save = async () => {
    setErr("");

    if (!form.english.trim()) return setErr("English obligatoire");
    if (!form.type.length) return setErr("Au moins 1 type");
    if (form.type.length > 2) return setErr("Max 2 types");

    setSaving(true);
    try {
      const payload = {
        name: {
          english: form.english.trim(),
          french: (form.french || form.english).trim(),
          japanese: (form.japanese || form.english).trim(),
          chinese: (form.chinese || form.english).trim(),
        },
        type: form.type,
        base: {
          HP: clamp255(form.hp),
          Attack: clamp255(form.atk),
          Defense: clamp255(form.def),
          SpecialAttack: clamp255(form.spAtk),
          SpecialDefense: clamp255(form.spDef),
          Speed: clamp255(form.speed),
        },
      };

      const res = await fetch(`${API}/api/pokemons/${pokemon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Erreur update");

      onChanged?.(data);
      setEdit(false);
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!window.confirm(`Supprimer ${pokemon?.name?.english} ?`)) return;
    setSaving(true);
    setErr("");
    try {
      const res = await fetch(`${API}/api/pokemons/${pokemon.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Erreur delete");
      onDeleted?.(pokemon.id);
      onClose();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  const onClips = (names = []) => {
    setClips(names);

    // si la sélection n'existe plus, on repasse en Auto
    setSelectedClip((prev) => (prev && names.includes(prev) ? prev : ""));
  };

  return (
    <div
      onMouseDown={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.65)",
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
        padding: 16,
      }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: "min(980px, 100%)",
          maxHeight: "92vh",
          overflow: "auto",
          borderRadius: 12,
          padding: 16,
          background: "#1f1f1f",
          border: "1px solid rgba(255,255,255,.12)",
          backgroundImage: bg ? `url(${bg})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "relative",
        }}
      >
        {/* blur overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backdropFilter: "blur(14px)",
            background: "rgba(0,0,0,.55)",
            borderRadius: 12,
          }}
        />
        <div style={{ position: "relative" }}>
          {/* header */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>
                {pokemon?.name?.french} <span style={{ opacity: 0.7 }}>#{pokemon.id}</span>
              </div>
              <div style={{ opacity: 0.8 }}>{(pokemon.type || []).join(" / ")}</div>
            </div>

            {/* ✅ actions à droite + dropdown juste à gauche du bouton Image/3D */}
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginLeft: "auto" }}>
              {show3D && clips.length > 0 && (
                <select
                  value={selectedClip}
                  onChange={(e) => setSelectedClip(e.target.value)}
                  style={{
                    height: 34,
                    padding: "0 10px",
                    borderRadius: 8,
                    maxWidth: 360,
                  }}
                >
                  <option value="">(Auto / battle_idle)</option>
                  {clips.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  setShow3D((v) => !v);
                  // option: reset dropdown quand on quitte le mode 3D
                  // setSelectedClip("");
                }}
              >
                {show3D ? "Image" : "3D"}
              </button>

              <button type="button" onClick={() => setEdit((v) => !v)}>
                {edit ? "Annuler" : "Modifier"}
              </button>

              <button type="button" onClick={del} disabled={saving}>
                Supprimer
              </button>

              <button type="button" onClick={onClose}>✕</button>
            </div>
          </div>

          {err && <p style={{ color: "salmon", marginTop: 10 }}>{err}</p>}

          {/* content */}
          <div style={{ display: "grid", gridTemplateColumns: "420px 1fr", gap: 16, marginTop: 16 }}>
            {/* left: image / 3d */}
            <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,.12)", background: "rgba(0,0,0,.35)" }}>
              <div style={{ width: "100%", aspectRatio: "1 / 1", display: "grid", placeItems: "center" }}>
                {!show3D ? (
                  <img
                    src={pokemon.spriteUrl || pokemon.image}
                    alt={pokemon.name.english}
                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  />
                ) : (
                  <div style={{ width: "100%", height: "100%" }}>
                    <Viewer3d
                      pokemon={pokemon}
                      interactive
                      clipName={selectedClip || undefined}
                      onClips={onClips}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* right: stats */}
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                <Stats stats={statsArray} />

                <div style={{ flex: 1, minWidth: 260 }}>
                  {statBars.map(([label, value]) => {
                    const v = Number(value || 0);
                    const pct = Math.max(0, Math.min(1, v / MAX_STAT)) * 100;
                    return (
                      <div key={label} style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, opacity: 0.9 }}>
                          <span>{label}</span><b>{v}</b>
                        </div>
                        <div style={{ height: 10, borderRadius: 999, background: "rgba(255,255,255,.15)", overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", background: "rgba(255,255,255,.75)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* cry */}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ opacity: 0.85 }}>Cri :</div>
                <PokeCry name={pokemon.name.english} />
              </div>

              {/* edit form */}
              {edit && (
                <div style={{ marginTop: 8, padding: 12, borderRadius: 12, background: "rgba(0,0,0,.35)", border: "1px solid rgba(255,255,255,.12)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label>English <input value={form.english} onChange={(e) => set("english", e.target.value)} /></label>
                    <label>French <input value={form.french} onChange={(e) => set("french", e.target.value)} /></label>
                    <label>Japanese <input value={form.japanese} onChange={(e) => set("japanese", e.target.value)} /></label>
                    <label>Chinese <input value={form.chinese} onChange={(e) => set("chinese", e.target.value)} /></label>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <div>Types (1 à 2)</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                      {TYPES.map((t) => {
                        const checked = form.type.includes(t);
                        const disabled = !checked && form.type.length >= 2;
                        return (
                          <label
                            key={t}
                            style={{
                              border: "1px solid #555",
                              padding: "4px 8px",
                              borderRadius: 999,
                              opacity: disabled ? 0.5 : 1,
                            }}
                          >
                            <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggleType(t)} /> {t}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                    <label>HP <input type="number" min={1} max={255} value={form.hp} onChange={(e) => set("hp", clamp255(e.target.value))} /></label>
                    <label>ATK <input type="number" min={1} max={255} value={form.atk} onChange={(e) => set("atk", clamp255(e.target.value))} /></label>
                    <label>DEF <input type="number" min={1} max={255} value={form.def} onChange={(e) => set("def", clamp255(e.target.value))} /></label>
                    <label>SpAtk <input type="number" min={1} max={255} value={form.spAtk} onChange={(e) => set("spAtk", clamp255(e.target.value))} /></label>
                    <label>SpDef <input type="number" min={1} max={255} value={form.spDef} onChange={(e) => set("spDef", clamp255(e.target.value))} /></label>
                    <label>Speed <input type="number" min={1} max={255} value={form.speed} onChange={(e) => set("speed", clamp255(e.target.value))} /></label>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                    <button type="button" onClick={() => setEdit(false)} disabled={saving}>Annuler</button>
                    <button type="button" onClick={save} disabled={saving}>{saving ? "..." : "Sauvegarder"}</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
