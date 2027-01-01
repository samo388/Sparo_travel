import Image from "next/image";
import Link from "next/link";
import { AccountEntries, LanguageLink, MobileNavigation } from "./controls";
import type { Locale } from "./locale";
import { messages } from "./messages";

const navigation = ["destinations", "hotels", "packages", "offers", "about", "contact"] as const;

function links(locale: Locale) {
  return navigation.map((item) => ({
    label: messages[locale][item],
    href: item === "destinations" || item === "hotels" ? `/${locale}/${item}` : `/${locale}#${item}`,
  }));
}

function Brand({ locale }: { locale: Locale }) {
  return <Link className="brand" href={`/${locale}`} prefetch={false}>
    <Image src="/travel/sparo-original.jpeg" alt="" width={44} height={44} sizes="44px" />
    <span dir="ltr" lang="en">SPARO <b>Travel</b></span>
  </Link>;
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const items = links(locale);
  const account = { login: t.login, register: t.register, title: t.accountTitle, body: t.accountBody, close: t.close };
  return <>
    <a className="skip-link" href="#main">{t.skip}</a>
    <header className="site-header">
      <div className="wrap header-inner">
        <Brand locale={locale} />
        <nav className="nav-desktop" aria-label={t.nav}>{items.map(({ label, href }) => <Link key={href} href={href} prefetch={false}>{label}</Link>)}</nav>
        <div className="header-actions">
          <LanguageLink locale={locale} label={t.language} />
          <div className="desktop-accounts"><AccountEntries labels={account} /></div>
          <MobileNavigation menuLabel={t.menu} navLabel={t.nav} account={account} items={items} />
        </div>
      </div>
    </header>
  </>;
}

export function contactEmail() {
  const email = process.env.SPARO_CONTACT_EMAIL?.trim();
  return email && /^[a-z\d._+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(email) ? email : undefined;
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const email = contactEmail();
  return <footer className="site-footer"><div className="wrap">
    <div className="footer-inner">
      <div><Brand locale={locale} /><p>{t.travelWithin}</p>{email && <a href={`mailto:${email}`}>{email}</a>}</div>
      <nav aria-label={t.footer}>{links(locale).map(({ href, label }) => <Link key={href} href={href} prefetch={false}>{label}</Link>)}</nav>
    </div>
    <div className="footer-base">
      <p>© SPARO Travel. {t.copyright}</p>
      <div className="footer-languages"><Link prefetch={false} href="/en" lang="en" hrefLang="en">English</Link><Link prefetch={false} href="/ar" lang="ar" hrefLang="ar">العربية</Link></div>
    </div>
  </div></footer>;
}
