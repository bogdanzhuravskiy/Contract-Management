import { useState } from "react";

const FormActions = ({ isSubmitting, onCancel, onDelete }) => {
  const [isConfirming, setIsConfirming] = useState(false);

  const handleDelete = () => {
    setIsConfirming(false);
    onDelete();
  };

  // Різні key не дають React перетворити натиснуту кнопку на «Зберегти» і надіслати форму
  if (isConfirming) {
    return (
      <div key="confirm" className="form__actions">
        <span className="form__question">Видалити запис остаточно?</span>
        <button type="button" className="btn" onClick={() => setIsConfirming(false)}>
          Ні
        </button>
        <button type="button" className="btn btn--danger" onClick={handleDelete}>
          Так, видалити
        </button>
      </div>
    );
  }

  return (
    <div key="actions" className="form__actions">
      {onDelete && (
        <button
          type="button"
          className="btn btn--text btn--delete"
          onClick={() => setIsConfirming(true)}
        >
          Видалити
        </button>
      )}
      <button type="button" className="btn" onClick={onCancel}>
        Скасувати
      </button>
      <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
        Зберегти
      </button>
    </div>
  );
};

export default FormActions;
