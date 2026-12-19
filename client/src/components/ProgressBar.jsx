import { useEffect, useState } from "react";
import { useNavigation, useRevalidator } from "react-router-dom";

const HIDE_DELAY = 450;

const ProgressBar = () => {
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const isLoading = navigation.state !== "idle" || revalidator.state !== "idle";
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (isLoading) {
      setStatus("loading");
      return undefined;
    }
    setStatus((current) => (current === "loading" ? "done" : current));
    const timer = setTimeout(() => setStatus("idle"), HIDE_DELAY);
    return () => clearTimeout(timer);
  }, [isLoading]);

  return <div className={`progress progress--${status}`} aria-hidden="true" />;
};

export default ProgressBar;
