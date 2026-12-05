// Each AI feature: how to build the request and what JSON shape to return.
import { imageBlock } from './ai.js';
import { HttpError } from './auth.js';

const recipe = `{"name":"","ingredients":["qty + item"],"steps":[""],"prep_minutes":0,"est_cost_usd":0,"nutrition":{"calories":0,"protein_g":0,"carbs_g":0,"fat_g":0},"substitutions":[""]}`;
const prof = (p) => `User profile (user-approved): ${JSON.stringify(p || {})}`;
const str = (v, n = 600) => String(v ?? '').slice(0, n);

export const FEATURES = {
  face: {
    summary: (r) => `Face shape estimate: ${r.face_shape}`,
    build: (b, p) => ({
      system: `Analyze the selfie for grooming advice. Return:
{"error":null,"face_shape":"oval|round|square|heart|diamond|oblong","confidence":"low|medium|high","shape_notes":"why, in 1-2 sentences","haircuts":[{"name":"","why":"","length":"short|medium|long","styling_tips":[""],"maintenance":""}],"length_suggestion":"","eyebrows":[""],"facial_hair":[""],"skin_observations":[""],"grooming":[""],"disclaimer":"Face shape is an estimate, not a measurement."}
Give 4 haircuts that fit the face shape AND the user's hair preferences. facial_hair may be [] if not relevant.`,
      content: [imageBlock(b.image), { type: 'text', text: `${prof(p)}\nExtra preferences: ${str(b.notes)}` }],
    }),
  },
  skin: {
    summary: (r) => `Skin routine (${r.budget})`,
    build: (b, p) => ({
      system: `Give general, educational cosmetic skincare guidance from the photo (if provided) and the user's notes. Do not diagnose. Return:
{"error":null,"budget":"","observations":[{"concern":"e.g. oily-looking T-zone","area":"","note":""}],"skin_type_estimate":"","morning":[{"step":"Cleanse","product_type":"","example_products":["brand + product"],"est_price_usd":"","how_to_use":""}],"night":[same shape],"affordable_alternatives":[""],"est_routine_total_usd":"","safety":["patch test, sunscreen, don't mix X with Y..."],"see_dermatologist_if":[""],"disclaimer":"General guidance, not a diagnosis. Prices are estimates."}
Keep the whole routine within the budget.`,
      content: [
        ...(b.image ? [imageBlock(b.image)] : []),
        { type: 'text', text: `${prof(p)}\nBudget: ${str(b.budget, 20)}\nConcerns/notes: ${str(b.notes)}` },
      ],
    }),
  },
  fridge: {
    summary: (r) => `Meals from ${r.ingredients?.length || 0} ingredients`,
    build: (b, p) => {
      const imgs = (b.images || []).slice(0, 4).map(imageBlock);
      if (!imgs.length && !str(b.foods)) throw new HttpError(400, 'Add a photo or type the foods you have.');
      return {
        maxTokens: 4000,
        system: `Identify the food the user has (from photos and/or the typed list) and create balanced, nutritious meals that mostly use those foods (basic pantry staples allowed). Never suggest restrictive diets. Return:
{"error":null,"ingredients":["identified item"],"meals":{"breakfast":${recipe},"lunch":${recipe},"dinner":${recipe},"snack":${recipe}},"waste_tips":[""],"note":"Nutrition and cost are estimates."}`,
        content: [...imgs, { type: 'text', text: `${prof(p)}\nTyped foods: ${str(b.foods)}\nPreferences: ${str(b.prefs)}\nDietary restrictions: ${str(b.restrictions)}` }],
      };
    },
  },
  grocery: {
    summary: (r) => `$${r.budget_usd} list at ${r.store}`,
    build: (b, p) => ({
      maxTokens: 3500,
      system: `Build a budget grocery plan for the chosen store. You do NOT have live prices: give typical estimated prices and label them as estimates. Stay under budget. Return:
{"store":"","budget_usd":0,"items":[{"name":"","qty":"","est_price_usd":0,"section":"produce|protein|dairy|grains|pantry|frozen|other"}],"est_total_usd":0,"meals":[{"name":"","uses":[""]}],"substitutions":[""],"waste_tips":[""],"price_note":"Estimated prices, not live store prices. Check the store app for current prices."}`,
      content: [{ type: 'text', text: `${prof(p)}\nBudget USD: ${Number(b.budget) || 0}\nStore: ${str(b.store, 60)}\nArea (optional): ${str(b.area, 80)}\nHousehold/days: ${str(b.days, 60)}\nRestrictions: ${str(b.restrictions)}\nAlready have: ${str(b.have)}` }],
    }),
  },
  fitness: {
    summary: (r) => `Week plan: ${r.goal}`,
    build: (b, p) => ({
      maxTokens: 4000,
      system: `Create a safe, realistic weekly workout plan. Include rest days. No extreme volume. Return:
{"goal":"","level":"","place":"","summary":"","week":[{"day":"Mon","focus":"","duration_min":0,"exercises":[{"name":"","sets":0,"reps":"","rest_sec":0,"cues":["form cue"],"easier":"","harder":""}]}],"progression":"","warmup":[""],"safety":[""]}`,
      content: [{ type: 'text', text: `${prof(p)}\nGoal: ${str(b.goal, 60)}\nLevel: ${str(b.level, 20)}\nWhere: ${str(b.place, 20)}\nDays/week: ${Number(b.days) || 3}\nMinutes/session: ${Number(b.minutes) || 30}\nEquipment/notes: ${str(b.notes)}` }],
    }),
  },
  plan: {
    summary: (r) => r.headline,
    build: (b, p, recent) => ({
      maxTokens: 3000,
      system: `Create the user's personalized MY GLOW-UP PLAN. Tasks must be small, doable, and healthy. Return:
{"headline":"","daily":[{"id":"d1","title":"","category":"skin|hair|groom|fit|food|habit"}],"weekly":[{"id":"w1","title":"","category":""}],"skincare":[""],"hair":[""],"grooming":[""],"fitness":[""],"nutrition":[""],"habits":[""]}
6-8 daily tasks, 4-6 weekly goals. ids must be unique short strings.`,
      content: [{ type: 'text', text: `${prof(p)}\nRecent analyses: ${JSON.stringify(recent).slice(0, 4000)}` }],
    }),
  },
};
