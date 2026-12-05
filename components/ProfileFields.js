'use client';
import { Seg, Field } from './ui';

export const STEPS = [
  { t: 'About you', f: [['ageRange', 'Age range', ['13-17', '18-24', '25-34', '35-44', '45+']], ['gender', 'Grooming style (optional)', ['Masculine', 'Feminine', 'Neutral']]] },
  { t: 'Hair', f: [['hairType', 'Hair type', ['Straight', 'Wavy', 'Curly', 'Coily']], ['hairLength', 'Current length', ['Short', 'Medium', 'Long']], ['hairGoals', 'Hair goals', null]] },
  { t: 'Skin', f: [['skinType', 'Skin feels', ['Oily', 'Dry', 'Combination', 'Normal', 'Not sure']], ['skinConcerns', 'Concerns', ['Breakouts', 'Dryness', 'Oiliness', 'Redness', 'Texture', 'Dark spots'], true], ['skinBudget', 'Skincare budget', ['Under $15', '$15–$30', '$30–$50', '$50+']]] },
  { t: 'Food', f: [['diet', 'Eating style', ['No preference', 'Vegetarian', 'Vegan', 'Pescatarian', 'Halal', 'Kosher']], ['restrictions', 'Allergies or foods to avoid', null]] },
  { t: 'Fitness', f: [['fitnessGoal', 'Main goal', ['Build muscle', 'Improve strength', 'Cardio fitness', 'General fitness', 'Healthier habits']], ['fitnessLevel', 'Level', ['Beginner', 'Intermediate', 'Advanced']], ['workoutPlace', 'Where', ['Home', 'Gym', 'Both']], ['daysPerWeek', 'Days per week', ['2', '3', '4', '5']]] },
];

export function ProfileFields({ step, p, set }) {
  return step.f.map(([k, label, opts, multi]) => (
    <Field key={k} label={label}>
      {opts ? <Seg options={opts} value={p[k]} multi={multi} onChange={(v) => set({ ...p, [k]: v })} />
        : <input className="input" value={p[k] || ''} onChange={(e) => set({ ...p, [k]: e.target.value })} placeholder="Optional" />}
    </Field>
  ));
}

