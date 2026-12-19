import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { request } from "../api";
import {
  SCHEDULE_PERIODS,
  addPeriod,
  formatMoney,
  moneyRules,
  parseMoney,
  toInput,
  toKopecks,
  toOptions,
} from "../utils";
import DropdownField from "./DropdownField";
import Field from "./Field";
import FormActions from "./FormActions";
import Icon from "./Icon";
import Modal from "./Modal";

const MAX_COUNT = 120;

// Ділить суму порівну, залишок копійок додається до останнього платежу
const buildItems = (amount, { count, firstDate, period }) => {
  const total = toKopecks(amount);
  const part = Math.floor(total / count);
  return Array.from({ length: count }, (_, index) => ({
    date: addPeriod(firstDate, period, index),
    amount: toInput((index === count - 1 ? total - part * (count - 1) : part) / 100),
  }));
};

const ScheduleForm = ({ contract, onClose, onSaved }) => {
  const { id, amount, schedule, startDate } = contract;
  const [error, setError] = useState("");
  const {
    control,
    register,
    handleSubmit,
    getValues,
    trigger,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      count: schedule.length || 3,
      firstDate: schedule[0]?.date || startDate,
      period: "month",
      items: schedule.map((item) => ({ date: item.date, amount: toInput(item.amount) })),
    },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: "items" });

  const total = watch("items").reduce((sum, item) => sum + (toKopecks(parseMoney(item.amount)) || 0), 0);
  const difference = toKopecks(amount) - total;

  const handleBuild = async () => {
    if (!(await trigger(["count", "firstDate"]))) return;
    const { count, firstDate, period } = getValues();
    setError("");
    replace(buildItems(amount, { count: Number(count), firstDate, period }));
  };

  const save = async (items) => {
    try {
      await request("PUT", `/contracts/${id}/schedule`, { items });
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  const onSubmit = ({ items }) => {
    if (items.length === 0) {
      setError("Додайте хоча б один платіж");
      return undefined;
    }
    // Нерозподілена сума вже показана під списком
    if (difference !== 0) return undefined;
    return save(items.map((item) => ({ date: item.date, amount: parseMoney(item.amount) })));
  };

  return (
    <Modal title="Графік платежів" isDirty={isDirty} onClose={onClose}>
      <form className="form" name="scheduleForm" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Кількість платежів" error={errors.count}>
          <input
            type="number"
            min="1"
            max={MAX_COUNT}
            placeholder={`Від 1 до ${MAX_COUNT}`}
            {...register("count", {
              validate: (value) =>
                (/^\d+$/.test(value) && value >= 1 && value <= MAX_COUNT) ||
                `Вкажіть число від 1 до ${MAX_COUNT}`,
            })}
          />
        </Field>
        <Field label="Перший платіж" error={errors.firstDate}>
          <input type="date" {...register("firstDate", { required: "Вкажіть дату" })} />
        </Field>
        <DropdownField
          name="period"
          control={control}
          label="Періодичність"
          options={toOptions(SCHEDULE_PERIODS)}
        />
        <button type="button" className="btn form__button" onClick={handleBuild}>
          Розподілити порівну
        </button>

        {fields.length > 0 && (
          <ul className="schedule">
            {fields.map((field, index) => (
              <li key={field.id}>
                <Field label="Дата" error={errors.items?.[index]?.date}>
                  <input
                    type="date"
                    {...register(`items.${index}.date`, {
                      required: "Вкажіть дату",
                      validate: (value) => value >= startDate || "Раніше початку договору",
                    })}
                  />
                </Field>
                <Field label="Сума, ₴" error={errors.items?.[index]?.amount}>
                  <input
                    inputMode="decimal"
                    placeholder="0,00"
                    {...register(`items.${index}.amount`, moneyRules)}
                  />
                </Field>
                <button
                  type="button"
                  className="btn btn--icon"
                  title="Прибрати платіж"
                  aria-label="Прибрати платіж"
                  onClick={() => remove(index)}
                >
                  <Icon name="delete" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="form__hint">
          <button
            type="button"
            className="btn btn--text"
            onClick={() =>
              append({
                date: "",
                amount: difference > 0 ? toInput(difference / 100) : "",
              })
            }
          >
            Додати платіж
          </button>
          {fields.length > 0 && difference !== 0 && (
            <span className="danger">
              {difference > 0 ? "Не розподілено" : "Зайва сума"}:{" "}
              {formatMoney(Math.abs(difference) / 100)}
            </span>
          )}
        </p>

        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}

        <FormActions
          isSubmitting={isSubmitting}
          onCancel={onClose}
          onDelete={schedule.length > 0 && (() => save([]))}
        />
      </form>
    </Modal>
  );
};

export default ScheduleForm;
