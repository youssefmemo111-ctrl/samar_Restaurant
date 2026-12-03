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
  hero: '/src/assets/images/hero_sammar_dining_1796312746463.jpg',
  steak: '/src/assets/images/dish_lamb_steak_plate_1796312746375.jpg',
  brunch: '/src/assets/images/dish_truffle_brunch_eggs_1796312747274.jpg',
  latte: '/src/assets/images/cafe_signature_latte_pourover_1796312747844.jpg',
  dessert: '/src/assets/images/dessert_pistachio_date_tart_1796312747840.jpg',
  patio: '/src/assets/images/zone_patio_cafe_lounge_1796312748556.jpg',
  shisha: '/src/assets/images/lounge_shisha_terrace_1796313791580.jpg',
  music: '/src/assets/images/stage_live_singing_oud_1796313791697.jpg',
  games: '/src/assets/images/lounge_games_billiards_1796313791571.jpg',
  galleryCoffee: '/src/assets/images/gallery_specialty_espresso_bar_1796318350908.jpg',
  galleryFeast: '/src/assets/images/gallery_signature_woodfire_feast_1796318351552.jpg',
  galleryAmbiance: '/src/assets/images/gallery_evening_lounge_ambiance_1796318352721.jpg',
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
    descAr: 'إسبريسو متوازن بنكهات الكاكاو والبندق المحمص مع رغوة حليب دقيقة القوام.',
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
    motif: 'botanical',
    sizes: [
      { id: 'regular', labelAr: 'وسط (300 مل)', labelEn: 'Regular (10 oz)', priceDelta: 0 },
      { id: 'large', labelAr: 'كبير (420 مل)', labelEn: 'Large (14 oz)', priceDelta: 30 },
    ],
    addons: [
      { id: 'honey-drizzle', labelAr: 'تحلية بعسل السدر', labelEn: 'Wild Sidr Honey', priceDelta: 20 },
    ],
  },
  {
    id: 'mint-citrus-fizz',
    category: 'cold',
    nameAr: 'مشروب الحمضيات والنعناع الفوار (خالي من الكافيين)',
    nameEn: 'Sparkling Yuzu, Mint & Cucumber',
    descAr: 'مشروب نباتي بارد خالٍ تماماً من الكافيين بالخيار الطازج والنعناع واليوزو المنعش.',
    descEn: 'Zero-caffeine botanical refresher crafted with muddled garden mint, crisp cucumber, and sparkling yuzu.',
    price: 90,
    calories: 65,
    prepMinutes: 4,
    dietary: ['vegan', 'gluten-free', 'caffeine-free'],
    motif: 'botanical',
    sizes: [
      { id: 'regular', labelAr: 'كأس بارد (340 مل)', labelEn: 'Tall Glass (12 oz)', priceDelta: 0 },
    ],
    addons: [
      { id: 'ginger-shot', labelAr: 'إضافة زنجبيل طازج', labelEn: 'Fresh Ginger Press', priceDelta: 15 },
    ],
  },
  {
    id: 'pistachio-date-tart',
    category: 'desserts',
    nameAr: 'تارت التمر المكرمل والفستق الحلبي',
    nameEn: 'Caramelized Date & Pistachio Tartlet',
    descAr: 'عجينة بسكويت زبدية محشوة بتمر سكري مكرمل وكريمة الماسكربوني بالفانيليا والفستق المحمص.',
    descEn: 'Crisp butter pastry filled with warm caramelized dates, whipped vanilla mascarpone, and crushed roasted pistachios.',
    price: 145,
    calories: 380,
    prepMinutes: 6,
    dietary: ['signature'],
    imageUrl: GENERATED_IMAGES.dessert,
    motif: 'pastry',
    sizes: [
      { id: 'single', labelAr: 'قطعة دافئة', labelEn: 'Warm Single Tart', priceDelta: 0 },
    ],
    addons: [
      { id: 'espresso-pour', labelAr: 'جرعة إسبريسو للسكب (أفوغاتو)', labelEn: 'Side Espresso Pour', priceDelta: 30 },
      { id: 'vanilla-gelato', labelAr: 'كرة جيلاتو فانيليا', labelEn: 'Madagascar Vanilla Gelato', priceDelta: 45 },
    ],
  },
  {
    id: 'burnt-basque-espresso',
    category: 'desserts',
    nameAr: 'تشيزكيك باسك المحروق بصوص القهوة',
    nameEn: 'San Sebastián Cheesecake & Espresso Glaze',
    descAr: 'تشيزكيك كريمي مخبوز على حرارة عالية بقشرة مكرملة يقدم مع صلصة قهوة إسبريسو دافئة.',
    descEn: 'Creamy caramelized Basque cheesecake baked to a deep amber crust with warm dark espresso ganache.',
    price: 160,
    calories: 440,
    prepMinutes: 5,
    dietary: ['gluten-free'],
    motif: 'pastry',
    sizes: [
      { id: 'slice', labelAr: 'شريحة كلاسيكية', labelEn: 'Classic Slice', priceDelta: 0 },
    ],
    addons: [
      { id: 'roasted-pecan', labelAr: 'جوز البيكان المكرمل', labelEn: 'Candied Pecans', priceDelta: 30 },
    ],
  },
];

export const SEATING_ZONES: SeatingZone[] = [
  {
    id: 'indoor',
    nameAr: 'الصالة الداخلية الدافئة',
    nameEn: 'Warm Walnut Dining Hall',
    descAr: 'طاولات خشب الجوز وإضاءة هادئة مثالية للغداء والعشاء العائلي.',
    descEn: 'Handcrafted walnut tables and ambient acoustics ideal for unhurried lunches and evening dining.',
    capacityTables: 8,
    atmosphereAr: 'مريح · مناسب للعشاء والمجموعات',
    atmosphereEn: 'Cozy · Ideal for dining & groups',
  },
  {
    id: 'patio',
    nameAr: 'التراس والحديقة الشمسية',
    nameEn: 'Sunlit Olive Patio',
    descAr: 'جلسات مشرقة محاطة بأشجار الزيتون والنسيم الطبيعي للبرانش والمساء.',
    descEn: 'Airy garden terrace framed by olive trees and natural daylight for relaxed brunch and evenings.',
    capacityTables: 6,
    atmosphereAr: 'إضاءة طبيعية · هواء طلق',
    atmosphereEn: 'Daylight · Open-air terrace',
    imageUrl: GENERATED_IMAGES.patio,
  },
  {
    id: 'shisha_terrace',
    nameAr: 'تراس الشيشة واللاونج المسائي',
    nameEn: 'Twilight Shisha Terrace',
    descAr: 'جلسات مريحة في الهواء الطلق مخصصة لعشاق الشيشة المختارة والمشروبات المسائية.',
    descEn: 'Dedicated open-air lounge terrace with brass lanterns tailored for artisanal shisha sessions.',
    capacityTables: 8,
    atmosphereAr: 'مسائي · خدمة شيشة متكاملة',
    atmosphereEn: 'Evening · Full shisha service',
    imageUrl: GENERATED_IMAGES.shisha,
  },
  {
    id: 'stage_front',
    nameAr: 'صفوف المسرح والغناء الحي',
    nameEn: 'Live Music Front Row',
    descAr: 'طاولات قريبة من منصة العود والطرب والغناء الحي مع رؤية مباشرة للمسرح.',
    descEn: 'Acoustic front-row tables facing the live singing and oud performance stage.',
    capacityTables: 6,
    atmosphereAr: 'طرب وغناء · إطلالة مسرحية',
    atmosphereEn: 'Live vocals · Stage view',
    imageUrl: GENERATED_IMAGES.music,
  },
  {
    id: 'games_lounge',
    nameAr: 'صالة الألعاب والبلياردو',
    nameEn: 'Games & Billiards Lounge',
    descAr: 'قرب طاولات البلياردو والشطرنج وطاولات المجموعات لأمسيات التحدي والمرح.',
    descEn: 'Adjacent to our walnut billiards tables and social board-game booths.',
    capacityTables: 6,
    atmosphereAr: 'تفاعلي · ألعاب جماعية',
    atmosphereEn: 'Social · Billiards & board games',
    imageUrl: GENERATED_IMAGES.games,
  },
  {
    id: 'cafe_quiet',
    nameAr: 'ركن القهوة والعمل الهادئ',
    nameEn: 'Quiet Roastery Lounge',
    descAr: 'مقاعد مريحة مع مخارج طاقة وهدوء تام للقراءة أو العمل مع قهوتك المختصة.',
    descEn: 'Plush linen seating with discreet power outlets and calm acoustics tailored for reading or focus.',
    capacityTables: 6,
    atmosphereAr: 'هادئ · مناسب للعمل والقراءة',
    atmosphereEn: 'Quiet · Focus & specialty coffee',
  },
  {
    id: 'chef_counter',
    nameAr: 'بار التقطير والشيف المباشر',
    nameEn: 'Chef & Pour-Over Bar',
    descAr: 'مقاعد أمامية لمتابعة تحضير القهوة المقطرة وتقديم الأطباق مباشرة.',
    descEn: 'Front-row counter seats overlooking precision hand-brewed coffee and live culinary plating.',
    capacityTables: 4,
    atmosphereAr: 'تفاعلي · تجربة تذوق مباشرة',
    atmosphereEn: 'Interactive · Front-row tasting',
  },
];

export const TIME_SLOTS = ['09:00', '11:30', '14:00', '17:30', '20:00', '22:00'] as const;

export const COFFEE_STUDIO_OPTIONS = {
  bases: [
    { id: 'espresso', nameAr: 'إسبريسو مزدوج', nameEn: 'Double Espresso', price: 75, calories: 15, acidity: 65, body: 85 },
    { id: 'v60', nameAr: 'تقطير يدوي V60', nameEn: 'V60 Pour-Over', price: 95, calories: 5, acidity: 85, body: 45 },
    { id: 'coldbrew', nameAr: 'كولد برو معتّق 18 ساعة', nameEn: '18h Slow Cold Brew', price: 90, calories: 10, acidity: 40, body: 75 },
    { id: 'matcha', nameAr: 'ماتشا احتفالية مخفوقة', nameEn: 'Ceremonial Whisked Matcha', price: 110, calories: 30, acidity: 30, body: 70 },
  ],
  origins: [
    { id: 'ethiopia', nameAr: 'إثيوبيا ييرغاتشيف — تحميص فاتح زهري', nameEn: 'Ethiopia Yirgacheffe — Floral Light', priceDelta: 15 },
    { id: 'colombia', nameAr: 'كولومبيا ويلا — تحميص وسط متوازن', nameEn: 'Colombia Huila — Balanced Medium', priceDelta: 10 },
    { id: 'brazil', nameAr: 'البرازيل سيرادو — تحميص داكن شوكولاتي', nameEn: 'Brazil Cerrado — Cocoa Dark', priceDelta: 0 },
  ],
  milks: [
    { id: 'none', nameAr: 'سادة بدون حليب', nameEn: 'Black / No Milk', priceDelta: 0, calories: 0 },
    { id: 'whole', nameAr: 'حليب طازج كامل الدسم', nameEn: 'Fresh Whole Milk', priceDelta: 15, calories: 110 },
    { id: 'oat', nameAr: 'حليب شوفان باريستا', nameEn: 'Barista Oat Milk', priceDelta: 25, calories: 95 },
    { id: 'almond', nameAr: 'حليب لوز محمص', nameEn: 'Roasted Almond Milk', priceDelta: 25, calories: 60 },
  ],
  temps: [
    { id: 'hot', nameAr: 'ساخن', nameEn: 'Hot' },
    { id: 'iced', nameAr: 'مثلج', nameEn: 'Iced' },
  ],
  sizes: [
    { id: 'small', nameAr: 'صغير (200 مل)', nameEn: 'Small (7 oz)', priceDelta: 0 },
    { id: 'medium', nameAr: 'وسط (300 مل)', nameEn: 'Medium (10 oz)', priceDelta: 15 },
    { id: 'large', nameAr: 'كبير (420 مل)', nameEn: 'Large (14 oz)', priceDelta: 30 },
  ],
  flavors: [
    { id: 'plain', nameAr: 'بدون نكهة مضافة', nameEn: 'Pure Origin (No Syrup)', priceDelta: 0, calories: 0 },
    { id: 'cardamom', nameAr: 'منقوع الهيل العربي', nameEn: 'Infused Wild Cardamom', priceDelta: 15, calories: 25 },
    { id: 'caramel', nameAr: 'كراميل مملح منزلي', nameEn: 'House Salted Caramel', priceDelta: 20, calories: 65 },
    { id: 'vanilla', nameAr: 'فانيليا مدغشقر الطبيعية', nameEn: 'Madagascar Vanilla Bean', priceDelta: 20, calories: 55 },
  ],
  sweetness: [
    { id: '0', nameAr: 'بدون سكر (0%)', nameEn: 'Unsweetened (0%)' },
    { id: '50', nameAr: 'حلاوة خفيفة (50%)', nameEn: 'Light Sweet (50%)' },
    { id: '100', nameAr: 'حلاوة متوازنة (100%)', nameEn: 'Classic Sweet (100%)' },
  ],
} as const;

export const SHISHA_SIGNATURES = [
  {
    id: 'shisha-double-apple',
    nameAr: 'تفاحتين فاخر (نخلة / مزايا)',
    nameEn: 'Classic Double Apple Heritage',
    descAr: 'نكهة التفاحتين الأصيلة بتوازن اليانسون مع تحضير على فحم جوز الهند الطبيعي.',
    descEn: 'Authentic spiced double apple prepared in an artisanal clay bowl over natural coconut charcoal.',
    intensityAr: 'قوية وكلاسيكية',
    intensityEn: 'Bold · Traditional',
    price: 175,
  },
  {
    id: 'shisha-sammar-mist',
    nameAr: 'خلطة سمّار الخاصة (عنب + توت + نعناع مثلج)',
    nameEn: 'SAMMAR Velvet Mist (Grape, Berry & Ice Mint)',
    descAr: 'توليفة باردة ناعمة مع قاعدة ماء مثلجة بشرائح النعناع والليمون.',
    descEn: 'Smooth chilled blend of dark grape, wild berry, and crisp mint over an ice-mint glass base.',
    intensityAr: 'متوسطة ومنعشة',
    intensityEn: 'Smooth · Cooling',
    price: 215,
  },
  {
    id: 'shisha-lemon-mint',
    nameAr: 'ليمون ونعناع طازج مع مستكة',
    nameEn: 'Citrus Mint & Wild Mastic',
    descAr: 'حمضيات منعشة مع لمسة مستكة خفيفة تناسب جلسات بعد العشاء والقهوة.',
    descEn: 'Bright Sicilian lemon and garden mint lifted with aromatic mastic resin for evening sessions.',
    intensityAr: 'خفيفة وعطرية',
    intensityEn: 'Light · Aromatic',
    price: 195,
  },
  {
    id: 'shisha-peach-mango',
    nameAr: 'خوخ ومانجو استوائي بالثلج',
    nameEn: 'Spiced Peach & Chilled Mango',
    descAr: 'نكهة فاكهية غنية ودخان ناعم يقدّم بخرطوم سيليكون معقّم ورأس كالود لوتس.',
    descEn: 'Lush orchard peach and mango ice served with a sterilized silicone hose and heat management.',
    intensityAr: 'ناعم وفواكه',
    intensityEn: 'Velvet · Fruity',
    price: 205,
  },
] as const;

export const SHISHA_BUILDER = {
  flavors: [
    { id: 'double-apple', nameAr: 'تفاحتين أصلي', nameEn: 'Double Apple' },
    { id: 'mint', nameAr: 'نعناع طازج', nameEn: 'Garden Mint' },
    { id: 'grape', nameAr: 'عنب داكن', nameEn: 'Dark Grape' },
    { id: 'blueberry', nameAr: 'توت أزرق', nameEn: 'Blueberry' },
    { id: 'lemon', nameAr: 'ليمون حامض', nameEn: 'Zesty Lemon' },
    { id: 'gum-mint', nameAr: 'علكة بالنعناع', nameEn: 'Gum Mint' },
    { id: 'peach', nameAr: 'خوخ ناعم', nameEn: 'White Peach' },
    { id: 'watermelon-ice', nameAr: 'بطيخ مثلج', nameEn: 'Watermelon Ice' },
  ],
  bases: [
    { id: 'cold-water', nameAr: 'ماء بارد نقي', nameEn: 'Chilled Filtered Water', priceDelta: 0 },
    { id: 'ice-mint', nameAr: 'ثلج مع أوراق نعناع وليمون', nameEn: 'Crushed Ice, Mint & Lemon', priceDelta: 35 },
    { id: 'rose-milk', nameAr: 'ماء الورد والحليب المخفوق', nameEn: 'Rose Water & Milk Infused', priceDelta: 55 },
  ],
  bowls: [
    { id: 'egyptian-clay', nameAr: 'حجر فخار تقليدي', nameEn: 'Artisanal Clay Bowl', priceDelta: 0 },
    { id: 'kaloud-lotus', nameAr: 'رأس سيليكون + كالود لوتس', nameEn: 'Silicone + Kaloud Heat Manager', priceDelta: 45 },
    { id: 'fresh-fruit', nameAr: 'رأس فاكهة طبيعية (أناناس/جريب فروت)', nameEn: 'Fresh Carved Fruit Head', priceDelta: 95 },
  ],
  basePrice: 175,
} as const;

export const LIVE_MUSIC_SCHEDULE = [
  {
    id: 'thu-oud',
    dateLabelAr: 'الخميس 3 ديسمبر',
    dateLabelEn: 'Thu, Dec 3',
    time: '20:30 – 23:30',
    category: 'tarab' as const,
    artistAr: 'طارق المنشاوي وفرقة الوتر',
    artistEn: 'Tarek El-Menshawy & Al-Watar Ensemble',
    instrumentAr: 'عود وإيقاع شرقي',
    instrumentEn: 'Oud & Oriental Percussion',
    genreAr: 'عود وطرب عربي أصيل',
    genreEn: 'Acoustic Oud & Classic Arabic Tarab',
    experienceAr: 'أكثر من 14 عاماً على مسارح دار الأوبرا والزمالك',
    experienceEn: '14+ years performing across Cairo Opera House & Zamalek stages',
    bioAr: 'أمسية طربية دافئة تمزج بين الموشحات الكلاسيكية وروائع الزمن الجميل على أوتار العود الحي.',
    bioEn: 'An intimate evening weaving classical Arabic muwashahat and golden-era tarab melodies on live oud.',
    extendedBioAr:
      'عازف عود ومؤدٍ مصري تخرّج في بيت العود العربي، ويشتهر بتقديم تقاسيم مرتجلة على مقامات البياتي والحجاز والراست بمصاحبة الرق والطبلة في أجواء صالونات القاهرة الدافئة.',
    extendedBioEn:
      'Trained at the Cairo Arabic Oud House, Tarek leads a three-piece acoustic ensemble celebrated for expressive maqam taqasim and golden-era Cairo salon tarab.',
    specialtiesAr: ['تقاسيم العود الكلاسيكية', 'الطرب الشرقي الأصيل', 'الموشحات الأندلسية'],
    specialtiesEn: ['Classical Oud Taqasim', 'Golden-Era Arabic Tarab', 'Andalusian Muwashahat'],
    socials: [
      { platform: 'instagram' as const, handle: '@tarekelmenshawy.oud', url: 'https://instagram.com/tarekelmenshawy.oud' },
      { platform: 'youtube' as const, handle: 'Al-Watar Live Sessions', url: 'https://youtube.com/@alwatarsessions' },
      { platform: 'spotify' as const, handle: 'Tarek El-Menshawy', url: 'https://open.spotify.com' },
    ],
    repertoire: [
      { titleAr: 'سألوني الناس', titleEn: 'Saalouni El Nas', originalArtistAr: 'فيروز', originalArtistEn: 'Fairouz' },
      { titleAr: 'أهواك', titleEn: 'Ahwak', originalArtistAr: 'عبد الحليم حافظ', originalArtistEn: 'Abdel Halim Hafez' },
      { titleAr: 'إنت عمري', titleEn: 'Enta Omri', originalArtistAr: 'أم كلثوم', originalArtistEn: 'Umm Kulthum' },
    ],
    isTonight: true,
  },
  {
    id: 'fri-vocals',
    dateLabelAr: 'الجمعة 4 ديسمبر',
    dateLabelEn: 'Fri, Dec 4',
    time: '21:00 – 00:00',
    category: 'jazz' as const,
    artistAr: 'ليلى مراد الصغير (أكوستيك)',
    artistEn: 'Layla Acoustic Trio',
    instrumentAr: 'غناء وبيانو وكونترباص',
    instrumentEn: 'Vocals, Upright Piano & Contrabass',
    genreAr: 'أغانٍ فيروزية وجاز شرقي',
    genreEn: 'Fairouz Tributes & Oriental Jazz',
    experienceAr: 'مغنية جاز عربي وشاركت في مهرجان القاهرة للجاز',
    experienceEn: 'Cairo Jazz Festival alumna · 9 years vocal & chamber jazz',
    bioAr: 'توزيع معاصر لأشهر أغاني فيروز والرحابنة بروح الجاز الهادئ على أضواء الشموع.',
    bioEn: 'Warm candlelit jazz arrangements of classic Rahbani & Fairouz ballads.',
    extendedBioAr:
      'تمزج ليلى بين النغم الشرقي الدافئ وهارمونيات الجاز الناعمة مع بيانو أكوستيك وكونترباص، لتعيد صياغة أغنيات الرحابنة وفيروز وداليدا بلمسة حميمية تلائم أمسيات القهوة.',
    extendedBioEn:
      'Layla pairs silky jazz phrasing with Levant and Cairo classics, reimagining Rahbani, Fairouz, and Mediterranean chansons over upright piano and brushed percussion.',
    specialtiesAr: ['الجاز الشرقي المعاصر', 'أعمال الرحابنة وفيروز', 'الشانسون المتوسطي'],
    specialtiesEn: ['Oriental Vocal Jazz', 'Fairouz & Rahbani Tributes', 'Mediterranean Chanson'],
    socials: [
      { platform: 'instagram' as const, handle: '@layla.acoustictrio', url: 'https://instagram.com/layla.acoustictrio' },
      { platform: 'spotify' as const, handle: 'Layla Acoustic Trio', url: 'https://open.spotify.com' },
      { platform: 'youtube' as const, handle: 'Layla Trio Studio', url: 'https://youtube.com/@laylatriostudio' },
    ],
    repertoire: [
      { titleAr: 'كيفك إنت', titleEn: 'Kifak Enta', originalArtistAr: 'فيروز', originalArtistEn: 'Fairouz' },
      { titleAr: 'نسم علينا الهوى', titleEn: 'Nassam Alayna El Hawa', originalArtistAr: 'فيروز', originalArtistEn: 'Fairouz' },
      { titleAr: 'حلوة يا بلدي', titleEn: 'Helwa Ya Baladi', originalArtistAr: 'داليدا', originalArtistEn: 'Dalida' },
    ],
    isTonight: false,
  },
  {
    id: 'sat-guitar',
    dateLabelAr: 'السبت 5 ديسمبر',
    dateLabelEn: 'Sat, Dec 5',
    time: '20:00 – 23:00',
    category: 'jazz' as const,
    artistAr: 'كريم وجيه — جيتار وغناء حي',
    artistEn: 'Karim Wagih — Live Guitar & Vocals',
    instrumentAr: 'جيتار أكوستيك وغناء',
    instrumentEn: 'Acoustic Guitar & Vocals',
    genreAr: 'بوب هادئ وكلاسيكيات عربية',
    genreEn: 'Warm Acoustic Pop & Arabic Classics',
    experienceAr: 'مؤلف موسيقي وعازف أكوستيك جيتار في مسارح القاهرة المستقلة',
    experienceEn: 'Independent Cairo acoustic songwriter · 200+ live club nights',
    bioAr: 'جلسة غنائية تفاعلية بالأكوستيك جيتار تجمع بين الأغاني الشبابية الهادئة والكلاسيكيات.',
    bioEn: 'Interactive acoustic guitar set blending contemporary Arabic indie hits and warm classics.',
    extendedBioAr:
      'يعزف كريم بأسلوب الفنجرستيل الدافئ مع غناء تفاعلي قريب من الحضور، مقدماً مزيجاً متجدداً من البوب العربي الهادئ وأغاني التسعينيات والكلاسيكيات المحبوبة.',
    extendedBioEn:
      'Known for intricate fingerstyle nylon-guitar arrangements and warm crowd singalongs spanning 90s Arabic pop nostalgia, acoustic indie, and golden melodies.',
    specialtiesAr: ['جيتار فينجرستيل', 'إندي وبوب عربي هادئ', 'أغاني التسعينيات أكوستيك'],
    specialtiesEn: ['Fingerstyle Acoustic Guitar', 'Arabic Acoustic Indie', '90s Nostalgic Classics'],
    socials: [
      { platform: 'instagram' as const, handle: '@karimwagih.music', url: 'https://instagram.com/karimwagih.music' },
      { platform: 'youtube' as const, handle: 'Karim Wagih Unplugged', url: 'https://youtube.com/@karimwagihmusic' },
    ],
    repertoire: [
      { titleAr: 'تملي معاك', titleEn: 'Tamally Maak', originalArtistAr: 'عمرو دياب', originalArtistEn: 'Amr Diab' },
      { titleAr: 'كل ما أقول التوبة', titleEn: 'Kol Ma Aoul El Toba', originalArtistAr: 'عبد الحليم حافظ', originalArtistEn: 'Abdel Halim Hafez' },
      { titleAr: 'بتونس بيك', titleEn: 'Betwanes Beek', originalArtistAr: 'وردة', originalArtistEn: 'Warda' },
    ],
    isTonight: false,
  },
  {
    id: 'sun-kanun',
    dateLabelAr: 'الأحد 6 ديسمبر',
    dateLabelEn: 'Sun, Dec 6',
    time: '19:30 – 22:00',
    category: 'tarab' as const,
    artistAr: 'ندى الشريف — عزف قانون وغناء',
    artistEn: 'Nada El-Sherif — Qanun & Vocals',
    instrumentAr: 'قانون وتشيلو',
    instrumentEn: 'Qanun & Cello Duet',
    genreAr: 'مقامات شرقية وسماعيات',
    genreEn: 'Oriental Maqam & Instrumental Chamber',
    experienceAr: 'عازفة قانون معتمدة بالموسيقى العربية منذ 10 سنوات',
    experienceEn: 'Conservatory-trained qanun soloist · 10 years ensemble experience',
    bioAr: 'تناغم آلة القانون مع التشيلو في أمسية هادئة تناسب عشاق القهوة المختصة والعشاء.',
    bioEn: 'Serene qanun and cello dialogue ideal for late evening coffee and unhurried dining.',
    extendedBioAr:
      'تقدّم ندى حواراً موسيقياً راقياً بين أوتار القانون النحاسية ودفء التشيلو، مع مقطوعات سماعيات ومقدمات موسيقية كلاسيكية تمنح صالة العشاء هدوءاً وفخامة خاصة.',
    extendedBioEn:
      'Nada brings together crystal-clear 78-string qanun textures and resonant cello harmonies, specializing in instrumental samai compositions and lyrical chamber ballads.',
    specialtiesAr: ['عزف القانون الشرقي', 'موسيقى الحجرة الشرقية', 'السماعيات والمقامات'],
    specialtiesEn: ['Classical Qanun Solo', 'Oriental Chamber Duets', 'Traditional Samai & Maqam'],
    socials: [
      { platform: 'instagram' as const, handle: '@nadaelsherif.qanun', url: 'https://instagram.com/nadaelsherif.qanun' },
      { platform: 'spotify' as const, handle: 'Nada El-Sherif Chamber', url: 'https://open.spotify.com' },
      { platform: 'youtube' as const, handle: 'Nada Qanun Sessions', url: 'https://youtube.com/@nadaqanun' },
    ],
    repertoire: [
      { titleAr: 'لما بدا يتثنى', titleEn: 'Lamma Bada Yatathanna', originalArtistAr: 'تراث أندلسي', originalArtistEn: 'Andalusian Heritage' },
      { titleAr: 'قارئة الفنجان', titleEn: 'Qareat El Fingan', originalArtistAr: 'عبد الحليم حافظ', originalArtistEn: 'Abdel Halim Hafez' },
      { titleAr: 'سيرة الحب', titleEn: 'Seeret El Hob', originalArtistAr: 'أم كلثوم', originalArtistEn: 'Umm Kulthum' },
    ],
    isTonight: false,
  },
  {
    id: 'mon-vinyl',
    dateLabelAr: 'الإثنين 7 ديسمبر',
    dateLabelEn: 'Mon, Dec 7',
    time: '19:00 – 22:30',
    category: 'lounge' as const,
    artistAr: 'أمسية فينيل ولاونج',
    artistEn: 'Warm Vinyl & Soul Lounge Set',
    instrumentAr: 'أسطوانات فينيل أصلية',
    instrumentEn: 'Analog Vinyl Turntables',
    genreAr: 'سول هادئ ولو-فاي عربي',
    genreEn: 'Downtempo Soul & Arabic Vinyl',
    experienceAr: 'مكتبة أسطوانات خاصة تضم أكثر من 900 ألبوم عربي وسول كلاسيكي',
    experienceEn: 'Curated analog crate-diggers · 900+ vintage Arabic & soul pressings',
    bioAr: 'مختارات موسيقية على أسطوانات الفينيل لتجربة عمل وقهوة هادئة في بداية الأسبوع.',
    bioEn: 'Curated analog vinyl selections crafted for focused evening coffee and conversation.',
    extendedBioAr:
      'رحلة صوتية دافئة على جهاز الأسطوانات التناظري تجمع بين تسجيلات السبعينيات المصرية النادرة وإيقاعات السول والنيوجاز الهادئ المناسبة لسهرات الأصدقاء والعمل المريح.',
    extendedBioEn:
      'An all-analog listening session spinning rare 1970s Cairo pressings alongside warm neo-soul and downtempo groove at conversation-friendly volume.',
    specialtiesAr: ['فينيل السبعينيات العربي', 'داون-تمبو وسول دافئ', 'موسيقى جلسات القهوة'],
    specialtiesEn: ['70s Arabic Vinyl Archives', 'Warm Neo-Soul & Downtempo', 'Evening Café Ambient Groove'],
    socials: [
      { platform: 'instagram' as const, handle: '@sammar.vinylclub', url: 'https://instagram.com/sammar.vinylclub' },
      { platform: 'spotify' as const, handle: 'SAMMAR Vinyl Mixtapes', url: 'https://open.spotify.com' },
    ],
    repertoire: [
      { titleAr: 'أنا لك على طول', titleEn: 'Ana Lak Ala Toul', originalArtistAr: 'عبد الحليم (ريمكس هادئ)', originalArtistEn: 'Abdel Halim (Downtempo)' },
      { titleAr: 'عاشق الروح', titleEn: 'Asheq El Rouh', originalArtistAr: 'محمد عبد الوهاب', originalArtistEn: 'Mohamed Abdel Wahab' },
      { titleAr: 'حبيتك بالصيف', titleEn: 'Habbaytak Bel Seif', originalArtistAr: 'فيروز', originalArtistEn: 'Fairouz' },
    ],
    isTonight: false,
  },
  {
    id: 'tue-duet',
    dateLabelAr: 'الثلاثاء 8 ديسمبر',
    dateLabelEn: 'Tue, Dec 8',
    time: '20:00 – 23:00',
    category: 'jazz' as const,
    artistAr: 'يوسف وسارة — دويتو بيانو وغناء',
    artistEn: 'Youssef & Sara — Piano & Vocal Duet',
    instrumentAr: 'بيانو وغناء ثنائي',
    instrumentEn: 'Grand Piano & Dual Vocals',
    genreAr: 'بالاد عربي وعالمي',
    genreEn: 'Arabic & International Ballads',
    experienceAr: 'ثنائي هارموني وبيانو في أمسيات الزمالك منذ 2020',
    experienceEn: 'Harmonic piano-vocal duo performing in Zamalek since 2020',
    bioAr: 'ثنائي غنائي يقدم روائع البالاد العربي والعالمي بإحساس دافئ وتوزيع بسيط.',
    bioEn: 'Intimate vocal harmonies paired with live piano across Arabic and timeless international ballads.',
    extendedBioAr:
      'يجتمع يوسف على البيانو وصوت سارة المتناغم لتقديم ثنائيات غنائية تمزج بين البالاد العربي الحديث وكلاسيكيات السول والفرانكو أراب بأسلوب راقٍ.',
    extendedBioEn:
      'Youssef and Sara craft rich two-part vocal harmonies around acoustic grand piano, flowing effortlessly between modern Arabic ballads and timeless soul standards.',
    specialtiesAr: ['الهارموني الصوتي الثنائي', 'بيانو أكوستيك بالاد', 'سول كلاسيكي وعربي'],
    specialtiesEn: ['Dual Vocal Harmonies', 'Acoustic Piano Ballads', 'Arabic & Classic Soul'],
    socials: [
      { platform: 'instagram' as const, handle: '@youssefandsara.live', url: 'https://instagram.com/youssefandsara.live' },
      { platform: 'youtube' as const, handle: 'Youssef & Sara Duets', url: 'https://youtube.com/@youssefandsaraduets' },
      { platform: 'spotify' as const, handle: 'Youssef & Sara', url: 'https://open.spotify.com' },
    ],
    repertoire: [
      { titleAr: 'على بالي', titleEn: 'Ala Bali', originalArtistAr: 'شيرين', originalArtistEn: 'Sherine' },
      { titleAr: 'موعود', titleEn: 'Mawoud', originalArtistAr: 'عبد الحليم حافظ', originalArtistEn: 'Abdel Halim Hafez' },
      { titleAr: 'يا مسافر وحدك', titleEn: 'Ya Msafer Wahdak', originalArtistAr: 'محمد عبد الوهاب', originalArtistEn: 'Mohamed Abdel Wahab' },
    ],
    isTonight: false,
  },
  {
    id: 'wed-tarab',
    dateLabelAr: 'الأربعاء 9 ديسمبر',
    dateLabelEn: 'Wed, Dec 9',
    time: '20:30 – 23:30',
    category: 'lounge' as const,
    artistAr: 'سهرة النيل — ناي وإيقاع ومودرن فلكلور',
    artistEn: 'Nile Breeze — Nay, Percussion & Modern Folk',
    instrumentAr: 'ناي وعود وإيقاعات',
    instrumentEn: 'Nay Flute, Oud & Percussion',
    genreAr: 'فلكلور مصري معاصر',
    genreEn: 'Contemporary Egyptian Folk & Lounge',
    experienceAr: 'رباعي موسيقي يحيي تراث النيل بروح التراس العصري',
    experienceEn: '4-piece ensemble reviving Egyptian Nile folk with modern terrace groove',
    bioAr: 'أجواء وسط الأسبوع المبهجة مع أنغام الناي المصري والإيقاعات الدافئة في التراس.',
    bioEn: 'Mid-week terrace session blending warm Egyptian nay melodies with acoustic groove.',
    extendedBioAr:
      'تأخذك فرقة سهرة النيل في جولة مبهجة عبر الفلكلور المصري الأصيل بإعادة توزيع أكوستيك تناسب سهرات التراس والشيشة، مع تألق خاص لآلة الناي والدف.',
    extendedBioEn:
      'Nile Breeze brings high-spirit Egyptian folk classics, soulful nay solos, and warm hand percussion crafted for lively Wednesday nights on the terrace.',
    specialtiesAr: ['عزف الناي المصري', 'الفلكلور النيلي المعاصر', 'إيقاعات التراس الشرقية'],
    specialtiesEn: ['Soulful Egyptian Nay', 'Modern Egyptian Folk', 'Acoustic Terrace Percussion'],
    socials: [
      { platform: 'instagram' as const, handle: '@nilebreeze.ensemble', url: 'https://instagram.com/nilebreeze.ensemble' },
      { platform: 'youtube' as const, handle: 'Nile Breeze Live', url: 'https://youtube.com/@nilebreezelive' },
    ],
    repertoire: [
      { titleAr: 'يا بنت السلطان', titleEn: 'Ya Bent El Sultan', originalArtistAr: 'أحمد عدوية (أكوستيك)', originalArtistEn: 'Ahmed Adaweya (Acoustic)' },
      { titleAr: 'سهر الليالي', titleEn: 'Sahar El Layali', originalArtistAr: 'فيروز', originalArtistEn: 'Fairouz' },
      { titleAr: 'نور العين', titleEn: 'Nour El Ein', originalArtistAr: 'عمرو دياب', originalArtistEn: 'Amr Diab' },
    ],
    isTonight: false,
  },
] as const;

export const LOUNGE_GAME_OPTIONS = [
  {
    id: 'walnut-billiards',
    bookingType: 'billiards' as const,
    nameAr: 'طاولة بلياردو خشب الجوز (8-Ball)',
    nameEn: 'Walnut Championship Billiards Table',
    descAr: 'طاولة احترافية بلباد أخضر فاخر مع عصي قياسية ومشروب ترحيبي.',
    descEn: 'Pro felt 8-ball walnut table with balanced cues and side drink service.',
    pricePerHour: 180,
    playersAr: '2 – 4 لاعبين',
    playersEn: '2 – 4 Players',
  },
  {
    id: 'ps5-vip',
    bookingType: 'ps5_vip' as const,
    nameAr: 'كابينة PlayStation 5 VIP (شاشة 4K)',
    nameEn: 'Private PS5 Pro VIP Booth (65" 4K)',
    descAr: 'أريكة خاصة مع 4 أذرع تحكم وأحدث ألعاب FIFA وFC وNBA وتيكين.',
    descEn: 'Private lounge sofa with 4 DualSense controllers, EA FC, NBA 2K, and Tekken.',
    pricePerHour: 240,
    playersAr: '2 – 4 لاعبين',
    playersEn: '2 – 4 Players',
  },
  {
    id: 'board-games-box',
    bookingType: 'board_games' as const,
    nameAr: 'صندوق الألعاب اللوحية (طاولة · شطرنج · دومينو · جاكارو)',
    nameEn: 'Artisanal Table Games Box (Backgammon · Chess · Jackaroo)',
    descAr: 'ألواح خشبية مصنعة يدوياً (طاولة زهر، شطرنج، دومينو، جاكارو، أونو) تقدم مباشرة على طاولتك.',
    descEn: 'Handcrafted wooden Backgammon, Chess, Dominoes, Jackaroo, and UNO brought to your table.',
    pricePerHour: 70,
    playersAr: '2 – 6 لاعبين',
    playersEn: '2 – 6 Players',
  },
] as const;
