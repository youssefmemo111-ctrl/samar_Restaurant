import { COFFEE_STUDIO_OPTIONS } from '../data/catalog';

export interface OrderHistoryItem {
  sourceId: string;
  nameAr: string;
  nameEn: string;
  summary?: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderHistoryRecord {
  id: string;
  items: OrderHistoryItem[];
  total: number;
  status: string;
}

export interface CoffeeRecipeConfig {
  baseId: (typeof COFFEE_STUDIO_OPTIONS.bases)[number]['id'];
  originId: (typeof COFFEE_STUDIO_OPTIONS.origins)[number]['id'];
  milkId: (typeof COFFEE_STUDIO_OPTIONS.milks)[number]['id'];
  tempId: (typeof COFFEE_STUDIO_OPTIONS.temps)[number]['id'];
  sizeId: (typeof COFFEE_STUDIO_OPTIONS.sizes)[number]['id'];
  flavorId: (typeof COFFEE_STUDIO_OPTIONS.flavors)[number]['id'];
  sweetId: (typeof COFFEE_STUDIO_OPTIONS.sweetness)[number]['id'];
}

export interface RecommendedCoffeeRecipe {
  id: string;
  tagAr: string;
  tagEn: string;
  titleAr: string;
  titleEn: string;
  reasonAr: string;
  reasonEn: string;
  matchedItemAr?: string;
  matchedItemEn?: string;
  config: CoffeeRecipeConfig;
  price: number;
  calories: number;
}

export function calculateCoffeeMetrics(config: CoffeeRecipeConfig) {
  const base =
    COFFEE_STUDIO_OPTIONS.bases.find((b) => b.id === config.baseId) ??
    COFFEE_STUDIO_OPTIONS.bases[0];
  const origin =
    COFFEE_STUDIO_OPTIONS.origins.find((o) => o.id === config.originId) ??
    COFFEE_STUDIO_OPTIONS.origins[0];
  const milk =
    COFFEE_STUDIO_OPTIONS.milks.find((m) => m.id === config.milkId) ??
    COFFEE_STUDIO_OPTIONS.milks[0];
  const size =
    COFFEE_STUDIO_OPTIONS.sizes.find((s) => s.id === config.sizeId) ??
    COFFEE_STUDIO_OPTIONS.sizes[0];
  const flavor =
    COFFEE_STUDIO_OPTIONS.flavors.find((f) => f.id === config.flavorId) ??
    COFFEE_STUDIO_OPTIONS.flavors[0];

  return {
    price: base.price + origin.priceDelta + milk.priceDelta + size.priceDelta + flavor.priceDelta,
    calories: base.calories + milk.calories + flavor.calories,
    base,
    origin,
    milk,
    size,
    flavor,
  };
}

function buildRecipe(
  id: string,
  tagAr: string,
  tagEn: string,
  titleAr: string,
  titleEn: string,
  reasonAr: string,
  reasonEn: string,
  config: CoffeeRecipeConfig,
  matchedItemAr?: string,
  matchedItemEn?: string
): RecommendedCoffeeRecipe {
  const { price, calories } = calculateCoffeeMetrics(config);
  return {
    id,
    tagAr,
    tagEn,
    titleAr,
    titleEn,
    reasonAr,
    reasonEn,
    matchedItemAr,
    matchedItemEn,
    config,
    price,
    calories,
  };
}

export function generateCoffeeRecommendations(
  orders: OrderHistoryRecord[]
): { recipes: RecommendedCoffeeRecipe[]; totalItemsAnalyzed: number; fromHistory: boolean } {
  const flatItems = orders.flatMap((ord) => ord.items || []);
  const totalItemsAnalyzed = flatItems.reduce((sum, it) => sum + Math.max(1, it.quantity || 1), 0);

  if (flatItems.length === 0) {
    return {
      totalItemsAnalyzed: 0,
      fromHistory: false,
      recipes: [
        buildRecipe(
          'starter-cardamom-oat',
          'توقيع المحمصة',
          'Roastery Signature',
          'إسبريسو الشوفان والهيل المثلج',
          'Iced Cardamom Oat Espresso',
          'وصفة متوازنة تبدأ بإسبريسو مزدوج وبن إثيوبي زهري مع حليب الشوفان ولمسة الهيل العربي.',
          'Balanced double espresso over floral Ethiopian beans, creamy barista oat milk, and aromatic wild cardamom.',
          {
            baseId: 'espresso',
            originId: 'ethiopia',
            milkId: 'oat',
            tempId: 'iced',
            sizeId: 'medium',
            flavorId: 'cardamom',
            sweetId: '50',
          }
        ),
        buildRecipe(
          'starter-v60-pure',
          'تقطير صافي',
          'Single-Origin Clarity',
          'تقطير V60 إثيوبيا نقي',
          'Pure Ethiopian V60 Pour-Over',
          'مناسبة لعشاق النكهات الزهرية الواضحة بدون حليب أو سكر لإبراز إيحاءات الياسمين والخوخ.',
          'Clean hand-poured filter coffee crafted to highlight bright jasmine blossom and white peach origin notes.',
          {
            baseId: 'v60',
            originId: 'ethiopia',
            milkId: 'none',
            tempId: 'hot',
            sizeId: 'medium',
            flavorId: 'plain',
            sweetId: '0',
          }
        ),
        buildRecipe(
          'starter-matcha-vanilla',
          'انتعاش نباتي',
          'Botanical Calm',
          'ماتشا بالفانيليا وحليب اللوز',
          'Iced Almond Vanilla Matcha',
          'كوب ناعم بطاقة هادئة يجمع بين الماتشا الاحتفالية وحليب اللوز المحمص وفانيليا مدغشقر.',
          'Smooth ceremonial Uji matcha whisked over roasted almond milk with natural Madagascar vanilla bean.',
          {
            baseId: 'matcha',
            originId: 'colombia',
            milkId: 'almond',
            tempId: 'iced',
            sizeId: 'medium',
            flavorId: 'vanilla',
            sweetId: '50',
          }
        ),
      ],
    };
  }

  // Score user taste dimensions from real Firestore orders
  let espressoScore = 0;
  let pourOverScore = 0;
  let coldBrewScore = 0;
  let matchaScore = 0;
  let oatScore = 0;
  let almondScore = 0;
  let wholeMilkScore = 0;
  let blackScore = 0;
  let icedScore = 0;
  let hotScore = 0;
  let cardamomScore = 0;
  let caramelScore = 0;
  let vanillaScore = 0;
  let unsweetScore = 0;
  let pastryCount = 0;
  let savoryCount = 0;
  let shishaCount = 0;

  let topDrinkItem: OrderHistoryItem | null = null;
  let topDrinkQty = 0;
  let topPairingItem: OrderHistoryItem | null = null;

  for (const item of flatItems) {
    const qty = Math.max(1, item.quantity || 1);
    const id = (item.sourceId || '').toLowerCase();
    const text = `${item.sourceId} ${item.nameEn} ${item.nameAr} ${item.summary || ''}`.toLowerCase();

    const isCoffeeOrTea =
      id.includes('latte') ||
      id.includes('v60') ||
      id.includes('flat-white') ||
      id.includes('espresso') ||
      id.includes('matcha') ||
      id.includes('custom-brew') ||
      id.includes('fizz');

    if (isCoffeeOrTea && qty >= topDrinkQty) {
      topDrinkQty = qty;
      topDrinkItem = item;
    }

    if (id.includes('tart') || id.includes('cheesecake') || id.includes('basque') || text.includes('تارت') || text.includes('تشيزكيك')) {
      pastryCount += qty;
      topPairingItem = item;
    } else if (id.includes('shisha') || text.includes('شيشة')) {
      shishaCount += qty;
      if (!topPairingItem) topPairingItem = item;
    } else if (
      id.includes('ribeye') ||
      id.includes('chicken') ||
      id.includes('cauliflower') ||
      id.includes('brioche') ||
      id.includes('shakshuka')
    ) {
      savoryCount += qty;
      if (!topPairingItem) topPairingItem = item;
    }

    if (id.includes('latte') || id.includes('flat-white') || id.includes('custom-brew-espresso') || text.includes('espresso') || text.includes('إسبريسو')) {
      espressoScore += qty * 2;
    }
    if (id.includes('v60') || id.includes('custom-brew-v60') || text.includes('pour-over') || text.includes('تقطير')) {
      pourOverScore += qty * 2;
    }
    if (id.includes('custom-brew-coldbrew') || text.includes('cold brew') || text.includes('كولد برو') || id.includes('iced-hibiscus-espresso')) {
      coldBrewScore += qty * 2;
    }
    if (id.includes('matcha') || text.includes('ماتشا')) {
      matchaScore += qty * 2;
    }

    if (text.includes('oat') || text.includes('شوفان')) oatScore += qty;
    if (text.includes('almond') || text.includes('لوز')) almondScore += qty;
    if (text.includes('whole') || text.includes('كامل الدسم') || id.includes('flat-white') || id.includes('latte')) {
      wholeMilkScore += qty;
    }
    if (text.includes('no milk') || text.includes('بدون حليب') || id.includes('v60') || id.includes('espresso-tonic')) {
      blackScore += qty;
    }

    if (text.includes('iced') || text.includes('مثلج') || text.includes('بارد') || id.includes('cold') || id.includes('fizz')) {
      icedScore += qty;
    } else if (isCoffeeOrTea) {
      hotScore += qty;
    }

    if (text.includes('cardamom') || text.includes('هيل')) cardamomScore += qty;
    if (text.includes('caramel') || text.includes('كراميل')) caramelScore += qty;
    if (text.includes('vanilla') || text.includes('فانيليا')) vanillaScore += qty;
    if (text.includes('unsweetened') || text.includes('0%') || id.includes('v60') || id.includes('flat-white')) {
      unsweetScore += qty;
    }
  }

  // Pick dominant primary base
  const baseScores: Array<{ id: CoffeeRecipeConfig['baseId']; score: number }> = [
    { id: 'espresso', score: espressoScore + (pastryCount > 0 ? 1 : 0) },
    { id: 'v60', score: pourOverScore + (savoryCount > 0 ? 1 : 0) },
    { id: 'coldbrew', score: coldBrewScore + (shishaCount > 0 ? 1 : 0) },
    { id: 'matcha', score: matchaScore },
  ];
  baseScores.sort((a, b) => b.score - a.score);
  const primaryBase = baseScores[0].id;
  const secondaryBase = baseScores[1].score > 0 ? baseScores[1].id : primaryBase === 'coldbrew' ? 'espresso' : 'coldbrew';

  // Pick milk preference
  let preferredMilk: CoffeeRecipeConfig['milkId'] = 'whole';
  if (blackScore > wholeMilkScore && blackScore >= oatScore && (primaryBase === 'v60' || primaryBase === 'coldbrew')) {
    preferredMilk = 'none';
  } else if (oatScore >= almondScore && oatScore > 0) {
    preferredMilk = 'oat';
  } else if (almondScore > 0) {
    preferredMilk = 'almond';
  } else if (primaryBase === 'v60') {
    preferredMilk = 'none';
  }

  // Pick temperature & flavor
  const preferredTemp: CoffeeRecipeConfig['tempId'] = icedScore >= hotScore ? 'iced' : 'hot';
  let preferredFlavor: CoffeeRecipeConfig['flavorId'] = 'plain';
  if (cardamomScore >= caramelScore && cardamomScore >= vanillaScore && cardamomScore > 0) {
    preferredFlavor = 'cardamom';
  } else if (caramelScore > vanillaScore && caramelScore > 0) {
    preferredFlavor = 'caramel';
  } else if (vanillaScore > 0) {
    preferredFlavor = 'vanilla';
  } else if (pastryCount > 0) {
    preferredFlavor = 'cardamom';
  }

  const preferredSweet: CoffeeRecipeConfig['sweetId'] =
    preferredFlavor === 'plain' && unsweetScore >= caramelScore ? '0' : preferredFlavor === 'caramel' ? '100' : '50';

  const preferredOrigin: CoffeeRecipeConfig['originId'] =
    primaryBase === 'v60' ? 'ethiopia' : pastryCount > 0 ? 'brazil' : 'colombia';

  const primaryMatchedAr = topDrinkItem?.nameAr || topPairingItem?.nameAr;
  const primaryMatchedEn = topDrinkItem?.nameEn || topPairingItem?.nameEn;

  const recipe1 = buildRecipe(
    'hist-signature-match',
    'تطابق ذوقك الشخصي',
    'Top History Match',
    preferredTemp === 'iced' ? 'وصفتك المخصصة المثلجة' : 'وصفتك المخصصة الدافئة',
    preferredTemp === 'iced' ? 'Your Tailored Iced Craft' : 'Your Tailored Warm Craft',
    primaryMatchedAr
      ? `مستوحاة مباشرة من طلباتك السابقة (${primaryMatchedAr}) بتوازن مثالي يناسب اختياراتك المفضلة.`
      : 'مُصممة خصيصاً بناءً على سجل طلباتك السابقة في سمّار.',
    primaryMatchedEn
      ? `Crafted directly from your previous orders of ${primaryMatchedEn}, matching your preferred roast, milk, and temperature.`
      : 'Tailored directly from your past SAMMAR order history.',
    {
      baseId: primaryBase,
      originId: preferredOrigin,
      milkId: preferredMilk,
      tempId: preferredTemp,
      sizeId: 'medium',
      flavorId: preferredFlavor,
      sweetId: preferredSweet,
    },
    primaryMatchedAr,
    primaryMatchedEn
  );

  // Recipe 2: Next-step discovery / temperature twist
  const twistTemp: CoffeeRecipeConfig['tempId'] = preferredTemp === 'iced' ? 'hot' : 'iced';
  const twistMilk: CoffeeRecipeConfig['milkId'] =
    preferredMilk === 'none' ? 'oat' : primaryBase === 'v60' ? 'none' : preferredMilk;
  const twistFlavor: CoffeeRecipeConfig['flavorId'] =
    preferredFlavor === 'caramel' ? 'cardamom' : preferredFlavor === 'cardamom' ? 'vanilla' : 'caramel';

  const recipe2 = buildRecipe(
    'hist-exploration',
    twistTemp === 'iced' ? 'تجربة منعشة مقترحة' : 'تجربة دافئة مقترحة',
    twistTemp === 'iced' ? 'Refreshing Twist' : 'Warm Roastery Twist',
    secondaryBase === 'coldbrew'
      ? 'كولد برو معتق بلمسة كراميل وهيل'
      : 'استخلاص بديل بلمسة نكهة جديدة',
    secondaryBase === 'coldbrew'
      ? '18h Slow Cold Brew Reserve'
      : 'Roaster’s Next-Step Exploration',
    shishaCount > 0
      ? `تم اختيارها لتتناغم مع جلساتك السابقة (${topPairingItem?.nameAr || 'الشيشة والتراس'}) بانتعاش متوازن.`
      : 'تنويع لطيف يحافظ على درجة التحميص المفضلة لديك مع إيحاءات نكهة جديدة.',
    shishaCount > 0
      ? `Balanced to complement your past ${topPairingItem?.nameEn || 'lounge'} sessions with clean, refreshing body.`
      : 'A curated next step keeping your favorite roast depth while introducing a contrasting temperature and finish.',
    {
      baseId: secondaryBase,
      originId: preferredOrigin === 'ethiopia' ? 'colombia' : 'ethiopia',
      milkId: twistMilk,
      tempId: twistTemp,
      sizeId: 'large',
      flavorId: twistFlavor,
      sweetId: '50',
    },
    topPairingItem?.nameAr,
    topPairingItem?.nameEn
  );

  // Recipe 3: Food / Dessert Pairing recipe
  const recipe3 = buildRecipe(
    'hist-pairing-pick',
    pastryCount > 0 ? 'متناغم مع الحلويات' : savoryCount > 0 ? 'متناغم مع الأطباق' : 'اختيار الباريستا لك',
    pastryCount > 0 ? 'Pastry-Paired Brew' : savoryCount > 0 ? 'Kitchen-Paired Brew' : 'Barista Companion Pick',
    pastryCount > 0
      ? 'فلات وايت برازيلي داكن بدون سكر'
      : 'تقطير إثيوبي مشرق متوسط القوام',
    pastryCount > 0
      ? 'Cocoa-Roast Brazil Unsweetened Espresso'
      : 'Floral Ethiopian Balance Pour',
    pastryCount > 0
      ? `بن البرازيل الداكن بدون سكر يوازن حلاوة اختياراتك السابقة مثل ${topPairingItem?.nameAr || 'الحلويات'}.`
      : savoryCount > 0
      ? `حموضة إثيوبية مشرقة تكمل وجباتك السابقة مثل ${topPairingItem?.nameAr || 'الأطباق الرئيسية'}.`
      : 'كوب مسائي متوازن يكمل مشروباتك المعتادة بقوام مخملي.',
    pastryCount > 0
      ? `Unsweetened dark Brazilian cocoa notes intentionally cut through rich sweets like ${topPairingItem?.nameEn || 'pastries'} from your history.`
      : savoryCount > 0
      ? `Crisp floral Ethiopian brightness pairs cleanly alongside savory dishes like ${topPairingItem?.nameEn || 'kitchen plates'}.`
      : 'A velvet cocoa-toned companion recipe balancing your regular drink orders.',
    {
      baseId: pastryCount > 0 ? 'espresso' : 'v60',
      originId: pastryCount > 0 ? 'brazil' : 'ethiopia',
      milkId: pastryCount > 0 ? 'whole' : 'none',
      tempId: pastryCount > 0 ? 'hot' : 'iced',
      sizeId: 'small',
      flavorId: 'plain',
      sweetId: '0',
    },
    topPairingItem?.nameAr,
    topPairingItem?.nameEn
  );

  return {
    totalItemsAnalyzed,
    fromHistory: true,
    recipes: [recipe1, recipe2, recipe3],
  };
}
