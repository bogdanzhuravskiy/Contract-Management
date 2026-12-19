import { useRouteError } from "react-router-dom";
import { useTitle } from "../useTitle";

const ErrorMessage = () => {
  useTitle("Помилка");
  const error = useRouteError();

  return (
    <p className="alert" role="alert">
      {error.message}
    </p>
  );
};

export default ErrorMessage;
