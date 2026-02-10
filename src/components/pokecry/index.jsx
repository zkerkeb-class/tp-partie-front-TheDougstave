import { useRef } from "react";

const PokeCry = ({ name }) => {
  const audioRef = useRef(new Audio());

  const playCry = async () => {
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name.toLowerCase()}`);
      const data = await res.json();
      const url = data?.cries?.latest || data?.cries?.legacy;
      if (!url) return;

      audioRef.current.src = url;
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    } catch (e) {
      console.error("Cry error", e);
    }
  };

  return <button onClick={playCry}>Crier !</button>;
};

export default PokeCry;
