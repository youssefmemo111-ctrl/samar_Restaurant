import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { MENU_ITEMS } from '../data/catalog';
import { useFirebase } from '../context/FirebaseContext';
import { db } from './firebase';
import { clampString } from './validation';

export const LOW_CALORIE_THRESHOLD_KCAL = 250;
const NUTRITION_ADMIN_EMAIL = 'youssefmemo111@gmail.com';

export interface MenuNutritionRecord {
  itemId: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sugarG: number;
  sodiumMg: number;
  caffeineMg: number;
  allergensAr: string;
  allergensEn: string;
  isLowCalorie: boolean;
}

export const DEFAULT_MENU_NUTRITION: Record<string, MenuNutritionRecord> = {
  'wood-fired-ribeye': {
    itemId: 'wood-fired-ribeye',
    calories: 680,
    proteinG: 54,
    carbsG: 14,
    fatG: 44,
    fiberG: 3,
    sugarG: 2,
    sodiumMg: 780,
    caffeineMg: 0,
    allergensAr: 'قد يحتوي على آثار ألبان (زبدة التتبيل)',
    allergensEn: 'May contain dairy (basting butter)',
    isLowCalorie: false,
  },
  'sumac-herb-chicken': {
    itemId: 'sumac-herb-chicken',
    calories: 520,
    proteinG: 46,
    carbsG: 32,
    fatG: 22,
    fiberG: 4,
    sugarG: 3,
    sodiumMg: 690,
    caffeineMg: 0,
    allergensAr: 'سمسم (الطحينة) · غلوتين (الكسكس)',
    allergensEn: 'Sesame (tahini) · Gluten (couscous)',
    isLowCalorie: false,
  },
  'roasted-cauliflower-tahini': {
    itemId: 'roasted-cauliflower-tahini',
    calories: 410,
    proteinG: 14,
    carbsG: 38,
    fatG: 24,
    fiberG: 11,
    sugarG: 8,
    sodiumMg: 510,
    caffeineMg: 0,
    allergensAr: 'سمسم (الطحينة) · صنوبر محمص',
    allergensEn: 'Sesame (tahini) · Pine nuts',
    isLowCalorie: false,
  },
  'truffle-brioche-eggs': {
    itemId: 'truffle-brioche-eggs',
    calories: 460,
    proteinG: 24,
    carbsG: 34,
    fatG: 25,
    fiberG: 3,
    sugarG: 5,
    sodiumMg: 620,
    caffeineMg: 0,
    allergensAr: 'بيض · ألبان · غلوتين · فستق',
    allergensEn: 'Eggs · Dairy · Gluten · Pistachio',
    isLowCalorie: false,
  },
  'shakshuka-skillet': {
    itemId: 'shakshuka-skillet',
    calories: 430,
    proteinG: 22,
    carbsG: 36,
    fatG: 21,
    fiberG: 5,
    sugarG: 9,
    sodiumMg: 740,
    caffeineMg: 0,
    allergensAr: 'بيض · ألبان (جبن عكاوي) · غلوتين (خبز)',
    allergensEn: 'Eggs · Dairy (akkawi) · Gluten (bread)',
    isLowCalorie: false,
  },
  'cardamom-caramel-latte': {
    itemId: 'cardamom-caramel-latte',
    calories: 190,
    proteinG: 7,
    carbsG: 24,
    fatG: 7,
    fiberG: 0,
    sugarG: 20,
    sodiumMg: 125,
    caffeineMg: 125,
    allergensAr: 'ألبان (يمكن استبدالها بحليب الشوفان)',
    allergensEn: 'Dairy (oat milk swap available)',
    isLowCalorie: true,
  },
  'ethiopian-v60': {
    itemId: 'ethiopian-v60',
    calories: 5,
    proteinG: 0,
    carbsG: 1,
    fatG: 0,
    fiberG: 0,
    sugarG: 0,
    sodiumMg: 5,
    caffeineMg: 145,
    allergensAr: 'لا توجد مسببات حساسية',
    allergensEn: 'No common allergens',
    isLowCalorie: true,
  },
  'velvet-flat-white': {
    itemId: 'velvet-flat-white',
    calories: 130,
    proteinG: 7,
    carbsG: 10,
    fatG: 7,
    fiberG: 0,
    sugarG: 9,
    sodiumMg: 95,
    caffeineMg: 130,
    allergensAr: 'ألبان (يمكن استبدالها بحليب اللوز)',
    allergensEn: 'Dairy (almond milk swap available)',
    isLowCalorie: true,
  },
  'iced-hibiscus-espresso': {
    itemId: 'iced-hibiscus-espresso',
    calories: 85,
    proteinG: 1,
    carbsG: 20,
    fatG: 0,
    fiberG: 0,
    sugarG: 18,
    sodiumMg: 25,
    caffeineMg: 95,
    allergensAr: 'لا توجد مسببات حساسية',
    allergensEn: 'No common allergens',
    isLowCalorie: true,
  },
  'ceremonial-matcha-cloud': {
    itemId: 'ceremonial-matcha-cloud',
    calories: 140,
    proteinG: 3,
    carbsG: 16,
    fatG: 7,
    fiberG: 2,
    sugarG: 12,
    sodiumMg: 90,
    caffeineMg: 70,
    allergensAr: 'مكسرات (حليب اللوز)',
    allergensEn: 'Tree nuts (almond milk)',
    isLowCalorie: true,
  },
  'mint-citrus-fizz': {
    itemId: 'mint-citrus-fizz',
    calories: 65,
    proteinG: 0,
    carbsG: 16,
    fatG: 0,
    fiberG: 1,
    sugarG: 14,
    sodiumMg: 15,
    caffeineMg: 0,
    allergensAr: 'لا توجد مسببات حساسية',
    allergensEn: 'No common allergens',
    isLowCalorie: true,
  },
  'pistachio-date-tart': {
    itemId: 'pistachio-date-tart',
    calories: 380,
    proteinG: 7,
    carbsG: 44,
    fatG: 20,
    fiberG: 4,
    sugarG: 26,
    sodiumMg: 190,
    caffeineMg: 0,
    allergensAr: 'ألبان · غلوتين · فستق حلبي',
    allergensEn: 'Dairy · Gluten · Pistachio',
    isLowCalorie: false,
  },
  'burnt-basque-espresso': {
    itemId: 'burnt-basque-espresso',
    calories: 440,
    proteinG: 9,
    carbsG: 32,
    fatG: 31,
    fiberG: 1,
    sugarG: 24,
    sodiumMg: 260,
    caffeineMg: 35,
    allergensAr: 'بيض · ألبان',
    allergensEn: 'Eggs · Dairy',
    isLowCalorie: false,
  },
};

const SIZE_FACTORS: Record<string, number> = {
  regular: 1,
  classic: 1,
  single: 1,
  'single-cup': 1,
  slice: 1,
  reserve: 1.38,
  sharing: 1.75,
  double: 1.75,
  hearty: 1.25,
  large: 1.35,
  carafe: 1.9,
};

interface NutritionDelta {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sugarG: number;
  sodiumMg: number;
  caffeineMg: number;
}

const ADDON_DELTAS: Record<string, NutritionDelta> = {
  'truffle-butter': { calories: 110, proteinG: 0, carbsG: 0, fatG: 12, fiberG: 0, sugarG: 0, sodiumMg: 95, caffeineMg: 0 },
  'smoked-mash': { calories: 210, proteinG: 4, carbsG: 26, fatG: 10, fiberG: 2, sugarG: 2, sodiumMg: 320, caffeineMg: 0 },
  'roast-marrow': { calories: 260, proteinG: 5, carbsG: 1, fatG: 27, fiberG: 0, sugarG: 0, sodiumMg: 180, caffeineMg: 0 },
  'grilled-halloumi': { calories: 195, proteinG: 12, carbsG: 6, fatG: 14, fiberG: 0, sugarG: 5, sodiumMg: 460, caffeineMg: 0 },
  'harissa-glaze': { calories: 45, proteinG: 0, carbsG: 4, fatG: 3, fiberG: 1, sugarG: 2, sodiumMg: 140, caffeineMg: 0 },
  'avocado-slice': { calories: 120, proteinG: 2, carbsG: 6, fatG: 11, fiberG: 5, sugarG: 0, sodiumMg: 10, caffeineMg: 0 },
  'dukkah-extra': { calories: 95, proteinG: 3, carbsG: 3, fatG: 8, fiberG: 2, sugarG: 1, sodiumMg: 65, caffeineMg: 0 },
  'truffle-oil': { calories: 80, proteinG: 0, carbsG: 0, fatG: 9, fiberG: 0, sugarG: 0, sodiumMg: 0, caffeineMg: 0 },
  'avocado-smash': { calories: 135, proteinG: 2, carbsG: 7, fatG: 12, fiberG: 5, sugarG: 1, sodiumMg: 75, caffeineMg: 0 },
  'sujuk-artisan': { calories: 220, proteinG: 14, carbsG: 2, fatG: 17, fiberG: 0, sugarG: 0, sodiumMg: 480, caffeineMg: 0 },
  'extra-bread': { calories: 165, proteinG: 5, carbsG: 32, fatG: 2, fiberG: 2, sugarG: 1, sodiumMg: 260, caffeineMg: 0 },
  'oat-milk': { calories: -20, proteinG: -4, carbsG: 5, fatG: -1, fiberG: 1, sugarG: -2, sodiumMg: 10, caffeineMg: 0 },
  'extra-shot': { calories: 5, proteinG: 0, carbsG: 1, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 5, caffeineMg: 65 },
  'iced-prep': { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0, caffeineMg: 0 },
  'iced-flash': { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0, caffeineMg: 0 },
  'almond-milk': { calories: -50, proteinG: -5, carbsG: -6, fatG: -2, fiberG: 1, sugarG: -6, sodiumMg: 15, caffeineMg: 0 },
  'decaf-beans': { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 0, caffeineMg: -125 },
  'citrus-zest': { calories: 5, proteinG: 0, carbsG: 1, fatG: 0, fiberG: 0, sugarG: 1, sodiumMg: 0, caffeineMg: 0 },
  'honey-drizzle': { calories: 60, proteinG: 0, carbsG: 16, fatG: 0, fiberG: 0, sugarG: 16, sodiumMg: 0, caffeineMg: 0 },
  'ginger-shot': { calories: 10, proteinG: 0, carbsG: 2, fatG: 0, fiberG: 0, sugarG: 1, sodiumMg: 0, caffeineMg: 0 },
  'espresso-pour': { calories: 5, proteinG: 0, carbsG: 1, fatG: 0, fiberG: 0, sugarG: 0, sodiumMg: 5, caffeineMg: 65 },
  'vanilla-gelato': { calories: 160, proteinG: 3, carbsG: 18, fatG: 8, fiberG: 0, sugarG: 16, sodiumMg: 55, caffeineMg: 0 },
  'roasted-pecan': { calories: 120, proteinG: 1, carbsG: 10, fatG: 9, fiberG: 1, sugarG: 8, sodiumMg: 30, caffeineMg: 0 },
};

export function computeCustomizedNutrition(
  base: MenuNutritionRecord,
  sizeId: string,
  addonIds: string[]
): MenuNutritionRecord {
  const factor = SIZE_FACTORS[sizeId] ?? 1;
  let calories = Math.round(base.calories * factor);
  let proteinG = Math.round(base.proteinG * factor);
  let carbsG = Math.round(base.carbsG * factor);
  let fatG = Math.round(base.fatG * factor);
  let fiberG = Math.round(base.fiberG * factor);
  let sugarG = Math.round(base.sugarG * factor);
  let sodiumMg = Math.round(base.sodiumMg * factor);
  let caffeineMg = Math.round(base.caffeineMg * factor);

  for (const addonId of addonIds) {
    const delta = ADDON_DELTAS[addonId];
    if (!delta) continue;
    calories += delta.calories;
    proteinG += delta.proteinG;
    carbsG += delta.carbsG;
    fatG += delta.fatG;
    fiberG += delta.fiberG;
    sugarG += delta.sugarG;
    sodiumMg += delta.sodiumMg;
    caffeineMg += delta.caffeineMg;
  }

  const finalCalories = Math.max(0, calories);
  return {
    ...base,
    calories: finalCalories,
    proteinG: Math.max(0, proteinG),
    carbsG: Math.max(0, carbsG),
    fatG: Math.max(0, fatG),
    fiberG: Math.max(0, fiberG),
    sugarG: Math.max(0, sugarG),
    sodiumMg: Math.max(0, sodiumMg),
    caffeineMg: Math.max(0, caffeineMg),
    isLowCalorie: finalCalories <= LOW_CALORIE_THRESHOLD_KCAL,
  };
}

function normalizeDoc(id: string, raw: Record<string, unknown>): MenuNutritionRecord | null {
  const fallback = DEFAULT_MENU_NUTRITION[id];
  const calories = typeof raw.calories === 'number' ? Math.round(raw.calories) : fallback?.calories;
  if (typeof calories !== 'number') return null;

  return {
    itemId: id,
    calories,
    proteinG: typeof raw.proteinG === 'number' ? raw.proteinG : fallback?.proteinG ?? 0,
    carbsG: typeof raw.carbsG === 'number' ? raw.carbsG : fallback?.carbsG ?? 0,
    fatG: typeof raw.fatG === 'number' ? raw.fatG : fallback?.fatG ?? 0,
    fiberG: typeof raw.fiberG === 'number' ? raw.fiberG : fallback?.fiberG ?? 0,
    sugarG: typeof raw.sugarG === 'number' ? raw.sugarG : fallback?.sugarG ?? 0,
    sodiumMg: typeof raw.sodiumMg === 'number' ? Math.round(raw.sodiumMg) : fallback?.sodiumMg ?? 0,
    caffeineMg: typeof raw.caffeineMg === 'number' ? Math.round(raw.caffeineMg) : fallback?.caffeineMg ?? 0,
    allergensAr: typeof raw.allergensAr === 'string' ? raw.allergensAr : fallback?.allergensAr ?? '',
    allergensEn: typeof raw.allergensEn === 'string' ? raw.allergensEn : fallback?.allergensEn ?? '',
    isLowCalorie:
      typeof raw.isLowCalorie === 'boolean'
        ? raw.isLowCalorie
        : calories <= LOW_CALORIE_THRESHOLD_KCAL,
  };
}

export function useMenuNutrition() {
  const { user, authReady } = useFirebase();
  const [firestoreRecords, setFirestoreRecords] = useState<Record<string, MenuNutritionRecord>>({});
  const [snapshotResolved, setSnapshotResolved] = useState(false);
  const [loading, setLoading] = useState(true);
  const seededAttemptRef = useRef(false);

  useEffect(() => {
    const nutritionQuery = query(collection(db, 'menu_nutrition'), limit(50));
    const unsub = onSnapshot(
      nutritionQuery,
      (snap) => {
        const next: Record<string, MenuNutritionRecord> = {};
        snap.forEach((docSnap) => {
          const parsed = normalizeDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
          if (parsed) {
            next[docSnap.id] = parsed;
          }
        });
        setFirestoreRecords(next);
        setSnapshotResolved(true);
        setLoading(false);
      },
      (err) => {
        // Keep baseline catalog nutrition resilient even if Firestore rules block or offline
        console.warn('Menu nutrition listener fallback:', err.message);
        setSnapshotResolved(true);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  // Automatically sync missing menu nutrition items to Firestore when the verified admin signs in
  useEffect(() => {
    if (!authReady || !snapshotResolved || seededAttemptRef.current) return;
    if (!user || !user.emailVerified || user.email !== NUTRITION_ADMIN_EMAIL) return;

    const missing = MENU_ITEMS.filter((item) => !firestoreRecords[item.id]);
    if (missing.length === 0) {
      seededAttemptRef.current = true;
      return;
    }

    seededAttemptRef.current = true;
    const batch = writeBatch(db);
    for (const item of missing) {
      const seed = DEFAULT_MENU_NUTRITION[item.id];
      if (!seed) continue;
      batch.set(doc(db, 'menu_nutrition', item.id), {
        itemId: clampString(seed.itemId, 64),
        calories: Math.max(0, Math.round(seed.calories)),
        proteinG: Math.max(0, Number(seed.proteinG)),
        carbsG: Math.max(0, Number(seed.carbsG)),
        fatG: Math.max(0, Number(seed.fatG)),
        fiberG: Math.max(0, Number(seed.fiberG)),
        sugarG: Math.max(0, Number(seed.sugarG)),
        sodiumMg: Math.max(0, Math.round(seed.sodiumMg)),
        caffeineMg: Math.max(0, Math.round(seed.caffeineMg)),
        allergensAr: clampString(seed.allergensAr, 160),
        allergensEn: clampString(seed.allergensEn, 160),
        isLowCalorie: Boolean(seed.isLowCalorie),
        updatedAt: serverTimestamp(),
      });
    }

    batch.commit().catch((err) => {
      console.warn('Admin nutrition sync skipped:', err?.message || err);
    });
  }, [authReady, snapshotResolved, user, firestoreRecords]);

  const nutritionById = useMemo(() => {
    const merged: Record<string, MenuNutritionRecord> = { ...DEFAULT_MENU_NUTRITION };
    for (const [id, rec] of Object.entries(firestoreRecords)) {
      merged[id] = rec;
    }
    return merged;
  }, [firestoreRecords]);

  const lowCalorieIds = useMemo(() => {
    return new Set(
      Object.values(nutritionById)
        .filter((r) => r.isLowCalorie || r.calories <= LOW_CALORIE_THRESHOLD_KCAL)
        .map((r) => r.itemId)
    );
  }, [nutritionById]);

  return {
    nutritionById,
    lowCalorieIds,
    loading,
  };
}
