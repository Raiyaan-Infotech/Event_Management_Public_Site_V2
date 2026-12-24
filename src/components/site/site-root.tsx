'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { addCollection, type IconifyJSON } from '@iconify/react';
import type { SiteBundle } from '@/lib/site';
import {
  parseThemeColors,
  parseHeaderSettings,
  buildPhone,
  buildSocialLinks,
  buildNavItems,
  buildHero,
  buildSliderMeta,
  buildSlides,
  buildGalleryCategories,
  buildGalleryItems,
  buildTestimonials,
  buildLogos,
  buildFooter,
  buildContact,
  buildLegalPages,
  findPageForViewKey,
  viewKeyFromHref,
  type AnyRecord,
} from './sections/preview-shared';
import { HeaderSection } from './sections/header-section';
import { HeroSection, PageHeroSection } from './sections/hero-section';
import { SliderSection } from './sections/slider-section';
import { GallerySection } from './sections/gallery-section';
import { TestimonialsSection } from './sections/testimonials-section';
import { LogoWallSection } from './sections/logo-wall-section';
import { ContactSection } from './sections/contact-section';
import { FooterSection } from './sections/footer-section';
import { FeaturesSection } from './sections/features-section';
import { TemplatesSection, TemplateGridGallerySection } from './sections/templates-section';
import { HowItWorksSection } from './sections/how-it-works-section';
import { PricingSection } from './sections/pricing-section';
import { FaqsSection } from './sections/faqs-section';
import { HighlightsSection } from './sections/highlights-section';
import {
  LoginDemoSection,
  SignInDemoSection,
  ContactSignupDemoSection,
  SignupDemoSection,
  ChatSignupDemoSection,
  DynamicLoginDemoSection,
} from './sections/login-demo-section';
import { LoginSection } from './sections/login-section';
import { SignupSection } from './sections/signup-section';
import { ForgotPasswordSection } from './sections/forgot-password-section';
import { DeleteAccountSection } from './sections/delete-account-section';
import { WebsiteLanguageProvider, useWebsiteLanguage } from './website-language-provider';

function SiteRootInner({ bundle, initialPage = 'home' }: { bundle: SiteBundle; initialPage?: string }) {
  const router = useRouter();

  // ── Navigation ──────────────────────────────────────────────────────────────
  // The admin preview swapped pages with local state because it lives inside a
  // dialog. A public site needs real URLs — for sharing, for the back button
  // and for anything to be indexable — so each page is a route and navigation
  // pushes to it. `initialPage` is whatever route rendered this.
  const activeKey = viewKeyFromHref(initialPage);
  const handleNavigate = React.useCallback((href: string) => {
    router.push(href.startsWith('/') ? href : `/${href}`);
  }, [router]);

  // ── Data ────────────────────────────────────────────────────────────────────
  // One server request replaced 22 client ones. Names are kept identical to the
  // hooks they replaced so the mapping code below is unchanged.
  const basicInfoRaw = bundle.basic_information || {};
  const heroRaw = bundle.hero_sections?.[activeKey] || bundle.hero_sections?.home || {};
  const footerRaw = bundle.footer || {};
  const themeRaw = bundle.theme_settings || {};
  const contactRaw = bundle.contact_settings || {};
  const socialLinksRaw = bundle.social_links || [];
  const pagesRaw = bundle.pages || [];
  const menuItemsRaw = bundle.menu_items || [];
  const uiBlocksRaw = bundle.ui_blocks || [];
  const slidersRaw = bundle.sliders || [];
  const sliderItemsRaw = bundle.slider_items || [];
  const galleryCatsRaw = bundle.gallery_categories || [];
  const galleryItemsRaw = bundle.gallery_items || [];
  const testimonialsRaw = bundle.testimonials || [];
  const clientsRaw = bundle.clients || [];
  const sponsorsRaw = bundle.sponsors || [];
  const contactCatsRaw = bundle.contact_categories || [];
  const featuresRaw = bundle.features || [];
  const howItWorksRaw = bundle.how_it_works || [];
  const pricingPlansRaw = bundle.pricing_plans || [];
  const faqsRaw = bundle.faqs || [];
  const videoTutorialsRaw = bundle.video_tutorials || [];
  const templatesRaw = bundle.templates || [];

  /** Hero for a page, falling back to the base row when it has no override. */
  const heroFor = (pageSlug: string) =>
    bundle.hero_sections?.[pageSlug] || bundle.hero_sections?.home;

  /** Highlights blocks are addressed by (page_slug, instance). */
  const highlightsFor = (pageSlug: string, instance: number) =>
    (bundle.highlights || []).find(
      (row) => String(row.page_slug) === pageSlug && Number(row.instance) === instance
    );


  // ── Content translations ────────────────────────────────────────────────────
  // Admin-entered text is overlaid onto the raw records BEFORE the build*
  // helpers run, so every section component below stays language-agnostic.
  // On the default language `translator` is a pass-through and the records are
  // returned untouched. Section names must match FIELD_CATALOG in the backend's
  // websiteBuilderTranslation.service.js.
  const { t, translator, direction, isLoadingBundle } = useWebsiteLanguage();

  // ── Font Family Hook ───────────────────────────────────────────────────────
  const fontFamily = String((themeRaw as AnyRecord)?.font_family || (themeRaw as AnyRecord)?.font || (basicInfoRaw as AnyRecord)?.font_family || 'Inter');

  React.useEffect(() => {
    if (typeof document === 'undefined' || !fontFamily) return;
    const fontName = fontFamily.trim();
    const fontSlug = fontName.replace(/\s+/g, '+');
    const href = `https://fonts.googleapis.com/css2?family=${fontSlug}:wght@400;500;600;700&display=swap`;
    let link = document.querySelector(`link[data-preview-font="${fontSlug}"]`) as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.setAttribute('data-preview-font', fontSlug);
      link.href = href;
      document.head.appendChild(link);
    } else {
      link.href = href;
    }
  }, [fontFamily]);

  // ── Build derived data ──────────────────────────────────────────────────────
  const basicInfo = translator.one('basic-information', basicInfoRaw as AnyRecord);
  const theme = parseThemeColors(themeRaw as AnyRecord);
  const header = parseHeaderSettings(basicInfo);
  const phone = buildPhone(header);
  // Parse social_links_json safely (whether array or JSON string)
  let jsonLinks: AnyRecord[] = [];
  if (basicInfo.social_links_json) {
    try {
      jsonLinks = typeof basicInfo.social_links_json === 'string'
        ? JSON.parse(basicInfo.social_links_json)
        : (basicInfo.social_links_json as AnyRecord[]);
    } catch {
      jsonLinks = [];
    }
  }

  const tableLinks = (socialLinksRaw as AnyRecord[]) || [];
  const socialLinksSource: AnyRecord[] = jsonLinks.length > 0 ? jsonLinks : tableLinks;
  // Only the DB-backed table rows carry ids the scan registers; the
  // social_links_json fallback has none, so translation is a no-op there.
  const socialLinks = buildSocialLinks(translator.many('social-links', socialLinksSource));

  // Page titles feed the nav, the footer link lists and the legal pages, so
  // they're translated once here and reused.
  const pages = translator.many('pages', pagesRaw as AnyRecord[]);

  const navItems = buildNavItems(translator.many('nav-menu', menuItemsRaw as AnyRecord[]), pages);
  const hero = buildHero(translator.one('hero-section', heroRaw as AnyRecord, activeKey), theme);
  const sliderMeta = buildSliderMeta(slidersRaw as AnyRecord[]);
  const slides = buildSlides(translator.many('sliders', sliderItemsRaw as AnyRecord[]), sliderMeta);
  const galleryCategories = buildGalleryCategories(translator.many('gallery-categories', galleryCatsRaw as AnyRecord[]));
  const galleryItems = buildGalleryItems(translator.many('gallery', galleryItemsRaw as AnyRecord[]));
  const testimonials = buildTestimonials(translator.many('testimonials', testimonialsRaw as AnyRecord[]));
  const clients = buildLogos(translator.many('clients', clientsRaw as AnyRecord[]));
  const sponsors = buildLogos(translator.many('sponsors', sponsorsRaw as AnyRecord[]));
  const footer = buildFooter(translator.one('footer', footerRaw as AnyRecord), pages, basicInfo as AnyRecord);
  const contact = buildContact(
    translator.one('contact-settings', contactRaw as AnyRecord),
    translator.many('contact-categories', contactCatsRaw as AnyRecord[]),
    socialLinks,
    basicInfo
  );
  const legalPages = buildLegalPages(pages);
  const companyName = String(basicInfo.company_name || 'Company');
  const companyLogo = String(
    basicInfo.logo_url || 
    basicInfo.company_logo || 
    basicInfo.logo || 
    (footerRaw as AnyRecord)?.logo_url || 
    (footerRaw as AnyRecord)?.company_logo || 
    (footerRaw as AnyRecord)?.logo || 
    ''
  );
  const email = String(basicInfo.email || '').toLowerCase();

function extractList(raw: unknown): AnyRecord[] {
  if (Array.isArray(raw)) return raw as AnyRecord[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as any).data)) {
    return (raw as any).data as AnyRecord[];
  }
  return [];
}

  // Features mapping
  const features = translator.many('features', extractList(featuresRaw)).map((f) => {
    let bulletPoints: unknown[] = [];
    if (f.bullet_points_json) {
      try {
        bulletPoints = typeof f.bullet_points_json === 'string' ? JSON.parse(f.bullet_points_json) : (f.bullet_points_json as unknown[]);
      } catch {
        bulletPoints = [];
      }
    }

    const safeBullets = (Array.isArray(bulletPoints) ? bulletPoints : [])
      .map((b) => (typeof b === 'object' && b !== null ? String((b as any).label || (b as any).title || (b as any).name || '') : String(b ?? '')))
      .filter(Boolean);

    return {
      id: Number(f.id),
      title: String(f.title || ''),
      description: String(f.short_description || f.description || ''),
      iconKey: String(f.icon || f.icon_key || ''),
      customIconUrl: f.custom_icon_url ? String(f.custom_icon_url) : undefined,
      bulletPoints: safeBullets,
      isActive: f.is_active !== undefined && f.is_active !== null ? (Number(f.is_active) === 1 || Boolean(f.is_active)) : (f.status ? f.status === 'Active' : true),
    };
  });

  // How it works mapping
  const howItWorksSteps = translator.many('how-it-works', extractList(howItWorksRaw)).map((s) => ({
    id: Number(s.id),
    stepNumber: Number(s.step_number || s.sort_order || 1),
    title: String(s.title || ''),
    description: String(s.description || ''),
    iconKey: String(s.icon || s.icon_key || ''),
    imageUrl: s.illustration_url || s.image_url || s.photo_url || s.thumbnail_url ? String(s.illustration_url || s.image_url || s.photo_url || s.thumbnail_url) : undefined,
    badgeTitle: s.highlight_title || s.badge_title || s.badge_text ? String(s.highlight_title || s.badge_title || s.badge_text) : undefined,
    badgeSub: s.highlight_subtext || s.badge_sub || s.badge_subtitle ? String(s.highlight_subtext || s.badge_sub || s.badge_subtitle) : undefined,
  }));

  // Pricing mapping
  const pricingPlans = translator.many('pricing-plans', extractList(pricingPlansRaw)).map((p) => {
    let rawFeatures: unknown[] = [];
    if (p.features_json) {
      try {
        rawFeatures = typeof p.features_json === 'string' ? JSON.parse(p.features_json) : (p.features_json as unknown[]);
      } catch {
        rawFeatures = [];
      }
    }

    const bulletPoints = (Array.isArray(rawFeatures) ? rawFeatures : [])
      .map((item) => {
        if (typeof item === 'string') return { label: item, included: true };
        if (item && typeof item === 'object') {
          return {
            label: String((item as any).label || (item as any).name || (item as any).title || ''),
            included: (item as any).included !== undefined ? Boolean((item as any).included) : true,
          };
        }
        return null;
      })
      .filter((item): item is { label: string; included: boolean } => item !== null && item.label.length > 0);

    return {
      id: Number(p.id),
      planName: String(p.plan_name || ''),
      subtitle: String(p.subtitle || ''),
      targetType: p.target_type ? String(p.target_type) : undefined,
      currencySymbol: String(p.currency || '₹'),
      priceMonthly: Number(p.price_monthly || 0),
      priceYearly: Number(p.price_yearly || 0),
      periodLabel: String(p.period_label || 'per event'),
      badgeText: p.badge_text ? String(p.badge_text) : undefined,
      badgeStyle: p.badge_style ? String(p.badge_style) : undefined,
      isPopular: Boolean(p.is_popular),
      bulletPoints,
    };
  });

  // FAQs mapping
  const faqs = translator.many('faqs', extractList(faqsRaw)).map((fq) => ({
    id: Number(fq.id),
    question: String(fq.question || ''),
    answer: String(fq.answer || ''),
  }));

  // Video Tutorials mapping
  const videoTutorials = translator.many('video-tutorials', extractList(videoTutorialsRaw)).map((v) => {
    const durSec = Number(v.duration_seconds || 0);
    return {
      id: Number(v.id),
      title: String(v.title || ''),
      description: String(v.short_description || v.description || ''),
      videoUrl: String(v.video_url || '#'),
      thumbnailUrl: String(v.thumbnail_url || ''),
      duration: String(durSec ? `${Math.floor(durSec / 60)} min` : v.duration || ''),
    };
  });

  // Templates mapping (sorted by sort_order / id ASC)
  const templates = translator.many('templates', extractList(templatesRaw))
    .sort((a, b) => (Number(a.sort_order ?? a.id) - Number(b.sort_order ?? b.id)))
    .map((t) => ({
      id: Number(t.id),
      title: String(t.template_name || t.name || t.title || ''),
      // `category_name` is joined onto the template row, so it is not a
      // translatable field of the `templates` section. The filter pills read it,
      // so resolve it against the category's own translation by id. Falls back
      // to the English join when the row has no category_id or no translation.
      categoryName: (() => {
        const raw = String(t.category_name || t.category || '');
        const catId = Number((t as AnyRecord).category_id);
        return catId ? translator.field('template-categories', catId, 'name', raw) : raw;
      })(),
      templateType: String(t.template_type || 'Invitation'),
      primaryColor: String(t.primary_color || '#4F46E5'),
      thumbnailUrl: String(t.thumbnail_url || ''),
      isPopular: Boolean(t.is_popular),
      isActive: t.is_active !== undefined && t.is_active !== null ? (Number(t.is_active) === 1 || Boolean(t.is_active)) : (t.status ? t.status === 'Active' : true),
    }));

  // ── Render Page Sections ──────────────────────────────────────────────────
  const pageContents: Record<string, React.ReactNode> = {
    home: (
      <>
        <PageHeroSection pageSlug="home" heroRaw={heroFor("home")} theme={theme} onNavigate={handleNavigate} />
        <HighlightsSection pageSlug="home" instance={1} data={highlightsFor("home", 1)} theme={theme} variant="outline" />
        <TemplatesSection templates={templates} theme={theme} />
        <HighlightsSection pageSlug="home" instance={2} data={highlightsFor("home", 2)} theme={theme} variant="filled" />
        <TestimonialsSection testimonials={testimonials} theme={theme} />
        <DynamicLoginDemoSection pageSlug="home" theme={theme} companyName={companyName} />
      </>
    ),
    features: (
      <>
        <PageHeroSection pageSlug="features" heroRaw={heroFor("features")} theme={theme} onNavigate={handleNavigate} />
        <FeaturesSection features={features} theme={theme} />
        <DynamicLoginDemoSection pageSlug="features" theme={theme} companyName={companyName} />
        <HighlightsSection pageSlug="features" instance={1} data={highlightsFor("features", 1)} theme={theme} variant="filled" />
        <SignInDemoSection theme={theme} companyName={companyName} />
      </>
    ),
    template: (
      <>
        <PageHeroSection pageSlug="template" heroRaw={heroFor("template")} theme={theme} onNavigate={handleNavigate} />
        <TemplateGridGallerySection templates={templates} theme={theme} />
        <DynamicLoginDemoSection pageSlug="template" theme={theme} companyName={companyName} />
        <HighlightsSection pageSlug="template" instance={1} data={highlightsFor("template", 1)} theme={theme} variant="filled" />
      </>
    ),
    templates: (
      <>
        <PageHeroSection pageSlug="template" heroRaw={heroFor("template")} theme={theme} onNavigate={handleNavigate} />
        <TemplateGridGallerySection templates={templates} theme={theme} />
        <DynamicLoginDemoSection pageSlug="template" theme={theme} companyName={companyName} />
        <HighlightsSection pageSlug="template" instance={1} data={highlightsFor("template", 1)} theme={theme} variant="filled" />
      </>
    ),
    pricing: (
      <>
        <PageHeroSection pageSlug="pricing" heroRaw={heroFor("pricing")} theme={theme} onNavigate={handleNavigate} />
        <PricingSection plans={pricingPlans} theme={theme} matrixFeatures={bundle.pricing_matrix_features} />
        <HighlightsSection pageSlug="pricing" instance={1} data={highlightsFor("pricing", 1)} theme={theme} variant="filled" />
        <DynamicLoginDemoSection pageSlug="pricing" theme={theme} companyName={companyName} />
      </>
    ),
    'pricing-plans': (
      <>
        <PageHeroSection pageSlug="pricing" heroRaw={heroFor("pricing")} theme={theme} onNavigate={handleNavigate} />
        <PricingSection plans={pricingPlans} theme={theme} matrixFeatures={bundle.pricing_matrix_features} />
        <HighlightsSection pageSlug="pricing" instance={1} data={highlightsFor("pricing", 1)} theme={theme} variant="filled" />
        <DynamicLoginDemoSection pageSlug="pricing" theme={theme} companyName={companyName} />
      </>
    ),
    'how-it-works': (
      <>
        <PageHeroSection pageSlug="how-it-works" heroRaw={heroFor("how-it-works")} theme={theme} onNavigate={handleNavigate} />
        <HowItWorksSection steps={howItWorksSteps} theme={theme} />
        <HighlightsSection pageSlug="how-it-works" instance={1} data={highlightsFor("how-it-works", 1)} theme={theme} variant="filled" />
        <DynamicLoginDemoSection pageSlug="how-it-works" theme={theme} companyName={companyName} />
      </>
    ),
    contact: (
      <>
        <PageHeroSection pageSlug="contact" heroRaw={heroFor("contact")} theme={theme} onNavigate={handleNavigate} />
        <HighlightsSection pageSlug="contact" instance={1} data={highlightsFor("contact", 1)} theme={theme} variant="filled" />
        {contact ? <ContactSection contact={contact} theme={theme} siteSlug={bundle.site?.slug} /> : null}
        <FaqsSection faqs={faqs} theme={theme} />
        <ChatSignupDemoSection theme={theme} />
      </>
    ),
    'contact-us': (
      <>
        <PageHeroSection pageSlug="contact" heroRaw={heroFor("contact")} theme={theme} onNavigate={handleNavigate} />
        <HighlightsSection pageSlug="contact" instance={1} data={highlightsFor("contact", 1)} theme={theme} variant="filled" />
        {contact ? <ContactSection contact={contact} theme={theme} siteSlug={bundle.site?.slug} /> : null}
        <FaqsSection faqs={faqs} theme={theme} />
        <ChatSignupDemoSection theme={theme} />
      </>
    ),
    login: (
      <LoginSection theme={theme} companyName={companyName} onNavigate={handleNavigate} />
    ),
    signup: (
      <SignupSection theme={theme} companyName={companyName} onNavigate={handleNavigate} />
    ),
    'forgot-password': (
      <ForgotPasswordSection theme={theme} companyName={companyName} onNavigate={handleNavigate} />
    ),
    'delete-account': (
      <DeleteAccountSection theme={theme} onNavigate={handleNavigate} />
    ),
  };

  const activePage = findPageForViewKey(activeKey, legalPages);
  let mainContent: React.ReactNode;

  if (activeKey in pageContents) {
    mainContent = pageContents[activeKey];
  } else if (activePage) {
    mainContent = (
      <section className="w-full bg-white py-16">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <h1 className="text-[28px] font-black mb-6" style={{ color: theme.primaryText }}>{activePage.title}</h1>
          <div className="prose max-w-none text-[14px] leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: activePage.content }} />
        </div>
      </section>
    );
  } else {
    mainContent = pageContents.home;
  }

  // ── Full Website Render ─────────────────────────────────────────────────────
  return (
    <div
      // Languages flagged rtl in the builder flip the whole rendered site.
      dir={direction}
      className="company-website-preview-root min-h-screen w-full overflow-x-hidden bg-white text-slate-950"
      style={{
        '--preview-primary-text': theme.primaryText,
        '--preview-secondary-text': theme.secondaryText,
        '--preview-primary-button': theme.primaryButton,
        '--preview-card-radius': '0px',
        color: theme.primaryText,
        fontFamily: `'${fontFamily}', Inter, "Inter Fallback", ui-sans-serif, system-ui, sans-serif`,
      } as React.CSSProperties}
    >
      <style>{`
        .company-website-preview-root,
        .company-website-preview-root *,
        .company-website-preview-root h1,
        .company-website-preview-root h2,
        .company-website-preview-root h3,
        .company-website-preview-root h4,
        .company-website-preview-root h5,
        .company-website-preview-root h6,
        .company-website-preview-root p,
        .company-website-preview-root span,
        .company-website-preview-root a,
        .company-website-preview-root button,
        .company-website-preview-root input,
        .company-website-preview-root textarea,
        .company-website-preview-root select {
          font-family: '${fontFamily}', Inter, "Inter Fallback", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        }
      `}</style>
      {/* Language-switch overlay. `isLoadingBundle` was already exposed by the
          language provider but nothing consumed it, so switching language
          rendered nothing while the translation bundle loaded — this fills
          that gap. Keeps the current (still-English) content visible
          underneath rather than blanking the page, since the switch is
          usually fast. */}
      {isLoadingBundle && (
        <div role="status" aria-live="polite" className="fixed inset-0 z-[250] flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-full bg-white px-5 py-3 shadow-xl ring-1 ring-slate-200">
            <div
              className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200"
              style={{ borderTopColor: theme.primaryButton }}
            />
            <span className="text-[13px] font-semibold text-slate-700">Switching language…</span>
          </div>
        </div>
      )}

      {/* Keyboard users land here first and can jump past the header. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-[13px] focus:font-bold focus:text-slate-900 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
      >
        {t('header.skip_to_content', 'Skip to content')}
      </a>

      <HeaderSection
        theme={theme}
        header={header}
        navItems={navItems}
        socialLinks={socialLinks}
        companyName={companyName}
        companyLogo={companyLogo}
        phone={phone}
        email={email}
        activeKey={activeKey}
        onNavigate={handleNavigate}
      />

      <main id="main-content" tabIndex={-1} className="scroll-mt-28 focus:outline-none">{mainContent}</main>

      {footer.present ? (
        <FooterSection
          footer={footer}
          socialLinks={socialLinks}
          theme={theme}
          onNavigate={handleNavigate}
        />
      ) : null}
    </div>
  );
}

// The provider must sit ABOVE the component that calls useWebsiteLanguage(),
// so the preview is wrapped rather than providing for itself.
/**
 * The rendered site. Data is fetched on the server and handed down, so this
 * whole tree server-renders on first paint — nothing here waits on the client.
 */
export function SiteRoot({
  bundle,
  initialPage = 'home',
  language,
  icons,
}: {
  bundle: SiteBundle;
  initialPage?: string;
  language: string;
  /** Icon data the server fetched for this site (lib/site-icons.ts). */
  icons?: IconifyJSON[];
}) {
  // Registered during the first render — on the server too — so <Icon ssr> draws
  // them straight into the HTML instead of fetching from api.iconify.design later.
  React.useState(() => {
    for (const set of icons || []) addCollection(set);
    return true;
  });
  return (
    <WebsiteLanguageProvider
      languages={bundle.languages as never}
      translations={bundle.translations?.translations as never}
      language={language}
    >
      <SiteRootInner bundle={bundle} initialPage={initialPage} />
    </WebsiteLanguageProvider>
  );
}
