"use client";

import Link from 'next/link';
import { Facebook, Instagram, MessageCircle, Mail, Phone, MapPin } from 'lucide-react';
import { SiTiktok } from 'react-icons/si';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import WhatsAppConversionLink, { isWhatsAppUrl } from './WhatsAppConversionLink';
import { fetchSettingsCached } from '@/lib/settings-cache';
import { getDeveloperCreditName, getDeveloperCreditUrl, replaceLegacyBrand } from '@/lib/brand';
import { normalizeBrazilianPhone } from '@/lib/phone';

const defaultTripadvisorUrl = 'https://www.tripadvisor.com.br/UserReviewEdit-g23379655-d34005292-Transfer_Fortaleza_Tur-Fortaleza_State_of_Ceara.html';
const defaultGoogleSafeBrowsingUrl = 'https://transparencyreport.google.com/safe-browsing/search?url=transferfortalezatur.com.br&hl=pt_BR';

interface SocialLink {
  icon: any;
  href: string;
  label: string;
}

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [settings, setSettings] = useState<any>(null);
  const developerName = getDeveloperCreditName(settings?.footerDeveloperName);
  const developerUrl = getDeveloperCreditUrl(settings?.footerDeveloperUrl);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await fetchSettingsCached();
        setSettings(data ?? null);
      } catch (error) {
        console.error('Error fetching settings:', error);
      }
    };

    fetchSettings();
  }, []);

  const socialLinks: SocialLink[] = (settings?.socialLinks || [])
    .filter((social: { url?: string }) => Boolean(social.url))
    .map((social: { platform: string; url: string }) => ({
      icon: social.platform === 'facebook'
        ? Facebook
        : social.platform === 'instagram'
          ? Instagram
          : social.platform === 'tiktok'
            ? SiTiktok
            : MessageCircle,
      href: social.platform === 'whatsapp'
        ? `https://wa.me/${normalizeBrazilianPhone(social.url)}`
        : social.url,
      label: social.platform === 'tiktok'
        ? 'TikTok'
        : social.platform[0].toUpperCase() + social.platform.slice(1),
    }));

  if (!socialLinks.some((social) => social.label === 'WhatsApp') && settings?.contactInfo?.whatsapp) {
    socialLinks.push({
      icon: MessageCircle,
      href: `https://wa.me/${normalizeBrazilianPhone(settings.contactInfo.whatsapp)}`,
      label: 'WhatsApp',
    });
  }

  const quickLinks = [
    { label: 'Pacotes', href: '/pacotes' },
    { label: 'Blog', href: '/blog' },
    { label: 'Transfers', href: '/transfer' },
    { label: 'Política', href: '/politica-de-privacidade' },
    { label: 'Política de Cancelamento', href: '/politica-de-cancelamento' },
    { label: 'Contato', href: '/contato' },
  ];
  const configuredQuickLinks: Array<{ label: string; href: string }> | undefined = settings?.footerLinks
    ?.filter((link: { active: boolean }) => link.active)
    .map((link: { label: string; url: string }) => ({ label: link.label, href: link.url }));
  const hasConfiguredQuickLinks = Boolean(settings?.footerLinks?.length);
  const visibleQuickLinks = hasConfiguredQuickLinks ? configuredQuickLinks || [] : quickLinks;
  if (!visibleQuickLinks.some((link) => link.href === '/politica-de-cancelamento')) {
    visibleQuickLinks.push({ label: 'Política de Cancelamento', href: '/politica-de-cancelamento' });
  }
  const homeCopy = settings?.pageCopy?.home;

  return (
    <footer className="bg-gray-900 text-white" role="contentinfo">
      <div className="container mx-auto px-4 pt-12 pb-[calc(3rem+env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          {/* About Section */}
          <div>
            <Link href="/" className="mb-4 flex items-center space-x-2">
              {settings?.footerLogo || settings?.headerLogo ? (
                <div className="relative h-10 w-10">
                  <Image
                    src={settings.footerLogo || settings.headerLogo}
                    alt={replaceLegacyBrand(settings.footerLogoAlt || settings.headerLogoAlt || 'Transfer Fortaleza Tur')}
                    fill
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600">
                  <span className="text-xl font-bold text-white">PL</span>
                </div>
              )}
              <span className="text-xl font-bold">
                {replaceLegacyBrand(settings?.companyName || 'Transfer Fortaleza Tur')}
              </span>
            </Link>
            <p className="text-gray-400 text-sm">
              {replaceLegacyBrand(settings?.footerText || 'Descubra os melhores passeios e transfers com conforto, segurança e experiências únicas de turismo.')}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h2 className="text-lg font-semibold mb-4">{homeCopy?.footerQuickLinksTitle || "Links Rápidos"}</h2>
            <ul className="space-y-2">
              {visibleQuickLinks.map((link) => (
                <li key={link.href}>
                  {link.href.startsWith('/') && !link.href.startsWith('//') ? (
                    <Link
                      href={link.href}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      target={/^https?:\/\//i.test(link.href) ? "_blank" : undefined}
                      rel={/^https?:\/\//i.test(link.href) ? "noopener noreferrer" : undefined}
                      className="text-gray-400 hover:text-white transition-colors text-sm"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* External trust links */}
          {(settings?.footerTripadvisorUrl ?? defaultTripadvisorUrl) || (settings?.footerGoogleSafeBrowsingUrl ?? defaultGoogleSafeBrowsingUrl) ? (
            <div>
              <h2 className="mb-4 text-lg font-semibold">{settings?.footerTrustLinksTitle || "Avaliações e segurança"}</h2>
              <ul className="space-y-2">
                {(settings?.footerTripadvisorUrl ?? defaultTripadvisorUrl) && (
                  <li>
                <a
                  href={settings?.footerTripadvisorUrl ?? defaultTripadvisorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-400 transition-colors hover:text-white"
                >
                  {settings?.footerTripadvisorLabel || "Avalie no TripAdvisor"}
                </a>
                  </li>
                )}
                {(settings?.footerGoogleSafeBrowsingUrl ?? defaultGoogleSafeBrowsingUrl) && (
                  <li>
                <a
                  href={settings?.footerGoogleSafeBrowsingUrl ?? defaultGoogleSafeBrowsingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-400 transition-colors hover:text-white"
                >
                  {settings?.footerGoogleSafeBrowsingLabel || "Verificação Google Safe Browsing"}
                </a>
                  </li>
                )}
              </ul>
            </div>
          ) : null}

          {/* Contact Info */}
          <div>
            <h2 className="text-lg font-semibold mb-4">{homeCopy?.footerContactTitle || "Contato"}</h2>
            <ul className="space-y-3">
              {settings?.contactInfo?.phone && (
                <li className="flex items-center space-x-3 text-gray-400 text-sm">
                  <Phone size={18} />
                  <a href={`tel:+${normalizeBrazilianPhone(settings.contactInfo.phone)}`} className="hover:text-white">
                    +{normalizeBrazilianPhone(settings.contactInfo.phone)}
                  </a>
                </li>
              )}
              {settings?.contactInfo?.email && (
                <li className="flex items-center space-x-3 text-gray-400 text-sm">
                  <Mail size={18} />
                  <span>{settings.contactInfo.email}</span>
                </li>
              )}
              {settings?.contactInfo?.whatsapp && (
                <li className="flex items-center space-x-3 text-gray-400 text-sm">
                  <MessageCircle size={18} />
                  <span>+{normalizeBrazilianPhone(settings.contactInfo.whatsapp)}</span>
                </li>
              )}
              {settings?.contactInfo?.address && (
                <li className="flex items-center space-x-3 text-gray-400 text-sm">
                  <MapPin size={18} />
                  <span>{settings.contactInfo.address}</span>
                </li>
              )}
              {!settings?.contactInfo?.address && (
                <li className="flex items-center space-x-3 text-gray-400 text-sm">
                  <MapPin size={18} />
                  <span>{homeCopy?.footerAddressFallback || "Atendimento em Fortaleza e região"}</span>
                </li>
              )}
            </ul>
          </div>

          {/* Social Links */}
          <div>
            <h2 className="text-lg font-semibold mb-4">{homeCopy?.footerSocialTitle || "Redes Sociais"}</h2>
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                isWhatsAppUrl(social.href) ? (
                  <WhatsAppConversionLink
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-primary-600 transition-colors"
                    aria-label={social.label}
                  >
                    <social.icon size={20} />
                  </WhatsAppConversionLink>
                ) : (
                  <a
                    key={social.label}
                    href={social.href}
                    className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-primary-600 transition-colors"
                    aria-label={social.label}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <social.icon size={20} />
                  </a>
                )
              ))}
            </div>
            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-2">
              <div className="order-1 w-full sm:relative sm:h-20 sm:w-44">
                <Image
                  src={settings?.footerCertificationImage || "/cadastur.png"}
                  alt={settings?.footerCertificationAlt || "Cadastur"}
                  width={352}
                  height={240}
                  className="mx-auto block h-auto w-[70%] object-contain sm:absolute sm:inset-0 sm:h-full sm:w-full"
                />
              </div>
              <div className="order-3 w-full sm:relative sm:h-20 sm:w-44">
                <Image
                  src={settings?.footerPaymentImage || "/pagamentos.png"}
                  alt={settings?.footerPaymentAlt || "Formas de pagamento"}
                  width={352}
                  height={240}
                  className="block h-auto w-full object-contain sm:absolute sm:inset-0 sm:h-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-8 pt-8 pb-4 text-center text-gray-400 text-sm">
          <p>&copy; {currentYear} {settings?.companyName || "Transfer Fortaleza Tur"}. {settings?.footerCopyright || "Todos os direitos reservados."}</p>
          {(settings?.footerCnpj || "64.042.188/0001-13") && (
            <p className="mt-1">{homeCopy?.footerCnpjLabel || "CNPJ:"} {settings?.footerCnpj || "64.042.188/0001-13"}</p>
          )}
          {developerUrl ? (
            <a
              href={developerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-2 hover:text-white transition-colors"
            >
              {homeCopy?.footerDeveloperPrefix || "Desenvolvido por"} {developerName}
            </a>
          ) : (
            <span className="inline-block mt-2">
              {homeCopy?.footerDeveloperPrefix || "Desenvolvido por"} {developerName}
            </span>
          )}
          <div className="mt-2 mx-auto w-[60%] max-w-[240px] sm:relative sm:h-20 sm:w-44">
            <Image
              src={settings?.footerSecurityImage || "/seguranca.png"}
              alt={settings?.footerSecurityAlt || "Site certificado e seguro"}
              width={240}
              height={180}
              className="mx-auto block h-auto w-full object-contain"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
