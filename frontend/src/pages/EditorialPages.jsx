import { useState } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { useStore } from '../context/StoreContext';
import { getWhatsAppNumber } from '../utils/whatsappPayment';

export function AboutPage() {
  usePageMeta(
    'About Us',
    `Where creativity begins — ${siteConfig.contact.businessName} curated textile studio & Your Order, Their Smile charity initiative.`
  );
  const { liveSettings, charityStats } = useStore();
  const charityOrders = Number(charityStats?.totalOrders ?? liveSettings?.charityOrdersCount) || 0;
  const charityTotal =
    Number(charityStats?.totalCharityAmount ?? liveSettings?.charityTotal) || 0;
  const lastCollectedAmount =
    Number(charityStats?.lastCollectedAmount ?? liveSettings?.lastCharityCollectedAmount) || 0;

  return (
    <main className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 space-y-16">
      <div className="max-w-3xl space-y-3 border-b border-[#282521]/10 pb-6">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#651728] font-semibold">
          Our Studio · {siteConfig.contact.address}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#282521] font-normal">
          Where Creativity Begins
        </h1>
        <p className="text-sm sm:text-base text-[#8A6D43] font-medium">
          U &amp; A Creations By Angel Rose – Fabrics, Laces, Linings &amp; Tailoring Essentials –
          Everything for Your Creative Journey.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-6 overflow-hidden bg-[#E4D7C5]/40 border border-[#282521]/10">
          <img
            src={siteConfig.brandStory.image}
            alt={siteConfig.brandStory.alt}
            className="w-full aspect-[4/5] object-cover"
          />
        </div>
        <div className="md:col-span-6 space-y-5 text-sm sm:text-base leading-relaxed text-[#282521]/80">
          <p>
            U &amp; A Creations By Angel Rose is a thoughtfully curated destination for fabrics,
            laces, lining materials, and essential tailoring accessories, bringing together
            everything needed to create, design, stitch, and finish beautiful garments.
          </p>
          <p>
            Whether you are crafting a bridal trousseau, bespoke boutique ensemble, or custom
            studio creation, we offer accurate cut-to-order meterage, personalized WhatsApp swatch
            consultations, and Pan-India dispatch.
            We understand that every creation begins with the right materials and that the finest
            details make all the difference. With this in mind, we offer a carefully selected range
            of textiles and garment-making essentials to support designers, dressmakers, tailoring
            professionals, boutiques, and individuals who love creating their own unique styles.
          </p>
        </div>
      </div>

      {/* Studio Pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            title: 'Curated Fabrics',
            body: 'Handpicked silks, organzas, linens, brocades, and dyeable weaves with rich drape.',
          },
          {
            title: 'Artisanal Laces & Linings',
            body: 'Delicate embroidered borders, Chantilly trims, and breathable linings tailored to match.',
          },
          {
            title: 'Tailoring Accessories',
            body: 'Freshwater pearls, glass seed beads, buttons, and studio notions to complete every piece.',
          },
          {
            title: 'Careful Inspection',
            body: 'Every cut-to-length order is measured and quality-checked prior to dispatch.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="p-6 bg-[#F5EFE6]/70 border border-[#B89A68]/35 space-y-2"
          >
            <h2 className="font-serif text-xl text-[#282521]">{item.title}</h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#282521]/75">{item.body}</p>
          </div>
        ))}
      </section>

      {/* Our Product Collection */}
      <section className="space-y-6">
        <div className="border-b border-[#282521]/10 pb-3">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#282521] font-normal">
            Our Product Collection
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[
            {
              title: 'Fabrics for Every Creation',
              body: 'Explore a diverse selection of fabrics suitable for different styles, occasions, and creative requirements. From everyday garment making to special-occasion outfits, we aim to bring together materials that offer versatility, quality, and beautiful finishing possibilities.',
            },
            {
              title: 'Laces & Decorative Trims',
              body: 'Discover a wide variety of laces, decorative borders, and embellishment materials designed to add character and detail to your creations. Whether you are designing a simple outfit or an intricately detailed garment, the right finishing touches are always within reach.',
            },
            {
              title: 'Lining Materials',
              body: 'We offer different types of lining fabrics to complement various garment styles and construction requirements. From lightweight linings to suitable materials for structured garments, our collection helps achieve comfort, proper fit, and a neat professional finish.',
            },
            {
              title: 'Tailoring & Garment Designing Accessories',
              body: 'Beyond fabrics, we bring together essential accessories required for stitching, garment construction, cutting, measuring, and designing. Our range includes measuring tapes, cutting tools, tailoring essentials, and various accessories that support the complete garment-making process.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-6 bg-[#F5EFE6]/70 border border-[#B89A68]/35 space-y-2.5"
            >
              <h3 className="font-serif text-xl text-[#282521]">{item.title}</h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#282521]/80">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Vision & Commitment */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 sm:p-8 bg-[#FCFAF7] border border-[#282521]/10 space-y-3 text-sm leading-relaxed text-[#282521]/80">
          <h2 className="font-serif text-2xl text-[#282521] font-normal">
            Everything You Need, Under One Roof
          </h2>
          <p>
            At U &amp; A Creations By Angel Rose, our vision is to make sourcing fabrics and
            tailoring essentials easier and more convenient. Instead of searching across multiple
            stores for different requirements, customers can explore a wide range of fabrics, laces,
            linings, and stitching accessories in one place.
          </p>
          <p>
            Whether you are a professional designer, an independent tailor, a boutique owner, a
            fashion enthusiast, or someone creating a special outfit, we aim to provide the
            materials and essentials that help bring your ideas to life.
          </p>
        </div>

        <div className="p-6 sm:p-8 bg-[#FCFAF7] border border-[#282521]/10 space-y-3 text-sm leading-relaxed text-[#282521]/80">
          <h2 className="font-serif text-2xl text-[#282521] font-normal">Our Commitment</h2>
          <p>
            We believe that every garment tells a story, and every detail contributes to its beauty.
            Our focus is on offering a thoughtfully selected product range, convenient customer
            support, and a reliable shopping experience.
          </p>
          <p>
            Based in Thrissur, Kerala, India, U &amp; A Creations By Angel Rose proudly serves
            customers through our online platform, making fabrics and garment-making essentials
            accessible to customers across India.
          </p>
          <p className="pt-1 font-serif italic text-base text-[#651728]">
            U &amp; A Creations By Angel Rose – Bringing Fabrics, Creativity &amp; Every Stitching
            Essential Together.
          </p>
        </div>
      </section>

      {/* Your Order, Their Smile Charity Section */}
      <section className="rounded-2xl bg-[#F5EFE6] border border-[#B89A68]/45 px-6 py-10 sm:px-12 sm:py-12 text-center space-y-5 shadow-[0_12px_32px_rgba(41,38,34,0.05)]">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#8A6D43] font-semibold">
          A Little Love Behind Every Order
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#651728] font-medium">
          Your Order, Their Smile <span aria-hidden="true">❤️</span>
        </h2>
        <p className="text-base sm:text-lg font-semibold text-[#8A6D43]">
          ₹10 from Every Order — Included at No Extra Cost
        </p>
        <p className="text-sm sm:text-base text-[#292622]/85 max-w-2xl mx-auto leading-relaxed">
          At {siteConfig.contact.businessName}, we believe the beauty of giving is greater than the
          joy of receiving. For every confirmed order placed through our website, we set aside{' '}
          <strong>₹10 from our side</strong> toward a dedicated Helping Fund for deserving
          individuals in need—with zero additional cost to you.
        </p>

        <div className="inline-flex flex-wrap items-center justify-center gap-6 px-6 py-4 bg-[#FCFAF7] border border-[#B89A68]/40">
          <div>
            <p className="font-serif text-2xl sm:text-3xl text-[#651728] font-medium">
              {charityOrders.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#292622]/65 mt-0.5">
              Contributing Orders
            </p>
          </div>
          <span className="w-px h-9 bg-[#B89A68]/40" aria-hidden="true" />
          <div>
            <p className="font-serif text-2xl sm:text-3xl text-[#651728] font-medium">
              ₹{charityTotal.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#292622]/65 mt-0.5">
              Charity Fund Collected
            </p>
          </div>
        </div>

        <div className="space-y-1 pt-1">
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#8A6D43]">
            {siteConfig.contact.businessName}
          </p>
          <p className="font-serif italic text-sm text-[#292622]/75">
            Shopping with a purpose. Sharing with love.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/charity"
            className="px-6 py-3 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#48101D] transition-colors"
          >
            Read Full Charity Story
          </Link>
          <Link
            to="/collections/fabrics"
            className="px-6 py-3 border border-[#282521]/25 text-[#282521] text-xs uppercase tracking-[0.18em] font-medium hover:border-[#651728] hover:text-[#651728] transition-colors"
          >
            Explore Fabrics
          </Link>
        </div>
      </section>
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

export function CharityPage() {
  usePageMeta(
    'Your Order, Their Smile — Charity Initiative',
    '₹10 from every confirmed order at U & A Creations By Angel Rose supports charity at no extra cost.'
  );
  const { liveSettings, charityStats } = useStore();
  const charityTotal =
    Number(charityStats?.totalCharityAmount ?? liveSettings?.charityTotal) || 0;
  const lastCollectedAmount =
    Number(charityStats?.lastCollectedAmount ?? liveSettings?.lastCharityCollectedAmount) || 0;

  return (
    <main className="max-w-[840px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 space-y-10">
      <div className="border-b border-[#282521]/10 pb-6 space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD9065]">
          Charity Initiative · {siteConfig.contact.businessName}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal">
          Your Order, Their Smile
        </h1>
      </div>

      {/* Featured Initiative Card */}
      <div className="rounded-2xl bg-[#F5EFE6] border border-[#B89A68]/45 px-6 py-10 sm:px-12 sm:py-12 text-center space-y-5 shadow-[0_12px_32px_rgba(41,38,34,0.05)]">
        <h2 className="font-serif text-3xl sm:text-4xl text-[#651728] font-medium">
          Your Order, Their Smile <span aria-hidden="true">❤️</span>
        </h2>
        <p className="text-lg sm:text-xl font-semibold text-[#8A6D43] tracking-wide">
          ₹10 from Every Order
        </p>
        <p className="text-sm sm:text-base text-[#292622]/85 max-w-md mx-auto leading-relaxed">
          A small contribution from us, made in your name, to make someone&apos;s life a little better.
        </p>

        <div className="w-24 h-px bg-[#B89A68]/50 mx-auto my-2" />

        <div className="space-y-1">
          <p className="text-sm sm:text-base font-semibold text-[#8A6D43]">
            U &amp; A Creations By Angel Rose
          </p>
          <p className="text-xs sm:text-sm italic text-[#292622]/70">
            Shopping with a purpose. Sharing with love.
          </p>
        </div>

        <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.16em] font-medium">
            Total Charity Fund Collected: ₹{charityTotal.toLocaleString('en-IN')}
          </span>
          {lastCollectedAmount > 0 && (
            <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#651728]/35 bg-[#FCFAF7] text-[#651728] text-xs uppercase tracking-[0.16em] font-medium">
              Last Time Collected: ₹{lastCollectedAmount.toLocaleString('en-IN')}
            </span>
          )}
        </div>
      </div>

      {/* Full Initiative Story */}
      <article className="bg-[#FCFAF7] border border-[#282521]/10 px-6 py-8 sm:px-10 sm:py-10 space-y-5 text-sm sm:text-[15px] leading-relaxed text-[#282521]/85">
        <div className="space-y-1.5 border-b border-[#282521]/10 pb-5">
          <h3 className="font-serif text-2xl sm:text-3xl text-[#282521] font-normal">
            <span aria-hidden="true">❤️</span> A LITTLE LOVE BEHIND EVERY ORDER
          </h3>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#8A6D43]">
            U &amp; A Creations By Angel Rose
          </p>
          <p className="font-serif italic text-lg sm:text-xl text-[#651728] pt-1">
            Every Purchase Can Make a Difference!
          </p>
        </div>

        <p>
          At U &amp; A Creations By Angel Rose, we believe that the beauty of giving is greater than
          the joy of receiving. We believe that even a small contribution can bring hope, happiness,
          and a smile to someone&apos;s life.
        </p>
        <p>
          With this thought, we are happy to introduce our small initiative towards giving back to
          society.
        </p>
        <p>
          For every order placed through our website, we will set aside <strong>₹10</strong> from our
          side as a contribution towards a dedicated Helping Fund.
        </p>
        <p>
          This fund will be used to support deserving individuals and people in need. The
          accumulated amount will be contributed to those who genuinely need a helping hand, at an
          appropriate time or whenever a genuine need arises.
        </p>

        <div className="pt-2 space-y-4">
          <p className="font-serif text-lg text-[#282521]">
            And here&apos;s something important we want you to know:
          </p>
          <p>
            We do not collect any additional money or donations from our customers. Every{' '}
            <strong>₹10</strong> contribution comes entirely from us. It is our little way of giving
            back, and every contribution will be made in the name of our valued customers.
          </p>
          <p>
            This initiative is not about publicity, promotion, or personal recognition. It is simply
            about spreading kindness and making our customers&apos; purchases meaningful beyond
            business.
          </p>
          <p>
            You may be making a purchase for yourself, but unknowingly, you are also becoming part
            of a small act of kindness that could brighten someone else&apos;s life.
          </p>
        </div>

        <div className="py-4 my-2 border-y border-[#B89A68]/35 text-center">
          <p className="font-serif text-lg sm:text-xl text-[#651728]">
            One Order. ₹10. One Small Step Towards a Better Tomorrow.
          </p>
        </div>

        <p>
          Thank you for choosing U &amp; A Creations By Angel Rose and for being a part of this
          beautiful journey of kindness.
        </p>

        <div className="pt-2 space-y-0.5 text-[#282521]">
          <p className="italic">With Love &amp; Gratitude,</p>
          <p className="font-semibold text-[#8A6D43]">
            U &amp; A Creations By Angel Rose <span aria-hidden="true">❤️</span>
          </p>
        </div>
      </article>
    </main>
  );
}
