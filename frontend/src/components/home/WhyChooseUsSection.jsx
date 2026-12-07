import { motion } from 'framer-motion';
import { Scissors, Award, MessageCircle, Truck } from 'lucide-react';

const PILLARS = [
  {
    id: 'cutting',
    title: 'Custom Fabric Cutting',
    description: 'Get fabrics measured and cut to the exact meterage your project requires.',
    Icon: Scissors,
  },
  {
    id: 'quality',
    title: 'Premium Quality',
    description: 'Carefully inspected textiles chosen for weave density, drape, and lasting finish.',
    Icon: Award,
  },
  {
    id: 'assistance',
    title: 'Personal Assistance',
    description: 'Need help pairing linings, laces, or dyeable bases? Connect with us on WhatsApp.',
    Icon: MessageCircle,
  },
  {
    id: 'delivery',
    title: 'Pan-India Delivery',
    description: 'Folded in acid-free tissue and moisture-protected sleeves, delivered across India.',
    Icon: Truck,
  },
];

export default function WhyChooseUsSection() {
  return (
    <section className="py-14 sm:py-18 lg:py-22 bg-[#FCFAF7]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Side Only: Clean Framed Editorial Atelier Photograph */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="overflow-hidden rounded-[16px] border border-[#E5D9C8] bg-[#F5F0E8] shadow-[0_14px_34px_rgba(41,38,34,0.08)]">
              <img
                src="/images/why-choose-us-atelier.jpg"
                alt="Burgundy mulberry silk, ivory Chantilly lace, champagne raw silk, gold trim, and brass shears on an atelier worktable"
                loading="lazy"
                className="w-full aspect-[4/4.3] lg:aspect-[4/4.8] object-cover object-center"
              />
            </div>
          </motion.div>

          {/* Right Side: Clean Header + 2x2 Luxury Burgundy Cards (Identical across Mobile & Desktop) */}
          <div className="lg:col-span-7">
            <div className="mb-7 sm:mb-8">
              <div className="inline-flex items-center gap-3 mb-2.5">
                <span className="w-7 h-px bg-[#B89A68]" />
                <p className="text-[10.5px] sm:text-[11px] uppercase tracking-[0.26em] font-semibold text-[#651728]">
                  Our Promise
                </p>
              </div>

              <h2 className="font-serif text-[32px] sm:text-[40px] lg:text-[44px] text-[#292622] font-normal leading-[1.12] tracking-[-0.01em]">
                Why Choose <em className="italic text-[#651728] font-normal">U &amp; A Creations</em>
              </h2>

              <p className="mt-2 text-[13.5px] sm:text-[15px] text-[#292622]/74 max-w-xl">
                Quality fabrics, personal support, and thoughtful care in every order.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {PILLARS.map((pillar, idx) => {
                const Icon = pillar.Icon;
                return (
                  <motion.div
                    key={pillar.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className="group rounded-[16px] bg-gradient-to-br from-[#651728] to-[#4E101E] border border-[#B89A68]/35 p-5 sm:p-6 shadow-[0_10px_28px_rgba(101,23,40,0.16)] hover:border-[#B89A68]/70 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(101,23,40,0.24)] transition-all duration-300"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-11 h-11 rounded-[10px] bg-[#FCFAF7]/10 border border-[#B89A68]/40 flex items-center justify-center text-[#E4C998] group-hover:bg-[#B89A68]/20 transition-colors duration-300">
                        <Icon className="w-5 h-5 stroke-[1.5]" />
                      </div>
                      <span className="w-7 h-px bg-[#B89A68]/70" aria-hidden="true" />
                    </div>

                    <h3 className="font-serif text-[21px] sm:text-[22px] text-[#FCFAF7] font-normal leading-snug mb-1.5">
                      {pillar.title}
                    </h3>

                    <p className="text-[13px] leading-[1.6] text-[#FCFAF7]/82">
                      {pillar.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
