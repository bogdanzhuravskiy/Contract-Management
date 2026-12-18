import { useState } from "react";
import { useForm } from "react-hook-form";
import { request } from "../api";
import { CLIENT_TYPES, toOptions } from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Modal from "./Modal";

const emptyClient = {
  type: "company",
  name: "",
  code: "",
  contact: "",
  phone: "",
  email: "",
  address: "",
  note: "",
};

const ClientForm = ({ client, onClose, onSaved, onDeleted }) => {
  const [serverError, setServerError] = useState("");
  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: client || emptyClient });

  const isCompany = watch("type") === "company";

  const onSubmit = async (data) => {
    try {
      const saved = client
        ? await request("PUT", `/clients/${client.id}`, data)
        : await request("POST", "/clients", data);
      onSaved(saved);
    } catch (error) {
      setServerError(error.message);
    }
  };

  const handleDelete = async () => {
    try {
      await request("DELETE", `/clients/${client.id}`);
      onDeleted();
    } catch (error) {
      setServerError(error.message);
    }
  };

  return (
    <Modal title={client ? "Редагування клієнта" : "Новий клієнт"} onClose={onClose}>
      <form className="form" name="clientForm" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <p className="alert" role="alert">
            {serverError}
          </p>
        )}

        <DropdownField
          name="type"
          control={control}
          label="Тип клієнта"
          options={toOptions(CLIENT_TYPES)}
        />

        <Field label={isCompany ? "Код ЄДРПОУ" : "РНОКПП"} error={errors.code}>
          <input
            inputMode="numeric"
            {...register("code", {
              validate: (value, { type }) => {
                const length = type === "company" ? 8 : 10;
                const isCorrect = !value || new RegExp(`^\\d{${length}}$`).test(value.trim());
                return isCorrect || `Код має містити ${length} цифр`;
              },
            })}
          />
        </Field>

        <Field label={isCompany ? "Назва *" : "ПІБ *"} error={errors.name} isWide>
          <input
            {...register("name", {
              validate: (value) => value.trim() !== "" || "Поле обов'язкове для заповнення",
            })}
          />
        </Field>

        <Field label="Телефон *" error={errors.phone}>
          <input
            type="tel"
            placeholder="+380"
            {...register("phone", {
              required: "Поле обов'язкове для заповнення",
              validate: (value) =>
                /^\+?[\d\s()-]{10,20}$/.test(value.trim()) || "Некоректний номер телефону",
            })}
          />
        </Field>

        <Field label="Email" error={errors.email}>
          <input
            type="email"
            {...register("email", {
              pattern: {
                value: /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/,
                message: "Некоректна адреса email",
              },
            })}
          />
        </Field>

        {isCompany && (
          <Field label="Контактна особа" isWide>
            <input {...register("contact")} />
          </Field>
        )}

        <Field label="Адреса" isWide>
          <input {...register("address")} />
        </Field>

        <Field label="Примітка" isWide>
          <textarea rows="2" {...register("note")} />
        </Field>

        <FormActions
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onDelete={client && handleDelete}
        />
      </form>
    </Modal>
  );
};

export default ClientForm;
