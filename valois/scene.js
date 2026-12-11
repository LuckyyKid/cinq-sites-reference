// scene.js de Valois : trois vraies boîtes de carton qui tombent l'une sur l'autre.
const canevas = document.getElementById('scene3d');
const s = creerScene3d(canevas, { distance: 19, hauteurCamera: 1.2, exposition: 0.62, forceLumiere: 1.25, forceOmbre: 0.5, hauteurSol: -2.6, profondeurMur: -4, reculTelephone: 1.9 });

// Le carton : une couleur brune, des fibres, des taches, puis ce qui est imprimé dessus.
function fabriquerCarton(imprimer) {
  return textureDessinee(1024, function (ctx, taille) {
    ctx.fillStyle = '#b5803f';
    ctx.fillRect(0, 0, taille, taille);
    semerDuGrain(ctx, taille, 2600, '#a97a3c', 26);     // les fibres du carton
    semerDuGrain(ctx, taille, 1400, '#cfa268', 18);
    for (let y = 0; y < taille; y += 9) {               // les cannelures, à peine visibles
      ctx.fillStyle = 'rgba(90,55,20,0.05)';
      ctx.fillRect(0, y, taille, 3);
    }
    if (imprimer) imprimer(ctx, taille);
  });
}
// Le relief : le même genre de bruit, en gris, pour que la lumière accroche la surface.
const relief = textureDessinee(512, function (ctx, taille) {
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, taille, taille);
  semerDuGrain(ctx, taille, 4000, '#5a5a5a', 20);
  semerDuGrain(ctx, taille, 4000, '#a8a8a8', 20);
});
// La face avant : le ruban adhésif, le nom en orange, deux flèches « ce côté en haut ».
function faceAvant(ctx, taille) {
  ctx.fillStyle = 'rgba(196,150,90,0.9)';
  ctx.fillRect(taille * 0.44, 0, taille * 0.12, taille);
  ctx.fillStyle = '#c2410c';
  ctx.font = 'italic 900 150px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VALOIS', taille / 2, taille * 0.62);
  ctx.font = '700 44px sans-serif';
  ctx.fillStyle = '#3a2a16';
  ctx.fillText('DEPUIS 1926', taille / 2, taille * 0.74);
}
function faceDessus(ctx, taille) {
  ctx.fillStyle = 'rgba(196,150,90,0.9)';
  ctx.fillRect(0, taille * 0.44, taille, taille * 0.12);
  ctx.fillStyle = 'rgba(60,40,15,0.5)';
  ctx.fillRect(0, taille * 0.497, taille, 5);             // la fente entre les deux rabats
}

// Les trois matières sont fabriquées une seule fois, puis partagées par les trois boîtes.
const unie = new THREE.MeshStandardMaterial({ map: fabriquerCarton(), bumpMap: relief, bumpScale: 0.012, roughness: 0.92, metalness: 0 });
const avant = new THREE.MeshStandardMaterial({ map: fabriquerCarton(faceAvant), bumpMap: relief, bumpScale: 0.012, roughness: 0.92 });
const dessus = new THREE.MeshStandardMaterial({ map: fabriquerCarton(faceDessus), bumpMap: relief, bumpScale: 0.012, roughness: 0.92 });
function fabriquerBoite(largeur, hauteur, profondeur) {
  // L'ordre des six faces d'une boîte dans three.js : droite, gauche, dessus, dessous, avant, arrière.
  const boite = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, profondeur), [unie, unie, dessus, unie, avant, unie]);
  boite.castShadow = true;
  boite.receiveShadow = true;
  return boite;
}

// RÉGLAGE : taille de chaque boîte (largeur, hauteur, profondeur), son angle et son décalage.
const PLANS = [
  { taille: [4.2, 2.3, 3.0], angle: 0.22, x: 0.0 },
  { taille: [3.2, 1.9, 2.6], angle: -0.30, x: -0.25 },
  { taille: [2.2, 1.6, 2.0], angle: 0.42, x: 0.35 },
];
const pile = new THREE.Group();
s.scene.add(pile);
let hauteur = -2.6;                                       // le sol
const boites = PLANS.map(function (plan) {
  const boite = fabriquerBoite(plan.taille[0], plan.taille[1], plan.taille[2]);
  const repos = hauteur + plan.taille[1] / 2;             // la hauteur où la boîte se pose
  hauteur += plan.taille[1];
  boite.position.x = plan.x;
  boite.rotation.y = plan.angle;
  pile.add(boite);
  return { boite: boite, repos: repos };
});

// RÉGLAGES du petit saut de la pile, qui revient en boucle une fois les boîtes posées.
const PREMIER_SAUT = 3.2;     // secondes avant le premier saut
const ENTRE_SAUTS = 5.5;      // secondes entre deux sauts
const DUREE_SAUT = 1.25;      // durée d'un saut
const HAUTEUR_SAUT = 0.55;    // hauteur gagnée par étage : la boîte du haut monte le plus

s.demarrer(function (temps) {
  // 1. Où en est-on dans le saut ? 0 = au repos, de 0 à 1 = en train de sauter.
  let saut = 0;
  let numeroSaut = 0;
  if (temps > PREMIER_SAUT) {
    numeroSaut = Math.floor((temps - PREMIER_SAUT) / ENTRE_SAUTS);
    saut = Math.min(1, ((temps - PREMIER_SAUT) % ENTRE_SAUTS) / DUREE_SAUT);
  }
  // Le saut en trois temps : on s'écrase un peu (élan), on monte et on redescend, on s'écrase à l'arrivée.
  const elan = saut > 0 && saut < 0.18 ? Math.sin((saut / 0.18) * Math.PI) : 0;
  const vol = saut > 0.18 && saut < 0.82 ? Math.sin(((saut - 0.18) / 0.64) * Math.PI) : 0;
  const arrivee = saut >= 0.82 && saut < 1 ? Math.sin(((saut - 0.82) / 0.18) * Math.PI) : 0;

  boites.forEach(function (b, numero) {
    // La chute du début : chaque boîte tombe de haut, l'une après l'autre.
    const chute = Math.min(1, Math.max(0, (temps - 0.2 - numero * 0.45) / 0.55));
    const pose = chute * chute;
    const ecrase = chute >= 1 ? Math.max(0, 1 - (temps - 0.75 - numero * 0.45) * 6) : 0;
    // Le saut : plus la boîte est haute dans la pile, plus elle monte. Elles ne se traversent donc jamais.
    b.boite.position.y = b.repos + (1 - pose) * 12 + vol * HAUTEUR_SAUT * (numero + 1);
    b.boite.scale.y = 1 - ecrase * 0.06 - (elan + arrivee) * 0.05;
    // La boîte du haut fait un quart de tour à chaque saut.
    if (numero === boites.length - 1) {
      b.boite.rotation.y = PLANS[numero].angle + (numeroSaut + enDouceur((saut - 0.18) / 0.64)) * (Math.PI / 2) * (temps > PREMIER_SAUT ? 1 : 0);
    }
  });
  // La pile tourne un peu avec la souris, et se balance très légèrement toute seule.
  const cible = s.souris.x * 0.5 + Math.sin(temps * 0.6) * 0.06;
  pile.rotation.y += (cible - pile.rotation.y) * 0.05;
});
