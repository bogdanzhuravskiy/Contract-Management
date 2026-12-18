import { Link } from "react-router-dom";
import Icon from "./Icon";

const BackLink = ({ to, children }) => {
  return (
    <Link to={to} className="back">
      <Icon name="back" size={18} />
      {children}
    </Link>
  );
};

export default BackLink;
