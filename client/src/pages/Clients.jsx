import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ClientForm from "../components/ClientForm";
import Message from "../components/Message";
import Table from "../components/Table";
import { useFetch } from "../useFetch";
import { CLIENT_TYPES, formatMoney, matches } from "../utils";

const columns = [
  {
    key: "name",
    title: "Клієнт",
    render: ({ id, name }) => <Link to={`/clients/${id}`}>{name}</Link>,
  },
  {
    key: "type",
    title: "Тип",
    value: ({ type }) => CLIENT_TYPES[type],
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
  const { data: clients, error } = useFetch("/clients");
  const [query, setQuery] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  if (!clients) return <Message error={error} />;

  const visible = clients.filter(({ name, code, contact, phone, email, address }) =>
    matches(query, name, code, contact, phone, email, address)
  );

  return (
    <>
      <div className="page__head">
        <h1>Клієнти</h1>
        <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
          Додати клієнта
        </button>
      </div>

      <div className="filters">
        <input
          type="search"
          aria-label="Пошук клієнтів"
          placeholder="Пошук за назвою, кодом, телефоном"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <Table
        columns={columns}
        rows={visible}
        emptyText={clients.length ? "Нічого не знайдено." : "Клієнтів ще немає. Додайте першого."}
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
