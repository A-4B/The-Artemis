'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Card, Select, TextField } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';
import { FOOD_GROUP_LABELS } from '@/lib/labels';
import { FOOD_GROUPS } from '@/lib/validation';
import type { FoodDto } from '@/server/diet';

/**
 * Add a food that is not in the seeded database (spec §2E). The nutrition
 * figures are whatever the user knows — the form says plainly that they are
 * approximate and only used for their own score.
 */
export function CustomFoodForm({
  defaultRegion,
  onCreated,
}: {
  defaultRegion: string;
  onCreated: (food: FoodDto) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [foodGroup, setFoodGroup] = useState<string>('CEREALS_MILLETS');
  const [servingLabel, setServingLabel] = useState('1 katori');
  const [servingGrams, setServingGrams] = useState('150');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fibre, setFibre] = useState('');
  const [iron, setIron] = useState('');
  const [calcium, setCalcium] = useState('');

  const numeric = (value: string) => (value.trim() === '' ? 0 : Number(value));

  async function submit(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const { food } = await api.post<{ food: FoodDto }>('/api/foods', {
        name: name.trim(),
        foodGroup,
        region: defaultRegion,
        servingLabel: servingLabel.trim(),
        servingGrams: numeric(servingGrams),
        calories: numeric(calories),
        protein: numeric(protein),
        carbs: numeric(carbs),
        fat: numeric(fat),
        fibre: numeric(fibre),
        iron: numeric(iron),
        calcium: numeric(calcium),
      });
      onCreated(food);
      setName('');
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        + Add a custom food
      </Button>
    );
  }

  return (
    <Card className="space-y-3">
      <h3 className="font-semibold">Add a custom food</h3>
      <p className="text-xs text-ink-500 dark:text-ink-400">
        Use the values you have, per 100 g. They are approximate and only affect your own score.
      </p>
      <TextField label="Name" id="cf-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Food group"
          id="cf-group"
          value={foodGroup}
          onChange={(e) => setFoodGroup(e.target.value)}
        >
          {FOOD_GROUPS.map((group) => (
            <option key={group} value={group}>
              {FOOD_GROUP_LABELS[group]}
            </option>
          ))}
        </Select>
        <TextField
          label="Serving label"
          id="cf-serving-label"
          maxLength={30}
          value={servingLabel}
          onChange={(e) => setServingLabel(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <TextField label="Serving (g)" id="cf-grams" type="number" min={1} value={servingGrams} onChange={(e) => setServingGrams(e.target.value)} />
        <TextField label="kcal /100g" id="cf-kcal" type="number" min={0} value={calories} onChange={(e) => setCalories(e.target.value)} />
        <TextField label="Protein /100g" id="cf-protein" type="number" min={0} step="0.1" value={protein} onChange={(e) => setProtein(e.target.value)} />
        <TextField label="Carbs /100g" id="cf-carbs" type="number" min={0} step="0.1" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
        <TextField label="Fat /100g" id="cf-fat" type="number" min={0} step="0.1" value={fat} onChange={(e) => setFat(e.target.value)} />
        <TextField label="Fibre /100g" id="cf-fibre" type="number" min={0} step="0.1" value={fibre} onChange={(e) => setFibre(e.target.value)} />
        <TextField label="Iron /100g" id="cf-iron" type="number" min={0} step="0.1" value={iron} onChange={(e) => setIron(e.target.value)} />
        <TextField label="Calcium /100g" id="cf-calcium" type="number" min={0} step="1" value={calcium} onChange={(e) => setCalcium(e.target.value)} />
      </div>
      {error ? <Banner tone="warning">{error}</Banner> : null}
      <div className="flex gap-2">
        <Button onClick={() => void submit()} disabled={busy || name.trim() === ''}>
          {busy ? 'Saving…' : 'Save food'}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
