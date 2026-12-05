import test from 'node:test';
import assert from 'node:assert/strict';
import { toPaise, formatINR, validateItem, lineTotals, invoiceTotals, toCSV, loadDraft, saveDraft } from '../src/lib/invoice.js';

const item = (o = {}) => ({ description: 'Design work', qty: 2, price: 1500, gst: 18, ...o });
const memory = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } }; };

test('toPaise avoids float drift', () => {
  assert.equal(toPaise(0.1 + 0.2), 30);
  assert.equal(toPaise('19.99'), 1999);
  assert.ok(Number.isNaN(toPaise('abc')));
});

test('formatINR uses Indian grouping', () => {
  assert.equal(formatINR(123456789), 'Rs 12,34,567.89');
  assert.equal(formatINR(5), 'Rs 0.05');
});

test('validateItem accepts a good item and flags bad fields', () => {
  assert.deepEqual(validateItem(item()), {});
  const e = validateItem({ description: ' ', qty: 1.5, price: -1, gst: 7 });
  assert.deepEqual(Object.keys(e).sort(), ['description', 'gst', 'price', 'qty']);
});

test('lineTotals computes base, tax and total in paise', () => {
  assert.deepEqual(lineTotals(item()), { base: 300000, tax: 54000, total: 354000 });
});

test('invoiceTotals applies discount before tax and clamps it', () => {
  const t = invoiceTotals([item()], 10);
  assert.equal(t.subtotal, 270000);
  assert.equal(t.tax, 48600);
  assert.equal(t.total, 318600);
  assert.equal(invoiceTotals([item()], 500).total, 0);
  assert.equal(invoiceTotals([item()], -5).discountPercent, 0);
});

test('toCSV escapes quotes in descriptions', () => {
  const csv = toCSV([item({ description: 'Logo "v2"' })]);
  assert.match(csv, /"Logo ""v2"""/);
  assert.equal(csv.split('\n').length, 2);
});

test('drafts round trip and bad data is ignored', () => {
  const s = memory();
  assert.equal(loadDraft(s), null);
  saveDraft(s, { items: [item()], discount: 5 });
  assert.equal(loadDraft(s).discount, 5);
  s.setItem('invoice-studio-draft', '{not json');
  assert.equal(loadDraft(s), null);
});
