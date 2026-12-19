import { Link, useLoaderData } from "react-router-dom";
import BarChart from "../components/BarChart";
import { useTitle } from "../useTitle";
import { formatDate, formatMoney, formatMonth, formatNumber } from "../utils";

const Dashboard = () => {
  useTitle("Огляд");
  const {
    received,
    debt,
    overdue,
    overdueCount,
    active,
    months,
    overdueContracts,
    upcoming,
    ending,
    endingCount,
  } = useLoaderData();

  return (
    <>
      <div className="page__head">
        <h1>Огляд</h1>
      </div>

      <dl className="stats">
        <div>
          <dt>Надійшло цього місяця</dt>
          <dd>{formatMoney(received)}</dd>
        </div>
        <div>
          <dt>До сплати</dt>
          <dd>{formatMoney(debt)}</dd>
        </div>
        <div>
          <dt>Прострочено</dt>
          <dd className={overdue > 0 ? "danger" : undefined}>{formatMoney(overdue)}</dd>
        </div>
        <div>
          <dt>Чинних договорів</dt>
          <dd>{formatNumber(active)}</dd>
        </div>
      </dl>

      <section className="section">
        <h2>Надходження за 12 місяців</h2>
        <BarChart
          items={months.map(({ month, amount }) => ({
            key: month,
            label: formatMonth(month, "short"),
            title: formatMonth(month, "long"),
            value: amount,
          }))}
          formatValue={formatMoney}
        />
      </section>

      <div className="columns">
        <section className="section">
          <div className="section__head">
            <h2>Прострочені договори</h2>
            {overdueCount > overdueContracts.length && (
              <Link to="/contracts?overdue=1">Усі {formatNumber(overdueCount)}</Link>
            )}
          </div>
          {overdueContracts.length === 0 && <p className="empty">Прострочень немає.</p>}
          <ul className="rows">
            {overdueContracts.map(({ id, number, clientName, overdue: amount }) => (
              <li key={id}>
                <Link to={`/contracts/${id}`}>{number}</Link>
                <span>{clientName}</span>
                <span className="rows__amount">{formatMoney(amount)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section">
          <div className="section__head">
            <h2>Очікувані платежі на 30 днів</h2>
          </div>
          {upcoming.length === 0 && <p className="empty">Платежів не заплановано.</p>}
          <ul className="rows">
            {upcoming.map(({ id, number, clientName, date, amount }) => (
              <li key={`${id}-${date}-${amount}`}>
                <Link to={`/contracts/${id}`}>{number}</Link>
                <span>
                  {clientName}
                  <span className="rows__date">{formatDate(date)}</span>
                </span>
                <span className="rows__amount">{formatMoney(amount)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section">
          <div className="section__head">
            <h2>Договори, що завершуються за 30 днів</h2>
            {endingCount > ending.length && (
              <Link to="/contracts?ending=1">Усі {formatNumber(endingCount)}</Link>
            )}
          </div>
          {ending.length === 0 && <p className="empty">Таких договорів немає.</p>}
          <ul className="rows">
            {ending.map(({ id, number, clientName, endDate }) => (
              <li key={id}>
                <Link to={`/contracts/${id}`}>{number}</Link>
                <span>{clientName}</span>
                <span className="rows__amount">{formatDate(endDate)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
};

export default Dashboard;
