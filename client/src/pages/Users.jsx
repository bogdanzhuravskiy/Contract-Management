import { useState } from "react";
import { useLoaderData } from "react-router-dom";
import Table from "../components/Table";
import UserForm from "../components/UserForm";
import { useList } from "../useList";
import { useUser } from "../useUser";
import { useTitle } from "../useTitle";
import { MANAGED_ROLES, USER_ROLES } from "../utils";

const Users = () => {
  useTitle("Користувачі");
  const list = useList(useLoaderData());
  const currentUser = useUser();
  const [form, setForm] = useState(null);

  const handleSaved = () => {
    setForm(null);
    list.reload();
  };

  const canEdit = ({ id, role }) =>
    id === currentUser.id || MANAGED_ROLES[currentUser.role].includes(role);

  const columns = [
    { key: "name", title: "Ім'я" },
    { key: "login", title: "Логін" },
    { key: "role", title: "Роль", render: ({ role }) => USER_ROLES[role] },
    {
      key: "actions",
      title: "",
      isNumber: true,
      render: (user) =>
        canEdit(user) && (
          <button type="button" className="btn btn--text" onClick={() => setForm({ user })}>
            Змінити
          </button>
        ),
    },
  ];

  return (
    <>
      <div className="page__head">
        <h1>Користувачі</h1>
        <button type="button" className="btn btn--primary" onClick={() => setForm({})}>
          Додати користувача
        </button>
      </div>

      <Table columns={columns} list={list} emptyText="Користувачів ще немає." />

      {form && <UserForm user={form.user} onClose={() => setForm(null)} onSaved={handleSaved} />}
    </>
  );
};

export default Users;
