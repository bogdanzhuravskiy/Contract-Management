import { Link } from "react-router-dom";
import { formatDate, formatMoney, isPayable } from "../utils";
import Status from "./Status";
import Table from "./Table";

const columns = [
  {
    key: "number",
    title: "Номер",
    render: ({ id, number }) => <Link to={`/contracts/${id}`}>{number}</Link>,
  },
  {
    key: "clientName",
    title: "Клієнт",
    render: ({ clientId, clientName }) => <Link to={`/clients/${clientId}`}>{clientName}</Link>,
  },
  { key: "subject", title: "Предмет" },
  { key: "endDate", title: "Діє до", render: ({ endDate }) => formatDate(endDate) },
  { key: "amount", title: "Сума", isNumber: true, render: ({ amount }) => formatMoney(amount) },
  {
    key: "balance",
    title: "Залишок",
    isNumber: true,
    render: ({ status, balance, overdue }) => {
      if (!isPayable(status)) return <span className="muted">–</span>;
      if (balance === 0) return <span className="muted">Сплачено</span>;
      return (
        <>
          {formatMoney(balance)}
          {overdue > 0 && <div className="table__note">прострочено {formatMoney(overdue)}</div>}
        </>
      );
    },
  },
  {
    key: "status",
    title: "Статус",
    render: ({ status }) => <Status value={status} />,
  },
];

const ContractsTable = ({ list, emptyText, hideClient }) => {
  return (
    <Table
      columns={hideClient ? columns.filter(({ key }) => key !== "clientName") : columns}
      list={list}
      emptyText={emptyText}
    />
  );
};

export default ContractsTable;
