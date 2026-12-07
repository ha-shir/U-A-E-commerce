import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';

const DETAIL_CARDS = [
  {
    id: 'beads',
    title: 'Beads',
    subtitle: 'Japanese Seed Beads & Delicate Sequins',
    image: '/images/acc-seed-beads.jpg',
    to: '/collections/accessories?q=bead',
  },
  {
    id: 'pearls-gemstones',
    title: 'Pearls & Gemstones',
    subtitle: 'Freshwater Pearls & Couture Embellishments',
    image: '/images/acc-pearls.jpg',
    to: '/collections/accessories?q=pearl',
  },
  {
    id: 'buttons',
    title: 'Buttons',
    subtitle: 'Mother-of-Pearl & Artisanal Fastenings',
    image: '/images/acc-buttons.jpg',
    to: '/collections/accessories?q=button',
  },
  {
    id: 'tapes',
    title: 'Tapes & Tools',
    subtitle: 'Brass Measuring Tapes & Studio Essentials',
    image: '/images/acc-measuring-tape.jpg',
    to: '/collections/accessories?q=tape',
  },
];

export default function AccessoriesShowcase() {
  const { accessoriesShowcase } = siteConfig;

  return (
    <section className="py-16 sm:py-20 lg:py-24 bg-[#F5F0E8] border-b border-[#E9DFD1]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10">
        {/* Top Editorial Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center mb-12 lg:mb-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-5 order-2 lg:order-1 space-y-5"
          >
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#651728] font-semibold">
              {accessoriesShowcase.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] text-[#292622] font-normal">
              {accessoriesShowcase.heading}
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#292622]/78">
              {accessoriesShowcase.description}
            </p>
            <div className="pt-2">
              <Link
                to={accessoriesShowcase.ctaLink}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 border border-[#651728] text-[#651728] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#651728] hover:text-[#FCFAF7] transition-colors"
              >
                {accessoriesShowcase.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-7 order-1 lg:order-2 overflow-hidden rounded-[8px] bg-[#E9DFD1]"
          >
            <img
              src={accessoriesShowcase.image}
              alt={accessoriesShowcase.alt}
              loading="lazy"
              className="w-full aspect-[16/10] object-cover hover:scale-[1.02] transition-transform duration-700"
            />
          </motion.div>
        </div>

        {/* 4 Accessory Cards: Beads, Pearls & Gemstones, Buttons, Tapes & Tools */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
          {DETAIL_CARDS.map((card, idx) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.46, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                to={card.to}
                className="group flex flex-col h-full rounded-[12px] overflow-hidden bg-[#FFFFFF] border border-[#E9DFD1]/90 shadow-[0_6px_22px_rgba(41,38,34,0.05)] hover:shadow-[0_12px_30px_rgba(101,23,40,0.10)] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A68]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#E9DFD1]/40">
                  <img
                    src={card.image}
                    alt={card.title}
                    loading="lazy"
                    className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-col flex-1 justify-between p-3.5 sm:p-5 bg-[#FFFFFF]">
                  <div>
                    <h3 className="font-serif text-[20px] sm:text-[24px] font-normal text-[#292622] group-hover:text-[#651728] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#292622]/65 mt-1 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#F5F0E8] flex items-center justify-between text-[11px] uppercase tracking-[0.16em] font-medium text-[#651728]">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[1.6] transition-transform duration-300 group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
