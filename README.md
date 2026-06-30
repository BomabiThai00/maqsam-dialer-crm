# Maqsam Dialer — CRM Iframe Integration

A two-part React + Express app that embeds the Maqsam dialer inside your CRM via a secure autologin iframe.

**How it works:** The Express backend generates a short-lived SSO token via the Maqsam API, then the React frontend consumes that token and renders the dialer in an iframe — all within the 60-second token window.

---

## Prerequisites

- **Node.js** ≥ 18 (includes `npm`)
- A valid **Maqsam API key pair** (Access Key ID + Access Secret)
- The **base URL** for your Maqsam environment (found in Account Settings -> API Credentials).

---

## 1. Clone / copy the project

```
maqsam-dialer-crm/
├── backend/          # Express token proxy
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/         # React dialer UI
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.js
│       ├── App.js
│       ├── App.css
│       └── components/
│           ├── DialerFrame.js
│           ├── ConfigPanel.js
│           └── StatusBar.js
└── README.md
```

---

## 2. Set up the backend

```bash
cd backend
npm install
```

Copy the example env file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```
MAQSAM_BASE_URL=your_base_url_here
MAQSAM_ACCESS_KEY_ID=your_key_here
MAQSAM_ACCESS_SECRET=your_secret_here
PORT=4000
```

Start the backend:

```bash
npm start
```

You should see: `Maqsam token proxy listening on http://localhost:4000`

---

## 3. Set up the frontend

In a **second terminal**:

```bash
cd frontend
npm install
npm start
```

The React app opens at **http://localhost:3000** and proxies API calls to the backend on port 4000.

---

## 4. Usage

1. Enter the **agent email** in the config panel.
2. Click **Launch Dialer**.
3. The app fetches a fresh token from the backend, constructs the autologin URL, and loads the dialer iframe.

The 60-second token only authorizes the **initial load** — once the dialer opens, the session keeps running and any in-progress call continues even after the token's window passes. To start a brand-new session, click **Refresh Token** (or **Launch Dialer**) to mint a fresh token.

---

## Production notes

- **Token lifetime:** Exactly 60 seconds, counted from when the token is minted. Mint it fresh as the iframe renders and use it immediately — never mint it at login and reuse a stored one, or it will expire before the iframe loads.
- **Auto-Dial + Auto-Close:** If you need the dialer to disappear after an automated call, use a `window.open()` popup instead of an iframe (browsers block scripts from closing iframes). See the `popupMode` option in `DialerFrame.js`.
- **CORS:** The backend sets `Access-Control-Allow-Origin` to `http://localhost:3000`. Update this for your production domain.
- **HTTPS:** In production, both backend and frontend must run behind HTTPS for the iframe to load correctly.
