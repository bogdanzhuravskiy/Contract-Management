import { CONTRACT_STATUSES } from "../utils";

const Status = ({ value }) => {
  return <span className={`status status--${value}`}>{CONTRACT_STATUSES[value]}</span>;
};

export default Status;
