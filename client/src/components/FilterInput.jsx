import { useDelayedValue } from "../useDelayedValue";

const FilterInput = ({ value, onChange, ...inputProps }) => {
  const [text, setText] = useDelayedValue(value, onChange);

  return <input value={text} onChange={(e) => setText(e.target.value)} {...inputProps} />;
};

export default FilterInput;
