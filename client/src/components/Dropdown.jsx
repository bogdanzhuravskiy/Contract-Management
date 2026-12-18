import { useEffect, useId, useRef, useState } from "react";
import { matches } from "../utils";
import Icon from "./Icon";

// options: value, label, hint (додатковий текст, за яким теж працює пошук)
const Dropdown = ({ ref, label, value, options, onChange, placeholder, isSearchable }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef(null);
  const menuRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const selected = options.find((option) => option.value === value);
  const visible = options.filter((option) => matches(query, option.label, option.hint || ""));

  const activeId = visible[activeIndex] && `${listId}-${activeIndex}`;

  useEffect(() => {
    if (isOpen) menuRef.current.querySelector("input, ul").focus();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      listRef.current.children[activeIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen, activeIndex]);

  const open = () => {
    setQuery("");
    setActiveIndex(Math.max(0, options.indexOf(selected)));
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    wrapperRef.current.querySelector("button").focus();
  };

  const choose = (option) => {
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
      if (visible[activeIndex]) choose(visible[activeIndex]);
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

  return (
    <div className="dropdown" ref={wrapperRef} onBlur={handleBlur}>
      <button
        type="button"
        ref={ref}
        className="dropdown__button"
        aria-label={`${label}: ${selected ? selected.label : placeholder}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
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
          {isSearchable && (
            <input
              role="combobox"
              aria-label={label}
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeId}
              placeholder="Пошук"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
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
          {visible.length === 0 && <p className="dropdown__empty">Нічого не знайдено</p>}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
