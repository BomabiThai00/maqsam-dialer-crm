import React from "react";

export default function DialerFrame({ url, status, popupMode }) {
  // Popup mode — dialer opens in a separate window. Keep this view for both
  // active and expired: the popup session persists after the token expires.
  if (popupMode && (status === "active" || status === "expired")) {
    return (
      <div className="dialer-wrapper">
        <div className="empty-state">
          <div className="icon-ring">↗</div>
          <h2>Dialer opened in popup</h2>
          <p>
            The Maqsam dialer is running in a separate browser window. Check
            your taskbar if you don't see it.
          </p>
        </div>
      </div>
    );
  }

  // Loaded — render the iframe whenever a URL has been launched. We keep it
  // mounted through token "expired" too: the autologin token only authorizes
  // the initial load, so tearing the frame down at 60s would kill a live call.
  if (url) {
    return (
      <div className="dialer-wrapper">
        {/* No sandbox: this is a trusted first-party Maqsam frame that needs
            same-origin cookies (the autologin session) and WebRTC for calls.
            allow-scripts + allow-same-origin would let it drop its own sandbox
            anyway, so the attribute bought isolation we never actually had. */}
        <iframe
          src={url}
          title="Maqsam Dialer"
          allow="microphone; camera; autoplay"
        />
      </div>
    );
  }

  // Error
  if (status === "error") {
    return (
      <div className="dialer-wrapper">
        <div className="empty-state">
          <div className="icon-ring" style={{ borderColor: "var(--color-danger)" }}>
            ✕
          </div>
          <h2>Connection failed</h2>
          <p>Check the error in the sidebar and verify your backend is running on port 4000.</p>
        </div>
      </div>
    );
  }

  // Loading
  if (status === "loading") {
    return (
      <div className="dialer-wrapper">
        <div className="empty-state">
          <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3, borderColor: "var(--color-border)", borderTopColor: "var(--color-accent)" }} />
          <h2>Authenticating…</h2>
          <p>Requesting a fresh autologin token from the Maqsam API.</p>
        </div>
      </div>
    );
  }

  // Idle — nothing launched yet
  return (
    <div className="dialer-wrapper">
      <div className="empty-state">
        <div className="icon-ring">☎</div>
        <h2>No dialer loaded</h2>
        <p>
          Enter the agent's email in the sidebar and click{" "}
          <strong>Launch Dialer</strong> to embed the Maqsam softphone here.
        </p>
      </div>
    </div>
  );
}
