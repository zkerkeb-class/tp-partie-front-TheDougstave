import { useState } from "react";
import "./pokeCard.css";
import Viewer3d from "../viewer3D";
import Stats from "../stats";
import PokeCry from "../pokecry";

const PokeCard = ({ pokemon, onOpen }) => {
  if (!pokemon?.id) return <div>Chargement...</div>;

  const [show3D, setShow3D] = useState(false);

  const name = pokemon?.name?.french || "Unknown";
  const types = pokemon?.type || [];
  const typeClass = (types[0] || "normal").toLowerCase();

  const img = pokemon.spriteUrl || pokemon.image;
  const base = pokemon.base || {};

  const statsArray = [
    base.HP,
    base.Attack,
    base.Defense,
    base.SpecialAttack,
    base.SpecialDefense,
    base.Speed,
  ].map((v) => v ?? 0);

  // ✅ Empêche le clic sur ces éléments d'ouvrir la fiche
  const stop = (e) => e.stopPropagation();

  return (
    <div className="border" onClick={() => onOpen?.(pokemon)}>
      <div
        id="card"
        className={typeClass}
        style={{
          backgroundImage: `url(http://localhost:3000/bg/${(types[0] || "normal").toLowerCase()}.jpg)`,
        }}
      >
        <div className="name-container">
          <p className="name badge">{name}</p>
        </div>

        {/* IMAGE ou 3D (stopPropagation pour que cliquer dedans n'ouvre pas le modal) */}
        <div className="image-container" onClick={stop}>
          {!show3D ? (
            <img src={img} alt={name} />
          ) : (
            <Viewer3d pokemon={pokemon} />
          )}
        </div>

        <div className="cardBottom" onClick={stop}>
          <div className="stats-container">
            <Stats stats={statsArray} />
          </div>

          <div className="rightActions">
            <button
              className="show3d"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShow3D((v) => !v);
              }}
            >
              {show3D ? "Voir image" : "Voir modèle 3D"}
            </button>

            <div className="cry-container" onClick={stop}>
              <PokeCry name={pokemon.name.english} />
            </div>
          </div>
        </div>

        <div className="pokeId-container">
          <p className="pokeId badge">{pokemon.id} / 151</p>
        </div>
      </div>
    </div>
  );
};

export default PokeCard;
