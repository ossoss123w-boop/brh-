import * as THREE from 'three';

export const MISSIONS = [
  {
    id: 0,
    title: 'Misión 1 · El Mercenario Solitario (Guts vs. Bazuso)',
    objective: 'Derrota a los soldados de asedio y vence a Bazuso',
    locationName: 'Llanura Embarrada del Asedio',
    pos: new THREE.Vector3(0, 0, -140),
    sky: { top: 0x263238, horizon: 0x607d8b, sun: 0xcfd8dc, fog: 0x546e7a, eclipse: 0 },
    enemyCount: 6,
    alliesCount: 2,
    boss: { name: 'Bazuso, el Destructor de Osos', hp: 320, color: 0x52525b, scale: 1.35, speed: 4.2, damage: 22 },
    introDialogue: [
      { speaker: 'CAPITÁN MERCENARIO', text: '¡Nadie puede cruzar esa puerta! ¡Bazuso ha matado a treinta hombres él solo!' },
      { speaker: 'GUTS', text: 'Pagaré lo que me deben en cuanto corte esa armadura por la mitad.' },
      { speaker: 'BAZUSO', text: '¡Ja, ja, ja! ¡Ven aquí, mocoso, te aplastaré como a un insecto!' }
    ],
    outroDialogue: [
      { speaker: 'GUTS', text: 'Uno menos... hora de cobrar y seguir adelante.' }
    ]
  },
  {
    id: 1,
    title: 'Misión 2 · El Encuentro con el Halcón (Guts vs. Griffith)',
    objective: 'Duelo 1v1 contra Griffith en las Colinas Verdes',
    locationName: 'Colinas de la Banda del Halcón',
    pos: new THREE.Vector3(320, 0, -380),
    sky: { top: 0x1d4ed8, horizon: 0x93c5fd, sun: 0xfef08a, fog: 0x7dd3fc, eclipse: 0 },
    enemyCount: 2,
    alliesCount: 0,
    boss: { name: 'Griffith (Comandante del Halcón)', hp: 280, color: 0xe2e8f0, scale: 1.0, speed: 7.4, damage: 18, type: 'griffith' },
    introDialogue: [
      { speaker: 'GRIFFITH', text: 'Tienes una forma brutal de blandir esa espada. Te quiero en mi ejército.' },
      { speaker: 'GUTS', text: 'No sigo órdenes de nadie. Si me quieres, tendrás que ganarme con acero.' }
    ],
    outroDialogue: [
      { speaker: 'GRIFFITH', text: 'Ahora me perteneces, Guts. Lucharás a mi lado por nuestro sueño.' }
    ]
  },
  {
    id: 2,
    title: 'Misión 3 · La Bestia Inmortal (Guts y Griffith vs. Zodd)',
    objective: 'Sobrevive y derrota a Nosferatu Zodd en el castillo',
    locationName: 'Sala del Castillo en Ruinas',
    pos: new THREE.Vector3(-420, 0, -520),
    sky: { top: 0x18181b, horizon: 0x3f3f46, sun: 0x9ca3af, fog: 0x27272a, eclipse: 0 },
    enemyCount: 3,
    alliesCount: 1,
    boss: { name: 'Nosferatu Zodd', hp: 520, color: 0x292524, scale: 1.65, speed: 6.2, damage: 30 },
    introDialogue: [
      { speaker: 'NOSFERATU ZODD', text: 'Trescientos años buscando a alguien capaz de hacerme sangrar... ¡Muéstrame tu furia!' },
      { speaker: 'GUTS', text: '¡Este monstruo no es humano! ¡Mantente atrás, Griffith!' }
    ],
    outroDialogue: [
      { speaker: 'NOSFERATU ZODD', text: 'Ese colgante... el Behelit Carmesí. Cuando su ambición caiga, la muerte os reclamará.' }
    ]
  },
  {
    id: 3,
    title: 'Misión 4 · La Toma de Doldrey (Batalla Masiva)',
    objective: 'Lidera a la Banda del Halcón y conquista Doldrey',
    locationName: 'Gran Fortaleza de Doldrey',
    pos: new THREE.Vector3(650, 0, -780),
    sky: { top: 0x9a3412, horizon: 0xfb923c, sun: 0xfde047, fog: 0xd97706, eclipse: 0 },
    enemyCount: 12,
    alliesCount: 6,
    boss: { name: 'General Boscogn', hp: 460, color: 0x4c1d95, scale: 1.25, speed: 5.5, damage: 26 },
    introDialogue: [
      { speaker: 'CASCA', text: '¡La Banda del Halcón avanza contigo, Guts! ¡Rompamos sus filas!' },
      { speaker: 'GUTS', text: '¡Seguidme de cerca! ¡Hoy cae esta fortaleza!' }
    ],
    outroDialogue: [
      { speaker: 'CASCA', text: '¡Lo logramos! ¡Doldrey pertenece a Midland y a la Banda del Halcón!' }
    ]
  },
  {
    id: 4,
    title: 'Misión 5 · Despedida en la Nieve (Guts vs. Griffith II)',
    objective: 'Vence a Griffith al amanecer para forjar tu propio camino',
    locationName: 'Sendero Nevado del Bosque',
    pos: new THREE.Vector3(-680, 0, -950),
    sky: { top: 0x334155, horizon: 0xe2e8f0, sun: 0xfef9c3, fog: 0xcbd5e1, eclipse: 0 },
    enemyCount: 0,
    alliesCount: 0,
    boss: { name: 'Griffith (Duelo en la Nieve)', hp: 340, color: 0xf8fafc, scale: 1.0, speed: 8.2, damage: 24, type: 'griffith' },
    introDialogue: [
      { speaker: 'GRIFFITH', text: 'Si te marchas ahora, volveré a tomar mi espada para detenerte.' },
      { speaker: 'GUTS', text: 'Ya no quiero vivir bajo la sombra del sueño de otro hombre.' }
    ],
    outroDialogue: [
      { speaker: 'GUTS', text: 'Adiós, Griffith...' }
    ]
  },
  {
    id: 5,
    title: 'Misión 6 · La Supervivencia en El Eclipse',
    objective: 'Resiste 90 segundos contra la horda de Apóstoles',
    locationName: 'Lago Maldito · Altar de la Mano de Dios',
    pos: new THREE.Vector3(0, 0, -1250),
    sky: { top: 0x450a0a, horizon: 0x991b1b, sun: 0x000000, fog: 0x7f1d1d, eclipse: 1 },
    survivalTime: 90,
    enemyCount: 14,
    alliesCount: 0,
    boss: { name: 'Apóstol Devorador', hp: 600, color: 0x7f1d1d, scale: 1.6, speed: 6.4, damage: 28 },
    introDialogue: [
      { speaker: 'GRIFFITH (FEMTO)', text: 'Yo... sacrifico.' },
      { speaker: 'GUTS', text: '¡¡GRIFFIIIITH!! ¡Aunque me cueste la vida, saldré de este infierno!' }
    ],
    outroDialogue: [
      { speaker: 'CABALLERO DE LA CALAVERA', text: 'Sube a mi corcel, luchador. Tu batalla contra la causalidad apenas comienza.' }
    ]
  },
  {
    id: 6,
    title: 'Misión 7 · El Espadachín Negro y la Matadragones',
    objective: 'Caza al Apóstol corrupto en el Bosque Maldito nocturno',
    locationName: 'Herrería de Godot y Bosque Nocturno',
    pos: new THREE.Vector3(820, 0, -1420),
    sky: { top: 0x090d16, horizon: 0x1e293b, sun: 0x94a3b8, fog: 0x0f172a, eclipse: 0 },
    enemyCount: 8,
    alliesCount: 0,
    boss: { name: 'Apóstol del Bosque Oscuro', hp: 580, color: 0x1e1b4b, scale: 1.5, speed: 6.6, damage: 30 },
    introDialogue: [
      { speaker: 'GODOT (HERRERO)', text: 'Esa hoja es demasiado grande para llamarla espada. Es un bloque de hierro bruto... úsala.' },
      { speaker: 'GUTS', text: 'Es perfecta para cazar monstruos.' }
    ],
    outroDialogue: [
      { speaker: 'GUTS', text: 'Mientras siga respirando, ningún demonio dormirá tranquilo.' }
    ]
  },
  {
    id: 7,
    title: 'Misión 8 · Duelo de Viento y Acero (Guts vs. Serpico)',
    objective: 'Derrota a Serpico en el desfiladero rocoso',
    locationName: 'Desfiladero de los Pilares',
    pos: new THREE.Vector3(-850, 0, -1620),
    sky: { top: 0x065f46, horizon: 0x6ee7b7, sun: 0xfef3c7, fog: 0x34d399, eclipse: 0 },
    enemyCount: 0,
    alliesCount: 0,
    boss: { name: 'Serpico (Espada de Sílfide)', hp: 440, color: 0x15803d, scale: 1.0, speed: 9.2, damage: 24, type: 'serpico' },
    introDialogue: [
      { speaker: 'SERPICO', text: 'En un espacio tan estrecho, esa espada gigante tuya no podrá ni girar.' },
      { speaker: 'GUTS', text: 'Entonces partiré las rocas junto contigo.' }
    ],
    outroDialogue: [
      { speaker: 'SERPICO', text: 'Increíble... incluso sin espacio, tu fuerza supera cualquier cálculo.' }
    ]
  },
  {
    id: 8,
    title: 'Misión 9 · Armadura Berserker (Guts vs. Grunbeld)',
    objective: 'Activa la Armadura Berserker [R] y derrota a Grunbeld',
    locationName: 'Mansión del Árbol Espiritual en Llamas',
    pos: new THREE.Vector3(0, 0, -1880),
    sky: { top: 0x7c2d12, horizon: 0xea580c, sun: 0xfacc15, fog: 0x9a3412, eclipse: 0 },
    enemyCount: 6,
    alliesCount: 2,
    boss: { name: 'Grunbeld, Dragón de Corindón', hp: 850, color: 0xb91c1c, scale: 1.85, speed: 6.0, damage: 35 },
    introDialogue: [
      { speaker: 'SCHIERKE', text: '¡Guts, ponte la armadura! ¡Pero no dejes que la bestia devore tu mente!' },
      { speaker: 'GRUNBELD', text: '¡Enfréntame con honor, Espadachín Negro!' }
    ],
    outroDialogue: [
      { speaker: 'GUTS', text: 'El camino continúa... hasta el final.' }
    ]
  }
];
