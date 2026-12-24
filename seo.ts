import { translations } from './translations';
import type { Language } from './types';

const origin = 'https://nanmei-eintopf.de';
const locales = { de: 'de_DE', en: 'en_US', cn: 'zh_CN' };

// Keep the initial HTML and client-side navigation in sync.
export function getPageSeo(lang: Language, page: string) {
  const t = translations[lang];
  const section = page === 'full-menu' ? t.fullmenu : page === 'media' ? t.mediaPress : null;
  let title = section?.seoTitle ?? t.seo.title;
  if (page === 'impressum') title = 'Impressum | Nanmei Eintopf';
  if (page === 'datenschutz') title = 'Datenschutz | Nanmei Eintopf';
  if (page === 'about-story') title = `${t.nav.about} | Nanmei Eintopf Frankfurt`;

  const path = page === 'home' ? '/' : `/${page}`;
  const urls = { de: origin + path, en: origin + '/en' + path, cn: origin + '/cn' + path };
  return {
    title,
    description: section?.seoDescription ?? t.seo.description,
    keywords: t.seo.keywords,
    htmlLang: lang === 'cn' ? 'zh-CN' : lang,
    canonical: urls[lang],
    alternates: { de: urls.de, en: urls.en, zh: urls.cn, 'x-default': urls.de },
    locale: locales[lang],
    otherLocales: Object.values(locales).filter(locale => locale !== locales[lang]),
  };
}
