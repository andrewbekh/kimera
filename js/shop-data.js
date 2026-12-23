// Catalogue of the whole shop. Loaded after data.js and before main.js.
// Prices, names and descriptions of Keune, Sense Education and Yasen come from kimera.beauty; broq from broq.world.
// `sample: true` marks prices that still have to be confirmed. There are no made-up reviews or ratings for new products.
{
  const D = window.KIMERA, P = "assets/products/", S = "assets/shots/";
  const shots = (slug, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${S}${slug}-${from + i}.webp`);

  // ---------- Contacts: one place for the whole site ----------
  D.shop = {
    address: "Київ, вул. Паньківська, 8", mapQuery: "Kimera beauty, вулиця Паньківська 8, Київ",
    hours: "Пн–Нд 10:00–21:00",
    phone: "+380 66 560 52 06", tel: "+380665605206", mail: "kimerabeautyservice@gmail.com",
    instagram: "https://www.instagram.com/kimera__beauty/",
    freeFrom: 3000, giftFrom: 3500,
    // Who sells (law "On electronic commerce", art. 7). The name is from the privacy policy of kimera.beauty; fill in code (tax number) and the registration address
    seller: { name: "ФОП Зеленюк Юлія Володимирівна", code: "", address: "" },
  };

  // ---------- Categories ----------
  D.cats = [
    { slug: "volossia", name: "Догляд за волоссям", short: "Волосся", letter: "В", img: "assets/cat-hair.webp", subs: [
      ["shampuni", "Шампуні"], ["kondytsionery", "Кондиціонери"], ["masky", "Маски"], ["syrovatky", "Сироватки, олії та креми"], ["stailinh", "Стайлінг"], ["nabory", "Набори"]] },
    { slug: "tilo", name: "Догляд за тілом", short: "Тіло", letter: "Т", img: "assets/cat-body.webp", subs: [
      ["dush", "Для душу"], ["kremy", "Креми, лосьйони та гелі"], ["ruky", "Для рук"]] },
    { slug: "oblychchia", name: "Догляд за обличчям", short: "Обличчя", letter: "О", img: "assets/cat-face.webp", subs: [["zasmaha", "Автозасмага"]] },
    { slug: "kosmetyka", name: "Декоративна косметика", short: "Косметика", letter: "Д", img: "assets/cat-makeup.webp", subs: [["huby", "Губи"]] },
    { slug: "parfumeria", name: "Парфумерія", short: "Парфумерія", letter: "П", img: "assets/cat-perfume.webp", subs: [["voda", "Парфумована вода"]] },
    { slug: "prykrasy", name: "Прикраси", short: "Прикраси", letter: "П", img: "assets/collab.webp", subs: [["kabluchky", "Каблучки"], ["kaffy", "Кафи"], ["serezhky", "Сережки"]] },
    { slug: "aksesuary", name: "Аксесуари", short: "Аксесуари", letter: "А", img: "assets/cat-accessories.webp", subs: [] },
  ];
  D.problems = [["suhist", "Сухість"], ["poshkodzhennia", "Пошкоджене волосся"], ["pukhnastist", "Пухнастість"], ["obiem", "Брак обʼєму"], ["kucheri", "Кучері"], ["chutlyvist", "Чутлива шкіра голови"], ["tmianist", "Тьмяність"]];

  // ---------- Products that already stand on the home page ----------
  const extra = [
    { id: "davines-oi-oil", cat: "volossia", sub: "syrovatky", vol: "135 мл", problems: ["pukhnastist", "tmianist"], choice: 1, desc: "Олія для волосся: приборкує пухнастість, додає блиску й полегшує укладку. Підходить для всіх типів волосся", how: ["Розітри кілька крапель у долонях", "Розподіли по вологій або сухій довжині", "Не змивай, далі укладай як завжди"] },
    { id: "aesop-eternal-karst", cat: "parfumeria", sub: "voda", choice: 1, desc: "Парфумована вода Aesop з мінеральним, свіжим характером", how: ["Нанеси на зап’ястя, шию й згин ліктя", "Дай аромату висохнути, не розтирай"] },
    { id: "rated-green-shea-shampoo", cat: "volossia", sub: "shampuni", vol: "400 мл", problems: ["suhist"], types: ["suhe"], desc: "Живильний шампунь з олією ши холодного віджиму для сухого волосся", key: ["Олія ши холодного віджиму: живить і пом’якшує"], how: ["Нанеси на мокре волосся", "Спінь масажними рухами", "Змий теплою водою, за потреби повтори"] },
    { id: "sense-education-bath-jelly", cat: "tilo", sub: "dush", vol: "300 мл", choice: 1, scent: "Дачна смородина", gal: shots("sense-education-bath-jelly", 2, 4), desc: "Перетворюється на кремову піну, що делікатно очищує та природно зволожує шкіру тіла, обіймаючи її глибоким духмяним ароматом. Легке желе огортає шкіру шовковистою свіжістю й зовсім не пересушує", key: ["Cruelty-free склад: очищує й не пересушує"], how: ["Видави трохи желе на вологу шкіру або мочалку", "Спінь до кремової піни", "Змий теплою водою"] },
    { id: "kerastase-masquintense", cat: "volossia", sub: "masky", problems: ["suhist", "poshkodzhennia"], types: ["suhe"], desc: "Живильна маска Nutritive для сухого та чутливого волосся: після неї воно м’якше й легше розчісується", how: ["Віджми чисте волосся рушником", "Нанеси маску на довжину й кінці на 5 хвилин", "Ретельно змий"] },
    { id: "tan-luxe-the-face", cat: "oblychchia", sub: "zasmaha", vol: "30 мл", desc: "Краплі, які додають у звичний крем: дають обличчю м’яку засмагу без сонця, відтінок залежить від кількості крапель", how: ["Додай кілька крапель у свій крем або сироватку", "Рівно розподіли по обличчю й шиї", "Помий руки після нанесення"] },
    { id: "olaplex-no5", cat: "volossia", sub: "kondytsionery", vol: "250 мл", problems: ["poshkodzhennia", "suhist"], types: ["poshkodzhene", "blond"], isNew: 1, desc: "Кондиціонер для щоденного догляду за пошкодженим волоссям: зволожує, розгладжує й допомагає зберегти міцність після фарбування", how: ["Нанеси на чисте вологе волосся від середини до кінців", "Залиш на 3 хвилини", "Змий"] },
    { id: "sense-education-hand-cream", cat: "tilo", sub: "ruky", vol: "50 мл", choice: 1, gal: shots("sense-education-hand-cream", 2, 4), desc: "Твоя ручна хмаринка. Делікатно дивує кольором шампань, миттєво поглинається й залишає оксамитовий фініш. З такими руками можна все: братися за кермо, стукати по клавіатурі, рятувати світ", key: ["Олія дині Калахарі"], how: ["Видави трохи крему на тильний бік долоні", "Розітри до повного вбирання", "Повторюй протягом дня, коли руки просять"] },
    { id: "loreal-absolut-repair-serum", cat: "volossia", sub: "syrovatky", problems: ["poshkodzhennia"], types: ["poshkodzhene", "blond"], desc: "Сироватка для дуже пошкодженого волосся, яку змивають: відновлює довжину після освітлення й гарячих укладок", how: ["Нанеси на вимите волосся по довжині", "Залиш на кілька хвилин", "Змий і укладай як завжди"] },
    { id: "keune-shine-therapy", cat: "volossia", sub: "stailinh", vol: "75 мл", price: 450, old: 0, problems: ["tmianist"], gal: shots("keune-shine-therapy", 2, 4), desc: "Фінішний спрей для всіх типів і довжин волосся: воно лишається гладким і блискучим протягом усього дня та пахне свіжим Rhubarb Bloom", how: ["Уклади волосся", "Розпили спрей з відстані 30 см", "Не змивай"] },
  ];
  D.bestsellers.forEach((p, i) => { Object.assign(p, extra[i]); if (!p.old) delete p.old; });

  // ---------- From kimera.beauty ----------
  const k = (id, name, vol, price, cat, sub, n, o) => ({ id, brand: "Keune", name, vol, price, cat, sub, img: `${P}${id}.webp`, img2: `${S}${id}-2.webp`, gal: shots(id, 2, n), instant: true, ...o });
  const WET = ["Нанеси на мокре волосся", "Спінь масажними рухами", "Змий теплою водою, за потреби повтори"], COND = ["Нанеси на чисте вологе волосся", "Залиш на 1–2 хвилини", "Ретельно змий"];
  const real = [
    k("keune-keratin-smooth-spray", "Care Keratin Smooth двофазний спрей", "200 мл", 1135, "volossia", "syrovatky", 3, { problems: ["suhist", "pukhnastist"], types: ["suhe"],
      desc: "Двофазний спрей на основі кератину моментально розгладжує пасма, насичує вологою й посилює природний блиск. Дає базовий термозахист для щоденного сушіння феном, для плойки чи прасування потрібен додатковий засіб",
      key: ["Кератин: робить волосся сильним і гладким", "Технологія Silsoft: полегшує розчісування"], how: ["Збовтай, щоб дві фази з’єдналися", "Розпили на вологе або сухе волосся", "Розчеши й не змивай"] }),
    k("keune-smooth-operator", "Smooth Operator сироватка для гладкості", "30 мл", 1850, "volossia", "syrovatky", 3, { problems: ["pukhnastist", "tmianist"], choice: 1,
      desc: "Ультрарозгладжувальна сироватка живить і захищає пасма, прибирає пухнастість і додає блиску. Вистачає невеликої краплі, підходить для всіх довжин і типів волосся. Аромат Rhubarb Bloom",
      key: ["Вітамін Е: захист", "Рослинні білки: живлення та відновлення"], how: ["Розітри краплю в долонях", "Проведи по довжині й кінцях", "Не змивай"] }),
    k("keune-cashmere-cloud", "Cashmere Cloud м’яка піна для об’єму", "200 мл", 1330, "volossia", "stailinh", 2, { problems: ["obiem", "kucheri"], types: ["tonke", "kucheriave"],
      desc: "Створює зухвалий об’єм з м’яким дотиком. Ідеальна для тонкого та нормального волосся будь-якої довжини, а на кучерявому дає чіткі пружні локони. Захищає від температур до 230 °C",
      key: ["Вітамін Е: захист", "Пантенол: зволоження та живлення", "Рослинні білки: відновлення"], how: ["Видави кульку піни в долоню", "Розподіли по вологому волоссю", "Висуши феном або на повітрі"] }),
    { id: "sense-education-fluffy-soap", brand: "Sense Education", name: "Пухнасте мило для рук «Різнотрав’я»", vol: "300 мл", price: 650, cat: "tilo", sub: "ruky", img: P + "sense-education-fluffy-soap.webp", img2: S + "sense-education-fluffy-soap-2.webp", gal: shots("sense-education-fluffy-soap", 2, 4), instant: true, scent: "Свіжоскошена трава, полонина, томатний лист", choice: 1,
      desc: "Це мило чисто пухнастий дзен. Щільна прозора гелева текстура перетворюється на шовкову піну й робить одразу дві чудові речі: очищує до скрипу і зволожує до нестями", how: ["Натисни на помпу один раз", "Спінь на вологих руках", "Змий теплою водою"] },
    { id: "sense-education-cooling-gel", brand: "Sense Education", name: "Relax & Cooling Gel для тіла", vol: "100 мл", price: 650, cat: "tilo", sub: "kremy", img: P + "sense-education-cooling-gel.webp", img2: S + "sense-education-cooling-gel-2.webp", gal: shots("sense-education-cooling-gel", 2, 4), instant: true,
      desc: "Миттєво знімає втому і м’язову напругу, освіжає й дарує легкість. Трав’яний аромат ефірних олій доповнює відчуття релаксу. Ідеально в спекотні дні, після тренувань і довгих прогулянок", key: ["Суміш ефірних олій трав"], how: ["Нанеси на чисту шкіру ніг, плечей або спини", "Легко помасажуй до вбирання", "Уникай очей і пошкодженої шкіри"] },
    { id: "yasen-mighty-cream", brand: "Yasen", name: "Mighty крем для рук і тіла", vol: "568 мл", price: 965, cat: "tilo", sub: "kremy", img: P + "yasen-mighty-cream.webp", img2: S + "yasen-mighty-cream-2.webp", gal: shots("yasen-mighty-cream", 2, 2), instant: true, scent: "Виноград, малина, жасмин", problems: ["suhist"],
      desc: "Справжня ягідна спокуса, яка залишиться приємним шлейфом протягом усього дня. Легкий за текстурою, живить шкіру та зберігає природний рівень зволоження", how: ["Нанеси на чисту шкіру рук і тіла", "Розподіли м’якими рухами до вбирання"] },
    k("keune-lumi-coat-cream", "Care Lumi Coat Supreme крем для блиску", "95 мл", 2300, "volossia", "syrovatky", 3, { problems: ["tmianist", "poshkodzhennia"], types: ["poshkodzhene"], choice: 1,
      desc: "Крем для інтенсивного живлення, блиску та гладкості. Створює на поверхні волосся захисний бар’єр, тож воно не заплутується й легко розчісується. Для волосся після фарбування, фена та прасування", how: ["Нанеси невелику кількість на вологі або сухі кінці", "Розподіли по довжині", "Не змивай"] }),
    k("keune-get-a-grip", "Get a Grip сухий текстурайзер", "200 мл", 1330, "volossia", "stailinh", 4, { problems: ["obiem"], types: ["tonke"],
      desc: "Сухий спрей, який миттєво освіжає, додає об’єму й фіксує природні хвилі. Невагома невидима текстура без слідів, аромат Rhubarb Bloom", how: ["Розпили на сухе волосся від коренів", "Збий пальцями", "Для недбалих хвиль нанеси на вологе волосся, заплети косу й дай висохнути"] }),
    k("keune-absolute-volume-conditioner", "Care Absolute Volume кондиціонер", "250 мл", 890, "volossia", "kondytsionery", 3, { problems: ["obiem"], types: ["tonke"],
      desc: "Для тонкого волосся: зміцнює структуру й додає об’єму без обтяження, полегшує розчісування", key: ["Протеїни пшениці: зміцнюють і додають об’єму", "Провітамін В5: регулює баланс вологи"], how: COND }),
    { id: "sense-education-bath-jelly-smereka", brand: "Sense Education", name: "Гель-желе для купання «Карпатські смереки»", vol: "500 мл", price: 1250, cat: "tilo", sub: "dush", img: P + "sense-education-bath-jelly-smereka.webp", img2: S + "sense-education-bath-jelly-smereka-2.webp", gal: shots("sense-education-bath-jelly-smereka", 2, 4), instant: true, scent: "Мандри, спів птахів, світанок", choice: 1,
      desc: "Легке желе перетворюється на кремову піну, делікатно очищує та зволожує шкіру тіла. Звичайне купання відчувається як затишна домашня спа-процедура", key: ["Морська сіль", "Натуральний зволожувальний фактор Prodew", "Hydagen Aquaporin"], how: ["Видави трохи желе на вологу шкіру або мочалку", "Спінь до кремової піни", "Змий теплою водою"] },
    { id: "yasen-blossom-soap", brand: "Yasen", name: "Blossom мило для рук", vol: "275 мл", price: 475, cat: "tilo", sub: "ruky", img: P + "yasen-blossom-soap.webp", img2: S + "yasen-blossom-soap-2.webp", gal: shots("yasen-blossom-soap", 2, 3), instant: true, scent: "Кедр, кокос, сандал, боби тонка",
      desc: "Кожна мильна бульбашка під час ранкових процедур заряджає енергією та гарним настроєм. Натуральний, гіпоалергенний та екодружній засіб", how: ["Натисни на помпу один раз", "Спінь на вологих руках", "Змий теплою водою"] },
    k("keune-spring-loaded", "Spring Loaded гель-крем для локонів", "150 мл", 1055, "volossia", "stailinh", 4, { problems: ["kucheri", "pukhnastist"], types: ["kucheriave"], choice: 1,
      desc: "Баланс живлення крему та фіксації гелю для кучерявого волосся. Локони чітко окреслені, зволожені, гнучкі й рухливі, без розпушування", key: ["Вітамін Е: захист", "Пантенол: живлення", "Насіння чіа та льону: гладкість", "Кокосова олія: живлення"], how: ["Нанеси на вологе волосся", "Сформуй локони пальцями", "Висуши дифузором або на повітрі"] }),
    k("keune-derma-sensitive-conditioner", "Care Derma Sensitive кондиціонер", "250 мл", 890, "volossia", "kondytsionery", 3, { problems: ["chutlyvist"], types: ["chutlyve"],
      desc: "Для сухої та чутливої шкіри голови: заспокоює, зменшує свербіж і зволожує, а волосся робить м’яким та еластичним. Формула дерматологічно перевірена", how: COND }),
    k("keune-satin-oil-shampoo", "Care Satin Oil шампунь", "300 мл", 890, "volossia", "shampuni", 3, { problems: ["tmianist", "suhist"], types: ["suhe"],
      desc: "Шовковий догляд: пишна піна глибоко очищує, а суміш мінералів та ефірних олій дарує м’якість, блиск і легкість. Невагома формула для всіх типів волосся", how: WET }),
    k("keune-confident-curl-shampoo", "Care Confident Curl Low-Poo шампунь", "300 мл", 1200, "volossia", "shampuni", 3, { problems: ["kucheri"], types: ["kucheriave"],
      desc: "Шампунь без сульфатів, який мало піниться, спеціально для кучерявого волосся. Ефективно очищає шкіру голови й локони та зберігає зволоження", key: ["Похідні кокосової олії: захищають від втрати білка", "Екстракт оцту: балансує рН"], how: WET }),
    k("keune-the-rock", "The Rock гель із сильним блиском", "50 мл", 450, "volossia", "stailinh", 4, { mini: 1,
      desc: "Суперсильна фіксація, ефект мокрого волосся й глянець. Аромат Cardamom Spell", how: ["Видави трохи гелю на долоню", "Розподіли по вологому волоссю", "Уклади пальцями або гребінцем"] }),
    { id: "sense-education-body-souffle", brand: "Sense Education", name: "Лосьйон-суфле для тіла", vol: "150 мл", price: 550, cat: "tilo", sub: "kremy", img: P + "sense-education-body-souffle.webp", img2: S + "sense-education-body-souffle-2.webp", gal: shots("sense-education-body-souffle", 2, 3), instant: true, problems: ["suhist"],
      desc: "Глибоко зволожує і живить шкіру тіла, вбирається за кілька секунд, лишає оксамитовий дотик і огортає легким затишним ароматом", how: ["Нанеси на чисту шкіру після душу", "Розподіли до вбирання"] },
    k("keune-blonde-savior-mask", "Care Blonde Savior маска з гліколевою кислотою", "500 мл", 1968, "volossia", "masky", 3, { problems: ["poshkodzhennia", "suhist"], types: ["blond", "poshkodzhene"], choice: 1,
      desc: "Інтенсивна маска для чутливого, пошкодженого та знебарвленого волосся: зміцнює його зсередини й одразу зволожує", key: ["Гліколева кислота", "Креатин: підтримує міцність"], how: ["Віджми чисте волосся рушником", "Нанеси маску на довжину на 5–10 хвилин", "Ретельно змий"] }),
  ];
  // ---------- broq ----------
  const brSub = (n) => (/^Каблучк/.test(n) ? "kabluchky" : /^Кафф/.test(n) ? "kaffy" : "serezhky");
  const bakes = (u) => u.replace("assets/broq/", "assets/broq/bk/md/").replace(/\.webp$/, ".jpg");
  D.collab.forEach((c) => {
    c.id = "broq-" + c.img.split("/").pop().replace(".webp", "");
  });
  const jewels = D.collab.map((c) => ({ id: c.id, brand: "broq", name: c.name, price: c.variants ? Math.min(...c.variants.map((v) => v.price)) : c.price, cat: "prykrasy", sub: brSub(c.name), jewel: 1, soldOut: !!c.soldOut,
    img: c.img, cover: 0, img2: (c.images.find((m) => m.cutout === false) || {}).src, gal: c.images.filter((m) => m.cutout === false).map((m) => m.src),
    sizes: c.sizes, variants: c.variants && c.variants.map((v) => ({ v: v.label.toLowerCase(), price: v.price })),
    desc: c.desc.join(". "), key: ["Перероблене срібло 925 проби"], how: ["Знімай прикрасу перед душем і сном", "Зберігай окремо, у м’якому мішечку", "Протирай серветкою для срібла"] }));
  // ---------- Set and gloss ----------
  const b = D.bundle; b.id = "keune-basic-care-set";
  const set = { id: b.id, brand: "Keune", name: "Набір догляду Basic Care", addName: b.name, price: b.price, old: b.old, cat: "volossia", sub: "nabory", set: b.items, img: "assets/bundle/bundle-a.webp", cover: 1, gal: b.photos.slice(1).map((x) => x.img), img2: b.photos[2].img,
    problems: ["kucheri"], types: ["kucheriave"], gift: 1, desc: b.desc + ". Разом вигідніше, ніж окремо", how: ["Вимий волосся шампунем і масажером", "Нанеси крем для кучерів на вологе волосся", "Заверши спреєм для блиску"] };
  const gloss = { id: "kimera-lip-gloss", brand: "Kimera", name: "Фірмовий блиск для губ", vol: "15 мл", price: 250, cat: "kosmetyka", sub: "huby", img: "assets/spotlight-gloss.webp", cover: 1, choice: 1, gift: 1, isNew: 1, mini: 1,
    desc: "Наш блиск у хромованій кулі: дзеркальний фініш і розмір, який завжди поміститься в кишеню", how: ["Нанеси на губи від центру до куточків", "Онови протягом дня, коли захочеться сяйва"] };

  D.goods = [...D.bestsellers.map((p) => { p.best = 1; return p; }), ...real, set, gloss, ...jewels];
  D.goods.forEach((p, i) => { p.n = i; p.addName = p.addName || p.name; if (p.brand === "Sense Education" || p.brand === "Yasen") p.gift = p.gift ?? 1; const v = parseFloat(p.vol); if (v && v <= 75 && p.cat !== "parfumeria") p.mini = p.mini ?? 1; });
  ["keune-smooth-operator", "keune-lumi-coat-cream", "keune-blonde-savior-mask", "sense-education-bath-jelly-smereka", "yasen-mighty-cream", "sense-education-cooling-gel"].forEach((id) => { const p = D.goods.find((x) => x.id === id); p.isNew = 1; });

  D.brands = [
    { slug: "aesop", name: "Aesop", about: "Австралійський бренд догляду й ароматів з аптекарською естетикою", bg: "assets/stories/aesop.webp" },
    { slug: "broq", name: "broq", about: "Українські прикраси з переробленого срібла 925 проби. Для колаборації ми відібрали одинадцять речей", bg: "assets/collab.webp" },
    { slug: "davines", name: "Davines", about: "Італійський професійний догляд за волоссям", bg: "assets/products/davines-oi-oil-2.webp" },
    { slug: "davroe", name: "Davroe", about: "Австралійський веганський догляд за волоссям", bg: "assets/stories/davroe.webp" },
    { slug: "kerastase", name: "Kerastase", about: "Французький салонний догляд за волоссям", bg: "assets/products/kerastase-nutritive-masquintense-riche-2.webp" },
    { slug: "keune", name: "Keune", about: "Нідерландська родинна марка, з 1922 року робить догляд і стайлінг для салонів. На ній працюють наші майстри", bg: "assets/shots/keune-get-a-grip-2.webp" },
    { slug: "kimera", name: "Kimera", about: "Речі, які ми придумали самі", bg: "assets/spotlight-gloss.webp" },
    { slug: "loreal-professionnel", name: "L'Oreal Professionnel", about: "Професійна лінія для волосся, з якою працюють салони в усьому світі", bg: "assets/products/loreal-absolut-repair-molecular-serum-2.webp" },
    { slug: "olaplex", name: "Olaplex", about: "Догляд, який допомагає відновити волосся після фарбування", bg: "assets/products/olaplex-no5-conditioner-2.webp" },
    { slug: "rated-green", name: "Rated Green", about: "Корейський догляд за волоссям і шкірою голови на оліях холодного віджиму", bg: "assets/stories/rated-green.webp" },
    { slug: "sense-education", name: "Sense Education", about: "Український бренд, дослідники повсякденності: засоби для тіла з ароматами, які щось нагадують", bg: "assets/shots/sense-education-fluffy-soap-2.webp" },
    { slug: "sisley", name: "Sisley", about: "Французький догляд за шкірою на рослинних компонентах", bg: "assets/stories/sisley.webp" },
    { slug: "tan-luxe", name: "Tan-Luxe", about: "Британська автозасмага у краплях", bg: "assets/stories/tan-luxe.webp" },
    { slug: "yasen", name: "Yasen", about: "Догляд для рук і тіла з теплими деревними ароматами", bg: "assets/shots/yasen-blossom-soap-2.webp" },
  ];

  // ---------- Journal ----------
  const J = [
    { p: ["Пастель не потребує вечора чи нагоди. Один прозорий відтінок на повіках виглядає як частина шкіри, якщо решта обличчя спокійна", "Почни з бази, щоб колір не збирався в складці. Нанеси тіні пальцем: тепло руки робить край м’яким. Другий шар клади лише в центр повіки", "Брови й губи залиш природними. Прозорий блиск тримає образ легким"], goods: ["kimera-lip-gloss", "tan-luxe-the-face"] },
    { p: ["Червоний вимивається швидше за інші відтінки. Перші два дні після фарбування не мий волосся зовсім", "Далі обирай прохолодну воду й м’який шампунь, а маску роби раз на тиждень. Перед феном завжди наноси захист від температури", "Сонце теж забирає колір, тож улітку прикривай довжину хусткою"], goods: ["keune-satin-oil-shampoo", "kerastase-masquintense", "keune-lumi-coat-cream"] },
    { p: ["Плями з’являються, коли на пензлі забагато пігменту. Торкнися тіней, струси пензель і лише тоді йди на повіку", "Рухайся короткими колами від зовнішнього кута до центру. Чистий пензель без тіней прибере різкий край", "Темний відтінок додавай останнім і найменше"], goods: ["kimera-lip-gloss"] },
    { p: ["П’ять хвилин масажу ввечері знімають напругу дня. Почни від скронь і повільно йди до маківки", "Працюй подушечками пальців або масажером і рухай саме шкіру, а не волосся", "Якщо шкіра чутлива, обери м’який догляд і легкий тиск"], goods: ["keune-derma-sensitive-conditioner", "keune-basic-care-set"] },
    { p: ["Довжина тримається на формі. Мигдаль і овал ламаються рідше, ніж гострий кут", "Щовечора втирай крем у кутикулу, а для прибирання бери рукавички", "Пилкою рухайся в один бік, так край не розшаровується"], goods: ["sense-education-hand-cream", "yasen-mighty-cream", "sense-education-fluffy-soap"] },
    { p: ["Коса тримається краще на неідеально чистому волоссі. Якщо воно щойно вимите, додай трохи текстурного спрею", "Плети без сильного натягу, а потім легко розтягни ланки пальцями", "Заплети косу на вологе волосся, і вранці матимеш хвилі"], goods: ["keune-get-a-grip", "keune-cashmere-cloud"] },
    { p: ["Одна кольорова лінія замінює весь макіяж. Познач три точки: кут ока, центр і кінець стрілки, а потім з’єднай", "Помилку прибереш ватною паличкою з краплею крему", "Губи залиш прозорими, щоб акцент лишився один"], goods: ["kimera-lip-gloss"] },
    { p: ["Мокрий ефект починається з вологого волосся. Розчеши його назад і видави трохи гелю", "Розподіли від чола до потилиці гребінцем із частими зубцями. Дай висохнути й більше не торкайся", "Блиск можна додати спреєм в самому кінці"], goods: ["keune-the-rock", "keune-shine-therapy"] },
  ];
  D.journal.forEach((a, i) => Object.assign(a, J[i], { id: i + 1 }));

  D.faq = [
    ["Як швидко приїде замовлення?", "Замовлення до 15:00 відправляємо того ж дня. Нова Пошта везе 1–3 дні, Укрпошта 3–5 днів"],
    ["Скільки коштує доставка?", "Відділення Нової Пошти 70 ₴, кур’єр 90 ₴, Укрпошта 45 ₴, самовивіз безкоштовно. Від 3 000 ₴ доставка безкоштовна, крім кур’єра"],
    ["Чи можна повернути косметику?", "Косметику й вироби зі срібла належної якості за законом не повертають (постанова КМУ №172). Якщо з товаром щось не так, ми повернемо гроші або замінимо його"],
    ["Де моє замовлення?", "Відкрий «Де моє замовлення» в меню й введи номер із листа та свій телефон. Якщо маєш акаунт, усі замовлення є в кабінеті"],
    ["Чи можна скасувати замовлення?", "Так, поки ми не почали його збирати: відкрий замовлення й натисни «Скасувати». Якщо вже збираємо, зателефонуй нам"],
    ["Оплата не пройшла, що робити?", "Гроші не списано, а замовлення чекає 30 хвилин. Спробуй ще раз, візьми іншу картку або обери оплату після отримання"],
    ["Що таке beauty coins?", "Це наш кешбек: від 3 до 10% суми повертається на рахунок. 1 coin дорівнює 1 ₴, ними можна оплатити до половини замовлення"],
    ["Як підібрати розмір каблучки?", "Виміряй внутрішній діаметр каблучки, яку вже носиш, і знайди його в таблиці розмірів на сторінці прикраси"],
    ["Ви працюєте з оригінальною продукцією?", "Так, лише з оригінальною і з сертифікатами. Кожен засіб спершу пробують наші майстри"],
  ];
  D.more = [ // samples too: a second review for the goods that have one, so the row of reviews can be seen
    { id: "davines-oi-oil", author: "Марта", when: "1 міс. тому", avatar: "assets/reviews/avatar-curly.webp", text: "Беру її в кожну поїздку: одна крапля на вологі кучері, і вони тримають форму до вечора. Запах теплий і зовсім не нав’язливий" },
    { id: "aesop-eternal-karst", author: "Тарас", when: "2 міс. тому", avatar: "assets/reviews/avatar-man.webp", text: "Мінеральний, трохи солоний, на шкірі звучить тихіше, ніж на папері. На холоді тримається довше, тож узимку вистачає одного пшику" },
    { id: "rated-green-shea-shampoo", author: "Оксана", when: "3 тиж. тому", avatar: "assets/reviews/avatar-blonde.webp", text: "Після фарбування шкіра голови свербіла від усього, а тут спокійно. Піни небагато, зато волосся не скрипить. Мию через день, флакона вистачило майже на два місяці" },
    { id: "sense-education-bath-jelly", author: "Ліза", when: "2 тиж. тому", avatar: "assets/reviews/avatar-liza.webp", text: "Смородина справжня, трохи кисла, як з дачі. Желе стає піною просто в руках, і шкіра після нього не сохне" },
  ];
}
