import { Link } from "react-router-dom";
import { PAYMENT_METHODS, formatDate, formatMoney } from "../utils";
import Table from "./Table";

const PaymentsTable = ({ payments, emptyText, hideContract, onEdit }) => {
  const columns = [
    { key: "date", title: "Дата", render: ({ date }) => formatDate(date) },
    {
      key: "contractNumber",
      title: "Договір",
      render: ({ contractId, contractNumber }) => (
        <Link to={`/contracts/${contractId}`}>{contractNumber}</Link>
      ),
    },
    {
      key: "clientName",
      title: "Клієнт",
      render: ({ clientId, clientName }) => <Link to={`/clients/${clientId}`}>{clientName}</Link>,
    },
    {
      key: "method",
      title: "Спосіб оплати",
      value: ({ method }) => PAYMENT_METHODS[method],
      render: ({ method }) => PAYMENT_METHODS[method],
    },
    { key: "note", title: "Примітка" },
    { key: "amount", title: "Сума", isNumber: true, render: ({ amount }) => formatMoney(amount) },
    {
      key: "actions",
      title: "",
      isNumber: true,
      render: (payment) => (
        <button type="button" className="btn btn--text" onClick={() => onEdit(payment)}>
          Змінити
        </button>
      ),
    },
  ];

  return (
    <Table
      columns={
        hideContract
          ? columns.filter(({ key }) => !["contractNumber", "clientName"].includes(key))
          : columns
      }
      rows={payments}
      emptyText={emptyText}
    />
  );
};

export default PaymentsTable;
