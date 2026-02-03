import { useState, useEffect } from "react";
import ModelView from "../modelView";

const Secret = ( {id, name} ) => {
    //TODO: 
    //  -ajouter un try catch si on a pas le cobblemon pour eviter les erreurs
    //  -ajouter une verif car certains files prennent la value _male/_female apres le nom dans les fichiers
    //  -ajouter un wait genre ici pour eviter des call avec des values undefined (probablement un async a faire)


    // ------------ calculateur de gen
    const gen_tab_diff = [151, 100, 135, 107, 156, 72, 88, 96, 120]; //les nb de pokemons entre les gens
    var pokegen = 1;
    var id_gen_calc = id;
    while(id_gen_calc > gen_tab_diff[pokegen-1]){
        id_gen_calc -= gen_tab_diff[pokegen-1];
        pokegen= pokegen + 1;
    }
    // ---------------------------------------------

    // en gros padstart permet par rapport a la value passé en param de limiter la taille d'output (genre 247 fait 3 chars mais on en veut 4 donc on met un 0 devant, pour 1 on veut 3 zeros devant: 1 -> 0001, 247->0247)
    const formatId = (n) => String(n).padStart(4, "0");
    const formid = formatId(id);

    const base_url = "/gitlab/cable-mc/cobblemon-assets/-/raw/master/blockbench/pokemon/gen" + pokegen + "/" + formid + "_" + name + "/";
    //const bbmodel_url = toString(base_url)+ toString(name)+ ".bbmodel"; //inutile, on peu juste use le .geo.json (le bbmodel c'est pour blockbench donc osef car y'a les outils genre les groupes et ts les trucs d'edition)
    const texture_url = base_url+name+ ".png";
    const geo_url = `${base_url}${name}.geo.json`; //pour les infos des UVs et tous
    const geo_url_backup = `${base_url}${name}_male.geo.json`; // obligé car parfois les modeles sont diff entre male et femelle donc mini backup (possible d'optimiser)
    const animations_url =  `${base_url}${name}.animation.json`;
    
    
   
    //actuellement j'vais avoir des pb avec le json car vu que les geo.json c'est specialement pour minecraft/blockbench faut que je fasse un parser pour convertir des values json en triangles pour Three.js
    //(je pense pas que ce soit vraiment possible de convertir .bbmodel vers gltf car on fait cela frontend (ou alors consommera surement beaucoup))
    console.log(geo_url);
    
    

    if(name == undefined || pokegen == undefined || id == undefined){
        return <p>Chargement...</p>
    }


    // JE PEUX PAS FAIRE DE CONDITIONNELLE POUR UN USEEFFECT DONC PB. 
    //on va donc verifier et prendre celui avec resultat.ok

    const [useBackup, setUseBackup] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
    setLoading(true);

    fetch(geo_url) //vachement plus simple meme si c'est pas blindé mdrr
        .then(r => {
        if (r.ok) {
            setUseBackup(false);
        } else {
            setUseBackup(true);
        }
        })
        .catch(() => setUseBackup(true))
        .finally(() => setLoading(false));

    }, [geo_url, geo_url_backup]);
    const finalGeoUrl = useBackup ? geo_url_backup : geo_url;
    
    

    if (loading) {
        return <p>Chargement...</p>
    }

    return (
        <div>
            <ModelView geoUrl={finalGeoUrl} textureUrl={texture_url} animUrl={animations_url}/>
        </div>
    );
};

export default Secret;
