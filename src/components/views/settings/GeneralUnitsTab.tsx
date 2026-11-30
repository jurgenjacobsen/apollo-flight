import React from "react";
import { useFlightStore } from "../../../store/flightStore";
import { LIVE_TRAFFIC_NETWORK_OPTIONS } from "../../../types/traffic";
import { SegmentedControl, Switch } from "../../ui";
import { Sun, Moon } from "lucide-react";

interface GeneralUnitsTabProps {
    notifySaved: () => void;
}

export const GeneralUnitsTab: React.FC<GeneralUnitsTabProps> = ({ notifySaved }) => {
    const closeToTray = useFlightStore((s) => s.closeToTray);
    const setCloseToTray = useFlightStore((s) => s.setCloseToTray);
    const pageSize = useFlightStore((s) => s.pageSize);
    const setPageSize = useFlightStore((s) => s.setPageSize);
    const theme = useFlightStore((s) => s.theme);
    const setTheme = useFlightStore((s) => s.setTheme);
    const liveTrafficNetwork = useFlightStore((s) => s.liveTrafficNetwork);
    const setLiveTrafficNetwork = useFlightStore((s) => s.setLiveTrafficNetwork);

    const handleToggleCloseToTray = async () => {
        const newVal = !closeToTray;
        await setCloseToTray(newVal);
        notifySaved();
    };

    return (
        <div className="space-y-4">
            <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline rounded-sm divide-y divide-neutral-200 dark:divide-geist-hairline shadow-xs">
                {/* Preference: Close to System Tray */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                Close to System Tray
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            When enabled, closing the app window
                            minimizes Apollo Flight to the system
                            notification tray area instead of
                            terminating the application. Active flight
                            sessions continue in the background.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <Switch
                            checked={closeToTray}
                            onChange={handleToggleCloseToTray}
                            ariaLabel="Toggle close to system tray"
                        />
                    </div>
                </div>

                {/* Preference: Table Pagination Limit */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                Table Pagination Limit
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Controls the default number of items displayed per page in page tables.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={pageSize}
                            onChange={async (size) => {
                                await setPageSize(size);
                                notifySaved();
                            }}
                            options={[
                                { value: 25, label: "25" },
                                { value: 50, label: "50" },
                                { value: 100, label: "100" },
                            ]}
                            buttonClassName="px-4 py-1"
                            ariaLabel="Rows per table page"
                        />
                    </div>
                </div>

                {/* Preference: Interface Theme */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                Interface Theme
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Toggle between color themes for the user interface.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={theme}
                            onChange={(nextTheme) => {
                                setTheme(nextTheme);
                                notifySaved();
                            }}
                            options={[
                                {
                                    value: "light",
                                    label: "Light",
                                    icon: <Sun className="w-3.5 h-3.5 text-amber-500" />,
                                },
                                {
                                    value: "dark",
                                    label: "Dark",
                                    icon: <Moon className="w-3.5 h-3.5 text-blue-400" />,
                                },
                            ]}
                            ariaLabel="Interface theme"
                        />
                    </div>
                </div>

                {/* Preference: Live Air Traffic Feed */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                                Live Air Traffic Network
                            </h3>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Select an online ATC network public JSON feed
                            (VATSIM or IVAO) for live traffic
                            ingestion, or disable network traffic.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={liveTrafficNetwork}
                            onChange={async (network) => {
                                await setLiveTrafficNetwork(network);
                                notifySaved();
                            }}
                            options={LIVE_TRAFFIC_NETWORK_OPTIONS}
                            ariaLabel="Live air traffic network"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
