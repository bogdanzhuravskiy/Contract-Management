import { useState } from "react";
import { useForm } from "react-hook-form";
import { request } from "../api";
import { useFetch } from "../useFetch";
import {
  PAYMENT_METHODS,
  formatMoney,
  isPayable,
  moneyRules,
  parseMoney,
  toOptions,
  today,
} from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Message from "./Message";
import Modal from "./Modal";

const toInput = (amount) => String(amount).replace(".", ",");

const PaymentForm = ({ payment, contractId, onClose, onSaved }) => {
  const [serverError, setServerError] = useState("");
  const { data: contracts, error: contractsError } = useFetch("/contracts");
  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: payment
      ? { ...payment, amount: toInput(payment.amount) }
      : { contractId: contractId || "", amount: "", date: today(), method: "bank", note: "" },
  });

  // Лише договори, за якими ще можна внести платіж
  const available = (contracts || []).filter(
    ({ id, status, balance }) => id === payment?.contractId || (isPayable(status) && balance > 0)
  );

  // Під час редагування сума самого платежу повертається до залишку
  const selectedId = watch("contractId");
  const selected = available.find(({ id }) => id === selectedId);
  const ownAmount = selectedId === payment?.contractId ? payment.amount : 0;
  const balance = selected ? Math.round((selected.balance + ownAmount) * 100) / 100 : 0;

  const onSubmit = async (data) => {
    const body = { ...data, amount: parseMoney(data.amount) };
    try {
      if (payment) {
        await request("PUT", `/payments/${payment.id}`, body);
      } else {
        await request("POST", "/payments", body);
      }
      onSaved();
    } catch (error) {
      setServerError(error.message);
    }
  };

  const handleDelete = async () => {
    try {
      await request("DELETE", `/payments/${payment.id}`);
      onSaved();
    } catch (error) {
      setServerError(error.message);
    }
  };

  return (
    <Modal title={payment ? "Редагування платежу" : "Новий платіж"} onClose={onClose}>
      {!contracts ? (
        <Message error={contractsError} />
      ) : (
        <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <p className="alert" role="alert">
              {serverError}
            </p>
          )}

          <DropdownField
            name="contractId"
            control={control}
            rules={{ required: "Оберіть договір" }}
            label="Договір *"
            placeholder="Оберіть договір"
            options={available.map(({ id, number, clientName }) => ({
              value: id,
              label: number,
              hint: clientName,
            }))}
            isSearchable
            isWide
          />

          {selected && (
            <p className="form__hint">
              Залишок до сплати: <b>{formatMoney(balance)}</b>
              <button
                type="button"
                className="btn btn--text"
                onClick={() => setValue("amount", toInput(balance), { shouldValidate: true })}
              >
                Внести всю суму
              </button>
            </p>
          )}

          <Field label="Сума, грн *" error={errors.amount}>
            <input inputMode="decimal" {...register("amount", moneyRules)} />
          </Field>

          <Field label="Дата *" error={errors.date}>
            <input type="date" {...register("date", { required: "Вкажіть дату" })} />
          </Field>

          <DropdownField
            name="method"
            control={control}
            label="Спосіб оплати"
            options={toOptions(PAYMENT_METHODS)}
          />

          <Field label="Примітка" isWide>
            <input {...register("note")} />
          </Field>

          <FormActions
            isSubmitting={isSubmitting}
            onCancel={onClose}
            onDelete={payment && handleDelete}
          />
        </form>
      )}
    </Modal>
  );
};

export default PaymentForm;
