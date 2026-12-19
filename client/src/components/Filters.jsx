// Рядок фільтрів над таблицею з кнопкою скидання
const Filters = ({ list, children }) => {
  return (
    <div className="filters">
      {children}
      {list.isFiltered && (
        <button type="button" className="btn btn--text" onClick={list.reset}>
          Скинути фільтри
        </button>
      )}
    </div>
  );
};

export default Filters;
