import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { request } from "../api";
import { useIsAdmin, useUser } from "../useUser";
import { USER_ROLES } from "../utils";
import Icon from "./Icon";
import PasswordForm from "./PasswordForm";

const Navbar = () => {
  const user = useUser();
  const isAdmin = useIsAdmin();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await request("POST", "/auth/logout").catch(() => null);
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <span className="navbar__title">Облік договорів</span>
        <nav className="navbar__links">
          <NavLink to="/">Огляд</NavLink>
          <NavLink to="/clients">Клієнти</NavLink>
          <NavLink to="/contracts">Договори</NavLink>
          <NavLink to="/payments">Платежі</NavLink>
          {isAdmin && <NavLink to="/users">Користувачі</NavLink>}
          {isAdmin && <NavLink to="/history">Журнал</NavLink>}
        </nav>
        <div className="navbar__user">
          <div className="navbar__user__info">
            <button
              type="button"
              className="btn btn--text navbar__name"
              title="Змінити пароль"
              onClick={() => setIsFormOpen(true)}
            >
              {user.name}
            </button>
            <span
              className="navbar__user_role"
            >
              {USER_ROLES[user.role]}
            </span>
          </div>
          
          <button
            type="button"
            className="btn btn--icon"
            title="Вийти"
            aria-label="Вийти"
            onClick={handleLogout}
          >
            <Icon name="logout" />
          </button>
        </div>
      </div>
      {isFormOpen && <PasswordForm onClose={() => setIsFormOpen(false)} />}
    </header>
  );
};

export default Navbar;
