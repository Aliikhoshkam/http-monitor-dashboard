# Monitorly — HTTP Monitoring Dashboard

A browser-based dashboard for monitoring registered HTTP/HTTPS services. This project is the frontend assignment only; it uses the supplied OpenAPI contract and a Prism mock server. It does not implement the monitoring backend or a database.

## Features

- User registration, sign-in, and sign-out.
- Session token storage in `sessionStorage`.
- Authenticated API requests with the `Authorization: Bearer <token>` header.
- List of monitored URLs with status, interval, failure threshold, last check time, HTTP status code, and consecutive failures.
- Add a URL and edit its monitoring interval and failure threshold.
- Daily statistics for a selected URL and date (UTC), including total, successful, and failed checks with a CSS-based comparison bar.
- Alerts for the selected URL, including creation time, failure count, and threshold.
- Loading, empty, and error states, plus a responsive layout.

## Project structure

```text
http-monitor-dashboard/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── config.js
│   ├── api.js
│   ├── auth.js
│   └── dashboard.js
├── http-monitor.yaml
└── README.md
```

## Requirements

- Node.js **24.18 or newer** (as specified in the assignment).
- Python 3, or another simple local HTTP server, to serve the frontend.
- A modern web browser.

No frontend framework or charting library is required. The interface uses plain HTML, CSS, and JavaScript.

## Run the mock API server

1. Open a terminal in the project root (the folder containing `http-monitor.yaml`).
2. Run:

   ```bash
   npx @stoplight/prism-cli mock http-monitor.yaml
   ```

3. Prism should make the mock API available at:

   ```text
   http://localhost:4010
   ```

Keep this terminal open while using the dashboard.

## Run the frontend

Open a second terminal in the same project root and run:

```bash
python -m http.server 5500
```

On Windows, if `python` is not recognized, use:

```powershell
py -m http.server 5500
```

Then open the following address in your browser:

```text
http://localhost:5500
```

Do not open `index.html` directly with a `file://` URL. Serve it through a local web server.

## Configure the API address

The API base URL is centralized in `js/config.js`:

```javascript
API_BASE_URL: "http://localhost:4010"
```

If the mock server runs at another host or port, change this value. The frontend API module reads the setting from `window.APP_CONFIG`; the rest of the application does not need to be changed.

## Important note about the mock server

The mock server may return the example responses defined in `http-monitor.yaml` without saving registration, URL creation, or URL updates. This is expected for this assignment. The frontend sends the required requests and displays the server responses; it does not create its own sample monitoring data.

As a result, a URL added or edited may appear using the immediate response from the POST/PATCH request, but a later GET request may return the original example data again. This behavior does not by itself indicate a frontend bug.

## API operations used

| Feature | HTTP request |
|---|---|
| Register | `POST /users` |
| Sign in | `POST /login` |
| List monitored URLs | `GET /urls` |
| Add URL | `POST /urls` |
| Edit monitoring settings | `PATCH /urls/{id}` |
| Daily statistics | `GET /urls/{id}/statistics?date=YYYY-MM-DD` |
| Alerts | `GET /urls/{id}/alerts` |

Protected requests include the bearer token in the `Authorization` header. The selected statistics date is sent in UTC using `YYYY-MM-DD`.

 assignment review, as required by the assignment instructions.
