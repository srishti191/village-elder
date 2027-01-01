// What the Breathe button shows: a few words, one way to feel steady and one small
// way to rest. They change every day. Nothing here is written by AI, because AI can
// invent a quotation, and because this has to be there at once on a hard day.
// Add a quotation only with the work it comes from. The Spanish is our translation.
const QUOTES = [
  ['Trust yourself. You know more than you think you do.', 'Confía en ti. Sabes más de lo que crees.', 'Benjamin Spock', 'Baby and Child Care'],
  ['We are jointly responsible for the care and raising of the young.', 'Entre todos somos responsables de cuidar y criar a los pequeños.', 'Audre Lorde', 'Man Child'],
  ['Come in, Adam, and rest; it has been a hard day for thee.', 'Pasa, Adam, y descansa; ha sido un día difícil para ti.', 'George Eliot', 'Adam Bede'],
  ['Good parents don’t get it right all the time.', 'Los buenos padres no siempre aciertan.', 'Dr. Becky Kennedy', 'Good Inside'],
  ['Every child comes with the message that God is not yet discouraged of man.', 'Cada niño trae el mensaje de que Dios aún no ha perdido la esperanza en el ser humano.', 'Rabindranath Tagore', 'Stray Birds'],
  ['Give yourself permission to allow this moment to be exactly as it is, and allow yourself to be exactly as you are.', 'Date permiso para que este momento sea exactamente como es, y para ser exactamente como eres.', 'Jon Kabat-Zinn', 'Wherever You Go, There You Are'],
  ['I’m not afraid of storms, for I’m learning how to sail my ship.', 'No les tengo miedo a las tormentas, porque estoy aprendiendo a navegar mi barco.', 'Louisa May Alcott', 'Little Women'],
  ['Our patience will achieve more than our force.', 'Nuestra paciencia logrará más que nuestra fuerza.', 'Edmund Burke', 'Reflections on the Revolution in France'],
  ['To be kind is worth a great deal to other people.', 'Ser amable vale muchísimo para los demás.', 'Frances Hodgson Burnett', 'A Little Princess'],
  ['You do not have to be good.', 'No hace falta ser bueno.', 'Mary Oliver', 'Wild Geese'],
  ['We turn not older with years, but newer every day.', 'Con los años no nos hacemos más viejos, sino más nuevos cada día.', 'Emily Dickinson', 'a letter, 1872'],
  ['Caring for myself is not self-indulgence, it is self-preservation…', 'Cuidarme no es un capricho, es preservarme…', 'Audre Lorde', 'A Burst of Light'],
  ['The child is truly a miraculous being, and this should be felt deeply by the educator.', 'El niño es de verdad un ser milagroso, y quien lo educa debería sentirlo profundamente.', 'Maria Montessori', 'The Absorbent Mind'],
  ['Be the day short or be the day long, at last it weareth to evening song.', 'Sea corto o sea largo el día, al final llega la canción de la tarde.', 'L. M. Montgomery', 'Anne of Windy Poplars'],
  ['Meditation is just gently coming back again and again to what’s right here.', 'Meditar es solo volver con suavidad, una y otra vez, a lo que está aquí mismo.', 'Pema Chödrön', 'How to Meditate'],
  ['“Always look for the helpers,” she’d tell me. “There’s always someone who is trying to help.”', '“Busca siempre a los que ayudan”, me decía mi mamá. “Siempre hay alguien que está tratando de ayudar”.', 'Fred Rogers, on his mother', ''],
  ['Come to the woods, for here is rest.', 'Ven al bosque, que aquí hay descanso.', 'John Muir', 'John of the Mountains'],
  ['Patience can’t be acquired overnight. It’s just like building up a muscle.', 'La paciencia no se consigue de un día para otro. Es como fortalecer un músculo.', 'Eknath Easwaran', 'Your Life Is Your Message'],
  ['You can never do a kindness too soon.', 'Nunca es demasiado pronto para hacer algo amable.', 'Ralph Waldo Emerson', 'The Conduct of Life'],
  ['There’s nothing more grounding than a deep breath.', 'Nada te devuelve la calma como una respiración profunda.', 'Dr. Becky Kennedy', 'Good Inside'],
  ['It’s easy finding reasons why other folks should be patient.', 'Es fácil encontrar razones para que los demás tengan paciencia.', 'George Eliot', 'Adam Bede'],
  ['See it for the first time as a new-born child that has no name.', 'Mírala por primera vez, como a un recién nacido que aún no tiene nombre.', 'Rabindranath Tagore, on the morning', 'Stray Birds'],
  ['An early morning walk is a blessing for the whole day.', 'Una caminata temprano por la mañana es una bendición para todo el día.', 'Henry David Thoreau', 'his journal, 1840'],
  ['He who wants to do good knocks at the gate; he who loves finds the gate open.', 'Quien quiere hacer el bien llama a la puerta; quien ama la encuentra abierta.', 'Rabindranath Tagore', 'Stray Birds'],
  ['I believe in kindness. Also in mischief.', 'Creo en la bondad. También en las travesuras.', 'Mary Oliver', 'Evidence'],
  ['There is no road too long to the man who advances deliberately and without undue haste.', 'No hay camino demasiado largo para quien avanza despacio y sin prisa.', 'Jean de La Bruyère', 'The Characters'],
  ['Peace is always beautiful.', 'La paz siempre es hermosa.', 'Walt Whitman', 'The Sleepers'],
  ['Go quietly, alone; no harm will befall you.', 'Ve en silencio, a solas; nada malo te pasará.', 'John Muir', 'Steep Trails'],
];

// Ways to come back to the moment, mostly from Cleveland Clinic and Nemours KidsHealth.
const GROUND = [
  ['Three, three, three', 'Name three things you can see. Then three you can hear. Then touch three things near you.', 'Tres, tres, tres', 'Nombra tres cosas que ves. Luego tres que oyes. Después toca tres cosas que tengas cerca.'],
  ['Squeeze and let go', 'Make two tight fists and count to five. Open your hands slowly, and feel them soften.', 'Aprieta y suelta', 'Cierra los puños con fuerza y cuenta hasta cinco. Abre las manos despacio y siente cómo se aflojan.'],
  ['Hands under water', 'Run cool or warm water over your hands. Notice only how it feels.', 'Manos bajo el agua', 'Deja correr agua fresca o tibia sobre tus manos. Fíjate solo en lo que sientes.'],
  ['Feet on the floor', 'Press both feet down. Feel the floor holding you up. Let your shoulders drop.', 'Pies en el suelo', 'Apoya bien los dos pies. Siente cómo el suelo te sostiene. Deja caer los hombros.'],
  ['Five senses', 'Find five things you see, four you feel, three you hear, two you smell and one you taste.', 'Los cinco sentidos', 'Busca cinco cosas que ves, cuatro que sientes, tres que oyes, dos que hueles y una que saboreas.'],
  ['Belly breath', 'Put a hand on your belly. Let it rise as you breathe in and sink as you breathe out.', 'Respira con la barriga', 'Pon una mano en la barriga. Deja que suba al inhalar y que baje al exhalar.'],
  ['Count back from ten', 'Count down slowly from ten, one breath for each number. Lost your place? Start again.', 'Cuenta desde diez', 'Cuenta despacio del diez al uno, una respiración por número. ¿Te perdiste? Empieza otra vez.'],
  ['One color', 'Pick a color. Look around slowly until you have found five things in that color.', 'Un color', 'Elige un color. Mira despacio a tu alrededor hasta encontrar cinco cosas de ese color.'],
  ['A kind word to yourself', 'Say what you would tell a tired friend: “This is hard, and you are doing it.”', 'Una palabra amable para ti', 'Dite lo que le dirías a alguien cansado: “Esto es difícil, y lo estás haciendo”.'],
];

const REST = [
  ['Drink a glass of water slowly, sitting down.', 'Tómate un vaso de agua despacio y en una silla.'],
  ['Step outside for two minutes and look at the sky.', 'Sal dos minutos y mira el cielo.'],
  ['Put on one song you love and do nothing else.', 'Pon una canción que te encante y no hagas nada más.'],
  ['Roll your neck gently, then reach both arms up high.', 'Mueve el cuello con suavidad y luego estira los brazos hacia arriba.'],
  ['Leave one chore for tomorrow, on purpose.', 'Deja una tarea para mañana, a propósito.'],
  ['Text a friend, even if it’s only a heart.', 'Mándale un mensaje a alguien que quieras, aunque sea solo un corazón.'],
  ['Walk across the room in slow motion, one breath for each step.', 'Cruza el cuarto en cámara lenta, una respiración por paso.'],
  ['Pet the dog, or hug someone you love, for a slow count of ten.', 'Acaricia al perro o abraza a alguien que quieras mientras cuentas despacio hasta diez.'],
  ['Put your phone in another room for ten minutes.', 'Deja el teléfono en otro cuarto por diez minutos.'],
  ['Think of three good things from today, however small.', 'Piensa en tres cosas buenas de hoy, por pequeñas que sean.'],
  ['Make a warm drink, and hold the cup before you sip.', 'Prepárate algo calientito y sostén la taza antes de beber.'],
  ['Unclench your jaw, and let your tongue rest.', 'Afloja la mandíbula y deja descansar la lengua.'],
  ['Ask someone for one thing that would help today.', 'Pídele a alguien una cosa que te ayudaría hoy.'],
  ['Lie down with your legs up the wall for a few minutes.', 'Acuéstate unos minutos con las piernas apoyadas en la pared.'],
  ['Thank someone who made your day easier.', 'Dale las gracias a alguien que te hizo el día más fácil.'],
  ['Picture a place you love. What would you hear there?', 'Imagina un lugar que te encante. ¿Qué oirías ahí?'],
  ['Go to bed twenty minutes earlier tonight.', 'Acuéstate veinte minutos antes esta noche.'],
];

// The lists have different lengths, so the three keep meeting in new combinations.
export function calmFor(today, spanish = false) {
  const n = Math.floor(Date.parse(`${today}T12:00Z`) / 864e5), pick = (list) => list[n % list.length];
  const q = pick(QUOTES), g = pick(GROUND), at = spanish ? 1 : 0;
  return { quote: q[at], by: q[2], from: q[3], ground: { title: g[at * 2], how: g[at * 2 + 1] }, rest: pick(REST)[at] };
}
