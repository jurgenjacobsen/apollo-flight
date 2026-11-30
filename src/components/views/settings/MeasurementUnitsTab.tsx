import React from "react";
import { useFlightStore } from "../../../store/flightStore";
import { SegmentedControl } from "../../ui";

interface MeasurementUnitsTabProps {
    notifySaved: () => void;
}

export const MeasurementUnitsTab: React.FC<MeasurementUnitsTabProps> = ({
    notifySaved,
}) => {
    const weightUnit = useFlightStore((s) => s.weightUnit);
    const setWeightUnit = useFlightStore((s) => s.setWeightUnit);
    const visibilityUnit = useFlightStore((s) => s.visibilityUnit);
    const setVisibilityUnit = useFlightStore((s) => s.setVisibilityUnit);
    const windSpeedUnit = useFlightStore((s) => s.windSpeedUnit);
    const setWindSpeedUnit = useFlightStore((s) => s.setWindSpeedUnit);
    const temperatureUnit = useFlightStore((s) => s.temperatureUnit);
    const setTemperatureUnit = useFlightStore((s) => s.setTemperatureUnit);

    return (
        <div className="space-y-4">
            <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline rounded-sm divide-y divide-neutral-200 dark:divide-geist-hairline shadow-xs">
                {/* Preference: Aircraft Weight Units */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                            Aircraft Weight Units
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Choose whether weight units across pages are displayed in kilograms or pounds.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={weightUnit}
                            onChange={async (val) => {
                                await setWeightUnit(val);
                                notifySaved();
                            }}
                            options={[
                                { value: "kg", label: "Kilograms (kg)" },
                                { value: "lbs", label: "Pounds (lbs)" },
                            ]}
                            ariaLabel="Aircraft weight units"
                        />
                    </div>
                </div>

                {/* Preference: Atmospheric Visibility Units */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                            Atmospheric Visibility Units
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Choose whether atmospheric visibility across telemetry displays and debrief charts is shown in Statute Miles or Meters / Kilometers.
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={visibilityUnit}
                            onChange={async (val) => {
                                await setVisibilityUnit(val);
                                notifySaved();
                            }}
                            options={[
                                { value: "sm", label: "Statute Miles (SM)" },
                                { value: "metric", label: "Meters / Kilometers (m / km)" },
                            ]}
                            ariaLabel="Atmospheric visibility units"
                        />
                    </div>
                </div>

                {/* Preference: Wind Speed Units */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                            Wind Speed Units
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Choose whether wind velocity, gusts, and crosswind vectors are formatted in Knots (kt) or Meters per second (m/s).
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={windSpeedUnit}
                            onChange={async (val) => {
                                await setWindSpeedUnit(val);
                                notifySaved();
                            }}
                            options={[
                                { value: "kt", label: "Knots (kt)" },
                                { value: "mps", label: "Meters / sec (m/s)" },
                            ]}
                            ariaLabel="Wind speed units"
                        />
                    </div>
                </div>

                {/* Preference: Temperature Units */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                        <h3 className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white">
                            Temperature Units
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted leading-relaxed">
                            Choose whether static air temperature (OAT/TAT) and environmental metrics are formatted in Celsius (°C) or Fahrenheit (°F).
                        </p>
                    </div>

                    <div className="shrink-0 flex items-center">
                        <SegmentedControl
                            value={temperatureUnit}
                            onChange={async (val) => {
                                await setTemperatureUnit(val);
                                notifySaved();
                            }}
                            options={[
                                { value: "c", label: "Celsius (°C)" },
                                { value: "f", label: "Fahrenheit (°F)" },
                            ]}
                            ariaLabel="Temperature units"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
