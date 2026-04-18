"use client";

import { Link } from "@/components/common/link";
import {
  BillingOverlay,
  BillingOverlayButton,
  BillingOverlayContainer,
  BillingOverlayDescription,
} from "@/components/content/billing-overlay";
import {
  SectionDescription,
  SectionGroup,
  SectionHeader,
  SectionTitle,
} from "@/components/content/section";

import { Section } from "@/components/content/section";
import { ButtonReset } from "@/components/controls-search/button-reset";
import { CommandRegion } from "@/components/controls-search/command-region";
import { DropdownStatus } from "@/components/controls-search/dropdown-status";
import { DropdownTrigger } from "@/components/controls-search/dropdown-trigger";
import { PopoverDate } from "@/components/controls-search/popover-date";
import { getColumns } from "@/components/data-table/response-logs/columns";
import { Sheet } from "@/components/data-table/response-logs/data-table-sheet";
import { DataTable } from "@/components/ui/data-table/data-table";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";
import { DataTableSkeleton } from "@/components/ui/data-table/data-table-skeleton";
import { Button } from "@openstatus/ui/components/ui/button";
import { Skeleton } from "@openstatus/ui/components/ui/skeleton";
import { exampleLogs } from "@/data/response-logs";
import { useTRPC } from "@/lib/trpc/client";
import { useQuery } from "@tanstack/react-query";
import type { PaginationState } from "@tanstack/react-table";
import { 
  Lock, 
  LayoutGrid, 
  Siren, 
  CheckCircle, 
  AlertTriangle, 
  AlertCircle, 
  Clock 
} from "lucide-react";
import { useParams } from "next/navigation";
import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";
import { searchParamsParsers } from "./search-params";

function QuickActionsSkeleton() {
  return (
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-24 rounded-md" />
      <Skeleton className="h-9 w-28 rounded-md" />
    </div>
  );
}

function StatusCardSkeleton() {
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

function StatusCard({ 
  monitor, 
  monitorId 
}: { 
  monitor: { active: boolean; status: string; name: string; jobType: string; url: string }; 
  monitorId: string;
}) {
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
    <div className={`flex items-center justify-between rounded-lg border p-4 ${cfg.bgColor} ${cfg.borderColor}`}>
      <div className="flex items-center gap-4">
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
      <div className="flex items-center gap-2">
        <Link href={`/monitors/${monitorId}/overview`}>
          <Button variant="ghost" size="sm" className="h-8 gap-1.5">
            <LayoutGrid className="size-4" />
            Overview
          </Button>
        </Link>
        <Link href={`/monitors/${monitorId}/incidents`}>
          <Button variant="ghost" size="sm" className="h-8 gap-1.5">
            <Siren className="size-4" />
            Incidents
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function Client() {
  const trpc = useTRPC();
  const { id } = useParams<{ id: string }>();
  const [
    { regions, status, selected, trigger, from, to, pageIndex, pageSize },
    setSearchParams,
  ] = useQueryStates(searchParamsParsers);
  const { data: workspace } = useQuery(trpc.workspace.get.queryOptions());
  const { data: monitor, isLoading: isLoadingMonitor } = useQuery(
    trpc.monitor.get.queryOptions({ id: Number.parseInt(id) }),
  );
  const enabled = workspace && workspace?.plan !== "free";
  const { data: _logs, isLoading } = useQuery({
    ...trpc.tinybird.list.queryOptions({ monitorId: id, from, to }),
    enabled,
  });
  const { data: _log } = useQuery({
    ...trpc.tinybird.get.queryOptions({ id: selected, monitorId: id }),
    enabled: !!selected && enabled,
  });

  const pagination = useMemo(
    () => ({ pageIndex, pageSize }),
    [pageIndex, pageSize],
  );

  const setPagination = useCallback(
    (p: PaginationState | ((old: PaginationState) => PaginationState)) => {
      const next = typeof p === "function" ? p({ pageIndex, pageSize }) : p;

      if (next.pageIndex !== pageIndex || next.pageSize !== pageSize) {
        setSearchParams({
          pageIndex: next.pageIndex,
          pageSize: next.pageSize,
        });
      }
    },
    [pageIndex, pageSize, setSearchParams],
  );

  const columns = useMemo(
    () => getColumns(monitor?.privateLocations ?? []),
    [monitor?.privateLocations],
  );

  if (!workspace) return null;

  return (
    <SectionGroup>
      <Section>
        <SectionHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <SectionTitle>
                {isLoadingMonitor ? <Skeleton className="h-6 w-48" /> : monitor?.name}
              </SectionTitle>
              <SectionDescription>
                {isLoadingMonitor ? (
                  <Skeleton className="h-4 w-64" />
                ) : monitor?.jobType === "http" ? (
                  <a href={monitor.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {monitor.url}
                  </a>
                ) : (
                  monitor?.url
                )}
              </SectionDescription>
            </div>
            {!isLoadingMonitor && monitor ? (
              <div className="hidden md:flex items-center gap-2">
                <Link href={`/monitors/${id}/overview`}>
                  <Button variant="secondary" size="sm" className="h-9 gap-2">
                    <LayoutGrid className="size-4" />
                    Overview
                  </Button>
                </Link>
                <Link href={`/monitors/${id}/incidents`}>
                  <Button variant="secondary" size="sm" className="h-9 gap-2">
                    <Siren className="size-4" />
                    Incidents
                  </Button>
                </Link>
              </div>
            ) : (
              <QuickActionsSkeleton />
            )}
          </div>
        </SectionHeader>
        
        <div className="space-y-4">
          <div>
            {isLoadingMonitor ? (
              <StatusCardSkeleton />
            ) : monitor && (
              <StatusCard monitor={monitor} monitorId={id} />
            )}
          </div>
          
          <div className="md:hidden">
            {!isLoadingMonitor && monitor && (
              <div className="flex items-center gap-2">
                <Link href={`/monitors/${id}/overview`}>
                  <Button variant="outline" size="sm" className="h-9 gap-2">
                    <LayoutGrid className="size-4" />
                    View Overview
                  </Button>
                </Link>
                <Link href={`/monitors/${id}/incidents`}>
                  <Button variant="outline" size="sm" className="h-9 gap-2">
                    <Siren className="size-4" />
                    View Incidents
                  </Button>
                </Link>
              </div>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <PopoverDate />
            {monitor?.jobType === "http" ? <DropdownStatus /> : null}
            <DropdownTrigger />
            <CommandRegion
              regions={monitor?.regions ?? []}
              privateLocations={monitor?.privateLocations}
            />
            <ButtonReset />
          </div>
        </div>
      </Section>
      <Section>
        {isLoading ? (
          <DataTableSkeleton rows={10} />
        ) : !enabled ? (
          <BillingPlaceholder />
        ) : (
          <DataTable
            data={_logs?.data ?? []}
            columns={columns}
            onRowClick={(row) => {
              if (!row.original.id) return;
              setSearchParams({ selected: row.original.id });
            }}
            columnFilters={[
              { id: "trigger", value: trigger },
              { id: "requestStatus", value: status },
              { id: "region", value: regions },
            ].filter((i) => Boolean(i.value))}
            pagination={pagination}
            setPagination={setPagination}
            paginationComponent={DataTablePagination}
            defaultColumnVisibility={
              monitor?.jobType === "tcp" || monitor?.jobType === "dns"
                ? { timing: false, statusCode: false }
                : {}
            }
            autoResetPageIndex={false}
          />
        )}
        <Sheet
          data={_log?.data?.length ? _log.data[0] : null}
          privateLocations={monitor?.privateLocations ?? []}
          onClose={() =>
            setTimeout(() => setSearchParams({ selected: null }), 300)
          }
        />
      </Section>
    </SectionGroup>
  );
}

function BillingPlaceholder() {
  const columns = useMemo(() => getColumns([]), []);
  return (
    <BillingOverlayContainer>
      <DataTable data={exampleLogs} columns={columns} />
      <BillingOverlay>
        <BillingOverlayButton asChild>
          <Link href="/settings/billing">
            <Lock />
            Upgrade
          </Link>
        </BillingOverlayButton>
        <BillingOverlayDescription>
          Access response headers, timing phases and more for each request.{" "}
          <Link
            href="https://docs.openstatus.dev/monitoring/monitor-data-collected/"
            rel="noreferrer"
            target="_blank"
          >
            Learn more
          </Link>
          .
        </BillingOverlayDescription>
      </BillingOverlay>
    </BillingOverlayContainer>
  );
}
