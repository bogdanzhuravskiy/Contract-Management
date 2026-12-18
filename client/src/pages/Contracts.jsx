import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ContractForm from "../components/ContractForm";
import ContractsTable from "../components/ContractsTable";
import Dropdown from "../components/Dropdown";
import Message from "../components/Message";
import SearchInput from "../components/SearchInput";
import { useList } from "../useList";
import { CONTRACT_STATUSES, toOptions } from "../utils";

const statusOptions = [{ value: "", label: "Усі статуси" }, ...toOptions(CONTRACT_STATUSES)];

const Contracts = () => {
  const list = useList("/contracts");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  if (!list.data) return <Message error={list.error} />;

  return (
    <>
      <div className="page__head">
        <h1>Договори</h1>
        <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
          Додати договір
        </button>
      </div>

      <div className="filters">
        <SearchInput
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
      </div>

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
