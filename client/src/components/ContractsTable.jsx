import { Link } from "react-router-dom";
import { CONTRACT_STATUSES, formatDate, formatMoney, isPayable } from "../utils";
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
    value: ({ status, balance }) => (isPayable(status) ? balance : 0),
    render: ({ status, balance }) => {
      if (!isPayable(status)) return <span className="muted">–</span>;
      return balance === 0 ? <span className="muted">Сплачено</span> : formatMoney(balance);
    },
  },
  {
    key: "status",
    title: "Статус",
    value: ({ status }) => CONTRACT_STATUSES[status],
    render: ({ status }) => <Status value={status} />,
  },
];

const ContractsTable = ({ contracts, emptyText, hideClient }) => {
  return (
    <Table
      columns={hideClient ? columns.filter(({ key }) => key !== "clientName") : columns}
      rows={contracts}
      emptyText={emptyText}
    />
  );
};

export default ContractsTable;
