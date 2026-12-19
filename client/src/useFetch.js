import { useEffect, useState } from "react";
import { request } from "./api";

export const useFetch = (path) => {
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!path) return undefined;
    let isActual = true;
    request("GET", path)
      .then((result) => isActual && setData(result))
      .catch(() => isActual && setData(null));
    return () => {
      isActual = false;
    };
  }, [path]);

  return { data };
};
