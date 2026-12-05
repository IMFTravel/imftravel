const fetch = require('node-fetch');

// A booked flight has to leave two traces: a confirmation in the traveller's inbox
// (§ 312i Abs. 1 Nr. 3 BGB wants it "unverzüglich") and a copy in ours, which is the
// order record until there is a reason to run a database. If mail is not configured
// or fails, the order still went through — we log it in full so nothing is lost.

const SELLER = [
  'IMFINITY GmbH · Rochenweg 2 · 70378 Stuttgart',
  'Geschäftsführer: Rudolf Schäfer · Amtsgericht Stuttgart HRB 732577',
  'USt-IdNr. DE269066903 · Telefon 0711 93964900 · info@imfinity.de',
].join('\n');

const TEXT = {
  de: {
    subject: (ref) => `Ihre Buchung ${ref} — IMFtravel`,
    hello: 'vielen Dank für Ihre Buchung. Hiermit bestätigen wir Ihren Auftrag.',
    ref: 'Buchungsnummer',
    airline: 'Fluggesellschaft',
    trip: 'Ihre Reise',
    travellers: 'Reisende',
    total: 'Gesamtpreis',
    test: 'HINWEIS: Diese Buchung wurde im Testzugang erstellt. Es wurde kein Ticket '
      + 'ausgestellt und nichts abgebucht.',
    withdrawal: 'Bei Verträgen über Beförderungsleistungen besteht kein Widerrufsrecht '
      + '(§ 312g Abs. 2 Nr. 9 BGB). Es gelten die Beförderungsbedingungen der '
      + 'ausführenden Fluggesellschaft.',
    bye: 'Bei Fragen antworten Sie einfach auf diese E-Mail.',
  },
  en: {
    subject: (ref) => `Your booking ${ref} — IMFtravel`,
    hello: 'thank you for your booking. This message confirms your order.',
    ref: 'Booking reference',
    airline: 'Airline',
    trip: 'Your trip',
    travellers: 'Travellers',
    total: 'Total price',
    test: 'NOTE: this booking was created with test access. No ticket was issued and '
      + 'nothing was charged.',
    withdrawal: 'Contracts for passenger transport carry no right of withdrawal '
      + '(§ 312g (2) no. 9 German Civil Code). The conditions of carriage of the '
      + 'operating airline apply.',
    bye: 'If you have any questions, simply reply to this e-mail.',
  },
  ru: {
    subject: (ref) => `Ваше бронирование ${ref} — IMFtravel`,
    hello: 'благодарим за бронирование. Настоящим подтверждаем ваш заказ.',
    ref: 'Номер бронирования',
    airline: 'Авиакомпания',
    trip: 'Маршрут',
    travellers: 'Пассажиры',
    total: 'Итого',
    test: 'ВНИМАНИЕ: бронирование создано в тестовом доступе. Билет не выписан, '
      + 'деньги не списаны.',
    withdrawal: 'На договоры перевозки право отказа не распространяется '
      + '(§ 312g абз. 2 п. 9 ГГУ). Действуют условия перевозки фактического '
      + 'перевозчика.',
    bye: 'По любым вопросам просто ответьте на это письмо.',
  },
};

const pickText = (lang) => TEXT[String(lang || '').slice(0, 2).toLowerCase()] || TEXT.en;

const when = (iso) => String(iso || '').replace('T', ' ').slice(0, 16);

// "29.09.2026 21:40 IST → 23:25 LIN · SU 1120 · Aeroflot · Airbus A320"
function itinerary(offer) {
  return (offer.slices || []).flatMap((slice) =>
    (slice.segments || []).map((s) => {
      const flight = [s.marketing_carrier?.iata_code, s.marketing_carrier_flight_number]
        .filter(Boolean).join(' ');
      const operated = s.operating_carrier?.iata_code
        && s.operating_carrier.iata_code !== s.marketing_carrier?.iata_code
        ? ` (operated by ${s.operating_carrier.name})`
        : '';
      return '  ' + [
        `${when(s.departing_at)} ${s.origin?.iata_code} → ${when(s.arriving_at).slice(11)} ${s.destination?.iata_code}`,
        flight,
        s.marketing_carrier?.name,
        s.aircraft?.name,
      ].filter(Boolean).join(' · ') + operated;
    })).join('\n');
}

function buildConfirmation({ order, offer, people, lang, isTest }) {
  const t = pickText(lang);
  const names = people.map((p) => `${p.givenName} ${p.familyName}`).join(', ');
  const body = [
    `${t.hello}`,
    '',
    `${t.ref}: ${order.booking_reference}`,
    `${t.airline}: ${order.owner?.name || ''}`,
    '',
    `${t.trip}:`,
    itinerary(offer),
    '',
    `${t.travellers}: ${names}`,
    `${t.total}: ${order.total_amount} ${order.total_currency}`,
    '',
    isTest ? `${t.test}\n` : '',
    t.withdrawal,
    '',
    t.bye,
    '',
    '—',
    SELLER,
    'https://imftravel.de',
  ].filter((line) => line !== null).join('\n');
  return { subject: t.subject(order.booking_reference), body };
}

async function recordOrder({ order, offer, people, contact, lang, isTest }) {
  const { subject, body } = buildConfirmation({ order, offer, people, lang, isTest });

  // The log line is the backstop: it survives even when mail is down.
  console.log('ORDER ' + JSON.stringify({
    at: new Date().toISOString(),
    test: isTest,
    orderId: order.id,
    bookingReference: order.booking_reference,
    total: order.total_amount,
    currency: order.total_currency,
    airline: order.owner?.name,
    email: contact.email,
    phone: contact.phone,
    passengers: people.map((p) => `${p.givenName} ${p.familyName} ${p.bornOn}`),
  }));

  // One provider, one function. If the sender is switched to an EU one (Brevo, Mailjet
  // — one processor less to name in the Datenschutzerklärung), only this block changes.
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from) {
    console.warn('order confirmation not sent: RESEND_API_KEY or MAIL_FROM missing');
    return { sent: false, reason: 'not_configured' };
  }
  try {
    const copyTo = process.env.ORDER_COPY_TO;
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [contact.email],
        ...(copyTo ? { bcc: [copyTo] } : {}),   // our own copy is the order record
        subject,
        text: body,
      }),
    });
    if (!resp.ok) throw new Error(`${resp.status} ${await resp.text()}`);
    return { sent: true };
  } catch (err) {
    // Never fail the booking over a mail problem: the ticket is already issued.
    console.error('order confirmation failed:', err.message);
    return { sent: false, reason: 'send_failed' };
  }
}

module.exports = { recordOrder, buildConfirmation };
