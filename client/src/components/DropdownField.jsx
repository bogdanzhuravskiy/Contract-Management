import { Controller } from "react-hook-form";
import Dropdown from "./Dropdown";
import Field from "./Field";

const DropdownField = ({ name, control, rules, label, isWide, ...dropdownProps }) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <Field label={label} error={fieldState.error} isWide={isWide} isGroup>
          <Dropdown
            ref={field.ref}
            label={label}
            value={field.value}
            onChange={field.onChange}
            {...dropdownProps}
          />
        </Field>
      )}
    />
  );
};

export default DropdownField;
