import { useState } from "react";
import { Link, useLoaderData, useNavigate } from "react-router-dom";
import ClientForm from "../components/ClientForm";
import Dropdown from "../components/Dropdown";
import ExportLink from "../components/ExportLink";
import FilterInput from "../components/FilterInput";
import Filters from "../components/Filters";
import RangeFilter from "../components/RangeFilter";
import Table from "../components/Table";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { CLIENT_TYPES, formatMoney, toOptions } from "../utils";

const typeOptions = [{ value: "", label: "Усі типи" }, ...toOptions(CLIENT_TYPES)];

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
  useTitle("Клієнти");
  const list = useList(useLoaderData());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <div className="page__head">
        <h1>Клієнти</h1>
        <div className="actions">
          <ExportLink path="/clients" params={list.params} />
          <button type="button" className="btn btn--primary" onClick={() => setIsFormOpen(true)}>
            Додати клієнта
          </button>
        </div>
      </div>

      <Filters list={list}>
        <FilterInput
          type="search"
          aria-label="Пошук клієнтів"
          name="clientSearch"
          placeholder="Пошук за назвою, кодом, телефоном"
          value={list.params.get("search") || ""}
          onChange={(search) => list.change({ search })}
        />
        <Dropdown
          label="Тип"
          value={list.params.get("type") || ""}
          options={typeOptions}
          onChange={(type) => list.change({ type })}
        />
        <RangeFilter
          label="Договорів"
          name="contractsCount"
          path="/clients"
          list={list}
        />
        <RangeFilter
          label="До сплати"
          name="debt"
          path="/clients"
          unit="₴"
          list={list}
        />
      </Filters>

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
