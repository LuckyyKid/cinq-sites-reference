// scene.js d'Atelier Rouleau : trois vrais rouleaux d'acier usiné, qui tournent sur leur axe.
const canevas = document.getElementById('scene3d');
const s = creerScene3d(canevas, { distance: 15, exposition: 0.78, forceLumiere: 1.3, forceOmbre: 0.34, profondeurMur: -0.75, reculTelephone: 2.3 });

// La surface de l'acier tourné : des stries très fines autour du rouleau, et une marque de craie orange
// le long du rouleau. Sans cette marque, on ne verrait pas qu'un cylindre lisse tourne.
const stries = textureDessinee(512, function (ctx, taille) {
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(0, 0, taille, taille);
  for (let y = 0; y < taille; y++) {            // une ligne par pixel, plus ou moins claire
    const gris = 96 + Math.random() * 44;
    ctx.fillStyle = 'rgb(' + gris + ',' + gris + ',' + gris + ')';
    ctx.fillRect(0, y, taille, 1);
  }
});
const peau = textureDessinee(1024, function (ctx, taille) {
  ctx.fillStyle = '#b9c0c7';
  ctx.fillRect(0, 0, taille, taille);
  semerDuGrain(ctx, taille, 1400, '#8f98a1', 10);
  ctx.fillStyle = '#ea5b1c';                    // la marque de craie de l'atelier
  ctx.fillRect(taille * 0.10, 0, 14, taille);
  ctx.fillStyle = '#12283a';                    // un numéro de pièce frappé
  ctx.font = '700 34px sans-serif';
  ctx.save(); ctx.translate(taille * 0.55, taille * 0.5); ctx.rotate(-Math.PI / 2);
  ctx.fillText('AR 1967', -70, 0); ctx.restore();
});
const acier = new THREE.MeshStandardMaterial({ map: peau, roughnessMap: stries, color: 0xffffff, metalness: 1, roughness: 0.55 });
const acierSombre = new THREE.MeshStandardMaterial({ color: 0x8d969e, metalness: 1, roughness: 0.3 });

// Un rouleau = un gros cylindre, deux épaulements, deux bouts d'arbre.
function fabriquerRouleau(longueur, rayon) {
  const groupe = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(rayon, rayon, longueur, 96, 1), acier);
  groupe.add(corps);
  for (const cote of [-1, 1]) {
    const epaule = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 0.72, rayon * 0.72, 0.16, 64), acierSombre);
    epaule.position.y = cote * (longueur / 2 + 0.08);
    const arbre = new THREE.Mesh(new THREE.CylinderGeometry(rayon * 0.34, rayon * 0.34, 0.7, 48), acier);
    arbre.position.y = cote * (longueur / 2 + 0.5);
    groupe.add(epaule, arbre);
  }
  groupe.traverse(function (piece) { piece.castShadow = true; piece.receiveShadow = true; });
  groupe.rotation.z = Math.PI / 2;              // on couche le rouleau à l'horizontale
  return groupe;
}

// RÉGLAGE : longueur, rayon, hauteur, décalage et vitesse de chaque rouleau.
const PLANS = [
  { longueur: 5.6, rayon: 0.50, y: 1.45, x: 0.9, vitesse: 1.6 },
  { longueur: 8.0, rayon: 0.56, y: 0.10, x: -0.2, vitesse: 1.0 },
  { longueur: 4.4, rayon: 0.46, y: -1.20, x: -1.3, vitesse: 2.2 },
];
const pile = new THREE.Group();
pile.rotation.z = 0.12;                         // toute la pile penche un peu, comme le mot derrière
s.scene.add(pile);
const rouleaux = PLANS.map(function (plan) {
  const support = new THREE.Group();            // le support se déplace, le rouleau dedans tourne
  support.position.set(plan.x, plan.y, 0);
  const rouleau = fabriquerRouleau(plan.longueur, plan.rayon);
  support.add(rouleau);
  pile.add(support);
  return { support: support, rouleau: rouleau, plan: plan };
});

s.demarrer(function (temps) {
  rouleaux.forEach(function (r, numero) {
    // Arrivée : chaque rouleau roule depuis la gauche, l'un après l'autre.
    const arrivee = rebond((temps - numero * 0.18) / 1.1);
    // Une fois arrivé, il glisse doucement de gauche à droite, chacun à son rythme.
    const glisse = Math.sin(temps * 0.5 + numero * 2.1) * 0.45 * arrivee;
    r.support.position.x = r.plan.x - (1 - arrivee) * 16 + glisse;
    // Rotation sur son axe. Le défilement de la page l'accélère.
    r.rouleau.rotation.x = temps * r.plan.vitesse + window.scrollY * 0.004 * r.plan.vitesse;
  });
  // La pile suit doucement la souris.
  pile.rotation.y += (s.souris.x * 0.18 - pile.rotation.y) * 0.05;
  pile.rotation.x += (-s.souris.y * 0.10 - pile.rotation.x) * 0.05;
});
