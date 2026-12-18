import { useState } from "react";
import Message from "../components/Message";
import PaymentForm from "../components/PaymentForm";
import PaymentsTable from "../components/PaymentsTable";
import SearchInput from "../components/SearchInput";
import { useList } from "../useList";
import { formatMoney } from "../utils";

const Payments = () => {
  const list = useList("/payments");
  const [form, setForm] = useState(null);

  if (!list.data) return <Message error={list.error} />;

  const handleSaved = () => {
    setForm(null);
    list.reload();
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
        <SearchInput
          aria-label="Пошук платежів"
          name="paymentSarch"
          placeholder="Пошук за договором, клієнтом"
          value={list.params.get("search") || ""}
          onChange={(search) => list.change({ search })}
        />
        <label>
          з
          <input
            type="date"
            name="startDate"
            value={list.params.get("from") || ""}
            onChange={(e) => list.change({ from: e.target.value })}
          />
        </label>
        <label>
          до
          <input
            type="date"
            name="endDate"
            value={list.params.get("to") || ""}
            onChange={(e) => list.change({ to: e.target.value })}
          />
        </label>
      </div>

      <PaymentsTable
        list={list}
        emptyText="Платежів ще немає."
        onEdit={(payment) => setForm({ payment })}
      />
      {list.data.total > 0 && (
        <p className="total">
          Разом: <b>{formatMoney(list.data.amount)}</b>
        </p>
      )}

      {form && (
        <PaymentForm payment={form.payment} onClose={() => setForm(null)} onSaved={handleSaved} />
      )}
    </>
  );
};

export default Payments;
