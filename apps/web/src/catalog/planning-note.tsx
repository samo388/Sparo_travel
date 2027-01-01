import { travelDate, type Locale } from "../home/locale";
import { messages } from "../home/messages";
import { tripPreferences } from "../home/trip-planning";
import { queryValue, type SearchParams } from "./query";

export function PlanningNote({ locale, query }: { locale: Locale; query: SearchParams }) {
  const preferences = tripPreferences(queryValue(query, "date", 10), queryValue(query, "type", 15));
  if (!(preferences.date || preferences.type)) return null;
  const t = messages[locale];
  return <aside className="planning-note">
    {preferences.date && <p>{t.sampleDate} · {travelDate(preferences.date, locale)}</p>}
    {preferences.type && <p>{t.type} · {t[preferences.type]}</p>}
    <p>{t.checkDate}</p>
  </aside>;
}
