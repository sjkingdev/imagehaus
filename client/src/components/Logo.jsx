// export default function Logo({ size = 28 }) {
//   return (
//     <svg className="logo" width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
//       <rect width="512" height="512" rx="112" fill="var(--c-primary)" />
//       <path d="M146 404V248a110 110 0 0 1 220 0v156z" fill="var(--c-primary-ink)" />
//       <circle cx="256" cy="262" r="36" fill="var(--c-accent)" />
//     </svg>
//   );
// }

import logo from "../assets/ih_logo.svg";

export default function Logo({ size = 22 }) {
  return (
    <img
      src={logo}
      width={size}
      height={size}
      className="logo"
      alt="Logo"
    />
  );
}
