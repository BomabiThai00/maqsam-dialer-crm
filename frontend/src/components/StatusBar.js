import React, { useEffect, useState } from "react";

export default function StatusBar({ status, tokenExpiry, error }) {
  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (status !== "active" || !tokenExpiry) {
      setRemaining(null);
      return;
    }

    const tick = () => {
      const left = Math.max(0, Math.ceil((tokenExpiry - Date.now()) / 1000));
      setRemaining(left);
    };

    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [status, tokenExpiry]);

  const dotClass =
    status === "active"
      ? "dot dot-ok"
      : status === "expired"
      ? "dot dot-warn"
      : status === "error"
      ? "dot dot-err"
      : "dot dot-idle";

  const statusLabel =
    status === "active"
      ? "Connected"
      : status === "expired"
      ? "Token expired"
      : status === "loading"
      ? "Authenticating…"
      : status === "error"
      ? "Error"
      : "Idle";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <p className="section-title">Status</p>

      <div className="status-bar">
        <div className="status-row">
          <span className="status-label">Connection</span>
          <span className="status-value">
            <span className={dotClass} />
            {statusLabel}
          </span>
        </div>

        {status === "active" && remaining !== null && (
          <div className="status-row">
            <span className="status-label">Token TTL</span>
            <span
              className="status-value"
              style={{ color: remaining <= 10 ? "var(--color-warning)" : undefined }}
            >
              {remaining}s
            </span>
          </div>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}
    </div>
  );
}
