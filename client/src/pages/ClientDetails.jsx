import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BackLink from "../components/BackLink";
import ClientForm from "../components/ClientForm";
import ContractForm from "../components/ContractForm";
import ContractsTable from "../components/ContractsTable";
import Message from "../components/Message";
import { useFetch } from "../useFetch";
import { useList } from "../useList";
import { CLIENT_TYPES, formatMoney } from "../utils";

const ClientDetails = () => {
  const { id } = useParams();
  const { data: client, error, reload } = useFetch(`/clients/${id}`);
  const contracts = useList("/contracts", { clientId: id });
  const [openForm, setOpenForm] = useState(null);
  const navigate = useNavigate();

  if (!client || !contracts.data) return <Message error={error || contracts.error} />;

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
    reload();
  };

  return (
    <>
      <BackLink to="/clients">Усі клієнти</BackLink>
      <div className="page__head">
        <div>
          <h1>{client.name}</h1>
          <p className="muted">{CLIENT_TYPES[client.type]}</p>
        </div>
        <button type="button" className="btn" onClick={() => setOpenForm("client")}>
          Редагувати
        </button>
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
      <ContractsTable list={contracts} emptyText="Договорів ще немає." hideClient />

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
