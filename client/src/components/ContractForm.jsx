import { useState } from "react";
import { useForm } from "react-hook-form";
import { request, searchOptions } from "../api";
import { CONTRACT_STATUSES, moneyRules, parseMoney, toOptions, today } from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Modal from "./Modal";

const toClientOption = ({ id, name, code }) => ({ value: id, label: name, hint: code });
const loadClients = searchOptions("/clients", {}, toClientOption);

const ContractForm = ({ contract, client, onClose, onSaved, onDeleted }) => {
  const [serverError, setServerError] = useState("");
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
          clientId: client?.id || "",
          number: "",
          subject: "",
          amount: "",
          startDate: today(),
          endDate: "",
          status: "active",
          note: "",
        },
  });

  const initialClient = contract
    ? { value: contract.clientId, label: contract.clientName }
    : client && toClientOption(client);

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
      <form className="form" name="contractForm" onSubmit={handleSubmit(onSubmit)} noValidate>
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
          loadOptions={loadClients}
          initialOption={initialClient}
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
    </Modal>
  );
};

export default ContractForm;
