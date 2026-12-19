import { useState } from "react";
import { useLoaderData, useNavigate } from "react-router-dom";
import ContractForm from "../components/ContractForm";
import ContractsTable from "../components/ContractsTable";
import Dropdown from "../components/Dropdown";
import ExportLink from "../components/ExportLink";
import FilterInput from "../components/FilterInput";
import Filters from "../components/Filters";
import RangeFilter from "../components/RangeFilter";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { CONTRACT_STATUSES, toOptions } from "../utils";

const statusOptions = [{ value: "", label: "Усі статуси" }, ...toOptions(CONTRACT_STATUSES)];

const Contracts = () => {
  useTitle("Договори");
  const list = useList(useLoaderData());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <div className="page__head">
        <h1>Договори</h1>
        <div className="actions">
          <ExportLink path="/contracts" params={list.params} />
          <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
            Додати договір
          </button>
        </div>
      </div>

      <Filters list={list}>
        <FilterInput
          type="search"
          aria-label="Пошук договорів"
          name="contractSearch"
          placeholder="Пошук за номером, клієнтом, предметом"
          value={list.params.get("search") || ""}
          onChange={(search) => list.change({ search })}
        />
        <Dropdown
          label="Статус"
          value={list.params.get("status") || ""}
          options={statusOptions}
          onChange={(status) => list.change({ status })}
        />
        <RangeFilter
          label="Сума"
          name="amount"
          path="/contracts"
          unit="₴"
          list={list}
        />
        <RangeFilter
          label="Залишок"
          name="balance"
          path="/contracts"
          unit="₴"
          list={list}
        />
        <label>
          Діє до
          <FilterInput
            type="date"
            name="endTo"
            value={list.params.get("endTo") || ""}
            onChange={(endTo) => list.change({ endTo })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="overdue"
            checked={list.params.has("overdue")}
            onChange={(e) => list.change({ overdue: e.target.checked ? "1" : "" })}
          />
          Лише прострочені
        </label>
        <label>
          <input
            type="checkbox"
            name="ending"
            checked={list.params.has("ending")}
            onChange={(e) => list.change({ ending: e.target.checked ? "1" : "" })}
          />
          Завершуються за 30 днів
        </label>
      </Filters>

      <ContractsTable list={list} emptyText="Договорів ще немає. Додайте перший." />

      {isFormOpen && (
        <ContractForm
          onClose={() => setIsFormOpen(false)}
          onSaved={(contract) => navigate(`/contracts/${contract.id}`)}
        />
      )}
    </>
  );
};

export default Contracts;
