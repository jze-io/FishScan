/**
 * The 10 species the classifier can recognise.
 * Order is meaningful: it mirrors `assets/labels.txt` (class index order).
 *
 * Content sourced from FishBase, FAO, BFAR/NFRDI, PCAARRD/DOST and FDA/EPA
 * dietary advice. Nutrient values are per 100 g raw, edible portion.
 */

export type Nutrient = { label: string; value: string };

export type Fish = {
  /** Route id, also the class index as a string. */
  id: string;
  /** Class index in labels.txt order. */
  index: number;
  /** Local market name — exactly as written in labels.txt. */
  name: string;
  englishName: string;
  scientificName: string;
  /** Short line shown under the name on the result screen. */
  tagline: string;
  description: string;
  nutrients: Nutrient[];
  benefits: string[];
  avoid: string[];
  /** Accent colour used by the UI for this species. */
  color: string;
  /** Optional note about market-name ambiguity. */
  note?: string;
};

export const FISH: Fish[] = [
  {
    id: 'bangus',
    index: 0,
    name: 'Bangus',
    englishName: 'Milkfish',
    scientificName: 'Chanos chanos',
    tagline: "The national fish — silvery, streamlined and available year-round",
    description:
      'A streamlined, silvery fish with an olive-green back, a small toothless mouth and a deeply forked tail. Market fish are usually 30–50 cm, though wild fish can exceed 1 m. It is the only living member of the family Chanidae and thrives in coastal marine, brackish and fresh water — fishponds, pens, cages and coastal waters — which is why it is sold fresh in every Philippine market all year long. Easy to recognise in a photo: large scales, no serrated belly scutes and a deeply forked caudal fin.',
    nutrients: [
      { label: 'Protein', value: '19.8 g' },
      { label: 'Calories', value: '143–148 kcal' },
      { label: 'Total fat', value: '~6.8 g (fattiest in the belly)' },
      { label: 'Vitamin B12', value: '~3.0–3.3 µg (≈136% DV)' },
      { label: 'Selenium', value: '87.2 µg' },
      { label: 'Vitamin D', value: '2–3 µg (80–110 IU)' },
      { label: 'Phosphorus', value: '~200 mg' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.111 g' },
    ],
    benefits: [
      'High-quality complete protein (~20 g per 100 g) for muscle maintenance and satiety at a moderate calorie cost.',
      'Excellent selenium (~87 µg — well above the 55 µg adult RDA), an antioxidant that also supports thyroid function.',
      'Good source of vitamin B12 (~3 µg), important for nerve function and red-blood-cell formation, especially for older adults.',
      'Supplies vitamin D and phosphorus, which support bone mineralisation.',
      'Its fat is mostly monounsaturated and still provides EPA/DHA, linked to lower cardiovascular risk.',
    ],
    avoid: [
      'Fish allergy — milkfish is a common cause of fish-allergy reactions; avoid it entirely if diagnosed.',
      'Gout or high uric acid — a moderate-purine fish; limit portion and frequency during flares.',
      'High cholesterol or heart disease on a lipid-restricted diet — the belly cut is fatty (~7 g fat, ~50 mg cholesterol); choose the leaner back meat and skip deep-fried versions.',
      'Hypertension or kidney disease — smoked (tinapa), dried and boneless bangus are very high in sodium; fresh bangus is low-sodium (~50 mg), so preparation matters.',
      'Toddlers — bones are soft and edible (good for calcium), but fried whole bangus is a choking hazard; debone and flake first.',
    ],
    color: '#3B82C4',
  },
  {
    id: 'dalagang-bukid',
    index: 1,
    name: 'Dalagang bukid',
    englishName: 'Redbelly yellowtail fusilier',
    scientificName: 'Caesio cuning',
    tagline: 'The "mountain maiden" — yellow tail, white-to-pink belly',
    description:
      'A medium, fusiform reef fish with a greyish-blue to blue-green back, a bright white-to-pink belly and a large, conspicuous yellow tail. Usually sold at 25–40 cm, it schools over coastal rocky and coral reefs at 1–60 m depth and is caught year-round with drive-in nets, traps and gillnets — more abundant in Visayas and Mindanao markets. Confirm it in a photo by the yellow forked tail, pale belly and the dusky red flush on the lower flank. Do not confuse it with yellowtail scad (kalapato) or yellowspotted trevally (talakitok).',
    nutrients: [
      { label: 'Protein', value: '19.1 g' },
      { label: 'Total fat', value: '~1–2 g (lean)' },
      { label: 'Vitamin A', value: '85.9 µg' },
      { label: 'Selenium', value: '37 µg' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.130 g' },
      { label: 'Calcium', value: '40 mg' },
      { label: 'Iron', value: '0.63 mg' },
      { label: 'Zinc', value: '0.99 mg' },
    ],
    benefits: [
      'Lean, high-quality protein (~19 g per 100 g) with very little saturated fat — good everyday protein for weight management.',
      'Supplies EPA/DHA (~0.13 g per 100 g) for heart and brain health.',
      'Vitamin A (~86 µg RAE) is among the higher values for common Philippine market fish — supports vision and immunity.',
      'Selenium and zinc back up antioxidant defence and immune function.',
      'Low calorie density suits diabetics and heart patients on calorie-restricted diets.',
    ],
    avoid: [
      'Fish allergy — avoid.',
      'Pregnant women and children in ciguatera-prone reef areas — as a reef species it can carry ciguatoxin risk (lower than large reef predators, but avoid reef fish from outbreak areas).',
      'Gout or hyperuricemia — moderate purines; limit during flares.',
      'Children — small fusiliers are often eaten whole and the fine spines can be a choking hazard.',
      'Hypertension — salted and dried preparations are high in sodium.',
    ],
    color: '#E8A33D',
  },
  {
    id: 'budboron',
    index: 2,
    name: 'Budboron',
    englishName: 'Shortfin scad',
    scientificName: 'Decapterus macrosoma',
    tagline: 'Tiny tuna-like scad with a black opercular spot and finlets',
    description:
      'A slender, nearly circular-in-cross-section pelagic fish — metallic blue above, silvery below — with a small black spot on the gill cover, a separate finlet behind the dorsal and anal fins, and a row of hard scutes along the rear lateral line. Common market size is 20–25 cm. It forms large schools over reef slopes and open coastal water and is sold fresh, salted or dried year-round. Photo cue: "a very small tuna with a black spot on the cheek and finlets".',
    nutrients: [
      { label: 'Protein', value: '20.4 g' },
      { label: 'Calcium', value: '252 mg (very high — bones are eaten)' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.221 g' },
      { label: 'Selenium', value: '73.4 µg' },
      { label: 'Iron', value: '2.71 mg' },
      { label: 'Zinc', value: '1.31 mg' },
      { label: 'Vitamin A', value: '48.8 µg' },
      { label: 'Calories', value: '~124 kcal' },
    ],
    benefits: [
      'Among the best omega-3-per-peso fish in Philippine markets (~0.22 g EPA+DHA per 100 g) — cardiovascular and brain benefits.',
      'Exceptionally high calcium (~252 mg per 100 g) when eaten with the bones — valuable for children and the elderly.',
      'Rich in selenium (~73 µg) and iron (~2.7 mg) for antioxidant protection and oxygen transport.',
      'High protein at low cost, which helps address protein-energy malnutrition.',
      'Vitamin A supports night vision and mucosal immunity.',
    ],
    avoid: [
      'Gout or high uric acid — small pelagics are relatively high in purines; limit during flares.',
      'Hypertension or kidney disease — the common tuyo/daing (dried, salted) form is very high in sodium; the fresh form is fine in moderation.',
      'Anyone sensitive to histamine — scads are prone to scombroid (histamine) poisoning if chilled poorly; discard fish with an abnormally strong ammonia or pepper taste.',
      'Children and elderly — eaten whole; scutes, fin rays and small spines can scratch or choke.',
      'Fish allergy — avoid.',
    ],
    color: '#4FA3A5',
    note: 'Market name is ambiguous: BFAR and FishSource also list "bodboron/budboron" for bullet tuna (Auxis rochei), and other Decapterus scads carry the same name.',
  },
  {
    id: 'pakol',
    index: 3,
    name: 'Pakol',
    englishName: 'Yellowmargin triggerfish',
    scientificName: 'Pseudobalistes flavimarginatus',
    tagline: 'Oval, leathery, with a locked "trigger" dorsal spine',
    description:
      'An oval, strongly laterally compressed fish with leathery plate-like scales, a small terminal mouth with beak-like fused teeth, and the characteristic first dorsal spine locked in place by a second "trigger" spine. Commonly 20–40 cm, it lives on coastal to inner reefs, lagoons and silty or sandy bottoms at 2–50 m, usually solitary or in pairs, and is caught year-round by hook-and-line, drive-in nets and traps. Photo cue: deep oval body, big eye set high, prominent trigger spine and often yellow margins on the fins.',
    nutrients: [
      { label: 'Protein', value: '18.7 g' },
      { label: 'Total fat', value: '~1–2 g (lean)' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.110 g' },
      { label: 'Selenium', value: '42.7 µg' },
      { label: 'Calcium', value: '35.3 mg' },
      { label: 'Iron', value: '0.60 mg' },
      { label: 'Zinc', value: '1.13 mg' },
      { label: 'Vitamin A', value: '26.4 µg' },
    ],
    benefits: [
      'Lean, high-quality protein (~19 g per 100 g) at low calorie density.',
      'Moderate omega-3 (~0.11 g per 100 g) for heart and cognitive health.',
      'Selenium (~43 µg) gives antioxidant protection; zinc supports immunity.',
      'Low in mercury relative to large predatory fish — it is a mid-trophic reef consumer.',
      'Provides some vitamin A and phosphorus for vision and bone health.',
    ],
    avoid: [
      'Ciguatera risk — the most important caveat. FishBase records this species as "ciguatoxic in certain areas". Pregnant or breastfeeding women, children and infants should avoid reef triggerfish from areas with known outbreaks, and it must never be eaten raw.',
      'Fish allergy — avoid. (The tough, bony skin is usually peeled, and some people react to it.)',
      'Gout or hyperuricemia — moderate purines; limit during flares.',
      'Children and elderly — very hard, sharp dorsal spines and bony skin plates are a cutting and choking hazard, and the flesh is firm and hard to chew.',
      'Hypertension — avoid large amounts of the salted or dried (bulad) form.',
    ],
    color: '#8B6F47',
    note: 'Triggerfish family (Balistidae); FishBase also records "pakol" for other triggerfish and for the filefish Pseudomonacanthus macrurus, so species-level ID from a photo is not guaranteed.',
  },
  {
    id: 'tulay',
    index: 4,
    name: 'Tulay',
    englishName: 'Yellowstripe scad',
    scientificName: 'Selaroides leptolepis',
    tagline: 'Small slim scad with a yellow horizontal stripe',
    description:
      'A small, compressed inshore fish: silvery with a distinct yellow horizontal stripe along the flank, a forked tail and a smooth posterior lateral line with a few small scutes. Common market size is only 10–15 cm. It forms large demersal schools over soft or sandy-mud bottoms in shallow coastal and estuarine water and is sold year-round. Photo cue: noticeably smaller than galunggong, slim, with a yellow (not dark) stripe — the alternative tulay, bigeye scad, is deeper-bodied with a very large eye.',
    nutrients: [
      { label: 'Protein', value: '19.9 g' },
      { label: 'Total fat', value: '~1.5 g (lean)' },
      { label: 'Calcium', value: '107 mg' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.184 g' },
      { label: 'Vitamin A', value: '81.4 µg' },
      { label: 'Selenium', value: '32.1 µg' },
      { label: 'Iron', value: '1.24 mg' },
      { label: 'Zinc', value: '1.50 mg' },
    ],
    benefits: [
      'Good omega-3 content (~0.18 g per 100 g) for cardiovascular protection and fetal brain development.',
      'Calcium ~107 mg per 100 g — higher than most fish when eaten with bones — for bone and teeth health.',
      'Vitamin A ~81 µg supports vision and immunity.',
      'Selenium and iron help prevent iron-deficiency anaemia and support antioxidant defence.',
      'Low-fat and high-protein, suitable for weight and blood-pressure management when cooked fresh.',
    ],
    avoid: [
      'Children and elderly — eaten whole with many fine bones; a real choking or throat-scratch risk, so debone carefully for small children.',
      'Gout or high uric acid — small pelagics are high-purine; limit during flares.',
      'Hypertension or kidney disease — dried or salted tulay/tuyo is very high in sodium; avoid or strictly limit it.',
      'Histamine (scombroid) risk — scads are a documented histamine fish; discard fish with a strong peppery or ammonia odour.',
      'Fish allergy — avoid.',
    ],
    color: '#D9B44A',
    note: 'FishBase records "tulay" for at least six species; in Mindanao and Sulu markets it often means bigeye scad (Selar crumenophthalmus), and torpedo scad (Megalaspis cordyla) is also called tulay by some groups.',
  },
  {
    id: 'bilong-bilong',
    index: 5,
    name: 'Bilong-bilong',
    englishName: 'Moonfish',
    scientificName: 'Mene maculata',
    tagline: 'Round as the moon, mirror-silver, flat like a coin',
    description:
      'Extremely distinctive: a very deep, almost triangular, razor-thin compressed silvery body with a sharp-edged breast keel, a long low anal fin and two rows of round dark blue-grey spots above and below the lateral line. Usually 15–20 cm, it lives in deeper coastal water over the shelf (50–200 m), often in schools, and is taken mainly by trawl and beach seine. Marketed fresh and dried year-round and famous for drying easily without salting — it is the classic bulad fish.',
    nutrients: [
      { label: 'Protein', value: '19.4 g (up to 20.7 g)' },
      { label: 'Calories', value: '~126 kcal' },
      { label: 'Total fat', value: '~4.7 g' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.205 g' },
      { label: 'Selenium', value: '17.5 µg' },
      { label: 'Calcium', value: '27.4 mg' },
      { label: 'Vitamin A', value: '43.9 µg' },
      { label: 'Iron', value: '0.48 mg' },
    ],
    benefits: [
      'Good protein (~19–21 g per 100 g) at a moderate calorie cost.',
      'Decent omega-3 (~0.2 g per 100 g) for heart rhythm, blood pressure and infant brain and eye development.',
      'Vitamin A (~44 µg) supports vision, skin and immunity.',
      'Provides selenium and zinc as antioxidant cofactors.',
      'Dried form is a cheap, shelf-stable protein source in rural diets.',
    ],
    avoid: [
      'Hypertension or kidney disease — the ubiquitous dried/salted form is very high in sodium; the fresh form is low-sodium.',
      'Gout or hyperuricemia — small whole fish are relatively high in purines; limit during flares.',
      'Children — eaten whole including the spine and fine bones (a calcium benefit, but a genuine choking hazard).',
      'Histamine risk — dried fish stored poorly can cause scombroid-type reactions.',
      'Fish allergy — avoid.',
    ],
    color: '#7C8FA6',
  },
  {
    id: 'barilis',
    index: 6,
    name: 'Barilis',
    englishName: 'Yellowfin tuna',
    scientificName: 'Thunnus albacares',
    tagline: 'Torpedo-shaped tuna with bright yellow finlets',
    description:
      'A large, torpedo-shaped tuna with a dark metallic-blue back, a silvery belly and bright yellow second dorsal and anal fins plus yellow finlets. Market fish are typically 5–15 kg. It is an offshore pelagic, migratory, warm-water species caught year-round in the Philippines, with peak landings in the first half of the year, and sold fresh (whole or as loin), frozen, dried or smoked. Photo cue: streamlined body, deeply forked crescent tail and yellow finlets — bigger and more "tuna-shaped" than tulingan.',
    nutrients: [
      { label: 'Protein', value: '23.4–24.4 g' },
      { label: 'Calories', value: '~109 kcal' },
      { label: 'Total fat', value: '~0.5–1 g' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.24–0.35 g' },
      { label: 'Vitamin B12', value: '4.2 µg (≈175% DV)' },
      { label: 'Vitamin D', value: '3.8 µg (≈150 IU)' },
      { label: 'Selenium', value: '36.5–90 µg' },
      { label: 'Iron', value: '~2.8 mg' },
    ],
    benefits: [
      'Very high protein (~24 g per 100 g) with almost no carbohydrate — excellent for muscle repair and satiety.',
      'Long-chain omega-3s (EPA+DHA ~0.25–0.35 g) lower triglycerides and support heart rhythm, blood pressure and infant brain and retinal development.',
      'Vitamin B12 (~4 µg) and vitamin D (~3.8 µg) — nerve health, red-cell formation and calcium absorption; vitamin D is scarce in the Filipino diet.',
      'Selenium plus niacin and potassium for antioxidant and metabolic support.',
      'One of the better sources of haem iron among Philippine market fish.',
    ],
    avoid: [
      'Mercury — the key species-specific caution. FDA/EPA places yellowfin tuna in "Good Choices": only 1 serving (4 oz) per week for women who are or may become pregnant, breastfeeding mothers and children. If the fish is actually bigeye tuna, FDA lists it under "Choices to Avoid" for those groups.',
      'Gout or high uric acid — tuna is among the highest-purine fish; avoid during attacks and keep portions small otherwise.',
      'Fish allergy — tuna is a common fish-allergen source; avoid if allergic.',
      'Hypertension or kidney disease — fresh tuna is low-sodium, but dried, smoked and salted tuna is very high in sodium and also high in potassium and phosphorus, which kidney patients must limit.',
      'Scombroid risk — improperly chilled tuna can cause histamine poisoning; buy from chilled displays and cook promptly.',
      'Chronic liver or kidney disease on a protein restriction — moderate large tuna portions.',
    ],
    color: '#2F6DB5',
    note: 'In Cebu and Visayas markets the same word can cover bigeye tuna (Thunnus obesus) and longtail tuna (Thunnus tonggol) — which matters, because bigeye is on the FDA avoid list for pregnant women and children.',
  },
  {
    id: 'tulingan',
    index: 7,
    name: 'Tulingan',
    englishName: 'Mackerel tuna',
    scientificName: 'Euthynnus affinis',
    tagline: 'Small striped tuna — the classic scombroid fish',
    description:
      'A streamlined, muscular coastal tuna: dark metallic blue or black above with oblique dark stripes or blotches above the lateral line, silvery below, with finlets behind the dorsal and anal fins. Commonly 30–50 cm and 1–3 kg. It is a shelf-edge, coastal schooling species caught year-round with peaks in the warmer months, sold fresh whole, frozen and as tulingang tuyo (dried). Photo cue: a small tuna shape with a patterned back and forked tail — no long yellow finlets, far smaller than yellowfin.',
    nutrients: [
      { label: 'Protein', value: '23.1 g' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.235 g' },
      { label: 'Selenium', value: '70.6 µg' },
      { label: 'Vitamin B12', value: '2–4 µg (approx.)' },
      { label: 'Vitamin D', value: '2–4 µg (approx.)' },
      { label: 'Iron', value: '2.28 mg' },
      { label: 'Phosphorus', value: '~250 mg' },
      { label: 'Zinc', value: '0.41 mg' },
    ],
    benefits: [
      'High protein (~23 g per 100 g) with moderate fat — good for growth, satiety and sport nutrition.',
      'Omega-3 EPA+DHA (~0.24 g) for triglyceride lowering, inflammation control and fetal brain and eye development.',
      'Selenium (~71 µg) is far above the RDA — antioxidant and thyroid support.',
      'Rich in B-vitamins (B12, niacin, B6) for energy metabolism and nerve function.',
      'A good source of iron and zinc, useful for anaemia-prone groups.',
    ],
    avoid: [
      'Mercury — small tunas sit in the FDA middle tier: for women who are or may become pregnant, breastfeeding mothers and children, treat tulingan as a "Good Choice" of at most 1 serving (4 oz) per week, and vary the species you eat.',
      'Gout or high uric acid — mackerel-family fish are very high in purines, a classic dietary trigger; avoid during flares.',
      'Scombroid (histamine) poisoning — the classic scombroid fish; it must be kept on ice from catch to cooking. Flushing, headache or diarrhoea after eating means: seek care.',
      'Fish allergy — avoid; tuna is a common allergen.',
      'Hypertension or chronic kidney disease — high purine load plus potassium and phosphorus; dried and salted tulingan adds a lot of sodium on top.',
    ],
    color: '#1F4E79',
    note: 'BFAR also maps "tulingan" to bullet tuna (Auxis rochei) and frigate tuna (Auxis thazard) — the three are hard to separate in market photos.',
  },
  {
    id: 'hiwas',
    index: 8,
    name: 'Hiwas',
    englishName: 'Moonfish',
    scientificName: 'Mene maculata',
    tagline: 'Coin-flat and mirror-silver — often confused with sapsap',
    description:
      'The same fish as bilong-bilong: a deep, mirror-silver, razor-thin body shaped like a half-moon, with a sharp keel on the belly, a long low anal fin and rows of small dark spots along the flanks. Usually 15–20 cm, it lives in deeper coastal, muddy-salty water (50–200 m), schools near the bottom and is trawled or beach-seined — sold fresh and dried year-round. Photo cue: "coin-flat, round, silvery with dark spot rows and a protruding belly keel". Markets distinguish it from sapsap (ponyfish), which is flatter in profile with a protrusible mouth and no belly keel.',
    nutrients: [
      { label: 'Protein', value: '19.4 g (up to 20.7 g)' },
      { label: 'Calories', value: '~126 kcal' },
      { label: 'Total fat', value: '~4.7 g' },
      { label: 'Omega-3 (EPA+DHA)', value: '0.205 g' },
      { label: 'Selenium', value: '17.5 µg' },
      { label: 'Calcium', value: '27.4 mg' },
      { label: 'Vitamin A', value: '43.9 µg' },
      { label: 'Iron', value: '0.48 mg' },
    ],
    benefits: [
      'Lean-to-moderate fat with high protein (~19–21 g per 100 g) — a good everyday protein.',
      'Omega-3 ~0.2 g per 100 g supports heart health and infant brain and retinal development.',
      'Vitamin A (~44 µg) for vision and immune integrity.',
      'Selenium and zinc for antioxidant defence.',
      'Inexpensive and often dried — an accessible protein and calcium source when eaten whole.',
    ],
    avoid: [
      'Hypertension or kidney disease — dried and salted versions are high in sodium; the fresh form is low-sodium.',
      'Gout or hyperuricemia — whole small fish are moderately high in purines; limit during flares.',
      'Children and elderly — eaten whole with fine bones (a calcium benefit, but a choking or scratch hazard).',
      'Histamine risk — in dried or poorly chilled product.',
      'Fish allergy — avoid.',
    ],
    color: '#9AA7B4',
    note: 'The name "hiwas" is genuinely ambiguous: most sources say moonfish (Mene maculata), but FishBase and several glossaries also apply it to ponyfish/slipmouths (Leiognathus spp., "sapsap"). Photos sold as hiwas in markets are not always the same fish, so treat this label as a market name rather than a strict species ID.',
  },
  {
    id: 'tilapia',
    index: 9,
    name: 'Tilapia',
    englishName: 'Nile tilapia',
    scientificName: 'Oreochromis niloticus',
    tagline: 'Freshwater staple — look for the barred tail fin',
    description:
      'A deep-bodied, laterally compressed cichlid, greyish-olive with a silvery belly. The key field mark is the regular vertical dark bars on the caudal (tail) fin, present at all life stages; males may be bluish-pink with a dark throat. Market fish are typically 15–25 cm and 200–400 g. It is a freshwater fish raised in ponds, cages and irrigation canals nationwide — Laguna de Bay, Batangas, Bulacan, Mindanao — and is available year-round, with heavy harvests around December to February.',
    nutrients: [
      { label: 'Protein', value: '17.7–20.1 g' },
      { label: 'Calories', value: '96 kcal' },
      { label: 'Total fat', value: '1.7 g' },
      { label: 'Selenium', value: '42–279 µg (wide range across studies)' },
      { label: 'Zinc', value: '5.76 mg' },
      { label: 'Vitamin B12', value: '1.9–2.4 µg' },
      { label: 'Phosphorus', value: '170–200 mg' },
      { label: 'Omega-3 (EPA+DHA)', value: '~0.144 g' },
    ],
    benefits: [
      'Very lean, high-quality protein (18–20 g per 100 g) at only ~96 kcal — ideal for weight management and diabetes-friendly diets.',
      'Notably low in mercury: FDA lists tilapia among "Best Choices" (2–3 servings per week).',
      'Selenium is a standout nutrient — antioxidant and thyroid support.',
      'Provides B12, phosphorus and potassium for nerve, bone and blood-pressure physiology.',
      'Supplies modest omega-3s and is low in saturated fat — part of a heart-healthy dietary pattern.',
    ],
    avoid: [
      'Fish allergy — tilapia is a recognised fish allergen; avoid if diagnosed.',
      'Gout or high uric acid — moderate purine fish; small portions are acceptable in remission but limit it during attacks.',
      'Chronic kidney disease — tilapia is relatively high in phosphorus and potassium compared with some white fish; renal patients should portion-control and coordinate with a dietitian.',
      'Hypertension — fresh tilapia is low-sodium (~52 mg), but fried, dried or salted tilapia adds substantial sodium.',
      'Anyone relying on it as their only fish — tilapia is very low in omega-3 compared with bangus, tuna or sardines, so pair it with other fish.',
      'Young children — fried whole tilapia has many fine bones; debone or choose fillets.',
    ],
    color: '#5B8C5A',
    note: 'Red tilapia sold in markets is usually a hybrid of O. mossambicus × O. niloticus.',
  },
];

/** Class index → fish, matching labels.txt exactly. */
export const FISH_BY_INDEX: Fish[] = [...FISH].sort((a, b) => a.index - b.index);

export function getFishByIndex(index: number): Fish | undefined {
  return FISH_BY_INDEX[index];
}
