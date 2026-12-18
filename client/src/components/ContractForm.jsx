import { useState } from "react";
import { useForm } from "react-hook-form";
import { request } from "../api";
import { useFetch } from "../useFetch";
import { CONTRACT_STATUSES, moneyRules, parseMoney, toOptions, today } from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Message from "./Message";
import Modal from "./Modal";

const ContractForm = ({ contract, clientId, onClose, onSaved, onDeleted }) => {
  const [serverError, setServerError] = useState("");
  const { data: clients, error: clientsError } = useFetch("/clients");
  const {
    control,
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: contract
      ? { ...contract, amount: String(contract.amount).replace(".", ",") }
      : {
          clientId: clientId || "",
          number: "",
          subject: "",
          amount: "",
          startDate: today(),
          endDate: "",
          status: "active",
          note: "",
        },
  });

  const onSubmit = async (data) => {
    const body = { ...data, amount: parseMoney(data.amount) };
    try {
      const saved = contract
        ? await request("PUT", `/contracts/${contract.id}`, body)
        : await request("POST", "/contracts", body);
      onSaved(saved);
    } catch (error) {
      setServerError(error.message);
    }
  };

  const handleDelete = async () => {
    try {
      await request("DELETE", `/contracts/${contract.id}`);
      onDeleted();
    } catch (error) {
      setServerError(error.message);
    }
  };

  return (
    <Modal title={contract ? "Редагування договору" : "Новий договір"} onClose={onClose}>
      {!clients ? (
        <Message error={clientsError} />
      ) : (
        <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <p className="alert" role="alert">
              {serverError}
            </p>
          )}

          <DropdownField
            name="clientId"
            control={control}
            rules={{ required: "Оберіть клієнта" }}
            label="Клієнт *"
            placeholder="Оберіть клієнта"
            options={clients.map(({ id, name, code }) => ({ value: id, label: name, hint: code }))}
            isSearchable
            isWide
          />

          <Field label="Предмет договору *" error={errors.subject} isWide>
            <input
              {...register("subject", {
                validate: (value) => value.trim() !== "" || "Поле обов'язкове для заповнення",
              })}
            />
          </Field>

          <Field label="Номер">
            <input placeholder="Присвоїти автоматично" {...register("number")} />
          </Field>

          <Field label="Сума, грн *" error={errors.amount}>
            <input inputMode="decimal" {...register("amount", moneyRules)} />
          </Field>

          <Field label="Дата початку *" error={errors.startDate}>
            <input type="date" {...register("startDate", { required: "Вкажіть дату" })} />
          </Field>

          <Field label="Дата завершення *" error={errors.endDate}>
            <input
              type="date"
              {...register("endDate", {
                required: "Вкажіть дату",
                validate: (value) =>
                  value >= getValues("startDate") || "Не може бути раніше дати початку",
              })}
            />
          </Field>

          <DropdownField
            name="status"
            control={control}
            label="Статус"
            options={toOptions(CONTRACT_STATUSES)}
          />

          <Field label="Примітка" isWide>
            <textarea rows="2" {...register("note")} />
          </Field>

          <FormActions
            isSubmitting={isSubmitting}
            onCancel={onClose}
            onDelete={contract && handleDelete}
          />
        </form>
      )}
    </Modal>
  );
};

export default ContractForm;
