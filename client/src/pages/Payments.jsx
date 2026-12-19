import { useState } from "react";
import { useLoaderData } from "react-router-dom";
import Dropdown from "../components/Dropdown";
import ExportLink from "../components/ExportLink";
import FilterInput from "../components/FilterInput";
import Filters from "../components/Filters";
import PaymentForm from "../components/PaymentForm";
import PaymentsTable from "../components/PaymentsTable";
import RangeFilter from "../components/RangeFilter";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { PAYMENT_METHODS, formatMoney, toOptions } from "../utils";

const methodOptions = [{ value: "", label: "Усі способи" }, ...toOptions(PAYMENT_METHODS)];

const Payments = () => {
  useTitle("Платежі");
  const list = useList(useLoaderData());
  const [form, setForm] = useState(null);

  const handleSaved = () => {
    setForm(null);
    list.reload();
  };

  return (
    <>
      <div className="page__head">
        <h1>Платежі</h1>
        <div className="actions">
          <ExportLink path="/payments" params={list.params} />
          <button type="button" className="btn btn--primary" onClick={() => setForm({})}>
            Додати платіж
          </button>
        </div>
      </div>

      <Filters list={list}>
        <FilterInput
          type="search"
          aria-label="Пошук платежів"
          name="paymentSearch"
          placeholder="Пошук за договором, клієнтом"
          value={list.params.get("search") || ""}
          onChange={(search) => list.change({ search })}
        />
        <Dropdown
          label="Спосіб оплати"
          value={list.params.get("method") || ""}
          options={methodOptions}
          onChange={(method) => list.change({ method })}
        />
        <RangeFilter
          label="Сума"
          name="amount"
          path="/payments"
          unit="₴"
          list={list}
        />
        <div className="filters__period">
          <label>
            з
            <FilterInput
              type="date"
              name="startDate"
              value={list.params.get("from") || ""}
              onChange={(from) => list.change({ from })}
            />
          </label>
          <label>
            до
            <FilterInput
              type="date"
              name="endDate"
              value={list.params.get("to") || ""}
              onChange={(to) => list.change({ to })}
            />
          </label>
        </div>
      </Filters>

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
