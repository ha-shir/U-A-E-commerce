/**
 * Non-destructive brand logo watermark overlay shown on product images.
 * Centered on mobile viewports for clean framing; positioned with custom bottom offset on desktop.
 */
export default function ProductWatermark({ subtle = false }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 flex items-center justify-center sm:items-end overflow-hidden z-[5] px-2 sm:px-0 ${
        subtle ? 'pb-0 sm:pb-[182px]' : 'pb-0 sm:pb-[206px]'
      }`}
    >
      <div
        className={`flex items-center justify-center gap-1.5 sm:gap-3 ${
          subtle ? 'opacity-50' : 'opacity-60'
        }`}
      >
        <img
          src="/images/logo-emblem.png"
          alt=""
          className={
            subtle
              ? 'h-7 sm:h-12 w-auto object-contain'
              : 'h-10 sm:h-16 w-auto object-contain'
          }
        />
        <img
          src="/images/logo-text.png"
          alt=""
          className={
            subtle
              ? 'h-4 sm:h-8 w-auto object-contain'
              : 'h-6 sm:h-11 w-auto object-contain'
          }
        />
      </div>
    </div>
  );
}
