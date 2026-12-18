import { useEffect, useRef } from "react";

const Modal = ({ title, onClose, children }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const handleCancel = (e) => {
    e.preventDefault();
    onClose();
  };

  return (
    <dialog ref={dialogRef} className="modal" aria-label={title} onCancel={handleCancel}>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
};

export default Modal;
