import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

const NotFound = () => {
  useTitle("Сторінку не знайдено");
  return (
    <>
      <div style={{textAlign: "center"}}>
        <h1>Сторінку не знайдено</h1>
        <p>
          <Link to="/">Перейти до головної сторінки</Link>
        </p>
      </div>
    </>
  );
};

export default NotFound;