/**
 * Non-destructive brand logo watermark overlay shown on product images.
 * Clean, minimal transparent logo + brand name positioned at the lower portion without any capsule/pill container.
 */
export default function ProductWatermark({ subtle = false }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 flex items-end justify-center pb-4 sm:pb-6 overflow-hidden z-[5]"
    >
      <div
        className={`flex items-center justify-center gap-1.5 sm:gap-2 ${
          subtle ? 'opacity-45 scale-90' : 'opacity-55'
        }`}
      >
        <img
          src="/images/logo-emblem.png"
          alt=""
          className="h-6 sm:h-9 w-auto object-contain"
        />
        <img
          src="/images/logo-text.png"
          alt=""
          className="h-4 sm:h-6 w-auto object-contain"
        />
      </div>
    </div>
  );
}
