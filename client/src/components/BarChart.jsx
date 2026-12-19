import { formatCompact } from "../utils";

// Кругле верхнє значення шкали: 1, 2 або 5, помножене на степінь десяти
const getStep = (max) => {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((factor) => factor * power).find((step) => step >= rough);
};

// items: key, label (підпис осі), title (повна назва), value
const BarChart = ({ items, formatValue }) => {
  const max = Math.max(...items.map(({ value }) => value), 1);
  const step = getStep(max);
  const count = Math.ceil(max / step);
  const top = step * count;
  const ticks = Array.from({ length: count + 1 }, (_, index) => index * step);

  return (
    <div className="chart">
      <div className="chart__plot">
        {ticks.map((tick) => (
          <div key={tick} className="chart__line" style={{ bottom: `${(tick / top) * 100}%` }}>
            <span>{formatCompact(tick)}</span>
          </div>
        ))}
        <ul className="chart__bars">
          {items.map(({ key, title, value }) => (
            <li key={key} tabIndex={0} aria-label={`${title}: ${formatValue(value)}`}>
              <div className="chart__bar" style={{ height: `${(value / top) * 100}%` }}>
                <div className="chart__tooltip">
                  <b>{formatValue(value)}</b>
                  <span>{title}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="chart__labels" aria-hidden="true">
        {items.map(({ key, label }) => (
          <span key={key}>{label}</span>
        ))}
      </div>
    </div>
  );
};

export default BarChart;
