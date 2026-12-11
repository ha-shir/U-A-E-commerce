import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import { StoreProvider, useStore } from './context/StoreContext';
import Header from './layouts/Header';
import Footer from './layouts/Footer';
import BagDrawer from './components/drawers/BagDrawer';
import WishlistDrawer from './components/drawers/WishlistDrawer';
import SearchOverlay from './components/drawers/SearchOverlay';
import QuickViewModal from './components/drawers/QuickViewModal';
import AccountModal from './components/drawers/AccountModal';
import HomePage from './pages/HomePage';
import CollectionPage from './pages/CollectionPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import AccountPage from './pages/AccountPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { AboutPage, ContactPage, PolicyPage, NotFoundPage, CharityPage } from './pages/EditorialPages';
import { termsIntro, termsSections, termsOutro } from './data/termsOfServiceData';

const AdminApp = lazy(() => import('./admin/App'));

function SmoothScrollManager() {
  const { pathname } = useLocation();
  const lenisRef = useRef(null);
  const { isBagOpen, isWishlistOpen, isSearchOpen, isAccountOpen, quickViewProduct } = useStore();
  const anyOverlayOpen = Boolean(
    isBagOpen || isWishlistOpen || isSearchOpen || isAccountOpen || quickViewProduct
  );

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      autoRaf: true,
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (anyOverlayOpen) lenis.stop();
    else lenis.start();
  }, [anyOverlayOpen]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname]);

  return null;
}

const shippingIntro = [
  'At U & A Creations By Angel Rose, we are committed to delivering your orders safely and as promptly as possible. We take care to pack your fabric orders securely to ensure they reach you in good condition.',
  'Please read our Shipping Policy to understand our shipping locations, processing times, delivery estimates, and other related information.',
];

const shippingSections = [
  {
    heading: '1. Shipping Locations',
    body: 'We currently provide shipping services to the following locations:',
    bullets: [
      'Domestic Shipping: Across India.',
      'International Shipping: For international shipping enquiries, please contact us at our official business contact email for further assistance.',
    ],
  },
  {
    heading: '2. Shipping Charges',
    bullets: [
      'Shipping charges are applicable to all orders.',
      'We do not provide free shipping on all orders.',
      'Shipping charges may vary depending on the delivery location, order weight, package size, and courier service.',
      'The applicable shipping charges will be communicated or displayed at checkout before the order is confirmed.',
    ],
  },
  {
    heading: '3. Order Processing Time',
    body: 'Orders are generally processed within 2–3 business days after successful order confirmation and payment.',
    note: 'Processing time may be longer during sales, festive seasons, holidays, or periods of high order volume. Please note that order processing time is separate from the actual shipping and delivery time.',
  },
  {
    heading: '4. Estimated Delivery Time',
    body: 'Our estimated delivery timelines are:',
    bullets: [
      'Domestic Shipping (India): 10–12 working days after dispatch.',
    ],
    note: 'Please note that delivery timelines are estimates and may vary depending on the delivery location, courier partner, weather conditions, public holidays, and other unforeseen circumstances.',
  },
  {
    heading: '5. Order Tracking',
    body: 'Once your order has been dispatched, tracking details will be shared through the available communication channel, such as WhatsApp, SMS, or email.',
    note: 'Please allow 24–48 hours for tracking information to become active or update.',
  },
  {
    heading: '6. Shipping Delays',
    body: 'Although we make every effort to deliver orders within the estimated timeframe, delays may occur due to circumstances beyond our control, including:',
    bullets: [
      'Courier partner delays.',
      'Weather conditions or natural disasters.',
      'Public holidays or transportation disruptions.',
      'Incorrect or incomplete delivery addresses.',
      'Other unforeseen circumstances.',
    ],
    note: 'If your order is significantly delayed, please contact us at our official business contact email. We will do our best to assist you.',
  },
  {
    heading: '7. Customs, Duties and Taxes',
    body: 'For international orders, the customer is responsible for any applicable customs duties, import taxes, or additional charges imposed by the destination country.',
    note: 'These charges are not included in the product price or shipping charges unless explicitly stated.',
  },
  {
    heading: '8. Shipping Address',
    body: 'Customers are responsible for providing accurate and complete shipping details while placing an order. U & A Creations By Angel Rose will not be responsible for delivery delays, failed deliveries, or misdeliveries resulting from incorrect or incomplete addresses provided by customers.',
    note: 'If you need to change your shipping address after placing an order, please contact us as soon as possible. Address changes may not be possible once the order has been dispatched.',
  },
  {
    heading: '9. Lost or Stolen Packages',
    body: 'If your package is marked as delivered but you have not received it, please contact us so that we can help you coordinate with the courier partner.',
    note: 'We will make reasonable efforts to assist in resolving such issues.',
  },
  {
    heading: '10. Damaged or Incorrect Items',
    body: 'If you receive damaged, defective, or incorrect products, please contact us within 48 hours of receiving your order. Customers must provide:',
    bullets: [
      'A complete unboxing video from the beginning of opening the package.',
      'Clear photographs of the received product.',
      'Photographs of the packaging and shipping label.',
    ],
    note: 'All complaints will be reviewed in accordance with our Return and Refund Policy.',
  },
  {
    heading: '11. Contact Information',
    body: 'For any questions or concerns regarding shipping and delivery, please contact us:',
    bullets: [
      'Business Name: U & A Creations By Angel Rose',
      'Business Location: Thrissur, Kerala, India',
      'Email: ua.creations01@gmail.com',
      'Instagram: @u_a_creations_by_angel_rose',
      'Whatsapp: +91 9544233917 (Mon - Sat 10 AM to 6 PM)',
    ],
  },
];

const returnIntro = [
  "At U & A Creations By Angel Rose, we are committed to providing high-quality, handpicked women's material fabrics and ensuring a pleasant shopping experience for our customers. Every product is carefully checked before packing and dispatch. However, if you receive a damaged or incorrect product, we are here to help.",
  'Please read our Return, Refund and Replacement Policy carefully before placing your order.',
];

const returnSections = [
  {
    heading: '1. Return Policy',
    body: 'We currently do not accept returns for products purchased from U & A Creations By Angel Rose. We request our customers to carefully check the product details, fabric description, colour, measurements and other specifications before confirming their orders. Please note:',
    bullets: [
      'Returns are not accepted for change of mind.',
      'Returns are not accepted due to colour preferences or selection mistakes made by customers.',
      'Slight colour variations may occur due to lighting, photography and screen settings.',
      'Once fabric is cut, altered or used, it cannot be returned.',
    ],
  },
  {
    heading: '2. Replacement Policy',
    body: 'We offer replacement only in the following situations:',
    bullets: [
      'The product received is damaged.',
      'The product received is different from the product ordered.',
      'The product has a manufacturing defect.',
    ],
    note: 'Important: Since all products undergo a quality check before dispatch, customers must provide a continuous, uninterrupted unboxing video starting from the opening of the sealed parcel to the complete inspection of the product. Without a proper unboxing video, replacement requests may not be accepted.',
  },
  {
    heading: '3. How to Report a Damaged or Incorrect Product',
    body: 'If you receive a damaged or incorrect product, please follow these steps:',
    ordered: [
      'Report the Issue: Contact us within 48 hours of receiving your order.',
      'Provide Details: Share your order ID, a brief description of the issue and clear photos of the product.',
      'Submit Unboxing Video: Share the complete, uninterrupted parcel-opening video.',
      'Verification: Our team will review the submitted details and evidence.',
      'Replacement Approval: Once the issue is verified and approved, we will arrange a replacement, subject to product availability.',
    ],
  },
  {
    heading: '4. Non-Eligible Products',
    body: 'Replacement or return requests will not be accepted in the following cases:',
    bullets: [
      'Products damaged due to improper handling or misuse by the customer.',
      'Fabrics that have been washed, stitched, cut, altered or used.',
      'Products damaged after delivery.',
      'Claims reported after 48 hours of delivery.',
      'Minor colour variations due to lighting or screen resolution.',
      'Orders placed with incorrect colour, fabric or quantity selections by the customer.',
    ],
  },
  {
    heading: '5. Refund Policy',
    paragraphs: [
      'As we do not offer returns for general purchases, refunds are not provided for change-of-mind requests or customer selection errors. However, if an approved damaged or incorrect product cannot be replaced due to product unavailability, we will discuss an appropriate resolution with the customer, which may include a refund.',
      'Approved refunds will be processed to the original payment method, wherever applicable.',
    ],
  },
  {
    heading: '6. Exchange Policy',
    body: 'We currently do not offer exchanges for changes in colour, fabric type or personal preferences. Customers are requested to carefully review the product details and confirm their selection before placing an order.',
  },
  {
    heading: '7. Shipping Charges',
    bullets: [
      'Shipping charges are non-refundable, except where a refund is required for an approved order issue.',
      'Customers are responsible for return shipping costs unless the return or replacement is due to an error on our part.',
      'For approved damaged or incorrect product claims, we will provide appropriate instructions regarding return shipping.',
    ],
  },
  {
    heading: '8. Order Cancellation',
    paragraphs: [
      "Order Cancellation requests must be made before the fabric cutting process begins. Once the fabric has been cut according to the customer's order or requested measurements, cancellation requests will not be accepted.",
      'Please ensure that all fabric details, colour selections and quantities are confirmed before placing your order.',
    ],
  },
  {
    heading: '9. Contact Information',
    body: 'For any questions, complaints or assistance regarding your order, please contact us:',
    bullets: [
      'Business Name: U & A Creations By Angel Rose',
      'Business Location: Thrissur, Kerala, India',
      'Email: ua.creations01@gmail.com',
      'Instagram: @u_a_creations_by_angel_rose',
      'Whatsapp: +91 9544233917 (Mon - Sat 10 AM to 6 PM)',
    ],
  },
];

const returnOutro = [
  'We truly appreciate your trust and support. Thank you for choosing U & A Creations By Angel Rose. ❤️',
  'Happy Shopping!',
];

const privacyIntro = [
  "At U & A Creations By Angel Rose, we value your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, store and protect your information when you visit our online store, contact us through social media, place an order or purchase our women's dress materials and fabrics.",
  'By interacting with our business or placing an order, you agree to the practices described in this Privacy Policy.',
];

const privacySections = [
  {
    heading: '1. Information We Collect',
    body: 'We may collect the following information when you place an order or communicate with us:',
    subgroups: [
      {
        title: 'Personal Information:',
        bullets: [
          'Full name',
          'Mobile number and WhatsApp number',
          'Email address',
          'Shipping and delivery address',
          'Billing details, where applicable',
          'Order details and purchase history',
        ],
      },
      {
        title: 'Payment Information:',
        bullets: [
          'Payment method and transaction details.',
          'Payment confirmation and transaction reference numbers.',
        ],
        note: 'We do not store your complete debit card, credit card or banking passwords.',
      },
      {
        title: 'Additional Information:',
        bullets: [
          'Product preferences and fabric selections.',
          'Messages, enquiries and communications through Instagram, WhatsApp or other platforms.',
        ],
      },
    ],
  },
  {
    heading: '2. How We Use Your Information',
    body: 'We collect and use your information for the following purposes:',
    bullets: [
      'To process and confirm your orders.',
      'To arrange fabric cutting, packing and shipping.',
      'To coordinate delivery with courier and logistics partners.',
      'To communicate order updates, payment confirmations and delivery information.',
      'To respond to customer enquiries and provide support.',
      'To handle complaints and resolve order-related issues.',
      'To inform customers about new collections, products, offers and promotions, where permitted.',
      'To prevent fraudulent transactions and maintain business security.',
    ],
  },
  {
    heading: '3. How We Share Your Information',
    body: 'We respect your privacy and do not sell, rent or trade your personal information to third parties. However, we may share necessary information with trusted service providers to complete your orders and operate our business, including:',
    bullets: [
      'Courier and Delivery Partners: To deliver your orders to the correct address.',
      'Payment Service Providers: To process and verify payments.',
      'Technology and Social Media Platforms: Such as Instagram and WhatsApp, through which we communicate with customers and receive orders.',
      'Legal Authorities: When disclosure is required by applicable laws or legal proceedings.',
    ],
    paragraphs: ['We only share information necessary for these purposes.'],
  },
  {
    heading: '4. Cookies and Tracking Technologies',
    paragraphs: [
      'If you visit our website or an online shopping platform, cookies and similar technologies may be used to improve your browsing experience, remember preferences and understand website traffic.',
      'You can manage cookies through your browser settings. Disabling certain cookies may affect some website features.',
    ],
  },
  {
    heading: '5. Data Security',
    paragraphs: [
      'We take reasonable measures to protect your personal information against unauthorized access, misuse, alteration or disclosure. Customer information is handled responsibly and accessed only when necessary for business operations, order processing and customer support.',
      'However, no electronic storage or internet transmission method can guarantee complete security.',
    ],
  },
  {
    heading: '6. Your Privacy Rights',
    body: 'You have the right to:',
    bullets: [
      'Access: Request information about the personal data we hold about you.',
      'Correction: Request correction of inaccurate or incomplete information.',
      'Deletion: Request deletion of your personal information, subject to applicable legal and business record-retention requirements.',
      'Marketing Preferences: Request that we stop sending promotional messages.',
    ],
    paragraphs: ['To exercise these rights, please contact us using the contact details provided below.'],
  },
  {
    heading: '7. Data Retention',
    paragraphs: [
      'We retain customer information only for as long as necessary to fulfil orders, provide customer support, maintain business records and comply with applicable legal requirements.',
      'When personal information is no longer required, we take reasonable steps to securely delete or dispose of it.',
    ],
  },
  {
    heading: '8. Third-Party Links and Platforms',
    paragraphs: [
      'Our business may use third-party platforms such as Instagram, WhatsApp, payment gateways and courier services.',
      'These platforms have their own privacy policies and terms of service. We are not responsible for their independent privacy practices.',
      'We encourage customers to review the privacy policies of these platforms before sharing personal information.',
    ],
  },
  {
    heading: "9. Children's Privacy",
    paragraphs: [
      'Our products and services are intended for general customers and are not specifically directed towards children.',
      'We do not knowingly collect personal information from children without appropriate parental or guardian involvement.',
      'If we become aware that personal information has been collected from a child without appropriate consent, we will take reasonable steps to address the matter.',
    ],
  },
  {
    heading: '10. International Customers',
    body: 'If you access our services from outside India, your personal information may be processed or stored in India or other locations where our service providers operate, subject to applicable data protection laws.',
  },
  {
    heading: '11. Changes to This Privacy Policy',
    paragraphs: [
      'U & A Creations By Angel Rose reserves the right to update or modify this Privacy Policy whenever necessary to reflect changes in our business practices, services or applicable legal requirements.',
      'Any updates will be published on our website or relevant online platform. Customers are encouraged to review this page periodically.',
    ],
  },
  {
    heading: '12. Contact Information',
    body: 'If you have any questions, concerns or requests regarding this Privacy Policy or the handling of your personal information, please contact us:',
    bullets: [
      'Business Name: U & A Creations By Angel Rose',
      'Business Location: Thrissur, Kerala, India',
      'Email: ua.creations01@gmail.com',
      'Instagram: @u_a_creations_by_angel_rose',
      'Whatsapp: +91 9544233917 (Mon - Sat 10 AM to 6 PM)',
    ],
  },
];

const privacyOutro = [
  'We appreciate your trust in U & A Creations By Angel Rose. Your privacy and confidence are important to us.',
];

function StorefrontShell() {
  return (
    <>
      <SmoothScrollManager />
      <div className="min-h-screen flex flex-col bg-[#FCFAF7] text-[#292622]">
        <Header />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/collections/:category" element={<CollectionPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/charity" element={<CharityPage />} />
            <Route
              path="/shipping-policy"
              element={
                <PolicyPage
                  title="Shipping Policy"
                  intro={shippingIntro}
                  sections={shippingSections}
                />
              }
            />
            <Route
              path="/return-policy"
              element={
                <PolicyPage
                  title="Refund, Return & Replacement Policy"
                  intro={returnIntro}
                  sections={returnSections}
                  outro={returnOutro}
                />
              }
            />
            <Route
              path="/privacy-policy"
              element={
                <PolicyPage
                  title="Privacy Policy"
                  intro={privacyIntro}
                  sections={privacySections}
                  outro={privacyOutro}
                />
              }
            />
            <Route
              path="/terms-of-service"
              element={
                <PolicyPage
                  title="Terms of Service"
                  intro={termsIntro}
                  sections={termsSections}
                  outro={termsOutro}
                />
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
        <Footer />
        <BagDrawer />
        <WishlistDrawer />
        <SearchOverlay />
        <QuickViewModal />
        <AccountModal />
      </div>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/admin/*"
              element={
                <Suspense
                  fallback={
                    <div className="min-h-screen flex items-center justify-center bg-[#F7F6F3] text-xs uppercase tracking-[0.2em] text-[#282521]">
                      Loading Atelier Console...
                    </div>
                  }
                >
                  <AdminApp />
                </Suspense>
              }
            />
            <Route path="/*" element={<StorefrontShell />} />
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </MotionConfig>
  );
}
