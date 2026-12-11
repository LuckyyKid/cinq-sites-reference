// scene.js de Voizard Rochon : un vrai sceau de cire rouge, avec ses deux rubans, qui tombe sur la page.
const canevas = document.getElementById('scene3d');
const s = creerScene3d(canevas, { distance: 14, exposition: 0.6, forceLumiere: 1.2, forceOmbre: 0.45, profondeurMur: -0.5, reculTelephone: 2.0 });

// Le relief du sceau : ce qui est blanc ressort, ce qui est noir est en creux.
const relief = textureDessinee(1024, function (ctx, taille) {
  const centre = taille / 2;
  ctx.fillStyle = '#6a6a6a';
  ctx.fillRect(0, 0, taille, taille);
  // Le dessus d'un cylindre affiche sa texture tournée d'un quart de tour : on dessine donc tourné dans l'autre sens.
  ctx.translate(centre, centre); ctx.rotate(-Math.PI / 2); ctx.translate(-centre, -centre);
  semerDuGrain(ctx, taille, 2500, '#8a8a8a', 30);          // la cire n'est jamais lisse
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(centre, centre, taille * 0.34, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(centre, centre, taille * 0.24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '400 250px Georgia, serif';
  ctx.fillText('VR', centre, centre + 50);
  ctx.font = '400 78px Georgia, serif';
  ctx.fillText('1950', centre, centre + 150);
});
relief.encoding = THREE.LinearEncoding;

// La pastille de cire : un disque épais dont on déforme le bord, comme de la cire écrasée.
const forme = new THREE.CylinderGeometry(1.9, 2.05, 0.42, 140, 6);
const points = forme.attributes.position;
for (let i = 0; i < points.count; i++) {
  const x = points.getX(i);
  const z = points.getZ(i);
  const rayon = Math.sqrt(x * x + z * z);
  if (rayon > 1.2) {                                        // on ne touche qu'au bord
    const angle = Math.atan2(z, x);
    const bosse = 1 + 0.09 * Math.sin(angle * 5 + 1) + 0.06 * Math.sin(angle * 9 + 2.4) + 0.04 * Math.sin(angle * 13);
    points.setX(i, x * bosse);
    points.setZ(i, z * bosse);
  }
}
forme.computeVertexNormals();
const cire = new THREE.MeshPhysicalMaterial({ color: 0x7e1409, roughness: 0.5, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.35, envMapIntensity: 0.6 });
const cireDessus = new THREE.MeshPhysicalMaterial({ color: 0x7e1409, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.35, envMapIntensity: 0.6, bumpMap: relief, bumpScale: 0.11 });
// Les trois parties d'un cylindre dans three.js : le tour, le dessus, le dessous.
const pastille = new THREE.Mesh(forme, [cire, cireDessus, cire]);
pastille.rotation.x = Math.PI / 2;                          // le dessus du sceau regarde vers nous
pastille.castShadow = true;

// Les deux rubans de satin doré qui dépassent sous le sceau.
const satin = new THREE.MeshStandardMaterial({ color: 0xc79a3b, roughness: 0.38, metalness: 0.35, side: THREE.DoubleSide });
function fabriquerRuban(angle) {
  const ruban = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 4.4, 1, 12), satin);
  // On fait onduler le ruban : chaque rangée de points avance ou recule un peu.
  const p = ruban.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getY(i) * 1.6) * 0.12);
  ruban.geometry.computeVertexNormals();
  ruban.position.set(Math.sin(angle) * 1.6, -2.3, -0.25);
  ruban.rotation.z = angle;
  ruban.castShadow = true;
  return ruban;
}

const rubans = [fabriquerRuban(-0.28), fabriquerRuban(0.3)];
const sceau = new THREE.Group();
sceau.add(rubans[0], rubans[1], pastille);
// RÉGLAGE : la place du sceau dans le haut de page (x vers la droite, y vers le haut).
sceau.position.set(4.6, -0.4, 0);
// Sur téléphone, le sceau se place sous le mot, vers la droite.
if (s.camera.aspect < 1) sceau.position.set(2.4, -2.6, 0);
s.scene.add(sceau);

// RÉGLAGES : le sceau tombe après que la signature s'est tracée, puis retamponne de temps en temps.
const DEPART = 2.6;           // secondes avant la première chute
const ENTRE_COUPS = 6;        // secondes entre deux coups de tampon
const DUREE_COUP = 1.3;       // durée d'un coup

s.demarrer(function (temps) {
  // 1. La première chute : il arrive gros et finit à sa taille.
  const chute = rebond((temps - DEPART) / 0.7);
  let taille = temps < DEPART ? 0.0001 : 1.6 - 0.95 * chute;
  let tourne = -0.22 + (1 - chute) * 0.8;

  // 2. Le coup de tampon, en boucle : il se soulève doucement, puis retombe d'un coup avec un rebond.
  const depuis = temps - DEPART - 2;
  if (depuis > 0) {
    const coup = Math.min(1, (depuis % ENTRE_COUPS) / DUREE_COUP);
    const leve = coup < 0.6 ? enDouceur(coup / 0.6) : 1 - rebond((coup - 0.6) / 0.4);
    taille = 0.65 * (1 + leve * 0.22);
    tourne = -0.22 + leve * 0.18;
    sceau.position.z = leve * 1.2;                 // il s'approche de nous en se soulevant
  }
  sceau.scale.setScalar(taille);
  sceau.rotation.z = tourne;

  // 3. Les rubans ondulent comme du tissu : on déplace chaque rangée de points selon le temps.
  rubans.forEach(function (ruban, numero) {
    const p = ruban.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bas = (2.2 - p.getY(i)) / 4.4;         // 0 en haut du ruban (fixé), 1 en bas (libre)
      p.setZ(i, Math.sin(p.getY(i) * 1.6 + temps * 1.8 + numero) * 0.22 * bas);
    }
    p.needsUpdate = true;
    ruban.geometry.computeVertexNormals();
  });

  // 4. Il penche légèrement avec la souris : la lumière glisse sur la cire.
  sceau.rotation.y += (s.souris.x * 0.35 - sceau.rotation.y) * 0.06;
  sceau.rotation.x += (-s.souris.y * 0.25 - sceau.rotation.x) * 0.06;
});
