const Message = ({ error }) => {
  return error ? (
    <p className="alert" role="alert">
      {error}
    </p>
  ) : (
    <p className="empty">Завантаження...</p>
  );
};

export default Message;
