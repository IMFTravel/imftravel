import { useState } from 'react';
import { card, titleStyle, subStyle, Button } from './ui.jsx';

// Imprint and privacy notice. German is the binding version (§ 5 DDG, § 18 MStV,
// Art. 13 DSGVO); the English text is a courtesy translation. Company data taken
// from the register entry of IMFINITY GmbH.
const COMPANY = {
  name: 'IMFINITY GmbH',
  street: 'Rochenweg 2',
  city: '70378 Stuttgart',
  country: 'Deutschland',
  phone: '0711 93964900',
  fax: '0711 50461536',
  mail: 'info@imfinity.de',
  boss: 'Rudolf Schäfer',
  court: 'Amtsgericht Stuttgart',
  hrb: 'HRB 732577',
  vat: 'DE269066903',
};

const IMPRINT = {
  de: [
    ['Angaben gemäß § 5 DDG', [
      `${COMPANY.name}`,
      `${COMPANY.street}, ${COMPANY.city}, ${COMPANY.country}`,
      `Telefon: ${COMPANY.phone} · Telefax: ${COMPANY.fax}`,
      `E-Mail: ${COMPANY.mail}`,
    ]],
    ['Vertretung und Register', [
      `Geschäftsführer: ${COMPANY.boss}`,
      `Registergericht: ${COMPANY.court} · ${COMPANY.hrb}`,
      `Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: ${COMPANY.vat}`,
    ]],
    ['Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV', [
      `${COMPANY.boss}, ${COMPANY.street}, ${COMPANY.city}`,
    ]],
    ['Verbraucherstreitbeilegung', [
      'Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
      'Plattform der EU-Kommission zur Online-Streitbeilegung: ec.europa.eu/consumers/odr',
    ]],
    ['CHECK24.net Partnerprogramm', [
      'Wir nehmen am CHECK24.net Partnerprogramm teil. Auf unseren Seiten werden iFrame-Buchungsmasken und andere Werbemittel eingebunden, an denen wir über Transaktionen, zum Beispiel durch Leads und Sales, eine Werbekostenerstattung erhalten können.',
      'Weitere Informationen zur Datennutzung durch CHECK24.net erhalten Sie in der Datenschutzerklärung von CHECK24.net (www.check24.net).',
    ]],
    ['Hinweis zu Partnerlinks', [
      'Auf dieser Seite befinden sich Werbe- und Partnerlinks. Sie sind als „Anzeige · Partnerlink" gekennzeichnet. Kommt über einen solchen Link ein Vertrag zustande, erhalten wir eine Provision. Für Sie ändert sich der Preis dadurch nicht.',
    ]],
    ['Quellen und Lizenzen', [
      'Die Lichtpunkte auf dem Globus beruhen auf Ortsdaten von GeoNames (geonames.org), lizenziert unter Creative Commons Attribution 4.0 (CC BY 4.0).',
      'Die Erdtexturen stammen aus dem Bildmaterial der NASA und sind gemeinfrei.',
    ]],
    ['Haftung für Inhalte und Links', [
      'Für eigene Inhalte auf diesen Seiten sind wir nach den allgemeinen Gesetzen verantwortlich. Für die Inhalte verlinkter externer Seiten sind deren Betreiber verantwortlich. Zum Zeitpunkt der Verlinkung waren keine Rechtsverstöße erkennbar; bei Bekanntwerden von Rechtsverletzungen entfernen wir solche Links umgehend.',
    ]],
  ],
  en: [
    ['Provider identification (§ 5 DDG)', [
      `${COMPANY.name}`,
      `${COMPANY.street}, ${COMPANY.city}, Germany`,
      `Phone: ${COMPANY.phone} · Fax: ${COMPANY.fax}`,
      `E-mail: ${COMPANY.mail}`,
    ]],
    ['Representation and register', [
      `Managing director: ${COMPANY.boss}`,
      `Register court: ${COMPANY.court} · ${COMPANY.hrb}`,
      `VAT identification number (§ 27a UStG): ${COMPANY.vat}`,
    ]],
    ['Responsible for the content (§ 18 (2) MStV)', [
      `${COMPANY.boss}, ${COMPANY.street}, ${COMPANY.city}, Germany`,
    ]],
    ['Consumer dispute resolution', [
      'We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.',
      'European Commission platform for online dispute resolution: ec.europa.eu/consumers/odr',
    ]],
    ['CHECK24.net partner programme', [
      'We take part in the CHECK24.net partner programme. Our pages embed iFrame booking forms and other advertising material through which we may receive a commission on transactions such as leads and sales.',
      'Further information on data use by CHECK24.net is available in the CHECK24.net privacy policy (www.check24.net).',
    ]],
    ['Note on partner links', [
      'This site contains advertising and partner links, labelled “Advertisement · partner link”. If a contract is concluded through such a link, we receive a commission. Your price does not change because of it.',
    ]],
    ['Sources and licences', [
      'The lights on the globe are based on place data from GeoNames (geonames.org), licensed under Creative Commons Attribution 4.0 (CC BY 4.0).',
      'The Earth textures are NASA imagery and are in the public domain.',
    ]],
    ['Liability for content and links', [
      'We are responsible for our own content under the general laws. The operators of linked external sites are responsible for their content. No infringements were apparent when the links were set; we remove such links immediately once we learn of an infringement.',
    ]],
  ],
};

const PRIVACY = {
  de: [
    ['Verantwortlicher', [
      `${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}`,
      `E-Mail: ${COMPANY.mail} · Telefon: ${COMPANY.phone}`,
      'Einen Datenschutzbeauftragten haben wir nicht bestellt, da die gesetzlichen Voraussetzungen dafür nicht vorliegen.',
    ]],
    ['Keine Cookies, keine Analyse, kein Tracking', [
      'Diese Website setzt keine Cookies und speichert nichts im Local Storage Ihres Browsers. Wir verwenden keine Analyse-Werkzeuge, keine Zählpixel und keine Werbenetzwerke.',
      'Schriften und Flaggensymbole liegen auf unserem eigenen Server. Es werden keine Google Fonts oder vergleichbare Dienste geladen, Ihre IP-Adresse wird also nicht an Dritte übertragen, nur weil die Seite dargestellt wird.',
      'Ihre Suchanfragen bleiben ausschließlich im Speicher des geöffneten Browser-Tabs. Schließen Sie den Tab, sind sie verschwunden — auch für uns.',
    ]],
    ['Server-Logdateien', [
      'Unser Hosting-Dienstleister ist die Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, USA. Beim Abruf der Seite werden technische Zugriffsdaten verarbeitet: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Browsertyp und Betriebssystem.',
      'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO — unser berechtigtes Interesse am sicheren und störungsfreien Betrieb. Die Übermittlung in die USA erfolgt auf Grundlage der Standardvertragsklauseln der EU-Kommission.',
    ]],
    ['Flugsuche und Flugbuchung', [
      'Für die Flugsuche übermitteln wir Ihre Suchdaten — Abflug- und Zielort, Datum, Anzahl der Reisenden und Alter der Kinder — an die Duffel Ltd., 1 Finsbury Market, London EC2A 2BN, Vereinigtes Königreich, die die Anfragen an die Fluggesellschaften weiterleitet.',
      'Bei einer Buchung kommen die für die Ticketausstellung notwendigen Angaben hinzu: Vor- und Nachname, Geburtsdatum, Geschlecht, E-Mail-Adresse und Telefonnummer. Diese Daten gehen an die Duffel Ltd. und an die gebuchte Fluggesellschaft.',
      'Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO — die Durchführung vorvertraglicher Maßnahmen und des Vertrages. Ohne diese Angaben kann kein Flug gebucht werden. Für das Vereinigte Königreich liegt ein Angemessenheitsbeschluss der EU-Kommission vor.',
    ]],
    ['Partnerlinks', [
      'Klicken Sie auf einen als „Anzeige · Partnerlink" gekennzeichneten Link, verlassen Sie unsere Seite. Ab diesem Moment gilt die Datenschutzerklärung des Partners; der Partner kann dort eigene Cookies setzen, um einen Vertragsabschluss uns zuzuordnen.',
      'Wir erhalten vom Partner keine personenbezogenen Daten, sondern nur die Information, dass über unsere Seite ein Abschluss zustande kam.',
    ]],
    ['Kontaktaufnahme', [
      'Schreiben Sie uns per E-Mail, verarbeiten wir Ihre Angaben zur Bearbeitung der Anfrage. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b bzw. lit. f DSGVO. Wir löschen die Daten, wenn sie nicht mehr erforderlich sind und keine gesetzlichen Aufbewahrungsfristen entgegenstehen.',
    ]],
    ['Speicherdauer', [
      'Zugriffsdaten werden kurzfristig gespeichert und dann gelöscht. Buchungsdaten bewahren wir so lange auf, wie es handels- und steuerrechtliche Pflichten verlangen (in der Regel sechs bzw. zehn Jahre).',
    ]],
    ['Ihre Rechte', [
      'Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit sowie das Recht, einer Verarbeitung auf Grundlage berechtigter Interessen zu widersprechen (Art. 15 bis 21 DSGVO).',
      'Außerdem können Sie sich bei einer Aufsichtsbehörde beschweren. Für uns zuständig: Landesbeauftragter für den Datenschutz und die Informationsfreiheit Baden-Württemberg, Lautenschlagerstraße 20, 70173 Stuttgart.',
      'Eine automatisierte Entscheidungsfindung oder ein Profiling findet nicht statt.',
    ]],
  ],
  en: [
    ['Controller', [
      `${COMPANY.name}, ${COMPANY.street}, ${COMPANY.city}, Germany`,
      `E-mail: ${COMPANY.mail} · Phone: ${COMPANY.phone}`,
      'We have not appointed a data protection officer, as the legal requirements for doing so are not met.',
    ]],
    ['No cookies, no analytics, no tracking', [
      'This website sets no cookies and stores nothing in your browser’s local storage. We use no analytics tools, no tracking pixels and no advertising networks.',
      'Fonts and flag icons are served from our own server. No Google Fonts or similar services are loaded, so your IP address is not passed to third parties merely to display the page.',
      'Your searches stay in the memory of the open browser tab. Close the tab and they are gone — for us as well.',
    ]],
    ['Server log files', [
      'Our hosting provider is Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, USA. When the page is requested, technical access data is processed: IP address, date and time, the address requested, browser type and operating system.',
      'The legal basis is Art. 6(1)(f) GDPR — our legitimate interest in secure and reliable operation. Transfer to the USA is based on the European Commission’s standard contractual clauses.',
    ]],
    ['Flight search and booking', [
      'For the flight search we send your search data — origin and destination, dates, number of travellers and children’s ages — to Duffel Ltd., 1 Finsbury Market, London EC2A 2BN, United Kingdom, which passes the request on to the airlines.',
      'When you book, the details needed to issue the ticket are added: first and last name, date of birth, gender, e-mail address and phone number. These go to Duffel Ltd. and to the airline you booked.',
      'The legal basis is Art. 6(1)(b) GDPR — pre-contractual steps and performance of the contract. Without these details no flight can be booked. For the United Kingdom an adequacy decision of the European Commission is in place.',
    ]],
    ['Partner links', [
      'Clicking a link marked “Advertisement · partner link” takes you off our site. From that moment the partner’s privacy policy applies; the partner may set its own cookies to attribute a contract to us.',
      'We receive no personal data from the partner, only the information that a contract was concluded through our site.',
    ]],
    ['Contacting us', [
      'If you write to us by e-mail, we process your details to handle the enquiry. The legal basis is Art. 6(1)(b) or (f) GDPR. We erase the data once it is no longer needed and no statutory retention period applies.',
    ]],
    ['Retention', [
      'Access data is stored briefly and then deleted. Booking data is kept for as long as commercial and tax law require (as a rule six or ten years).',
    ]],
    ['Your rights', [
      'You have the right to access, rectification, erasure, restriction of processing and data portability, and the right to object to processing based on legitimate interests (Art. 15 to 21 GDPR).',
      'You may also complain to a supervisory authority. The one responsible for us: Landesbeauftragter für den Datenschutz und die Informationsfreiheit Baden-Württemberg, Lautenschlagerstraße 20, 70173 Stuttgart, Germany.',
      'No automated decision-making or profiling takes place.',
    ]],
  ],
};

// Booking terms. Two things here are not optional once tickets are really sold:
// that transport contracts carry no right of withdrawal (§ 312g Abs. 2 Nr. 9 BGB),
// and the passenger-rights information under Regulation (EC) No 261/2004.
const TERMS = {
  de: [
    ['1. Wer wir sind und was wir tun', [
      `${COMPANY.name} betreibt die Website imftravel.de. Wir vermitteln Flüge und leiten bei Hotels, Mietwagen, Krediten und Versicherungen an Anbieter weiter.`,
      'Wir sind weder Luftfahrtunternehmen noch Reiseveranstalter. Der Beförderungsvertrag kommt ausschließlich zwischen Ihnen und der jeweiligen Fluggesellschaft zustande. Es gelten deren Beförderungsbedingungen und Tarifbestimmungen.',
    ]],
    ['2. Zustandekommen des Vertrages', [
      'Angebote auf dieser Seite sind freibleibend. Flugpreise und Verfügbarkeiten ändern sich laufend; ein angezeigtes Angebot gilt nur für kurze Zeit. Ist es abgelaufen, bieten wir Ihnen eine erneute Suche an.',
      'Mit dem Absenden der Buchung geben Sie ein verbindliches Angebot ab. Der Vertrag kommt zustande, wenn die Buchung von der Fluggesellschaft bestätigt wird. Sie erhalten die Bestätigung mit der Buchungsnummer unverzüglich per E-Mail (§ 312i Abs. 1 BGB).',
    ]],
    ['3. Preise und Zahlung', [
      'Angezeigt werden Endpreise einschließlich Steuern und Gebühren für die gewählte Reisendenzahl. Zusätzliche Leistungen der Fluggesellschaft — etwa aufgegebenes Gepäck oder Sitzplatzreservierung — sind nur enthalten, wenn sie ausgewiesen sind.',
      'Die Zahlung wird über einen Zahlungsdienstleister abgewickelt. Ihre Kartendaten werden direkt bei diesem eingegeben und erreichen unsere Server nicht.',
    ]],
    ['4. Kein Widerrufsrecht', [
      'Bei Verträgen über Beförderungsleistungen, die zu einem bestimmten Termin erbracht werden, besteht kein Widerrufsrecht (§ 312g Abs. 2 Nr. 9 BGB). Das gilt auch für Flugbuchungen über diese Seite.',
      'Ob und zu welchen Bedingungen eine Umbuchung oder Stornierung möglich ist, richtet sich allein nach dem Tarif der gebuchten Fluggesellschaft. Eine eigene Bearbeitungsgebühr erheben wir nicht.',
    ]],
    ['5. Namen, Ausweise, Einreise', [
      'Die Namen der Reisenden müssen genau mit dem Reisepass oder Personalausweis übereinstimmen. Nachträgliche Namensänderungen sind bei vielen Tarifen kostenpflichtig oder ausgeschlossen. Bitte prüfen Sie Ihre Angaben vor dem Absenden.',
      'Für gültige Reisedokumente, Visa, Gesundheits- und Einreisebestimmungen sind die Reisenden selbst verantwortlich.',
    ]],
    ['6. Fluggastrechte (Verordnung (EG) Nr. 261/2004)', [
      'Bei Nichtbeförderung, Annullierung oder großer Verspätung stehen Ihnen nach der Verordnung (EG) Nr. 261/2004 Ansprüche auf Betreuung, Erstattung oder Ausgleichszahlung zu. Diese Ansprüche richten sich gegen das ausführende Luftfahrtunternehmen, nicht gegen uns als Vermittler.',
      'Durchsetzungsstelle in Deutschland ist das Luftfahrt-Bundesamt, Hermann-Blenk-Straße 26, 38108 Braunschweig. Für Schlichtungen ist die söp — Schlichtungsstelle für den öffentlichen Personenverkehr e. V., Fasanenstraße 81, 10623 Berlin, zuständig.',
      'Nach der Verordnung (EG) Nr. 2111/2005 nennen wir Ihnen vor der Buchung das ausführende Luftfahrtunternehmen. Weicht es später ab, informiert Sie die Fluggesellschaft.',
    ]],
    ['7. Vermittlung weiterer Leistungen und Partnerlinks', [
      'In den Bereichen Hotels, Mietwagen, Kredite und Versicherungen leiten wir Sie über gekennzeichnete Partnerlinks an den jeweiligen Anbieter weiter. Der Vertrag kommt dort zustande, es gelten dessen Bedingungen.',
      'Kommt über einen solchen Link ein Vertrag zustande, erhalten wir eine Provision. Für Sie ändert sich der Preis dadurch nicht.',
    ]],
    ['8. Haftung', [
      'Für unsere Vermittlungstätigkeit haften wir nach den gesetzlichen Vorschriften. Für die Durchführung der Beförderung, für Leistungen der vermittelten Anbieter sowie für die Richtigkeit der von diesen gelieferten Angaben haften wir nicht.',
      'Die Haftung für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit sowie bei Vorsatz und grober Fahrlässigkeit bleibt unberührt.',
    ]],
    ['9. Anwendbares Recht und Streitbeilegung', [
      'Es gilt deutsches Recht. Gegenüber Verbrauchern gilt dies nur, soweit dadurch der Schutz zwingender Vorschriften des Aufenthaltsstaates nicht entzogen wird.',
      'Plattform der EU-Kommission zur Online-Streitbeilegung: ec.europa.eu/consumers/odr. Zur Teilnahme an einem Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle sind wir nicht bereit und nicht verpflichtet.',
    ]],
  ],
  en: [
    ['1. Who we are and what we do', [
      `${COMPANY.name} operates the website imftravel.de. We arrange flights and refer you on to providers for hotels, car hire, loans and insurance.`,
      'We are neither an airline nor a tour operator. The contract of carriage is concluded solely between you and the airline concerned, under its conditions of carriage and fare rules.',
    ]],
    ['2. Formation of the contract', [
      'Offers on this site are without obligation. Fares and availability change constantly; a displayed offer is valid only briefly. If it has expired, we offer you a fresh search.',
      'By submitting the booking you make a binding offer. The contract is formed when the airline confirms the booking. You receive the confirmation with the booking reference by e-mail without undue delay (§ 312i (1) German Civil Code).',
    ]],
    ['3. Prices and payment', [
      'Prices shown are final prices including taxes and charges for the number of travellers selected. Additional airline services such as checked baggage or seat reservation are included only where stated.',
      'Payment is handled by a payment service provider. Your card details are entered directly with that provider and never reach our servers.',
    ]],
    ['4. No right of withdrawal', [
      'Contracts for transport services to be supplied on a specific date carry no right of withdrawal (§ 312g (2) no. 9 German Civil Code). This applies to flight bookings made through this site.',
      'Whether a change or cancellation is possible, and on what terms, follows solely from the fare of the airline booked. We charge no handling fee of our own.',
    ]],
    ['5. Names, documents, entry requirements', [
      'Traveller names must match the passport or identity card exactly. Later name changes are chargeable or impossible under many fares. Please check your details before submitting.',
      'Travellers are themselves responsible for valid travel documents, visas, health and entry requirements.',
    ]],
    ['6. Air passenger rights (Regulation (EC) No 261/2004)', [
      'In the event of denied boarding, cancellation or long delay, Regulation (EC) No 261/2004 gives you rights to care, reimbursement or compensation. These claims lie against the operating air carrier, not against us as the intermediary.',
      'The enforcement body in Germany is the Luftfahrt-Bundesamt, Hermann-Blenk-Straße 26, 38108 Braunschweig. Conciliation is handled by söp — Schlichtungsstelle für den öffentlichen Personenverkehr e. V., Fasanenstraße 81, 10623 Berlin.',
      'Under Regulation (EC) No 2111/2005 we name the operating air carrier before you book. If it changes later, the airline informs you.',
    ]],
    ['7. Other services and partner links', [
      'In the hotels, car hire, loans and insurance sections we refer you to the respective provider through labelled partner links. The contract is concluded there, under that provider’s terms.',
      'If a contract is concluded through such a link, we receive a commission. Your price does not change because of it.',
    ]],
    ['8. Liability', [
      'We are liable for our intermediary activity under the general statutory provisions. We are not liable for the performance of the carriage, for the services of the providers we refer to, or for the accuracy of the information they supply.',
      'Liability for injury to life, body or health, and for intent and gross negligence, remains unaffected.',
    ]],
    ['9. Applicable law and dispute resolution', [
      'German law applies. Towards consumers this applies only in so far as it does not deprive them of the protection of mandatory provisions of their country of residence.',
      'European Commission platform for online dispute resolution: ec.europa.eu/consumers/odr. We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.',
    ]],
  ],
};

const PAGES = { privacy: PRIVACY, terms: TERMS, imprint: IMPRINT };
const HEADINGS = {
  privacy: { de: 'Datenschutzerklärung', en: 'Privacy notice' },
  terms: { de: 'Vermittlungs- und Buchungsbedingungen', en: 'Booking terms' },
  imprint: { de: 'Impressum', en: 'Imprint' },
};

export default function Legal({ page, lang, t, onClose }) {
  // German is binding; everyone who does not read German gets the English text.
  const [loc, setLoc] = useState(lang === 'DE' ? 'de' : 'en');
  const doc = (PAGES[page] || IMPRINT)[loc];

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 40, overflowY: 'auto',
      background: 'rgba(2,6,18,0.86)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
      padding: '70px 16px 40px',
    }}>
      <div style={{ ...card, maxWidth: 760, margin: '0 auto', padding: 'clamp(16px, 4vw, 28px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
          <div style={{ ...titleStyle, fontSize: 20, marginBottom: 0 }}>
            {(HEADINGS[page] || HEADINGS.imprint)[loc]}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button kind="secondary" onClick={() => setLoc(loc === 'de' ? 'en' : 'de')}>
              {loc === 'de' ? 'English' : 'Deutsch'}
            </Button>
            <Button kind="secondary" onClick={onClose}>✕ {t.close}</Button>
          </div>
        </div>

        {doc.map(([heading, lines]) => (
          <section key={heading} style={{ marginBottom: 18 }}>
            <h3 style={{ color: '#dcefff', fontSize: 15, fontWeight: 700, margin: '0 0 6px' }}>{heading}</h3>
            {lines.map((line, i) => (
              <p key={i} style={{ ...subStyle, fontSize: 13, lineHeight: 1.55, margin: '0 0 6px' }}>{line}</p>
            ))}
          </section>
        ))}

        {loc === 'en' && (
          <p style={{ ...subStyle, fontSize: 12, marginTop: 4 }}>
            This is a courtesy translation. In case of doubt the German version prevails.
          </p>
        )}
      </div>
    </div>
  );
}
