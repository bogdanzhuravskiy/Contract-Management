import { useState } from "react";
import Message from "../components/Message";
import PaymentForm from "../components/PaymentForm";
import PaymentsTable from "../components/PaymentsTable";
import { useFetch } from "../useFetch";
import { formatMoney, matches } from "../utils";

const Payments = () => {
  const { data: payments, error, reload } = useFetch("/payments");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [form, setForm] = useState(null);

  if (!payments) return <Message error={error} />;

  const visible = payments.filter(
    ({ date, contractNumber, clientName, note }) =>
      (!from || date >= from) &&
      (!to || date <= to) &&
      matches(query, contractNumber, clientName, note)
  );
  const total = visible.reduce((sum, { amount }) => sum + amount, 0);

  const handleSaved = () => {
    setForm(null);
    reload();
  };

  return (
    <>
      <div className="page__head">
        <h1>Платежі</h1>
        <button type="button" className="btn btn--primary" onClick={() => setForm({})}>
          Додати платіж
        </button>
      </div>

      <div className="filters">
        <input
          type="search"
          aria-label="Пошук платежів"
          placeholder="Пошук за договором, клієнтом"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label>
          з
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          до
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      <PaymentsTable
        payments={visible}
        emptyText={payments.length ? "Нічого не знайдено." : "Платежів ще немає."}
        onEdit={(payment) => setForm({ payment })}
      />
      {visible.length > 0 && (
        <p className="total">
          Разом: <b>{formatMoney(total)}</b>
        </p>
      )}

      {form && (
        <PaymentForm payment={form.payment} onClose={() => setForm(null)} onSaved={handleSaved} />
      )}
    </>
  );
};

export default Payments;
