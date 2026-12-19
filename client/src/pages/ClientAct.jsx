import { useState } from "react";
import { useLoaderData } from "react-router-dom";
import BackLink from "../components/BackLink";
import Field from "../components/Field";
import FilterInput from "../components/FilterInput";
import Icon from "../components/Icon";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { formatDate, formatMoney } from "../utils";

const STORAGE_KEY = "executor";

const getResult = ({ closing, to }) => {
  const start = `Станом на ${formatDate(to)}`;
  if (closing > 0) return `${start} заборгованість замовника становить ${formatMoney(closing)}.`;
  if (closing < 0) return `${start} переплата замовника становить ${formatMoney(-closing)}.`;
  return `${start} заборгованість відсутня.`;
};

// Додатне сальдо - борг замовника (дебет), від'ємне - переплата (кредит)
const BalanceRow = ({ title, value }) => (
  <tr className="act__balance">
    <td colSpan="2">{title}</td>
    <td className="number">{value >= 0 && formatMoney(value)}</td>
    <td className="number">{value < 0 && formatMoney(-value)}</td>
  </tr>
);

const ClientAct = () => {
  const { client, act, from, to } = useLoaderData();
  useTitle(`Акт звірки, ${client.name}`);
  const { change } = useList();
  const [executor, setExecutor] = useState(localStorage.getItem(STORAGE_KEY) || "");

  const handleExecutor = (e) => {
    setExecutor(e.target.value);
    localStorage.setItem(STORAGE_KEY, e.target.value);
  };

  return (
    <>
      <div className="no-print">
        <BackLink to={`/clients/${client.id}`}>{client.name}</BackLink>
        <div className="page__head">
          <h1>Акт звірки</h1>
          {act && (
            <button
              type="button"
              className="btn btn--primary btn--with-icon"
              onClick={() => window.print()}
            >
              <Icon name="print" />
              Друк або PDF
            </button>
          )}
        </div>
        <div className="act__options">
          <Field label="Виконавець">
            <input
              name="executor"
              placeholder="Назва вашої компанії"
              value={executor}
              onChange={handleExecutor}
            />
          </Field>
          <Field label="Початок періоду">
            <FilterInput
              type="date"
              name="startDate"
              value={from}
              onChange={(value) => change({ from: value })}
            />
          </Field>
          <Field label="Кінець періоду">
            <FilterInput
              type="date"
              name="endDate"
              value={to}
              onChange={(value) => change({ to: value })}
            />
          </Field>
        </div>
      </div>

      {act ? (
        <article className="act">
          <h2>Акт звірки взаєморозрахунків</h2>
          <p className="act__period">
            за період з {formatDate(from)} до {formatDate(to)}
          </p>
          <p>
            Виконавець: <b>{executor || "____________________"}</b>
          </p>
          <p>
            Замовник: <b>{client.name}</b>
            {client.code && `, код ${client.code}`}
          </p>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Операція</th>
                  <th className="number">Нараховано (дебет)</th>
                  <th className="number">Сплачено (кредит)</th>
                </tr>
              </thead>
              <tbody>
                <BalanceRow title="Сальдо на початок періоду" value={act.opening} />
                {act.items.map(({ type, id, date, number, subject, charged, paid }) => (
                  <tr key={`${type}-${id}`}>
                    <td>{formatDate(date)}</td>
                    <td>
                      {type === "contract"
                        ? `Договір ${number}: ${subject}`
                        : `Оплата за договором ${number}`}
                    </td>
                    <td className="number">{type === "contract" && formatMoney(charged)}</td>
                    <td className="number">{type === "payment" && formatMoney(paid)}</td>
                  </tr>
                ))}
                <tr className="act__balance">
                  <td colSpan="2">Обороти за період</td>
                  <td className="number">{formatMoney(act.charged)}</td>
                  <td className="number">{formatMoney(act.paid)}</td>
                </tr>
                <BalanceRow title="Сальдо на кінець періоду" value={act.closing} />
              </tbody>
            </table>
          </div>

          <p>{getResult(act)}</p>
          <p className="muted">
            Враховано чинні та виконані договори. Сума договору нараховується у день його початку.
          </p>

          <div className="act__signs">
            <div>
              Від виконавця
              <span />
            </div>
            <div>
              Від замовника
              <span />
            </div>
          </div>
        </article>
      ) : (
        <p className="alert" role="alert">
          Початок періоду не може бути пізніше кінця
        </p>
      )}
    </>
  );
};

export default ClientAct;
