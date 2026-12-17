import type { Payload } from "payload";

type Props = { payload: Payload };

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <a
      href={href}
      style={{
        display: "block",
        padding: "16px 18px",
        borderRadius: 10,
        border: "1px solid var(--theme-elevation-100)",
        background: "var(--theme-elevation-50)",
        textDecoration: "none",
        color: "inherit",
      }}
    >
      <div style={{ fontSize: 13, opacity: 0.7 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
        {value.toLocaleString("en-US")}
      </div>
    </a>
  );
}

/** ISO timestamp `days` ago (kept outside the component so render stays pure). */
function isoDaysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/** Member numbers at the top of the dashboard. Server component: Payload passes its client in. */
export async function MembersSnapshot({ payload }: Props) {
  const weekAgo = isoDaysAgo(7);
  const now = isoDaysAgo(0);
  const pending = (type: "deposit" | "withdrawal") =>
    payload.count({
      collection: "transactions",
      where: { and: [{ type: { equals: type } }, { status: { equals: "pending" } }] },
      overrideAccess: true,
    });
  const [total, recent, blocked, sessions, deposits, withdrawals, trades] = await Promise.all([
    payload.count({ collection: "customers", overrideAccess: true }),
    payload.count({ collection: "customers", where: { createdAt: { greater_than: weekAgo } }, overrideAccess: true }),
    payload.count({ collection: "customers", where: { status: { equals: "blocked" } }, overrideAccess: true }),
    payload.count({ collection: "customer-sessions", where: { expiresAt: { greater_than: now } }, overrideAccess: true }),
    pending("deposit"),
    pending("withdrawal"),
    payload.count({ collection: "trades", where: { createdAt: { greater_than: isoDaysAgo(1) } }, overrideAccess: true }),
  ]);
  const base = "/admin/collections";
  return (
    <div style={{ marginBottom: 32 }}>
      <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Members</h2>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
        <Stat label="All members" value={total.totalDocs} href={`${base}/customers`} />
        <Stat
          label="Joined in the last 7 days"
          value={recent.totalDocs}
          href={`${base}/customers?where[createdAt][greater_than]=${encodeURIComponent(weekAgo)}`}
        />
        <Stat label="Signed in now" value={sessions.totalDocs} href={`${base}/customer-sessions`} />
        <Stat label="Blocked" value={blocked.totalDocs} href={`${base}/customers?where[status][equals]=blocked`} />
      </div>
      <h2 style={{ margin: "28px 0 12px", fontSize: 18 }}>Exchange</h2>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
        <Stat
          label="Deposits to review"
          value={deposits.totalDocs}
          href={`${base}/transactions?where[and][0][type][equals]=deposit&where[and][1][status][equals]=pending`}
        />
        <Stat
          label="Withdrawals to send"
          value={withdrawals.totalDocs}
          href={`${base}/transactions?where[and][0][type][equals]=withdrawal&where[and][1][status][equals]=pending`}
        />
        <Stat label="Trades in the last 24h" value={trades.totalDocs} href={`${base}/trades`} />
      </div>
    </div>
  );
}
