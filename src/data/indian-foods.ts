/**
 * Indian food database — seed source for `prisma/seed.ts`.
 *
 * ⚠️  HONESTY NOTE ON THE NUMBERS
 * These are **approximate** values for a *typical home preparation*, adapted to
 * the per-100 g convention used by the Indian Food Composition Tables (IFCT
 * 2017, ICMR-NIN) and the ICMR-NIN Dietary Guidelines for Indians (2024).
 * They are NOT verbatim transcriptions of any published table: regional recipes
 * vary widely in oil, sugar and portion, so a dish cooked in your kitchen will
 * differ. Values are labelled "approximate" everywhere they surface in the UI.
 *
 * Units (all per 100 g of the food *as eaten* — cooked, with typical oil):
 *   calories kcal · protein g · carbs g · fat g · fibre g · iron mg · calcium mg
 *
 * `servingGrams` is the weight of one unit of `servingLabel`, so a log entry of
 * `servings: 2, servingLabel: "1 katori"` is 2 × servingGrams grams.
 *
 * `tags` drive the rule-based scoring engine (src/lib/diet/score.ts):
 *   whole-grain · refined · leafy-green · iron-rich · calcium-rich · fermented ·
 *   fried · sugary · ultra-processed · hydrating · magnesium-rich · egg · fat
 */

export type FoodGroupName =
  | 'CEREALS_MILLETS'
  | 'PULSES_LEGUMES'
  | 'VEGETABLES'
  | 'LEAFY_GREENS'
  | 'FRUITS'
  | 'DAIRY_CURD'
  | 'NUTS_SEEDS'
  | 'EGGS_MEAT_FISH'
  | 'FATS_OILS'
  | 'SUGARY_PROCESSED'
  | 'BEVERAGES'
  | 'CONDIMENTS';

export type RegionName = 'NORTH' | 'SOUTH' | 'EAST' | 'WEST' | 'NORTHEAST' | 'ALL';

export interface SeedFood {
  name: string;
  nameHi?: string;
  nameBn?: string;
  foodGroup: FoodGroupName;
  region: RegionName;
  isVegan: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  iron: number;
  calcium: number;
  servingLabel: string;
  servingGrams: number;
  tags: string[];
  source: string;
}

export const FOOD_SOURCE = 'IFCT 2017 / ICMR-NIN 2024, approximate';

/** Rows that are never vegan regardless of their group (ghee, curd, eggs, meat). */
const NON_VEGAN_GROUPS: FoodGroupName[] = ['DAIRY_CURD', 'EGGS_MEAT_FISH'];

type Row = readonly [
  name: string,
  group: FoodGroupName,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  fibre: number,
  iron: number,
  calcium: number,
  servingLabel: string,
  servingGrams: number,
  tags: string[],
  region?: RegionName,
];

/**
 * The table. Ordered by food group so gaps are easy to spot.
 * Target from the spec: at least 150 items — this table holds 180+.
 */
export const FOOD_ROWS: readonly Row[] = [
  // ── Cereals, millets & grain preparations ────────────────────────────────
  ['Roti (whole wheat)', 'CEREALS_MILLETS', 297, 9.6, 46, 8.6, 9.0, 3.9, 34, '1 roti', 35, ['whole-grain', 'iron-rich'], 'NORTH'],
  ['Phulka (dry roti)', 'CEREALS_MILLETS', 260, 8.5, 40, 6.0, 8.0, 3.5, 30, '1 piece', 30, ['whole-grain', 'iron-rich'], 'NORTH'],
  ['Tandoori roti', 'CEREALS_MILLETS', 300, 9.0, 48, 7.5, 7.5, 3.8, 32, '1 piece', 60, ['whole-grain'], 'NORTH'],
  ['Paratha (plain)', 'CEREALS_MILLETS', 330, 7.0, 40, 15.0, 4.0, 2.5, 25, '1 piece', 70, ['whole-grain'], 'NORTH'],
  ['Naan', 'CEREALS_MILLETS', 310, 9.0, 50, 6.5, 2.5, 2.5, 30, '1 piece', 90, [], 'NORTH'],
  ['Poori', 'CEREALS_MILLETS', 400, 7.0, 45, 21.0, 3.0, 2.5, 22, '1 piece', 35, ['fried'], 'NORTH'],
  ['White rice (cooked)', 'CEREALS_MILLETS', 130, 2.7, 28, 0.3, 0.4, 0.2, 10, '1 katori', 150, ['refined']],
  ['Brown rice (cooked)', 'CEREALS_MILLETS', 140, 3.0, 27, 1.0, 1.8, 0.6, 10, '1 katori', 150, ['whole-grain']],
  ['Jeera rice', 'CEREALS_MILLETS', 180, 3.2, 30, 5.5, 0.8, 0.5, 12, '1 katori', 150, ['refined']],
  ['Veg pulao', 'CEREALS_MILLETS', 190, 4.5, 30, 6.0, 1.5, 1.2, 20, '1 katori', 150, ['refined']],
  ['Veg biryani', 'CEREALS_MILLETS', 210, 6.0, 30, 7.5, 1.8, 1.5, 25, '1 katori', 150, ['refined'], 'SOUTH'],
  ['Lemon rice', 'CEREALS_MILLETS', 195, 3.5, 32, 6.0, 1.0, 0.8, 15, '1 katori', 150, ['refined'], 'SOUTH'],
  ['Curd rice', 'CEREALS_MILLETS', 150, 4.0, 22, 5.0, 0.5, 1.0, 80, '1 katori', 150, ['fermented'], 'SOUTH'],
  ['Idli', 'CEREALS_MILLETS', 130, 4.0, 24, 0.5, 1.0, 0.8, 15, '1 piece', 60, ['fermented'], 'SOUTH'],
  ['Plain dosa', 'CEREALS_MILLETS', 165, 4.0, 28, 4.5, 1.2, 1.0, 18, '1 piece', 80, ['fermented'], 'SOUTH'],
  ['Masala dosa', 'CEREALS_MILLETS', 190, 4.5, 30, 6.5, 1.8, 1.3, 22, '1 piece', 120, ['fermented'], 'SOUTH'],
  ['Rava dosa', 'CEREALS_MILLETS', 175, 4.0, 29, 5.0, 1.0, 1.0, 16, '1 piece', 85, ['refined'], 'SOUTH'],
  ['Uttapam', 'CEREALS_MILLETS', 160, 4.5, 26, 4.5, 1.4, 1.2, 20, '1 piece', 90, ['fermented'], 'SOUTH'],
  ['Ragi dosa', 'CEREALS_MILLETS', 150, 3.8, 28, 2.5, 2.5, 2.0, 60, '1 piece', 80, ['whole-grain', 'iron-rich', 'calcium-rich'], 'SOUTH'],
  ['Ragi mudde', 'CEREALS_MILLETS', 140, 3.0, 30, 1.0, 3.0, 2.2, 120, '1 ball', 120, ['whole-grain', 'calcium-rich', 'iron-rich'], 'SOUTH'],
  ['Ragi porridge (malt)', 'CEREALS_MILLETS', 120, 2.8, 24, 1.5, 2.5, 1.8, 90, '1 katori', 150, ['whole-grain', 'calcium-rich'], 'SOUTH'],
  ['Poha (flattened rice)', 'CEREALS_MILLETS', 160, 3.0, 30, 3.5, 1.5, 1.5, 12, '1 katori', 150, ['refined', 'iron-rich'], 'WEST'],
  ['Upma (rava)', 'CEREALS_MILLETS', 170, 4.5, 25, 6.0, 1.5, 1.2, 18, '1 katori', 150, ['refined'], 'SOUTH'],
  ['Besan chilla', 'CEREALS_MILLETS', 200, 8.0, 22, 9.0, 3.0, 2.5, 30, '1 piece', 60, ['iron-rich'], 'NORTH'],
  ['Moong dal chilla', 'CEREALS_MILLETS', 150, 8.0, 20, 3.5, 3.0, 2.0, 30, '1 piece', 60, ['iron-rich'], 'NORTH'],
  ['Dalia (wheat porridge)', 'CEREALS_MILLETS', 130, 4.5, 24, 1.5, 3.2, 1.8, 20, '1 katori', 150, ['whole-grain'], 'NORTH'],
  ['Oats porridge', 'CEREALS_MILLETS', 120, 4.0, 20, 2.5, 3.0, 1.2, 40, '1 katori', 150, ['whole-grain']],
  ['White bread', 'CEREALS_MILLETS', 265, 8.0, 50, 3.5, 2.0, 1.5, 60, '1 slice', 30, ['refined']],
  ['Brown bread', 'CEREALS_MILLETS', 250, 9.0, 45, 4.0, 5.0, 2.2, 70, '1 slice', 30, ['whole-grain']],
  ['Pav (white bun)', 'CEREALS_MILLETS', 280, 8.0, 52, 4.0, 2.0, 1.5, 25, '1 piece', 45, ['refined'], 'WEST'],
  ['Vermicelli upma', 'CEREALS_MILLETS', 165, 4.0, 28, 4.5, 1.2, 1.2, 15, '1 katori', 150, ['refined'], 'SOUTH'],
  ['Millet khichdi', 'CEREALS_MILLETS', 160, 6.0, 26, 3.5, 2.5, 2.0, 25, '1 katori', 150, ['whole-grain', 'iron-rich']],
  ['Jowar bhakri', 'CEREALS_MILLETS', 270, 8.5, 50, 4.0, 6.0, 3.5, 30, '1 piece', 45, ['whole-grain', 'iron-rich'], 'WEST'],
  ['Bajra roti', 'CEREALS_MILLETS', 275, 9.0, 48, 4.5, 6.5, 4.0, 35, '1 piece', 45, ['whole-grain', 'iron-rich'], 'WEST'],
  ['Makki roti', 'CEREALS_MILLETS', 280, 8.0, 50, 5.0, 5.5, 2.5, 15, '1 piece', 60, ['whole-grain'], 'NORTH'],
  ['Khakhra', 'CEREALS_MILLETS', 320, 11.0, 55, 5.0, 8.0, 3.0, 40, '1 piece', 20, ['whole-grain'], 'WEST'],
  ['Boiled sweet corn', 'CEREALS_MILLETS', 110, 3.5, 22, 1.2, 2.5, 0.5, 5, '1 piece', 150, ['whole-grain']],
  ['Veg sewai (rice noodles)', 'CEREALS_MILLETS', 140, 2.5, 30, 0.5, 0.6, 0.4, 10, '1 katori', 150, ['refined'], 'EAST'],
  ['Mishti doi (sweet curd)', 'CEREALS_MILLETS', 160, 3.5, 26, 4.5, 0, 0.2, 130, '1 katori', 100, ['fermented', 'sugary'], 'EAST'],

  // ── Pulses, legumes & dals ───────────────────────────────────────────────
  ['Toor dal (cooked)', 'PULSES_LEGUMES', 120, 5.5, 18, 2.5, 3.5, 1.8, 25, '1 katori', 150, ['iron-rich']],
  ['Moong dal (cooked)', 'PULSES_LEGUMES', 105, 6.0, 17, 1.0, 3.0, 1.6, 20, '1 katori', 150, ['iron-rich']],
  ['Masoor dal (cooked)', 'PULSES_LEGUMES', 115, 6.5, 18, 1.5, 3.2, 2.5, 20, '1 katori', 150, ['iron-rich'], 'EAST'],
  ['Chana dal (cooked)', 'PULSES_LEGUMES', 125, 6.5, 19, 2.5, 4.0, 2.2, 25, '1 katori', 150, ['iron-rich']],
  ['Urad dal (cooked)', 'PULSES_LEGUMES', 120, 7.0, 18, 1.5, 3.5, 2.5, 25, '1 katori', 150, ['iron-rich']],
  ['Rajma (cooked)', 'PULSES_LEGUMES', 140, 7.5, 22, 1.5, 6.0, 2.8, 50, '1 katori', 150, ['iron-rich'], 'NORTH'],
  ['Chole (cooked chickpeas)', 'PULSES_LEGUMES', 150, 7.0, 24, 2.5, 6.5, 2.5, 45, '1 katori', 150, ['iron-rich'], 'NORTH'],
  ['Lobia (black-eyed peas)', 'PULSES_LEGUMES', 130, 7.5, 21, 1.2, 5.5, 3.0, 40, '1 katori', 150, ['iron-rich']],
  ['Sambar', 'PULSES_LEGUMES', 90, 4.0, 13, 2.5, 3.0, 1.5, 35, '1 katori', 150, ['iron-rich'], 'SOUTH'],
  ['Rasam', 'PULSES_LEGUMES', 45, 1.5, 7, 1.0, 1.2, 0.6, 15, '1 katori', 150, [], 'SOUTH'],
  ['Kadhi (besan + curd)', 'PULSES_LEGUMES', 110, 4.5, 10, 5.5, 1.0, 1.0, 90, '1 katori', 150, ['fermented', 'calcium-rich'], 'WEST'],
  ['Dal makhani', 'PULSES_LEGUMES', 180, 7.0, 20, 8.0, 5.0, 2.4, 50, '1 katori', 150, ['iron-rich'], 'NORTH'],
  ['Dal fry', 'PULSES_LEGUMES', 140, 6.0, 18, 4.5, 3.8, 2.0, 28, '1 katori', 150, ['iron-rich']],
  ['Moong sprouts (raw)', 'PULSES_LEGUMES', 100, 8.0, 15, 1.0, 4.0, 2.0, 25, '1 katori', 100, ['iron-rich']],
  ['Sprout salad', 'PULSES_LEGUMES', 90, 7.0, 13, 1.0, 4.5, 2.2, 30, '1 katori', 120, ['iron-rich']],
  ['Chana chaat', 'PULSES_LEGUMES', 160, 7.5, 25, 2.5, 6.0, 2.6, 45, '1 katori', 120, ['iron-rich'], 'NORTH'],
  ['Dhokla', 'PULSES_LEGUMES', 160, 6.0, 22, 5.0, 2.5, 1.8, 30, '1 piece', 40, ['fermented'], 'WEST'],
  ['Khandvi', 'PULSES_LEGUMES', 150, 6.0, 18, 5.5, 1.5, 1.2, 80, '1 piece', 30, ['fermented', 'calcium-rich'], 'WEST'],
  ['Handvo', 'PULSES_LEGUMES', 210, 8.0, 26, 8.0, 3.5, 2.2, 40, '1 piece', 70, ['fermented'], 'WEST'],
  ['Medu vada', 'PULSES_LEGUMES', 290, 7.0, 30, 15.0, 3.5, 2.0, 35, '1 piece', 40, ['fried'], 'SOUTH'],
  ['Pakora / bhajiya', 'PULSES_LEGUMES', 315, 6.0, 28, 19.0, 3.0, 1.8, 40, '1 katori', 80, ['fried'], 'NORTH'],
  ['Misal', 'PULSES_LEGUMES', 180, 7.0, 24, 6.5, 5.0, 2.5, 40, '1 katori', 150, ['iron-rich'], 'WEST'],
  ['Pesarattu', 'PULSES_LEGUMES', 165, 7.5, 24, 4.5, 3.5, 2.2, 25, '1 piece', 80, ['iron-rich'], 'SOUTH'],
  ['Kadala curry', 'PULSES_LEGUMES', 160, 7.0, 20, 5.5, 6.0, 2.6, 45, '1 katori', 150, ['iron-rich'], 'SOUTH'],
  ['Peanut chutney', 'PULSES_LEGUMES', 230, 8.0, 14, 17.0, 4.0, 1.5, 30, '1 tbsp', 15, ['iron-rich'], 'SOUTH'],
  ['Coconut chutney', 'PULSES_LEGUMES', 150, 2.0, 9, 12.0, 3.0, 0.8, 12, '1 tbsp', 15, [], 'SOUTH'],
  ['Soya chunks curry', 'PULSES_LEGUMES', 180, 14.0, 16, 6.0, 4.5, 3.0, 70, '1 katori', 150, ['iron-rich']],
  ['Dal soup (thin)', 'PULSES_LEGUMES', 60, 3.5, 9, 1.0, 2.0, 1.0, 15, '1 katori', 150, ['iron-rich']],

  // ── Vegetables ───────────────────────────────────────────────────────────
  ['Mixed veg sabzi', 'VEGETABLES', 90, 2.5, 11, 4.0, 3.5, 1.2, 40, '1 katori', 150, []],
  ['Aloo sabzi', 'VEGETABLES', 120, 2.0, 20, 3.5, 2.2, 0.8, 15, '1 katori', 150, []],
  ['Aloo gobi', 'VEGETABLES', 100, 2.5, 14, 3.5, 3.0, 1.1, 30, '1 katori', 150, []],
  ['Bhindi masala (okra)', 'VEGETABLES', 110, 2.2, 11, 6.5, 4.0, 1.0, 80, '1 katori', 150, ['calcium-rich']],
  ['Baingan bharta', 'VEGETABLES', 105, 2.0, 10, 6.0, 4.0, 1.2, 30, '1 katori', 150, []],
  ['Lauki sabzi (bottle gourd)', 'VEGETABLES', 60, 1.5, 7, 2.5, 1.5, 0.6, 25, '1 katori', 150, ['hydrating']],
  ['Tinda sabzi', 'VEGETABLES', 65, 1.5, 8, 2.5, 1.8, 0.7, 25, '1 katori', 150, []],
  ['Karela sabzi (bitter gourd)', 'VEGETABLES', 70, 2.0, 9, 2.5, 3.0, 1.0, 25, '1 katori', 150, []],
  ['Cabbage sabzi', 'VEGETABLES', 75, 2.0, 9, 3.0, 3.0, 0.8, 45, '1 katori', 150, []],
  ['Gobhi matar', 'VEGETABLES', 95, 3.0, 12, 3.5, 3.5, 1.1, 30, '1 katori', 150, []],
  ['Beans poriyal', 'VEGETABLES', 90, 2.5, 11, 3.5, 3.8, 1.2, 45, '1 katori', 150, [], 'SOUTH'],
  ['Carrot poriyal', 'VEGETABLES', 85, 2.0, 12, 3.0, 3.2, 0.8, 35, '1 katori', 150, [], 'SOUTH'],
  ['Beetroot sabzi', 'VEGETABLES', 90, 2.2, 13, 2.8, 3.5, 1.5, 25, '1 katori', 150, []],
  ['Pumpkin sabzi', 'VEGETABLES', 70, 1.8, 10, 2.2, 2.0, 0.8, 20, '1 katori', 150, [], 'EAST'],
  ['Tomato curry', 'VEGETABLES', 80, 2.0, 10, 3.5, 2.0, 0.8, 18, '1 katori', 150, []],
  ['Veg kurma', 'VEGETABLES', 140, 3.5, 14, 8.0, 3.5, 1.5, 40, '1 katori', 150, [], 'SOUTH'],
  ['Baingan aloo chokha', 'VEGETABLES', 95, 2.2, 13, 4.0, 3.2, 1.0, 25, '1 katori', 150, [], 'EAST'],
  ['Stir-fried vegetables', 'VEGETABLES', 85, 2.5, 10, 4.0, 3.4, 1.1, 35, '1 katori', 150, []],
  ['Cucumber-tomato salad', 'VEGETABLES', 35, 1.2, 7, 0.3, 1.8, 0.6, 20, '1 katori', 120, ['hydrating']],
  ['Onion salad', 'VEGETABLES', 45, 1.2, 10, 0.2, 2.0, 0.5, 25, '1 katori', 100, []],
  ['Mooli (radish)', 'VEGETABLES', 40, 1.0, 8, 0.2, 2.0, 0.5, 35, '1 katori', 100, []],
  ['Cucumber', 'VEGETABLES', 20, 1.0, 4, 0.1, 1.0, 0.4, 15, '1 katori', 100, ['hydrating']],
  ['Tomato (raw)', 'VEGETABLES', 22, 1.0, 5, 0.2, 1.0, 0.4, 12, '1 piece', 100, ['hydrating']],
  ['Mushroom masala', 'VEGETABLES', 110, 4.0, 8, 7.0, 2.5, 0.8, 20, '1 katori', 150, []],
  ['Paneer bhurji', 'VEGETABLES', 280, 14.0, 6, 22.0, 1.0, 0.8, 200, '1 katori', 120, ['calcium-rich'], 'NORTH'],
  ['Paneer butter masala', 'VEGETABLES', 300, 12.0, 10, 24.0, 1.5, 0.9, 220, '1 katori', 150, ['calcium-rich'], 'NORTH'],

  // ── Leafy greens ─────────────────────────────────────────────────────────
  ['Palak (spinach, cooked)', 'LEAFY_GREENS', 50, 2.5, 6, 1.5, 3.5, 2.5, 120, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich'], 'NORTH'],
  ['Methi leaves sabzi', 'LEAFY_GREENS', 55, 3.0, 8, 1.2, 4.0, 3.0, 180, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich'], 'WEST'],
  ['Sarson ka saag', 'LEAFY_GREENS', 70, 2.8, 7, 3.5, 3.8, 2.2, 150, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich'], 'NORTH'],
  ['Chaulai (amaranth greens)', 'LEAFY_GREENS', 55, 3.0, 7, 1.2, 4.0, 3.5, 250, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich']],
  ['Moringa (drumstick) leaves', 'LEAFY_GREENS', 60, 4.0, 8, 1.5, 4.5, 3.8, 300, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich'], 'SOUTH'],
  ['Bathua sabzi', 'LEAFY_GREENS', 50, 2.8, 6, 1.0, 3.8, 3.0, 200, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich'], 'NORTH'],
  ['Coriander leaves', 'LEAFY_GREENS', 35, 2.5, 5, 0.5, 3.0, 2.0, 150, '1 tbsp', 10, ['leafy-green', 'iron-rich', 'calcium-rich']],
  ['Curry leaves', 'LEAFY_GREENS', 60, 5.0, 9, 1.0, 5.5, 2.5, 280, '1 tbsp', 5, ['leafy-green', 'iron-rich', 'calcium-rich'], 'SOUTH'],
  ['Palak paneer', 'LEAFY_GREENS', 220, 10.0, 8, 16.0, 2.5, 2.2, 250, '1 katori', 150, ['leafy-green', 'iron-rich', 'calcium-rich'], 'NORTH'],
  ['Mustard greens (raw)', 'LEAFY_GREENS', 45, 2.5, 6, 0.8, 3.5, 2.5, 150, '1 katori', 100, ['leafy-green', 'iron-rich', 'calcium-rich'], 'EAST'],

  // ── Fruits ───────────────────────────────────────────────────────────────
  ['Banana', 'FRUITS', 105, 1.2, 27, 0.3, 2.5, 0.3, 8, '1 medium', 110, ['magnesium-rich']],
  ['Apple', 'FRUITS', 55, 0.3, 14, 0.2, 2.0, 0.2, 5, '1 medium', 150, []],
  ['Guava', 'FRUITS', 60, 1.5, 12, 0.5, 5.0, 0.5, 18, '1 medium', 150, []],
  ['Papaya', 'FRUITS', 40, 0.6, 9, 0.2, 1.8, 0.4, 20, '1 katori', 150, ['hydrating']],
  ['Orange', 'FRUITS', 45, 1.0, 11, 0.2, 2.0, 0.3, 40, '1 medium', 140, ['hydrating']],
  ['Mosambi (sweet lime)', 'FRUITS', 40, 0.7, 10, 0.2, 1.8, 0.3, 20, '1 glass', 200, ['hydrating'], 'WEST'],
  ['Watermelon', 'FRUITS', 30, 0.6, 7, 0.2, 0.5, 0.2, 8, '1 katori', 150, ['hydrating']],
  ['Muskmelon', 'FRUITS', 32, 0.7, 7, 0.2, 0.8, 0.3, 10, '1 katori', 150, ['hydrating']],
  ['Mango', 'FRUITS', 70, 0.7, 17, 0.4, 1.8, 0.3, 12, '1 medium', 200, []],
  ['Grapes', 'FRUITS', 65, 0.6, 16, 0.2, 1.0, 0.4, 10, '1 katori', 100, []],
  ['Pomegranate', 'FRUITS', 80, 1.5, 18, 1.0, 3.5, 0.5, 12, '1 katori', 100, []],
  ['Chikoo (sapota)', 'FRUITS', 95, 0.5, 22, 1.0, 3.0, 0.6, 20, '1 medium', 100, []],
  ['Ber (Indian jujube)', 'FRUITS', 75, 1.0, 17, 0.2, 3.0, 0.8, 25, '1 katori', 100, []],
  ['Dates (khajur, dried)', 'FRUITS', 280, 2.5, 75, 0.4, 8.0, 2.0, 70, '2 pieces', 20, ['iron-rich']],
  ['Raisins', 'FRUITS', 300, 3.0, 79, 0.4, 4.0, 2.5, 50, '1 tbsp', 15, ['iron-rich']],
  ['Amla (Indian gooseberry)', 'FRUITS', 45, 1.0, 10, 0.5, 3.5, 0.5, 30, '1 piece', 30, []],
  ['Lemon', 'FRUITS', 30, 1.0, 9, 0.3, 2.0, 0.5, 25, '1 wedge', 15, []],
  ['Custard apple (sitaphal)', 'FRUITS', 95, 2.0, 22, 1.0, 3.5, 0.8, 25, '1 katori', 100, []],
  ['Pineapple', 'FRUITS', 50, 0.5, 12, 0.2, 1.5, 0.3, 12, '1 katori', 100, []],
  ['Strawberry', 'FRUITS', 35, 0.8, 8, 0.3, 2.0, 0.5, 16, '1 katori', 100, []],
  ['Jackfruit (ripe)', 'FRUITS', 90, 1.5, 22, 0.4, 2.5, 0.5, 20, '1 katori', 100, [], 'SOUTH'],

  // ── Dairy & curd ─────────────────────────────────────────────────────────
  ['Curd (full fat)', 'DAIRY_CURD', 98, 3.5, 4.5, 5.5, 0, 0.2, 150, '1 katori', 150, ['fermented', 'calcium-rich']],
  ['Curd (low fat)', 'DAIRY_CURD', 60, 3.3, 4.0, 2.0, 0, 0.2, 150, '1 katori', 150, ['fermented', 'calcium-rich']],
  ['Milk (full fat)', 'DAIRY_CURD', 65, 3.2, 4.7, 3.5, 0, 0.1, 120, '1 glass', 200, ['calcium-rich']],
  ['Milk (toned)', 'DAIRY_CURD', 58, 3.2, 4.7, 2.5, 0, 0.1, 120, '1 glass', 200, ['calcium-rich']],
  ['Buttermilk (chaas)', 'DAIRY_CURD', 40, 1.6, 3.0, 1.5, 0, 0.1, 60, '1 glass', 200, ['fermented', 'calcium-rich', 'hydrating']],
  ['Sweet lassi', 'DAIRY_CURD', 90, 2.5, 14, 3.0, 0, 0.1, 90, '1 glass', 200, ['calcium-rich', 'sugary'], 'NORTH'],
  ['Paneer (raw)', 'DAIRY_CURD', 290, 18.0, 4, 22.0, 0, 0.5, 220, '1 piece', 30, ['calcium-rich']],
  ['Ghee', 'DAIRY_CURD', 900, 0, 0, 100, 0, 0, 0, '1 tsp', 5, ['fat']],
  ['Butter', 'DAIRY_CURD', 720, 0.5, 0.5, 81, 0, 0.1, 25, '1 tsp', 5, ['fat']],
  ['Fresh cream', 'DAIRY_CURD', 320, 2.0, 3.0, 33, 0, 0.2, 60, '1 tbsp', 15, ['fat']],
  ['Khoya (mawa)', 'DAIRY_CURD', 420, 12.0, 25, 30, 0, 0.4, 400, '1 tbsp', 15, ['calcium-rich', 'fat'], 'NORTH'],
  ['Cheese slice', 'DAIRY_CURD', 320, 20.0, 3, 25, 0, 0.5, 500, '1 slice', 20, ['calcium-rich', 'ultra-processed']],
  ['Flavoured yogurt cup', 'DAIRY_CURD', 110, 3.0, 16, 3.5, 0, 0.1, 110, '1 cup', 150, ['calcium-rich', 'sugary', 'ultra-processed']],

  // ── Nuts & seeds ─────────────────────────────────────────────────────────
  ['Almonds', 'NUTS_SEEDS', 600, 21.0, 22, 50, 12, 3.7, 250, '8 pieces', 10, ['magnesium-rich', 'calcium-rich']],
  ['Walnuts', 'NUTS_SEEDS', 650, 15.0, 14, 60, 7, 2.5, 100, '4 halves', 10, ['magnesium-rich']],
  ['Cashews', 'NUTS_SEEDS', 580, 18.0, 30, 45, 3.5, 6.0, 35, '8 pieces', 10, []],
  ['Pistachios', 'NUTS_SEEDS', 570, 20.0, 28, 45, 10, 4.0, 105, '10 pieces', 10, ['magnesium-rich']],
  ['Roasted peanuts', 'NUTS_SEEDS', 570, 25.0, 20, 45, 8, 2.5, 60, '1 tbsp', 15, ['iron-rich']],
  ['Chia seeds', 'NUTS_SEEDS', 490, 17.0, 42, 31, 34, 7.5, 630, '1 tsp', 5, ['calcium-rich', 'magnesium-rich']],
  ['Flax seeds (alsi)', 'NUTS_SEEDS', 530, 18.0, 29, 42, 27, 5.5, 255, '1 tsp', 5, ['magnesium-rich']],
  ['Sesame seeds (til)', 'NUTS_SEEDS', 570, 18.0, 23, 50, 12, 14.5, 975, '1 tbsp', 10, ['calcium-rich', 'iron-rich']],
  ['Sunflower seeds', 'NUTS_SEEDS', 580, 21.0, 20, 50, 8, 5.0, 80, '1 tbsp', 10, ['magnesium-rich']],
  ['Pumpkin seeds', 'NUTS_SEEDS', 560, 30.0, 11, 45, 6, 8.0, 45, '1 tbsp', 10, ['iron-rich', 'magnesium-rich']],
  ['Melon seeds (magaz)', 'NUTS_SEEDS', 570, 25.0, 15, 48, 9, 6.0, 70, '1 tbsp', 10, ['iron-rich']],
  ['Peanut chikki', 'NUTS_SEEDS', 480, 12.0, 55, 24, 4, 1.8, 40, '1 piece', 20, ['sugary', 'iron-rich']],
  ['Sattu (roasted gram flour)', 'NUTS_SEEDS', 400, 20.0, 60, 6.0, 12, 5.0, 60, '1 tbsp', 15, ['iron-rich'], 'EAST'],
  ['Coconut (fresh)', 'NUTS_SEEDS', 350, 3.5, 15, 33, 9, 2.0, 15, '1 tbsp', 15, [], 'SOUTH'],

  // ── Eggs, meat & fish ────────────────────────────────────────────────────
  ['Boiled egg', 'EGGS_MEAT_FISH', 155, 13.0, 1.1, 11, 0, 1.2, 50, '1 egg', 50, ['egg']],
  ['Egg omelette', 'EGGS_MEAT_FISH', 175, 11.0, 1.5, 13, 0, 1.3, 45, '1 egg', 60, ['egg']],
  ['Egg bhurji', 'EGGS_MEAT_FISH', 190, 12.0, 4, 14, 0.5, 1.5, 60, '1 katori', 120, ['egg']],
  ['Chicken curry (home style)', 'EGGS_MEAT_FISH', 190, 18.0, 4, 12, 1.0, 1.2, 20, '1 katori', 150, ['iron-rich']],
  ['Chicken tikka', 'EGGS_MEAT_FISH', 220, 25.0, 3, 12, 0.5, 1.0, 20, '1 katori', 120, ['iron-rich'], 'NORTH'],
  ['Chicken biryani', 'EGGS_MEAT_FISH', 210, 10.0, 26, 7.5, 1.5, 1.2, 25, '1 katori', 150, []],
  ['Tandoori chicken', 'EGGS_MEAT_FISH', 230, 27.0, 2, 13, 0.3, 1.2, 18, '1 piece', 100, ['iron-rich'], 'NORTH'],
  ['Fish curry', 'EGGS_MEAT_FISH', 150, 18.0, 3, 7.0, 0.8, 1.0, 60, '1 katori', 150, [], 'EAST'],
  ['Fish fry', 'EGGS_MEAT_FISH', 220, 20.0, 6, 13, 0.8, 1.2, 80, '1 piece', 80, ['fried'], 'SOUTH'],
  ['Rohu fish (cooked)', 'EGGS_MEAT_FISH', 130, 20.0, 0, 5, 0, 1.5, 180, '1 piece', 100, ['calcium-rich'], 'EAST'],
  ['Prawns (cooked)', 'EGGS_MEAT_FISH', 100, 20.0, 1, 1.5, 0, 1.5, 100, '1 katori', 100, [], 'WEST'],
  ['Mutton curry', 'EGGS_MEAT_FISH', 260, 20.0, 4, 18, 1.0, 2.5, 25, '1 katori', 150, ['iron-rich'], 'NORTH'],
  ['Chicken liver (cooked)', 'EGGS_MEAT_FISH', 170, 25.0, 2, 6, 0, 9.0, 15, '1 katori', 100, ['iron-rich']],
  ['Sardine (cooked)', 'EGGS_MEAT_FISH', 210, 22.0, 0, 13, 0, 2.5, 380, '1 piece', 80, ['calcium-rich', 'iron-rich'], 'WEST'],
  ['Tuna (cooked)', 'EGGS_MEAT_FISH', 130, 28.0, 0, 1.5, 0, 1.0, 10, '1 katori', 100, [], 'SOUTH'],
  ['Egg curry', 'EGGS_MEAT_FISH', 180, 11.0, 6, 12, 1.0, 1.5, 55, '1 katori', 150, ['egg'], 'EAST'],

  // ── Fats & oils ──────────────────────────────────────────────────────────
  ['Mustard oil', 'FATS_OILS', 900, 0, 0, 100, 0, 0, 0, '1 tsp', 5, ['fat'], 'EAST'],
  ['Groundnut oil', 'FATS_OILS', 900, 0, 0, 100, 0, 0, 0, '1 tsp', 5, ['fat'], 'WEST'],
  ['Sunflower oil', 'FATS_OILS', 900, 0, 0, 100, 0, 0, 0, '1 tsp', 5, ['fat']],
  ['Coconut oil', 'FATS_OILS', 900, 0, 0, 100, 0, 0, 0, '1 tsp', 5, ['fat'], 'SOUTH'],
  ['Olive oil', 'FATS_OILS', 900, 0, 0, 100, 0, 0, 0, '1 tsp', 5, ['fat']],

  // ── Snacks, sweets & packaged foods ──────────────────────────────────────
  ['Samosa', 'SUGARY_PROCESSED', 300, 5.0, 30, 17, 2.5, 1.5, 25, '1 piece', 60, ['fried', 'ultra-processed'], 'NORTH'],
  ['Kachori', 'SUGARY_PROCESSED', 330, 5.5, 32, 19, 3.0, 1.6, 30, '1 piece', 50, ['fried'], 'NORTH'],
  ['Vada pav', 'SUGARY_PROCESSED', 290, 7.0, 38, 12, 2.5, 2.0, 35, '1 piece', 120, ['fried', 'ultra-processed'], 'WEST'],
  ['Pav bhaji', 'SUGARY_PROCESSED', 200, 4.5, 25, 9.0, 3.0, 1.5, 40, '1 katori', 150, ['ultra-processed'], 'WEST'],
  ['Chole bhature', 'SUGARY_PROCESSED', 320, 8.0, 38, 15, 4.0, 2.2, 40, '1 plate', 250, ['fried', 'ultra-processed'], 'NORTH'],
  ['Jalebi', 'SUGARY_PROCESSED', 400, 2.0, 60, 17, 0.5, 1.0, 15, '1 piece', 40, ['fried', 'sugary'], 'NORTH'],
  ['Gulab jamun', 'SUGARY_PROCESSED', 330, 3.0, 45, 15, 0.5, 0.5, 60, '1 piece', 40, ['sugary']],
  ['Rasgulla', 'SUGARY_PROCESSED', 190, 3.0, 38, 3.0, 0, 0.2, 40, '1 piece', 40, ['sugary'], 'EAST'],
  ['Barfi', 'SUGARY_PROCESSED', 400, 5.0, 55, 18, 0.5, 0.5, 80, '1 piece', 30, ['sugary'], 'NORTH'],
  ['Besan ladoo', 'SUGARY_PROCESSED', 420, 6.0, 50, 21, 2.0, 1.8, 40, '1 piece', 35, ['sugary']],
  ['Suji halwa', 'SUGARY_PROCESSED', 320, 3.0, 45, 14, 1.0, 0.8, 35, '1 katori', 100, ['sugary']],
  ['Kheer', 'SUGARY_PROCESSED', 150, 3.0, 22, 5.5, 0.2, 0.3, 90, '1 katori', 150, ['sugary', 'calcium-rich']],
  ['Ice cream', 'SUGARY_PROCESSED', 200, 3.5, 24, 10, 0.5, 0.2, 110, '1 scoop', 60, ['sugary', 'ultra-processed']],
  ['Milk chocolate', 'SUGARY_PROCESSED', 530, 7.0, 58, 30, 2.5, 2.0, 200, '1 piece', 20, ['sugary', 'ultra-processed']],
  ['Cream cake slice', 'SUGARY_PROCESSED', 380, 4.0, 45, 20, 0.8, 0.8, 60, '1 slice', 70, ['sugary', 'ultra-processed']],
  ['Glucose biscuit', 'SUGARY_PROCESSED', 440, 7.0, 70, 14, 2.5, 2.0, 40, '2 pieces', 15, ['sugary', 'ultra-processed']],
  ['Marie biscuit', 'SUGARY_PROCESSED', 420, 7.5, 68, 12, 2.5, 2.0, 40, '2 pieces', 15, ['sugary', 'ultra-processed']],
  ['Cream biscuit', 'SUGARY_PROCESSED', 480, 6.0, 68, 21, 2.2, 1.8, 45, '2 pieces', 15, ['sugary', 'ultra-processed']],
  ['Namkeen mixture', 'SUGARY_PROCESSED', 520, 13.0, 45, 32, 4.0, 3.0, 60, '1 katori', 30, ['fried', 'ultra-processed']],
  ['Bhujia', 'SUGARY_PROCESSED', 550, 12.0, 48, 35, 3.5, 2.5, 55, '1 katori', 30, ['fried', 'ultra-processed']],
  ['Potato chips', 'SUGARY_PROCESSED', 540, 7.0, 52, 34, 4.5, 1.8, 25, '1 small pack', 30, ['fried', 'ultra-processed']],
  ['Instant noodles', 'SUGARY_PROCESSED', 450, 9.0, 60, 18, 2.0, 2.0, 30, '1 pack', 70, ['ultra-processed']],
  ['Pizza slice', 'SUGARY_PROCESSED', 270, 11.0, 30, 11, 2.0, 1.5, 180, '1 slice', 100, ['ultra-processed', 'calcium-rich']],
  ['Veg puff', 'SUGARY_PROCESSED', 350, 6.0, 35, 20, 2.0, 1.2, 30, '1 piece', 60, ['ultra-processed']],
  ['Veg burger', 'SUGARY_PROCESSED', 250, 7.0, 32, 9.5, 3.0, 1.5, 60, '1 piece', 120, ['ultra-processed']],
  ['Pani puri', 'SUGARY_PROCESSED', 200, 3.5, 25, 9.0, 2.0, 1.2, 20, '6 pieces', 120, ['fried']],
  ['Bhel puri', 'SUGARY_PROCESSED', 180, 5.0, 28, 6.0, 3.0, 2.0, 25, '1 katori', 120, ['ultra-processed'], 'WEST'],
  ['Sev puri', 'SUGARY_PROCESSED', 220, 5.5, 30, 9.0, 2.5, 2.0, 28, '6 pieces', 120, ['ultra-processed'], 'WEST'],
  ['Packaged fruit juice', 'SUGARY_PROCESSED', 55, 0.2, 14, 0, 0.2, 0.1, 5, '1 glass', 200, ['sugary', 'ultra-processed']],
  ['Cola drink', 'SUGARY_PROCESSED', 45, 0, 11, 0, 0, 0, 2, '1 glass', 200, ['sugary', 'ultra-processed']],
  ['Energy drink', 'SUGARY_PROCESSED', 45, 0, 11, 0, 0, 0, 5, '1 can', 250, ['sugary', 'ultra-processed']],

  // ── Beverages ────────────────────────────────────────────────────────────
  ['Chai (with milk & sugar)', 'BEVERAGES', 60, 1.2, 9, 1.8, 0, 0.2, 40, '1 cup', 150, []],
  ['Chai (no sugar)', 'BEVERAGES', 40, 1.2, 4, 1.8, 0, 0.2, 40, '1 cup', 150, []],
  ['Coffee (with milk)', 'BEVERAGES', 55, 1.5, 8, 1.8, 0, 0.1, 40, '1 cup', 150, []],
  ['Black coffee', 'BEVERAGES', 5, 0.3, 0, 0, 0, 0.1, 3, '1 cup', 150, ['hydrating']],
  ['Green tea', 'BEVERAGES', 2, 0, 0.5, 0, 0, 0, 2, '1 cup', 150, ['hydrating']],
  ['Lemon water', 'BEVERAGES', 10, 0.1, 2.5, 0, 0.2, 0.1, 5, '1 glass', 250, ['hydrating']],
  ['Coconut water', 'BEVERAGES', 20, 0.7, 4, 0.2, 0.5, 0.1, 25, '1 glass', 250, ['hydrating'], 'SOUTH'],
  ['Nimbu pani (sweet)', 'BEVERAGES', 35, 0.2, 9, 0, 0.2, 0.1, 5, '1 glass', 250, ['sugary', 'hydrating']],
  ['Thandai', 'BEVERAGES', 120, 3.0, 14, 5.0, 1.0, 0.8, 60, '1 glass', 200, ['calcium-rich'], 'NORTH'],
  ['Jal jeera', 'BEVERAGES', 15, 0.4, 3, 0.1, 0.5, 0.2, 10, '1 glass', 250, ['hydrating'], 'NORTH'],
  ['Sugarcane juice', 'BEVERAGES', 60, 0.2, 15, 0.1, 0.3, 0.3, 10, '1 glass', 250, ['sugary'], 'WEST'],
  ['Aam panna', 'BEVERAGES', 45, 0.3, 11, 0.1, 0.5, 0.3, 8, '1 glass', 250, ['hydrating'], 'NORTH'],

  // ── Condiments, spreads & additives ──────────────────────────────────────
  ['Mango pickle (achaar)', 'CONDIMENTS', 120, 1.5, 8, 9.0, 2.0, 1.0, 40, '1 tsp', 10, []],
  ['Roasted papad', 'CONDIMENTS', 320, 20.0, 45, 6.0, 8, 3.5, 80, '1 piece', 10, ['iron-rich']],
  ['Coriander-mint chutney', 'CONDIMENTS', 40, 1.5, 6, 0.8, 2.0, 1.2, 35, '1 tbsp', 15, ['iron-rich']],
  ['Tamarind chutney', 'CONDIMENTS', 130, 1.0, 30, 0.5, 2.0, 1.5, 25, '1 tbsp', 15, ['sugary']],
  ['Tomato ketchup', 'CONDIMENTS', 110, 1.2, 26, 0.2, 0.5, 0.4, 15, '1 tbsp', 15, ['sugary', 'ultra-processed']],
  ['Mayonnaise', 'CONDIMENTS', 680, 1.0, 1.5, 75, 0, 0.2, 10, '1 tbsp', 15, ['ultra-processed', 'fat']],
  ['Mixed fruit jam', 'CONDIMENTS', 260, 0.4, 65, 0.1, 0.8, 0.3, 10, '1 tbsp', 20, ['sugary', 'ultra-processed']],
  ['Honey', 'CONDIMENTS', 300, 0.3, 80, 0, 0.2, 0.4, 5, '1 tsp', 7, ['sugary']],
  ['Jaggery (gud)', 'CONDIMENTS', 380, 0.4, 95, 0.1, 0, 11.0, 80, '1 tsp', 8, ['iron-rich', 'calcium-rich', 'sugary']],
  ['Sugar', 'CONDIMENTS', 400, 0, 100, 0, 0, 0.1, 1, '1 tsp', 5, ['sugary']],
  ['Peanut butter', 'CONDIMENTS', 590, 25.0, 20, 50, 6, 2.0, 45, '1 tbsp', 15, ['ultra-processed']],
  ['Salt', 'CONDIMENTS', 0, 0, 0, 0, 0, 0, 0, '1 pinch', 1, []],
];

/** Expand the compact rows into full seed records. */
export function buildSeedFoods(): SeedFood[] {
  return FOOD_ROWS.map((row) => {
    const [name, foodGroup, calories, protein, carbs, fat, fibre, iron, calcium, servingLabel, servingGrams, tags, region] = row;
    return {
      name,
      foodGroup,
      region: region ?? 'ALL',
      isVegan: !NON_VEGAN_GROUPS.includes(foodGroup) && !tags.includes('egg'),
      calories,
      protein,
      carbs,
      fat,
      fibre,
      iron,
      calcium,
      servingLabel,
      servingGrams,
      tags: [...tags],
      source: FOOD_SOURCE,
    };
  });
}

export const FOOD_COUNT = FOOD_ROWS.length;
