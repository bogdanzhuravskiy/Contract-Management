import { useEffect, useRef, useState } from "react";

const DELAY = 300;

// debounce
export const useDelayedValue = (value, onChange) => {
  const [draft, setDraft] = useState(value);
  const sent = useRef(value);

  // якщо значення змінилося ззовні
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === sent.current) return undefined;
    const timer = setTimeout(() => {
      sent.current = draft;
      onChange(draft);
    }, DELAY);
    return () => clearTimeout(timer);
  }, [draft, onChange]);

  return [draft, setDraft];
};
