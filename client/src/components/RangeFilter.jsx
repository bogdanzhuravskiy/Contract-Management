import { useEffect, useRef, useState } from "react";
import { useDelayedValue } from "../useDelayedValue";
import { useFetch } from "../useFetch";
import { formatNumber } from "../utils";
import Icon from "./Icon";

const PART = /^(\d+(\.\d{1,2})?)?$/;

// Зручний крок повзунка: для максимуму 64 200 це 100
const getStep = (max) => Math.max(1, 10 ** (Math.floor(Math.log10(max || 1)) - 2));

const getText = (label, from, to, unit) => {
  if (!from && !to) return label;
  if (from && to) return `${label}: ${formatNumber(from)}–${formatNumber(to)}`;
  const limit = from ? `від ${formatNumber(from)}` : `до ${formatNumber(to)}`;
  return `${label}: ${limit} ${unit}`;
};

// Проміжок зберігається в адресі як "100-500", "100-" або "-500"
const RangeFilter = ({ label, name, path, unit = "", list }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const panelRef = useRef(null);
  const { data: limits } = useFetch(isOpen ? `${path}/limits` : null);

  const handleChange = (value) => {
    const [from, to] = value.split("-");
    const isCorrect = PART.test(from) && PART.test(to) && (!to || Number(from) <= Number(to));
    if (isCorrect) list.change({ [name]: value === "-" ? "" : value });
  };

  const [value, setValue] = useDelayedValue(list.params.get(name) || "-", handleChange);
  const [from, to = ""] = value.split("-");

  const limit = limits?.[name] || 0;
  const step = getStep(limit);
  const max = Math.ceil(limit / step) * step;
  const start = Math.min(Number(from) || 0, max);
  const end = to ? Math.min(Number(to) || 0, max) : max;
  const isWrong = to !== "" && Number(from) > Number(to);

  useEffect(() => {
    if (isOpen) panelRef.current.focus();
  }, [isOpen]);

  const change = (nextFrom, nextTo) => setValue(`${nextFrom}-${nextTo}`);

  // Повзунки не можуть розминутися, а крайні положення означають «без обмеження»
  const handleStart = (e) => change(Math.min(e.target.value, end) || "", to);
  const handleEnd = (e) => {
    const next = Math.max(e.target.value, start);
    change(from, next >= max ? "" : next);
  };

  const clean = (text) => text.replace(/[^\d.,]/g, "").replace(",", ".");

  const handleKeyDown = (e) => {
    if (e.key !== "Escape" || !isOpen) return;
    setIsOpen(false);
    wrapperRef.current.querySelector("button").focus();
  };

  const handleBlur = (e) => {
    if (!wrapperRef.current.contains(e.relatedTarget)) setIsOpen(false);
  };

  const text = getText(label, from, to, unit);
  const percent = (position) => (max ? (position / max) * 100 : 0);

  return (
    <div
      className="dropdown dropdown--range"
      ref={wrapperRef}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <button
        type="button"
        className="dropdown__button"
        title={text}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="dropdown__value">{text}</span>
        <Icon name="expand" />
      </button>

      {isOpen && (
        <div
          className="dropdown__menu range"
          ref={panelRef}
          role="group"
          aria-label={label}
          tabIndex={-1}
        >
          <div
            className="range__slider"
            style={{ "--start": `${percent(start)}%`, "--end": `${percent(end)}%` }}
          >
            <input
              type="range"
              name={`${name}Start`}
              aria-label={`${label}, від`}
              min="0"
              max={max}
              step={step}
              value={start}
              disabled={max === 0}
              // Біля правого краю початковий повзунок має бути зверху, інакше його не схопити
              style={{ zIndex: start > max / 2 ? 1 : undefined }}
              onChange={handleStart}
            />
            <input
              type="range"
              name={`${name}End`}
              aria-label={`${label}, до`}
              min="0"
              max={max}
              step={step}
              value={end}
              disabled={max === 0}
              onChange={handleEnd}
            />
          </div>
          <div className="range__inputs">
            <input
              inputMode="decimal"
              name={`${name}From`}
              aria-label={`${label}, від`}
              placeholder="0"
              value={from}
              onChange={(e) => change(clean(e.target.value), to)}
            />
            –
            <input
              inputMode="decimal"
              name={`${name}To`}
              aria-label={`${label}, до`}
              placeholder={limits ? formatNumber(limit) : ""}
              value={to}
              onChange={(e) => change(from, clean(e.target.value))}
            />
          </div>
          {isWrong && <p className="field__error">Початок більший за кінець</p>}
        </div>
      )}
    </div>
  );
};

export default RangeFilter;
