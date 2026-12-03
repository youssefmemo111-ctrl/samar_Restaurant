export type MenuCategory = 'mains' | 'brunch' | 'coffee' | 'cold' | 'desserts';

export type DietaryTag = 'signature' | 'vegan' | 'gluten-free' | 'high-protein' | 'caffeine-free';

export interface AddonOption {
  id: string;
  labelAr: string;
  labelEn: string;
  priceDelta: number;
}

export interface SizeOption {
  id: string;
  labelAr: string;
  labelEn: string;
  priceDelta: number;
}

export interface MenuItem {
  id: string;
  category: MenuCategory;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  price: number;
  calories: number;
  prepMinutes: number;
  dietary: DietaryTag[];
  imageUrl?: string;
  motif: 'grill' | 'brunch' | 'coffee' | 'botanical' | 'pastry';
  sizes: SizeOption[];
  addons: AddonOption[];
}

export interface SeatingZone {
  id: 'indoor' | 'patio' | 'cafe_quiet' | 'chef_counter' | 'shisha_terrace' | 'stage_front' | 'games_lounge';
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  capacityTables: number;
  atmosphereAr: string;
  atmosphereEn: string;
  imageUrl?: string;
}

export const GENERATED_IMAGES = {
  hero: 'src/assets/images/hero_sammar_dining_1796312746463.jpg',
  steak: 'src/assets/images/dish_lamb_steak_plate_1796312746375.jpg',
  brunch: 'src/assets/images/dish_truffle_brunch_eggs_1796312747274.jpg',
  latte: 'src/assets/images/cafe_signature_latte_pourover_1796312747844.jpg',
  dessert: 'src/assets/images/dessert_pistachio_date_tart_1796312747840.jpg',
  patio: 'src/assets/images/zone_patio_cafe_lounge_1796312748556.jpg',
  shisha: 'src/assets/images/lounge_shisha_terrace_1796313791580.jpg',
  music: 'src/assets/images/stage_live_singing_oud_1796313791697.jpg',
  games: 'src/assets/images/lounge_games_billiards_1796313791571.jpg',
  galleryCoffee: 'src/assets/images/gallery_specialty_espresso_bar_1796318350908.jpg',
  galleryFeast: 'src/assets/images/gallery_signature_woodfire_feast_1796318351552.jpg',
  galleryAmbiance: 'src/assets/images/gallery_evening_lounge_ambiance_1796318352721.jpg',
} as const;

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'wood-fired-ribeye',
    category: 'mains',
    nameAr: 'ستيك ريب آي على حطب الزيتون',
    nameEn: 'Olive-Wood Fired Ribeye',
    descAr: 'شريحة لحم بقري معتّقة مشوية بالأعشاب البرية مع خضار موسمية مشوية وصلصة الزعفران المدخن.',
    descEn: 'Aged prime ribeye seared over olive wood with charred seasonal vegetables and smoked saffron jus.',
    price: 540,
    calories: 680,
    prepMinutes: 22,
    dietary: ['signature', 'high-protein', 'gluten-free'],
    imageUrl: GENERATED_IMAGES.steak,
    motif: 'grill',
    sizes: [
      { id: 'regular', labelAr: '250 جم قياسي', labelEn: '250g Classic Cut', priceDelta: 0 },
      { id: 'reserve', labelAr: '350 جم خاص', labelEn: '350g Reserve Cut', priceDelta: 140 },
    ],
    addons: [
      { id: 'truffle-butter', labelAr: 'زبدة الكمأة والأعشاب', labelEn: 'Black Truffle Herb Butter', priceDelta: 55 },
      { id: 'smoked-mash', labelAr: 'بطاطس مهروسة مدخنة', labelEn: 'Smoked Garlic Mash', priceDelta: 65 },
      { id: 'roast-marrow', labelAr: 'نخاع عظم مشوي', labelEn: 'Charred Bone Marrow', priceDelta: 85 },
    ],
  },
  {
    id: 'sumac-herb-chicken',
    category: 'mains',
    nameAr: 'دجاج مشوي بالسماق والحمضيات',
    nameEn: 'Sumac & Meyer Lemon Roasted Chicken',
    descAr: 'نصف دجاجة مخلية متبلة بالسماق البلدي وزيت الزيتون البكر مع كسكس بالأعشاب وصوص الطحينة.',
    descEn: 'Free-range half chicken glazed with wild sumac and preserved lemon over herbed pearl couscous.',
    price: 310,
    calories: 520,
    prepMinutes: 18,
    dietary: ['high-protein'],
    motif: 'grill',
    sizes: [
      { id: 'regular', labelAr: 'طبق قياسي', labelEn: 'Standard Plate', priceDelta: 0 },
      { id: 'sharing', labelAr: 'حصة مضاعفة', labelEn: 'Double Cut', priceDelta: 120 },
    ],
    addons: [
      { id: 'grilled-halloumi', labelAr: 'حلوم مشوي بالعسل', labelEn: 'Honey Seared Halloumi', priceDelta: 60 },
      { id: 'harissa-glaze', labelAr: 'صلصة هريسة مدخنة', labelEn: 'Smoked Harissa Glaze', priceDelta: 25 },
    ],
  },
  {
    id: 'roasted-cauliflower-tahini',
    category: 'mains',
    nameAr: 'قرنبيط مشوي بالطحينة والرمان',
    nameEn: 'Charred Cauliflower & Espresso Tahini',
    descAr: 'زهرات قرنبيط مشوية ببطء على الفحم فوق حمص بالكمون ودبس الرمان والصنوبر المحمص.',
    descEn: 'Slow-roasted cauliflower steak over whipped cumin hummus, pomegranate molasses, and toasted pine nuts.',
    price: 235,
    calories: 410,
    prepMinutes: 16,
    dietary: ['vegan', 'gluten-free'],
    motif: 'grill',
    sizes: [
      { id: 'regular', labelAr: 'طبق قياسي', labelEn: 'Standard Plate', priceDelta: 0 },
    ],
    addons: [
      { id: 'avocado-slice', labelAr: 'أفوكادو مشوي', labelEn: 'Charred Avocado', priceDelta: 45 },
      { id: 'dukkah-extra', labelAr: 'دقة فستق إضافية', labelEn: 'Extra Pistachio Dukkah', priceDelta: 30 },
    ],
  },
  {
    id: 'truffle-brioche-eggs',
    category: 'brunch',
    nameAr: 'بيض مسلوق على بريوش الساوردو واللبنة',
    nameEn: 'Poached Eggs on Sourdough & Labneh',
    descAr: 'خبز بريوش مخمر محمص مغطى ببيض مسلوق ولبنة مخفوقة وطماطم كرزية مشوية ودقة الفستق.',
    descEn: 'Toasted sourdough brioche layered with whipped labneh, soft poached eggs, blistered cherry tomatoes, and pistachio dukkah.',
    price: 215,
    calories: 460,
    prepMinutes: 12,
    dietary: ['signature', 'high-protein'],
    imageUrl: GENERATED_IMAGES.brunch,
    motif: 'brunch',
    sizes: [
      { id: 'regular', labelAr: 'شريحتان', labelEn: 'Two Slices', priceDelta: 0 },
      { id: 'hearty', labelAr: 'مع سلمون مدخن', labelEn: 'With Smoked Salmon', priceDelta: 110 },
    ],
    addons: [
      { id: 'truffle-oil', labelAr: 'رذاذ زيت الكمأة', labelEn: 'White Truffle Drizzle', priceDelta: 45 },
      { id: 'avocado-smash', labelAr: 'هريس الأفوكادو بالليمون', labelEn: 'Citrus Avocado Smash', priceDelta: 50 },
    ],
  },
  {
    id: 'shakshuka-skillet',
    category: 'brunch',
    nameAr: 'طاجن شكشوكة بالجبن العكاوي والزعتر',
    nameEn: 'Artisanal Cast-Iron Shakshuka',
    descAr: 'صلصة طماطم محمصة مع فلفل مشوي وبيض بلدي وجبن عكاوي دافئ يقدم مع خبز التنور الطازج.',
    descEn: 'Fire-roasted tomato and pepper ragout baked with farm eggs, melted akkawi cheese, and warm hearth bread.',
    price: 195,
    calories: 430,
    prepMinutes: 14,
    dietary: ['signature', 'high-protein'],
    motif: 'brunch',
    sizes: [
      { id: 'single', labelAr: 'طاجن فردي', labelEn: 'Single Skillet', priceDelta: 0 },
      { id: 'double', labelAr: 'طاجن للمشاركة', labelEn: 'Sharing Skillet', priceDelta: 95 },
    ],
    addons: [
      { id: 'sujuk-artisan', labelAr: 'سجق بقري متبل', labelEn: 'Spiced Beef Sujuk', priceDelta: 65 },
      { id: 'extra-bread', labelAr: 'خبز تنور إضافي', labelEn: 'Extra Hearth Flatbread', priceDelta: 25 },
    ],
  },
  {
    id: 'cardamom-caramel-latte',
    category: 'coffee',
    nameAr: 'سبانش لاتيه بالهيل والكراميل المملح',
    nameEn: 'Cardamom Salted Caramel Latte',
    descAr: 'جرعة إسبريسو مزدوجة من بن إثيوبي محمص طازج مع حليب مخملي وكراميل منزلي منقوع بالهيل.',
    descEn: 'Double ristretto of freshly roasted Ethiopian beans poured over velvety milk and house cardamom caramel.',
    price: 115,
    calories: 190,
    prepMinutes: 5,
    dietary: ['signature'],
    imageUrl: GENERATED_IMAGES.latte,
    motif: 'coffee',
    sizes: [
      { id: 'regular', labelAr: 'وسط (240 مل)', labelEn: 'Regular (8 oz)', priceDelta: 0 },
      { id: 'large', labelAr: 'كبير (360 مل)', labelEn: 'Large (12 oz)', priceDelta: 25 },
    ],
    addons: [
      { id: 'oat-milk', labelAr: 'حليب شوفان باريستا', labelEn: 'Barista Oat Milk', priceDelta: 20 },
      { id: 'extra-shot', labelAr: 'جرعة إسبريسو إضافية', labelEn: 'Extra Espresso Shot', priceDelta: 25 },
      { id: 'iced-prep', labelAr: 'تحضير مثلج', labelEn: 'Served Over Crystal Ice', priceDelta: 0 },
    ],
  },
  {
    id: 'ethiopian-v60',
    category: 'coffee',
    nameAr: 'قهوة مقطرة V60 — إثيوبيا ييرغاتشيف',
    nameEn: 'V60 Pour-Over — Ethiopian Yirgacheffe',
    descAr: 'تحضير يدوي دقيق بإيحاءات الياسمين والخوخ الأبيض والشاي الأسود، محمصة بدرجة فاتحة.',
    descEn: 'Precision hand-poured filter coffee with bright tasting notes of jasmine blossom, white peach, and bergamot.',
    price: 125,
    calories: 5,
    prepMinutes: 6,
    dietary: ['vegan', 'gluten-free'],
    motif: 'coffee',
    sizes: [
      { id: 'single-cup', labelAr: 'كوب فردي (250 مل)', labelEn: 'Single Cup (250 ml)', priceDelta: 0 },
      { id: 'carafe', labelAr: 'إبريق للمشاركة (500 مل)', labelEn: 'Sharing Carafe (500 ml)', priceDelta: 85 },
    ],
    addons: [
      { id: 'iced-flash', labelAr: 'تقطير بارد ياباني', labelEn: 'Japanese Flash-Chilled', priceDelta: 15 },
    ],
  },
  {
    id: 'velvet-flat-white',
    category: 'coffee',
    nameAr: 'فلات وايت كولومبي محمص',
    nameEn: 'Colombian Huila Flat White',
    descAr: 'إسبريسو متوازن بنكها الكاكاو والبندق المحمص مع رغوة حليب دقيقة القوام.',
    descEn: 'Balanced double espresso with toasted hazelnut and dark cocoa notes folded into micro-foamed milk.',
    price: 95,
    calories: 130,
    prepMinutes: 4,
    dietary: ['gluten-free'],
    motif: 'coffee',
    sizes: [
      { id: 'classic', labelAr: 'كلاسيك (180 مل)', labelEn: 'Classic (6 oz)', priceDelta: 0 },
    ],
    addons: [
      { id: 'almond-milk', labelAr: 'حليب لوز محمص', labelEn: 'Roasted Almond Milk', priceDelta: 20 },
      { id: 'decaf-beans', labelAr: 'بن منزوع الكافيين', labelEn: 'Swiss Water Decaf', priceDelta: 10 },
    ],
  },
  {
    id: 'iced-hibiscus-espresso',
    category: 'cold',
    nameAr: 'تونيك إسبريسو بالكركديه وإكليل الجبل',
    nameEn: 'Hibiscus Rosemary Espresso Tonic',
    descAr: 'مزيج منعش من خلاصة الكركديه البارد ومياه التونيك الفوارة مع طبقة إسبريسو غنية.',
    descEn: 'Chilled botanical hibiscus infusion and crisp tonic water crowned with bright single-origin espresso.',
    price: 120,
    calories: 85,
    prepMinutes: 4,
    dietary: ['vegan', 'gluten-free', 'signature'],
    motif: 'botanical',
    sizes: [
      { id: 'regular', labelAr: 'كأس بارد (340 مل)', labelEn: 'Tall Glass (12 oz)', priceDelta: 0 },
    ],
    addons: [
      { id: 'citrus-zest', labelAr: 'قشر برتقال دموي', labelEn: 'Blood Orange Twist', priceDelta: 15 },
    ],
  },
  {
    id: 'ceremonial-matcha-cloud',
    category: 'cold',
    nameAr: 'ماتشا يابانية مثلجة برغوة الفانيليا',
    nameEn: 'Iced Ceremonial Uji Matcha',
    descAr: 'مسحوق ماتشا ياباني أصلي مخفوق يدوياً مع حليب اللوز ورغوة فانيليا مدغشقر الخفيفة.',
    descEn: 'Hand-whisked ceremonial grade Uji matcha layered over cold almond milk and Madagascar vanilla foam.',
    price: 135,
    calories: 140,
    prepMinutes: 5,
    dietary: ['vegan', 'gluten-free'],
   
