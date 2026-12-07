import { connectDatabase } from '../src/config/db.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { Banner } from '../src/models/Banner.js';
import { Collection } from '../src/models/Collection.js';
import { HomepageSection } from '../src/models/HomepageSection.js';
import { Settings } from '../src/models/Settings.js';
import { toMinorUnits, toScaledQty } from '../src/utils/precision.js';
import { logger } from '../src/utils/logger.js';

const CATEGORY_TREE = [
  {
    name: 'Fabrics',
    slug: 'fabrics',
    description: 'An edited library of fine natural and couture yardage—from mulberry silk and organza to breathable cotton and linen.',
    image: { url: '/images/cat-fabrics.jpg' },
    displayOrder: 1,
    isFeatured: true,
    children: [
      { name: 'Dyeable Fabrics', slug: 'dyeable-fabrics' },
      { name: 'Plain Fabrics', slug: 'plain-fabrics' },
      { name: 'Printed Fabrics', slug: 'printed-fabrics' },
      { name: 'Embroidery Fabrics', slug: 'embroidery-fabrics' },
      { name: 'Designer Fabrics', slug: 'designer-fabrics' },
      { name: 'Cotton Fabrics', slug: 'cotton-fabrics' },
      { name: 'Silk Fabrics', slug: 'silk-fabrics' },
      { name: 'Organza Fabrics', slug: 'organza-fabrics' },
      { name: 'Linen Fabrics', slug: 'linen-fabrics' },
      { name: 'Georgette Fabrics', slug: 'georgette-fabrics' },
    ],
  },
  {
    name: 'Laces',
    slug: 'laces',
    description: 'Delicate scalloped trims, floral embroidered tulle, fine crochet, and decorative borders.',
    image: { url: '/images/cat-laces.jpg' },
    displayOrder: 2,
    isFeatured: true,
    children: [
      { name: 'Dyeable Laces', slug: 'dyeable-laces' },
      { name: 'Embroidery Laces', slug: 'embroidery-laces' },
      { name: 'Cotton Laces', slug: 'cotton-laces' },
      { name: 'Organza Laces', slug: 'organza-laces' },
      { name: 'Crochet Laces', slug: 'crochet-laces' },
      { name: 'Designer Laces', slug: 'designer-laces' },
      { name: 'Decorative Borders', slug: 'decorative-borders' },
    ],
  },
  {
    name: 'Lining',
    slug: 'lining',
    description: 'Essential interior foundations engineered for comfort, opacity, and fluid drape.',
    image: { url: '/images/cat-lining.jpg' },
    displayOrder: 3,
    isFeatured: true,
    children: [
      { name: 'Cotton Lining', slug: 'cotton-lining' },
      { name: 'Satin Lining', slug: 'satin-lining' },
      { name: 'Polyester Lining', slug: 'polyester-lining' },
      { name: 'Stretch Lining', slug: 'stretch-lining' },
    ],
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Thoughtfully sourced embellishments and precision atelier tools.',
    image: { url: '/images/cat-accessories.jpg' },
    displayOrder: 4,
    isFeatured: true,
    children: [
      { name: 'Beads', slug: 'beads' },
      { name: 'Measuring Tapes', slug: 'measuring-tapes' },
      { name: 'Pearls', slug: 'pearls' },
      { name: 'Buttons', slug: 'buttons' },
      { name: 'Sequins', slug: 'sequins' },
      { name: 'Stones and Crystals', slug: 'stones-and-crystals' },
      { name: 'Embellishments', slug: 'embellishments' },
      { name: 'Tailoring Accessories', slug: 'tailoring-accessories' },
    ],
  },
];

export async function seedDatabase() {

  const catMap = new Map();
  for (const root of CATEGORY_TREE) {
    const parent = await Category.findOneAndUpdate(
      { slug: root.slug },
      {
        name: root.name,
        slug: root.slug,
        description: root.description,
        image: root.image,
        displayOrder: root.displayOrder,
        isActive: true,
        isFeatured: root.isFeatured,
      },
      { upsert: true, new: true }
    );
    catMap.set(root.slug, parent._id);

    for (let i = 0; i < root.children.length; i++) {
      const child = root.children[i];
      const sub = await Category.findOneAndUpdate(
        { slug: child.slug },
        {
          name: child.name,
          slug: child.slug,
          parentCategory: parent._id,
          displayOrder: i + 1,
          isActive: true,
        },
        { upsert: true, new: true }
      );
      catMap.set(child.slug, sub._id);
    }
  }

  const sampleProducts = [
    {
      name: 'Pure Mulberry Silk Charmeuse',
      slug: 'pure-mulberry-silk-charmeuse-ivory',
      sku: 'FAB-SILK-001',
      mainCategory: catMap.get('fabrics'),
      subcategory: catMap.get('silk-fabrics'),
      shortDescription: 'Luminous 19-momme mulberry silk charmeuse with liquid drape.',
      description: 'Luminous 19-momme mulberry silk charmeuse with a liquid drape on the bias and a softly matte crepe reverse.',
      images: [
        { url: '/images/hero-silk.jpg', isPrimary: true, order: 0 },
        { url: '/images/cat-fabrics.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(2450),
      sellingUnit: 'meter',
      material: '100% Mulberry Silk (19 Momme)',
      fabricWidth: '44 inches (112 cm)',
      color: 'Warm Ivory',
      colorHex: '#F4EFE6',
      careInstructions: 'Dry clean only. Steam lightly on reverse.',
      stockScaled: toScaledQty(48),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isNewArrival: true,
      isFeatured: true,
    },
    {
      name: 'Luminous Silk Organza',
      slug: 'sheer-silk-organza-raw-ivory',
      sku: 'FAB-ORG-002',
      mainCategory: catMap.get('fabrics'),
      subcategory: catMap.get('organza-fabrics'),
      shortDescription: 'Crisp yet weightless sheer silk organza.',
      description: 'Crisp yet weightless sheer silk organza offering architectural volume for layered sleeves and couture veils.',
      images: [
        { url: '/images/prod-silk-organza.jpg', isPrimary: true, order: 0 },
        { url: '/images/dyeable-canvas.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(1680),
      sellingUnit: 'meter',
      material: '100% Pure Silk Organza',
      fabricWidth: '45 inches (114 cm)',
      color: 'Raw Ivory',
      colorHex: '#F7F3EA',
      careInstructions: 'Dry clean recommended.',
      stockScaled: toScaledQty(62),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isNewArrival: true,
      isDyeable: true,
    },
    {
      name: 'French Chantilly Scalloped Lace',
      slug: 'french-chantilly-scalloped-lace-trim',
      sku: 'LAC-CHN-001',
      mainCategory: catMap.get('laces'),
      subcategory: catMap.get('embroidery-laces'),
      shortDescription: 'Delicate eyelash-scalloped French Chantilly lace border.',
      description: 'Delicate eyelash-scalloped French Chantilly lace border featuring fine floral motifs for hems and bridal edging.',
      images: [
        { url: '/images/hero-lace.jpg', isPrimary: true, order: 0 },
        { url: '/images/cat-laces.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(890),
      sellingUnit: 'meter',
      material: 'Fine Cotton-Nylon Chantilly Thread',
      fabricWidth: '5.5 inches (14 cm)',
      color: 'Antique Cream',
      colorHex: '#F1E9DA',
      careInstructions: 'Gentle hand wash cold or dry clean.',
      stockScaled: toScaledQty(85),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isNewArrival: true,
    },
    {
      name: 'Unbleached Cotton Scalloped Dyeable Lace',
      slug: 'unbleached-cotton-scalloped-dyeable-lace',
      sku: 'LAC-DYE-001',
      mainCategory: catMap.get('laces'),
      subcategory: catMap.get('dyeable-laces'),
      shortDescription: 'Pure unbleached cotton scalloped lace trim ready for custom dyeing.',
      description: 'Fine unbleached cotton scalloped lace border woven to absorb custom garment dyes evenly for bridal, festive, and studio ensembles.',
      images: [
        { url: '/images/cat-laces.jpg', isPrimary: true, order: 0 },
        { url: '/images/hero-lace.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(540),
      sellingUnit: 'meter',
      material: '100% Unbleached Combed Cotton',
      fabricWidth: '4 inches (10 cm)',
      color: 'Natural Raw Ecru',
      colorHex: '#F3EDE0',
      careInstructions: 'Pre-wash gently before dyeing. Dry clean or cold hand wash after dyeing.',
      stockScaled: toScaledQty(110),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isDyeable: true,
    },
    {
      name: 'Raw Silk Organza Embroidered Dyeable Trim',
      slug: 'raw-silk-organza-embroidered-dyeable-trim',
      sku: 'LAC-DYE-002',
      mainCategory: catMap.get('laces'),
      subcategory: catMap.get('dyeable-laces'),
      shortDescription: 'Sheer dyeable organza lace trim with delicate tone-on-tone botanical threadwork.',
      description: 'Weightless unbleached silk-cotton organza trim featuring fine botanical embroidery designed to take custom pastel or jewel-toned dyes cleanly.',
      images: [
        { url: '/images/hero-lace.jpg', isPrimary: true, order: 0 },
        { url: '/images/cat-laces.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(780),
      sellingUnit: 'meter',
      material: '100% Dyeable Silk-Cotton Organza',
      fabricWidth: '5 inches (12.5 cm)',
      color: 'Unbleached Ivory',
      colorHex: '#F7F2E8',
      careInstructions: 'Dry clean recommended after custom dyeing.',
      stockScaled: toScaledQty(75),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isDyeable: true,
    },
    {
      name: 'Lustrous Satin Garment Lining',
      slug: 'japanese-cupro-satin-lining',
      sku: 'LIN-SAT-001',
      mainCategory: catMap.get('lining'),
      subcategory: catMap.get('satin-lining'),
      shortDescription: 'Anti-static breathable satin lining for tailored garments.',
      description: 'Silky, breathable satin lining that glides effortlessly beneath tailored jackets, coats, and bias-cut dresses.',
      images: [{ url: '/images/cat-lining.jpg', isPrimary: true, order: 0 }],
      regularPriceMinor: toMinorUnits(640),
      sellingUnit: 'meter',
      material: '100% Anti-Static Bemberg Satin',
      fabricWidth: '58 inches (147 cm)',
      color: 'Champagne',
      colorHex: '#E4D5BC',
      careInstructions: 'Machine wash cold gentle or dry clean.',
      stockScaled: toScaledQty(140),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isNewArrival: true,
    },
    {
      name: 'Atelier Brass Measuring Tape',
      slug: 'atelier-brass-retractable-measuring-tape',
      sku: 'ACC-TAPE-001',
      mainCategory: catMap.get('accessories'),
      subcategory: catMap.get('measuring-tapes'),
      shortDescription: 'Weighted brushed-brass dual-scale tailoring tape.',
      description: 'Weighted brushed-brass tailoring tape with non-stretch dual-scale fiberglass ribbon for accurate pattern drafting.',
      images: [{ url: '/images/accessories-macro.jpg', isPrimary: true, order: 0 }],
      regularPriceMinor: toMinorUnits(980),
      sellingUnit: 'piece',
      material: 'Brushed Solid Brass & Fiberglass',
      fabricWidth: '150 cm / 60 inch',
      color: 'Brushed Brass',
      colorHex: '#AD9065',
      careInstructions: 'Wipe with a soft dry cloth.',
      stockScaled: toScaledQty(28),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(1),
      isNewArrival: true,
    },
    {
      name: 'Unbleached Dyeable Slub Silk',
      slug: 'unbleached-dyeable-slub-silk',
      sku: 'FAB-DYE-001',
      mainCategory: catMap.get('fabrics'),
      subcategory: catMap.get('dyeable-fabrics'),
      shortDescription: 'Pure unbleached tussar-blend slub silk prepared for custom dyeing.',
      description: 'Prepared in its pure unbleached state with subtle organic slub texture, ready to absorb custom pigment tones evenly.',
      images: [
        { url: '/images/dyeable-canvas.jpg', isPrimary: true, order: 0 },
        { url: '/images/hero-atelier.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(1550),
      sellingUnit: 'meter',
      material: '100% Raw Dyeable Tussar-Blend Silk',
      fabricWidth: '44 inches (112 cm)',
      color: 'Natural Ecru',
      colorHex: '#F3EDE0',
      careInstructions: 'Dry clean after dyeing. Pre-test dye bath on a small swatch.',
      stockScaled: toScaledQty(60),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isDyeable: true,
    },
    {
      name: 'Raw Ivory Dyeable Viscose Georgette',
      slug: 'raw-ivory-dyeable-viscose-georgette',
      sku: 'FAB-DYE-002',
      mainCategory: catMap.get('fabrics'),
      subcategory: catMap.get('dyeable-fabrics'),
      shortDescription: 'Fluid, airy unbleached viscose georgette engineered for vibrant custom dye baths.',
      description: 'Fine crepe-twist dyeable viscose georgette with graceful drape and high dye affinity for custom bridal and studio silhouettes.',
      images: [
        { url: '/images/new-arrival-silk-organza.jpg', isPrimary: true, order: 0 },
        { url: '/images/dyeable-canvas.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(890),
      sellingUnit: 'meter',
      material: '100% Pure Viscose Georgette',
      fabricWidth: '44 inches (112 cm)',
      color: 'Raw Ivory',
      colorHex: '#F7F3EA',
      careInstructions: 'Dry clean recommended after custom dyeing.',
      stockScaled: toScaledQty(95),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
      isDyeable: true,
    },
    {
      name: 'Combed Pure Cotton Cambric',
      slug: 'combed-pure-cotton-cambric-ivory',
      sku: 'FAB-PLN-001',
      mainCategory: catMap.get('fabrics'),
      subcategory: catMap.get('plain-fabrics'),
      shortDescription: 'Crisp, tightly woven combed cotton cambric for everyday classics and shirting.',
      description: 'Smooth, tightly woven plain-weave cotton cambric with a cool, breathable hand—versatile for shirting, summer dresses, and tailored linings.',
      images: [
        { url: '/images/cat-explore-cotton.jpg', isPrimary: true, order: 0 },
        { url: '/images/cat-fabrics.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(620),
      sellingUnit: 'meter',
      material: '100% Combed Pure Cotton',
      fabricWidth: '44 inches (112 cm)',
      color: 'Warm Cream',
      colorHex: '#F5F0E8',
      careInstructions: 'Gentle cold machine wash or hand wash.',
      stockScaled: toScaledQty(120),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
    },
    {
      name: 'Matte Crepe Silk Yardage',
      slug: 'matte-crepe-silk-yardage-champagne',
      sku: 'FAB-PLN-002',
      mainCategory: catMap.get('fabrics'),
      subcategory: catMap.get('plain-fabrics'),
      shortDescription: 'Softly pebbled plain-weave silk crepe with effortless tailored drape.',
      description: 'Double-twisted plain silk crepe offering a refined matte luster, wrinkle resistance, and fluid movement for eveningwear and separates.',
      images: [
        { url: '/images/cat-fabrics.jpg', isPrimary: true, order: 0 },
        { url: '/images/hero-silk.jpg', isPrimary: false, order: 1 },
      ],
      regularPriceMinor: toMinorUnits(1790),
      sellingUnit: 'meter',
      material: '100% Pure Crepe Silk',
      fabricWidth: '44 inches (112 cm)',
      color: 'Champagne Sand',
      colorHex: '#E9DFD1',
      careInstructions: 'Dry clean only.',
      stockScaled: toScaledQty(54),
      minOrderScaled: toScaledQty(1),
      incrementScaled: toScaledQty(0.5),
    },
  ];

  for (const p of sampleProducts) {
    await Product.findOneAndUpdate({ slug: p.slug }, p, { upsert: true, new: true });
  }

  await Banner.deleteMany({});
  await Banner.insertMany([
    {
      title: 'Hero Slide 1 — Mulberry Silk',
      eyebrow: 'AUTUMN / ATELIER COLLECTION',
      heading: 'THE ART OF BEAUTIFUL MATERIALS',
      subheading: 'Every Detail. Every Creation.',
      description: 'Discover premium fabrics, intricate laces and carefully curated accessories for your next creation.',
      ctaLabel: 'Explore Collections',
      ctaLink: '/collections/fabrics',
      desktopImage: { url: '/images/hero-silk.jpg' },
      mobileImage: { url: '/images/hero-silk.jpg' },
      displayOrder: 1,
      isActive: true,
    },
    {
      title: 'Hero Slide 2 — Chantilly Lace',
      eyebrow: 'ARTISANAL LACEWORK',
      heading: 'DELICATE THREADS, TIMELESS FORM',
      subheading: 'Crafted for Bespoke Silhouettes.',
      description: 'French Chantilly, botanical embroidery and scalloped borders selected for couture and bridal ateliers.',
      ctaLabel: 'Discover Laces',
      ctaLink: '/collections/laces',
      desktopImage: { url: '/images/hero-lace.jpg' },
      mobileImage: { url: '/images/hero-lace.jpg' },
      displayOrder: 2,
      isActive: true,
    },
  ]);

  const sections = [
    {
      key: 'announcement',
      title: 'Complimentary swatch consultation on studio orders · New Arrivals: The Latest Edit',
      ctaLink: '/collections/fabrics',
      isVisible: true,
      displayOrder: 1,
    },
    {
      key: 'dyeable',
      eyebrow: 'THE DYEABLE EDIT',
      title: 'A Canvas for Your Creativity',
      body: 'Pure, unbleached weaves and raw-toned laces in natural silk, cotton, and organza—prepared to absorb custom palettes with clarity and depth.',
      ctaLabel: 'Explore Dyeable Collection',
      ctaLink: '/collections/fabrics?subcategory=dyeable-fabrics',
      secondaryCtaLabel: 'View Dyeable Laces',
      secondaryCtaLink: '/collections/laces?subcategory=dyeable-laces',
      image: { url: '/images/dyeable-canvas.jpg' },
      isVisible: true,
      displayOrder: 5,
    },
    {
      key: 'accessories_showcase',
      eyebrow: 'NOTIONS & EMBELLISHMENTS',
      title: "It's All in the Details",
      body: 'Freshwater pearls, faceted crystals, glass seed beads, mother-of-pearl buttons, and precision measuring tapes curated to complete every garment.',
      ctaLabel: 'Explore Accessories',
      ctaLink: '/collections/accessories',
      image: { url: '/images/accessories-macro.jpg' },
      isVisible: true,
      displayOrder: 6,
    },
    {
      key: 'brand_story',
      eyebrow: 'THE SHOWROOM',
      title: 'Where Creativity Begins',
      paragraphs: [
        'Maison Étoffe is a curated destination for designers, dressmakers, and studios seeking materials of quiet distinction.',
        'Whether composing a bridal silhouette, tailoring an everyday classic, or sourcing intricate embellishments, we bring together foundational textiles and delicate details under one roof.',
      ],
      ctaLabel: 'Read Our Story',
      ctaLink: '/about',
      image: { url: '/images/brand-story.jpg' },
      isVisible: true,
      displayOrder: 7,
    },
  ];

  for (const s of sections) {
    await HomepageSection.findOneAndUpdate({ key: s.key }, s, { upsert: true });
  }

  await Collection.findOneAndUpdate(
    { slug: 'the-fabric-edit' },
    {
      title: 'The Fabric Edit',
      subtitle: 'Mulberry Silk, Organza & Fine Linen',
      slug: 'the-fabric-edit',
      link: '/collections/fabrics',
      image: { url: '/images/hero-silk.jpg' },
      displayOrder: 1,
      isFeatured: true,
      isActive: true,
    },
    { upsert: true }
  );

  await Settings.findOneAndUpdate({ key: 'default' }, { key: 'default' }, { upsert: true });

  logger.info('Database seeded successfully');
}

const isDirectRun =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/scripts/seed.js');

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error('Seed failed', { error: err.message });
      process.exit(1);
    });
}
