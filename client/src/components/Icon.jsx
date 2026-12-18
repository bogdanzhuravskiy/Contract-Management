// Material Symbols з https://icon-sets.iconify.design/material-symbols/
const PATHS = {
  back: "m7.825 13l5.6 5.6L12 20l-8-8l8-8l1.425 1.4l-5.6 5.6H20v2z",
  up: "M11 20V7.825l-5.6 5.6L4 12l8-8l8 8l-1.4 1.425l-5.6-5.6V20z",
  down: "M11 4v12.175l-5.6-5.6L4 12l8 8l8-8l-1.4-1.425l-5.6 5.6V4z",
  expand: "m12 15.4l-6-6L7.4 8l4.6 4.6L16.6 8L18 9.4z",
  check: "m9.55 18l-5.7-5.7l1.425-1.425L9.55 15.15l9.175-9.175L20.15 7.4z",
};

const Icon = ({ name, size = 20 }) => {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d={PATHS[name]} />
    </svg>
  );
};

export default Icon;
