import type { CatalogDestination, CatalogHotel, CatalogPage } from "@sparo/types";
import type { CatalogResult } from "../catalog/api";
import { catalogText } from "../catalog/messages";
import { CatalogCards, CatalogUnavailable } from "../catalog/views";
import { contactEmail } from "./site-chrome";
import Image from "next/image";
import Link from "next/link";
import { Badge, Card, EmptyState, SectionHeading } from "@sparo/ui/components/travel";
import { TripSearch } from "./controls";
import type { HomeContent, HomeSection, SamplePackagePlace, TravelPackage } from "./content";
import { offerExpired } from "./filters";
import { type Locale, money, travelDate } from "./locale";
import { messages } from "./messages";

function PackageCard({ trip, place, locale }: { trip: TravelPackage; place: SamplePackagePlace; locale: Locale }) {
  const t = messages[locale];
  return <Card id={`trip-${trip.id}`} className="package-card">
    <div className="package-image"><Image src={place.image} alt={place.alt[locale]} fill sizes="(max-width: 650px) 92vw, (max-width: 950px) 48vw, 33vw" /></div>
    <div className="package-copy">
      <div className="package-meta"><span>{place.name[locale]}</span><span>{trip.days[locale]}</span></div>
      <h3>{trip.name[locale]}</h3><p>{trip.services[locale]}</p>
      <div className="package-bottom">
        <span>{t.from} <strong>{money(trip.price, locale)}</strong> <small>{t.perPerson}</small></span>
        <a className="package-link" href="#contact">{t.enquire} <span className="direction-arrow" aria-hidden="true">↗</span></a>
      </div>
    </div>
  </Card>;
}

export function Homepage({ locale, content, featured, hotels, searchDestinations }: {
  locale: Locale; content: HomeContent;
  featured: CatalogResult<CatalogPage<CatalogDestination>>;
  hotels: CatalogResult<CatalogPage<CatalogHotel>>;
  searchDestinations: CatalogDestination[];
}) {
  const t = messages[locale];
  const contact = contactEmail();
  const sections: Record<HomeSection, React.ReactNode> = {
    destinations: <section className="wrap page-section" id="destinations" tabIndex={-1}>
      <SectionHeading title={t.featured} description={t.destinationIntro} />
      {featured.ok ? <CatalogCards locale={locale} kind="destinations" items={featured.value.items} /> : <CatalogUnavailable locale={locale} />}
      <Link className="package-link mt-4" href={`/${locale}/destinations`}>{catalogText[locale].allDestinations}</Link>
    </section>,
    packages: <section className="section-tint" id="packages" tabIndex={-1}><div className="wrap page-section">
      <SectionHeading title={t.journeys} description={t.samples} />
      <div className="package-grid">{content.packages.map((trip) => {
        const place = content.samplePackagePlaces.find(({ id }) => id === trip.destination);
        return place ? <PackageCard key={trip.id} trip={trip} place={place} locale={locale} /> : null;
      })}</div>
    </div></section>,
    offers: <section className="wrap page-section" id="offers" tabIndex={-1}>
      <SectionHeading title={t.special} />
      <div className="offer-grid">{content.offers.length ? content.offers.map((offer) => {
        const expired = offerExpired(offer.ends);
        return <Card className={`offer-card ${expired ? "offer-expired" : ""}`} key={offer.name.en}>
          <Badge className={expired ? "text-sparo-gray" : "text-accent"}>{expired ? t.expired : t.sampleOffer}</Badge>
          <h3>{offer.name[locale]}</h3><p>{offer.detail[locale]}</p>
          <p>{t.ends} · <time dateTime={offer.ends}>{travelDate(offer.ends, locale)}</time></p>
        </Card>;
      }) : <EmptyState>{t.noOffers}</EmptyState>}</div>
    </section>,
    stays: <section className="wrap page-section" id="stays">
      <SectionHeading title={t.stays} />
      {hotels.ok ? <CatalogCards locale={locale} kind="hotels" items={hotels.value.items} /> : <CatalogUnavailable locale={locale} />}
      <Link className="package-link mt-4" href={`/${locale}/hotels`}>{catalogText[locale].allHotels}</Link>
    </section>,
    about: <section className="section-tint" id="about" tabIndex={-1}><div className="wrap page-section">
      <SectionHeading title={t.why} />
      <ul className="reason-grid">{t.reasons.map((reason) => <li key={reason}><span aria-hidden="true">✓</span>{reason}</li>)}</ul>
    </div></section>,
    testimonials: <section className="wrap page-section" id="testimonials">
      <SectionHeading title={t.stories} />
      <Testimonial quote={content.testimonial[locale]} label={t.exampleQuote} />
    </section>,
    contact: <section className="wrap page-section" id="contact" tabIndex={-1}><div className="contact-panel">
      <SectionHeading title={t.ready} description={t.contactCopy} />
      {contact ? <a className="action action-primary" href={`mailto:${contact}`}>{t.email}</a> : <p className="text-sparo-gray">{t.noContact}</p>}
    </div></section>,
  };
  return <>

    <main id="main">
      <section className="hero" aria-labelledby="hero-title">
        <Image className="hero-image" src={content.heroImage} alt={content.heroAlt[locale]} fill preload sizes="100vw" />
        <div className="hero-shade" />
        <div className="wrap hero-inner"><p className="hero-tagline"><span />{t.tagline}</p>
          <h1 id="hero-title">{t.title}<br /><em>{t.accent}</em></h1>
          <p className="hero-lead">{t.lead}</p>
          <div className="hero-actions"><a className="action action-primary" href="#trip-search">{t.plan}<span className="direction-arrow" aria-hidden="true">↗</span></a><a className="action action-outline" href="#destinations">{t.explore}</a></div>
        </div>
      </section>
      <div className="wrap search-wrap"><TripSearch locale={locale} destinations={searchDestinations} /></div>
      {content.sections.map((section) => <div key={section}>{sections[section]}</div>)}
    </main>
</>;
}

function Testimonial({ quote, label }: { quote: string; label: string }) {
  return <figure className="testimonial"><blockquote>{quote}</blockquote><figcaption>{label}</figcaption></figure>;
}
