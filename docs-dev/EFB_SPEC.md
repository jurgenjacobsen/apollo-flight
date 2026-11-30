# Electronic Flight Bag (EFB) Companion Specification

## Overview

The Apollo Flight EFB Companion turns any tablet or phone on the pilot's local Wi-Fi network into a wireless cockpit secondary display. The desktop Tauri app hosts an embedded HTTP + WebSocket server that serves the EFB web interface and streams live simulator telemetry, active route plans, and checklists with zero cloud dependency.

*(Note: The initial EFB prototype was removed from the MVP codebase to stabilize core flight tracking first. This document captures its existing feature set and the target design for re-implementation.)*

---

## Current / Baseline Features (Removed from MVP)

### 1. Embedded Local Server (Rust / Axum)
- **Network Binding:** Binds an Axum HTTP + WebSocket server on `0.0.0.0:<port>` with automatic LAN IP detection and dynamic port selection (`24000–29999`, avoiding `8080`, or user-specified port `1024–65535`).
- **REST Endpoints (Read-Only):**
  - `GET /api/status` — server status, app version (`env!("CARGO_PKG_VERSION")`), port, `simConnected`, and `activeClients` count.
  - `GET /api/telemetry` — latest `TelemetryPacket` snapshot.
  - `GET /api/route` — currently synced active route JSON.
- **WebSocket Stream (`/ws`):** Sends the latest telemetry snapshot immediately on connect, then broadcasts live telemetry packets as they arrive from FSUIPC7.
- **Static Asset Serving:** Serves the built frontend `dist/` bundle with SPA fallback to `index.html` (and a lightweight status fallback HTML page if `dist/` is missing).

### 2. Desktop Pairing & Settings
- **Server Modes:** `off`, `on`, and `auto` (auto-start on app launch).
- **QR Code Pairing:** Displays a scannable QR code and copyable `http://<lan-ip>:<port>/?mode=efb` URL in Settings (and optionally onboarding), plus active client count.
- **Route Push:** Automatically pushes `currentGeneratedRoute` to the server whenever the active route changes.

### 3. Tablet / Mobile Web Shell (`?mode=efb`)
- Responsive layout with collapsible sidebar, dark/light theme toggle, live WebSocket connection status indicator, and **Screen Wake Lock** toggle so the tablet screen stays on during flight.

### 4. EFB Views
- **HUD:** Real-time IAS, TAS, GS, MSL/AGL altitude, vertical speed, magnetic heading, pitch/bank, wind vector, nearest airport, and current flight stage.
- **Route:** Displays the active generated or SimBrief route, sectors, waypoints, distances, and planned altitudes.
- **IFR Instruments:** Live NAV1/NAV2/ADF bearing, radial, and DME readouts.
- **Checklists:** Interactive cockpit checklists on the tablet.
- **ATC Clearance Scratchpad:** Quick-entry structured fields for ATIS info, assigned runway, SID/clearance, squawk code, initial altitude, and frequency, plus text notes and one-tap clear.

---

## Nice-to-Have / Future Features

### 1. Finger & Stylus Drawing Scratchpad
- **Freehand Canvas:** Full-width HTML5 `<canvas>` using Pointer Events (`pointerdown`, `pointermove`, `pointerup`, `touch-action: none`) for smooth finger, Apple Pencil, and stylus drawing without scrolling the page.
- **Tools:** Pen / highlighter toggle, 2–3 stroke widths, high-contrast ink colors (auto-adapted for dark/light mode), eraser, undo last stroke, and clear canvas.
- **CRAFT Template Background:** Optional faint grid or CRAFT (Clearance, Route, Altitude, Frequency, Transponder) guide lines behind the canvas so pilots can jot down ATC clearances naturally by hand.
- **Persistence:** Auto-save strokes locally in the browser (`localStorage` / IndexedDB) so accidental refreshes don't wipe clearances.

### 2. Bidirectional Desktop Sync
- Sync checklist item completions and scratchpad clearances/drawings between the tablet and desktop over WebSocket so both screens stay in sync.

### 3. Moving Map & Live Traffic
- Lightweight Leaflet moving map on the EFB showing ownship position/heading, recorded breadcrumb trail, active route corridor, airport METAR/TAF popups, and VATSIM/IVAO traffic.

### 4. Documents, Charts & Approach Plates
- Stream PDFs and Markdown documents from the desktop's Documentation library (and future Navigraph charts) to the EFB for quick reference in flight.

### 5. Reliability & Security Improvements (Before Re-Shipping)
- **Clean WebSocket Teardown:** Run send and receive futures directly inside `tokio::select!` (avoiding detached `tokio::spawn` tasks on disconnect).
- **Optional LAN Pairing PIN:** Short 4-digit session PIN or token query parameter so other devices on shared Wi-Fi cannot read telemetry uninvited.
- **Version Accuracy:** Return `env!("CARGO_PKG_VERSION")` from `/api/status` instead of a hardcoded string.
