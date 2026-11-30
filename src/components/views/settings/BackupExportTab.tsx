import React, { useState } from "react";
import { useFlightStore } from "../../../store/flightStore";
import { Button, Checkbox, SplitButton } from "../../ui";
import {
    Download,
    BookOpen,
    Route,
    Sliders,
    Upload,
    Trash2,
} from "lucide-react";

interface BackupExportTabProps {
    onOpenImportModal: () => void;
}

export const BackupExportTab: React.FC<BackupExportTabProps> = ({ onOpenImportModal }) => {
    const exportDataBundle = useFlightStore((s) => s.exportDataBundle);
    const setActiveView = useFlightStore((s) => s.setActiveView);

    const [includeTelemetryExport, setIncludeTelemetryExport] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);

    const handleExport = async (
        scope: "full" | "settings" | "logbook" | "routes",
    ) => {
        setIsExporting(true);
        setExportSuccessMsg(null);
        try {
            await exportDataBundle(scope, includeTelemetryExport);
            setExportSuccessMsg(`Successfully exported ${scope} data.`);
            setTimeout(() => setExportSuccessMsg(null), 3500);
        } catch (err: any) {
            console.error("[SettingsView] Export error:", err);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline rounded-sm divide-y divide-neutral-200 dark:divide-geist-hairline shadow-xs">
                {/* Preference: Export Data */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                User Data
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Export your entire database or individual
                            segments in JSON backup format.
                        </p>

                        {exportSuccessMsg && (
                            <div className="pt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                {exportSuccessMsg}
                            </div>
                        )}

                        {/* Optional Telemetry Checkbox */}
                        <div className="pt-2">
                            <Checkbox
                                id="telemetryExportToggle"
                                checked={includeTelemetryExport}
                                disabled={isExporting}
                                onChange={setIncludeTelemetryExport}
                                label="Include high-resolution GPS telemetry points in logbook export"
                            />
                        </div>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SplitButton
                            variant="primary"
                            disabled={isExporting}
                            onClick={() => handleExport("full")}
                            tooltip="Export full backup bundle"
                            menuTooltip="Choose specific data to export"
                            menuTitle="Export Scope"
                            options={[
                                {
                                    id: "full",
                                    label: "Full Backup",
                                    description: "Entire dataset & history",
                                    icon: <Download className="w-3.5 h-3.5" />,
                                    onClick: () => handleExport("full"),
                                },
                                {
                                    id: "logbook",
                                    label: "Logbook Only",
                                    description: "Flight logs & stats",
                                    icon: <BookOpen className="w-3.5 h-3.5" />,
                                    onClick: () => handleExport("logbook"),
                                },
                                {
                                    id: "routes",
                                    label: "Routes Only",
                                    description: "Saved flight plans",
                                    icon: <Route className="w-3.5 h-3.5" />,
                                    onClick: () => handleExport("routes"),
                                },
                                {
                                    id: "settings",
                                    label: "Settings Only",
                                    description: "Preferences & config",
                                    icon: <Sliders className="w-3.5 h-3.5" />,
                                    onClick: () => handleExport("settings"),
                                },
                            ]}
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isExporting ? "Exporting..." : "Export"}</span>
                        </SplitButton>
                    </div>
                </div>

                {/* Preference: Import Data */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                Import Backup
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Restore from an exported Apollo Flight file.
                            Includes conflict detection and
                            property-level settings merging.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <Button variant="secondary" onClick={onOpenImportModal}>
                            <Upload className="w-3.5 h-3.5" />
                            <span>Import Data File</span>
                        </Button>
                    </div>
                </div>

                {/* Preference: Recycle Bin Retention */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                Recycle Bin & Flight Retention
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Deleted flights are kept safely in the
                            Recycle Bin for 30 days before permanent
                            purging.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <Button
                            variant="secondary"
                            onClick={() => setActiveView("recycle-bin")}
                        >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            <span>Open Recycle Bin</span>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};
