import { useState } from "react";
import { Link, useLoaderData, useNavigate } from "react-router-dom";
import BackLink from "../components/BackLink";
import ContractForm from "../components/ContractForm";
import PaymentForm from "../components/PaymentForm";
import PaymentsTable from "../components/PaymentsTable";
import ScheduleForm from "../components/ScheduleForm";
import ScheduleTable from "../components/ScheduleTable";
import Status from "../components/Status";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { formatDate, formatMoney, isPayable } from "../utils";

const ContractDetails = () => {
  const { contract, payments } = useLoaderData();
  useTitle(`Договір ${contract.number}`);
  const list = useList(payments);
  const [isContractFormOpen, setIsContractFormOpen] = useState(false);
  const [isScheduleFormOpen, setIsScheduleFormOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState(null);
  const navigate = useNavigate();

  const { amount, paid, balance, overdue, schedule, status } = contract;
  const canPay = isPayable(status) && balance > 0;

  const handleSaved = () => {
    setIsContractFormOpen(false);
    setIsScheduleFormOpen(false);
    setPaymentForm(null);
    list.reload();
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
          {overdue > 0 && (
            <div>
              <dt>Прострочено</dt>
              <dd className="danger">{formatMoney(overdue)}</dd>
            </div>
          )}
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
        <h2>Графік платежів</h2>
        <button type="button" className="btn" onClick={() => setIsScheduleFormOpen(true)}>
          {schedule.length > 0 ? "Змінити графік" : "Скласти графік"}
        </button>
      </div>
      {schedule.length > 0 ? (
        <ScheduleTable schedule={schedule} />
      ) : (
        <p className="muted">
          Графік не складено. Уся сума очікується до {formatDate(contract.endDate)}.
        </p>
      )}

      <div className="section__head">
        <h2>Платежі</h2>
        {canPay && (
          <button type="button" className="btn btn--primary" onClick={() => setPaymentForm({})}>
            Додати платіж
          </button>
        )}
      </div>
      <PaymentsTable
        list={list}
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
      {isScheduleFormOpen && (
        <ScheduleForm
          contract={contract}
          onClose={() => setIsScheduleFormOpen(false)}
          onSaved={handleSaved}
        />
      )}
      {paymentForm && (
        <PaymentForm
          payment={paymentForm.payment}
          contract={contract}
          onClose={() => setPaymentForm(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
};

export default ContractDetails;
