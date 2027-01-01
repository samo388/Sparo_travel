import { homeSections, type HomeContent, type HomeContentSource } from "./content";

const sample: HomeContent = {
  heroImage: "/travel/giza.webp",
  heroAlt: { en: "The Pyramids of Giza above golden desert dunes at dusk", ar: "أهرامات الجيزة فوق الكثبان الذهبية عند الغروب" },
  samplePackagePlaces: [
    { id: "sharm", name: { en: "Sharm El Sheikh", ar: "شرم الشيخ" }, image: "/travel/sharm.webp", alt: { en: "Turquoise Red Sea bay from a rocky headland", ar: "خليج فيروزي على ساحل البحر الأحمر" } },
    { id: "luxor", name: { en: "Luxor", ar: "الأقصر" }, image: "/travel/luxor.webp", alt: { en: "Sandstone columns at an ancient Luxor temple", ar: "أعمدة من الحجر الرملي في معبد قديم بالأقصر" } },
    { id: "siwa", name: { en: "Siwa Oasis", ar: "واحة سيوة" }, image: "/travel/siwa.webp", alt: { en: "A pale blue salt lake among Siwa’s desert dunes", ar: "بحيرة ملحية زرقاء بين كثبان سيوة" } },
  ],
  packages: [
    { id: "red-sea", destination: "sharm", name: { en: "Red Sea escape", ar: "استراحة على البحر الأحمر" }, days: { en: "4 days · 3 nights", ar: "٤ أيام · ٣ ليالٍ" }, price: 4850, services: { en: "Hotel stay · Breakfast · Airport transfers", ar: "إقامة فندقية · إفطار · انتقالات المطار" } },
    { id: "nile", destination: "luxor", name: { en: "Along the ancient Nile", ar: "على ضفاف النيل القديم" }, days: { en: "5 days · 4 nights", ar: "٥ أيام · ٤ ليالٍ" }, price: 7200, services: { en: "Hotel stay · Breakfast · Guided temple visits", ar: "إقامة فندقية · إفطار · زيارات للمعابد مع مرشد" } },
    { id: "oasis", destination: "siwa", name: { en: "Slow days in Siwa", ar: "أيام هادئة في سيوة" }, days: { en: "3 days · 2 nights", ar: "٣ أيام · ليلتان" }, price: 3900, services: { en: "Lodge stay · Breakfast · Oasis excursion", ar: "إقامة في نُزل · إفطار · جولة في الواحة" } },
  ],
  offers: [
    { name: { en: "A little longer by the Red Sea", ar: "وقت أطول على البحر الأحمر" }, detail: { en: "Illustrative offer for a four-night coastal stay.", ar: "عرض توضيحي لإقامة أربع ليالٍ على الساحل." }, ends: "2027-12-31" },
    { name: { en: "Winter in Upper Egypt", ar: "الشتاء في صعيد مصر" }, detail: { en: "An example of a past seasonal offer.", ar: "مثال لعرض موسمي سابق." }, ends: "2026-02-28" },
  ],
  testimonial: { en: "We wanted a relaxed pace, with enough time to discover each place. A mix of guided visits and free afternoons would make the trip our own.", ar: "أردنا رحلة هادئة تمنحنا وقتًا لاكتشاف كل مكان. والجمع بين الجولات مع مرشد والأوقات الحرة يجعل الرحلة أقرب إلى ما نحب." },
  sections: homeSections,
};

export const homeContentSource: HomeContentSource = {
  async getHomepage() { return sample; },
};
