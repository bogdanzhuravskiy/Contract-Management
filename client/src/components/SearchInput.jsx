import { useEffect, useState } from "react";

const DELAY = 300;

// Запит надсилається після паузи у наборі, а не на кожну літеру
const SearchInput = ({ value, onChange, ...inputProps }) => {
  const [text, setText] = useState(value);

  useEffect(() => setText(value), [value]);

  useEffect(() => {
    if (text === value) return undefined;
    const timer = setTimeout(() => onChange(text), DELAY);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <input type="search" value={text} onChange={(e) => setText(e.target.value)} {...inputProps} />
  );
};

export default SearchInput;
