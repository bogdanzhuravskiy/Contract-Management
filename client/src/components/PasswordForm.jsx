import { useState } from "react";
import { useForm } from "react-hook-form";
import { request } from "../api";
import { passwordRules, requiredRules } from "../utils";
import Field from "./Field";
import FormActions from "./FormActions";
import Modal from "./Modal";

const PasswordForm = ({ onClose }) => {
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ defaultValues: { currentPassword: "", password: "", repeat: "" } });

  const onSubmit = async ({ currentPassword, password }) => {
    try {
      await request("PUT", "/auth/password", { currentPassword, password });
      onClose();
    } catch (error) {
      setServerError(error.message);
    }
  };

  return (
    <Modal title="Зміна пароля" isDirty={isDirty} onClose={onClose}>
      <form className="form" name="passwordForm" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <p className="alert" role="alert">
            {serverError}
          </p>
        )}

        <Field label="Поточний пароль *" error={errors.currentPassword} isWide>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Введіть поточний пароль"
            {...register("currentPassword", requiredRules)}
          />
        </Field>

        <Field label="Новий пароль *" error={errors.password}>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Від 8 символів"
            {...register("password", {
              ...passwordRules,
              validate: (value) =>
                value !== getValues("currentPassword") || "Новий пароль не може збігатися з поточним",
            })}
          />
        </Field>

        <Field label="Повторіть новий пароль *" error={errors.repeat}>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Ще раз новий пароль"
            {...register("repeat", {
              validate: (value) => value === getValues("password") || "Паролі не збігаються",
            })}
          />
        </Field>

        <FormActions isSubmitting={isSubmitting} onCancel={onClose} />
      </form>
    </Modal>
  );
};

export default PasswordForm;
