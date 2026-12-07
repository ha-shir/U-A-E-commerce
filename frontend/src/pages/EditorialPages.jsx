import { useState } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { useStore } from '../context/StoreContext';
import { getWhatsAppNumber } from '../utils/whatsappPayment';

export function AboutPage() {
  usePageMeta('About Us', `Where creativity begins — ${siteConfig.brandName} ${siteConfig.brandSubtitle} curated textile studio.`);
  return (
    <main className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 space-y-12">
      <div className="max-w-2xl space-y-4">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#651728]">Our Studio</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#282521] font-normal">
          {siteConfig.brandStory.heading}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-6 overflow-hidden bg-[#E4D7C5]/40">
          <img
            src={siteConfig.brandStory.image}
            alt={siteConfig.brandStory.alt}
            className="w-full aspect-[4/5] object-cover"
          />
        </div>
        <div className="md:col-span-6 space-y-5 text-sm sm:text-base leading-relaxed text-[#282521]/80">
          {siteConfig.brandStory.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </main>
  );
}

export function ContactPage() {
  usePageMeta('Contact & Enquiries', `Reach ${siteConfig.brandName} ${siteConfig.brandSubtitle} for fabric enquiries and studio orders.`);
  const { liveSettings } = useStore();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const text = `Hello ${siteConfig.brandName},\n\nName: ${form.name}\nEmail: ${form.email}\nEnquiry: ${form.message}`;
    const waNumber = getWhatsAppNumber(liveSettings, siteConfig.whatsapp.number);
    const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setSubmitted(true);
  };

  return (
    <main className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        <div className="md:col-span-5 space-y-6">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#651728]">Studio Desk</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#282521] font-normal">
            Contact & Enquiries
          </h1>
          <p className="text-sm text-[#282521]/75 leading-relaxed">
            For bulk yardage, swatch consultations, or bespoke sourcing requests, reach our team directly.
          </p>
          <div className="space-y-3 text-sm text-[#282521]/85 pt-2">
            <p className="font-medium text-[#282521]">{siteConfig.contact.businessName}</p>
            <p>{siteConfig.contact.address}</p>
            <p>
              <a href={`mailto:${siteConfig.contact.email}`} className="hover:text-[#651728]">
                {siteConfig.contact.email}
              </a>
            </p>
            <p>
              Instagram:{' '}
              <a
                href={siteConfig.social.find((s) => s.label === 'Instagram')?.href}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#651728]"
              >
                {siteConfig.contact.instagramHandle}
              </a>
            </p>
            <p>
              WhatsApp: {siteConfig.contact.phone} ({siteConfig.contact.hours})
            </p>
          </div>
        </div>

        <div className="md:col-span-7 bg-[#E4D7C5]/30 p-7 sm:p-10 border border-[#282521]/10">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <h2 className="font-serif text-3xl text-[#282521]">Enquiry Received</h2>
              <p className="text-sm text-[#282521]/75">
                Thank you for contacting {siteConfig.brandName}. Our studio team will respond shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleContactSubmit}
              className="space-y-5"
            >
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#292622]/70 mb-2">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#FCFAF7] border border-[#292622]/20 text-sm focus:outline-none focus:border-[#651728]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#292622]/70 mb-2">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#FCFAF7] border border-[#292622]/20 text-sm focus:outline-none focus:border-[#651728]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#292622]/70 mb-2">
                  Message / Material Enquiry
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  className="w-full px-4 py-3 bg-[#FCFAF7] border border-[#292622]/20 text-sm focus:outline-none focus:border-[#651728]"
                />
              </div>
              <button
                type="submit"
                className="px-8 py-3.5 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] hover:bg-[#48101D] transition-colors cursor-pointer"
              >
                Send Enquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export function PolicyPage({ title, intro = [], sections, outro = [] }) {
  usePageMeta(title, `${title} — ${siteConfig.brandName}`);
  return (
    <main className="max-w-[840px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 space-y-8">
      <div className="border-b border-[#282521]/10 pb-6 space-y-3">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD9065]">
          Store Policy · {siteConfig.contact.businessName}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal">{title}</h1>
        {intro.length > 0 && (
          <div className="space-y-2.5 pt-2 text-sm leading-relaxed text-[#282521]/80">
            {intro.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-7 text-sm leading-relaxed text-[#282521]/80">
        {sections.map((s, idx) => (
          <section key={idx} className="space-y-3">
            <h2 className="font-serif text-2xl text-[#282521]">{s.heading}</h2>
            {s.body && <p>{s.body}</p>}
            {s.paragraphs?.map((p, pIdx) => (
              <p key={pIdx}>{p}</p>
            ))}
            {s.bullets?.length > 0 && (
              <ul className="list-disc pl-5 space-y-1.5">
                {s.bullets.map((b, bIdx) => (
                  <li key={bIdx}>{b}</li>
                ))}
              </ul>
            )}
            {s.subgroups?.map((g, gIdx) => (
              <div key={gIdx} className="space-y-2 pt-1">
                {g.title && <h3 className="font-medium text-[#282521]">{g.title}</h3>}
                {g.bullets?.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5">
                    {g.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
                {g.note && <p className="text-[#282521]/85">{g.note}</p>}
              </div>
            ))}
            {s.ordered?.length > 0 && (
              <ol className="list-decimal pl-5 space-y-1.5">
                {s.ordered.map((o, oIdx) => (
                  <li key={oIdx}>{o}</li>
                ))}
              </ol>
            )}
            {s.note && (
              <p className="p-3.5 bg-[#E9DFD1]/45 border-l-2 border-[#651728] text-[#282521]">
                {s.note}
              </p>
            )}
          </section>
        ))}
      </div>

      {outro.length > 0 && (
        <div className="pt-6 border-t border-[#282521]/10 space-y-1.5 text-sm text-[#282521]/85">
          {outro.map((line, idx) => (
            <p key={idx} className={idx === outro.length - 1 ? 'font-medium text-[#651728]' : ''}>
              {line}
            </p>
          ))}
        </div>
      )}
    </main>
  );
}

export function NotFoundPage() {
  usePageMeta('Page Not Found', `The requested page could not be found — ${siteConfig.brandName}.`);
  return (
    <main className="max-w-[760px] mx-auto px-4 sm:px-6 py-20 sm:py-28 text-center space-y-5">
      <p className="text-[11px] uppercase tracking-[0.24em] text-[#651728] font-semibold">
        404 — Not Found
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl text-[#292622] font-normal">
        We Couldn&apos;t Find That Page
      </h1>
      <p className="text-sm sm:text-base text-[#292622]/75 max-w-md mx-auto leading-relaxed">
        The link may have moved or is no longer available. Explore our curated fabrics, laces, linings, and accessories.
      </p>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/"
          className="px-7 py-3 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#48101D] transition-colors"
        >
          Return Home
        </Link>
        <Link
          to="/collections/fabrics"
          className="px-7 py-3 border border-[#651728]/35 text-[#651728] text-xs uppercase tracking-[0.18em] font-medium hover:border-[#651728] transition-colors"
        >
          Browse Fabrics
        </Link>
      </div>
    </main>
  );
}
