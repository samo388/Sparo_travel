import { Suspense, type ReactNode } from "react";
import type { CatalogDestination, CatalogPage, CatalogSummary } from "@sparo/types";
import Image from "next/image";
import Link from "next/link";
import type { CatalogResult } from "../catalog/api";
import { catalogText } from "../catalog/messages";
import { mediaPath } from "../catalog/views";
import { contactEmail } from "./site-chrome";
import { TripSearch } from "./trip-search";
import type { HomeContent, HomeSection, SamplePackagePlace, TravelPackage } from "./content";
import { offerExpired } from "./filters";
import { type Locale, money, travelDate } from "./locale";
import { messages } from "./messages";

type CatalogFeed = Promise<CatalogResult<CatalogPage<CatalogSummary>>>;
type CatalogKind = "destinations" | "hotels";

function SectionTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className="editorial-section-header">
    <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    {action}
  </header>;
}

function CatalogLink({ item, locale, kind }: { item: CatalogSummary; locale: Locale; kind: CatalogKind }) {
  return <Link className={kind === "destinations" ? "editorial-destination" : "editorial-stay"}
    href={`/${locale}/${kind}/${item.slug}`} prefetch={false}>
    {item.cover && (kind === "destinations" ? <Image src={mediaPath(item.cover.id)} fill alt="" unoptimized /> :
      <div className="editorial-stay-image"><Image src={mediaPath(item.cover.id)} fill alt="" unoptimized /></div>)}
    <div className="editorial-catalog-caption">
      <div><h3>{item.name[locale]}</h3><p>{item.description[locale]}</p></div>
      <span className="direction-arrow" aria-hidden="true">↗</span>
    </div>
  </Link>;
}

async function CatalogSection({ feed, kind, locale }: { feed: CatalogFeed; kind: CatalogKind; locale: Locale }) {
  const result = await feed;
  const t = catalogText[locale];
  if (!result.ok || !result.value.items.length) {
    return <p className="editorial-empty">{!result.ok ? t.unavailable : kind === "destinations" ? t.emptyDestinations : t.emptyHotels}</p>;
  }
  const { items } = result.value;
  return <div className={kind === "destinations" ? "editorial-destinations" : "editorial-stays"} data-count={items.length}>
    {items.map((item) => <CatalogLink key={item.slug} item={item} kind={kind} locale={locale} />)}
  </div>;
}

async function CatalogSuggestions({ locale, feed }: { locale: Locale; feed: Promise<CatalogResult<CatalogPage<CatalogDestination>>> }) {
  const result = await feed;
  if (!result.ok || !result.value.items.length) return null;
  return <datalist id="trip-destinations">
    {result.value.items.map(({ slug, name }) => <option key={slug} value={name[locale]} />)}
  </datalist>;
}

function Experience({ trip, place, locale, lead }: {
  trip: TravelPackage; place: SamplePackagePlace; locale: Locale; lead: boolean;
}) {
  const t = messages[locale];
  return <article className={lead ? "editorial-experience editorial-experience-lead" : "editorial-experience"} id={`trip-${trip.id}`}>
    <div className="editorial-experience-photo"><Image src={place.image} alt={place.alt[locale]} fill
      sizes={lead ? "(max-width: 760px) 92vw, (max-width: 1300px) 49vw, 630px" : "(max-width: 440px) 25vw, (max-width: 760px) 32vw, 154px"} /></div>
    <div className="editorial-experience-copy">
      <p className="editorial-detail">{place.name[locale]} <span aria-hidden="true">·</span> {trip.days[locale]}</p>
      <h3>{trip.name[locale]}</h3>
      <p>{trip.services[locale]}</p>
      <div className="editorial-experience-meta">
        <p>{t.from} <strong>{money(trip.price, locale)}</strong> {t.perPerson}</p>
        <a className="editorial-link" href="#contact">{t.enquire} <span className="direction-arrow" aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>;
}

export function Homepage({ locale, content, featured, hotels, search }: {
  locale: Locale; content: HomeContent; featured: CatalogFeed; hotels: CatalogFeed;
  search: Promise<CatalogResult<CatalogPage<CatalogDestination>>>;
}) {
  const t = messages[locale];
  const catalog = catalogText[locale];
  const contact = contactEmail();
  const trips = content.packages.flatMap((trip) => {
    const place = content.samplePackagePlaces.find(({ id }) => id === trip.destination);
    return place ? [{ trip, place }] : [];
  });
  const sections: Record<HomeSection, ReactNode> = {
    destinations: <section className="wrap editorial-section" id="destinations" tabIndex={-1}>
      <SectionTitle title={t.featured} description={t.destinationIntro}
        action={<Link className="editorial-link" href={`/${locale}/destinations`} prefetch={false}>{catalog.allDestinations} <span className="direction-arrow" aria-hidden="true">↗</span></Link>} />
      <Suspense fallback={<div className="editorial-catalog-pending" aria-hidden="true" />}>
        <CatalogSection feed={featured} kind="destinations" locale={locale} />
      </Suspense>
    </section>,
    packages: <section className="editorial-experiences-band" id="packages" tabIndex={-1}><div className="wrap editorial-section">
      <SectionTitle title={t.journeys} description={t.samples} />
      <div className="editorial-experiences">
        {trips[0] && <Experience {...trips[0]} locale={locale} lead />}
        {trips.length > 1 && <div className="editorial-experiences-list">{trips.slice(1).map((item) =>
          <Experience key={item.trip.id} {...item} locale={locale} lead={false} />)}</div>}
      </div>
    </div></section>,
    offers: <section className="wrap editorial-section editorial-split" id="offers" tabIndex={-1}>
      <SectionTitle title={t.special} />
      {content.offers.length ? <ul className="editorial-offers">{content.offers.map((offer) =>
        <li key={offer.name.en}>
          <div><h3>{offer.name[locale]}</h3><p>{offer.detail[locale]}</p></div>
          <div className="editorial-offer-status">
            <strong>{offerExpired(offer.ends) ? t.expired : t.sampleOffer}</strong>
            <small>{t.ends} · <time dateTime={offer.ends}>{travelDate(offer.ends, locale)}</time></small>
          </div>
        </li>)}</ul> : <p className="editorial-empty">{t.noOffers}</p>}
    </section>,
    stays: <section className="wrap editorial-section" id="stays">
      <SectionTitle title={t.stays} action={<Link className="editorial-link" href={`/${locale}/hotels`} prefetch={false}>{catalog.allHotels} <span className="direction-arrow" aria-hidden="true">↗</span></Link>} />
      <Suspense fallback={<div className="editorial-catalog-pending" aria-hidden="true" />}>
        <CatalogSection feed={hotels} kind="hotels" locale={locale} />
      </Suspense>
    </section>,
    about: <section className="editorial-trust" id="about" tabIndex={-1}><div className="wrap editorial-section">
      <SectionTitle title={t.why} />
      <ul>{t.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
    </div></section>,
    testimonials: <section className="wrap editorial-section editorial-split" id="testimonials">
      <SectionTitle title={t.stories} />
      <figure className="editorial-quote"><blockquote>{content.testimonial[locale]}</blockquote><figcaption>{t.exampleQuote}</figcaption></figure>
    </section>,
    contact: <section className="wrap editorial-section editorial-contact" id="contact" tabIndex={-1}>
      <SectionTitle title={t.ready} description={t.contactCopy} />
      {contact ? <a className="action action-primary" href={`mailto:${contact}`}>{t.email}</a> : <p>{t.noContact}</p>}
    </section>,
  };
  return <main id="main" className="editorial-home">
    <section className="editorial-hero" aria-labelledby="hero-title">
      <div className="editorial-hero-photo"><Image src={content.heroImage} alt={content.heroAlt[locale]} fill
        loading="eager" fetchPriority="high" quality={65} sizes="(max-width: 760px) 100vw, 64vw" /></div>
      <div className="wrap editorial-hero-inner">
        <p className="editorial-tagline">{t.tagline}</p>
        <h1 id="hero-title">{t.title}<br /><em>{t.accent}</em></h1>
        <p className="editorial-hero-lead">{t.lead}</p>
        <a className="action action-primary editorial-hero-action" href="#trip-search">{t.plan} <span className="direction-arrow" aria-hidden="true">↗</span></a>
      </div>
    </section>
    <div className="wrap editorial-search-wrap">
      <TripSearch locale={locale} suggestions={<Suspense fallback={null}>
        <CatalogSuggestions locale={locale} feed={search} />
      </Suspense>} />
    </div>
    {content.sections.map((section) => <div key={section}>{sections[section]}</div>)}
  </main>;
}
