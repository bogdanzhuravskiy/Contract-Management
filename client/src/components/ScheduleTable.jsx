import { formatDate, formatMoney } from "../utils";

const STATUSES = {
  paid: "Сплачено",
  overdue: "Прострочено",
  planned: "Заплановано",
};

const ScheduleTable = ({ schedule }) => {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Стан</th>
            <th className="number">Сплачено</th>
            <th className="number">Сума</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map(({ id, date, amount, paid, status }) => (
            <tr key={id}>
              <td>{formatDate(date)}</td>
              <td>
                <span className={`status status--${status}`}>{STATUSES[status]}</span>
              </td>
              <td className="number">{formatMoney(paid)}</td>
              <td className="number">{formatMoney(amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ScheduleTable;
