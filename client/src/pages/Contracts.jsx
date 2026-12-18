import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ContractForm from "../components/ContractForm";
import ContractsTable from "../components/ContractsTable";
import Dropdown from "../components/Dropdown";
import Message from "../components/Message";
import { useFetch } from "../useFetch";
import { CONTRACT_STATUSES, matches, toOptions } from "../utils";

const statusOptions = [{ value: "", label: "Усі статуси" }, ...toOptions(CONTRACT_STATUSES)];

const Contracts = () => {
  const { data: contracts, error } = useFetch("/contracts");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  if (!contracts) return <Message error={error} />;

  const visible = contracts.filter(
    (contract) =>
      (!status || contract.status === status) &&
      matches(query, contract.number, contract.clientName, contract.subject)
  );

  return (
    <>
      <div className="page__head">
        <h1>Договори</h1>
        <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
          Додати договір
        </button>
      </div>

      <div className="filters">
        <input
          type="search"
          aria-label="Пошук договорів"
          placeholder="Пошук за номером, клієнтом, предметом"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Dropdown label="Статус" value={status} options={statusOptions} onChange={setStatus} />
      </div>

      <ContractsTable
        contracts={visible}
        emptyText={contracts.length ? "Нічого не знайдено." : "Договорів ще немає. Додайте перший."}
      />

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
