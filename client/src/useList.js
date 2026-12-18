import { useSearchParams } from "react-router-dom";
import { useFetch } from "./useFetch";

// Посторінковий список, параметри якого зберігаються в адресі
export const useList = (path, fixedParams = {}) => {
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams({ ...Object.fromEntries(params), ...fixedParams });
  const { data, error, reload } = useFetch(`${path}?${query}`);

  // Будь-яка зміна, крім самої сторінки, повертає на першу сторінку
  const change = (changes) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    Object.entries(changes).forEach(([name, value]) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
    setParams(next, { replace: true });
  };

  return { data, error, reload, params, change };
};
