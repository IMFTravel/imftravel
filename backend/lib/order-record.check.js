// Smallest thing that fails if the confirmation text breaks: node lib/order-record.check.js
const assert = require('assert');
const { buildConfirmation } = require('./order-record');

const order = {
  id: 'ord_1', booking_reference: 'IF3P3Z',
  total_amount: '177.22', total_currency: 'EUR', owner: { name: 'Duffel Airways' },
};
const offer = {
  slices: [{
    segments: [{
      departing_at: '2026-09-29T21:40:00', arriving_at: '2026-09-29T23:25:00',
      origin: { iata_code: 'IST' }, destination: { iata_code: 'LIN' },
      marketing_carrier: { iata_code: 'AZ', name: 'ITA' },
      marketing_carrier_flight_number: '7029',
      operating_carrier: { iata_code: 'TK', name: 'Turkish Airlines' },
      aircraft: { name: 'Airbus A321' },
    }],
  }],
};
const people = [
  { givenName: 'Rudolf', familyName: 'Schäfer', bornOn: '1970-01-01' },
  { givenName: 'Max', familyName: 'Mustermann', bornOn: '1980-01-01' },
];

const de = buildConfirmation({ order, offer, people, lang: 'de-DE', isTest: true });
assert(de.subject.includes('IF3P3Z'), 'booking reference must be in the subject');
assert(de.body.includes('Widerrufsrecht'), 'German mail must carry the withdrawal notice');
assert(de.body.includes('Testzugang'), 'test bookings must say so');
assert(de.body.includes('Rudolf Schäfer') && de.body.includes('Max Mustermann'), 'all travellers');
assert(de.body.includes('177.22 EUR'), 'price with currency');
assert(de.body.includes('HRB 732577'), 'seller identity');

// Route line: date, both airports, flight number, aircraft, and the real operator.
assert(de.body.includes('2026-09-29 21:40 IST → 23:25 LIN'), 'route with date and times');
assert(de.body.includes('AZ 7029'), 'flight number');
assert(de.body.includes('Airbus A321'), 'aircraft');
assert(de.body.includes('operated by Turkish Airlines'), 'codeshare must name the operator');

// Live bookings must NOT claim to be tests.
assert(!buildConfirmation({ order, offer, people, lang: 'de', isTest: false }).body.includes('Testzugang'));

// Language choice, with English as the fallback for the other 38.
assert(buildConfirmation({ order, offer, people, lang: 'ru-RU' }).body.includes('Пассажиры'));
assert(buildConfirmation({ order, offer, people, lang: 'ja-JP' }).body.includes('Travellers'));
assert(buildConfirmation({ order, offer, people, lang: undefined }).body.includes('Travellers'));

console.log('order-record: ok');
