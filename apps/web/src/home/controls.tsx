"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "./locale";

type AccountLabels = { login: string; register: string; title: string; body: string; close: string };

export function AccountEntries({ labels }: { labels: AccountLabels }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return <>
    <button className="quiet-action" onClick={(event) => { trigger.current = event.currentTarget; dialog.current?.showModal(); }}>{labels.login}</button>
    <button className="action action-outline" onClick={(event) => { trigger.current = event.currentTarget; dialog.current?.showModal(); }}>{labels.register}</button>
    <dialog ref={dialog} className="account-dialog" onClose={() => trigger.current?.focus()} aria-label={labels.title}>
      <h2 className="text-2xl font-semibold">{labels.title}</h2>
      <p className="my-4 text-sparo-gray">{labels.body}</p>
      <form method="dialog"><button className="action action-primary">{labels.close}</button></form>
    </dialog>
  </>;
}

export function MobileNavigation({ menuLabel, navLabel, account, items }: {
  menuLabel: string; navLabel: string; account: AccountLabels; items: { label: string; href: string }[];
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  return <details className="mobile-menu" ref={menu} onKeyDown={(event) => {
    if (event.key === "Escape" && menu.current?.open) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }}>
    <summary>{menuLabel}</summary>
    <nav aria-label={navLabel}>{items.map(({ href, label }) => <Link key={href} href={href} prefetch={false} onClick={() => {
      if (menu.current) menu.current.open = false;
      const [path, anchor] = href.split("#");
      if (path === location.pathname && anchor) document.getElementById(anchor)?.focus({ preventScroll: true });
    }}>{label}</Link>)}<div className="mobile-accounts"><AccountEntries labels={account} /></div></nav>
  </details>;
}

export function LanguageLink({ locale, label }: { locale: Locale; label: string }) {
  const other = locale === "ar" ? "en" : "ar";
  const path = usePathname();
  const suffix = path.split("/").slice(2).join("/");
  return <Link href={`/${other}${suffix ? "/" + suffix : ""}`} hrefLang={other} lang={other} prefetch={false} className="language-link">
    {label}
  </Link>;
}
