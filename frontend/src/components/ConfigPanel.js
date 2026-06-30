import React from "react";

export default function ConfigPanel({
  baseUrl,
  userEmail,
  onUserEmailChange,
  popupMode,
  onPopupModeChange,
  disabled,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p className="section-title">Configuration</p>

      <div className="field">
        <label htmlFor="base-url">Base URL</label>
        {/* Read-only: the environment is owned by the backend (the env its API
            key belongs to). Editing it here could point the portal at a
            different env than the one that minted the token, breaking login. */}
        <input
          id="base-url"
          type="text"
          value={baseUrl}
          readOnly
          title="Configured on the backend (MAQSAM_BASE_URL)"
          style={{ opacity: 0.6, cursor: "not-allowed" }}
        />
      </div>

      <div className="field">
        <label htmlFor="user-email">Agent Email</label>
        <input
          id="user-email"
          type="email"
          placeholder="agent@yourcompany.com"
          value={userEmail}
          onChange={(e) => onUserEmailChange(e.target.value)}
          disabled={disabled}
        />
      </div>

      <div className="toggle-row">
        <span>Open in popup window</span>
        <div
          className={`toggle ${popupMode ? "active" : ""}`}
          role="switch"
          aria-checked={popupMode}
          tabIndex={0}
          onClick={() => onPopupModeChange(!popupMode)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onPopupModeChange(!popupMode);
            }
          }}
        />
      </div>

      {popupMode && (
        <div className="popup-note">
          Popup mode lets the browser close the dialer window automatically
          after an Auto-Dial call ends — something iframes can't do. The dialer
          will open in a separate browser window instead.
        </div>
      )}
    </div>
  );
}
