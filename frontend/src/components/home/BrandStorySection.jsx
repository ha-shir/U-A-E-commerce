import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';

export default function BrandStorySection() {
  const { brandStory } = siteConfig;

  return (
    <section className="py-14 sm:py-16 lg:py-20 bg-[#FCFAF7]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-5 w-full max-w-[380px] sm:max-w-[420px] mx-auto lg:mx-0 lg:ml-auto overflow-hidden rounded-[8px] border border-[#C5B6A5]/35 bg-[#F5F0E8] shadow-[0_10px_28px_rgba(41,38,34,0.06)]"
          >
            <img
              src={brandStory.image}
              alt={brandStory.alt}
              loading="lazy"
              className="w-full aspect-[4/4.6] object-cover object-top"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-7 max-w-xl space-y-4 sm:space-y-5"
          >
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#651728] font-semibold">
              {brandStory.eyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] leading-[1.12] text-[#292622] font-normal">
              {brandStory.heading}
            </h2>
            {brandStory.paragraphs.map((para, i) => (
              <p key={i} className="text-sm sm:text-[15px] leading-relaxed text-[#292622]/78">
                {para}
              </p>
            ))}
            <div className="pt-3">
              <Link
                to={brandStory.ctaLink}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#651728] hover:text-[#48101D] border-b border-[#651728]/40 pb-1 font-medium transition-colors"
              >
                {brandStory.ctaLabel} <ArrowRight className="w-3.5 h-3.5 stroke-[1.6]" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
