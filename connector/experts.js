// The people whose advice this app is built on. Every tip names the expert it
// came from and is written in our own words, from a page or book that was read.
// Add a tip only after reading the source. Families can keep their own copies of
// the books in their private notes, where questions are looked up (library.js).
export const EXPERTS = [
  { name: 'Dr. Becky Kennedy, Good Inside', who: 'Clinical psychologist', helps_with: 'Behavior, limits, siblings, and repairing after a hard moment', site: 'goodinside.com', book: 'good-inside', books: ['good-inside'], leads: 'feelings, behavior and how to be with a child' },
  // "leads" names the subject on which one expert is asked before the others.
  { name: 'Alyssa Blask Campbell and Lauren Stauble, Tiny Humans, Big Emotions', who: 'Early childhood teachers', helps_with: 'Big feelings, hitting and biting, transitions and daycare', site: 'seedandsew.org', books: ['tiny-humans-big-emotions'] },
  { name: 'Dr. Harvey Karp, The Happiest Toddler', who: 'Pediatrician', helps_with: 'Talking to an upset toddler, and preventing tantrums', site: 'happiestbaby.com', books: ['harvey-karp'] },
  { name: 'Jamie Glowacki, Oh Crap! Potty Training', who: 'Social worker and potty training specialist', helps_with: 'Potty training, accidents, and children who hold their poop', site: 'jamieglowacki.com', books: ['oh-crap-potty-training', 'oh-crap-pooping-solutions'] },
  { name: 'Taking Cara Babies', who: 'Cara Dumaplin, registered nurse and pediatric sleep consultant', helps_with: 'Sleep, naps and sleep regressions', site: 'takingcarababies.com', org: true, also: ['Cara Dumaplin'] },
  { name: 'Harvard Center on the Developing Child', who: 'University research center', helps_with: 'Play that builds the brain, by age', site: 'developingchild.harvard.edu', org: true, also: ['Harvard'] },
  { name: 'Janet Lansbury', who: 'Parenting author and teacher', helps_with: 'Independent play and respectful limits', site: 'janetlansbury.com' },
  { name: 'Susie Allison, Busy Toddler', who: 'Former teacher with a master’s in early childhood education', helps_with: 'Easy activities with things from around the house', site: 'busytoddler.com' },
  { name: 'Solid Starts', who: 'Company that specializes in introducing solid food', helps_with: 'How to cut and serve each food at each age', site: 'solidstarts.com', org: true, also: [] },
  { name: 'Dr. Nimali Fernando and Melanie Potock, Raising a Healthy, Happy Eater', who: 'Pediatrician and feeding therapist', helps_with: 'Picky eating and learning to eat', site: '', books: ['raising-a-healthy-happy-eater'] },
  { name: 'Ellyn Satter', who: 'Dietitian and family therapist', helps_with: 'Who decides what at mealtimes', site: 'ellynsatterinstitute.org' },
  { name: 'American Academy of Pediatrics', who: 'Pediatricians’ professional body', helps_with: 'Health and safety. This comes first if anyone disagrees', site: 'healthychildren.org', org: true, also: ['AAP'] },
  { name: 'American Veterinary Medical Association', who: 'Veterinarians’ professional body', helps_with: 'Pet health, and keeping children and dogs safe together', site: 'avma.org', org: true, also: ['AVMA'] },
  { name: 'CDC', who: 'US public health agency', helps_with: 'Milestones by age, and foods for babies', site: 'cdc.gov', org: true, also: [] },
  { name: 'Joanna Faber and Julie King, How to Talk So Little Kids Will Listen', who: 'Parenting authors and workshop leaders', helps_with: 'Getting cooperation, settling fights and praise, from two to seven', site: '', books: ['how-to-talk'] },
];
// "books" are the folders and notes in the family's library that are this expert's own.
// A passage from anywhere else is nobody's here, and is never credited to an expert.
export const authorOf = (book) => EXPERTS.find((e) => e.books?.includes(book))?.name || null;
// The ways an expert may be named in a sentence.
export const callings = (e) => [...(e.org ? [e.name] : e.name.split(', ')[0].split(' and ').map((x) => x.split(' ').at(-1))), ...(e.also || [])];
export const namesIn = (text) => EXPERTS.filter((e) => callings(e).some((x) => new RegExp(`(?<![\\p{L}])${x}(?![\\p{L}])`, 'u').test(text))).map((e) => e.name);
// The only sites a question may be looked up on.
export const SITES = [...new Set(EXPERTS.map((e) => e.site).filter(Boolean)), 'good-inside.simplecast.com'].flatMap((s) => [s, `www.${s}`]);

const [BECKY, TINY, KARP, JAMIE, CARA, HARVARD, JANET, SUSIE, , EATER, SATTER, AAP, , CDC, FABER] = EXPERTS.map((e) => e.name);
const PLAY9 = 'https://developingchild.harvard.edu/resources/handouts-tools/brainbuildingthroughplay/';
// Ages are in months: from the first up to, but not including, the second.
const TIPS = [
  [9, 13, 'play', 'You do it, baby does it', 'Wave, blow a kiss or stick out your tongue, then wait for them to copy. When they start one, copy them back.', HARVARD, PLAY9],
  [9, 13, 'play', 'Where is it?', 'Make a sound with a noisy toy, then hide it behind your back or under a blanket and ask where it went. Make a big fuss when they find it.', HARVARD, PLAY9],
  [9, 13, 'play', 'Boom!', 'Take turns dropping a toy into a container and say “Boom!” when it lands. Then stay quiet and see if they say it.', HARVARD, PLAY9],
  [11, 24, 'play', 'Dump and fill', 'Give them bowls, boxes or a laundry basket and some socks or big toys to put in and tip out, again and again.', HARVARD, PLAY9],
  [11, 24, 'play', 'Cushion course', 'Put pillows and cushions on the floor between you, then call them over. They can climb, carry or stack them on the way.', HARVARD, PLAY9],
  [11, 24, 'play', 'It’s for you!', 'Hold a shoe or banana to your ear and pretend to chat. Then make it ring again and hand it over: “It’s for you!”', HARVARD, PLAY9],
  [12, 24, 'play', 'Posting game', 'Cut a slot in the lid of a tub and let them push big cards through it, then empty it and start again.', SUSIE, 'https://busytoddler.com/activities-for-1-year-olds/'],
  [6, 24, 'play', 'Time to explore alone', 'Set up a safe space with a few simple objects. Stay close, watch, and try not to interrupt while they are busy.', JANET, 'https://www.janetlansbury.com/2012/11/7-myths-that-discourage-independent-play/'],
  [24, 48, 'play', 'Follow the leader', 'Run, crawl, jump or tiptoe while they copy you. Then let them lead. It practices attention and self-control.', HARVARD, PLAY9],
  [24, 48, 'play', 'Freeze dance', 'Dance, then stop dead when the music stops. Starting and stopping is practice for controlling their body.', HARVARD, PLAY9],
  [24, 48, 'play', 'Laundry sort', 'Sort clothes by color or size together. When that is easy, sort them in a silly way.', HARVARD, PLAY9],
  [24, 48, 'play', 'Be the announcer', 'Describe what they are doing like a sports commentator, and ask “What will you do next?” It gives them words for it.', HARVARD, PLAY9],
  [24, 72, 'play', 'Ten minutes, no phone', 'Give one child ten to fifteen minutes alone with you. Put the phone away, let them choose the play, and just join in.', BECKY],
  [18, 60, 'feelings', 'Calm first, teach later', 'In the middle of it, get low and say very little. Help the body settle, name the feeling, and talk about what to do next time only once it has passed.', TINY],
  [18, 60, 'feelings', '“I won’t let you”', 'When they hit or grab, say “I won’t let you hit” and make it true by blocking the hand or moving the toy. The feeling is allowed. The hitting isn’t.', BECKY],
  [18, 48, 'feelings', 'Say it back before you answer', 'Repeat what they want in short phrases, with some feeling in your voice: “You want the car! You want it!” Give your own message after that.', KARP],
  [18, 60, 'feelings', 'After daycare', 'A meltdown at pickup often means they held it together all day. Check for hunger and tiredness, connect, then let them play freely.', TINY],
  [24, 84, 'feelings', 'Wish for it together', 'When the answer is no, give it to them in a wish: “I wish we had a billion more hours to play!” It shows you understand.', FABER],
  [24, 84, 'feelings', 'Let the shoe do the talking', 'Give the glove or shoe a silly voice: “I’m so empty! I need a foot!” A game often works where an order doesn’t.', FABER],
  [24, 84, 'feelings', 'Say what you see', 'Instead of “good job”, describe it: “You kept working on that button until it went through.”', FABER],
  [20, 48, 'potty', 'Tell, don’t ask', '“Do you need to go?” usually gets a no. Say “Come, it’s time to pee” at natural breaks: waking up, before leaving, and before and after meals. Then step back.', JAMIE],
  [20, 48, 'potty', 'When there’s an accident', 'Say what happened and where it goes, calmly: “You peed on the floor. Pee goes in the toilet.” Let them help clean up.', JAMIE],
  [20, 48, 'potty', 'Feet up for poops', 'Rest their feet on a stool with their knees above their hips, then give them some privacy.', JAMIE],
  [9, 15, 'food', 'Practice with a cup', 'Offer a small open cup and a straw at meals. Spills are how they learn.', EATER],
  [9, 60, 'food', 'You decide what, they decide how much', 'You choose what is served, when and where. They choose whether to eat it and how much.', SATTER],
  [24, 60, 'food', 'Keep refused foods around', 'Put a tiny piece beside foods they like and say nothing about it. Seeing, touching and smelling it all count as progress.', EATER],
  [10, 15, 'keep in mind', '12-month sleep regression', 'Around the first birthday, naps or nights may fall apart for a week or two. Rule out illness and teething, keep the routine the same, practice new moves in the daytime, and don’t rush to drop to one nap.', CARA, 'https://www.takingcarababies.com/blogs/regressions/12-month-sleep-regression'],
  [4, 12, 'keep in mind', 'No honey yet', 'Wait until after the first birthday, because honey can carry a germ that makes babies very ill.', CDC, 'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html'],
  [6, 48, 'keep in mind', 'Foods that choke', 'Popcorn, whole nuts, whole grapes and raw carrot sticks stay off the plate until at least age four.', AAP, 'https://www.healthychildren.org/English/health-issues/injuries-emergencies/Pages/Choking-Prevention.aspx'],
  [20, 60, 'keep in mind', 'Going backwards on the potty', 'A setback can follow a change such as a new classroom or sibling, and usually passes in days or weeks. Look for a physical cause first, such as constipation, then ease the stress and keep expectations clear and kind.', AAP, 'https://www.healthychildren.org/English/ages-stages/toddler/toilet-training/Pages/Regression.aspx'],
  [15, 44, 'keep in mind', 'Tantrums come in waves', 'They often peak at 18 to 24 months and again at about three and a half. Tiredness, hunger, sudden changes and too little time outside make them more likely.', KARP],
  [18, 60, 'keep in mind', 'When the baby starts moving', 'Expect new trouble once a baby can reach their toys. Keep limits steady, let the older child mind about it, and offer small jobs with the baby.', TINY],
].map(([from, to, kind, title, text, expert, url]) => ({ from, to, kind, title, text, expert, url }));

export const tipsFor = (months) => TIPS.filter((t) => months >= t.from && months < t.to);
