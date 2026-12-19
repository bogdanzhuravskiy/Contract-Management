import { Link, useLoaderData } from "react-router-dom";
import Dropdown from "../components/Dropdown";
import FilterInput from "../components/FilterInput";
import Filters from "../components/Filters";
import Table from "../components/Table";
import { useList } from "../useList";
import { useTitle } from "../useTitle";
import { formatDate, toOptions } from "../utils";
import Icon from "../components/Icon";

const ACTIONS = { create: "Додано", update: "Змінено", delete: "Видалено" };

const ENTITIES = {
  client: "Клієнт",
  contract: "Договір",
  payment: "Платіж",
  user: "Користувач",
};

// Окремої сторінки платежу немає, тому відкривається його договір
const PAGES = { client: "/clients", contract: "/contracts", payment: "/contracts" };

const entityOptions = [{ value: "", label: "Усі записи" }, ...toOptions(ENTITIES)];

const formatTime = (value) => {
  const [date, time] = value.split(" ");
  return `${formatDate(date)} ${time.slice(0, 5)}`;
};

const formatChange = (action, from, to) => {
  if (action === "delete") return from;
  if (!from) return to;
  return to ? `${from} –> ${to}` : `${from} –> стало порожнім`;
};

// Багаторядкові значення, наприклад графік, показуються поруч
const Change = ({ action, change: [title, from, to] }) => {
  const isList = `${from}${to}`.includes("\n");
  return (
    <li>
      <span className="muted">{title}:</span>{" "}
      {isList && from && action === "update" ? (
        <div className="changes__list">
          <span>{from}</span>
          {/* <Icon name="next" /> */}
          <span>{"–>"}</span>
          <span>{to || "порожньо"}</span>
        </div>
      ) : (
        <span className={isList ? "changes__list" : undefined}>
          {formatChange(action, from, to)}
        </span>
      )}
    </li>
  );
};

const columns = [
  {
    key: "createdAt",
    title: "Час",
    render: ({ createdAt }) => <span className="nowrap">{formatTime(createdAt)}</span>,
  },
  { key: "userName", title: "Користувач" },
  {
    key: "title",
    title: "Запис",
    render: ({ action, entity, title, pageId }) => (
      <>
        {pageId ? <Link to={`${PAGES[entity]}/${pageId}`}>{title}</Link> : title}
        <div className="table__hint">
          {ENTITIES[entity]}, {ACTIONS[action].toLowerCase()}
        </div>
      </>
    ),
  },
  {
    key: "changes",
    title: "Зміни",
    isUnsortable: true,
    render: ({ action, changes }) => (
      <ul className="changes">
        {changes.map((change) => (
          <Change key={change[0]} action={action} change={change} />
        ))}
      </ul>
    ),
  },
];

const History = () => {
  useTitle("Журнал змін");
  const list = useList(useLoaderData());

  return (
    <>
      <div className="page__head">
        <h1>Журнал змін</h1>
      </div>

      <Filters list={list}>
        <FilterInput
          type="search"
          aria-label="Пошук у журналі"
          name="historySearch"
          placeholder="Пошук за користувачем, записом"
          value={list.params.get("search") || ""}
          onChange={(search) => list.change({ search })}
        />
        <Dropdown
          label="Тип запису"
          value={list.params.get("entity") || ""}
          options={entityOptions}
          onChange={(entity) => list.change({ entity })}
        />
        <div className="filters__period">
          <label>
            з
            <FilterInput
              type="date"
              name="startDate"
              value={list.params.get("from") || ""}
              onChange={(from) => list.change({ from })}
            />
          </label>
          <label>
            до
            <FilterInput
              type="date"
              name="endDate"
              value={list.params.get("to") || ""}
              onChange={(to) => list.change({ to })}
            />
          </label>
        </div>
      </Filters>

      <Table columns={columns} list={list} emptyText="Змін ще немає." />
    </>
  );
};

export default History;
