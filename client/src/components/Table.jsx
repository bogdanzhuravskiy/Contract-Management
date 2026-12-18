import { useState } from "react";
import Icon from "./Icon";

const compare = (a, b) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "uk");

// columns: key, title, value (значення для сортування), render (вигляд комірки), isNumber
const Table = ({ columns, rows, emptyText }) => {
  const [sort, setSort] = useState({ key: null, isReverse: false });

  const getValue = (column, row) => (column.value ? column.value(row) : row[column.key]);

  const handleSort = (key) => {
    setSort((current) => ({
      key,
      isReverse: current.key === key ? !current.isReverse : false,
    }));
  };

  const sortColumn = columns.find((column) => column.key === sort.key);
  const sortedRows = sortColumn
    ? [...rows].sort((a, b) => {
        const result = compare(getValue(sortColumn, a), getValue(sortColumn, b));
        return sort.isReverse ? -result : result;
      })
    : rows;

  if (rows.length === 0) {
    return <p className="empty">{emptyText}</p>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map(({ key, title, isNumber }) => {
              const isSorted = sort.key === key;
              const direction = sort.isReverse ? "descending" : "ascending";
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
                        {isSorted && <Icon name={sort.isReverse ? "down" : "up"} size={12} />}
                      </span>
                    </button>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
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
  );
};

export default Table;
