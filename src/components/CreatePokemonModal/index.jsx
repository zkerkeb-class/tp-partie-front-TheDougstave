import { useState } from "react";

const TYPES = [
  "Normal","Fire","Water","Electric","Grass","Ice","Fighting","Poison",
  "Ground","Flying","Psychic","Bug","Rock","Ghost","Dragon","Dark","Steel","Fairy"
];

const API = "http://localhost:3000";

export default function CreatePokemonModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    id: "",
    english: "",
    french: "",
    japanese: "",
    chinese: "",
    type: [],
    hp: 1, atk: 1, def: 1, spAtk: 1, spDef: 1, speed: 1,
  });

  const [sprite, setSprite] = useState(null);
  const [model, setModel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  if (!open) return null;

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  // ✅ min 1 / max 2 types
  const toggleType = (t) => {
    setErr("");
    setForm((p) => {
      const has = p.type.includes(t);

      // enlever
      if (has) return { ...p, type: p.type.filter((x) => x !== t) };

      // ajouter (max 2)
      if (p.type.length >= 2) {
        setErr("Maximum 2 types par Pokémon.");
        return p;
      }
      return { ...p, type: [...p.type, t] };
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");

    // ✅ validations simples
    const idNum = Number(form.id);
    if (!Number.isFinite(idNum) || idNum <= 0) return setErr("ID invalide.");
    if (!form.english.trim()) return setErr("Le nom English est obligatoire.");
    if (form.type.length < 1) return setErr("Choisis au moins 1 type.");
    if (form.type.length > 2) return setErr("Maximum 2 types.");

    setSaving(true);

    try {
      const english = form.english.trim();
      const fd = new FormData();

      fd.set("id", String(idNum));
      fd.set("english", english);
      fd.set("french", form.french?.trim() || english);

      // ✅ si vide -> copie english (pour satisfaire le schema)
      fd.set("japanese", form.japanese?.trim() || english);
      fd.set("chinese", form.chinese?.trim() || english);

      fd.set("type", form.type.join(","));

      fd.set("hp", String(form.hp));
      fd.set("atk", String(form.atk));
      fd.set("def", String(form.def));
      fd.set("spAtk", String(form.spAtk));
      fd.set("spDef", String(form.spDef));
      fd.set("speed", String(form.speed));

      if (sprite) fd.append("sprite", sprite);
      if (model) fd.append("model", model);

      const res = await fetch(`${API}/api/pokemons/upload`, {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Erreur création");

      onCreated?.(data);
      onClose();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  };

  const selectedCount = form.type.length;

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.6)",
      display: "grid",
      placeItems: "center",
      zIndex: 9999
    }}>
      <form onSubmit={submit} style={{ background: "#222", padding: 16, borderRadius: 12, width: 520 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>Créer un Pokémon</h3>
          <button type="button" onClick={onClose}>✕</button>
        </div>

        {err && <p style={{ color: "salmon" }}>{err}</p>}

        <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
          <label>ID <input value={form.id} onChange={(e) => set("id", e.target.value)} type="number" /></label>
          <label>English <input value={form.english} onChange={(e) => set("english", e.target.value)} /></label>
          <label>French <input value={form.french} onChange={(e) => set("french", e.target.value)} /></label>

          {/* optionnel : tu peux les montrer ou pas */}
          <label>Japanese <input value={form.japanese} onChange={(e) => set("japanese", e.target.value)} placeholder="(optionnel)" /></label>
          <label>Chinese <input value={form.chinese} onChange={(e) => set("chinese", e.target.value)} placeholder="(optionnel)" /></label>

          <div>
            <div>Types (1 à 2)</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {TYPES.map((t) => {
                const checked = form.type.includes(t);
                const disabled = !checked && selectedCount >= 2; // ✅ bloque les autres
                return (
                  <label
                    key={t}
                    style={{
                      border: "1px solid #555",
                      padding: "4px 8px",
                      borderRadius: 999,
                      opacity: disabled ? 0.5 : 1,
                      cursor: disabled ? "not-allowed" : "pointer"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleType(t)}
                    />{" "}
                    {t}
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <label>HP <input type="number" min={1} max={255} value={form.hp} onChange={(e)=>set("hp", Math.min(255, Math.max(1, +e.target.value || 1)))} /></label>
            <label>ATK <input type="number" min={1} max={255} value={form.atk} onChange={(e)=>set("atk", Math.min(255, Math.max(1, +e.target.value || 1)))} /></label>
            <label>DEF <input type="number" min={1} max={255} value={form.def} onChange={(e)=>set("def", Math.min(255, Math.max(1, +e.target.value || 1)))} /></label>
            <label>SpAtk <input type="number" min={1} max={255} value={form.spAtk} onChange={(e)=>set("spAtk", Math.min(255, Math.max(1, +e.target.value || 1)))} /></label>
            <label>SpDef <input type="number" min={1} max={255} value={form.spDef} onChange={(e)=>set("spDef", Math.min(255, Math.max(1, +e.target.value || 1)))} /></label>
            <label>Speed <input type="number" min={1} max={255} value={form.speed} onChange={(e)=>set("speed", Math.min(255, Math.max(1, +e.target.value || 1)))} /></label>
          </div>


          <label>Sprite (.png) <input type="file" accept="image/png" onChange={(e) => setSprite(e.target.files?.[0] || null)} /></label>
          <label>Model (.glb) <input type="file" accept=".glb,model/gltf-binary" onChange={(e) => setModel(e.target.files?.[0] || null)} /></label>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
          <button type="button" onClick={onClose}>Annuler</button>
          <button disabled={saving} type="submit">{saving ? "..." : "Créer"}</button>
        </div>
      </form>
    </div>
  );
}
