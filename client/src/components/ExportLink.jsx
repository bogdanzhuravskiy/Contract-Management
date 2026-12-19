import Icon from "./Icon";

// Завантажує всі записи, що відповідають поточному пошуку та відбору
const ExportLink = ({ path, params }) => {
  return (
    <a className="btn btn--with-icon" href={`/api${path}/export?${params}`} download>
      <Icon name="download" />
      Експорт у CSV
    </a>
  );
};

export default ExportLink;
