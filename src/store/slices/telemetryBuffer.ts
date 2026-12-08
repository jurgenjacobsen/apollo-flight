import { TelemetryPoint } from "../../types/flight";

const BATCH_SIZE_THRESHOLD = 20;
const FLUSH_INTERVAL_MS = 5000;

let telemetryBuffer: TelemetryPoint[] = [];
let lastFlushTimestamp = Date.now();
const pendingFlightSaves = new Map<string, Promise<unknown>>();
const activeFlushes = new Set<Promise<void>>();

export type TelemetryBatchInvoker = (
    cmd: string,
    args: { points: TelemetryPoint[] },
) => Promise<unknown>;

/**
 * Registers an in-flight `save_flight` promise so telemetry batch flushes
 * wait for the parent flight row to commit before inserting into `flight_telemetry`.
 */
export function registerPendingFlightSave(
    flightId: string,
    savePromise: Promise<unknown>,
): void {
    if (!flightId) return;
    const tracked = Promise.resolve(savePromise)
        .catch(() => {})
        .finally(() => {
            if (pendingFlightSaves.get(flightId) === tracked) {
                pendingFlightSaves.delete(flightId);
            }
        });
    pendingFlightSaves.set(flightId, tracked);
}

async function defaultBatchInvoker(
    cmd: string,
    args: { points: TelemetryPoint[] },
): Promise<unknown> {
    if (
        typeof window !== "undefined" &&
        ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
    ) {
        const { invoke } = await import("@tauri-apps/api/core");
        return await invoke(cmd, args);
    }
    return null;
}

/**
 * Buffers a telemetry point and flushes to SQLite when the batch size or age threshold is reached.
 */
export async function pushTelemetryPoint(
    point: TelemetryPoint,
    invoker: TelemetryBatchInvoker = defaultBatchInvoker,
): Promise<void> {
    telemetryBuffer.push(point);
    if (
        telemetryBuffer.length >= BATCH_SIZE_THRESHOLD ||
        Date.now() - lastFlushTimestamp > FLUSH_INTERVAL_MS
    ) {
        await flushTelemetryBuffer(invoker);
    }
}

/**
 * Flushes any buffered telemetry points to SQLite in a single batch.
 * Restores unsaved points back into the buffer if persistence fails.
 */
export async function flushTelemetryBuffer(
    invoker: TelemetryBatchInvoker = defaultBatchInvoker,
): Promise<void> {
    if (telemetryBuffer.length === 0) {
        if (activeFlushes.size > 0) {
            await Promise.allSettled(Array.from(activeFlushes));
        }
        return;
    }

    const toSend = [...telemetryBuffer];
    telemetryBuffer = [];
    lastFlushTimestamp = Date.now();

    const flushTask = (async () => {
        const flightIds = new Set(toSend.map((p) => p.flightId).filter(Boolean));
        const pendingSaves = Array.from(flightIds)
            .map((id) => pendingFlightSaves.get(id))
            .filter((p): p is Promise<unknown> => Boolean(p));
        if (pendingSaves.length > 0) {
            await Promise.allSettled(pendingSaves);
        }

        try {
            await invoker("save_telemetry_batch", { points: toSend });
        } catch (err) {
            telemetryBuffer = [...toSend, ...telemetryBuffer];
            console.warn(
                "[TelemetryBuffer] Failed to flush batch; points retained:",
                err,
            );
        }
    })();

    activeFlushes.add(flushTask);
    try {
        await flushTask;
    } finally {
        activeFlushes.delete(flushTask);
    }

    if (activeFlushes.size > 0) {
        await Promise.allSettled(Array.from(activeFlushes));
    }
}

/**
 * Clears any buffered telemetry points without persisting (used in tests).
 */
export function resetTelemetryBuffer(): void {
    telemetryBuffer = [];
    lastFlushTimestamp = Date.now();
    pendingFlightSaves.clear();
}

/**
 * Returns the number of points currently waiting in the buffer.
 */
export function getTelemetryBufferLength(): number {
    return telemetryBuffer.length;
}
