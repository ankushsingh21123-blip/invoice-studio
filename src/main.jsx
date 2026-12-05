import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GST_RATES, formatINR, invoiceTotals, lineTotals, loadDraft, saveDraft, toCSV, validateItem } from './lib/invoice.js';
import './style.css';

const blank = () => ({ id: crypto.randomUUID(), description: '', qty: 1, price: '', gst: 18 });

function App() {
  const saved = useMemo(() => loadDraft(window.localStorage), []);
  const [items, setItems] = useState(saved?.items?.length ? saved.items : [{ ...blank(), description: 'Website design', qty: 1, price: 25000 }]);
  const [discount, setDiscount] = useState(saved?.discount ?? 0);
  const [client, setClient] = useState(saved?.client ?? '');
  const [touched, setTouched] = useState(false);

  useEffect(() => saveDraft(window.localStorage, { items, discount, client }), [items, discount, client]);

  const errors = items.map(validateItem);
  const valid = errors.every((e) => Object.keys(e).length === 0) && items.length > 0;
  const totals = invoiceTotals(valid ? items : [], discount);

  const update = (id, patch) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const exportCSV = () => {
    setTouched(true);
    if (!valid) return;
    const url = URL.createObjectURL(new Blob([toCSV(items)], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'invoice.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main>
      <h1>Invoice Studio</h1>
      <p className="muted">Build an invoice with GST. Drafts save in this browser only. Demo data, no server.</p>
      <label>Client name
        <input value={client} onChange={(e) => setClient(e.target.value)} placeholder="Acme Pvt Ltd" maxLength={60} />
      </label>
      <table>
        <thead><tr><th>Description</th><th>Qty</th><th>Price (Rs)</th><th>GST %</th><th>Line total</th><th /></tr></thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={it.id}>
              <td>
                <input aria-label="Description" value={it.description} onChange={(e) => update(it.id, { description: e.target.value })} />
                {touched && errors[i].description && <small className="err">{errors[i].description}</small>}
              </td>
              <td>
                <input aria-label="Quantity" type="number" value={it.qty} onChange={(e) => update(it.id, { qty: e.target.value })} />
                {touched && errors[i].qty && <small className="err">{errors[i].qty}</small>}
              </td>
              <td>
                <input aria-label="Price" type="number" value={it.price} onChange={(e) => update(it.id, { price: e.target.value })} />
                {touched && errors[i].price && <small className="err">{errors[i].price}</small>}
              </td>
              <td>
                <select aria-label="GST rate" value={it.gst} onChange={(e) => update(it.id, { gst: Number(e.target.value) })}>
                  {GST_RATES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </td>
              <td>{Object.keys(errors[i]).length ? '-' : formatINR(lineTotals(it).total)}</td>
              <td><button onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} aria-label="Remove line">x</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row">
        <button onClick={() => setItems((xs) => [...xs, blank()])}>Add line</button>
        <label className="inline">Discount %
          <input type="number" min="0" max="100" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </label>
      </div>
      <section className="totals" aria-live="polite">
        <div><span>Subtotal</span><b>{formatINR(totals.subtotal)}</b></div>
        <div><span>GST</span><b>{formatINR(totals.tax)}</b></div>
        <div className="grand"><span>Total</span><b>{formatINR(totals.total)}</b></div>
      </section>
      <button className="primary" onClick={exportCSV}>Export CSV</button>
      {touched && !valid && <p className="err">Fix the highlighted lines before exporting.</p>}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
