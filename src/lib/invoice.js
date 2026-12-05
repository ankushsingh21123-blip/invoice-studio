// Pure invoice logic. All money is handled in integer paise to avoid float drift.

export const GST_RATES = [0, 5, 12, 18, 28];

export function toPaise(rupees) {
  const n = Number(rupees);
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * 100);
}

export function formatINR(paise) {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}Rs ${rupees.toLocaleString('en-IN')}.${rest}`;
}

export function validateItem(item) {
  const errors = {};
  if (typeof item.description !== 'string' || !item.description.trim()) errors.description = 'Description is required.';
  else if (item.description.trim().length > 80) errors.description = 'Max 80 characters.';
  const qty = Number(item.qty);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10000) errors.qty = 'Quantity must be a whole number from 1 to 10000.';
  const price = Number(item.price);
  if (!Number.isFinite(price) || price < 0 || price > 10000000) errors.price = 'Price must be between 0 and 1,00,00,000.';
  if (!GST_RATES.includes(Number(item.gst))) errors.gst = 'GST must be one of ' + GST_RATES.join(', ') + '.';
  return errors;
}

export function lineTotals(item) {
  const base = toPaise(item.price) * Number(item.qty);
  const tax = Math.round((base * Number(item.gst)) / 100);
  return { base, tax, total: base + tax };
}

export function invoiceTotals(items, discountPercent = 0) {
  const d = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  let subtotal = 0;
  let tax = 0;
  for (const it of items) {
    const l = lineTotals(it);
    const discounted = Math.round(l.base * (1 - d / 100));
    subtotal += discounted;
    tax += Math.round((discounted * Number(it.gst)) / 100);
  }
  return { subtotal, tax, total: subtotal + tax, discountPercent: d };
}

export function toCSV(items) {
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = [['Description', 'Qty', 'Unit price', 'GST %', 'Line total'].join(',')];
  for (const it of items) {
    const l = lineTotals(it);
    rows.push([esc(it.description.trim()), it.qty, Number(it.price).toFixed(2), it.gst, (l.total / 100).toFixed(2)].join(','));
  }
  return rows.join('\n');
}

export function loadDraft(storage) {
  try {
    const raw = storage.getItem('invoice-studio-draft');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.items)) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveDraft(storage, draft) {
  storage.setItem('invoice-studio-draft', JSON.stringify(draft));
}
