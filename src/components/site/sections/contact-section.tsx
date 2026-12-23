'use client';

import * as React from 'react';
import { Icon, loadIcons } from '@iconify/react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import type { ContactData, SocialLink, ThemeColors } from './preview-shared';

import { useWebsiteLanguage } from '../website-language-provider';
import { sendContactMessage } from '@/lib/contact-api';

const EMPTY_FORM = { name: '', email: '', phone: '', category: '', message: '', website: '' };

function ContactSectionBase({ contact, theme, siteSlug }: { contact: ContactData; theme: ThemeColors; siteSlug?: string }) {
  const { t } = useWebsiteLanguage();
  const [formData, setFormData] = React.useState(EMPTY_FORM);
  const [error, setError] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [, setIconsLoaded] = React.useState(false);

  React.useEffect(() => {
    if (!contact?.socialLinks || !contact.socialLinks.length) return;
    const keys = contact.socialLinks.map((link) => {
      const raw = String(link.iconName || 'simple-icons:linktree').trim().toLowerCase();
      return raw.includes(':') ? raw : `simple-icons:${raw}`;
    });
    loadIcons(keys, () => setIconsLoaded(true));
  }, [contact?.socialLinks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setError(t('contact.fill_required', 'Please fill all required fields.'));
      return;
    }
    setError('');
    setSubmitting(true);
    const { category, ...fields } = formData;
    const result = await sendContactMessage({ ...fields, category_id: category || null }, siteSlug);
    setSubmitting(false);
    // On an error the text stays in the form, so nothing has to be typed again.
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setFormData(EMPTY_FORM);
    toast.success(t('contact.sent', 'Message sent successfully!'));
  };

  const mapAddress = encodeURIComponent(contact.address || 'New York, USA');
  const mapSrc = contact.latitude && contact.longitude
    ? `https://maps.google.com/maps?q=${contact.latitude},${contact.longitude}&z=14&output=embed`
    : `https://maps.google.com/maps?q=${mapAddress}&z=14&output=embed`;

  return (
    <section id="contact" className="w-full border-t border-slate-100 bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="mb-3 inline-flex rounded px-3 py-1 text-[12px] font-bold text-white" style={{ backgroundColor: theme.primaryButton }}>{t('header.contact', 'Contact Us')}</span>
          <h2 className="mt-4 text-[28px] font-black leading-tight tracking-tight sm:text-[36px]" style={{ color: theme.primaryText }}>{t('contact.title', 'Get In Touch')}</h2>
          <div className="mx-auto mt-3 h-[3px] w-12 rounded-full" style={{ backgroundColor: theme.primaryButton }} />
        </div>

        {/* Two cards side by side, matching the mockup: the form on the left,
            contact details + map sharing one card on the right. */}
        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          {/* ── Send Us a Message ───────────────────────────────────────── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: theme.primaryButton }}
              >
                <Send className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-[17px] font-black" style={{ color: theme.primaryText }}>
                  {t('contact.subtitle', 'Send Us a Message')}
                </h3>
                <p className="text-[12px] font-medium text-slate-500">
                  {t('contact.form_hint', 'Fill out the form and our team will get back to you shortly.')}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="contact-name" className="mb-1.5 block text-[12px] font-bold text-slate-700">{t('contact.full_name', 'Full Name')}</label>
                <input
                  id="contact-name"
                  name="name"
                  maxLength={150}
                  autoComplete="name"
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder={t('contact.full_name_placeholder', 'Enter your full name')}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-[16px] text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-300 sm:text-[13px]"
                  required
                />
              </div>

              {/* One field per row. Email and phone shared a 2-column grid,
                  which read as a broken row rather than two fields. */}
              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-[12px] font-bold text-slate-700">{t('contact.email_address', 'Email Address')}</label>
                <input
                  id="contact-email"
                  name="email"
                  maxLength={190}
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  placeholder={t('contact.email_placeholder', 'Enter your email address')}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-[16px] text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-300 sm:text-[13px]"
                  required
                />
              </div>

              <div>
                <label htmlFor="contact-phone" className="mb-1.5 block text-[12px] font-bold text-slate-700">{t('contact.phone_number', 'Phone Number')}</label>
                <input
                  id="contact-phone"
                  name="phone"
                  maxLength={25}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                  placeholder={t('contact.phone_placeholder', 'Enter your phone number')}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-[16px] text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-300 sm:text-[13px]"
                />
              </div>

              {contact.categories && contact.categories.length ? (
                <div>
                  <label htmlFor="contact-subject" className="mb-1.5 block text-[12px] font-bold text-slate-700">{t('contact.subject', 'Subject')}</label>
                  <select
                    id="contact-subject"
                    name="subject"
                    value={formData.category}
                    onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-[16px] text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-300 sm:text-[13px]"
                  >
                    <option value="">{t('contact.select_subject', 'Select a subject')}</option>
                    {contact.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-[12px] font-bold text-slate-700">{t('contact.message', 'Message')}</label>
                <textarea
                  id="contact-message"
                  name="message"
                  maxLength={5000}
                  value={formData.message}
                  onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
                  placeholder={t('contact.message_placeholder', 'Type your message here…')}
                  rows={4}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-[16px] text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-300 sm:text-[13px]"
                  required
                />
              </div>

              {/* Bot trap: hidden from people and screen readers; programs fill it in. */}
              <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website}
                  onChange={(e) => setFormData((p) => ({ ...p, website: e.target.value }))}
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">{error}</p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-bold text-white shadow-xs transition hover:opacity-90 active:scale-95 disabled:opacity-70"
                style={{ backgroundColor: theme.primaryButton }}
              >
                {submitting ? 'Sending…' : t('contact.send_message', 'Send Message')}
                {!submitting && <Send className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            </form>
          </div>

          {/* ── Contact Information + map (one card) ────────────────────── */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="grid h-full sm:grid-cols-[1.3fr_1fr]">
              {/* The card is stretched to the form's height, so the details
                  used to end well short of the bottom edge and leave a dead
                  block under the social icons. The rows take the slack and
                  centre in it; the icons stay pinned to the bottom. */}
              <div className="flex flex-col p-6 sm:p-7">
                <div>
                  <h3 className="text-[17px] font-black" style={{ color: theme.primaryText }}>
                    {t('contact.info_title', 'Contact Information')}
                  </h3>
                  <div className="mt-2 h-[3px] w-10 rounded-full" style={{ backgroundColor: theme.primaryButton }} />
                </div>

                <div className="mt-6 flex flex-1 flex-col justify-center gap-5">
                  {contact.email ? (
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${theme.primaryButton}1A`, color: theme.primaryButton }}>
                        <Mail className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-black" style={{ color: theme.primaryText }}>{t('contact.email_us', 'Email Us')}</p>
                        <a href={`mailto:${contact.email}`} className="mt-0.5 block break-words text-[12.5px] font-medium text-slate-600 hover:underline">{contact.email}</a>
                      </div>
                    </div>
                  ) : null}

                  {contact.mobile ? (
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${theme.primaryButton}1A`, color: theme.primaryButton }}>
                        <Phone className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-black" style={{ color: theme.primaryText }}>{t('contact.call_us', 'Call Us')}</p>
                        <a href={`tel:${String(contact.mobile).replace(/[^\d+]/g, '')}`} className="mt-0.5 block break-words text-[12.5px] font-medium text-slate-600 hover:underline">{contact.mobile}</a>
                      </div>
                    </div>
                  ) : null}

                  {contact.address ? (
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${theme.primaryButton}1A`, color: theme.primaryButton }}>
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-black" style={{ color: theme.primaryText }}>{t('contact.head_office', 'Head Office')}</p>
                        <p className="mt-0.5 break-words text-[12.5px] font-medium leading-relaxed text-slate-600">{contact.address}</p>
                      </div>
                    </div>
                  ) : null}
                </div>

                {contact.socialLinksEnabled && contact.socialLinks && contact.socialLinks.length ? (
                  <div className="mt-6 flex flex-wrap gap-2.5">
                    {contact.socialLinks.map((link: SocialLink) => {
                      const raw = String(link.iconName || 'simple-icons:linktree').trim().toLowerCase();
                      const iconKey = raw.includes(':') ? raw : `simple-icons:${raw}`;
                      return (
                        <a
                          key={link.label}
                          href={link.href}
                          aria-label={link.label}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:opacity-80"
                          style={{ backgroundColor: link.color || theme.primaryButton }}
                        >
                          <Icon ssr icon={iconKey} className="h-4 w-4" aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {/* Map sits flush inside the card, full height, as in the mockup. */}
              <div className="relative min-h-[220px] border-t border-slate-100 sm:min-h-full sm:border-l sm:border-t-0">
                <iframe
                  title="Company Location Map"
                  src={mapSrc}
                  width="100%"
                  height="100%"
                  className="absolute inset-0 h-full w-full"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export const ContactSection = React.memo(ContactSectionBase);
