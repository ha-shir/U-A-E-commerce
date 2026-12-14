/**
 * Non-destructive brand logo watermark overlay shown on product images.
 * Clean, minimal transparent logo + brand name positioned slightly above the bottom edge without any capsule/pill container.
 */
export default function ProductWatermark({ subtle = false }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 flex items-end justify-center overflow-hidden z-[5] ${
        subtle ? 'pb-[174px] sm:pb-[182px]' : 'pb-[190px] sm:pb-[206px]'
      }`}
    >
      <div
        className={`flex items-center justify-center gap-2 sm:gap-3 ${
          subtle ? 'opacity-50' : 'opacity-60'
        }`}
      >
        <img
          src="/images/logo-emblem.png"
          alt=""
          className={
            subtle
              ? 'h-9 sm:h-12 w-auto object-contain'
              : 'h-12 sm:h-16 w-auto object-contain'
          }
        />
        <img
          src="/images/logo-text.png"
          alt=""
          className={
            subtle
              ? 'h-6 sm:h-8 w-auto object-contain'
              : 'h-8 sm:h-11 w-auto object-contain'
          }
        />
      </div>
    </div>
  );
}
