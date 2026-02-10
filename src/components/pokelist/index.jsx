import { useEffect, useMemo, useState } from "react";
import PokeCard from "../pokeCard";
import "./pokelist.css";
import CreatePokemonModal from "../CreatePokemonModal";
import PokeDetailsModal from "../PokeDetailsModal";

const API = "http://localhost:3000";
const LIMIT = 20;

const TYPES = [
  "Normal","Fire","Water","Electric","Grass","Ice","Fighting","Poison",
  "Ground","Flying","Psychic","Bug","Rock","Ghost","Dragon","Dark","Steel","Fairy"
];

const STAT_BOUNDS = {
  hp:    { min: 1, max: 255, label: "HP" },
  atk:   { min: 1, max: 255, label: "ATK" },
  def:   { min: 1, max: 255, label: "DEF" },
  spAtk: { min: 1, max: 255, label: "SpAtk" },
  spDef: { min: 1, max: 255, label: "SpDef" },
  speed: { min: 1, max: 255, label: "Speed" },
};

const initRanges = () =>
  Object.fromEntries(Object.entries(STAT_BOUNDS).map(([k, b]) => [k, [b.min, b.max]]));

const PokeList = () => {
  const [pokemons, setPokemons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(null);

  const [name, setName] = useState("");
  const [typeAny, setTypeAny] = useState([]);
  const [ranges, setRanges] = useState(initRanges);

  const [showCreate, setShowCreate] = useState(false);
  const [openDetails, setOpenDetails] = useState(false);
  const [selected, setSelected] = useState(null);

  const [isSearching, setIsSearching] = useState(false);

  const statKeys = useMemo(() => Object.keys(STAT_BOUNDS), []);

  const toggleType = (t) =>
    setTypeAny((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const setRange = (key, which, value) => {
    setRanges((prev) => {
      const [minV, maxV] = prev[key];
      const v = Number(value);
      if (which === "min") return { ...prev, [key]: [Math.min(v, maxV), maxV] };
      return { ...prev, [key]: [minV, Math.max(v, minV)] };
    });
  };

  const buildUrl = (path, newOffset) => {
    const p = new URLSearchParams({ limit: String(LIMIT), offset: String(newOffset) });

    if (path === "/search") {
      p.set("sort", "id");
      p.set("order", "asc");
      if (name.trim()) p.set("name", name.trim());
      if (typeAny.length) p.set("typeAny", typeAny.join(","));

      for (const [k, [minV, maxV]] of Object.entries(ranges)) {
        const b = STAT_BOUNDS[k];
        if (minV !== b.min) p.set(`${k}Min`, String(minV));
        if (maxV !== b.max) p.set(`${k}Max`, String(maxV));
      }
    }

    return `${API}${path}?${p.toString()}`;
  };

  const fetchData = async (newOffset, searchMode) => {
    setLoading(true);
    try {
      const url = buildUrl(searchMode ? "/search" : "/api/pokemons", newOffset);
      const res = await fetch(url);
      const data = await res.json();
      setPokemons(data.results || []);
      setTotal(data.total ?? null);
    } catch (e) {
      console.error("Erreur fetch:", e);
      setPokemons([]);
      setTotal(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(0, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e) => {
    e.preventDefault();
    setIsSearching(true);
    setOffset(0);
    fetchData(0, true);
  };

  const reset = () => {
    setName("");
    setTypeAny([]);
    setRanges(initRanges());
    setIsSearching(false);
    setOffset(0);
    fetchData(0, false);
  };

  const prev = () => {
    const o = Math.max(0, offset - LIMIT);
    setOffset(o);
    fetchData(o, isSearching);
  };

  const next = () => {
    const o = offset + LIMIT;
    setOffset(o);
    fetchData(o, isSearching);
  };

  const disableNext = loading || (total != null && offset + LIMIT >= total);

  return (
    <div className="pokeList">
      <div className="headerRow">
        <h2>Liste des Pokémon</h2>
        <div className="pager">
          <button onClick={prev} disabled={offset === 0 || loading}>Prev</button>
          <button onClick={next} disabled={disableNext}>Next</button>
          <span className="pagerInfo">
            {total != null ? `${offset + 1}–${Math.min(offset + LIMIT, total)} / ${total}` : ""}
            {isSearching ? " (search)" : ""}
          </span>
        </div>
      </div>

      <form className="searchBox" onSubmit={submit}>
        <div className="row">
          <label>Nom</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="pika" />
        </div>

        <div className="typesBox">
          <div className="typesTitle">Types (au moins un)</div>
          <div className="typesGrid">
            {TYPES.map((t) => (
              <label key={t} className={`typeChip ${typeAny.includes(t) ? "active" : ""}`}>
                <input
                  type="checkbox"
                  checked={typeAny.includes(t)}
                  onChange={() => toggleType(t)}
                />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="statsFilters">
          {statKeys.map((k) => {
            const b = STAT_BOUNDS[k];
            const [minV, maxV] = ranges[k];
            return (
              <div key={k} className="statRow">
                <div className="statLabel">
                  {b.label}: <b>{minV}</b> → <b>{maxV}</b>
                </div>

                <div className="statSliders">
                  <input
                    type="range"
                    min={b.min}
                    max={b.max}
                    value={minV}
                    onChange={(e) => setRange(k, "min", e.target.value)}
                  />
                  <input
                    type="range"
                    min={b.min}
                    max={b.max}
                    value={maxV}
                    onChange={(e) => setRange(k, "max", e.target.value)}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="actions">
          <button type="submit" disabled={loading}>Rechercher</button>
          <button type="button" onClick={reset} disabled={loading}>Reset</button>

          <button
            type="button"
            className="addBtn"
            onClick={() => setShowCreate(true)}
          >
            + Ajouter
          </button>
        </div>
      </form>

      {loading && <p>Chargement...</p>}

      {!loading && (
        <div className="cardsFlex">
          {pokemons.map((p) => (
            <PokeCard
              key={p._id || p.id}
              pokemon={p}
              onOpen={(pkm) => {
                setSelected(pkm);
                setOpenDetails(true);
              }}
            />
          ))}
        </div>
      )}
      <CreatePokemonModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => fetchData(0, isSearching)}
      />
      <PokeDetailsModal
        open={openDetails}
        pokemon={selected}
        onClose={() => setOpenDetails(false)}
        onChanged={() => fetchData(offset, isSearching)}
        onDeleted={() => fetchData(0, isSearching)}
      />

    </div>
    
  );
};

export default PokeList;
