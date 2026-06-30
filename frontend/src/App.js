import React, { useState, useCallback, useRef, useEffect } from "react";
import ConfigPanel from "./components/ConfigPanel";
import DialerFrame from "./components/DialerFrame";
import StatusBar from "./components/StatusBar";

// Fallback shown only until the backend reports its configured environment.
const DEFAULT_BASE_URL = "maqsam.com";

export default function App() {
  // ------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------
  // baseUrl is informational and owned by the backend (the env its API key
  // belongs to). We never let the user point the portal at a different env
  // than the one that minted the token — that mismatch silently breaks login.
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL);
  const [userEmail, setUserEmail] = useState("");
  const [popupMode, setPopupMode] = useState(false);

  const [tokenExpiry, setTokenExpiry] = useState(null); // epoch ms
  const [status, setStatus] = useState("idle"); // idle | loading | active | expired | error
  const [error, setError] = useState(null);

  // The launched autologin URL. Set once a token is fetched and cleared only on
  // Disconnect — NOT on token expiry, so an in-progress call survives past 60s.
  const [dialerUrl, setDialerUrl] = useState(null);

  const popupRef = useRef(null);
  const timerRef = useRef(null);

  // ------------------------------------------------------------------
  // Learn the configured environment from the backend (single source of truth)
  // ------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.base_url) setBaseUrl(data.base_url);
      })
      .catch(() => {
        /* leave the fallback; the token response will correct it on launch */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ------------------------------------------------------------------
  // Token fetch
  // ------------------------------------------------------------------
  const fetchToken = useCallback(async () => {
    if (!userEmail.trim()) {
      setError("Enter an agent email before launching.");
      return;
    }

    setStatus("loading");
    setError(null);

    try {
      const res = await fetch("/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userEmail: userEmail.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `API returned ${res.status}`);
      }

      // Build the dialer URL against the env the token was minted for, so the
      // portal subdomain can never drift from the API subdomain.
      const env = data.baseUrl || baseUrl;
      if (data.baseUrl) setBaseUrl(data.baseUrl);

      setTokenExpiry(Date.now() + (data.expiresIn || 60) * 1000);
      setDialerUrl(
        `https://portal.${env}/autologin?auth_token=${data.token}&continue_path=/phone/dialer`
      );
      setStatus("active");
    } catch (err) {
      setTokenExpiry(null);
      setStatus("error");
      setError(err.message);
    }
  }, [userEmail, baseUrl]);

  // ------------------------------------------------------------------
  // Expiry countdown — flip status to "expired" when time runs out
  // ------------------------------------------------------------------
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (status === "active" && tokenExpiry) {
      timerRef.current = setInterval(() => {
        if (Date.now() >= tokenExpiry) {
          setStatus("expired");
          clearInterval(timerRef.current);
        }
      }, 1000);
    }

    return () => clearInterval(timerRef.current);
  }, [status, tokenExpiry]);

  // ------------------------------------------------------------------
  // Launch (iframe is automatic; popup needs window.open)
  // ------------------------------------------------------------------
  const handleLaunch = useCallback(async () => {
    await fetchToken();
  }, [fetchToken]);

  // If popup mode, open after a fresh token arrives (status flips to active).
  useEffect(() => {
    if (popupMode && dialerUrl && status === "active") {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
      popupRef.current = window.open(
        dialerUrl,
        "maqsam_dialer",
        "width=380,height=660,resizable=yes,scrollbars=no"
      );
    }
  }, [popupMode, dialerUrl, status]);

  // ------------------------------------------------------------------
  // Disconnect
  // ------------------------------------------------------------------
  const handleDisconnect = () => {
    setTokenExpiry(null);
    setDialerUrl(null);
    setStatus("idle");
    setError(null);
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.close();
    }
  };

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------
  return (
    <div className="app-shell">
      {/* ---- Sidebar ---- */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">M</div>
          <div>
            <h1>Maqsam Dialer</h1>
            <span>CRM Integration</span>
          </div>
        </div>

        <ConfigPanel
          baseUrl={baseUrl}
          userEmail={userEmail}
          onUserEmailChange={setUserEmail}
          popupMode={popupMode}
          onPopupModeChange={setPopupMode}
          disabled={status === "loading"}
        />

        <StatusBar
          status={status}
          tokenExpiry={tokenExpiry}
          error={error}
        />

        <div className="btn-row">
          <button
            className="btn btn-primary"
            onClick={handleLaunch}
            disabled={status === "loading"}
          >
            {status === "loading" && <span className="spinner" />}
            {status === "active" || status === "expired"
              ? "Refresh Token"
              : "Launch Dialer"}
          </button>

          {(status === "active" || status === "expired") && (
            <button className="btn btn-danger" onClick={handleDisconnect}>
              Disconnect
            </button>
          )}
        </div>

        <div className="sidebar-footer">
          The autologin token is valid for 60 s and only authorizes the initial
          load — once the dialer opens, the session keeps running. Click Launch
          (or Refresh) to start a new session. In production, mint the token
          fresh as the iframe renders and use it immediately — never mint it at
          login and reuse a stored one, since it expires 60 s after it's created.
        </div>
      </aside>

      {/* ---- Main content ---- */}
      <main className="main-area">
        <DialerFrame
          url={popupMode ? null : dialerUrl}
          status={status}
          popupMode={popupMode}
        />
      </main>
    </div>
  );
}
