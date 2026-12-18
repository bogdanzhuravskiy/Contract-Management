import { NavLink } from "react-router-dom";

const Navbar = () => {
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <span className="navbar__title">Облік договорів</span>
        <nav className="navbar__links">
          <NavLink to="/clients">Клієнти</NavLink>
          <NavLink to="/contracts">Договори</NavLink>
          <NavLink to="/payments">Платежі</NavLink>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
