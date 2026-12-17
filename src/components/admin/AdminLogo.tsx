/* eslint-disable @next/next/no-img-element -- Payload renders these outside next/image's context. */

/** Login screen logo. */
export function AdminLogo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <img src="/auren-logo.svg" alt="" width={58} height={40} />
      <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.02em" }}>Auren</span>
    </div>
  );
}

/** Small mark in the admin nav. */
export function AdminIcon() {
  return <img src="/auren-logo.svg" alt="Auren" width={29} height={20} />;
}
