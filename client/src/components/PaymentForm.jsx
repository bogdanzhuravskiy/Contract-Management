import { useState } from "react";
import { useForm } from "react-hook-form";
import { request, searchOptions } from "../api";
import { useFetch } from "../useFetch";
import { useIsAdmin } from "../useUser";
import {
  NOTE_LENGTH,
  PAYMENT_METHODS,
  formatMoney,
  moneyRules,
  parseMoney,
  toInput,
  toOptions,
  today,
} from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Modal from "./Modal";

const toContractOption = ({ id, number, clientName }) => ({
  value: id,
  label: number,
  hint: clientName,
});

// Лише договори, за якими ще можна внести платіж
const loadContracts = searchOptions("/contracts", { payable: 1 }, toContractOption);

const PaymentForm = ({ payment, contract, onClose, onSaved }) => {
  const isAdmin = useIsAdmin();
  const [serverError, setServerError] = useState("");
  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: payment
      ? { ...payment, amount: toInput(payment.amount) }
      : { contractId: contract?.id || "", amount: "", date: today(), method: "bank", note: "" },
  });

  const initialContract = payment
    ? { value: payment.contractId, label: payment.contractNumber, hint: payment.clientName }
    : contract && toContractOption(contract);

  const selectedId = watch("contractId");
  const { data } = useFetch(selectedId ? `/contracts/${selectedId}` : null);
  const selected = data?.id === selectedId ? data : null;

  // Під час редагування сума самого платежу повертається до залишку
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

  // Реєструється першим, щоб фокус при помилці ставав на перше поле
  register("contractId");

  return (
    <Modal title={payment ? "Редагування платежу" : "Новий платіж"} isDirty={isDirty} onClose={onClose}>
      <form className="form" name="paymentForm" onSubmit={handleSubmit(onSubmit)} noValidate>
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
          loadOptions={loadContracts}
          initialOption={initialContract}
          isWide
        />

        {selected && (
          <p className="form__hint">
            Залишок до сплати: <b>{formatMoney(balance)}</b>
            <button
              type="button"
              className="btn btn--text"
              onClick={() =>
                setValue("amount", toInput(balance), { shouldValidate: true, shouldDirty: true })
              }
            >
              Внести всю суму
            </button>
          </p>
        )}

        <Field label="Сума, ₴ *" error={errors.amount}>
          <input inputMode="decimal" placeholder="0,00" {...register("amount", moneyRules)} />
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
          <input
            maxLength={NOTE_LENGTH}
            placeholder="Наприклад, аванс"
            {...register("note")}
          />
        </Field>

        <FormActions
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onDelete={isAdmin && payment && handleDelete}
        />
      </form>
    </Modal>
  );
};

export default PaymentForm;
