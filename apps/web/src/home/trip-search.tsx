import type { ReactNode } from "react";
import { Input, Select } from "@sparo/ui/components/travel";
import type { Locale } from "./locale";
import { messages } from "./messages";

export function TripSearch({ locale, suggestions }: { locale: Locale; suggestions: ReactNode }) {
  const t = messages[locale];
  return <div className="editorial-search" id="trip-search" tabIndex={-1}>
    <form action={`/${locale}/trip-search`} aria-label={t.searchHeading}>
      <label>{t.destination}<Input name="destination" type="search" list="trip-destinations"
        autoComplete="off" maxLength={100} placeholder={t.allDestinations} /></label>
      <label>{t.date}<Input name="date" type="date" /></label>
      <label>{t.type}<Select name="type">
        <option value="">{t.allTypes}</option>
        <option value="coast">{t.coast}</option><option value="culture">{t.culture}</option><option value="desert">{t.desert}</option>
      </Select></label>
      <button type="submit" className="action action-primary">{t.search}<span className="direction-arrow" aria-hidden="true">↗</span></button>
    </form>
    {suggestions}
  </div>;
}
