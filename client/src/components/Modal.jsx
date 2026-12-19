import { useEffect, useRef, useState } from "react";

// isDirty: у формі є незбережені зміни, перед закриттям потрібне підтвердження
const Modal = ({ title, isDirty, onClose, children }) => {
  const dialogRef = useRef(null);
  const isBackdropPressed = useRef(false);
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    const page = document.documentElement;
    // Відступ замість скролбару, щоб сторінка не зміщувалася
    document.body.style.paddingRight = `${window.innerWidth - page.clientWidth}px`;
    page.style.overflow = "hidden";
    dialog.showModal();

    return () => {
      dialog.close();
      page.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, []);

  const handleClose = () => {
    if (isDirty) setIsAsking(!isAsking);
    else onClose();
  };

  // Повторний Escape браузер обробляє сам і закриває вікно, тому подію перехоплено
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleCancel = (e) => {
    e.preventDefault();
    handleClose();
  };

  // Вікно не закривається, якщо натискання почалося всередині форми
  const handleMouseDown = (e) => {
    isBackdropPressed.current = e.target === dialogRef.current;
  };

  const handleClick = (e) => {
    if (isBackdropPressed.current && e.target === dialogRef.current) handleClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-label={title}
      onCancel={handleCancel}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <div className="modal__body">
        <h2>{title}</h2>
        {children}
      </div>
      {isAsking && (
        <div className="modal__confirm" role="alert">
          <span>Закрити без збереження?</span>
          <button type="button" className="btn" autoFocus onClick={() => setIsAsking(false)}>
            Продовжити
          </button>
          <button type="button" className="btn btn--danger" onClick={onClose}>
            Закрити
          </button>
        </div>
      )}
    </dialog>
  );
};

export default Modal;
