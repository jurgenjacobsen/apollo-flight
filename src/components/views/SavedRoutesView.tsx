import React, { useState, useMemo, useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { useFlightStore } from "../../store/flightStore";
import { SavedRoute, RouteSector } from "../../types/route";
import {
    formatDurationHoursMinutes,
    formatFlightLevelOrAltitude,
} from "../../data/aircraftCategories";
import { calculateDistanceNm } from "../../data/mockData";
import {
    PaginationBar,
    ConfirmDeleteButton,
    TableColumnCustomizer,
    TableCompactToggle,
    ResizableHeaderCell,
    Tooltip,
} from "../ui";
import {
    useTableColumnOrder,
    ColumnDefinition,
} from "../../hooks/useTableColumnOrder";
import { RouteEditModal } from "../modals/RouteEditModal";
import {
    Bookmark,
    Heart,
    Play,
    Trash2,
    Copy,
    Check,
    CheckCircle2,
    Clock,
    Milestone,
    Gauge,
    Mountain,
    ChevronDown,
    ChevronRight,
    Search,
    Route as RouteIcon,
    Plane,
    AlertCircle,
    RotateCcw,
    Sparkles,
    Calendar,
    Layers,
    Pencil,
    Plus,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    ArrowRight,
    ClipboardPen,
    Info,
    Sliders,
} from "lucide-react";

export type RouteSortField =
    | "favorite"
    | "route"
    | "category"
    | "distance"
    | "airborne"
    | "blockTime"
    | "altitude"
    | "status"
    | "saved";

export type SortDirection = "asc" | "desc";

const DEFAULT_SAVED_ROUTES_COLUMNS: ColumnDefinition[] = [
    { id: "favorite", label: "Favorite" },
    { id: "route", label: "Route", required: true },
    { id: "category", label: "Category" },
    { id: "distance", label: "Distance" },
    { id: "airborne", label: "Airborne" },
    { id: "blockTime", label: "Block Time" },
    { id: "altitude", label: "Altitude" },
    { id: "status", label: "Status" },
    { id: "saved", label: "Saved Date" },
];

export const SavedRoutesView: React.FC = () => {
    const savedRoutes = useFlightStore((s) => s.savedRoutes);
    const fetchSavedRoutes = useFlightStore((s) => s.fetchSavedRoutes);
    const { simConnected } = useFlightStore(
        useShallow((s) => ({
            simConnected: s.currentTelemetry.simConnected,
            latBucket: Math.round(s.currentTelemetry.latitude * 100),
            lonBucket: Math.round(s.currentTelemetry.longitude * 100),
        })),
    );
    const startManualFlight = useFlightStore((s) => s.startManualFlight);
    const setActiveView = useFlightStore((s) => s.setActiveView);
    const toggleRouteFavorite = useFlightStore((s) => s.toggleRouteFavorite);
    const updateRouteStatus = useFlightStore((s) => s.updateRouteStatus);
    const deleteSavedRoute = useFlightStore((s) => s.deleteSavedRoute);
    const pageSize = useFlightStore((s) => s.pageSize);
    const setPageSize = useFlightStore((s) => s.setPageSize);

    useEffect(() => {
        fetchSavedRoutes();
    }, [fetchSavedRoutes]);

    const [activeTab, setActiveTab] = useState<
        "all" | "favorites" | "draft" | "flown"
    >("all");
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [sortField, setSortField] = useState<RouteSortField>("saved");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [isCompact, setIsCompact] = useState<boolean>(() => {
        try {
            return localStorage.getItem("apollo_saved_routes_compact") === "true";
        } catch {
            return false;
        }
    });
    const toggleCompact = () => {
        setIsCompact((prev) => {
            const next = !prev;
            try {
                localStorage.setItem("apollo_saved_routes_compact", String(next));
            } catch {}
            return next;
        });
    };
    const cellPadY = `${isCompact ? "py-1.5" : "py-3"} transition-[padding] duration-200 ease-out`;
    const subLineClass = `grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
        isCompact
            ? "grid-rows-[0fr] opacity-0"
            : "grid-rows-[1fr] opacity-100"
    }`;
    const [expandedRouteIds, setExpandedRouteIds] = useState<Set<string>>(
        new Set(),
    );
    const [copiedRouteId, setCopiedRouteId] = useState<string | null>(null);
    const [routeToEdit, setRouteToEdit] = useState<SavedRoute | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);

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
    } = useTableColumnOrder(
        "apollo_saved_routes_columns_v1",
        DEFAULT_SAVED_ROUTES_COLUMNS,
    );

    const getPrimaryDirection = (field: RouteSortField): SortDirection => {
        return [
            "distance",
            "airborne",
            "blockTime",
            "altitude",
            "saved",
            "favorite",
        ].includes(field)
            ? "desc"
            : "asc";
    };

    const handleSort = (field: RouteSortField) => {
        if (sortField === field) {
            const primaryDir = getPrimaryDirection(field);
            if (sortDirection === primaryDir) {
                // 2nd click: switch direction
                setSortDirection(primaryDir === "asc" ? "desc" : "asc");
            } else {
                // 3rd click: resets to the normal state of sorting
                setSortField("saved");
                setSortDirection("desc");
            }
        } else {
            // 1st click: set field and primary direction
            setSortField(field);
            setSortDirection(getPrimaryDirection(field));
        }
    };

    const renderSortIcon = (field: RouteSortField) => {
        if (sortField === field) {
            return sortDirection === "asc" ? (
                <ArrowUp className="w-3 h-3 text-neutral-900 dark:text-white shrink-0" />
            ) : (
                <ArrowDown className="w-3 h-3 text-neutral-900 dark:text-white shrink-0" />
            );
        }
        return (
            <ArrowUpDown className="w-3 h-3 text-neutral-400 opacity-0 group-hover/sort:opacity-100 transition-opacity shrink-0" />
        );
    };

    // Reset page when filter tab or search query changes
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery]);

    const toggleExpanded = (id: string, e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setExpandedRouteIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const handleCopy = (route: SavedRoute, e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        let sectors: RouteSector[] = [];
        try {
            sectors =
                route.sectors && route.sectors.length > 0
                    ? route.sectors
                    : JSON.parse(route.sectorsJson || "[]");
        } catch {}

        const waypointsStr = [
            route.departureIcao,
            ...sectors.map((s) => s.arrival.icao),
        ]
            .filter(Boolean)
            .join(" ➔ ");
        const briefing = `Apollo Flight Route Briefing:
Name: ${route.name}
Airframe Category: ${route.aircraftCategory}
Routing: ${waypointsStr || `${route.departureIcao} ➔ ${route.arrivalIcao}`}
Sectors: ${sectors.length || 1}
Total Distance: ${route.totalDistanceNm} NM
Airborne Duration: ${formatDurationHoursMinutes(route.totalAirborneMinutes)}
Total Duration: ${formatDurationHoursMinutes(route.totalDurationMinutes)}
Recommended Altitudes: ${sectors.map((s, i) => `Leg ${i + 1}: ${formatFlightLevelOrAltitude(s.cruiseAltitudeFt)} (${s.distanceNm} NM, MORA ${formatFlightLevelOrAltitude(s.corridorMsaFt || 0)})`).join(" · ")}`;

        navigator.clipboard.writeText(briefing);
        setCopiedRouteId(route.id);
        setTimeout(() => setCopiedRouteId(null), 2000);
    };

    const counts = useMemo(() => {
        return {
            all: savedRoutes.length,
            favorites: savedRoutes.filter((r) => r.isFavorite).length,
            draft: savedRoutes.filter((r) => r.status === "draft").length,
            flown: savedRoutes.filter((r) => r.status === "flown").length,
        };
    }, [savedRoutes]);

    const filteredRoutes = useMemo(() => {
        return savedRoutes.filter((route) => {
            // Tab filter
            if (activeTab === "favorites" && !route.isFavorite) return false;
            if (activeTab === "draft" && route.status !== "draft") return false;
            if (activeTab === "flown" && route.status !== "flown") return false;

            // Text query
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchesIcao =
                    route.departureIcao.toLowerCase().includes(q) ||
                    route.arrivalIcao.toLowerCase().includes(q) ||
                    (typeof route.intermediateIcaos === "string"
                        ? route.intermediateIcaos
                        : ""
                    )
                        .toLowerCase()
                        .includes(q);
                const matchesName = route.name.toLowerCase().includes(q);
                const matchesCategory =
                    `cat ${route.aircraftCategory}`.toLowerCase().includes(q) ||
                    (route.aircraftName || "").toLowerCase().includes(q);
                if (!matchesIcao && !matchesName && !matchesCategory) {
                    return false;
                }
            }

            return true;
        });
    }, [savedRoutes, activeTab, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredRoutes.length / pageSize));

    // Clamp current page if total pages drops below current page
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const sortedRoutes = useMemo(() => {
        const getRouteAltitude = (route: SavedRoute): number => {
            if (route.sectors && route.sectors.length > 0) {
                return route.sectors[0].cruiseAltitudeFt || 0;
            }
            try {
                const parsed = JSON.parse(route.sectorsJson || "[]");
                if (parsed.length > 0) return parsed[0].cruiseAltitudeFt || 0;
            } catch {}
            return 0;
        };

        return [...filteredRoutes].sort((a, b) => {
            let comparison = 0;
            switch (sortField) {
                case "favorite":
                    comparison =
                        a.isFavorite === b.isFavorite
                            ? 0
                            : a.isFavorite
                              ? 1
                              : -1;
                    break;
                case "route": {
                    const strA =
                        `${a.departureIcao} ${a.arrivalIcao} ${a.name}`.toLowerCase();
                    const strB =
                        `${b.departureIcao} ${b.arrivalIcao} ${b.name}`.toLowerCase();
                    comparison = strA.localeCompare(strB);
                    break;
                }
                case "category": {
                    const catA = (a.aircraftCategory || "").toLowerCase();
                    const catB = (b.aircraftCategory || "").toLowerCase();
                    comparison = catA.localeCompare(catB);
                    break;
                }
                case "distance":
                    comparison =
                        (a.totalDistanceNm || 0) - (b.totalDistanceNm || 0);
                    break;
                case "airborne":
                    comparison =
                        (a.totalAirborneMinutes || 0) -
                        (b.totalAirborneMinutes || 0);
                    break;
                case "blockTime":
                    comparison =
                        (a.totalDurationMinutes || 0) -
                        (b.totalDurationMinutes || 0);
                    break;
                case "altitude":
                    comparison = getRouteAltitude(a) - getRouteAltitude(b);
                    break;
                case "status": {
                    const statA = (a.status || "").toLowerCase();
                    const statB = (b.status || "").toLowerCase();
                    comparison = statA.localeCompare(statB);
                    break;
                }
                case "saved": {
                    const tA = new Date(a.createdAt || 0).getTime();
                    const tB = new Date(b.createdAt || 0).getTime();
                    comparison = tA - tB;
                    break;
                }
                default:
                    comparison = 0;
            }
            return sortDirection === "asc" ? comparison : -comparison;
        });
    }, [filteredRoutes, sortField, sortDirection]);

    const paginatedRoutes = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return sortedRoutes.slice(start, start + pageSize);
    }, [sortedRoutes, currentPage, pageSize]);

    return (
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-neutral-50 dark:bg-black text-neutral-900 dark:text-neutral-100 font-sans transition-colors duration-150">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-geist-hairline">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-sm bg-neutral-100 dark:bg-geist-card border border-neutral-200 dark:border-geist-hairline">
                        <Bookmark className="w-5 h-5 text-neutral-500 dark:text-neutral-300" />
                    </div>
                    <div>
                        <h1 className="text-base font-semibold text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
                            Saved Routes
                        </h1>
                        <p className="text-xs text-neutral-500 dark:text-geist-muted mt-0.5">
                            Flight dispatch log of planned, favorited, and flown routes ready for MSFS execution.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
                    <button
                        onClick={() => {
                            setRouteToEdit(null);
                            setIsEditModalOpen(true);
                        }}
                        className="h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-sm text-xs font-medium bg-white hover:bg-neutral-100 dark:bg-geist-surface dark:hover:bg-[#1f1f1f] border border-neutral-200 dark:border-geist-hairline text-neutral-700 dark:text-neutral-300 transition-colors duration-150 shadow-xs shrink-0 select-none"
                    >
                        <Plus className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                        <span>Manual Route</span>
                    </button>

                    <button
                        onClick={() => setActiveView("new-route")}
                        className="h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-sm text-xs font-medium bg-neutral-900 hover:bg-black dark:bg-[#ededed] dark:hover:bg-white text-white dark:text-black border border-neutral-900 dark:border-neutral-200 transition-colors duration-150 shadow-xs shrink-0 select-none"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>New Route</span>
                    </button>
                </div>
            </div>

            {/* Summary Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline p-3 rounded-sm shadow-xs flex items-center gap-3">
                    <div className="p-2 rounded-sm bg-neutral-100 dark:bg-[#181818] text-neutral-600 dark:text-neutral-300">
                        <RouteIcon className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="text-[11px] text-neutral-500 dark:text-geist-muted font-medium">
                            Saved Routes
                        </div>
                        <div className="text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                            {counts.all}
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline p-3 rounded-sm shadow-xs flex items-center gap-3">
                    <div className="p-2 rounded-sm bg-neutral-100 dark:bg-[#181818] text-neutral-600 dark:text-neutral-300">
                        <Heart className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="text-[11px] text-neutral-500 dark:text-geist-muted font-medium">
                            Favorites
                        </div>
                        <div className="text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                            {counts.favorites}
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline p-3 rounded-sm shadow-xs flex items-center gap-3">
                    <div className="p-2 rounded-sm bg-neutral-100 dark:bg-[#181818] text-neutral-600 dark:text-neutral-300">
                        <Clock className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="text-[11px] text-neutral-500 dark:text-geist-muted font-medium">
                            Pending Drafts
                        </div>
                        <div className="text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                            {counts.draft}
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline p-3 rounded-sm shadow-xs flex items-center gap-3">
                    <div className="p-2 rounded-sm bg-neutral-100 dark:bg-[#181818] text-neutral-600 dark:text-neutral-300">
                        <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                        <div className="text-[11px] text-neutral-500 dark:text-geist-muted font-medium">
                            Flown Routes
                        </div>
                        <div className="text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                            {counts.flown}
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter Tabs and Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Tab Buttons */}
                <div className="flex items-center gap-1.5 p-1 bg-neutral-200/60 dark:bg-[#161616] rounded-sm border border-neutral-200 dark:border-geist-hairline self-start">
                    <button
                        onClick={() => setActiveTab("all")}
                        className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors flex items-center gap-1.5 ${
                            activeTab === "all"
                                ? "bg-white dark:bg-[#222] text-neutral-900 dark:text-white shadow-xs"
                                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                    >
                        <span>All</span>
                        <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-neutral-100 dark:bg-black/60 text-neutral-600 dark:text-neutral-400 tabular-nums">
                            {counts.all}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab("favorites")}
                        className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors flex items-center gap-1.5 ${
                            activeTab === "favorites"
                                ? "bg-white dark:bg-[#222] text-neutral-900 dark:text-white shadow-xs"
                                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                    >
                        <Heart className="w-3 h-3 text-rose-600 fill-rose-500/25" />
                        <span>Favorites</span>
                        <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-neutral-100 dark:bg-black/60 text-neutral-600 dark:text-neutral-400 tabular-nums">
                            {counts.favorites}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab("draft")}
                        className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors flex items-center gap-1.5 ${
                            activeTab === "draft"
                                ? "bg-white dark:bg-[#222] text-neutral-900 dark:text-white shadow-xs"
                                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                    >
                        <ClipboardPen className="w-3 h-3" />
                        <span>Drafts</span>
                        <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-neutral-100 dark:bg-black/60 text-neutral-600 dark:text-neutral-400 tabular-nums">
                            {counts.draft}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab("flown")}
                        className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors flex items-center gap-1.5 ${
                            activeTab === "flown"
                                ? "bg-white dark:bg-[#222] text-neutral-900 dark:text-white shadow-xs"
                                : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                        }`}
                    >
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        <span>Flown</span>
                        <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-neutral-100 dark:bg-black/60 text-neutral-600 dark:text-neutral-400 tabular-nums">
                            {counts.flown}
                        </span>
                    </button>
                </div>

                {/* Search input */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search ICAO, name, category..."
                            className="w-full h-8 pl-8 pr-3 bg-white dark:bg-[#111] border border-neutral-200 dark:border-geist-hairline rounded-sm text-xs text-neutral-900 dark:text-white placeholder:text-neutral-400 focus-visible:outline-none focus-visible:border-neutral-400 transition-colors"
                        />
                    </div>
                </div>
            </div>

            {/* Routes Table Container */}
            <div className="overflow-hidden bg-white dark:bg-geist-surface border border-neutral-200 dark:border-geist-hairline rounded-sm shadow-xs relative">
                {filteredRoutes.length === 0 ? (
                    <div className="p-12 text-center space-y-3">
                        <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-[#1a1a1a] flex items-center justify-center mx-auto text-neutral-400">
                            <RouteIcon className="w-6 h-6" />
                        </div>
                        <div className="max-w-md mx-auto space-y-1">
                            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                                {searchQuery
                                    ? "No matching saved routes"
                                    : activeTab !== "all"
                                      ? `No ${activeTab} routes found`
                                      : "No saved routes yet"}
                            </h3>
                            <p className="text-xs text-neutral-500 dark:text-geist-muted">
                                {searchQuery
                                    ? "Try adjusting your search criteria or clear the search filter."
                                    : "Generate customized IFR or VFR flight paths in the Route Generator and save them to this list."}
                            </p>
                        </div>
                        {!searchQuery && (
                            <button
                                onClick={() => setActiveView("new-route")}
                                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-medium bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black transition-colors"
                            >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Explore New Routes</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table
                            className="w-full text-left border-collapse"
                            style={{
                                tableLayout: hasCustomWidths ? "fixed" : "auto",
                                ...(hasCustomWidths ? { width: "max-content", minWidth: "100%" } : {}),
                            }}
                        >
                            <thead>
                                <tr className="bg-neutral-100/70 dark:bg-[#0e0e0e] border-b border-neutral-200 dark:border-geist-hairline text-xs text-neutral-600 dark:text-neutral-400 select-none">
                                    {visibleColumnIds.map((colId) => {
                                        switch (colId) {
                                            case "favorite":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="favorite"
                                                        columnId="favorite"
                                                        width={getColumnWidth("favorite")}
                                                        minWidth={36}
                                                        align="center"
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("favorite")}
                                                        title="Sort by favorite"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center justify-center gap-1">
                                                            <Heart className="w-3.5 h-3.5 text-neutral-400 group-hover/sort:text-rose-500 transition-colors" />
                                                            {renderSortIcon("favorite")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "route":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="route"
                                                        columnId="route"
                                                        width={getColumnWidth("route")}
                                                        minWidth={120}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("route")}
                                                        title="Sort by route"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Plane className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Route</span>
                                                            {renderSortIcon("route")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "category":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="category"
                                                        columnId="category"
                                                        width={getColumnWidth("category")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("category")}
                                                        title="Sort by aircraft category"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Layers className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Category</span>
                                                            {renderSortIcon("category")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "distance":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="distance"
                                                        columnId="distance"
                                                        width={getColumnWidth("distance")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("distance")}
                                                        title="Sort by distance"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Milestone className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Distance</span>
                                                            {renderSortIcon("distance")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "airborne":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="airborne"
                                                        columnId="airborne"
                                                        width={getColumnWidth("airborne")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("airborne")}
                                                        title="Sort by airborne duration"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Clock className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Airborne</span>
                                                            {renderSortIcon("airborne")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "blockTime":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="blockTime"
                                                        columnId="blockTime"
                                                        width={getColumnWidth("blockTime")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("blockTime")}
                                                        title="Sort by block time"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Gauge className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Block Time</span>
                                                            {renderSortIcon("blockTime")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "altitude":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="altitude"
                                                        columnId="altitude"
                                                        width={getColumnWidth("altitude")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("altitude")}
                                                        title="Sort by cruise altitude"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Mountain className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Altitude</span>
                                                            {renderSortIcon("altitude")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "status":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="status"
                                                        columnId="status"
                                                        width={getColumnWidth("status")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("status")}
                                                        title="Sort by status"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Info className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Status</span>
                                                            {renderSortIcon("status")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            case "saved":
                                                return (
                                                    <ResizableHeaderCell
                                                        key="saved"
                                                        columnId="saved"
                                                        width={getColumnWidth("saved")}
                                                        minWidth={60}
                                                        onResize={setColumnWidth}
                                                        onResetWidth={resetColumnWidth}
                                                        onClick={() => handleSort("saved")}
                                                        title="Sort by saved date"
                                                        className="py-2.5 px-3 font-medium cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-[#181818] transition-colors group/sort"
                                                    >
                                                        <div className="flex items-center gap-1.5">
                                                            <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                                                            <span>Saved</span>
                                                            {renderSortIcon("saved")}
                                                        </div>
                                                    </ResizableHeaderCell>
                                                );
                                            default:
                                                return null;
                                        }
                                    })}
                                    <th
                                        className="py-2.5 px-4 font-medium text-right"
                                        style={hasCustomWidths ? { width: "160px" } : undefined}
                                    >
                                        <div className="flex items-center justify-end gap-1.5">
                                            <Sliders className="w-3.5 h-3.5 text-neutral-400" />
                                            <span>Actions</span>
                                        </div>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200 dark:divide-geist-hairline text-xs">
                                {paginatedRoutes.map((route) => {
                                    let sectors: RouteSector[] = [];
                                    try {
                                        sectors =
                                            route.sectors &&
                                            route.sectors.length > 0
                                                ? route.sectors
                                                : JSON.parse(
                                                      route.sectorsJson || "[]",
                                                  );
                                    } catch {}

                                    const isExpanded = expandedRouteIds.has(
                                        route.id,
                                    );
                                    const firstSector = sectors[0];
                                    const finalSector =
                                        sectors[sectors.length - 1];
                                    const isMultiSector = sectors.length > 1;

                                    // Fly button criteria:
                                    // 1. Sim connected
                                    // 2. Current position within 25 NM of departure
                                    let canFly = false;
                                    let flyDisabledReason = "";
                                    let distToDepNm: number | null = null;

                                    if (!simConnected) {
                                        canFly = false;
                                        flyDisabledReason =
                                            "Simulator disconnected. Launch MSFS & FSUIPC.";
                                    } else if (!firstSector?.departure) {
                                        canFly = false;
                                        flyDisabledReason =
                                            "Departure coordinates unavailable.";
                                    } else {
                                        const { latitude, longitude } =
                                            useFlightStore.getState()
                                                .currentTelemetry;
                                        distToDepNm = calculateDistanceNm(
                                            latitude,
                                            longitude,
                                            firstSector.departure.latitude,
                                            firstSector.departure.longitude,
                                        );

                                        if (distToDepNm <= 25.0) {
                                            canFly = true;
                                        } else {
                                            canFly = false;
                                            flyDisabledReason = `Aircraft is ${distToDepNm.toFixed(1)} NM from ${route.departureIcao} (must be ≤ 25 NM)`;
                                        }
                                    }

                                    const waypoints =
                                        sectors.length > 0
                                            ? [
                                                  route.departureIcao,
                                                  ...sectors.map(
                                                      (s) => s.arrival.icao,
                                                  ),
                                              ].filter(Boolean)
                                            : [
                                                  route.departureIcao,
                                                  route.arrivalIcao,
                                              ].filter(Boolean);

                                    return (
                                        <React.Fragment key={route.id}>
                                            <tr
                                                onClick={() =>
                                                    isMultiSector &&
                                                    toggleExpanded(route.id)
                                                }
                                                className={`hover:bg-neutral-50 dark:hover:bg-[#121212] transition-colors duration-100 ${
                                                    isExpanded
                                                        ? "bg-neutral-50/70 dark:bg-[#141414]"
                                                        : ""
                                                } ${isMultiSector ? "cursor-pointer" : ""}`}
                                            >
                                                {visibleColumnIds.map((colId) => {
                                                    const colWidth = getColumnWidth(colId);
                                                    const cellStyle: React.CSSProperties | undefined = colWidth
                                                        ? {
                                                              width: `${colWidth}px`,
                                                              maxWidth: `${colWidth}px`,
                                                              overflow: "hidden",
                                                          }
                                                        : undefined;

                                                    switch (colId) {
                                                        case "favorite":
                                                            return (
                                                                <td
                                                                    key="favorite"
                                                                    className={`${cellPadY} px-3 align-middle`}
                                                                    style={cellStyle}
                                                                    onClick={(e) =>
                                                                        e.stopPropagation()
                                                                    }
                                                                >
                                                                    <Tooltip
                                                                        content={
                                                                            route.isFavorite
                                                                                ? "Unfavorite"
                                                                                : "Add to Favorites"
                                                                        }
                                                                    >
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                toggleRouteFavorite(
                                                                                    route.id,
                                                                                )
                                                                            }
                                                                            aria-label={
                                                                                route.isFavorite
                                                                                    ? "Unfavorite"
                                                                                    : "Add to Favorites"
                                                                            }
                                                                            className={`p-1 rounded-sm transition-colors ${
                                                                                route.isFavorite
                                                                                    ? "text-rose-600 hover:text-rose-700"
                                                                                    : "text-neutral-300 dark:text-neutral-700 hover:text-rose-500"
                                                                            }`}
                                                                        >
                                                                            <Heart
                                                                                className={`w-3.5 h-3.5 ${route.isFavorite ? "text-rose-600 fill-rose-500/25" : ""}`}
                                                                            />
                                                                        </button>
                                                                    </Tooltip>
                                                                </td>
                                                            );
                                                        case "route":
                                                            return (
                                                                <td key="route" className={`${cellPadY} px-2 align-middle`} style={cellStyle}>
                                                                    <div className="flex items-center gap-2">
                                                                        {isMultiSector ? (
                                                                            <Tooltip
                                                                                content={
                                                                                    isExpanded
                                                                                        ? "Collapse legs"
                                                                                        : "Expand legs"
                                                                                }
                                                                            >
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) =>
                                                                                        toggleExpanded(
                                                                                            route.id,
                                                                                            e,
                                                                                        )
                                                                                    }
                                                                                    className="w-5 h-5 flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors shrink-0 rounded-xs"
                                                                                    aria-label={
                                                                                        isExpanded
                                                                                            ? "Collapse legs"
                                                                                            : "Expand legs"
                                                                                    }
                                                                                >
                                                                                    {isExpanded ? (
                                                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                                                    ) : (
                                                                                        <ChevronRight className="w-3.5 h-3.5" />
                                                                                    )}
                                                                                </button>
                                                                            </Tooltip>
                                                                        ) : (
                                                                            <span
                                                                                className="w-5 h-5 shrink-0"
                                                                                aria-hidden="true"
                                                                            />
                                                                        )}

                                                                        <div className="truncate">
                                                                            <div className="flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-white truncate">
                                                                                {waypoints.map(
                                                                                    (
                                                                                        icao,
                                                                                        wpIdx,
                                                                                    ) => (
                                                                                        <React.Fragment
                                                                                            key={`${route.id}-wp-${wpIdx}`}
                                                                                        >
                                                                                            {wpIdx >
                                                                                                0 && (
                                                                                                <ArrowRight className="w-3 h-3 text-neutral-400 shrink-0" />
                                                                                            )}
                                                                                            <span>
                                                                                                {
                                                                                                    icao
                                                                                                }
                                                                                            </span>
                                                                                        </React.Fragment>
                                                                                    ),
                                                                                )}
                                                                            </div>
                                                                            <div className={subLineClass} aria-hidden={isCompact}>
                                                                                <div className="overflow-hidden">
                                                                                    <div className="text-[11px] text-neutral-400 dark:text-geist-muted truncate max-w-[260px]">
                                                                                        {firstSector
                                                                                            ? `${firstSector.departure.name} to ${finalSector?.arrival?.name || route.arrivalIcao}`
                                                                                            : route.name}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            );
                                                        case "category":
                                                            return (
                                                                <td key="category" className={`${cellPadY} px-3 align-middle`} style={cellStyle}>
                                                                    <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-medium border border-blue-200/50 dark:border-blue-900/50">
                                                                        Cat{" "}
                                                                        {route.aircraftCategory}
                                                                    </span>
                                                                </td>
                                                            );
                                                        case "distance":
                                                            return (
                                                                <td key="distance" className={`${cellPadY} px-3 align-middle tabular-nums`} style={cellStyle}>
                                                                    <div className="text-neutral-900 dark:text-white">
                                                                        {route.totalDistanceNm}{" "}
                                                                        NM
                                                                    </div>
                                                                    <div className={subLineClass} aria-hidden={isCompact}>
                                                                        <div className="overflow-hidden">
                                                                            <div className="text-[10px] text-neutral-400">
                                                                                {Math.round(
                                                                                    route.totalDistanceNm *
                                                                                        1.852,
                                                                                )}{" "}
                                                                                km
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            );
                                                        case "airborne":
                                                            return (
                                                                <td key="airborne" className={`${cellPadY} px-3 align-middle tabular-nums text-neutral-900 dark:text-white`} style={cellStyle}>
                                                                    {formatDurationHoursMinutes(
                                                                        route.totalAirborneMinutes,
                                                                    )}
                                                                </td>
                                                            );
                                                        case "blockTime":
                                                            return (
                                                                <td key="blockTime" className={`${cellPadY} px-3 align-middle tabular-nums`} style={cellStyle}>
                                                                    <div className="text-neutral-900 dark:text-white">
                                                                        {formatDurationHoursMinutes(
                                                                            route.totalDurationMinutes,
                                                                        )}
                                                                    </div>
                                                                    {route.totalGroundMinutes >
                                                                        0 && (
                                                                        <div className={subLineClass} aria-hidden={isCompact}>
                                                                            <div className="overflow-hidden">
                                                                                <div className="text-[10px] text-neutral-400">
                                                                                    incl.{" "}
                                                                                    {
                                                                                        route.totalGroundMinutes
                                                                                    }
                                                                                    m taxi
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </td>
                                                            );
                                                        case "altitude":
                                                            return (
                                                                <td key="altitude" className={`${cellPadY} px-3 align-middle tabular-nums text-neutral-700 dark:text-neutral-300`} style={cellStyle}>
                                                                    {route.recommendedAltitudeFt
                                                                        ? formatFlightLevelOrAltitude(
                                                                              route.recommendedAltitudeFt,
                                                                          )
                                                                        : firstSector?.cruiseAltitudeFt
                                                                          ? formatFlightLevelOrAltitude(
                                                                                firstSector.cruiseAltitudeFt,
                                                                            )
                                                                          : "VFR"}
                                                                </td>
                                                            );
                                                        case "status":
                                                            return (
                                                                <td key="status" className={`${cellPadY} px-3 align-middle`} style={cellStyle}>
                                                                    {route.status ===
                                                                    "flown" ? (
                                                                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                                                                            <CheckCircle2 className="w-3 h-3" />
                                                                            <span>Flown</span>
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                                                                            <Clock className="w-3.5 h-3.5" />
                                                                            <span>Draft</span>
                                                                        </span>
                                                                    )}
                                                                </td>
                                                            );
                                                        case "saved": {
                                                            const savedDateObj = new Date(route.createdAt);
                                                            const savedDate = savedDateObj.toLocaleDateString(undefined, {
                                                                month: "short",
                                                                day: "numeric",
                                                                year: "numeric",
                                                            });
                                                            const savedTime = savedDateObj.toLocaleTimeString([], {
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            });
                                                            return (
                                                                <td key="saved" className={`${cellPadY} px-3 align-middle text-neutral-500 dark:text-neutral-400 tabular-nums whitespace-nowrap truncate`} style={cellStyle}>
                                                                    <span>{savedDate}</span>
                                                                    <span
                                                                        aria-hidden={isCompact}
                                                                        className={`inline-block overflow-hidden align-bottom text-[11px] text-neutral-400 dark:text-neutral-500 transition-all duration-200 ease-out ${
                                                                            isCompact
                                                                                ? "max-w-0 opacity-0 ml-0"
                                                                                : "max-w-[120px] opacity-100 ml-1.5"
                                                                        }`}
                                                                    >
                                                                        ({savedTime})
                                                                    </span>
                                                                </td>
                                                            );
                                                        }
                                                        default:
                                                            return null;
                                                    }
                                                })}

                                                {/* Actions Cell */}
                                                <td
                                                    className={`${cellPadY} px-3 pr-4 align-middle text-right`}
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                >
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {/* Fly Button with Tooltip */}
                                                        <Tooltip
                                                            content={
                                                                canFly ? (
                                                                    "Start flight on this route"
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1.5">
                                                                        <span>
                                                                            {
                                                                                flyDisabledReason
                                                                            }
                                                                        </span>
                                                                    </span>
                                                                )
                                                            }
                                                        >
                                                            <span className="inline-flex">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        if (!canFly)
                                                                            return;
                                                                        startManualFlight(
                                                                            route.departureIcao,
                                                                            finalSector
                                                                                ?.arrival
                                                                                ?.icao ||
                                                                                route.arrivalIcao,
                                                                            route.aircraftName ||
                                                                                `Category ${route.aircraftCategory}`,
                                                                        );
                                                                        setActiveView(
                                                                            "dashboard",
                                                                        );
                                                                    }}
                                                                    disabled={
                                                                        !canFly
                                                                    }
                                                                    className={`flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs font-semibold shadow-2xs transition-colors ${
                                                                        canFly
                                                                            ? "bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                                                            : "bg-neutral-100 dark:bg-[#1a1a1a] text-neutral-400 dark:text-neutral-600 border border-neutral-200 dark:border-neutral-800 cursor-not-allowed opacity-60"
                                                                    }`}
                                                                >
                                                                    <Play className="w-3 h-3 fill-current" />
                                                                    <span>Fly</span>
                                                                </button>
                                                            </span>
                                                        </Tooltip>

                                                        {/* Status Toggle Button */}
                                                        <Tooltip
                                                            content={
                                                                route.status ===
                                                                "draft"
                                                                    ? "Mark as Flown"
                                                                    : "Mark as Draft"
                                                            }
                                                        >
                                                            {route.status ===
                                                            "draft" ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateRouteStatus(
                                                                            route.id,
                                                                            "flown",
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-sm border border-neutral-200 dark:border-geist-hairline text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#202020] transition-colors"
                                                                    aria-label="Mark as Flown"
                                                                >
                                                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateRouteStatus(
                                                                            route.id,
                                                                            "draft",
                                                                        )
                                                                    }
                                                                    className="p-1.5 rounded-sm border border-neutral-200 dark:border-geist-hairline text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#202020] transition-colors"
                                                                    aria-label="Mark as Draft"
                                                                >
                                                                    <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                                                                </button>
                                                            )}
                                                        </Tooltip>

                                                        {/* Edit Button (Draft only) */}
                                                        <Tooltip
                                                            content={
                                                                route.status ===
                                                                "draft"
                                                                    ? "Edit Draft Flight Plan"
                                                                    : "Only drafted flights can be edited"
                                                            }
                                                        >
                                                            <span className="inline-flex">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        if (
                                                                            route.status ===
                                                                            "draft"
                                                                        ) {
                                                                            setRouteToEdit(
                                                                                route,
                                                                            );
                                                                            setIsEditModalOpen(
                                                                                true,
                                                                            );
                                                                        }
                                                                    }}
                                                                    disabled={
                                                                        route.status !==
                                                                        "draft"
                                                                    }
                                                                    className={`p-1.5 rounded-sm border transition-colors ${
                                                                        route.status ===
                                                                        "draft"
                                                                            ? "border-neutral-200 dark:border-geist-hairline text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#202020] cursor-pointer"
                                                                            : "border-neutral-200/50 dark:border-neutral-800/40 text-neutral-300 dark:text-neutral-700 cursor-not-allowed opacity-40"
                                                                    }`}
                                                                    aria-label="Edit route"
                                                                >
                                                                    <Pencil className="w-3.5 h-3.5" />
                                                                </button>
                                                            </span>
                                                        </Tooltip>

                                                        {/* Copy Briefing Button */}
                                                        <Tooltip
                                                            content={
                                                                copiedRouteId ===
                                                                route.id
                                                                    ? "Copied briefing"
                                                                    : "Copy route briefing"
                                                            }
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={(e) =>
                                                                    handleCopy(
                                                                        route,
                                                                        e,
                                                                    )
                                                                }
                                                                className={`p-1.5 rounded-sm border transition-colors ${
                                                                    copiedRouteId ===
                                                                    route.id
                                                                        ? "border-emerald-600 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/25 text-emerald-700 dark:text-emerald-400"
                                                                        : "border-neutral-200 dark:border-geist-hairline text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#202020]"
                                                                }`}
                                                                aria-label="Copy route briefing"
                                                            >
                                                                {copiedRouteId ===
                                                                route.id ? (
                                                                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                                                ) : (
                                                                    <Copy className="w-3.5 h-3.5" />
                                                                )}
                                                            </button>
                                                        </Tooltip>

                                                        {/* Expanding Delete Confirmation Button */}
                                                        <ConfirmDeleteButton
                                                            onConfirm={() =>
                                                                deleteSavedRoute(
                                                                    route.id,
                                                                )
                                                            }
                                                            title="Delete route"
                                                        />
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* Expanded Multi-Sector Details Sub-Table */}
                                            {isMultiSector && isExpanded && (
                                                <tr className="bg-neutral-100/60 dark:bg-[#0c0c0c] border-b border-neutral-200 dark:border-geist-hairline">
                                                    <td
                                                        colSpan={visibleColumnIds.length + 1}
                                                        className="p-3 pl-12 pr-4"
                                                    >
                                                        <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-geist-hairline rounded-sm p-3 space-y-2 shadow-2xs">
                                                            <div className="grid grid-cols-1 divide-y divide-neutral-100 dark:divide-[#222]">
                                                                {sectors.map(
                                                                    (
                                                                        sector,
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                sector.sectorIndex
                                                                            }
                                                                            className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                                                                        >
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="w-4 h-4 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black flex items-center justify-center text-[10px] font-bold tabular-nums">
                                                                                    {
                                                                                        sector.sectorIndex
                                                                                    }
                                                                                </span>
                                                                                <span className="font-bold font-mono text-neutral-900 dark:text-white">
                                                                                    {
                                                                                        sector
                                                                                            .departure
                                                                                            .icao
                                                                                    }{" "}
                                                                                    ➔{" "}
                                                                                    {
                                                                                        sector
                                                                                            .arrival
                                                                                            .icao
                                                                                    }
                                                                                </span>
                                                                                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[280px]">
                                                                                    (
                                                                                    {
                                                                                        sector
                                                                                            .departure
                                                                                            .name
                                                                                    }{" "}
                                                                                    to{" "}
                                                                                    {
                                                                                        sector
                                                                                            .arrival
                                                                                            .name
                                                                                    }
                                                                                    )
                                                                                </span>
                                                                            </div>

                                                                            <div className="flex items-center gap-3 tabular-nums text-[11px] text-neutral-600 dark:text-neutral-300">
                                                                                <span>
                                                                                    {
                                                                                        sector.distanceNm
                                                                                    }{" "}
                                                                                    NM
                                                                                </span>
                                                                                <span>
                                                                                    ·
                                                                                </span>
                                                                                <span>
                                                                                    {formatFlightLevelOrAltitude(
                                                                                        sector.cruiseAltitudeFt,
                                                                                    )}
                                                                                </span>
                                                                                {sector.corridorMsaFt && (
                                                                                    <>
                                                                                        <span>
                                                                                            ·
                                                                                        </span>
                                                                                        <span className="text-neutral-400">
                                                                                            MORA{" "}
                                                                                            {formatFlightLevelOrAltitude(
                                                                                                sector.corridorMsaFt,
                                                                                            )}
                                                                                        </span>
                                                                                    </>
                                                                                )}
                                                                                <span>
                                                                                    ·
                                                                                </span>
                                                                                <span className="text-neutral-400">
                                                                                    {Math.round(
                                                                                        sector.airborneMinutes,
                                                                                    )}
                                                                                    m
                                                                                    airborne
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    ),
                                                                )}
                                                            </div>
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
                )}

                {/* Pagination Bar */}
                {filteredRoutes.length > 0 && (
                    <PaginationBar
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={filteredRoutes.length}
                        pageSize={pageSize}
                        onPageChange={(p) => setCurrentPage(p)}
                        onPageSizeChange={(newSize) => {
                            setPageSize(newSize);
                            setCurrentPage(1);
                        }}
                        itemName="saved routes"
                    >
                        <div className="flex items-center gap-2">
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
                                alignPopover="left"
                                size="sm"
                            />

                            <TableCompactToggle
                                isCompact={isCompact}
                                onToggle={toggleCompact}
                                size="sm"
                            />
                        </div>
                    </PaginationBar>
                )}
            </div>

            {/* Route Editor / Creator Modal */}
            <RouteEditModal
                isOpen={isEditModalOpen}
                onClose={() => {
                    setIsEditModalOpen(false);
                    setRouteToEdit(null);
                }}
                routeToEdit={routeToEdit}
            />
        </div>
    );
};
