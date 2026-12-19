export interface MoxterProfile {
  name: string;
  title: string;
  tagline: string;
  species: string;
  occupation: string;
  personality: string;
  powers: string;
  morality: string;
  bio: string;
}

export const MOXTER_LORE: MoxterProfile = {
  name: 'Moxter',
  title: 'Moxter — The Dealer',
  tagline: 'Let the chaos begin.',
  species: 'Alce antropomórfico',
  occupation: 'Hechicero, invocador y maestro de ceremonias',
  personality: 'Marginal, sarcástico, carismático y oportunista',
  powers: 'Manipulación de la realidad, invocación y alteración dimensional',
  morality: 'Ambigua (irresponsabilidad proporcional a su poder omnipotente)',
  bio: 'Capaz de doblar el espacio-tiempo y crear universos enteros de bolsillo... aunque casi siempre lo hace para mudarse de dimensión sin pagar el alquiler.',
};

export const MOXTER_MENU_QUOTES: string[] = [
  '«Creé esta dimensión de bolsillo en cinco minutos porque mi casero tocó la puerta. Pasen, no toquen mis cartas.»',
  '«¿Reglas justas? Amigo, soy un alce hechicero con zapatillas impares, no un árbitro olímpico.»',
  '«Invoqué peluches adorables porque el seguro interdimensional me salía más barato con relleno de algodón.»',
  '«Si alguien explota en mermelada, tranquilos: barrer el piso cuesta un chasquido. El trauma es gratis.»',
  '«Podría resolver los misterios del cosmos, pero verlos correr con un cartucho de dinamita paga mejor.»',
];

export const MOXTER_LOBBY_QUOTES: string[] = [
  '«Abran ese portal de 4 letras e inviten más víctimas... digo, concursantes.»',
  '«¿Falta gente? Puedo invocar un par de peluches con conciencia artificial dudosa. Nadie notará la diferencia.»',
  '«Aposté media bolsa de tarot a que el primero en explotar es el que eligió el color más tierno.»',
  '«Recuerden: yo pongo la arena, yo pongo la dinamita y, si me aburro, cambio las leyes de la física.»',
];

export const MOXTER_VICTORY_QUOTES: string[] = [
  '«¡Tenemos un sobreviviente intacto! Qué decepción para mi colección de mermelada, pero toma tu punto.»',
  '«Nada mal, bola de felpa. Te ganaste una corona imaginaria y cero porcentaje de la taquilla.»',
  '«¿Otra ronda? Todavía me quedan tres universos descartados y media caja de explosivos de feria.»',
];

export const MOXTER_BAZAAR_ITEMS = [
  {
    id: 'rent_evasion_scroll',
    name: 'Pergamino Anti-Alquiler',
    price: '999 Tapas Dimensionales',
    desc: 'Teletransporta tu departamento entero cuando el propietario sube la renta. (Agotado: lo usó Moxter hoy).',
    badge: 'USO PERSONAL',
  },
  {
    id: 'cursed_sneaker',
    name: 'Zapatilla Izquierda con Curita',
    price: '450 Fichas Caóticas',
    desc: 'No hace juego con la derecha, pero otorga +100 de carisma marginal.',
    badge: 'PRÓXIMAMENTE',
  },
  {
    id: 'strawberry_insurance',
    name: 'Seguro contra Mermelada',
    price: '7.777 Monedas Astrales',
    desc: 'Letra chica: no cubre dinamita, portales, yunques, trampas de oso ni caprichos del Dealer.',
    badge: 'ESTAFA OFICIAL',
  },
];
