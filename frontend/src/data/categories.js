export const primaryCategories = [
  {
    id: 'fabrics',
    slug: 'fabrics',
    name: 'Fabrics',
    navLabel: 'FABRICS',
    shortDesc: 'Silk, organza, linen, cotton & embroidered yardage',
    description:
      'An edited library of fine natural and couture yardage—from luminous mulberry silk and sheer organza to breathable cotton, crisp linen, and dyeable weaves.',
    image: '/images/cat-fabrics.jpg',
    featuredHeading: 'The Fabric Edit',
    subcategories: [
      { id: 'dyeable-fabrics', name: 'Dyeable Fabrics' },
      { id: 'plain-fabrics', name: 'Plain Fabrics' },
      { id: 'printed-fabrics', name: 'Printed Fabrics' },
      { id: 'embroidery-fabrics', name: 'Embroidery Fabrics' },
      { id: 'designer-fabrics', name: 'Designer Fabrics' },
      { id: 'cotton-fabrics', name: 'Cotton Fabrics' },
      { id: 'silk-fabrics', name: 'Silk Fabrics' },
      { id: 'organza-fabrics', name: 'Organza Fabrics' },
      { id: 'linen-fabrics', name: 'Linen Fabrics' },
      { id: 'georgette-fabrics', name: 'Georgette Fabrics' },
    ],
    includeLiningInMenu: true,
  },
  {
    id: 'laces',
    slug: 'laces',
    name: 'Laces',
    navLabel: 'LACES',
    shortDesc: 'Embroidered borders, Chantilly, crochet & dyeable trims',
    description:
      'Delicate scalloped trims, floral embroidered tulle, fine crochet, and decorative borders crafted to frame necklines, hems, and veils.',
    image: '/images/cat-laces.jpg',
    featuredHeading: 'Delicate Laces',
    subcategories: [
      { id: 'dyeable-laces', name: 'Dyeable Laces' },
      { id: 'embroidery-laces', name: 'Embroidery Laces' },
      { id: 'cotton-laces', name: 'Cotton Laces' },
      { id: 'organza-laces', name: 'Organza Laces' },
      { id: 'crochet-laces', name: 'Crochet Laces' },
      { id: 'designer-laces', name: 'Designer Laces' },
      { id: 'decorative-borders', name: 'Decorative Borders' },
    ],
  },
  {
    id: 'lining',
    slug: 'lining',
    name: 'Lining',
    navLabel: 'LINING',
    shortDesc: 'Breathable cotton, lustrous satin & stretch foundations',
    description:
      'Essential interior foundations engineered for comfort, opacity, and fluid drape beneath structured tailoring and sheer couture.',
    image: '/images/cat-lining.jpg',
    featuredHeading: 'Essential Linings',
    subcategories: [
      { id: 'cotton-lining', name: 'Cotton Lining' },
      { id: 'satin-lining', name: 'Satin Lining' },
      { id: 'polyester-lining', name: 'Polyester Lining' },
      { id: 'stretch-lining', name: 'Stretch Lining' },
    ],
  },
  {
    id: 'accessories',
    slug: 'accessories',
    name: 'Accessories',
    navLabel: 'ACCESSORIES',
    shortDesc: 'Pearls, beads, buttons, crystals & tailoring tools',
    description:
      'Thoughtfully sourced embellishments and precision tailoring tools—from freshwater pearls and mother-of-pearl buttons to measuring tapes and crystal accents.',
    image: '/images/cat-accessories.jpg',
    featuredHeading: 'Finishing Touches',
    subcategories: [
      { id: 'beads', name: 'Beads' },
      { id: 'measuring-tapes', name: 'Measuring Tapes' },
      { id: 'pearls', name: 'Pearls' },
      { id: 'buttons', name: 'Buttons' },
      { id: 'sequins', name: 'Sequins' },
      { id: 'stones-and-crystals', name: 'Stones and Crystals' },
      { id: 'embellishments', name: 'Embellishments' },
      { id: 'tailoring-accessories', name: 'Tailoring Accessories' },
    ],
  },
];

export const featuredCollections = [
  {
    id: 'fabric-edit',
    title: 'The Fabric Edit',
    subtitle: 'Mulberry Silk, Organza & Fine Linen',
    link: '/collections/fabrics',
    image: '/images/hero-silk.jpg',
    size: 'large',
  },
  {
    id: 'delicate-laces',
    title: 'Delicate Laces',
    subtitle: 'Scalloped Borders & Botanical Tulle',
    link: '/collections/laces',
    image: '/images/hero-lace.jpg',
    size: 'tall',
  },
  {
    id: 'essential-linings',
    title: 'Essential Linings',
    subtitle: 'Satin, Voile & Stretch Foundations',
    link: '/collections/lining',
    image: '/images/cat-lining.jpg',
    size: 'medium',
  },
  {
    id: 'finishing-touches',
    title: 'Finishing Touches',
    subtitle: 'Pearls, Buttons & Studio Notions',
    link: '/collections/accessories',
    image: '/images/cat-accessories.jpg',
    size: 'medium',
  },
];

export function getCategoryBySlug(slug) {
  return primaryCategories.find((cat) => cat.slug === slug) || null;
}

export function getSubcategoryName(categorySlug, subSlug) {
  const cat = getCategoryBySlug(categorySlug);
  if (!cat) return '';
  const found = cat.subcategories.find((s) => s.id === subSlug);
  return found ? found.name : '';
}
