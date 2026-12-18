import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ClientForm from "../components/ClientForm";
import Message from "../components/Message";
import SearchInput from "../components/SearchInput";
import Table from "../components/Table";
import { useList } from "../useList";
import { CLIENT_TYPES, formatMoney } from "../utils";

const columns = [
  {
    key: "name",
    title: "Клієнт",
    render: ({ id, name }) => <Link to={`/clients/${id}`}>{name}</Link>,
  },
  {
    key: "type",
    title: "Тип",
    render: ({ type }) => CLIENT_TYPES[type],
  },
  { key: "phone", title: "Телефон" },
  { key: "email", title: "Email" },
  { key: "contractsCount", title: "Договорів", isNumber: true },
  {
    key: "debt",
    title: "До сплати",
    isNumber: true,
    render: ({ debt }) => (debt === 0 ? <span className="muted">0</span> : formatMoney(debt)),
  },
];

const Clients = () => {
  const list = useList("/clients");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  if (!list.data) return <Message error={list.error} />;

  return (
    <>
      <div className="page__head">
        <h1>Клієнти</h1>
        <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
          Додати клієнта
        </button>
      </div>

      <div className="filters">
        <SearchInput
          aria-label="Пошук клієнтів"
          name="clientSearch"
          placeholder="Пошук за назвою, кодом, телефоном"
          value={list.params.get("search") || ""}
          onChange={(search) => list.change({ search })}
        />
      </div>

      <Table
        columns={columns}
        list={list}
        emptyText="Клієнтів ще немає. Додайте першого."
      />

      {isFormOpen && (
        <ClientForm
          onClose={() => setIsFormOpen(false)}
          onSaved={(client) => navigate(`/clients/${client.id}`)}
        />
      )}
    </>
  );
};

export default Clients;
