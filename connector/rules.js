// Safety checks that run on every plan, whichever assistant wrote it.
// They catch common mistakes. They cannot prove that a meal is safe.

const ALLERGENS = {
  egg: /\b(eggs?|omelet(te)?s?|frittatas?|quiches?|mayo(nnaise)?|meringues?|custards?|french toast|pancakes?|waffles?|aioli)\b/i,
  milk: /\b(milk|dairy|cheese\w*|yogh?urts?|butter|cream|custards?|paneer|ghee|kefir|ricotta|mozzarella|cheddar|parmesan|whey|casein|lactose|quesadillas?|pizzas?)\b/i,
  peanut: /\b(peanuts?|satay)\b/i,
  'tree nut': /\b(nuts?|almonds?|cashews?|walnuts?|pecans?|pistachios?|hazelnuts?|macadamias?|marzipan|pesto|nutella)\b/i,
  wheat: /\b(wheat|gluten|bread|toast|pasta|noodles?|spaghetti|macaroni|couscous|flour|crackers?|tortillas?|pancakes?|waffles?|cereals?|semolina|roti|chapati|naan|bagels?|muffins?|pizzas?|quesadillas?|seitan)\b/i,
  soy: /\b(soya?|tofu|edamame|tempeh|miso|tamari)\b/i,
  fish: /\b(fish|salmon|tuna|cod|tilapia|sardines?|anchov(y|ies)|trout|halibut)\b/i,
  shellfish: /\b(shellfish|shrimps?|prawns?|crabs?|lobsters?|clams?|mussels?|oysters?|scallops?)\b/i,
  sesame: /\b(sesame|tahini|hummus|halva)\b/i,
};

const ALIASES = [
  [/peanut/i, 'peanut'], [/tree ?nut|almond|cashew|walnut|pecan|pistachio|hazelnut|\bnuts?\b/i, 'tree nut'],
  [/egg(?!plant)/i, 'egg'], [/milk|dairy|lactose|cheese|yogh?urt/i, 'milk'], [/wheat|gluten|coeliac|celiac/i, 'wheat'],
  [/soy|tofu/i, 'soy'], [/shellfish|shrimp|prawn|crab|lobster/i, 'shellfish'], [/\bfish|salmon|tuna|\bcod\b/i, 'fish'],
  [/sesame|tahini/i, 'sesame'],
];

// [what to look for, what makes it acceptable, what to say]
const CHOKING = [
  [/\bpop ?corn\b/i, null, 'popcorn'],
  [/\b(corn|corn kernels?|sweetcorn)\b/i, /\b(corn (tortillas?|bread|meal|flour|starch)|creamed corn|puree)/i, 'whole corn kernels'],
  [/\bgrapes?\b/i, /quarter|lengthwise/i, 'grapes that are not quartered lengthwise'],
  [/\b(cherry|grape) tomato(es)?\b/i, /quarter|lengthwise/i, 'small tomatoes that are not quartered'],
  [/\b(whole|chopped) (nuts?|almonds?|cashews?|peanuts?|walnuts?)\b/i, null, 'whole or chopped nuts'],
  [/\b(hot ?dogs?|sausages?)\b/i, /lengthwise|crumbled|quarter/i, 'hot dogs or sausages in rounds'],
  [/\b(hard cand(y|ies)|marshmallows?|gummies|chewing gum)\b/i, null, 'sticky or hard sweets'],
  [/\braw (carrots?|apples?)\b/i, /grated/i, 'raw hard fruit or vegetables'],
];
const WHOLE_BEANS = /\b(beans?|chickpeas?|peas)\b/i;
const BEANS_OK = /mash|flatten|squash|smash|puree|blend|refried|hummus|green beans|snap peas/i;

const URGENT_ENGLISH = /not breathing|(trouble|difficulty|struggling|hard time) breathing|can'?t breathe|turn(ed|ing) blue|blue lips|seizure|unconscious|won'?t wake|can'?t wake|(is|was|started|still) choking|swallowed (a |some )?(button )?(battery|magnets?|pills?|bleach|medicine)|(face|lips?|tongue) (is |are )?swelling|swollen (face|lips?|tongue)/i;
const URGENT_SPANISH = /no (est[aá] respirando|respira|puede respirar)|(cuesta|dificultad para|trabajo|problemas para) respirar|se (est[aá] )?(ahog|atragant|asfixi)\p{L}*|(labios|cara) (azul|morad)\p{L}*|se (puso|pone|est[aá] poniendo) (azul|morad)\p{L}*|convulsi\p{L}*|inconsciente|no (se )?despierta|(se )?trag[oó] (una? |unos |unas )?(pila|bater[ií]a|im[aá]n|imanes|pastillas?|cloro|medicina)|(labios?|cara|lengua) (se le |est[aá]n? )?hinchad\p{L}*|se le (est[aá]n? )?hinch\p{L}* (los |la )?(labios?|cara|lengua)/iu;
export const EMERGENCY = { test: (text) => URGENT_ENGLISH.test(text) || URGENT_SPANISH.test(text) };

export function ageInMonths(birth, on = new Date()) {
  const [y, m, d] = birth.split('-').map(Number);
  return (on.getFullYear() - y) * 12 + on.getMonth() + 1 - m - (on.getDate() < d ? 1 : 0);
}

export function ageText(birth, on) {
  const m = ageInMonths(birth, on);
  const say = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (m < 24) return say(m, 'month');
  return say(Math.floor(m / 12), 'year') + (m % 12 ? ` ${say(m % 12, 'month')}` : '');
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function checkMeals(child, meals, on) {
  const problems = [];
  const months = ageInMonths(child.birth_date, on);
  if (months < 6 && meals.length) problems.push(`${child.name} is under six months old, so leave meals out of the plan.`);
  for (const meal of meals) {
    const text = [meal.name, ...meal.ingredients, meal.how_to_serve].join('. ');
    // "Egg-free pasta" and "no eggs" shouldn't count as egg.
    const present = text.replace(/\b[a-z]+[- ]free\b(?! range)|\b(no|without) (added )?[a-z]+\b/gi, ' ');
    for (const allergy of child.allergies) {
      const known = ALIASES.filter(([re]) => re.test(allergy)).map(([, key]) => key);
      const hit = known.map((k) => present.match(ALLERGENS[k])).find(Boolean)
        || present.match(new RegExp(`\\b${escapeRe(allergy.trim().replace(/s$/i, ''))}${known.length ? 's?\\b' : ''}`, 'i'));
      if (hit) problems.push(`"${meal.name}" mentions ${hit[0]}, and ${child.name} has a recorded allergy to ${allergy}.`);
    }
    if (months < 12 && /\bhoney\b/i.test(text)) problems.push(`"${meal.name}" contains honey, which is unsafe before a first birthday.`);
    if (months < 60) {
      for (const [bad, ok, label] of CHOKING) {
        if (bad.test(text) && !(ok && ok.test(text))) problems.push(`"${meal.name}" may include ${label}, a choking hazard for a young child.`);
      }
      if (months < 24 && WHOLE_BEANS.test(text) && !BEANS_OK.test(text)) problems.push(`"${meal.name}" includes beans or peas. Say how to mash or flatten them.`);
    }
  }
  return problems;
}
