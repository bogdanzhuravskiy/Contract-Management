import { useCallback, useEffect, useState } from "react";
import { request } from "./api";

export const useFetch = (path) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    let isActual = true;
    request("GET", path)
      .then((result) => {
        if (!isActual) return;
        setData(result);
        setError("");
      })
      .catch((err) => isActual && setError(err.message));
    return () => {
      isActual = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  return { data, error, reload };
};
