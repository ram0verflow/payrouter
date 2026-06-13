import { NavLink } from "react-router-dom";

export default function NavItem({
  to,
  label,
}: {
  to: string;
  label: string;
}) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `block px-3 py-1.5 text-sm font-medium transition-none ${
          isActive
            ? "text-text-primary bg-accent-subtle border-l-2 border-accent"
            : "text-text-secondary border-l-2 border-transparent hover:text-text-primary"
        }`
      }
    >
      {label}
    </NavLink>
  );
}
