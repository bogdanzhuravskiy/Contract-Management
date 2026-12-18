const Field = ({ label, error, isWide, isGroup, children }) => {
  const Wrapper = isGroup ? "div" : "label";

  return (
    <Wrapper className={isWide ? "field field--wide" : "field"}>
      <span className="field__label">{label}</span>
      {children}
      {error && <span className="field__error">{error.message}</span>}
    </Wrapper>
  );
};

export default Field;
