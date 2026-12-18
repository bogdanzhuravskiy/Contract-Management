import { useRef } from "react";
import Icon from "./Icon";
import Pagination from "./Pagination";

const FILTERS = ["search", "status", "from", "to"];

// columns: key, title, render (вигляд комірки), isNumber; list - результат useList
const Table = ({ columns, list, emptyText }) => {
  const { data, error, params, change } = list;
  const wrapperRef = useRef(null);

  const sort = params.get("sort");
  const isReverse = params.get("order") === "desc";

  const handleSort = (key) => {
    change({ sort: key, order: sort === key && !isReverse ? "desc" : "" });
  };

  const handlePage = (page) => {
    change({ page: page > 1 ? page : "" });
    wrapperRef.current.scrollIntoView();
  };

  if (error) {
    return (
      <p className="alert" role="alert">
        {error}
      </p>
    );
  }

  if (data.total === 0) {
    const isFiltered = FILTERS.some((name) => params.get(name));
    return <p className="empty">{isFiltered ? "Нічого не знайдено." : emptyText}</p>;
  }

  return (
    <div ref={wrapperRef}>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {columns.map(({ key, title, isNumber }) => {
                const isSorted = sort === key;
                const direction = isReverse ? "descending" : "ascending";
                return (
                  <th
                    key={key}
                    className={isNumber ? "number" : undefined}
                    aria-sort={isSorted ? direction : undefined}
                  >
                    {title && (
                      <button type="button" onClick={() => handleSort(key)}>
                        {title}
                        <span className="table__arrow">
                          {isSorted && <Icon name={isReverse ? "down" : "up"} size={12} />}
                        </span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.items.map((row) => (
              <tr key={row.id}>
                {columns.map((column) => (
                  <td key={column.key} className={column.isNumber ? "number" : undefined}>
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={data.page}
        pages={data.pages}
        pageSize={data.pageSize}
        total={data.total}
        onChange={handlePage}
      />
    </div>
  );
};

export default Table;
