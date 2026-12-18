import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <>
      <h1>Сторінку не знайдено</h1>
      <p>
        <Link to="/clients">Перейти до списку клієнтів</Link>
      </p>
    </>
  );
};

export default NotFound;
