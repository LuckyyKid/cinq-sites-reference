// base3d.js : prépare une scène 3D réaliste, la même recette pour tous les sites.
// Ce qui donne le réalisme : 1) des reflets d'un vrai studio, 2) UNE lumière en haut à gauche,
// 3) des ombres portées sur le mur et sur le sol, 4) un rendu « film » (tons doux).
// Usage : const s = creerScene3d(canvas, { distance: 12 });  puis  s.demarrer(function (temps) { ... });

function creerScene3d(canvas, reglages) {
  reglages = reglages || {};
  const rendu = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  rendu.outputEncoding = THREE.sRGBEncoding;
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  rendu.toneMappingExposure = reglages.exposition || 1.0;   // RÉGLAGE : plus haut = plus clair
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  camera.position.set(0, reglages.hauteurCamera || 0, reglages.distance || 12);
  camera.lookAt(0, 0, 0);

  // 1. Les reflets : une petite salle de studio fournie par three.js. Le métal et l'émail la reflètent.
  const generateur = new THREE.PMREMGenerator(rendu);
  scene.environment = generateur.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

  // 2. La lumière principale, en haut à gauche, qui projette les ombres.
  const lumiere = new THREE.DirectionalLight(0xffffff, reglages.forceLumiere || 2.0);
  lumiere.position.set(-6, 8, 10);
  lumiere.castShadow = true;
  lumiere.shadow.mapSize.set(2048, 2048);
  lumiere.shadow.radius = 7;           // RÉGLAGE : douceur du bord de l'ombre
  lumiere.shadow.bias = -0.0004;
  const zone = reglages.zoneOmbre || 9; // la zone couverte par les ombres
  lumiere.shadow.camera.left = -zone; lumiere.shadow.camera.right = zone;
  lumiere.shadow.camera.top = zone; lumiere.shadow.camera.bottom = -zone;
  lumiere.shadow.camera.far = 60;
  scene.add(lumiere);

  // 3. Un mur et un sol invisibles : ils ne montrent QUE l'ombre, la couleur de la page reste visible derrière.
  const matiereOmbre = new THREE.ShadowMaterial({ opacity: reglages.forceOmbre || 0.34 });
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), matiereOmbre);
  mur.position.z = reglages.profondeurMur === undefined ? -1.2 : reglages.profondeurMur;
  mur.receiveShadow = true;
  scene.add(mur);
  if (reglages.hauteurSol !== undefined) {
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), matiereOmbre);
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = reglages.hauteurSol;
    sol.receiveShadow = true;
    scene.add(sol);
  }

  // La scène prend toujours la taille de son canevas.
  function ajusterTaille() {
    const largeur = canvas.clientWidth;
    const hauteur = canvas.clientHeight;
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    // Sur un écran en hauteur (téléphone), on recule la caméra pour que l'objet tienne en largeur.
    const recul = camera.aspect < 1 ? (reglages.reculTelephone || 2.0) : 1;
    camera.position.z = (reglages.distance || 12) * recul;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', ajusterTaille);
  ajusterTaille();

  // La souris, de -1 (gauche, bas) à 1 (droite, haut), pour que l'objet réagisse un peu.
  const souris = { x: 0, y: 0 };
  window.addEventListener('pointermove', function (evenement) {
    souris.x = (evenement.clientX / window.innerWidth) * 2 - 1;
    souris.y = -((evenement.clientY / window.innerHeight) * 2 - 1);
  });

  // La boucle : on appelle « chaqueImage » avec le temps écoulé en secondes, puis on dessine.
  function demarrer(chaqueImage) {
    const horloge = new THREE.Clock();
    function boucle() {
      // window.tempsImpose n'existe pas en temps normal : il sert à fabriquer des images une par une.
      chaqueImage(window.tempsImpose !== undefined ? window.tempsImpose : horloge.getElapsedTime());
      rendu.render(scene, camera);
      requestAnimationFrame(boucle);
    }
    boucle();
  }
  return { scene: scene, camera: camera, rendu: rendu, souris: souris, demarrer: demarrer };
}

// Fabrique une texture à partir d'un dessin fait sur un petit canevas 2D.
// « dessiner » reçoit le pinceau (ctx) et la taille du canevas.
function textureDessinee(taille, dessiner) {
  const toile = document.createElement('canvas');
  toile.width = taille;
  toile.height = taille;
  dessiner(toile.getContext('2d'), taille);
  const texture = new THREE.CanvasTexture(toile);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 8;
  return texture;
}

// Sème des petits traits ou des grains au hasard : c'est ce qui casse l'aspect trop lisse.
function semerDuGrain(ctx, taille, nombre, couleur, longueur) {
  ctx.strokeStyle = couleur;
  for (let i = 0; i < nombre; i++) {
    const x = Math.random() * taille;
    const y = Math.random() * taille;
    ctx.globalAlpha = Math.random() * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * longueur, y + (Math.random() - 0.5) * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Départ et arrivée en douceur, pour une valeur de 0 à 1.
function enDouceur(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

// Un mouvement qui dépasse un peu puis revient (rebond), pour une valeur de 0 à 1.
function rebond(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}
