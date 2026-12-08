import React, { useEffect } from "react";
import { useFlightStore } from "../../store/flightStore";
import { flushTelemetryBuffer } from "../../store/slices/telemetryBuffer";
import { safeInvoke } from "../../utils/ipc";

export const SimBridge: React.FC = () => {
    const updateTelemetry = useFlightStore((s) => s.updateTelemetry);
    const initFromDatabase = useFlightStore((s) => s.initFromDatabase);
    const startManualFlight = useFlightStore((s) => s.startManualFlight);
    const endActiveFlight = useFlightStore((s) => s.endActiveFlight);
    const closeToTray = useFlightStore((s) => s.closeToTray);

    // Load flights and visited stats from embedded SQLite database on launch
    useEffect(() => {
        initFromDatabase();
    }, [initFromDatabase]);

    // Check for software updates automatically on app startup if enabled
    useEffect(() => {
        const timer = setTimeout(async () => {
            const state = useFlightStore.getState();
            if (state.autoCheckUpdates) {
                try {
                    await state.checkForUpdates(true); // silent check
                } catch (err) {
                    console.warn(
                        "[SimBridge] Startup update check failed:",
                        err,
                    );
                }
            }
        }, 2500);

        return () => clearTimeout(timer);
    }, []);

    // Sync close-to-tray setting with Tauri backend on launch
    useEffect(() => {
        async function syncTraySetting() {
            if (
                typeof window !== "undefined" &&
                ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
            ) {
                try {
                    const { invoke } = await import("@tauri-apps/api/core");
                    await invoke("set_close_to_tray", { enabled: closeToTray });
                } catch (err) {
                    console.warn(
                        "[SimBridge] Failed to set initial close-to-tray:",
                        err,
                    );
                }
            }
        }
        syncTraySetting();
    }, [closeToTray]);

    // Flush buffered telemetry when the window is closing or hiding to tray
    useEffect(() => {
        let cancelled = false;
        let unlistenClose: (() => void) | undefined;

        const handleBeforeUnload = () => {
            void flushTelemetryBuffer();
        };
        window.addEventListener("beforeunload", handleBeforeUnload);

        async function setupCloseFlush() {
            if (
                typeof window === "undefined" ||
                !("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
            ) {
                return;
            }
            try {
                const { getCurrentWindow } = await import("@tauri-apps/api/window");
                if (cancelled) return;
                const appWindow = getCurrentWindow();
                let isClosing = false;
                const uClose = await appWindow.onCloseRequested(async (event) => {
                    if (isClosing) return;
                    const state = useFlightStore.getState();
                    if (state.closeToTray) {
                        await flushTelemetryBuffer();
                        return;
                    }
                    isClosing = true;
                    event.preventDefault();
                    try {
                        if (state.activeFlight) {
                            const {
                                telemetryPoints: _pts,
                                touchdowns: _tds,
                                ...dbRecord
                            } = state.activeFlight;
                            await safeInvoke("save_flight", { flight: dbRecord });
                        }
                        await flushTelemetryBuffer();
                    } catch (err) {
                        console.warn(
                            "[SimBridge] Failed to flush telemetry on close:",
                            err,
                        );
                    } finally {
                        await appWindow.destroy();
                    }
                });
                if (cancelled) {
                    uClose();
                    return;
                }
                unlistenClose = uClose;
            } catch (err) {
                console.warn("[SimBridge] Failed to register close flush:", err);
            }
        }

        setupCloseFlush();

        return () => {
            cancelled = true;
            window.removeEventListener("beforeunload", handleBeforeUnload);
            if (unlistenClose) unlistenClose();
        };
    }, []);

    // Track previous sim connected state to alert user when active flight telemetry drops
    const wasConnectedRef = React.useRef(false);

    // Listen to live FSUIPC7 telemetry and system tray events from Tauri Rust backend
    useEffect(() => {
        let cancelled = false;
        let unlistenTelemetry: (() => void) | undefined;
        let unlistenStartRec: (() => void) | undefined;
        let unlistenStopRec: (() => void) | undefined;

        async function setupTauriListeners() {
            try {
                const { listen } = await import("@tauri-apps/api/event");
                if (cancelled) return;

                // 1. Live FSUIPC telemetry stream (coalesce if JS falls behind or window is minimized)
                let isProcessingTelemetry = false;
                let pendingPacket: any = null;
                const processTelemetryQueue = async (initialPkt: any) => {
                    isProcessingTelemetry = true;
                    let nextPkt: any = initialPkt;
                    try {
                        while (nextPkt && !cancelled) {
                            const state = useFlightStore.getState();

                            // Trigger dedicated modal alert if connection drops while recording a flight
                            if (wasConnectedRef.current && !nextPkt.simConnected && state.activeFlight) {
                                state.showSystemError({
                                    title: "Simulator Connection Lost",
                                    message: "The live telemetry link to Microsoft Flight Simulator was interrupted while a flight was recording. Logbook recording has paused.",
                                    details: "FSUIPC7 bridge returned disconnected status (0x3364). Please check that MSFS and FSUIPC7 are still active.",
                                    type: "warning",
                                });
                            }
                            wasConnectedRef.current = Boolean(nextPkt.simConnected);
                            await updateTelemetry(nextPkt);

                            nextPkt = pendingPacket;
                            pendingPacket = null;
                        }
                    } finally {
                        isProcessingTelemetry = false;
                    }
                };

                const u1 = await listen(
                    "fsuipc-telemetry",
                    (event: any) => {
                        if (!event?.payload) return;
                        if (isProcessingTelemetry) {
                            pendingPacket = event.payload;
                            return;
                        }
                        void processTelemetryQueue(event.payload);
                    },
                );
                if (cancelled) {
                    u1();
                    return;
                }
                unlistenTelemetry = u1;

                // 2. System tray: Start flight recording
                const u2 = await listen("tray-start-recording", () => {
                    const state = useFlightStore.getState();
                    if (!state.activeFlight) {
                        const depIcao = state.nearestAirport?.icao || "LOWI";
                        const aircraft =
                            state.currentTelemetry.aircraftTitle !==
                            "Standby (Waiting for MSFS)"
                                ? state.currentTelemetry.aircraftTitle
                                : "MSFS Aircraft";
                        state.startManualFlight(depIcao, "TBD", aircraft);
                    }
                });
                if (cancelled) {
                    u2();
                    return;
                }
                unlistenStartRec = u2;

                // 3. System tray: Stop flight recording
                const u3 = await listen("tray-stop-recording", () => {
                    const state = useFlightStore.getState();
                    if (state.activeFlight) {
                        state.endActiveFlight();
                    }
                });
                if (cancelled) {
                    u3();
                    return;
                }
                unlistenStopRec = u3;

                console.log("[SimBridge] Tauri IPC listeners registered.");
            } catch (err) {
                console.warn(
                    "[SimBridge] Failed to register Tauri IPC listeners:",
                    err,
                );
            }
        }

        setupTauriListeners();

        return () => {
            cancelled = true;
            if (unlistenTelemetry) unlistenTelemetry();
            if (unlistenStartRec) unlistenStartRec();
            if (unlistenStopRec) unlistenStopRec();
        };
    }, [updateTelemetry, startManualFlight, endActiveFlight]);

    return null;
};
