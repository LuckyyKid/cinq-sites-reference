// scene.js de MKCLM : un vrai mur de carreaux émaillés. Les carreaux se retournent en vague,
// et l'émail reflète la lumière du studio pendant qu'ils tournent.
const canevas = document.getElementById('scene3d');
const s = creerScene3d(canevas, { distance: 14, exposition: 0.7, forceLumiere: 0.9, forceOmbre: 0.5, profondeurMur: -0.35, reculTelephone: 1 });

// RÉGLAGES : nombre de rangées visibles, largeur du joint, couleurs des carreaux.
const RANGEES = 6;
const JOINT = 0.07;
const COULEURS = [0x1f7fd0, 0x1f7fd0, 0x8cc4ee, 0x0c2540, 0xd9c39a, 0x1f7fd0, 0x2a8ad8];

// On calcule la taille d'un carreau pour que RANGEES carreaux remplissent la hauteur de l'écran.
const hauteurVisible = 2 * Math.tan((28 / 2) * Math.PI / 180) * 14;
const cote = hauteurVisible / (RANGEES - 1);   // une rangée de plus que nécessaire, pour couvrir les bords
const colonnes = Math.min(16, Math.ceil((canevas.clientWidth / canevas.clientHeight) * RANGEES) + 1);   // jamais plus de 16 colonnes

// Le fond des joints : un plan sombre juste derrière les carreaux.
const joints = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x12161a, roughness: 1 }));
joints.position.z = -0.3;
joints.receiveShadow = true;
s.scene.add(joints);

// L'émail : une couleur, très lisse, avec un vernis par-dessus. C'est le vernis qui fait le reflet.
const emails = COULEURS.map(function (couleur) {
  return new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.3, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.1, envMapIntensity: 0.4 });
});
const forme = new THREE.BoxGeometry(cote - JOINT, cote - JOINT, 0.16);
const carreaux = [];
for (let rangee = 0; rangee < RANGEES; rangee++) {
  for (let colonne = 0; colonne < colonnes; colonne++) {
    const email = emails[(colonne * 3 + rangee * 5 + colonne * rangee) % emails.length];
    const carreau = new THREE.Mesh(forme, email);
    carreau.position.x = (colonne - (colonnes - 1) / 2) * cote;
    carreau.position.y = (rangee - (RANGEES - 1) / 2) * cote;
    // Un vrai mur n'est jamais parfait : chaque carreau est posé un cheveu de travers.
    carreau.rotation.z = (Math.random() - 0.5) * 0.012;
    carreau.position.z = (Math.random() - 0.5) * 0.02;
    carreau.castShadow = true;
    carreau.receiveShadow = true;
    s.scene.add(carreau);
    carreaux.push({ maille: carreau, retard: (colonne + rangee) * 0.16 });
  }
}

// RÉGLAGE : durée d'un cycle complet de la vague, en secondes.
const CYCLE = 7;
s.demarrer(function (temps) {
  carreaux.forEach(function (c) {
    // Chaque carreau fait un tour complet pendant 1,2 seconde de son cycle, puis reste à plat.
    const moment = ((temps - c.retard) % CYCLE + CYCLE) % CYCLE;
    const part = Math.min(1, moment / 1.2);
    const doux = part * part * (3 - 2 * part);            // départ et arrivée en douceur
    c.maille.rotation.y = doux * Math.PI * 2;
  });
  // Le mur entier bouge à peine avec la souris : les reflets glissent sur l'émail.
  s.scene.rotation.y += (s.souris.x * 0.05 - s.scene.rotation.y) * 0.05;
  s.scene.rotation.x += (-s.souris.y * 0.03 - s.scene.rotation.x) * 0.05;
});
