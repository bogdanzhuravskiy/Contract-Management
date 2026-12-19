import { useEffect } from "react";

export const useTitle = (title) => {
  useEffect(() => {
    document.title = `Облік договорів - ${title}`;
  }, [title]);
};
