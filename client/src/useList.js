import { useNavigation, useRevalidator, useSearchParams } from "react-router-dom";

const NOT_FILTERS = ["page", "sort", "order"];

// Посторінковий список, параметри якого зберігаються в адресі
export const useList = (data) => {
  const [params, setParams] = useSearchParams();
  const { revalidate } = useRevalidator();
  const { location: nextLocation } = useNavigation();

  // Будь-яка зміна, крім самої сторінки, повертає на першу сторінку
  const change = (changes) => {
    // Якщо попередня зміна ще завантажується, вона не губиться
    const next = new URLSearchParams(nextLocation ? nextLocation.search : params);
    next.delete("page");
    Object.entries(changes).forEach(([name, value]) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const filters = [...params.keys()].filter((name) => !NOT_FILTERS.includes(name));
  const reset = () => change(Object.fromEntries(filters.map((name) => [name, ""])));

  return { data, params, change, reset, isFiltered: filters.length > 0, reload: revalidate };
};
