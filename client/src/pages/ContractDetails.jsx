import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BackLink from "../components/BackLink";
import ContractForm from "../components/ContractForm";
import Message from "../components/Message";
import PaymentForm from "../components/PaymentForm";
import PaymentsTable from "../components/PaymentsTable";
import Status from "../components/Status";
import { useFetch } from "../useFetch";
import { formatDate, formatMoney, isPayable } from "../utils";

const ContractDetails = () => {
  const { id } = useParams();
  const { data: contract, error, reload } = useFetch(`/contracts/${id}`);
  const {
    data: payments,
    error: paymentsError,
    reload: reloadPayments,
  } = useFetch(`/payments?contractId=${id}`);
  const [isContractFormOpen, setIsContractFormOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState(null);
  const navigate = useNavigate();

  if (!contract || !payments) return <Message error={error || paymentsError} />;

  const { amount, paid, balance, status } = contract;
  const canPay = isPayable(status) && balance > 0;

  const handleSaved = () => {
    setIsContractFormOpen(false);
    setPaymentForm(null);
    reload();
    reloadPayments();
  };

  return (
    <>
      <BackLink to="/contracts">Усі договори</BackLink>
      <div className="page__head">
        <div>
          <h1>Договір {contract.number}</h1>
          <p className="muted">{contract.subject}</p>
        </div>
        <button type="button" className="btn" onClick={() => setIsContractFormOpen(true)}>
          Редагувати
        </button>
      </div>

      <section className="balance" aria-label="Стан розрахунків">
        <dl>
          <div>
            <dt>Сума договору</dt>
            <dd>{formatMoney(amount)}</dd>
          </div>
          <div>
            <dt>Сплачено</dt>
            <dd>{formatMoney(paid)}</dd>
          </div>
          <div>
            <dt>Залишок</dt>
            <dd className="balance__rest">{formatMoney(balance)}</dd>
          </div>
        </dl>
        <progress value={paid} max={amount} aria-label="Частка сплаченої суми" />
      </section>

      <dl className="details">
        <div>
          <dt>Клієнт</dt>
          <dd>
            <Link to={`/clients/${contract.clientId}`}>{contract.clientName}</Link>
          </dd>
        </div>
        <div>
          <dt>Строк дії</dt>
          <dd>
            {formatDate(contract.startDate)} – {formatDate(contract.endDate)}
          </dd>
        </div>
        <div>
          <dt>Статус</dt>
          <dd>
            <Status value={status} />
          </dd>
        </div>
        {contract.note && (
          <div>
            <dt>Примітка</dt>
            <dd>{contract.note}</dd>
          </div>
        )}
      </dl>

      <div className="section__head">
        <h2>Платежі</h2>
        {canPay && (
          <button type="button" className="btn btn--primary" onClick={() => setPaymentForm({})}>
            Додати платіж
          </button>
        )}
      </div>
      <PaymentsTable
        payments={payments}
        emptyText="Платежів ще немає."
        hideContract
        onEdit={(payment) => setPaymentForm({ payment })}
      />

      {isContractFormOpen && (
        <ContractForm
          contract={contract}
          onClose={() => setIsContractFormOpen(false)}
          onSaved={handleSaved}
          onDeleted={() => navigate("/contracts")}
        />
      )}
      {paymentForm && (
        <PaymentForm
          payment={paymentForm.payment}
          contractId={contract.id}
          onClose={() => setPaymentForm(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
};

export default ContractDetails;
