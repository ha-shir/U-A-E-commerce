/**
 * Non-destructive brand watermark overlay shown on product images when enabled in Admin.
 */
export default function ProductWatermark({ subtle = false }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-[5]"
    >
      <div
        className={`-rotate-18 px-3 py-1.5 border border-[#111111]/20 bg-[#FCFAF7]/45 backdrop-blur-[1px] text-center ${
          subtle ? 'opacity-70' : 'opacity-80'
        }`}
      >
        <p className="font-serif text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#111111] font-semibold whitespace-nowrap">
          U &amp; A Creations
        </p>
      </div>
    </div>
  );
}
