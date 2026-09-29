// Live partner links, copied unchanged from the partner's own back office.
// Tarifcheck forbids editing their links (AGB §11, contractual penalty), so these
// strings must never be rewritten, shortened or given extra parameters here —
// if a link needs to change, take the new one from the back office.
// Partner-ID 193748 · TARIFCHECK24 GmbH, Wentorf.
const TC = (deep) => `https://a.partner-versicherung.de/click.php?partner_id=193748&ad_id=15&deep=${deep}`;

export const TARIFCHECK = {
  name: 'Tarifcheck.de',
  // Loans
  kredit: TC('kredit'),
  baufinanzierung: TC('baufinanzierung'),
  // Finance — aus dem Back Office am 26.09.2026 geholt, slugs genau wie dort:
  // `girokonto` und `kreditkarten` (Plural!).
  girokonto: TC('girokonto'),
  kreditkarte: TC('kreditkarten'),
  // Insurance
  haftpflicht: TC('haftpflichtversicherung'),
  krankenzusatz: TC('krankenzusatzversicherung'),
  kfz: TC('kfz-versicherung'),
  motorrad: TC('motorradversicherung'),
};


// CHECK24-Partnerprogramm — Partner-ID 1178140, freigeschaltet 25.09.2026.
// Direktlinks am 26.09.2026 WÖRTLICH aus dem Back Office kopiert. Betreiber ist
// dieselbe TARIF CHECK24 GmbH wie bei Tarifcheck, also gilt dasselbe Verbot:
// diese Strings nie umschreiben, kürzen oder um Parameter ergänzen.
// Warum CHECK24 und nicht Expedia bei Mietwagen/Pauschalreise: 7 % vom Verkauf
// statt bis zu 4 %, und die Provision kommt beim Verkauf, nicht erst nach der Reise.
export const CHECK24 = {
  name: 'CHECK24',
  mietwagen: 'https://a.check24.net/misc/click.php?pid=1178140&aid=18&deep=mietwagen-preisvergleich&cat=10',
  pauschalreise: 'https://a.check24.net/misc/click.php?pid=1178140&aid=18&deep=pauschalreisen-vergleich&cat=9',
  strom: 'https://a.check24.net/misc/click.php?pid=1178140&aid=18&deep=stromanbieter-wechseln&cat=1',
  gas: 'https://a.check24.net/misc/click.php?pid=1178140&aid=18&deep=gasanbieter-wechseln&cat=3',
  dsl: 'https://a.check24.net/misc/click.php?pid=1178140&aid=18&deep=dsl-anbieterwechsel&cat=4',
};

// What we show where: the key in `t.partnerLinks` gives the label.
export const LOAN_PARTNER_LINKS = [
  { key: 'kredit', url: TARIFCHECK.kredit },
  { key: 'kreditkarte', url: TARIFCHECK.kreditkarte },
  { key: 'girokonto', url: TARIFCHECK.girokonto },
  { key: 'baufinanzierung', url: TARIFCHECK.baufinanzierung },
];

export const INSURANCE_PARTNER_LINKS = [
  { key: 'krankenzusatz', url: TARIFCHECK.krankenzusatz },
  { key: 'haftpflicht', url: TARIFCHECK.haftpflicht },
  { key: 'kfz', url: TARIFCHECK.kfz },
  { key: 'motorrad', url: TARIFCHECK.motorrad },
];


// Expedia Group Travel Creator Program — Bewerbung am 23.09.2026 angenommen.
// Anders als bei Tarifcheck/CHECK24 baut man die Links hier selbst: genau so
// macht es auch der hauseigene Link Builder. camref ist unsere Kennung,
// creativeref das Werbemittel, landingPage die Zielseite als Parameter.
// Am 29.09.2026 im Browser geprüft: /Flights-Search landet auf expedia.de/Fluege.
const EXP = (path) =>
  'https://www.expedia.com/affiliate?siteid=1&landingPage='
  + encodeURIComponent('https://www.expedia.de' + path)
  + '&camref=1110lQI5P&creativeref=1100l86803';

export const EXPEDIA = {
  name: 'Expedia',
  flug: EXP('/Flights-Search'),
  hotel: EXP('/Hotel-Search'),
  paket: EXP('/Vacation-Packages'),
  mietwagen: EXP('/Cars'),
  erlebnisse: EXP('/things-to-do'),
};

// Flüge: solange der Buchungsanbieter im Testmodus läuft, ist das der einzige
// Kanal im Flugbereich, der wirklich zahlt.
export const FLIGHT_PARTNER_LINKS = [
  { key: 'flug', url: EXPEDIA.flug },
  { key: 'paket', url: EXPEDIA.paket },
];


// Trip.com Affiliate — AID 7171410, am 29.09.2026 per Mail als aktiv bestätigt.
// Links aus dem Link-Generator des Partnerkontos (Standort «Imfinity GmbH»),
// wörtlich übernommen. API bietet Trip.com auf unserer Stufe nicht an, daher
// laufen Suche und Buchung dort, nicht bei uns.
export const TRIPCOM = {
  name: 'Trip.com',
  flug: 'https://www.trip.com/flights/?Allianceid=7171410&SID=263899721&trip_sub1=&trip_sub3=D20016502',
  hotel: 'https://www.trip.com/hotels/?Allianceid=7171410&SID=263899721&trip_sub1=&trip_sub3=D20016502',
};
