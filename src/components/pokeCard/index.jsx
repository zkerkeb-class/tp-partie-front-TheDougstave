import "./pokeCard.css"
import { useEffect,useState } from "react";
import Viewer3d from "../viewer3D";


const PokeCard = ({ pokemon }) => {
    const [pokeState, setPokeState] = useState({});

    useEffect   (() => {
        fetch(pokemon.url)
            .then((response) => response.json())
            .then((data) => {
                setPokeState(data);
                console.log("Détails du Pokémon reçus:", data);
            })
            .catch((error) => {
                console.error("Erreur lors de la récupération des détails du Pokémon:", error);
            });
    }, [pokemon])



    if (!pokeState.id){
         return (<div></div>);
    }
    const pokemonImage = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/"+ pokeState.id +".png";
    const type = pokeState?.types?.[0]?.type?.name ?? "normal";


    return (
        <div className="border">
            <div className={type} id="card">
                <img src={pokemonImage}/>
                <p className="name">{pokeState.name}</p>
                <p className="pokeId">{pokeState.id}/151</p>
                <p>{pokeState?.stats?.[0]?.base_stat}</p>
                <p>{pokeState?.stats?.[1]?.base_stat}</p>
                <p>{pokeState?.stats?.[2]?.base_stat}</p>
                <p>{pokeState?.stats?.[3]?.base_stat}</p>
                <p>{pokeState?.stats?.[4]?.base_stat}</p>
                <p>{pokeState?.stats?.[5]?.base_stat}</p>
                <Viewer3d pokemon={pokemon}></Viewer3d>
            </div>
        </div>
        
    );
}

export default PokeCard;