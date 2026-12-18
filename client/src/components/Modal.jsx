import { useEffect, useRef } from "react";

const Modal = ({ title, onClose, children }) => {
  const dialogRef = useRef(null);
  const isBackdropPressed = useRef(false);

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

  const handleCancel = (e) => {
    e.preventDefault();
    onClose();
  };

  // Вікно не закривається, якщо натискання почалося всередині форми
  const handleMouseDown = (e) => {
    isBackdropPressed.current = e.target === dialogRef.current;
  };

  const handleClick = (e) => {
    if (isBackdropPressed.current && e.target === dialogRef.current) onClose();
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
    </dialog>
  );
};

export default Modal;
