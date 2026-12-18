import { formatNumber } from "../utils";
import Icon from "./Icon";

const Pagination = ({ page, pages, pageSize, total, onChange }) => {
  if (pages === 1) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  const buttons = [
    { icon: "first", label: "Перша сторінка", target: 1, isDisabled: page === 1 },
    { icon: "previous", label: "Попередня сторінка", target: page - 1, isDisabled: page === 1 },
    { icon: "next", label: "Наступна сторінка", target: page + 1, isDisabled: page === pages },
    { icon: "last", label: "Остання сторінка", target: pages, isDisabled: page === pages },
  ];

  return (
    <nav className="pagination" aria-label="Сторінки">
      <span>
        {formatNumber(first)}–{formatNumber(last)} із {formatNumber(total)}
      </span>
      <div className="pagination__buttons">
        {buttons.map(({ icon, label, target, isDisabled }) => (
          <button
            key={icon}
            type="button"
            className="btn btn--icon"
            title={label}
            aria-label={label}
            disabled={isDisabled}
            onClick={() => onChange(target)}
          >
            <Icon name={icon} />
          </button>
        ))}
      </div>
    </nav>
  );
};

export default Pagination;
