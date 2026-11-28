export type SpreadIndex = 0 | 1 | 2;

export type ModelType =
  | 'holistic_torso'
  | 'cellular_atp'
  | 'digestive_tract'
  | 'esophagus_bolus'
  | 'intestinal_villi'
  | 'healthy_nutrition'
  | 'liver_pancreas'
  | 'oral_cavity'
  | 'stomach_cross'
  | 'small_intestine'
  | 'large_intestine'
  | 'circulatory_system'
  | 'heart_pump'
  | 'red_blood_cells'
  | 'blood_vessels'
  | 'oxygen_nutrients'
  | 'waste_co2_h2o'
  | 'full_body_integration'
  | 'respiration_exchange'
  | 'digestion_absorption';

export interface DissectPart {
  id: string;
  name: string;
  role: string;
  color: string;
}

export interface HotspotItem {
  id: string;
  index: number; // 1..20
  page: 1 | 2 | 3 | 4 | 5;
  spread: SpreadIndex;
  title: string;
  subtitle: string;
  category: 'الهضم' | 'الدوران' | 'التنفس' | 'الطاقة الحيوية';
  summary: string;
  equation: string;
  equationLabel: string;
  modelType: ModelType;
  accentColor: string;
  /** Normalized bounding box on the page (0..1 from top-left) */
  rect: { x: number; y: number; w: number; h: number };
  parts: DissectPart[];
}

export const MODEL_REFERENCE_IMAGES: Record<ModelType, string> = {
  holistic_torso: '/src/assets/images/cover_anatomy_atlas_1795813334943.jpg',
  full_body_integration: '/src/assets/images/organ_circulatory_body_1795814657254.jpg',
  cellular_atp: '/src/assets/images/organ_mitochondria_atp_1795814193693.jpg',
  digestive_tract: '/src/assets/images/organ_digestive_system_1795814658260.jpg',
  esophagus_bolus: '/src/assets/images/organ_digestive_system_1795814658260.jpg',
  intestinal_villi: '/src/assets/images/organ_intestinal_villus_1795814656978.jpg',
  healthy_nutrition: '/src/assets/images/organ_stomach_liver_1795814192947.jpg',
  liver_pancreas: '/src/assets/images/organ_stomach_liver_1795814192947.jpg',
  oral_cavity: '/src/assets/images/organ_oral_cavity_1795814193367.jpg',
  stomach_cross: '/src/assets/images/organ_stomach_liver_1795814192947.jpg',
  small_intestine: '/src/assets/images/organ_intestines_villi_1795814191952.jpg',
  large_intestine: '/src/assets/images/organ_intestines_villi_1795814191952.jpg',
  digestion_absorption: '/src/assets/images/organ_intestines_villi_1795814191952.jpg',
  circulatory_system: '/src/assets/images/organ_circulatory_body_1795814657254.jpg',
  heart_pump: '/src/assets/images/organ_heart_circulatory_1795814190637.jpg',
  red_blood_cells: '/src/assets/images/organ_blood_cells_1795814657987.jpg',
  blood_vessels: '/src/assets/images/organ_blood_vessel_cutaway_1795814658294.jpg',
  oxygen_nutrients: '/src/assets/images/organ_blood_vessel_cutaway_1795814658294.jpg',
  waste_co2_h2o: '/src/assets/images/organ_lungs_respiration_1795814192196.jpg',
  respiration_exchange: '/src/assets/images/organ_alveoli_organs_1795814659620.jpg',
};

export const SPREAD_INFO: Record<
  SpreadIndex,
  { label: string; pagesLabel: string; description: string }
> = {
  0: {
    label: 'الغلاف',
    pagesLabel: 'صفحة الغلاف (1)',
    description: 'الكتاب العلمي التفاعلي — اضغط على الرسوم أو افتح الكتاب',
  },
  1: {
    label: 'الصفحتان 2 و 3',
    pagesLabel: 'الهضم وأهميته · للاستئناس ومراحل الهضم',
    description: 'اضغط على أي رسم تشريحي لعرض مجسمه الواقعي القابل للتفكيك أعلى الكتاب',
  },
  2: {
    label: 'الصفحتان 4 و 5',
    pagesLabel: 'دور الدّم في الجسم · علاقة الدّم بالهضم والتنفّس',
    description: 'استكشف مضخة القلب والدم وتبادل الغازات وامتصاص المغذيات',
  },
};

export const HOTSPOTS: HotspotItem[] = [
  // =========================================================================
  // PAGE 1 — الغلاف (Cover: 2 interactive hotspots)
  // =========================================================================
  {
    id: 'h1',
    index: 1,
    page: 1,
    spread: 0,
    title: 'التكامل الحيوي لأجهزة جسم الإنسان',
    subtitle: 'الهضم والدوران والتنفّس في منظومة واحدة',
    category: 'الطاقة الحيوية',
    summary:
      'تتعاون الأجهزة الهضمية والدورانية والتنفسية لإيصال المغذيات والأكسجين إلى كل خلية وتخليص الجسم من الفضلات الغازية.',
    equation: 'C6H12O6 + 6 O2  ⟶  6 CO2 + 6 H2O + ATP',
    equationLabel: 'معادلة التنفّس الخلوي وإنتاج الطاقة',
    modelType: 'holistic_torso',
    accentColor: '#14b8a6',
    rect: { x: 0.16, y: 0.34, w: 0.68, h: 0.31 },
    parts: [
      { id: 'lungs', name: 'الرئتان والقصبة الهوائية', role: 'تزودان الدم بالأكسجين O2 وتطرحان غاز CO2', color: '#f472b6' },
      { id: 'heart', name: 'القلب والشرايين التاجية', role: 'يضخ الدم في دورة مغلقة إلى كافة الأعضاء', color: '#ef4444' },
      { id: 'stomach', name: 'المعدة والكبد والأمعاء', role: 'تهضم الطعام وتمتص المغذيات نحو الدم', color: '#f59e0b' },
      { id: 'vessels', name: 'الشبكة الوعائية الكبرى', role: 'تنقل المغذيات والأكسجين والفضلات', color: '#3b82f6' },
      { id: 'ribcage', name: 'القفص الصدري والهيكل', role: 'الإطار العظمي الواقي للأعضاء الحيوية', color: '#cbd5e1' },
    ],
  },
  {
    id: 'h2',
    index: 2,
    page: 1,
    spread: 0,
    title: 'جزيء الطاقة الحيوية (ATP) والتفاعلات الخلوية',
    subtitle: 'المحرّك الكيميائي للنمو والنشاط داخل الميتوكوندريا',
    category: 'الطاقة الحيوية',
    summary:
      'تتحول الجزيئات الغذائية المهضومة كالغلوكوز بوجود الأكسجين المنقول عبر الدم إلى طاقة كيميائية حيوية تبني الخلايا وتجددها.',
    equation: 'ATP + H2O  ⟶  ADP + Pi + الطاقة الحيوية',
    equationLabel: 'معادلة تحرّر الطاقة داخل الخلية',
    modelType: 'cellular_atp',
    accentColor: '#eab308',
    rect: { x: 0.17, y: 0.675, w: 0.66, h: 0.19 },
    parts: [
      { id: 'adenine', name: 'قاعدة الأدينين', role: 'الحلقة النيتروجينية الحاملة للطاقة', color: '#38bdf8' },
      { id: 'ribose', name: 'سكر الريبوز', role: 'حلقة خماسية تربط الفوسفات بالأدينين', color: '#a78bfa' },
      { id: 'p1', name: 'مجموعة الفوسفات الأولى', role: 'الرابطة البنيوية الأساسية', color: '#f59e0b' },
      { id: 'p2', name: 'مجموعة الفوسفات الثانية', role: 'مخزن طاقة متوسط التوتر', color: '#fb923c' },
      { id: 'p3', name: 'مجموعة الفوسفات الطرفية', role: 'تتحرر لتزويد الخلية بالطاقة الفورية', color: '#ef4444' },
    ],
  },

  // =========================================================================
  // PAGE 2 — الهضم وأهميته (3 interactive hotspots)
  // =========================================================================
  {
    id: 'h3',
    index: 3,
    page: 2,
    spread: 1,
    title: 'تشريح الجهاز الهضمي ومكوناته',
    subtitle: 'الفم، المرئ، المعدة، المعي الدقيق، المعي الغليظ',
    category: 'الهضم',
    summary:
      'يتكون الأنبوب الهضمي من الفم فالمرئ ثم المعدة فالمعي الدقيق فالمعي الغليظ، وينتهي بفتحة الشرج لتحويل الطعام إلى جزيئات ذائبة.',
    equation: 'الطعام المعقّد + H2O  —(الإنزيمات الهاضمة)→  جزيئات ذائبة',
    equationLabel: 'معادلة التحلّل المائي الهضمي العام',
    modelType: 'digestive_tract',
    accentColor: '#ec4899',
    rect: { x: 0.068, y: 0.132, w: 0.372, h: 0.358 },
    parts: [
      { id: 'mouth', name: 'الفم والبلعوم', role: 'مضغ الطعام وخلطه باللعاب لبدء الهضم', color: '#fb7185' },
      { id: 'esophagus', name: 'المرئ', role: 'أنبوب عضلي ينقل اللقمة إلى المعدة', color: '#f472b6' },
      { id: 'stomach', name: 'المعدة', role: 'كيس عضلي يمزج الطعام بالعصارة المعدية', color: '#f97316' },
      { id: 'small_int', name: 'المعي الدقيق', role: 'إتمام الهضم وامتصاص المغذيات إلى الدم', color: '#fbbf24' },
      { id: 'large_int', name: 'المعي الغليظ', role: 'امتصاص الماء وتجميع الفضلات للخروج', color: '#b45309' },
    ],
  },
  {
    id: 'h4',
    index: 4,
    page: 2,
    spread: 1,
    title: 'رحلة اللقمة الغذائية والحركة الدودية',
    subtitle: 'من الفم عبر المرئ إلى المعدة والأمعاء',
    category: 'الهضم',
    summary:
      'يدخل الطعام إلى الفم ليصل عبر المرئ إلى المعدة بفعل الانقباضات العضلية، ثم يتابع مساره إلى الأمعاء ليُهضم ويُمتص المفيد منه.',
    equation: 'النشا (C6H10O5)n + n H2O  —(الأميلاز اللعابي)→  مالتوز (C12H22O11)',
    equationLabel: 'معادلة تفكيك النشويات أثناء البلع والهضم الأولي',
    modelType: 'esophagus_bolus',
    accentColor: '#22c55e',
    rect: { x: 0.068, y: 0.498, w: 0.372, h: 0.382 },
    parts: [
      { id: 'outer_muscle', name: 'الطبقة العضلية الطولية', role: 'تتقلص لدفع اللقمة الغذائية للأسفل', color: '#f43f5e' },
      { id: 'mucosa', name: 'الغشاء المخاطي الداخلي', role: 'يفرز المخاط لتسهيل انزلاق الطعام', color: '#fda4af' },
      { id: 'bolus', name: 'اللقمة الغذائية', role: 'كتلة الطعام الممضوغ الممزوج باللعاب', color: '#4ade80' },
      { id: 'sphincter', name: 'العضلة العاصرة الفؤادية', role: 'بوابة تفتح لدخول الطعام إلى المعدة', color: '#fb923c' },
    ],
  },
  {
    id: 'h5',
    index: 5,
    page: 2,
    spread: 1,
    title: 'الفحص المجهري: الزغابات المعوية والامتصاص',
    subtitle: 'نقل الغذاء المفيد من المعي الدقيق إلى الدم',
    category: 'الهضم',
    summary:
      'تبطّن المعي الدقيق ملايين الزغابات الغنية بالشعيرات الدموية، فتلتقط الجزيئات الصغيرة الذائبة وتنقلها مباشرة إلى مجرى الدم.',
    equation: 'غلوكوز + أحماض أمينية (في المعي)  ⟶  مغذيات ذائبة في البلازما',
    equationLabel: 'معادلة انتقال نواتج الهضم عبر جدار الزغابة',
    modelType: 'intestinal_villi',
    accentColor: '#06b6d4',
    rect: { x: 0.452, y: 0.735, w: 0.472, h: 0.155 },
    parts: [
      { id: 'epithelium', name: 'الخلايا الطلائية والزغيبات', role: 'تضاعف مساحة سطح الامتصاص المعوي', color: '#fbbf24' },
      { id: 'arteriole', name: 'الشبكة الشريانية', role: 'تمد الزغابة بالدم المؤكسج', color: '#ef4444' },
      { id: 'venule', name: 'الشبكة الوريدية البابية', role: 'تحمل المغذيات الممتصة نحو الكبد والدم', color: '#3b82f6' },
      { id: 'lacteal', name: 'الوعاء اللمفاوي المركزي', role: 'يمتص الأحماض الدهنية والفيتامينات', color: '#10b981' },
      { id: 'nutrients', name: 'جزيئات المغذيات', role: 'غلوكوز وأحماض أمينية تعبر الجدار', color: '#38bdf8' },
    ],
  },

  // =========================================================================
  // PAGE 3 — للاستئناس: الهضم ومراحله (6 interactive hotspots)
  // =========================================================================
  {
    id: 'h6',
    index: 6,
    page: 3,
    spread: 1,
    title: 'أهمية الهضم: نأكل لنعيش وننمو',
    subtitle: 'تزويد الجسم بالطاقة وبناء وتجديد الخلايا',
    category: 'الطاقة الحيوية',
    summary:
      'تُحوّل الأغذية الصحية المتوازنة عبر الهضم إلى طاقة تحافظ على النشاط والحيوية، وإلى وحدات بناء لتجديد خلايا الجسم ونموها.',
    equation: 'غذاء + O2  ⟶  طاقة حرارية وحركية + بناء أنسجة جديدة',
    equationLabel: 'معادلة التغذية والنمو الخلوي',
    modelType: 'healthy_nutrition',
    accentColor: '#84cc16',
    rect: { x: 0.072, y: 0.238, w: 0.265, h: 0.382 },
    parts: [
      { id: 'glucose', name: 'جزيء الغلوكوز (وقود)', role: 'مصدر الطاقة السريعة للعضلات والدماغ', color: '#facc15' },
      { id: 'protein', name: 'سلسلة الأحماض الأمينية', role: 'وحدات بناء العضلات وتجديد الخلايا', color: '#38bdf8' },
      { id: 'lipid', name: 'الأحماض الدهنية', role: 'مخزون الطاقة وبناء الأغشية الخلوية', color: '#fb923c' },
      { id: 'vitamins', name: 'الفيتامينات والأملاح', role: 'عوامل مساعدة تحافظ على الصحة والمناعة', color: '#22c55e' },
    ],
  },
  {
    id: 'h7',
    index: 7,
    page: 3,
    spread: 1,
    title: 'الجهاز الهضمي والغدد الملحقة (الكبد والبنكرياس)',
    subtitle: 'التكامل بين القناة الهضمية والعصارات الهاضمة',
    category: 'الهضم',
    summary:
      'يصب الكبد عصارته الصفراوية ويفرز البنكرياس إنزيماته داخل بداية المعي الدقيق لتفكيك الدهون والبروتينات والسكريات بكفاءة عالية.',
    equation: 'دهون + أملاح صفراوية  —(ليباز البنكرياس)→  أحماض دهنية + غليسرول',
    equationLabel: 'معادلة استحلاب وهضم الدهون',
    modelType: 'liver_pancreas',
    accentColor: '#f97316',
    rect: { x: 0.345, y: 0.320, w: 0.305, h: 0.555 },
    parts: [
      { id: 'liver', name: 'الكبد (الفصان الأيمن والأيسر)', role: 'ينتج العصارة الصفراوية وينقي الدم الوارد', color: '#991b1b' },
      { id: 'gallbladder', name: 'المرارة والقناة الصفراوية', role: 'تخزن العصارة الصفراوية وتضخها عند الهضم', color: '#16a34a' },
      { id: 'pancreas', name: 'البنكرياس', role: 'يفرز الإنزيمات الهاضمة القوية والبيكربونات', color: '#facc15' },
      { id: 'duodenum', name: 'الاثني عشر', role: 'موضع التقاء العصارات بالطعام المهضوم', color: '#fb923c' },
      { id: 'stomach_ref', name: 'المعدة', role: 'تدفع الكيموس الحمضي نحو الاثني عشر', color: '#ef4444' },
    ],
  },
  {
    id: 'h8',
    index: 8,
    page: 3,
    spread: 1,
    title: 'المرحلة 1: الهضم في الفم',
    subtitle: 'تمضغ الأطعمة وتختلط باللعاب',
    category: 'الهضم',
    summary:
      'تبدأ الرحلة في الفم حيث تقطّع الأسنان الطعام وتطحنه ميكانيكياً، بينما يبدأ إنزيم الأميلاز في اللعاب بتفكيك النشا كيميائياً.',
    equation: '2 (C6H10O5)n + n H2O  —(الأميلاز)→  n C12H22O11 (مالتوز)',
    equationLabel: 'معادلة الهضم اللعابي في الفم',
    modelType: 'oral_cavity',
    accentColor: '#f43f5e',
    rect: { x: 0.658, y: 0.352, w: 0.252, h: 0.128 },
    parts: [
      { id: 'upper_teeth', name: 'القوس السنية العلوية', role: 'القواطع والأنياب والأضراس لطحن الطعام', color: '#f8fafc' },
      { id: 'lower_jaw', name: 'الفك السفلي والأسنان', role: 'حركة المضغ الميكانيكي القوية', color: '#e2e8f0' },
      { id: 'tongue', name: 'اللسان العضلي', role: 'يقلّب الطعام ويمزجه باللعاب ويدفعه للبلع', color: '#fb7185' },
      { id: 'salivary', name: 'الغدد اللعابية وقنواتها', role: 'تفرز اللعاب الغني بإنزيم الأميلاز', color: '#38bdf8' },
    ],
  },
  {
    id: 'h9',
    index: 9,
    page: 3,
    spread: 1,
    title: 'المرحلة 2: الهضم في المعدة',
    subtitle: 'تهضم الأطعمة بفعل العصارة المعدية',
    category: 'الهضم',
    summary:
      'تتقلص جدران المعدة لخلط الطعام مع العصارة المعدية المحتوية على حمض الهيدروكلوريك وإنزيم الببسين لتفكيك البروتينات وتحويلها إلى كيموس.',
    equation: 'بروتينات + H2O  —(ببسين + HCl)→  ببتيدات قصيرة',
    equationLabel: 'معادلة الهضم المعدي للبروتينات',
    modelType: 'stomach_cross',
    accentColor: '#fb7185',
    rect: { x: 0.658, y: 0.486, w: 0.252, h: 0.124 },
    parts: [
      { id: 'outer_wall', name: 'الجدار العضلي الخارجي', role: 'ثلاث طبقات عضلية تعجن الطعام', color: '#e11d48' },
      { id: 'rugae', name: 'الطيات المخاطية (الروغا)', role: 'تتمدد عند الامتلاء وتفرز المخاط الواقي', color: '#fda4af' },
      { id: 'acid_pool', name: 'العصارة المعدية (HCl)', role: 'وسط حمضي يقتل الجراثيم وينشط الببسين', color: '#a3e635' },
      { id: 'pylorus', name: 'البواب (العضلة العاصرة)', role: 'ينظم مرور الكيموس نحو المعي الدقيق', color: '#fb923c' },
    ],
  },
  {
    id: 'h10',
    index: 10,
    page: 3,
    spread: 1,
    title: 'المرحلة 3: الهضم في الأمعاء الدقيقة',
    subtitle: 'تُكسر المواد الغذائية إلى مواد بسيطة',
    category: 'الهضم',
    summary:
      'في الأمعاء الدقيقة يكتمل تفكيك السكريات والبروتينات والدهون إلى جزيئات بسيطة ذائبة جاهزة للعبور نحو الدم.',
    equation: 'مالتوز + H2O  —(مالتاز)→  2 غلوكوز (C6H12O6)',
    equationLabel: 'معادلة التحلّل النهائي للسكريات في الأمعاء الدقيقة',
    modelType: 'small_intestine',
    accentColor: '#f59e0b',
    rect: { x: 0.658, y: 0.614, w: 0.252, h: 0.124 },
    parts: [
      { id: 'jejunum', name: 'اللفات المعوية (الصائم)', role: 'الأنبوب الملتف الذي يتم فيه الامتصاص الأعظم', color: '#f59e0b' },
      { id: 'ileum', name: 'اللفائفي', role: 'يمتص بقايا المغذيات والأملاح الصفراوية', color: '#fbbf24' },
      { id: 'mesentery', name: 'المساريقا والشبكة الوعائية', role: 'حزمة الأوعية الدموية المغذية والناقلة للمغذيات', color: '#ef4444' },
      { id: 'enzymes', name: 'المركب الإنزيمي المعوي', role: 'يفكك الجزيئات إلى وحدات أحادية ذائبة', color: '#38bdf8' },
    ],
  },
  {
    id: 'h11',
    index: 11,
    page: 3,
    spread: 1,
    title: 'المرحلة 4: الأمعاء الغليظة وامتصاص الماء',
    subtitle: 'يمتص الماء وتتشكل الفضلات الصلبة',
    category: 'الهضم',
    summary:
      'تصل بقايا الطعام غير المهضومة إلى المعي الغليظ، حيث يمتص جداره الماء والأملاح المعدنية وتُطرح الفضلات عبر فتحة الشرج.',
    equation: 'بقايا غير مهضومة + ماء  ⟶  ماء ممتص (للدم) + فضلات صلبة',
    equationLabel: 'معادلة استعادة الماء وتكثيف الفضلات',
    modelType: 'large_intestine',
    accentColor: '#d97706',
    rect: { x: 0.658, y: 0.742, w: 0.252, h: 0.132 },
    parts: [
      { id: 'ascending', name: 'الأعور والزائدة والقولون الصاعد', role: 'يستقبل الفضلات السائلة من المعي الدقيق', color: '#d97706' },
      { id: 'transverse', name: 'القولون المستعرض ذو التقببات', role: 'يمتص الجزء الأكبر من الماء والأملاح', color: '#b45309' },
      { id: 'descending', name: 'القولون النازل والمستقيم', role: 'يكثّف الفضلات ويدفعها نحو المستقيم', color: '#92400e' },
      { id: 'water_drops', name: 'جزيئات الماء الممتصة', role: 'تعود إلى الدورة الدموية للحفاظ على ترطيب الجسم', color: '#38bdf8' },
    ],
  },

  // =========================================================================
  // PAGE 4 — دور الدم في الجسم (7 interactive hotspots)
  // =========================================================================
  {
    id: 'h12',
    index: 12,
    page: 4,
    spread: 2,
    title: 'الدورة الدموية المغلقة في الجسم',
    subtitle: 'ينتقل الدم في اتجاه واحد إلى كامل أنحاء الجسم',
    category: 'الدوران',
    summary:
      'يتدفق الدم باستمرار داخل شبكة مغلقة من الشرايين والأوردة في مسار موحد الاتجاه لضمان وصول الغذاء والأكسجين لكل الأعضاء.',
    equation: 'دم مؤكسج (شرايين) ⟶ الأنسجة  |  دم محمّل بـ CO2 (أوردة) ⟶ الرئتان',
    equationLabel: 'معادلة مسار الدورة الدموية الكبرى والصغرى',
    modelType: 'circulatory_system',
    accentColor: '#3b82f6',
    rect: { x: 0.068, y: 0.198, w: 0.115, h: 0.172 },
    parts: [
      { id: 'arterial_tree', name: 'الشبكة الشريانية (أحمر)', role: 'توزع الدم الغني بالأكسجين والمغذيات', color: '#ef4444' },
      { id: 'venous_tree', name: 'الشبكة الوريدية (أزرق)', role: 'تعيد الدم المحمّل بثاني أكسيد الكربون', color: '#3b82f6' },
      { id: 'core_heart', name: 'القلب المركزي', role: 'المضخة المزدوجة للدورتين الدمويتين', color: '#dc2626' },
      { id: 'silhouette', name: 'الحيز الجسدي', role: 'امتداد الشعيرات إلى الدماغ والأطراف', color: '#94a3b8' },
    ],
  },
  {
    id: 'h13',
    index: 13,
    page: 4,
    spread: 2,
    title: 'القلب: مضخة الدّم',
    subtitle: 'يضخّ الدّم، يدفع ويمتص الدّم باستمرار',
    category: 'الدوران',
    summary:
      'القلب عضلة قوية تنقبض وتنبسط بإيقاع منتظم لتدفع الدم المؤكسج إلى كافة الأعضاء وتستقبل الدم العائد لضخه نحو الرئتين.',
    equation: 'النتاج القلبي (CO) = معدل النبض (HR) × حجم الضربة (SV)',
    equationLabel: 'المعادلة الفيزيولوجية لضخ القلب',
    modelType: 'heart_pump',
    accentColor: '#ef4444',
    rect: { x: 0.354, y: 0.272, w: 0.095, h: 0.098 },
    parts: [
      { id: 'left_ventricle', name: 'البطين الأيسر', role: 'يضخ الدم المؤكسج بقوة إلى جميع أنحاء الجسم', color: '#dc2626' },
      { id: 'right_ventricle', name: 'البطين الأيمن', role: 'يدفع الدم نحو الرئتين لتنقيته من CO2', color: '#2563eb' },
      { id: 'atria', name: 'الأذينان (الأيمن والأيسر)', role: 'يستقبلان الدم العائد من الجسم والرئتين', color: '#f87171' },
      { id: 'aorta', name: 'الشريان الأبهر والوريد الأجوف', role: 'الأوعية الكبرى الخارجة والداخلة للقلب', color: '#ef4444' },
      { id: 'valves', name: 'الصمامات القلبية', role: 'تضمن سير الدم في اتجاه واحد دون رجوع', color: '#fde047' },
    ],
  },
  {
    id: 'h14',
    index: 14,
    page: 4,
    spread: 2,
    title: 'الدّم وكريات الدّم الحمراء',
    subtitle: 'الناقل الحيوي للأكسجين والمغذيات',
    category: 'الدوران',
    summary:
      'يتكون الدم من البلازما السائلة وكريات الدم الحمراء الغنية بالهيموغلوبين الذي يرتبط بالأكسجين لنقله إلى خلايا الجسم.',
    equation: 'Hb + 4 O2  ⇌  Hb(O2)4  (أوكسي هيموغلوبين)',
    equationLabel: 'معادلة ارتباط الأكسجين بالهيموغلوبين في الدم',
    modelType: 'red_blood_cells',
    accentColor: '#dc2626',
    rect: { x: 0.268, y: 0.272, w: 0.085, h: 0.098 },
    parts: [
      { id: 'rbc_cluster', name: 'كريات الدم الحمراء (قرصية مقعّرة)', role: 'تحمل جزيئات الهيموغلوبين الناقلة للأكسجين', color: '#dc2626' },
      { id: 'heme_iron', name: 'ذرات الحديد (Fe²⁺) والهيم', role: 'مواقع الارتباط المباشر بجزيء الأكسجين O2', color: '#f59e0b' },
      { id: 'wbc', name: 'كرية دم بيضاء', role: 'تدافع عن الجسم ضد الميكروبات والسموم', color: '#f8fafc' },
      { id: 'platelets', name: 'الصفائح الدموية والبلازما', role: 'تنقل المغذيات الذائبة وتساعد على التخثر', color: '#fde047' },
    ],
  },
  {
    id: 'h15',
    index: 15,
    page: 4,
    spread: 2,
    title: 'الأوعية الدّموية: الشرايين والأوردة والشعيرات',
    subtitle: 'شبكة الأنابيب المرنة في الجهاز الدوراني',
    category: 'الدوران',
    summary:
      'تنقل الشرايين الدم من القلب بضغط عالٍ، وتتفرع إلى شعيرات دقيقة يتبادل عبرها الدم المواد مع الخلايا، ثم يعود عبر الأوردة.',
    equation: 'تدفق الدم (Q) = ΔP / R  (فرق الضغط مقسوماً على المقاومة الوعائية)',
    equationLabel: 'معادلة ديناميكا جريان الدم في الأوعية',
    modelType: 'blood_vessels',
    accentColor: '#6366f1',
    rect: { x: 0.181, y: 0.272, w: 0.086, h: 0.098 },
    parts: [
      { id: 'adventitia', name: 'الغلاف الليفي الخارجي', role: 'يحمي الوعاء الدموي ويثبته في الأنسجة', color: '#fb7185' },
      { id: 'media', name: 'الطبقة العضلية الملساء', role: 'تتوسع وتضيق لتنظيم ضغط الدم وتدفقه', color: '#e11d48' },
      { id: 'endothelium', name: 'البطانة الداخلية الملساء', role: 'تسمح بانسياب الكريات دون احتكاك', color: '#fda4af' },
      { id: 'capillaries', name: 'التفرعات الشعرية الدقيقة', role: 'جدران رقيقة تسمح بعبور O2 والمغذيات', color: '#3b82f6' },
    ],
  },
  {
    id: 'h16',
    index: 16,
    page: 4,
    spread: 2,
    title: 'تزويد الأعضاء بالأكسجين (O₂) والمغذيات',
    subtitle: 'الوظيفة الغذائية والتنفسية للدم',
    category: 'الدوران',
    summary:
      'يزود الدم أعضاء الجسم كافة بالأكسجين القادم من الرئتين والمغذيات المهضومة القادمة من الأمعاء الدقيقة لإنتاج الطاقة.',
    equation: 'C6H12O6 (مغذيات) + 6 O2 (أكسجين)  ⟶  طاقة + بناء الخلايا',
    equationLabel: 'معادلة إمداد الأعضاء بالوقود الحيوي',
    modelType: 'oxygen_nutrients',
    accentColor: '#10b981',
    rect: { x: 0.266, y: 0.376, w: 0.183, h: 0.128 },
    parts: [
      { id: 'vessel_wall', name: 'مقطع الوعاء الشرياني', role: 'ممر نقل الدم المحمّل بالموارد نحو العضو', color: '#ef4444' },
      { id: 'o2_molecules', name: 'جزيئات الأكسجين (O₂)', role: 'ثنائي ذرة أحمر-أزرق يتحرر نحو الخلايا', color: '#38bdf8' },
      { id: 'glucose_ring', name: 'جزيئات الغلوكوز والفيتامينات', role: 'مغذيات قادمة من الهضم السليم', color: '#facc15' },
      { id: 'rbc_flow', name: 'كريات الدم المندفعة', role: 'تحمل الأكسجين عبر التيار الدموي', color: '#dc2626' },
    ],
  },
  {
    id: 'h17',
    index: 17,
    page: 4,
    spread: 2,
    title: 'تخليص الجسم من CO₂ وبخار الماء H₂O',
    subtitle: 'نقل الفضلات الغازية والمائية وطرحها',
    category: 'التنفس',
    summary:
      'يجمع الدم الفضلات الناتجة عن نشاط الخلايا مثل غاز الفحم (ثاني أكسيد الكربون CO₂) وبخار الماء (H₂O) لتُطرح عبر الرئتين.',
    equation: 'CO2 + H2O  ⇌  H2CO3  ⇌  H⁺ + HCO3⁻  ⟶  CO2↑ + H2O↑ (زفير)',
    equationLabel: 'معادلة نقل وطرح ثاني أكسيد الكربون وبخار الماء',
    modelType: 'waste_co2_h2o',
    accentColor: '#64748b',
    rect: { x: 0.068, y: 0.376, w: 0.194, h: 0.128 },
    parts: [
      { id: 'vein_shell', name: 'مقطع الوعاء الوريدي', role: 'ينقل الدم المحمّل بالفضلات نحو الرئتين', color: '#3b82f6' },
      { id: 'co2_molecules', name: 'جزيئات ثاني أكسيد الكربون (CO₂)', role: 'غاز الفحم الناتج عن احتراق الغذاء في الخلايا', color: '#64748b' },
      { id: 'h2o_molecules', name: 'جزيئات بخار الماء (H₂O)', role: 'رطوبة ناتجة عن الأيض تطرح مع الزفير', color: '#0ea5e9' },
      { id: 'deox_rbc', name: 'كريات الدم غير المؤكسجة', role: 'تعود إلى الرئتين لإعادة الشحن بالأكسجين', color: '#1d4ed8' },
    ],
  },
  {
    id: 'h18',
    index: 18,
    page: 4,
    spread: 2,
    title: 'التكامل التشريحي: الهضم والتنفّس والدوران',
    subtitle: 'ترابط الرئتين والقلب والجهاز الهضمي داخل الجسم',
    category: 'الدوران',
    summary:
      'يلتقي الهواء في الرئتين والغذاء المهضوم في الأمعاء الدقيقة عند مجرى الدم الذي يربط جميع الأعضاء في شبكة حيوية متكاملة.',
    equation: 'O2 (رئتان) + مغذيات (معي دقيق) —(الدم)→ جميع الأعضاء —→ CO2 + H2O',
    equationLabel: 'معادلة التبادل الكلي بين الأجهزة الثلاثة',
    modelType: 'full_body_integration',
    accentColor: '#8b5cf6',
    rect: { x: 0.068, y: 0.650, w: 0.275, h: 0.280 },
    parts: [
      { id: 'lungs_layer', name: 'الرئتان والقصبة الهوائية', role: 'مدخل الأكسجين ومخرج ثاني أكسيد الكربون', color: '#f472b6' },
      { id: 'heart_layer', name: 'القلب والأوعية الكبرى', role: 'المحور الواصل بين الهضم والتنفس والأعضاء', color: '#ef4444' },
      { id: 'liver_stomach', name: 'الكبد والمعدة', role: 'معالجة الغذاء وتنظيم السكر والمغذيات', color: '#b45309' },
      { id: 'intestines_layer', name: 'الأمعاء الدقيقة والغليظة', role: 'امتصاص المغذيات والماء نحو الشعيرات', color: '#fbbf24' },
    ],
  },

  // =========================================================================
  // PAGE 5 — علاقة الدم بالهضم والتنفس (2 detailed infographics)
  // =========================================================================
  {
    id: 'h19',
    index: 19,
    page: 5,
    spread: 2,
    title: 'علاقة الدّم بالتنفّس وتبادل الغازات',
    subtitle: 'نقل الأكسجين من الرئتين وطرح السموم في هواء الزفير',
    category: 'التنفس',
    summary:
      'ينقل الدم الأكسجين O₂ من الحويصلات الرئوية إلى الدماغ والعضلات والكبد والكلى، ويحمل غاز CO₂ من الخلايا إلى الرئتين ليُطرح في الزفير.',
    equation: 'Hb(O2)4 + الخلايا ⟶ Hb + 4 O2  |  HbCO2 + الرئتان ⟶ Hb + CO2↑',
    equationLabel: 'معادلة التبادل الغازي بين الرئتين والأنسجة',
    modelType: 'respiration_exchange',
    accentColor: '#0284c7',
    rect: { x: 0.055, y: 0.060, w: 0.890, h: 0.415 },
    parts: [
      { id: 'alveoli', name: 'الحويصلات الهوائية الرئوية', role: 'تبادل غازي فوري بين الهواء والشعيرات', color: '#f472b6' },
      { id: 'oxy_artery', name: 'الدم المحمّل بالأكسجين (شرياني)', role: 'يتدفق نحو الدماغ والعضلات والكبد والكلى', color: '#ef4444' },
      { id: 'deoxy_vein', name: 'الدم المحمّل بـ CO₂ (وريدي)', role: 'يجمع السموم الغازية لإخراجها عبر الرئة', color: '#2563eb' },
      { id: 'target_organs', name: 'الأعضاء المستفيدة (دماغ، عضلة، كبد، كلية)', role: 'تستهلك الأكسجين لإنتاج الطاقة الحيوية', color: '#f59e0b' },
    ],
  },
  {
    id: 'h20',
    index: 20,
    page: 5,
    spread: 2,
    title: 'علاقة الدّم بالهضم وامتصاص المغذيات',
    subtitle: 'انتقال الأغذية المهضومة من المعي الدقيق إلى جميع الأعضاء',
    category: 'الهضم',
    summary:
      'تعبر المغذيات المهضومة جدار المعي الدقيق عبر الزغابات المعوية إلى مجرى الدم، ليوزعها القلب على الدماغ والقلب والرئتين والعضلات لإنتاج الطاقة والنمو.',
    equation: 'أغذية مهضومة (معي دقيق) —(الامتصاص المعوي)→ الدم —→ الأعضاء + طاقة',
    equationLabel: 'معادلة الامتصاص المعوي والتوزيع الدموي',
    modelType: 'digestion_absorption',
    accentColor: '#d97706',
    rect: { x: 0.055, y: 0.510, w: 0.890, h: 0.415 },
    parts: [
      { id: 'intestine_source', name: 'المعي الدقيق والخملة المعوية', role: 'محطة عبور المغذيات الذائبة إلى الدم', color: '#f59e0b' },
      { id: 'blood_stream', name: 'مجرى الدم والبلازما', role: 'يحمل الغلوكوز والأحماض الأمينية والفيتامينات', color: '#dc2626' },
      { id: 'nutrient_spheres', name: 'حبيبات المغذيات الملونة', role: 'السكريات والأحماض الأمينية والدهون الذائبة', color: '#22c55e' },
      { id: 'organ_destinations', name: 'جميع الأعضاء المستقبلة', role: 'تتزود بالمغذيات لإنتاج الطاقة والنمو المستمر', color: '#38bdf8' },
    ],
  },
];
