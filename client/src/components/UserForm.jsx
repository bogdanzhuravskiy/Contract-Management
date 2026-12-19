import { useState } from "react";
import { useForm } from "react-hook-form";
import { request } from "../api";
import { useUser } from "../useUser";
import {
  MANAGED_ROLES,
  TEXT_LENGTH,
  USER_ROLES,
  passwordRules,
  requiredRules,
  toOptions,
} from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Modal from "./Modal";

const UserForm = ({ user, onClose, onSaved }) => {
  const currentUser = useUser();
  const isOwn = user?.id === currentUser.id;
  const roles = MANAGED_ROLES[currentUser.role];
  const canChangeRole = !isOwn && roles.length > 1;
  const [serverError, setServerError] = useState("");
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: { name: "", login: "", role: "manager", ...user, password: "" },
  });

  const send = async (method, path, body) => {
    try {
      await request(method, path, body);
      onSaved();
    } catch (error) {
      setServerError(error.message);
    }
  };

  const onSubmit = (data) =>
    user ? send("PUT", `/users/${user.id}`, data) : send("POST", "/users", data);

  const handleDelete = () => send("DELETE", `/users/${user.id}`);

  return (
    <Modal
      title={user ? "Редагування користувача" : "Новий користувач"}
      isDirty={isDirty}
      onClose={onClose}
    >
      <form className="form" name="userForm" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <p className="alert" role="alert">
            {serverError}
          </p>
        )}

        <Field label="Ім'я *" error={errors.name} isWide>
          <input
            autoComplete="off"
            placeholder="Прізвище та ім'я"
            maxLength={TEXT_LENGTH}
            {...register("name", requiredRules)}
          />
        </Field>

        <Field label="Логін *" error={errors.login}>
          <input
            autoComplete="off"
            placeholder="Латиницею, від 3 символів"
            {...register("login", requiredRules)}
          />
        </Field>

        <DropdownField
          name="role"
          control={control}
          label="Роль"
          options={toOptions(USER_ROLES).filter(
            ({ value }) => !canChangeRole || roles.includes(value)
          )}
          isDisabled={!canChangeRole}
        />

        {/* Власний пароль змінюється окремо, з перевіркою поточного */}
        {!isOwn && (
          <Field label={user ? "Новий пароль" : "Пароль *"} error={errors.password} isWide>
            <input
              type="password"
              autoComplete="new-password"
              placeholder={user ? "Залиште порожнім, щоб не змінювати" : "Від 8 символів"}
              {...register("password", { ...passwordRules, required: !user && passwordRules.required })}
            />
          </Field>
        )}

        <FormActions
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onDelete={user && !isOwn && handleDelete}
        />
      </form>
    </Modal>
  );
};

export default UserForm;
