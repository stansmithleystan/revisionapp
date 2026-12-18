/**
 * Personnage humain en 3D (three.js), propre à chaque section : construction, pose animée et scène.
 * Partagé par la version mobile (Character3D.tsx, expo-gl) et la version web (Character3D.web.tsx).
 * Il est construit avec des formes simples (tête, cheveux, corps, bras, jambes, accessoires),
 * éclairé, et animé en boucle : il respire, tourne doucement sur lui-même et fait un geste
 * qui rappelle la section (pointer, écrire, saluer, danser…).
 */
import * as THREE from 'three';

export type CharacterKind = 'amf' | 'fr' | 've' | 'en' | 'es' | 'ln' | 'ja' | 'pl' | 'sw' | 'lr' | 'ko' | 'cr';

type Look = {
  skin: number;
  hair: number;
  /** Coiffure : courte, chignon ou bouclée. */
  hairStyle: 'short' | 'bun' | 'curly';
  top: number;
  pants: number;
  shoes: number;
  /** Chapeau : aucun, béret, casquette ou chapeau conique peul (tengaade). */
  hat?: { kind: 'beret' | 'cap' | 'tengaade' | 'headwrap' | 'fedora' | 'madras'; color: number };
};

const LOOKS: Record<CharacterKind, Look> = {
  // Conseillère financière en tailleur, cravate turquoise, mallette.
  amf: { skin: 0xf1c7a5, hair: 0x2b1d16, hairStyle: 'bun', top: 0x1f2a44, pants: 0x1f2a44, shoes: 0x111111 },
  // Écrivain au béret violet, avec un grand crayon.
  fr: {
    skin: 0xe8b894,
    hair: 0x5a3a22,
    hairStyle: 'short',
    top: 0xf2f3f7,
    pants: 0x2c3142,
    shoes: 0x3a2a1a,
    hat: { kind: 'beret', color: 0xa78bfa },
  },
  // Élu en costume avec une écharpe tricolore.
  ve: { skin: 0xd9a77f, hair: 0x9aa0a8, hairStyle: 'short', top: 0x232736, pants: 0x232736, shoes: 0x111111 },
  // Voyageur en sweat ambre et casquette.
  en: {
    skin: 0xf3cfb3,
    hair: 0xc98b3a,
    hairStyle: 'short',
    top: 0xffb547,
    pants: 0x2f4a7a,
    shoes: 0xf2f3f7,
    hat: { kind: 'cap', color: 0x2f4a7a },
  },
  // Danseuse en rouge piment.
  es: { skin: 0xd8a07a, hair: 0x1a1110, hairStyle: 'bun', top: 0xff6a4d, pants: 0x1a1110, shoes: 0x1a1110 },
  // Danseur en chemise colorée.
  ln: { skin: 0x7a4a2c, hair: 0x120c0a, hairStyle: 'curly', top: 0x5ab0ff, pants: 0xf2f3f7, shoes: 0x120c0a },
  // Yukata indigo à ceinture rouge, chignon, éventail.
  ja: { skin: 0xf3d2b5, hair: 0x15100e, hairStyle: 'bun', top: 0x2e3a8c, pants: 0x2e3a8c, shoes: 0xf2f3f7 },
  // Berger peul en grand boubou brodé, chapeau conique (tengaade) et bâton.
  pl: {
    skin: 0x6b4126,
    hair: 0x120c0a,
    hairStyle: 'short',
    top: 0x2f5f9e,
    pants: 0x2f5f9e,
    shoes: 0x6b3a1c,
    hat: { kind: 'tengaade', color: 0xd8b26a },
  },
  // Marchande de Goma en pagne imprimé et foulard, panier de bananes sur la tête.
  sw: {
    skin: 0x6e4228,
    hair: 0x120c0a,
    hairStyle: 'short',
    top: 0x7a9a1e,
    pants: 0x7a9a1e,
    shoes: 0x3a2a1a,
    hat: { kind: 'headwrap', color: 0xf2a65a },
  },
  // Sapeur de Bacongo (Brazzaville) : costume rose, chemise blanche, nœud papillon, chapeau et canne.
  lr: {
    skin: 0x6e4228,
    hair: 0x120c0a,
    hairStyle: 'short',
    top: 0xe8579a,
    pants: 0xe8579a,
    shoes: 0x120c0a,
    hat: { kind: 'fedora', color: 0x1b1d24 },
  },
  // Hanbok : veste (jeogori) rose à ruban rouge, longue jupe (chima) bleu nuit, chignon.
  ko: { skin: 0xf1cfb0, hair: 0x15100e, hairStyle: 'bun', top: 0xf4a6c4, pants: 0x27347a, shoes: 0xf2f3f7 },
  // Robe créole en madras (carreaux rouges, jaunes et verts) et coiffe madras nouée.
  cr: {
    skin: 0x7a4a2c,
    hair: 0x120c0a,
    hairStyle: 'short',
    top: 0xf5c400,
    pants: 0xd7263d,
    shoes: 0x3a2a1a,
    hat: { kind: 'madras', color: 0xd7263d },
  },
};

/** Les pièces animées du personnage. */
export type Rig = {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
};

// Éclairage maison : avec expo-gl, les matériaux éclairés de three.js (Standard, Phong, Lambert)
// ne s'affichent qu'à la première image puis disparaissent. Ce petit shader calcule lui-même une
// lumière principale, une lumière de contour et un éclairage ambiant ciel/sol, sans la matrice des
// normales de three.js. Le calcul se fait par sommet, pour rester léger.
const VERT = `
uniform vec3 uColor;
uniform float uShine;
varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelViewMatrix) * normal);
  vec3 v = normalize(-mv.xyz);
  vec3 key = normalize(vec3(0.45, 0.65, 0.6));
  vec3 rim = normalize(vec3(-0.7, 0.3, -0.5));
  float d = max(dot(n, key), 0.0);
  vec3 amb = mix(vec3(0.22, 0.22, 0.28), vec3(0.62, 0.64, 0.7), 0.5 + 0.5 * n.y);
  float spec = pow(max(dot(n, normalize(key + v)), 0.0), 8.0 + uShine * 40.0) * uShine * 0.5;
  float edge = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.35 + max(dot(n, rim), 0.0) * 0.15;
  vC = uColor * (amb + d * 0.75) + spec + edge * vec3(0.55, 0.8, 1.0);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec3 vC;
void main() {
  gl_FragColor = vec4(vC, 1.0);
}`;

const mat = (color: number, rough = 0.6) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace) },
      uShine: { value: 1 - rough },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });

function capsule(r: number, len: number, m: THREE.Material) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), m);
}

/** Construit un personnage : un groupe par membre, avec le pivot à l'articulation. */
export function build(kind: CharacterKind): Rig {
  const L = LOOKS[kind];
  const skin = mat(L.skin, 0.75);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Jambes (pivot à la hanche).
  const legs = [-0.17, 0.17].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, 0.95, 0);
    const leg = capsule(0.13, 0.62, mat(L.pants));
    leg.position.y = -0.42;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat(L.shoes, 0.4));
    shoe.scale.set(1, 0.6, 1.5);
    shoe.position.set(0, -0.86, 0.06);
    g.add(leg, shoe);
    body.add(g);
    return g;
  });

  // Buste.
  const torso = capsule(0.34, 0.5, mat(L.top));
  torso.position.y = 1.32;
  torso.scale.set(1, 1, 0.75);
  body.add(torso);

  // Détails de tenue selon la section.
  if (kind === 'amf' || kind === 've') {
    const shirt = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 3), mat(0xf2f3f7));
    shirt.rotation.x = Math.PI;
    shirt.position.set(0, 1.62, 0.24);
    body.add(shirt);
  }
  if (kind === 'amf') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.03), mat(0x2ec4b6, 0.4));
    tie.position.set(0, 1.46, 0.27);
    body.add(tie);
  }
  if (kind === 've') {
    // Écharpe tricolore portée en bandoulière.
    [0x2a5bd7, 0xf2f3f7, 0xe1000f].forEach((c, k) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.95, 0.04), mat(c, 0.5));
      band.position.set(-0.07 + k * 0.075, 1.33, 0.27);
      band.rotation.z = 0.62;
      body.add(band);
    });
  }
  if (kind === 'ln') {
    // Motifs de pagne sur la chemise.
    [0xffb547, 0xff5c8a, 0x3ddc97].forEach((c, k) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(c));
      dot.scale.z = 0.3;
      dot.position.set(-0.14 + k * 0.14, 1.3 + (k % 2) * 0.16, 0.26);
      body.add(dot);
    });
  }
  if (kind === 'es') {
    // Jupe à volants.
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.55, 24, 1, true), mat(0xff6a4d, 0.5));
    skirt.material.side = THREE.DoubleSide;
    skirt.position.y = 0.95;
    body.add(skirt);
  }
  if (kind === 'ja') {
    // Yukata : robe droite jusqu'aux chevilles, col croisé blanc et ceinture (obi) rouge.
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.4, 0.95, 24, 1, true), mat(0x2e3a8c, 0.6));
    robe.material.side = THREE.DoubleSide;
    robe.position.y = 0.6;
    const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.17, 24), mat(0xd12e63, 0.5));
    obi.scale.z = 0.78;
    obi.position.y = 1.12;
    body.add(robe, obi);
    [-1, 1].forEach((side) => {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.03), mat(0xf2f3f7, 0.5));
      collar.position.set(side * 0.07, 1.48, 0.26);
      collar.rotation.z = side * 0.45;
      body.add(collar);
    });
  }
  if (kind === 'pl') {
    // Grand boubou : robe ample des épaules aux mollets, broderie dorée sur la poitrine.
    const boubou = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.62, 1.15, 28, 1, true), mat(0x2f5f9e, 0.55));
    boubou.material.side = THREE.DoubleSide;
    boubou.scale.z = 0.8;
    boubou.position.y = 0.95;
    const gold = mat(0xf5b700, 0.35);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 20), gold);
    collar.position.set(0, 1.66, 0.14);
    collar.rotation.x = 1.2;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.03), gold);
    band.position.set(0, 1.36, 0.27);
    body.add(boubou, collar, band);
    [-1, 1].forEach((side) => {
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 16), gold);
      swirl.position.set(side * 0.14, 1.3, 0.26);
      body.add(swirl);
    });
  }
  if (kind === 'sw') {
    // Pagne : robe droite jusqu'aux chevilles, bandes de motifs orange et jaunes.
    const pagne = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 1.0, 24, 1, true), mat(0x7a9a1e, 0.6));
    pagne.material.side = THREE.DoubleSide;
    pagne.position.y = 0.6;
    body.add(pagne);
    [
      [0.32, 0xf2a65a],
      [0.62, 0xf5d24a],
      [0.92, 0xf2a65a],
      [1.3, 0xf5d24a],
    ].forEach(([y, c]) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(y < 1.1 ? 0.41 - y * 0.05 : 0.34, 0.03, 6, 24), mat(c, 0.5));
      band.rotation.x = Math.PI / 2;
      band.scale.set(1, y < 1.1 ? 1 : 0.76, 1);
      band.position.y = y;
      body.add(band);
    });
  }
  if (kind === 'ko') {
    // Chima : longue jupe évasée de la poitrine aux pieds ; col blanc (dongjeong) et ruban rouge (otgoreum).
    const chima = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.25, 28, 1, true), mat(0x27347a, 0.5));
    chima.material.side = THREE.DoubleSide;
    chima.position.y = 0.72;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.03), mat(0xf2f3f7, 0.5));
    collar.position.set(0.05, 1.58, 0.26);
    collar.rotation.z = 0.5;
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.03), mat(0xd12e63, 0.4));
    ribbon.position.set(0.1, 1.28, 0.28);
    ribbon.rotation.z = 0.12;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xd12e63, 0.4));
    knot.position.set(0.08, 1.48, 0.28);
    body.add(chima, collar, ribbon, knot);
  }
  if (kind === 'cr') {
    // Grande jupe évasée rouge, bandes de madras jaunes et vertes, jupon blanc qui dépasse.
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.0, 28, 1, true), mat(0xd7263d, 0.5));
    skirt.material.side = THREE.DoubleSide;
    skirt.position.y = 0.72;
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 0.06, 28, 1, true), mat(0xf2f3f7, 0.6));
    lace.material.side = THREE.DoubleSide;
    lace.position.y = 0.2;
    body.add(skirt, lace);
    [
      [0.42, 0xf5c400],
      [0.62, 0x00843d],
      [0.86, 0xf5c400],
    ].forEach(([y, c]) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62 - (y - 0.22) * 0.62, 0.025, 6, 28), mat(c, 0.5));
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      body.add(band);
    });
    // Collier choux (grosses perles dorées).
    for (let k = 0; k < 5; k++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xf5b700, 0.3));
      bead.position.set((k - 2) * 0.07, 1.62 - Math.abs(k - 2) * -0.02 - 0.04, 0.27);
      body.add(bead);
    }
  }
  if (kind === 'lr') {
    // Plastron de chemise blanche, nœud papillon jaune, pochette verte et deux boutons dorés.
    const shirt = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 3), mat(0xf2f3f7));
    shirt.rotation.x = Math.PI;
    shirt.position.set(0, 1.62, 0.24);
    const bow = new THREE.Group();
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), mat(0xf5c400, 0.4));
      wing.rotation.z = (side * Math.PI) / 2;
      wing.position.x = side * 0.06;
      bow.add(wing);
    });
    bow.position.set(0, 1.7, 0.27);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.03), mat(0x2ea043, 0.5));
    pocket.position.set(0.17, 1.46, 0.26);
    body.add(shirt, bow, pocket);
    [1.3, 1.16].forEach((y) => {
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0xf5b700, 0.3));
      button.position.set(0, y, 0.27);
      body.add(button);
    });
  }
  if (kind === 'fr') {
    // Marinière : rayures bleues.
    [1.18, 1.32, 1.46].forEach((y) => {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.025, 6, 24), mat(0x1e2d6b));
      stripe.rotation.x = Math.PI / 2;
      stripe.scale.set(1, 0.75, 1);
      stripe.position.y = y;
      body.add(stripe);
    });
  }

  // Bras (pivot à l'épaule), avec la main.
  const arms = [-1, 1].map((side) => {
    const g = new THREE.Group();
    g.position.set(side * 0.47, 1.66, 0);
    const arm = capsule(0.1, 0.48, mat(L.top));
    arm.position.y = -0.33;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), skin);
    hand.position.y = -0.66;
    g.add(arm, hand);
    body.add(g);
    return g;
  });
  const [armL, armR] = arms;

  // Accessoires tenus en main.
  if (kind === 'amf') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.12), mat(0x6b4226, 0.5));
    bag.position.set(0, -0.86, 0);
    armR.add(bag);
  }
  if (kind === 'fr') {
    const pencil = new THREE.Group();
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), mat(0xffd84a, 0.5));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 12), mat(0x2b1d16));
    tip.position.y = -0.37;
    pencil.add(wood, tip);
    pencil.position.set(0, -0.72, 0.12);
    pencil.rotation.x = -0.9;
    armR.add(pencil);
  }
  if (kind === 'ja') {
    // Éventail ouvert (un demi-disque) tenu dans la main droite.
    const fan = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 20, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xf6e7c8, side: THREE.DoubleSide }),
    );
    fan.position.set(0, -0.72, 0.1);
    fan.rotation.set(-0.2, 0, Math.PI / 2);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.012, 4, 20, Math.PI), mat(0xd12e63, 0.5));
    rib.position.copy(fan.position);
    rib.rotation.copy(fan.rotation);
    armR.add(fan, rib);
  }
  if (kind === 'pl') {
    // Bâton de berger, tenu dans la main gauche, avec une petite crosse en haut.
    const wood = mat(0x7a4a22, 0.7);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.95, 10), wood);
    staff.position.set(0, -0.78, 0.1);
    const crook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.03, 6, 12, Math.PI), wood);
    crook.position.set(0.08, 0.19, 0.1);
    armL.add(staff, crook);
  }
  if (kind === 'lr') {
    // Canne noire à pommeau doré, tenue dans la main gauche.
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), mat(0x1b1d24, 0.3));
    cane.position.set(0, -1.25, 0.1);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), mat(0xf5b700, 0.3));
    knob.position.set(0, -0.75, 0.1);
    armL.add(cane, knob);
  }
  if (kind === 'en') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.08), mat(0xc8102e, 0.5));
    book.position.set(0, -0.8, 0.08);
    armL.add(book);
  }

  // Cou et tête (pivot au cou).
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 12), skin);
  neck.position.y = 1.78;
  body.add(neck);
  const head = new THREE.Group();
  head.position.y = 1.86;
  body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 22), skin);
  skull.position.y = 0.27;
  skull.scale.set(1, 1.08, 1);
  head.add(skull);
  // Yeux, sourire, nez, oreilles.
  [-0.1, 0.1].forEach((x) => {
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), mat(0xffffff, 0.3));
    white.position.set(x, 0.31, 0.26);
    white.scale.z = 0.5;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), mat(0x1a1110, 0.2));
    pupil.position.set(x, 0.31, 0.29);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin);
    ear.position.set(x * 2.95, 0.27, 0);
    head.add(white, pupil, ear);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skin);
  nose.position.set(0, 0.24, 0.3);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 16, Math.PI), mat(0x8a2b2b, 0.4));
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.15, 0.27);
  head.add(nose, smile);

  // Cheveux.
  const hairMat = mat(L.hair, 0.8);
  if (L.hairStyle === 'curly') {
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hairMat);
      curl.position.set(Math.cos(a) * 0.24, 0.46 + Math.sin(k) * 0.03, Math.sin(a) * 0.24 - 0.04);
      head.add(curl);
    }
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), hairMat);
    top.position.y = 0.52;
    head.add(top);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.315, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.1), hairMat);
    cap.position.y = 0.29;
    cap.rotation.x = -0.25;
    cap.scale.set(1, 1.1, 1);
    head.add(cap);
    if (L.hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), hairMat);
      bun.position.set(0, 0.56, -0.18);
      head.add(bun);
    }
  }
  if (L.hat?.kind === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10), mat(L.hat.color, 0.7));
    beret.scale.set(1.1, 0.35, 1.1);
    beret.position.set(0.04, 0.56, -0.02);
    beret.rotation.z = -0.2;
    head.add(beret);
  }
  if (L.hat?.kind === 'cap') {
    const capTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(L.hat.color, 0.6),
    );
    capTop.position.y = 0.34;
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20, 1, false, 0, Math.PI),
      mat(L.hat.color),
    );
    visor.position.set(0, 0.36, 0.22);
    visor.rotation.y = -Math.PI / 2;
    head.add(capTop, visor);
  }

  if (L.hat?.kind === 'tengaade') {
    // Chapeau peul : large bord de paille tressée, cône pointu, sommet et lanière de cuir.
    const straw = mat(L.hat.color, 0.8);
    const leather = mat(0x6b3a1c, 0.5);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.55, 0.04, 28), straw);
    brim.position.y = 0.5;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 24), straw);
    cone.position.y = 0.76;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 6, 24), leather);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.56;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 12), leather);
    tip.position.y = 1.0;
    head.add(brim, cone, ring, tip);
  }

  if (L.hat?.kind === 'headwrap') {
    // Foulard noué, puis un panier rond rempli de bananes, posé sur la tête.
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.9), mat(L.hat.color, 0.6));
    wrap.position.y = 0.32;
    wrap.scale.set(1, 1.15, 1);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mat(L.hat.color, 0.6));
    knot.position.set(0, 0.62, 0.12);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.2, 20), mat(0xb98a4a, 0.8));
    basket.position.y = 0.78;
    head.add(wrap, knot, basket);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const banana = capsule(0.05, 0.22, mat(0xf5d24a, 0.5));
      banana.position.set(Math.cos(a) * 0.18, 0.95, Math.sin(a) * 0.18);
      banana.rotation.set(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9 + 1.2);
      head.add(banana);
    }
  }

  if (L.hat?.kind === 'fedora') {
    // Chapeau de sapeur : bord rond, calotte et ruban rouge.
    const felt = mat(L.hat.color, 0.5);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 28), felt);
    brim.position.y = 0.5;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.26, 24), felt);
    crown.position.y = 0.64;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 24), mat(0xdc241f, 0.5));
    ribbon.position.y = 0.55;
    head.add(brim, crown, ribbon);
  }

  if (L.hat?.kind === 'madras') {
    // Coiffe madras (tèt maré) : foulard à carreaux noué, avec ses pointes dressées sur le dessus.
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.9), mat(L.hat.color, 0.6));
    wrap.position.y = 0.32;
    wrap.scale.set(1, 1.2, 1);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 24), mat(0xf5c400, 0.5));
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 0.42;
    head.add(wrap, stripe);
    [-1, 1].forEach((side) => {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 8), mat(side < 0 ? L.hat!.color : 0x00843d, 0.6));
      tip.position.set(side * 0.1, 0.78, 0.02);
      tip.rotation.z = -side * 0.35;
      head.add(tip);
    });
  }

  root.position.y = -1.25;
  return { root, body, head, armL, armR, legL: legs[0], legR: legs[1] };
}

/** Pose du personnage à l'instant t (en secondes) : un geste différent par section. */
export function pose(kind: CharacterKind, r: Rig, t: number) {
  const s = Math.sin;
  // Base commune : respiration et rotation lente pour montrer le relief.
  r.root.rotation.y = s(t * 0.6) * 0.45;
  r.body.position.y = s(t * 2) * 0.015;
  r.head.rotation.set(0, 0, 0);
  // Le bras gauche (côté x négatif) s'écarte du corps avec un angle z négatif, le droit avec un angle positif.
  r.armL.rotation.set(0, 0, -0.16);
  r.armR.rotation.set(0, 0, 0.16);
  r.legL.rotation.set(0, 0, 0);
  r.legR.rotation.set(0, 0, 0);
  r.body.rotation.set(0, 0, 0);

  switch (kind) {
    case 'amf': {
      // Montre le haut d'un geste ample (« objectif 80 % »), puis acquiesce.
      const up = Math.max(0, s(t * 1.1));
      r.armL.rotation.z = -0.16 - up * 2.5;
      r.armL.rotation.x = -up * 0.3;
      r.head.rotation.x = s(t * 2.2) * 0.12;
      r.armR.rotation.x = s(t * 1.1) * 0.08;
      break;
    }
    case 'fr': {
      // Écrit en l'air avec son grand crayon, la tête penchée.
      r.armR.rotation.x = -1.2 + s(t * 6) * 0.15;
      r.armR.rotation.z = 0.15 + s(t * 3) * 0.2;
      r.head.rotation.z = 0.15;
      r.head.rotation.x = 0.12;
      break;
    }
    case 've': {
      // Salue la foule d'un grand geste de la main.
      r.armR.rotation.z = 2.6 + s(t * 5) * 0.35;
      r.head.rotation.y = s(t * 1.2) * 0.3;
      r.armL.rotation.x = -0.2;
      break;
    }
    case 'en': {
      // « Hello ! » : salut joyeux avec petits sauts.
      r.armR.rotation.z = 2.4 + s(t * 7) * 0.4;
      r.body.position.y = Math.abs(s(t * 3.5)) * 0.08;
      r.head.rotation.z = s(t * 3.5) * 0.1;
      break;
    }
    case 'es': {
      // Flamenco : bras levés, hanches qui ondulent, tour sur soi.
      r.root.rotation.y = t * 0.9;
      r.armL.rotation.z = -2.7 - s(t * 4) * 0.2;
      r.armR.rotation.z = 2.7 + s(t * 4 + 1) * 0.2;
      r.body.rotation.z = s(t * 4) * 0.08;
      r.legL.rotation.x = s(t * 4) * 0.3;
      r.legR.rotation.x = -s(t * 4) * 0.3;
      break;
    }
    case 'ja': {
      // Salut japonais (ojigi) : s'incline doucement, se redresse, puis s'évente.
      const cyc = t % 5;
      const bow = cyc < 2 ? Math.sin((cyc / 2) * Math.PI) : 0;
      r.body.rotation.x = bow * 0.32;
      r.head.rotation.x = bow * 0.35;
      r.armL.rotation.x = -bow * 0.25;
      r.armR.rotation.x = -bow * 0.25;
      if (cyc >= 2) {
        r.armR.rotation.x = -1.1;
        r.armR.rotation.z = 0.35 + s(t * 8) * 0.25;
        r.head.rotation.y = s(t * 1.5) * 0.2;
      }
      break;
    }
    case 'pl': {
      // « Jam waali ! » : appuyé sur son bâton, main sur le cœur et petite inclinaison, puis salut de la main.
      const cyc = t % 6;
      r.armL.rotation.z = -0.22;
      r.armL.rotation.x = -0.18;
      if (cyc < 2.4) {
        const k = Math.sin((Math.min(cyc, 2) / 2) * Math.PI);
        r.armR.rotation.x = -0.95 * Math.min(1, cyc * 2);
        r.armR.rotation.z = -0.45 * Math.min(1, cyc * 2);
        r.head.rotation.x = k * 0.22;
        r.body.rotation.x = k * 0.08;
      } else {
        r.armR.rotation.z = 2.4 + s(t * 6) * 0.3;
        r.head.rotation.y = s(t * 1.2) * 0.25;
        r.head.rotation.z = -0.08;
      }
      break;
    }
    case 'sw': {
      // En route pour le marché : pas balancés, une main retient le panier, l'autre salue (« Jambo ! »).
      r.body.position.y = Math.abs(s(t * 4)) * 0.04;
      r.body.rotation.z = s(t * 4) * 0.05;
      r.legL.rotation.x = s(t * 4) * 0.35;
      r.legR.rotation.x = -s(t * 4) * 0.35;
      r.armL.rotation.z = -2.75;
      r.armL.rotation.x = -0.15;
      r.armR.rotation.z = 0.25 + Math.max(0, s(t * 0.9)) * 1.9 + s(t * 7) * 0.12;
      r.head.rotation.z = -s(t * 4) * 0.04;
      break;
    }
    case 'ko': {
      // Salut coréen (inclinaison les mains jointes), puis un cœur avec les doigts près du visage.
      const cyc = t % 6;
      if (cyc < 2.5) {
        const bow = Math.sin((Math.min(cyc, 2) / 2) * Math.PI);
        r.body.rotation.x = bow * 0.3;
        r.head.rotation.x = bow * 0.3;
        r.armL.rotation.set(-0.35, 0, 0.25);
        r.armR.rotation.set(-0.35, 0, -0.25);
      } else {
        r.armR.rotation.x = -2.2;
        r.armR.rotation.z = -0.35 + s(t * 4) * 0.05;
        r.head.rotation.z = 0.12;
        r.head.rotation.y = s(t * 1.5) * 0.15;
        r.body.position.y = Math.abs(s(t * 3)) * 0.03;
      }
      break;
    }
    case 'cr': {
      // Biguine : hanches qui ondulent, une main tient la jupe, l'autre se lève, petits pas de côté.
      r.body.rotation.z = s(t * 4) * 0.1;
      r.body.rotation.y = s(t * 2) * 0.3;
      r.body.position.y = -Math.abs(s(t * 4)) * 0.04;
      r.armL.rotation.z = -0.6 + s(t * 4) * 0.15;
      r.armL.rotation.x = 0.2;
      r.armR.rotation.z = 2.2 + s(t * 4 + 1) * 0.3;
      r.legL.rotation.x = s(t * 4) * 0.2;
      r.legR.rotation.x = -s(t * 4) * 0.2;
      r.head.rotation.z = -s(t * 4) * 0.1;
      break;
    }
    case 'lr': {
      // La sape : quelques pas de parade, canne qui balance, puis il soulève son chapeau en saluant.
      const cyc = t % 6;
      if (cyc < 3.5) {
        r.legL.rotation.x = s(t * 3) * 0.3;
        r.legR.rotation.x = -s(t * 3) * 0.3;
        r.body.position.y = Math.abs(s(t * 3)) * 0.03;
        r.armL.rotation.x = -0.35 + s(t * 3) * 0.3;
        r.armR.rotation.x = -s(t * 3) * 0.25;
        r.head.rotation.x = -0.12;
      } else {
        const k = Math.sin(((cyc - 3.5) / 2.5) * Math.PI);
        r.armR.rotation.z = 0.16 + k * 2.6;
        r.armR.rotation.x = -k * 0.3;
        r.head.rotation.x = k * 0.15;
        r.head.rotation.z = -k * 0.1;
        r.body.rotation.x = k * 0.06;
      }
      break;
    }
    case 'ln': {
      // Ndombolo : hanches qui roulent, genoux fléchis, bras qui balancent.
      r.body.rotation.z = s(t * 5) * 0.12;
      r.body.rotation.y = s(t * 2.5) * 0.25;
      r.body.position.y = -Math.abs(s(t * 5)) * 0.06;
      r.armL.rotation.z = -0.7 + s(t * 5) * 0.4;
      r.armR.rotation.z = 0.7 + s(t * 5) * 0.4;
      r.armL.rotation.x = -0.6;
      r.armR.rotation.x = -0.6;
      r.legL.rotation.x = -s(t * 5) * 0.25;
      r.legR.rotation.x = s(t * 5) * 0.25;
      r.head.rotation.z = -s(t * 5) * 0.12;
      break;
    }
  }
}

/** La scène complète (personnage, ombre au sol, caméra) pour une vue de w × h pixels. */
export function makeScene(kind: CharacterKind, w: number, h: number) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 50);
  camera.position.set(0, 0.35, 6.2);
  camera.lookAt(0, 0.25, 0);
  // Ombre douce au sol (disque sombre).
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.27;
  scene.add(shadow);
  const rig = build(kind);
  scene.add(rig.root);
  return { scene, camera, rig };
}
