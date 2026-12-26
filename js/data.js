// Content for the home page. Replace with real data from the shop backend later.
// Texts come from the Figma file; entries marked `sample: true` are placeholders.
window.KIMERA = {
  heroSlides: [
    { img: "assets/hero-firsthand-full.webp", video: "assets/hero-firsthand-full.mp4", title: "Плекай красу компліментами",
      text: "Обирай бʼюті-продукти за спеціальними цінами для догляду й натхнення ₊✩‧₊", cta: "До покупок" },
    { img: "assets/b-g1.webp", title: "Набори Keune зі знижкою (15%)", sample: true,
      text: "Повний догляд за волоссям в одному наборі: від миття до масажу шкіри голови", cta: "Переглянути набори" },
    { img: "assets/hero-3v.webp", title: "Щоденний догляд із Sense Education",
      text: "Засоби для твоєї рутини: від ранкових зборів до вечірнього догляду", cta: "Переглянути добірку" },
    { img: "assets/hero-thumb-a.webp", title: "Настрій: Карпатські\u00a0смереки",
      text: "Досліджуй свою рутину із Sense Education і знайди засоби під свій настрій", cta: "Переглянути добірку" },
    { img: "assets/hero-thumb-b.webp", title: "Нове надходження Sense Education", sample: true,
      text: "Засоби, які працюють так само надійно, як улюблені інструменти", cta: "Дивитися новинки" },
    { img: "assets/cat-face.webp", title: "Новинки догляду за обличчям", sample: true,
      text: "Свіжі надходження від брендів, яких ми рекомендуємо особисто", cta: "Дивитися новинки" },
  ],

  stories: [ /* preview picture, white logo (square 100x100, optically balanced), optional short muted loop */
    { name: "Sisley", seen: false, bg: "assets/stories/sisley.webp", logo: "assets/stories/sisley-logo.svg", video: "assets/stories/sisley.mp4" },
    { name: "Aesop", seen: false, bg: "assets/stories/aesop.webp", logo: "assets/stories/aesop-logo.svg", video: "assets/stories/aesop.mp4" },
    { name: "Davroe", seen: false, bg: "assets/stories/davroe.webp", logo: "assets/stories/davroe-logo.svg" },
    { name: "Tan-Luxe", seen: true, bg: "assets/stories/tan-luxe.webp", logo: "assets/stories/tan-luxe-logo.svg" },
    { name: "Rated Green", seen: true, bg: "assets/stories/rated-green.webp", logo: "assets/stories/rated-green-logo.svg" },
  ],

  bestsellers: [ /* prices, discounts and ratings are samples */
    { brand: "Davines", name: "Oi Oil", img: "assets/products/davines-oi-oil.webp?r=2", img2: "assets/products/davines-oi-oil-2.webp?r=2", instant: true, rating: 4.9, reviews: 128, price: 1640, tag: "best" },
    { brand: "Aesop", name: "Eternal Karst парфумована вода", img: "assets/products/aesop-eternal-karst.webp?r=2", img2: "assets/products/aesop-eternal-karst-2.webp?r=2", instant: true, rating: 4.9, reviews: 24, price: 9900, variants: [{ v: "50 мл", price: 9900 }, { v: "100 мл", price: 15400 }] },
    { brand: "Rated Green", name: "Real Shea Nourishing Shampoo", img: "assets/products/rated-green-real-shea-nourishing-shampoo.webp?r=2", img2: "assets/products/rated-green-real-shea-nourishing-shampoo-2.webp?r=2", instant: true, rating: 4.6, reviews: 42, price: 890, old: 1050 },
    { brand: "Sense Education", name: "Гель-желе для купання «Дачна смородина»", img: "assets/products/sense-education-bath-jelly.webp?r=2", img2: "assets/products/sense-education-bath-jelly-2.webp?r=2", instant: true, rating: 4.8, reviews: 37, price: 850 },
    { brand: "Kerastase", name: "Nutritive Masquintense для сухого та чутливого волосся", img: "assets/products/kerastase-nutritive-masquintense-riche.webp?r=2", img2: "assets/products/kerastase-nutritive-masquintense-riche-2.webp?r=2", rating: 4.8, reviews: 16, price: 1290, old: 1475,
      variants: [{ v: "75 мл", price: 1290, old: 1475 }, { v: "200 мл", price: 2450 }, { v: "500 мл", price: 4180, old: 4650 }] },
    { brand: "Tan-Luxe", name: "The Face краплі для засмаги", img: "assets/products/tan-luxe-the-face.webp?r=2", img2: "assets/products/tan-luxe-the-face-2.webp?r=2", instant: true, rating: 4.7, reviews: 51, price: 2450 },
    { brand: "Olaplex", name: "Bond Maintenance Conditioner No. 5", img: "assets/products/olaplex-no5-conditioner.webp?r=2", img2: "assets/products/olaplex-no5-conditioner-2.webp?r=2", rating: 5.0, reviews: 9, price: 1395, tag: "new" },
    { brand: "Sense Education", name: "Крем для рук з олією дині Калахарі", img: "assets/products/sense-education-hand-cream.webp?r=2", img2: "assets/products/sense-education-hand-cream-2.webp?r=2", instant: true, rating: 4.9, reviews: 18, price: 490 },
    { brand: "L'Oreal Professionnel", name: "Absolut Repair Molecular сироватка", img: "assets/products/loreal-absolut-repair-molecular-serum.webp?r=2", img2: "assets/products/loreal-absolut-repair-molecular-serum-2.webp?r=2", rating: 4.7, reviews: 63, price: 1120,
      variants: [{ v: "50 мл", price: 1120 }, { v: "100 мл", price: 1800, old: 2100 }] },
    { brand: "Keune", name: "Shine Therapy спрей для блиску", img: "assets/products/keune-shine-therapy.webp?r=2", img2: "assets/products/keune-shine-therapy-2.webp?r=2", instant: true, rating: 4.4, reviews: 7, price: 760, old: 980 },
  ],
  categories: [ /* letter = first letter of the category's key word */
    { letter: "В", name: "Догляд за волоссям", img: "assets/cat-hair.webp", ink: "white" },
    { letter: "Т", name: "Догляд за тілом", img: "assets/cat-body.webp" },
    { letter: "О", name: "Догляд за обличчям", img: "assets/cat-face.webp", pos: "30% 40%", ink: "white" },
    { letter: "Д", name: "Декоративна косметика", img: "assets/cat-makeup.webp" },
    { letter: "П", name: "Парфумерія", img: "assets/cat-perfume.webp", ink: "white" },
    { letter: "П", name: "Прикраси", img: "assets/collab.webp", pos: "50% 30%" },
    { letter: "А", name: "Аксесуари", img: "assets/cat-accessories.webp", pos: "50% 50%", ink: "white" },
  ],

  bundle: {
    name: "Набір догляду за волоссям Keune Basic Care",
    desc: "Чотири кроки догляду від миття до масажу шкіри голови",
    price: 4050,
    old: 4765, // sample: worked back from the promised ( 15% ), replace with the real price before launch
    // one photo per item (а б в г); img2 = second frame shown on hover (as on product cards); any one may get video: "assets/....mp4" (a loop with no sound, plays only on screen)
    photos: [{ img: "assets/bundle/bundle-a.webp", img2: "assets/bundle/bundle-a-foam.webp" }, { img: "assets/bundle/bundle-b.webp", img2: "assets/bundle/bundle-b-2.webp", video: "assets/bundle/bundle-b.mp4" }, { img: "assets/bundle/bundle-v.webp", img2: "assets/bundle/bundle-v-2.webp" }, { img: "assets/bundle/bundle-g.webp", img2: "assets/bundle/bundle-g-hand.webp" }],
    thumbs: ["assets/bundle/bundle-a-thumb.webp", "assets/bundle/bundle-b-thumb.webp", "assets/bundle/bundle-v-thumb.webp", "assets/bundle/bundle-g-thumb.webp"],
    items: ["Шампунь Low-Poo Doux", "Спрей для блиску Shine", "Крем для кучерів Spring Loaded", "Масажер для голови"],
  },

  collab: [ /* from broq.world: name, price, desc, images (first = main, cutout = transparent bg), sizes / variants */
    {"name": "Кафф 1.0", "price": 8950, "desc": ["Кафф на ліве вухо", "Тримається за рахунок анатомії вуха"], "images": [{"src": "assets/broq/earcuff-1-0.webp", "cutout": true}, {"src": "assets/broq/earcuff-1-0-2.webp", "cutout": false}, {"src": "assets/broq/earcuff-1-0-3.webp", "cutout": true}, {"src": "assets/broq/earcuff-1-0-4.webp", "cutout": false}], "img": "assets/broq/earcuff-1-0.webp"},
    {"name": "Каблучка BQ-X", "price": 18500, "desc": ["Перероблене срібло 925 проби, ручна робота", "На весь палець, із шарніром, кінці регулюються"], "images": [{"src": "assets/broq/ring-bq-x.webp", "cutout": true}, {"src": "assets/broq/ring-bq-x-2.webp", "cutout": false}, {"src": "assets/broq/ring-bq-x-3.webp", "cutout": false}, {"src": "assets/broq/ring-bq-x-4.webp", "cutout": false}], "sizes": ["16", "16,5", "17", "17,5", "18", "18,5", "19", "19,5", "20", "20,5", "21", "21,5", "22", "22,5"], "img": "assets/broq/ring-bq-x.webp"},
    {"name": "Сережки-гвоздики Pale Ale", "price": 9350, "desc": ["Перероблене срібло 925 проби, полірування", "Фіаніт в огранці Swarovski, пара"], "images": [{"src": "assets/broq/earrings-pale-ale.webp", "cutout": true}, {"src": "assets/broq/earrings-pale-ale-2.webp", "cutout": false}, {"src": "assets/broq/earrings-pale-ale-3.webp", "cutout": false}], "img": "assets/broq/earrings-pale-ale.webp"},
    {"name": "Сережки What Is Love?", "price": 11500, "desc": ["Перероблене срібло 925 проби, позолота й чорний родій", "Висота 15 мм, близько 4 г, пара"], "images": [{"src": "assets/broq/earrings-what-is-love.webp", "cutout": true}, {"src": "assets/broq/earrings-what-is-love-2.webp", "cutout": false}, {"src": "assets/broq/earrings-what-is-love-3.webp", "cutout": false}], "soldOut": true, "img": "assets/broq/earrings-what-is-love.webp"},
    {"name": "Срібна сережка 2.0", "price": 6800, "desc": ["Матова й оксидована зсередини", "Глянцева ззовні"], "images": [{"src": "assets/broq/earring-2-0.webp", "cutout": true}, {"src": "assets/broq/earring-2-0-2.webp", "cutout": true}, {"src": "assets/broq/earring-2-0-3.webp", "cutout": false}], "variants": [{"label": "Одна", "price": 6800}, {"label": "Пара", "price": 10200}], "img": "assets/broq/earring-2-0.webp"},
    {"name": "Каблучка BQ-2", "price": 8100, "desc": ["Перероблене срібло 925 проби, полірування", "Три відкриті арки, близько 8,3 г"], "images": [{"src": "assets/broq/ring-bq-2.webp", "cutout": true}, {"src": "assets/broq/ring-bq-2-2.webp", "cutout": false}], "sizes": ["16", "16,5", "17", "17,5", "18", "18,5", "19", "19,5", "20", "20,5", "21", "21,5", "22", "22,5"], "img": "assets/broq/ring-bq-2.webp"},
    {"name": "Кафф Infante", "price": 9350, "desc": ["Перероблене срібло 925 проби, прозорий топаз 8 мм", "Без проколу, регулюється, близько 3,5 г"], "images": [{"src": "assets/broq/earcuff-infante.webp", "cutout": true}, {"src": "assets/broq/earcuff-infante-2.webp", "cutout": false}, {"src": "assets/broq/earcuff-infante-3.webp", "cutout": true}, {"src": "assets/broq/earcuff-infante-4.webp", "cutout": false}], "img": "assets/broq/earcuff-infante.webp"},
    {"name": "Каблучка Coin", "price": 10800, "desc": ["Перероблене срібло 925 проби", "Ручна робота, унісекс"], "images": [{"src": "assets/broq/ring-coin.webp", "cutout": true}, {"src": "assets/broq/ring-coin-2.webp", "cutout": false}, {"src": "assets/broq/ring-coin-3.webp", "cutout": true}, {"src": "assets/broq/ring-coin-4.webp", "cutout": true}], "sizes": ["16", "16,5", "17", "17,5", "18", "18,5", "19", "19,5", "20", "20,5"], "img": "assets/broq/ring-coin.webp"},
    {"name": "Каблучка BQ-1", "price": 11700, "desc": ["Перероблене срібло 925 проби, полірування", "Широка, з органічними прорізами, близько 10 г"], "images": [{"src": "assets/broq/ring-bq-1.webp", "cutout": true}, {"src": "assets/broq/ring-bq-1-2.webp", "cutout": false}], "sizes": ["16", "16,5", "17", "17,5", "18", "18,5", "19", "19,5", "20", "20,5", "21", "21,5", "22", "22,5"], "img": "assets/broq/ring-bq-1.webp"},
    {"name": "Каблучка-печатка BQ-11", "price": 14400, "desc": ["Перероблене срібло 925 проби, полірування", "Широка, з рельєфною поверхнею, близько 15 г"], "images": [{"src": "assets/broq/ring-bq-11.webp", "cutout": true}, {"src": "assets/broq/ring-bq-11-2.webp", "cutout": false}, {"src": "assets/broq/ring-bq-11-3.webp", "cutout": false}], "sizes": ["16", "16,5", "17", "17,5", "18", "18,5", "19", "19,5", "20", "20,5", "21", "21,5", "22"], "img": "assets/broq/ring-bq-11.webp"},
    {"name": "Сережка 4.0", "price": 5350, "desc": ["Перероблене срібло 925 проби, ручна робота", "Кільце з «хвостиком», продається парою"], "images": [{"src": "assets/broq/earring-4-0.webp", "cutout": true}, {"src": "assets/broq/earring-4-0-2.webp", "cutout": false}], "img": "assets/broq/earring-4-0.webp"},
  ],

  reviews: [ /* ALL are samples (two long ones on purpose) for the layout (texts, names, dates); product = index in bestsellers, so price and rating match the cards */
    { text: "Чудовий шампунь! Волосся після нього неймовірно м'яке та блискуче. Користуюся третій місяць",
      when: "1 міс. тому", author: "Ліза", avatar: "assets/reviews/avatar-liza.webp", product: 2 },
    { text: "Мені 34, волосся довге й тонке, після фарбування кінчики стали як солома. Наношу дві краплі на вологі кінчики й ще одну на суху довжину ввечері. Через місяць майже перестала підрізати сухі кінці, і волосся нарешті лежить, а не пушиться. Одне але: якщо переборщити, коріння виглядає брудним, тож тільки на довжину", sample: true,
      when: "2 тиж. тому", author: "Оксана", avatar: "assets/reviews/avatar-blonde.webp", product: 0 },
    { text: "У мене кучеряве пористе волосся, і взимку воно завжди перетворювалося на хмару. Тримаю маску п’ять хвилин під шапочкою раз на тиждень, і кучері лягають пружинами, а не плутаються. Банки вистачає місяці на три. Порада: наносьте на мокре відтиснуте волосся, на зовсім мокре вона просто стікає", sample: true,
      when: "5 дн. тому", author: "Марта", avatar: "assets/reviews/avatar-curly.webp", product: 4 },
    { text: "Купив дружині, а користуємось удвох. Волосся м'яке, легко розчісується", sample: true,
      when: "3 тиж. тому", author: "Тарас", avatar: "assets/reviews/avatar-man.webp", product: 6 },
  ],

  journal: [ /* titles are samples */
    { tag: "макіяж", title: "Пастельний макіяж: як носити колір щодня", img: "assets/journal/journal-1.webp", big: true },
    { tag: "фарбування", title: "Червоне волосся: як зберегти колір надовше", img: "assets/journal/journal-2.webp" },
    { tag: "макіяж", title: "Тіні для очей: як розтушувати без плям", img: "assets/journal/journal-video-1.webp", video: "assets/journal/journal-video-1.mp4" },
    { tag: "догляд за волоссям", title: "Масаж шкіри голови: п’ять хвилин увечері", img: "assets/journal/journal-6.webp" },
    { tag: "манікюр", title: "Довгі нігті: форма, довжина й догляд", img: "assets/journal/journal-4.webp" },
    { tag: "зачіски", title: "Коса на щодень: як заплести, щоб трималася", img: "assets/journal/journal-3.webp" },
    { tag: "макіяж", title: "Кольорова стрілка: один акцент на весь образ", img: "assets/journal/journal-video-2.webp", video: "assets/journal/journal-video-2.mp4" },
    { tag: "укладка", title: "Мокрий ефект: гладка укладка на вечір", img: "assets/journal/journal-5.webp" },
  ],

  benefits: [
    { icon: "assets/i-check-o.svg", text: "Оригінал і сертифікація" },
    { icon: "assets/i-delivery.svg", text: "Безкоштовна доставка від 3 000 ₴, крім кур’єра" },
    { icon: "assets/i-time.svg", text: "Замовлення до 15:00, відправка сьогодні" },
    { icon: "assets/i-gift.svg", text: "Подарунок на\u00a0вибір при\u00a0покупці від\u00a03\u00a0500\u00a0₴" },
    { icon: "assets/i-coin.svg", text: "3% кешбеку beauty coins з першої покупки" },
    { icon: "assets/i-store.svg", text: "Офлайн-магазин у Києві" },
    { icon: "assets/i-users.svg", text: "Запроси друга і отримайте по 200 бонусів" },
  ],
};
