import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Droplet, Layers } from 'lucide-react';
import { siteConfig } from '../../data/siteConfig';

function WeaveIcon({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 10l6-6m-6 10l10-10m-6 10l10-10m-6 10l6-6" />
      <path d="M10 4l10 10M6 8l10 10M4 14l6 6" />
    </svg>
  );
}

const FEATURES = [
  { id: 'base', label: 'Premium\nBase Fabrics', Icon: WeaveIcon },
  { id: 'dye', label: 'Dye-Friendly\nTextiles', Icon: Droplet },
  { id: 'versatile', label: 'Versatile for\nCustom Designs', Icon: Layers },
];

export default function DyeableSection() {
  const { dyeableSection } = siteConfig;

  return (
    <section className="relative overflow-hidden border-y border-[#E9DFD1]">
      {/* ===================================================================
          MOBILE LAYOUT (< 768px): Seamless single-image editorial banner
         =================================================================== */}
      <div
        className="md:hidden w-full bg-[#F6EFE6] bg-no-repeat bg-top px-5 sm:px-6 pb-10"
        style={{
          backgroundImage: "url('/images/dyeable-edit-mobile-bg.jpg')",
          backgroundSize: '100% auto',
          backgroundPosition: 'top center',
          paddingTop: 'clamp(220px, 68vw, 480px)',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-md mx-auto space-y-4"
        >
          {/* Eyebrow with decorative gold line */}
          <div className="flex items-center gap-3">
            <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#B89A68] font-semibold">
              {dyeableSection.eyebrow}
            </p>
            <span className="w-10 h-px bg-[#B89A68]/75" aria-hidden="true" />
          </div>

          {/* Main Heading */}
          <h2 className="font-serif text-[32px] min-[375px]:text-[35px] sm:text-[38px] leading-[1.08] tracking-[-0.015em] text-[#292622] font-normal">
            A Canvas for Your <br />
            <em className="italic text-[#651728] font-normal">Creativity</em>
          </h2>

          {/* Description */}
          <p className="font-sans text-[14px] min-[375px]:text-[15px] leading-[1.6] text-[#292622]/85">
            {dyeableSection.description}
          </p>

          {/* Stacked Equal-Width CTA Buttons */}
          <div className="pt-1 flex flex-col gap-2.5">
            <Link
              to={dyeableSection.ctaLink}
              className="group w-full min-h-[44px] px-5 py-3 rounded-full bg-[#651728] hover:bg-[#48101D] text-[#FCFAF7] text-[13px] tracking-[0.04em] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-300 active:scale-[0.98]"
            >
              <span>{dyeableSection.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-300 group-hover:translate-x-1" />
            </Link>

            <Link
              to={dyeableSection.secondaryCtaLink}
              className="group w-full min-h-[44px] px-5 py-3 rounded-full bg-transparent border border-[#651728]/75 text-[#651728] hover:bg-[#651728] hover:text-[#FCFAF7] text-[13px] tracking-[0.04em] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-300 active:scale-[0.98]"
            >
              <span>{dyeableSection.secondaryCtaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Single-Row Feature Icons */}
          <div className="pt-3 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 min-[375px]:gap-2.5">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.Icon;
              return (
                <div key={feat.id} className="contents">
                  <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                    <Icon className="w-5 h-5 text-[#B89A68] stroke-[1.5] shrink-0" />
                    <span className="text-[10px] min-[375px]:text-[11px] leading-[1.25] text-[#292622]/90 whitespace-pre-line font-medium">
                      {feat.label}
                    </span>
                  </div>
                  {idx < FEATURES.length - 1 && (
                    <span className="h-8 w-px bg-[#C5B6A5]/70 justify-self-center" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* ===================================================================
          DESKTOP & TABLET LAYOUT (>= 768px): Unchanged
         =================================================================== */}
      <div className="hidden md:flex relative bg-[#F5F0E8] min-h-[540px] lg:min-h-[580px] items-center">
        <img
          src="/images/dyeable-edit-bg.jpg"
          alt={dyeableSection.alt}
          loading="lazy"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
        />

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-20">
          <div className="grid grid-cols-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="col-span-6 space-y-6"
            >
              <div className="flex items-center gap-3.5">
                <p className="text-[11px] uppercase tracking-[0.24em] text-[#B89A68] font-semibold">
                  {dyeableSection.eyebrow}
                </p>
                <span className="w-12 h-px bg-[#B89A68]/75" aria-hidden="true" />
              </div>

              <h2 className="font-serif text-[46px] lg:text-[54px] xl:text-[58px] leading-[1.08] tracking-[-0.015em] text-[#292622] font-normal">
                A Canvas for Your <br />
                <em className="italic text-[#651728] font-normal">Creativity</em>
              </h2>

              <p className="font-sans text-[16px] lg:text-[17px] leading-[1.65] text-[#292622]/85 max-w-[44ch]">
                {dyeableSection.description}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-4">
                <Link
                  to={dyeableSection.ctaLink}
                  className="group inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-[#651728] hover:bg-[#48101D] text-[#FCFAF7] text-[13px] tracking-[0.06em] font-medium shadow-[0_6px_18px_rgba(101,23,40,0.20)] transition-all duration-300 active:scale-[0.98]"
                >
                  <span>{dyeableSection.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-300 group-hover:translate-x-1" />
                </Link>

                <Link
                  to={dyeableSection.secondaryCtaLink}
                  className="group inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-[#FCFAF7]/60 border border-[#651728]/70 text-[#651728] hover:bg-[#651728] hover:text-[#FCFAF7] hover:border-[#651728] text-[13px] tracking-[0.06em] font-medium transition-all duration-300 active:scale-[0.98]"
                >
                  <span>{dyeableSection.secondaryCtaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.75] transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </div>

              <div className="pt-4 flex items-center gap-7 max-w-lg">
                {FEATURES.map((feat, idx) => {
                  const Icon = feat.Icon;
                  return (
                    <div key={feat.id} className="flex items-center gap-7">
                      <div className="flex flex-col items-center text-center gap-1.5">
                        <Icon className="w-6 h-6 text-[#B89A68] stroke-[1.5]" />
                        <span className="text-xs leading-[1.3] text-[#292622]/90 whitespace-pre-line font-medium">
                          {feat.label}
                        </span>
                      </div>
                      {idx < FEATURES.length - 1 && (
                        <span className="h-9 w-px bg-[#C5B6A5]/70 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
