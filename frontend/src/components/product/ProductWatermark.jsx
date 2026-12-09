/**
 * Non-destructive brand logo watermark overlay shown on product images when enabled in Admin.
 */
export default function ProductWatermark({ subtle = false }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-[5]"
    >
      <div
        className={`flex items-center justify-center gap-2 sm:gap-2.5 px-4 py-2 rounded-full bg-[#FCFAF7]/45 backdrop-blur-[1px] ${
          subtle ? 'opacity-55 scale-90' : 'opacity-65'
        }`}
      >
        <img
          src="/images/logo-emblem.png"
          alt=""
          className="h-8 sm:h-11 w-auto object-contain"
        />
        <img
          src="/images/logo-text.png"
          alt=""
          className="h-5 sm:h-7 w-auto object-contain"
        />
      </div>
    </div>
  );
}
