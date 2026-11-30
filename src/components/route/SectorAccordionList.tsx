import React, { useState } from "react";
import { GeneratedRoute } from "../../types/route";
import {
    Tooltip,
    TableColumnCustomizer,
    TableCompactToggle,
    ResizableHeaderCell,
} from "../ui";
import {
    useTableColumnOrder,
    ColumnDefinition,
} from "../../hooks/useTableColumnOrder";
import {
    formatFlightLevelOrAltitude,
    formatDurationHoursMinutes,
} from "../../data/aircraftCategories";
import { Radio, ChevronDown, GitBranch } from "lucide-react";
import { Select } from "../ui/Select";

const DEFAULT_SECTOR_COLUMNS: ColumnDefinition[] = [
    { id: "leg", label: "#", required: true, defaultWidth: 52, minWidth: 44 },
    { id: "sector", label: "Sector", required: true, minWidth: 160 },
    { id: "runways", label: "Aerodrome Runways", minWidth: 160 },
    { id: "distance", label: "Distance", minWidth: 90 },
    { id: "cruise", label: "Cruise & MORA", minWidth: 130 },
    { id: "duration", label: "Duration", minWidth: 90 },
    { id: "details", label: "Details", required: true, defaultWidth: 68, minWidth: 56 },
];

interface SectorAccordionListProps {
    route: GeneratedRoute;
    expandedSectors: Record<number, boolean>;
    toggleSectorExpanded: (sectorIndex: number) => void;
    setExpandedSectors: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
    runwayUnit: "ft" | "m";
    airacStatus?: { isInstalled: boolean; currentCycle?: string } | null;
    sectorProcedures: Record<number, any>;
    setSectorProcedures: React.Dispatch<React.SetStateAction<Record<number, any>>>;
    handleRouteAirwaysForSector: (sectorIndexZeroBased: number) => Promise<void>;
    isRoutingAirways: boolean;
}

export const SectorAccordionList: React.FC<SectorAccordionListProps> = ({
    route,
    expandedSectors,
    toggleSectorExpanded,
    setExpandedSectors,
    runwayUnit,
    airacStatus,
    sectorProcedures,
    setSectorProcedures,
    handleRouteAirwaysForSector,
    isRoutingAirways,
}) => {
    const [isCompact, setIsCompact] = useState<boolean>(() => {
        try {
            return localStorage.getItem("apollo_sector_dispatch_compact") === "true";
        } catch {
            return false;
        }
    });

    const toggleCompact = () => {
        setIsCompact((prev) => {
            const next = !prev;
            try {
                localStorage.setItem("apollo_sector_dispatch_compact", String(next));
            } catch {}
            return next;
        });
    };

    const {
        columns,
        visibleColumnIds,
        getColumnWidth,
        setColumnWidth,
        resetColumnWidth,
        resetColumnWidths,
        hasCustomWidths,
        toggleColumnVisibility,
        moveColumnUp,
        moveColumnDown,
        resetToDefaults,
    } = useTableColumnOrder("apollo_sector_dispatch_columns", DEFAULT_SECTOR_COLUMNS);

    const cellPadY = `${isCompact ? "py-1.5" : "py-3"} transition-[padding] duration-200 ease-out`;

    const renderHeaderCell = (colId: string, isLast: boolean) => {
        switch (colId) {
            case "leg":
                return (
                    <ResizableHeaderCell
                        key="leg"
                        columnId="leg"
                        width={getColumnWidth("leg")}
                        minWidth={44}
                        align="center"
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        #
                    </ResizableHeaderCell>
                );
            case "sector":
                return (
                    <ResizableHeaderCell
                        key="sector"
                        columnId="sector"
                        width={getColumnWidth("sector")}
                        minWidth={140}
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        Sector
                    </ResizableHeaderCell>
                );
            case "runways":
                return (
                    <ResizableHeaderCell
                        key="runways"
                        columnId="runways"
                        width={getColumnWidth("runways")}
                        minWidth={140}
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        Aerodrome Runways
                    </ResizableHeaderCell>
                );
            case "distance":
                return (
                    <ResizableHeaderCell
                        key="distance"
                        columnId="distance"
                        width={getColumnWidth("distance")}
                        minWidth={80}
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        Distance
                    </ResizableHeaderCell>
                );
            case "cruise":
                return (
                    <ResizableHeaderCell
                        key="cruise"
                        columnId="cruise"
                        width={getColumnWidth("cruise")}
                        minWidth={120}
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        Cruise &amp; MORA
                    </ResizableHeaderCell>
                );
            case "duration":
                return (
                    <ResizableHeaderCell
                        key="duration"
                        columnId="duration"
                        width={getColumnWidth("duration")}
                        minWidth={80}
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        {route.includeGroundTime ? "Block Time" : "Airborne"}
                    </ResizableHeaderCell>
                );
            case "details":
                return (
                    <ResizableHeaderCell
                        key="details"
                        columnId="details"
                        width={getColumnWidth("details")}
                        minWidth={56}
                        align="center"
                        isResizable={!isLast}
                        onResize={setColumnWidth}
                        onResetWidth={resetColumnWidth}
                        className="py-2.5 px-3 font-medium"
                    >
                        Details
                    </ResizableHeaderCell>
                );
            default:
                return null;
        }
    };

    const renderBodyCell = (
        colId: string,
        sector: GeneratedRoute["sectors"][number],
        isExpanded: boolean,
    ) => {
        switch (colId) {
            case "leg":
                return (
                    <td key="leg" className={`${cellPadY} px-3 text-center align-middle`}>
                        <span className="w-5 h-5 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black inline-flex items-center justify-center text-[10px] font-bold">
                            {sector.sectorIndex}
                        </span>
                    </td>
                );
            case "sector":
                return (
                    <td key="sector" className={`${cellPadY} px-3 align-middle`}>
                        <div className="flex items-center gap-1.5 font-bold text-neutral-900 dark:text-white">
                            <span>{sector.departure.icao}</span>
                            <span className="text-neutral-400 font-normal">➔</span>
                            <span>{sector.arrival.icao}</span>
                        </div>
                        {!isCompact && (
                            <div
                                className="text-[11px] text-neutral-500 dark:text-geist-muted truncate max-w-[200px]"
                                title={`${sector.departure.name} to ${sector.arrival.name}`}
                            >
                                {sector.departure.name} ➔ {sector.arrival.name}
                            </div>
                        )}
                    </td>
                );
            case "runways":
                return (
                    <td key="runways" className={`${cellPadY} px-3 align-middle`}>
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[11px]">
                                <span className="text-neutral-400 font-medium">Dep:</span>
                                {sector.departure.maxRunwayLengthFt && sector.departure.maxRunwayLengthFt > 0 ? (
                                    <span className="text-neutral-800 dark:text-neutral-200 tabular-nums">
                                        {runwayUnit === "m"
                                            ? `${Math.round(sector.departure.maxRunwayLengthFt * 0.3048).toLocaleString()} m`
                                            : `${sector.departure.maxRunwayLengthFt.toLocaleString()} ft`}
                                    </span>
                                ) : null}
                                <span
                                    className={`px-1 py-0.2 rounded-sm text-[10px] font-medium ${
                                        sector.departure.hasPaved
                                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                                            : sector.departure.hasUnpaved
                                            ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                                            : "bg-neutral-100 dark:bg-neutral-800 text-neutral-500"
                                    }`}
                                >
                                    {sector.departure.hasPaved
                                        ? "Paved"
                                        : sector.departure.hasUnpaved
                                        ? "Unpaved"
                                        : "Std"}
                                </span>
                            </div>
                            {!isCompact && (
                                <div className="flex items-center gap-1.5 text-[11px]">
                                    <span className="text-neutral-400 font-medium">Arr:</span>
                                    {sector.arrival.maxRunwayLengthFt && sector.arrival.maxRunwayLengthFt > 0 ? (
                                        <span className="text-neutral-800 dark:text-neutral-200 tabular-nums">
                                            {runwayUnit === "m"
                                                ? `${Math.round(sector.arrival.maxRunwayLengthFt * 0.3048).toLocaleString()} m`
                                                : `${sector.arrival.maxRunwayLengthFt.toLocaleString()} ft`}
                                        </span>
                                    ) : null}
                                    <span
                                        className={`px-1 py-0.2 rounded-sm text-[10px] font-medium ${
                                            sector.arrival.hasPaved
                                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                                                : sector.arrival.hasUnpaved
                                                ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                                                : "bg-neutral-100 dark:bg-neutral-800 text-neutral-500"
                                        }`}
                                    >
                                        {sector.arrival.hasPaved
                                            ? "Paved"
                                            : sector.arrival.hasUnpaved
                                            ? "Unpaved"
                                            : "Std"}
                                    </span>
                                </div>
                            )}
                        </div>
                    </td>
                );
            case "distance":
                return (
                    <td
                        key="distance"
                        className={`${cellPadY} px-3 align-middle font-semibold text-neutral-900 dark:text-white tabular-nums`}
                    >
                        {sector.distanceNm} NM
                    </td>
                );
            case "cruise":
                return (
                    <td key="cruise" className={`${cellPadY} px-3 align-middle`}>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-neutral-900 dark:text-white">
                                {formatFlightLevelOrAltitude(sector.cruiseAltitudeFt)}
                            </span>
                            {sector.isMountainous && (
                                <Tooltip content="Mountainous Terrain (≥3,000 ft variation within 10 NM)">
                                    <span className="px-1 py-0.2 rounded-sm text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60">
                                        Mountainous
                                    </span>
                                </Tooltip>
                            )}
                        </div>
                        {!isCompact && (
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                                {sector.corridorMsaFt !== undefined
                                    ? `MORA ${formatFlightLevelOrAltitude(sector.corridorMsaFt)}`
                                    : `${sector.cruiseAltitudeFt.toLocaleString()} ft`}
                            </div>
                        )}
                    </td>
                );
            case "duration":
                return (
                    <td key="duration" className={`${cellPadY} px-3 align-middle`}>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatDurationHoursMinutes(sector.totalMinutes)}
                        </span>
                    </td>
                );
            case "details":
                return (
                    <td key="details" className={`${cellPadY} px-3 text-center align-middle`}>
                        <div className="inline-flex items-center justify-center p-1 rounded-sm text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors">
                            <ChevronDown
                                className={`w-4 h-4 transition-transform duration-200 ${
                                    isExpanded ? "rotate-180" : ""
                                }`}
                            />
                        </div>
                    </td>
                );
            default:
                return null;
        }
    };

    return (
        <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline rounded-sm p-4 space-y-4 shadow-xs">
            {/* Card Header (matching Route Search Filters) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-neutral-200 dark:border-geist-hairline">
                <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-neutral-500 shrink-0" />
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                            Route Sectors
                        </h2>
                        <p className="text-[11px] text-neutral-500 dark:text-geist-muted">
                            Calculated using standard cruise TAS and direct distance
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                    {route.sectors.length > 1 && (
                        <button
                            type="button"
                            onClick={() => {
                                const allExpanded = route.sectors.every(
                                    (s) => expandedSectors[s.sectorIndex],
                                );
                                const nextState: Record<number, boolean> = {};
                                route.sectors.forEach((s) => {
                                    nextState[s.sectorIndex] = !allExpanded;
                                });
                                setExpandedSectors(nextState);
                            }}
                            className="text-[11px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer mr-1"
                        >
                            {route.sectors.every((s) => expandedSectors[s.sectorIndex])
                                ? "Collapse All Details"
                                : "Expand All Details"}
                        </button>
                    )}

                    <TableColumnCustomizer
                        columns={columns}
                        onToggleVisibility={toggleColumnVisibility}
                        onMoveUp={moveColumnUp}
                        onMoveDown={moveColumnDown}
                        onReset={resetToDefaults}
                        onResetWidths={resetColumnWidths}
                        onResetColumnWidth={resetColumnWidth}
                        hasCustomWidths={hasCustomWidths}
                        placement="auto"
                        alignPopover="right"
                        size="sm"
                    />

                    <TableCompactToggle
                        isCompact={isCompact}
                        onToggle={toggleCompact}
                        size="sm"
                    />
                </div>
            </div>

            {/* Custom Resizable & Reorderable Sector Table */}
            <div className="border border-neutral-200 dark:border-geist-hairline rounded-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table
                        className="w-full text-left border-collapse min-w-[680px]"
                        style={{
                            tableLayout: hasCustomWidths ? "fixed" : "auto",
                            ...(hasCustomWidths ? { width: "max-content", minWidth: "100%" } : {}),
                        }}
                    >
                        <thead>
                            <tr className="bg-neutral-100/70 dark:bg-[#0e0e0e] border-b border-neutral-200 dark:border-geist-hairline text-xs text-neutral-600 dark:text-neutral-400 select-none">
                                {visibleColumnIds.map((colId, idx) =>
                                    renderHeaderCell(colId, idx === visibleColumnIds.length - 1),
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-geist-hairline text-xs">
                            {route.sectors.map((sector) => {
                                const isExpanded = Boolean(expandedSectors[sector.sectorIndex]);
                                return (
                                    <React.Fragment key={sector.sectorIndex}>
                                        <tr
                                            onClick={() => toggleSectorExpanded(sector.sectorIndex)}
                                            className={`cursor-pointer transition-colors ${
                                                isExpanded
                                                    ? "bg-neutral-50/60 dark:bg-geist-card/60"
                                                    : "hover:bg-neutral-50/80 dark:hover:bg-[#161d2b]/60"
                                            }`}
                                        >
                                            {visibleColumnIds.map((colId) =>
                                                renderBodyCell(colId, sector, isExpanded),
                                            )}
                                        </tr>

                                        {/* Expanded Row for Terrain Corridor Details & Procedures */}
                                        {isExpanded && (
                                            <tr className="bg-neutral-50/80 dark:bg-black/30 border-b border-neutral-200 dark:border-geist-hairline">
                                                <td colSpan={visibleColumnIds.length} className="p-4 space-y-3">
                                                    {sector.corridorMsaFt !== undefined && (
                                                        <div className="p-3 rounded-sm bg-white dark:bg-geist-card border border-neutral-200 dark:border-geist-hairline text-xs space-y-1">
                                                            <div className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center justify-between">
                                                                <span>Corridor Minimum Safe Altitude:</span>
                                                                <span className="tabular-nums text-amber-600 dark:text-amber-400">
                                                                    {formatFlightLevelOrAltitude(sector.corridorMsaFt)} ({sector.corridorMsaFt.toLocaleString()} ft MORA)
                                                                </span>
                                                            </div>
                                                            <p className="text-[11px] text-neutral-500">
                                                                10 NM corridor · Highest relief ~{(sector.peakTerrainFt || 0).toLocaleString()} ft MSL
                                                            </p>
                                                            {sector.isMountainous && (
                                                                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                                                    Mountainous terrain buffer applied (+2,000 ft clearance margin)
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* AIRAC / Procedure Selector */}
                                                    <div className="p-3 rounded-sm bg-white dark:bg-geist-card border border-neutral-200 dark:border-geist-hairline space-y-2">
                                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                            <div>
                                                                <h4 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                                                                    IFR Terminal Procedures (SID &amp; STAR)
                                                                </h4>
                                                                <div className="text-[11px] text-neutral-500">
                                                                    AIRAC Cycle:{" "}
                                                                    <span className="font-semibold">
                                                                        {airacStatus?.isInstalled
                                                                            ? airacStatus.currentCycle
                                                                                ? `Cycle ${airacStatus.currentCycle}`
                                                                                : "Active"
                                                                            : "No AIRAC"}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {airacStatus?.isInstalled ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleRouteAirwaysForSector(sector.sectorIndex - 1);
                                                                    }}
                                                                    disabled={isRoutingAirways}
                                                                    className="px-2.5 py-1 rounded-sm text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white transition-colors disabled:opacity-50 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                                                                >
                                                                    <Radio className={`w-3 h-3 ${isRoutingAirways ? "animate-spin" : ""}`} />
                                                                    <span>{isRoutingAirways ? "Calculating..." : "Solve Airway Route"}</span>
                                                                </button>
                                                            ) : (
                                                                <span className="text-[11px] text-neutral-400">
                                                                    Install Navigraph AIRAC in Settings to enable
                                                                </span>
                                                            )}
                                                        </div>

                                                        {airacStatus?.isInstalled && (
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                                                <div onClick={(e) => e.stopPropagation()}>
                                                                    <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                                                                        Departure SID ({sector.departure.icao})
                                                                    </label>
                                                                    <Select<string>
                                                                        value={sectorProcedures[sector.sectorIndex]?.selectedSid || ""}
                                                                        onChange={(val) => {
                                                                            setSectorProcedures((prev) => ({
                                                                                ...prev,
                                                                                [sector.sectorIndex]: {
                                                                                    ...prev[sector.sectorIndex],
                                                                                    selectedSid: val,
                                                                                },
                                                                            }));
                                                                        }}
                                                                        className="w-full"
                                                                        triggerClassName="font-mono"
                                                                        ariaLabel={`Departure SID (${sector.departure.icao})`}
                                                                        options={[
                                                                            { value: "", label: "-- Direct / Default Exit --" },
                                                                            ...(sectorProcedures[sector.sectorIndex]?.depProcs?.sids?.map((sid: any) => ({
                                                                                value: sid.ident,
                                                                                label: `${sid.ident}${sid.transition ? ` (${sid.transition})` : ""}`,
                                                                            })) ?? []),
                                                                        ]}
                                                                    />
                                                                </div>

                                                                <div onClick={(e) => e.stopPropagation()}>
                                                                    <label className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                                                                        Arrival STAR ({sector.arrival.icao})
                                                                    </label>
                                                                    <Select<string>
                                                                        value={sectorProcedures[sector.sectorIndex]?.selectedStar || ""}
                                                                        onChange={(val) => {
                                                                            setSectorProcedures((prev) => ({
                                                                                ...prev,
                                                                                [sector.sectorIndex]: {
                                                                                    ...prev[sector.sectorIndex],
                                                                                    selectedStar: val,
                                                                                },
                                                                            }));
                                                                        }}
                                                                        className="w-full"
                                                                        triggerClassName="font-mono"
                                                                        ariaLabel={`Arrival STAR (${sector.arrival.icao})`}
                                                                        options={[
                                                                            { value: "", label: "-- Direct / Default Entry --" },
                                                                            ...(sectorProcedures[sector.sectorIndex]?.arrProcs?.stars?.map((star: any) => ({
                                                                                value: star.ident,
                                                                                label: `${star.ident}${star.transition ? ` (${star.transition})` : ""}`,
                                                                            })) ?? []),
                                                                        ]}
                                                                    />
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Waypoint Sequence Chips */}
                                                        {sector.waypoints && sector.waypoints.length > 0 && (
                                                            <div className="pt-2 border-t border-neutral-100 dark:border-geist-hairline">
                                                                <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1.5 flex items-center justify-between">
                                                                    <span>Contiguous Airway Routing ({sector.waypoints.length} Fixes):</span>
                                                                    <span className="text-[10px] text-neutral-400 tabular-nums">
                                                                        {sector.distanceNm} NM Total
                                                                    </span>
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-1.5 max-h-36 overflow-y-auto p-1.5 rounded-sm bg-neutral-50 dark:bg-black/30 border border-neutral-200 dark:border-geist-hairline font-mono text-[11px]">
                                                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                                                        {sector.departure.icao}
                                                                    </span>
                                                                    {sector.waypoints.map((w, wIdx) => (
                                                                        <React.Fragment key={`${w.ident}-${wIdx}`}>
                                                                            <span className="text-neutral-400 text-[10px]">➔</span>
                                                                            <Tooltip content={`Fix: ${w.ident}${w.airway ? ` · Airway: ${w.airway}` : ""} · Distance: ${w.distanceNm?.toFixed(1) || 0} NM`}>
                                                                                <span className="px-1.5 py-0.5 rounded-sm bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 shadow-2xs">
                                                                                    <span className="font-semibold text-sky-600 dark:text-sky-400">
                                                                                        {w.ident}
                                                                                    </span>
                                                                                    {w.airway && (
                                                                                        <span className="text-neutral-400 text-[10px] ml-1">
                                                                                            [{w.airway}]
                                                                                        </span>
                                                                                    )}
                                                                                </span>
                                                                            </Tooltip>
                                                                        </React.Fragment>
                                                                    ))}
                                                                    <span className="text-neutral-400 text-[10px]">➔</span>
                                                                    <span className="font-bold text-purple-600 dark:text-purple-400">
                                                                        {sector.arrival.icao}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
