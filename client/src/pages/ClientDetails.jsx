import { useState } from "react";
import { Link, useLoaderData, useNavigate } from "react-router-dom";
import BackLink from "../components/BackLink";
import ClientForm from "../components/ClientForm";
import ContractForm from "../components/ContractForm";
import ContractsTable from "../components/ContractsTable";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { CLIENT_TYPES, formatMoney } from "../utils";

const ClientDetails = () => {
  const { client, contracts } = useLoaderData();
  useTitle(client.name);
  const list = useList(contracts);
  const [openForm, setOpenForm] = useState(null);
  const navigate = useNavigate();

  const details = [
    [client.type === "company" ? "Код ЄДРПОУ" : "РНОКПП", client.code],
    ["Контактна особа", client.contact],
    ["Телефон", client.phone],
    ["Email", client.email],
    ["Адреса", client.address],
    ["Примітка", client.note],
  ].filter(([, value]) => value);

  const handleClientSaved = () => {
    setOpenForm(null);
    list.reload();
  };

  return (
    <>
      <BackLink to="/clients">Усі клієнти</BackLink>
      <div className="page__head">
        <div>
          <h1>{client.name}</h1>
          <p className="muted">{CLIENT_TYPES[client.type]}</p>
        </div>
        <div className="actions">
          <Link to={`/clients/${client.id}/act`} className="btn">
            Акт звірки
          </Link>
          <button type="button" className="btn" onClick={() => setOpenForm("client")}>
            Редагувати
          </button>
        </div>
      </div>

      <dl className="details">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div>
          <dt>До сплати за договорами</dt>
          <dd>
            <b>{formatMoney(client.debt)}</b>
          </dd>
        </div>
      </dl>

      <div className="section__head">
        <h2>Договори</h2>
        <button type="button" className="btn btn--primary" onClick={() => setOpenForm("contract")}>
          Додати договір
        </button>
      </div>
      <ContractsTable list={list} emptyText="Договорів ще немає." hideClient />

      {openForm === "client" && (
        <ClientForm
          client={client}
          onClose={() => setOpenForm(null)}
          onSaved={handleClientSaved}
          onDeleted={() => navigate("/clients")}
        />
      )}
      {openForm === "contract" && (
        <ContractForm
          client={client}
          onClose={() => setOpenForm(null)}
          onSaved={(contract) => navigate(`/contracts/${contract.id}`)}
        />
      )}
    </>
  );
};

export default ClientDetails;
