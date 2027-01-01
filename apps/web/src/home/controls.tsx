"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@sparo/ui/components/button";
import { Input, Select } from "@sparo/ui/components/travel";
import type { CatalogDestination } from "@sparo/types";
import { catalogText } from "../catalog/messages";
import { travelDate, type Locale } from "./locale";
import { messages } from "./messages";

export function AccountEntries({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return <>
    <button className="quiet-action" onClick={(event) => { trigger.current = event.currentTarget; dialog.current?.showModal(); }}>{t.login}</button>
    <button className="action action-outline" onClick={(event) => { trigger.current = event.currentTarget; dialog.current?.showModal(); }}>{t.register}</button>
    <dialog ref={dialog} className="account-dialog" onClose={() => trigger.current?.focus()} aria-label={t.accountTitle}>
      <h2 className="text-2xl font-semibold">{t.accountTitle}</h2>
      <p className="my-4 text-sparo-gray">{t.accountBody}</p>
      <form method="dialog"><Button>{t.close}</Button></form>
    </dialog>
  </>;
}

export function MobileNavigation({ locale, items }: { locale: Locale; items: { label: string; href: string }[] }) {
  const t = messages[locale];
  const menu = useRef<HTMLDetailsElement>(null);
  return <details className="mobile-menu" ref={menu}>
    <summary>{t.menu}</summary>
    <nav aria-label={t.nav}>{items.map(({ href, label }) => <Link key={href} href={href} onClick={() => {
      if (menu.current) menu.current.open = false;
      const [path, anchor] = href.split("#");
      if (path === location.pathname && anchor) document.getElementById(anchor)?.focus({ preventScroll: true });
    }}>{label}</Link>)}<div className="mobile-accounts"><AccountEntries locale={locale} /></div></nav>
  </details>;
}

export function LanguageLink({ locale }: { locale: Locale }) {
  const other = locale === "ar" ? "en" : "ar";
  const path = usePathname();
  const suffix = path.split("/").slice(2).join("/");
  return <Link href={`/${other}${suffix ? "/" + suffix : ""}`} hrefLang={other} lang={other} className="language-link">
    {messages[locale].language}
  </Link>;
}

export function TripSearch({ locale, destinations }: { locale: Locale; destinations: CatalogDestination[] }) {
  const t = messages[locale];
  const [result, setResult] = useState<{ slug: string; date: string; type: string }>();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setResult({ slug: String(form.get("destination") ?? ""), date: String(form.get("date") ?? ""), type: String(form.get("type") ?? "") });
  }
  return <div className="trip-search" id="trip-search">
    <h2 className="mb-4 text-xl font-semibold">{t.searchHeading}</h2>
    <form onSubmit={submit} className="search-grid">
      <label>{t.destination}<Select name="destination"><option value="">{t.allDestinations}</option>
        {destinations.map((item) => <option key={item.slug} value={item.slug}>{item.name[locale]}</option>)}
      </Select></label>
      <label>{t.date}<Input name="date" type="date" /></label>
      <label>{t.type}<Select name="type"><option value="">{t.allTypes}</option>
        <option value="coast">{t.coast}</option><option value="culture">{t.culture}</option><option value="desert">{t.desert}</option>
      </Select></label>
      <Button type="submit" className="search-submit">{t.search}<span aria-hidden="true">⌕</span></Button>
    </form>
    <div aria-live="polite">{result && <div className="mt-5 text-sm">
      <Link className="text-accent underline" href={`/${locale}/destinations${result.slug ? "/" + encodeURIComponent(result.slug) : ""}`}>
        {destinations.find(({ slug }) => slug === result.slug)?.name[locale] ?? catalogText[locale].allDestinations}
      </Link>
      {result.date && <p className="mt-3 text-sparo-gray">{t.sampleDate} · {travelDate(result.date, locale)}</p>}
      {(result.date || result.type) && <p className="mt-2 text-sparo-gray">{t.checkDate}</p>}
    </div>}</div>
  </div>;
}
