"use client";

import { Link } from "@/components/common/link";
import { ChartAreaLatency } from "@/components/chart/chart-area-latency";
import { ChartAreaTimingPhases } from "@/components/chart/chart-area-timing-phases";
import { ChartBarUptime } from "@/components/chart/chart-bar-uptime";
import { ChartLineRegions } from "@/components/chart/chart-line-regions";
import {
  Section,
  SectionDescription,
  SectionGroup,
  SectionHeader,
  SectionTitle,
} from "@/components/content/section";
import { ButtonReset } from "@/components/controls-search/button-reset";
import { CommandRegion } from "@/components/controls-search/command-region";
import { DropdownInterval } from "@/components/controls-search/dropdown-interval";
import { DropdownPercentile } from "@/components/controls-search/dropdown-percentile";
import { DropdownPeriod } from "@/components/controls-search/dropdown-period";
import { AuditLogsWrapper } from "@/components/data-table/audit-logs/wrapper";
import { getColumns as getRegionColumns } from "@/components/data-table/response-logs/regions/columns";
import { GlobalUptimeSection } from "@/components/metric/global-uptime/section";
import { PopoverQuantile } from "@/components/popovers/popover-quantile";
import { PopoverResolution } from "@/components/popovers/popover-resolution";
import { DataTable } from "@/components/ui/data-table/data-table";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";
import { mapRegionMetrics } from "@/data/metrics.client";
import { periodToFromDate } from "@/data/metrics.client";
import { config } from "@/data/audit-logs.client";
import type { RegionMetric } from "@/data/region-metrics";
import { useTRPC } from "@/lib/trpc/client";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@openstatus/ui/components/ui/tabs";
import { Skeleton } from "@openstatus/ui/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { endOfDay, formatDistanceToNow } from "date-fns";
import { 
  AlertCircle, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  History,
  Activity
} from "lucide-react";
import { useParams } from "next/navigation";
import { useQueryStates } from "nuqs";
import React, { useMemo } from "react";
import { searchParamsParsers } from "./search-params";

const TIMELINE_INTERVAL = 30;

function StatusIndicatorSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-muted/50 bg-muted/30 p-4">
      <Skeleton className="size-10 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}

function StatusIndicator({ monitor }: { monitor: { active: boolean; status: string } }) {
  const status = monitor.active ? monitor.status : "inactive";
  
  const statusConfig: Record<string, { 
    label: string; 
    color: string; 
    bgColor: string;
    borderColor: string;
    icon: React.ElementType;
    description: string;
  }> = {
    active: { 
      label: "Normal", 
      color: "text-success", 
      bgColor: "bg-success/10",
      borderColor: "border-success/30",
      icon: CheckCircle,
      description: "All checks passing"
    },
    degraded: { 
      label: "Degraded", 
      color: "text-warning", 
      bgColor: "bg-warning/10",
      borderColor: "border-warning/30",
      icon: AlertTriangle,
      description: "Performance degraded"
    },
    error: { 
      label: "Failing", 
      color: "text-destructive", 
      bgColor: "bg-destructive/10",
      borderColor: "border-destructive/30",
      icon: AlertCircle,
      description: "Service unavailable"
    },
    inactive: { 
      label: "Paused", 
      color: "text-muted-foreground", 
      bgColor: "bg-muted",
      borderColor: "border-muted",
      icon: Clock,
      description: "Monitor is paused"
    },
  };

  const cfg = statusConfig[status] || statusConfig.inactive;
  const Icon = cfg.icon;

  return (
    <div className={`flex items-center gap-4 rounded-lg border p-4 ${cfg.bgColor} ${cfg.borderColor}`}>
      <div className={`p-2 rounded-full ${cfg.bgColor}`}>
        <Icon className={`size-6 ${cfg.color}`} />
      </div>
      <div>
        <div className={`font-semibold ${cfg.color}`}>
          {cfg.label}
        </div>
        <div className="text-sm text-muted-foreground">
          {cfg.description}
        </div>
      </div>
    </div>
  );
}

function RecentEventsSummarySkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-start gap-3 rounded-md p-2">
          <Skeleton className="mt-0.5 size-4 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
      <Skeleton className="mx-auto h-4 w-24" />
    </div>
  );
}

function RecentEventsSummary({ 
  auditLogs, 
  monitorId,
  isLoading
}: { 
  auditLogs: { data: any[] } | undefined; 
  monitorId: string;
  isLoading: boolean;
}) {
  if (isLoading) {
    return <RecentEventsSummarySkeleton />;
  }

  const recentEvents = auditLogs?.data?.slice(0, 3) || [];

  if (recentEvents.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted/50">
          <Activity className="size-6 text-muted-foreground/50" />
        </div>
        <p className="mt-3 text-sm font-medium text-muted-foreground">No recent events</p>
        <p className="mt-1 text-xs text-muted-foreground/70">
          Events will appear here once checks are executed
        </p>
        <Link 
          href={`/monitors/${monitorId}/logs`}
          className="mt-3 inline-flex items-center gap-1 rounded-md border border-muted/50 bg-background px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted/50 transition-colors"
        >
          <History className="size-3" />
          View all logs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {recentEvents.map((event, index) => {
        const eventConfig = config[event.action as keyof typeof config];
        const Icon = eventConfig?.icon || History;
        const iconColor = eventConfig?.color || "text-muted-foreground";
        
        return (
          <div key={index} className="flex items-start gap-3 rounded-md p-2 hover:bg-muted/50 transition-colors">
            <div className="mt-0.5">
              <Icon className={`size-4 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">
                  {eventConfig?.title || event.action}
                </span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                </span>
              </div>
              {event.metadata?.region && (
                <div className="text-xs text-muted-foreground mt-0.5">
                  Region: {event.metadata.region}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <Link 
        href={`/monitors/${monitorId}/logs`}
        className="flex items-center justify-center gap-1 rounded-md py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
      >
        <History className="size-3" />
        View all {auditLogs?.data?.length || 0} events
      </Link>
    </div>
  );
}

export function Client() {
  const trpc = useTRPC();
  const { id } = useParams<{ id: string }>();
  const [{ period, regions, percentile, interval }] =
    useQueryStates(searchParamsParsers);
  const { data: monitor, isLoading: isLoadingMonitor } = useQuery(
    trpc.monitor.get.queryOptions({ id: Number.parseInt(id) }),
  );
  const { data: auditLogs, isLoading: isLoadingAuditLogs } = useQuery(
    trpc.tinybird.auditLog.queryOptions({ monitorId: id, interval: TIMELINE_INTERVAL }),
  );
  const selectedRegions = regions ?? undefined;
  const fromDate = periodToFromDate[period];
  const toDate = endOfDay(new Date());

  const regionTimelineQuery = {
    ...trpc.tinybird.metricsRegions.queryOptions({
      monitorId: id,
      period: period,
      type: (monitor?.jobType ?? "http") as "http" | "tcp",
      regions: selectedRegions,
      interval: 30,
      fromDate: fromDate.toISOString(),
      toDate: toDate.toISOString(),
    }),
    enabled: !!monitor,
  } as const;

  const { data: regionTimeline } = useQuery(regionTimelineQuery);

  const regionMetrics: RegionMetric[] = React.useMemo(() => {
    return mapRegionMetrics(
      regionTimeline,
      [
        ...(monitor?.regions ?? []),
        ...(monitor?.privateLocations?.map((location) =>
          location.id.toString(),
        ) ?? []),
      ],
      percentile,
    );
  }, [regionTimeline, monitor, percentile]);

  const regionColumns = useMemo(
    () => getRegionColumns(monitor?.privateLocations ?? []),
    [monitor?.privateLocations],
  );

  const isLoading = isLoadingMonitor;

  return (
    <SectionGroup>
      <Section>
        <SectionHeader>
          <SectionTitle>
            {isLoading ? <Skeleton className="h-6 w-48" /> : monitor?.name}
          </SectionTitle>
          <SectionDescription>
            {isLoading ? (
              <Skeleton className="h-4 w-64" />
            ) : monitor?.jobType === "http" ? (
              <a href={monitor.url} target="_blank" rel="noopener noreferrer">
                {monitor.url}
              </a>
            ) : (
              monitor?.url
            )}
          </SectionDescription>
        </SectionHeader>
        
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-1">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Current Status</h3>
            {isLoading ? <StatusIndicatorSkeleton /> : monitor && <StatusIndicator monitor={monitor} />}
          </div>
          
          <div className="md:col-span-2">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Recent Events</h3>
            <RecentEventsSummary 
              auditLogs={auditLogs} 
              monitorId={id} 
              isLoading={isLoading || isLoadingAuditLogs}
            />
          </div>
        </div>

        {monitor && (
          <div className="mt-6 flex flex-wrap gap-2">
            <div>
              <DropdownPeriod /> including{" "}
              <CommandRegion
                regions={monitor.regions}
                privateLocations={monitor.privateLocations}
              />
            </div>
            <div>
              <ButtonReset only={["period", "regions"]} />
            </div>
          </div>
        )}
        {monitor && (
          <GlobalUptimeSection
            monitorId={id}
            jobType={monitor.jobType as "http" | "tcp"}
            period={period}
            regions={selectedRegions}
          />
        )}
      </Section>
      
      {monitor && (
        <>
          <Section>
            <SectionHeader>
              <SectionTitle>Uptime</SectionTitle>
              <SectionDescription>
                Uptime across all the selected regions
              </SectionDescription>
            </SectionHeader>
            <ChartBarUptime
              monitorId={id}
              type={monitor.jobType as "http" | "tcp"}
              period={period}
              regions={selectedRegions}
            />
          </Section>
          
          <Section>
            <SectionHeader>
              <SectionTitle>Latency</SectionTitle>
              <SectionDescription>
                Response time across all the regions
              </SectionDescription>
            </SectionHeader>
            <div className="flex flex-wrap gap-2">
              <div>
                The <DropdownPercentile />{" "}
                <PopoverQuantile>quantile</PopoverQuantile> within a{" "}
                <DropdownInterval />{" "}
                <PopoverResolution>resolution</PopoverResolution>
              </div>
              <div>
                <ButtonReset only={["percentile", "interval"]} />
              </div>
            </div>
            {monitor.jobType === "http" ? (
              <ChartAreaTimingPhases
                monitorId={id}
                degradedAfter={monitor.degradedAfter}
                type={monitor.jobType as "http"}
                period={period}
                percentile={percentile}
                interval={interval}
                regions={selectedRegions}
              />
            ) : (
              <ChartAreaLatency
                monitorId={id}
                percentile={percentile}
                degradedAfter={monitor.degradedAfter}
                type={monitor.jobType as "http" | "tcp"}
                period={period}
                regions={selectedRegions}
              />
            )}
          </Section>
          
          <Section>
            <SectionHeader>
              <SectionTitle>Regions</SectionTitle>
              <SectionDescription>
                Every selected region&apos;s latency trend
              </SectionDescription>
            </SectionHeader>
            <div className="flex flex-wrap gap-2">
              <div>
                The <DropdownPercentile />{" "}
                <PopoverQuantile>quantile</PopoverQuantile> trend over the{" "}
                <DropdownPeriod />
              </div>
              <div>
                <ButtonReset only={["percentile", "period"]} />
              </div>
            </div>
            <Tabs defaultValue="table">
              <TabsList>
                <TabsTrigger value="table">Table</TabsTrigger>
                <TabsTrigger value="chart">Chart</TabsTrigger>
              </TabsList>
              <TabsContent value="table">
                <DataTable
                  data={regionMetrics}
                  columns={regionColumns}
                  paginationComponent={({ table }) => (
                    <DataTablePagination table={table} />
                  )}
                />
              </TabsContent>
              <TabsContent value="chart">
                <ChartLineRegions
                  className="mt-3"
                  regions={regionMetrics.map((region) => region.region)}
                  privateLocations={monitor?.privateLocations ?? []}
                  data={regionMetrics.reduce(
                    (acc, region) => {
                      region.trend.forEach((t) => {
                        const existing = acc.find(
                          (d) => d.timestamp === t.timestamp,
                        );
                        if (existing) {
                          existing[region.region] = t[region.region];
                        } else {
                          acc.push({
                            timestamp: t.timestamp,
                            [region.region]: t[region.region],
                          });
                        }
                      });
                      return acc;
                    },
                    [] as { timestamp: number; [key: string]: number }[],
                  )}
                />
              </TabsContent>
            </Tabs>
          </Section>
          
          <Section>
            <SectionHeader>
              <SectionTitle>Timeline</SectionTitle>
              <SectionDescription>
                What happened to your monitor over the last {TIMELINE_INTERVAL} days
              </SectionDescription>
            </SectionHeader>
            <AuditLogsWrapper monitorId={id} interval={TIMELINE_INTERVAL} />
          </Section>
        </>
      )}
    </SectionGroup>
  );
}
