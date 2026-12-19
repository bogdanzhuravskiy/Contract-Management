import { useEffect, useId, useRef, useState } from "react";
import Icon from "./Icon";

const DELAY = 250;

// options - готовий список, loadOptions - пошук на сервері
const Dropdown = ({
  ref,
  label,
  value,
  options,
  loadOptions,
  initialOption,
  onChange,
  placeholder,
  isDisabled,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState(null);
  const [chosen, setChosen] = useState(initialOption);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef(null);
  const menuRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const visible = (loadOptions ? found?.options : options) || [];
  const selected = [...visible, chosen].find((option) => option?.value === value);
  const activeId = visible[activeIndex] && `${listId}-${activeIndex}`;

  useEffect(() => {
    if (isOpen) menuRef.current.querySelector("input, ul").focus();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      listRef.current.children[activeIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen, activeIndex]);

  // Пошук на сервері після паузи у наборі
  useEffect(() => {
    if (!isOpen || !loadOptions) return undefined;
    let isActual = true;
    const show = (result) => {
      if (!isActual) return;
      setFound({ ...result, query });
      setActiveIndex(0);
    };
    const timer = setTimeout(
      () => {
        loadOptions(query)
          .then(show)
          .catch((error) => show({ options: [], error: error.message }));
      },
      query ? DELAY : 0
    );
    return () => {
      isActual = false;
      clearTimeout(timer);
    };
  }, [isOpen, query, loadOptions]);

  const open = () => {
    setQuery("");
    setFound(null);
    setChosen(selected);
    setActiveIndex(Math.max(0, visible.indexOf(selected)));
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    wrapperRef.current.querySelector("button").focus();
  };

  const choose = (option) => {
    setChosen(option);
    onChange(option.value);
    close();
  };

  const handleButtonKeyDown = (e) => {
    if (!isOpen && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      open();
    }
  };

  const handleMenuKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(Math.min(activeIndex + 1, visible.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(Math.max(activeIndex - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      // Поки триває пошук, на екрані ще старі варіанти
      const isSearching = loadOptions && found?.query !== query;
      if (visible[activeIndex] && !isSearching) choose(visible[activeIndex]);
    } else if (e.key === "Escape") {
      // Закривається лише список, а не вся форма
      e.preventDefault();
      close();
    }
  };

  // Список закривається, коли фокус переходить на інший елемент
  const handleBlur = (e) => {
    if (!wrapperRef.current.contains(e.relatedTarget)) setIsOpen(false);
  };

  const getMessage = () => {
    if (loadOptions && !found) return "Завантаження...";
    if (found?.error) return found.error;
    if (visible.length === 0) return "Нічого не знайдено";
    if (found?.hasMore) return `Показано перші ${visible.length}, уточніть пошук`;
    return "";
  };
  const message = getMessage();

  return (
    <div className="dropdown" ref={wrapperRef} onBlur={handleBlur}>
      <button
        type="button"
        ref={ref}
        className="dropdown__button"
        aria-label={`${label}: ${selected ? selected.label : placeholder}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={isDisabled}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={handleButtonKeyDown}
      >
        <span className={selected ? "dropdown__value" : "dropdown__value muted"}>
          {selected ? selected.label : placeholder}
          {selected?.hint && <span className="dropdown__hint">{selected.hint}</span>}
        </span>
        <Icon name="expand" />
      </button>

      {isOpen && (
        <div className="dropdown__menu" ref={menuRef} onKeyDown={handleMenuKeyDown}>
          {loadOptions && (
            <input
              role="combobox"
              aria-label={label}
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeId}
              placeholder="Пошук"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            className="dropdown__list"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={activeId}
            onMouseDown={(e) => e.preventDefault()}
          >
            {visible.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={index === activeIndex ? "dropdown__option active" : "dropdown__option"}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => choose(option)}
              >
                <span className="dropdown__value">
                  {option.label}
                  {option.hint && <span className="dropdown__hint">{option.hint}</span>}
                </span>
                {option.value === value && <Icon name="check" size={18} />}
              </li>
            ))}
          </ul>
          {message && <p className="dropdown__message">{message}</p>}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
