export type Locale = "fi" | "en";

export const intlLocale: Record<Locale, string> = {
  fi: "fi-FI",
  en: "en-GB",
};

export const ui = {
  fi: {
    description:
      "Pääkaupunkiseudun BJJ- ja lukkopaini-open matit yhdessä paikassa.",
    homeLabel: "openmats.fi, etusivu",
    languageLabel: "Kieli",
    skipLink: "Siirry tapahtumiin",
    heroTitle: "Löydä seuraava",
    heroOpenMat: "open mat.",
    heroLead:
      "Pääkaupunkiseudun BJJ- ja lukkopaini-open matit koottuna selkeäksi listaksi. Tarkista tiedot aina järjestäjän alkuperäisestä lähteestä.",
    heroAction: "Selaa tapahtumia",
    noticeLabel: "Tapahtumatietojen huomautus",
    lastChecked: "Tiedot on viimeksi koottu ja tarkistettu tekoälyn avulla",
    sourceReminder:
      "Ajantasaiset tiedot kannattaa tarkistaa järjestäjän sivuilta.",
    upcoming: "Tulevat open matit",
    viewLabel: "Tapahtumien näkymä",
    fullView: "Laaja",
    compactView: "Tiivis",
    priceUnknown: "Hinta ei tiedossa",
    formatUnknown: "Laji ei tiedossa",
    filterEyebrow: "Rajaa listaa",
    city: "Kaupunki",
    style: "Tyyli",
    price: "Hinta",
    all: "Kaikki",
    free: "Ilmainen",
    paid: "Maksullinen",
    unknown: "Ei tietoa",
    eventStyleLabel: "Open matin tyyli",
    available: "sallittu",
    unavailable: "ei sallittu",
    unknownFormat: "ei tietoa",
    unknownFormatNote: "Ei tietoa – tarkista järjestäjältä",
    cancelled: "Peruttu",
    rescheduled: "Siirretty",
    time: "Aika",
    venue: "Paikka",
    mapLink: "Avaa sijainti Google Mapsissa",
    audience: "Kenelle",
    organizerPage: "Järjestäjän sivu",
    organizerLink: "Järjestäjän sivuille",
    exceptions: "Poikkeukset",
    registrationRequired: "Ilmoittautuminen vaaditaan",
    opensNewTab: "avautuu uuteen välilehteen",
    dateAria: "Päivä",
    paginationLabel: "Tapahtumalistan sivut",
    previous: "Edellinen",
    next: "Seuraava",
    page: "Sivu",
    emptyTitle: "Ei osumia näillä rajauksilla.",
    emptyLead: "Kokeile toista kaupunkia, tyyliä tai hintaa.",
    privacyLink: "Tietosuoja ja yhteystiedot",
    footer:
      "Koontipalvelu ei järjestä tapahtumia. Varmista tiedot aina alkuperäisestä lähteestä.",
  },
  en: {
    description:
      "Brazilian jiu-jitsu and submission wrestling open mats across the Helsinki region.",
    homeLabel: "openmats.fi, home page",
    languageLabel: "Language",
    skipLink: "Skip to events",
    heroTitle: "Find your next",
    heroOpenMat: "open mat.",
    heroLead:
      "Brazilian jiu-jitsu and submission wrestling open mats across the Helsinki region, collected in one clear list. Always confirm the details on the organizer’s original page.",
    heroAction: "Browse events",
    noticeLabel: "Event information notice",
    lastChecked:
      "The details were last collected and checked with AI assistance on",
    sourceReminder:
      "Current details are worth checking on the organizer’s page.",
    upcoming: "Upcoming open mats",
    viewLabel: "Event view",
    fullView: "Full",
    compactView: "Compact",
    priceUnknown: "Price unknown",
    formatUnknown: "Style unknown",
    filterEyebrow: "Filter the list",
    city: "City",
    style: "Style",
    price: "Price",
    all: "All",
    free: "Free",
    paid: "Paid",
    unknown: "Unknown",
    eventStyleLabel: "Open mat style",
    available: "allowed",
    unavailable: "not allowed",
    unknownFormat: "unknown",
    unknownFormatNote: "Unknown – check with the organizer",
    cancelled: "Cancelled",
    rescheduled: "Rescheduled",
    time: "Time",
    venue: "Venue",
    mapLink: "Open location in Google Maps",
    audience: "Who can attend",
    organizerPage: "Organizer’s page",
    organizerLink: "Open organizer’s page",
    exceptions: "Exceptions",
    registrationRequired: "Registration required",
    opensNewTab: "opens in a new tab",
    dateAria: "Date",
    paginationLabel: "Event list pages",
    previous: "Previous",
    next: "Next",
    page: "Page",
    emptyTitle: "No events match these filters.",
    emptyLead: "Try another city, style, or price.",
    privacyLink: "Privacy and contact details",
    footer:
      "This listing service does not organize the events. Always confirm the details from the original source.",
  },
} as const;

export interface EventTranslation {
  title: string;
  priceNote: string;
  accessDescription: string;
  exceptionNote: string;
}

export const englishSeriesTranslations: Record<string, EventTranslation> = {
  "aogg-erottaja-sunday-nogi-open-mat": {
    title: "Open mat",
    priceNote: "Free of charge",
    accessDescription:
      "Open to practitioners from other clubs. No-gi only; reserve a spot in advance.",
    exceptionNote:
      "This session was absent from the weekly calendar. Confirm the time and visitor access with AOGG before travelling.",
  },
  "aogg-sornainen-colored-belts-nogi-open-mat": {
    title: "Open mat",
    priceNote: "Free of charge",
    accessDescription:
      "Open to coloured belts from other clubs. No-gi only; reserve a spot in advance.",
    exceptionNote:
      "This coloured belt session was absent from the weekly calendar. Confirm with AOGG before travelling.",
  },
  "buli-urhea-sunday-open-mat": {
    title: "Open mat",
    priceNote: "Open mat membership €25 per calendar year",
    accessDescription:
      "Contact Buli in advance before visiting or trying an open mat. Gi or no-gi.",
    exceptionNote: "Sunday sessions checked through 21 February 2027.",
  },
  "dojo-helsinki-saturday-nogi-open-mat": {
    title: "Open mat",
    priceNote: "Free of charge",
    accessDescription: "Open to all clubs and experience levels. No-gi attire.",
    exceptionNote:
      "The official timetable lists no exceptions. The regular Saturday open mat is 12:00–13:00.",
  },
  "gb-gym-monthly-open-mat": {
    title: "Open mat",
    priceNote: "Free of charge",
    accessDescription: "Open to all practitioners. Gi or no-gi.",
    exceptionNote: "No known exceptions.",
  },
  "hipko-metsala-women-open-mat-autumn-2026": {
    title: "Women's open mat",
    priceNote: "Free of charge",
    accessDescription:
      "Open to women who practise BJJ or submission wrestling at any club. Gi or no-gi. This is not a coached class or a trial session.",
    exceptionNote:
      "The official event announcement lists the exact autumn 2026 dates and times.",
  },
  "hjjk-saturday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state a visitor price",
    accessDescription: "Open to practitioners from other clubs.",
    exceptionNote:
      "The session is held only when no other event uses the Kaapelitehdas venue. Confirm the 10 and 31 October sessions in particular: the club's event calendar does not identify the venue for the events on those dates.",
  },
  "kilo-jiu-jitsu-saturday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state an open-mat visitor price",
    accessDescription: "Open to practitioners from other clubs.",
    exceptionNote: "Confirm attire and the visitor fee with the organizer.",
  },
  "loop-holiday-2026-27": {
    title: "Open mat",
    priceNote: "Price unknown",
    accessDescription: "Check visitor access with Loop.",
    exceptionNote:
      "Special session. Confirm visitor fees and attendance requirements with Loop.",
  },
  "kilo-masters-feb-2027": {
    title: "Masters open mat",
    priceNote: "Visitor fee unknown",
    accessDescription:
      "Check age limits and visitor eligibility with Kilo Jiu-Jitsu.",
    exceptionNote: "Confirm attire and the visitor fee with the organizer.",
  },
  "loop-boxing-day-2026": {
    title: "Open mat",
    priceNote: "Price unknown",
    accessDescription: "Check visitor access with Loop.",
    exceptionNote:
      "This Boxing Day session is listed on openmat.fi. Confirm the time and access with Loop before travelling.",
  },
  "loop-saturday-open-mat": {
    title: "Open mat",
    priceNote: "Free of charge",
    accessDescription: "Open to all practitioners. Gi or no-gi.",
    exceptionNote: "Saturday sessions checked through 20 February 2027.",
  },
  "mma-vantaa-sunday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state an open-mat visitor price",
    accessDescription:
      "Open to practitioners from other clubs. Arrive before the session starts because entry requires a member's door code.",
    exceptionNote:
      "The official Vantaa exception calendar lists no venue closure in the reviewed publication window. Attire is not specified.",
  },
  "takado-tuesday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state an open-mat visitor price",
    accessDescription:
      "Open to everyone. Enroll for the session through myClub.",
    exceptionNote:
      "The official timetable does not list dated exceptions. Attire is not specified.",
  },
  "takado-saturday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state an open-mat visitor price",
    accessDescription:
      "Open to everyone. Enroll for the session through myClub.",
    exceptionNote:
      "The official timetable does not list dated exceptions. Attire is not specified.",
  },
  "tk-sports-saturday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state an open-mat visitor price",
    accessDescription:
      "The timetable marks the session for all levels, but does not state whether practitioners from other clubs may attend. Confirm participation with TK Sports.",
    exceptionNote:
      "The official timetable lists the weekly session but notes that the schedule may change. Attire is not specified.",
  },
  "tundra-saturday-open-mat": {
    title: "Open mat",
    priceNote: "The source does not state an open-mat visitor price",
    accessDescription:
      "Open to members of other clubs. Contact the gym before visiting.",
    exceptionNote:
      "The gym’s pricing page asks visitors to get in touch before attending. This instruction is not limited to summer.",
  },
};

export const englishEventTranslationOverrides: Record<
  string,
  Partial<EventTranslation>
> = {};

export function getEventTranslation(
  locale: Locale,
  eventId: string,
  seriesId: string,
  finnish: EventTranslation,
): EventTranslation {
  if (locale === "fi") return finnish;

  const translation = englishSeriesTranslations[seriesId];
  if (!translation) {
    throw new Error(`Missing English event translation for ${seriesId}`);
  }
  return {
    ...translation,
    ...englishEventTranslationOverrides[eventId],
  };
}
