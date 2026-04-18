"use client";

import { Link } from "@/components/common/link";
import { Note } from "@/components/common/note";
import {
  EmptyStateContainer,
  EmptyStateDescription,
  EmptyStateTitle,
} from "@/components/content/empty-state";
import {
  Section,
  SectionDescription,
  SectionGroup,
  SectionHeader,
  SectionTitle,
} from "@/components/content/section";
import { columns } from "@/components/data-table/incidents/columns";
import { DataTable } from "@/components/ui/data-table/data-table";
import { DataTablePaginationSimple } from "@/components/ui/data-table/data-table-pagination";
import { Button } from "@openstatus/ui/components/ui/button";
import { Skeleton } from "@openstatus/ui/components/ui/skeleton";
import { useTRPC } from "@/lib/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { 
  Info, 
  LayoutGrid, 
  Logs,
  CheckCircle, 
  AlertTriangle, 
  AlertCircle, 
  Clock 
} from "lucide-react";
import { useParams } from "next/navigation";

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
        <Link href={`/monitors/${monitorId}/logs`}>
          <Button variant="ghost" size="sm" className="h-8 gap-1.5">
            <Logs className="size-4" />
            Logs
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const trpc = useTRPC();
  const { data: incidents, isLoading: isLoadingIncidents } = useQuery(
    trpc.incident.list.queryOptions({
      monitorId: Number.parseInt(id),
    }),
  );
  const { data: monitor, isLoading: isLoadingMonitor } = useQuery(
    trpc.monitor.get.queryOptions({ id: Number.parseInt(id) }),
  );

  const isLoading = isLoadingIncidents || isLoadingMonitor;

  return (
    <SectionGroup>
      <Section>
        <SectionHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <SectionTitle>
                {isLoading ? <Skeleton className="h-6 w-48" /> : monitor?.name}
              </SectionTitle>
              <SectionDescription>
                {isLoading ? (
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
            {!isLoading && monitor ? (
              <div className="hidden md:flex items-center gap-2">
                <Link href={`/monitors/${id}/overview`}>
                  <Button variant="secondary" size="sm" className="h-9 gap-2">
                    <LayoutGrid className="size-4" />
                    Overview
                  </Button>
                </Link>
                <Link href={`/monitors/${id}/logs`}>
                  <Button variant="secondary" size="sm" className="h-9 gap-2">
                    <Logs className="size-4" />
                    Logs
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
            {isLoading ? (
              <StatusCardSkeleton />
            ) : monitor && (
              <StatusCard monitor={monitor} monitorId={id} />
            )}
          </div>
          
          <div className="md:hidden">
            {!isLoading && monitor && (
              <div className="flex items-center gap-2">
                <Link href={`/monitors/${id}/overview`}>
                  <Button variant="outline" size="sm" className="h-9 gap-2">
                    <LayoutGrid className="size-4" />
                    View Overview
                  </Button>
                </Link>
                <Link href={`/monitors/${id}/logs`}>
                  <Button variant="outline" size="sm" className="h-9 gap-2">
                    <Logs className="size-4" />
                    View Logs
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </Section>

      <Note color="info">
        <Info />
        <p>
          Incidents are automatically created when a monitor detects downtime.
          To communicate updates to your users, use Status Reports on a{" "}
          <Link href="/status-pages">Status Page</Link>.
        </p>
      </Note>
      
      <Section>
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-md" />
            ))}
          </div>
        ) : !incidents || incidents.length === 0 ? (
          <EmptyStateContainer>
            <EmptyStateTitle>No incidents</EmptyStateTitle>
            <EmptyStateDescription>
              No incidents found for this monitor.
            </EmptyStateDescription>
            <div className="mt-4 flex items-center justify-center gap-2">
              <Link href={`/monitors/${id}/overview`}>
                <Button variant="outline" size="sm" className="h-9 gap-2">
                  <LayoutGrid className="size-4" />
                  Go to Overview
                </Button>
              </Link>
              <Link href={`/monitors/${id}/logs`}>
                <Button variant="outline" size="sm" className="h-9 gap-2">
                  <Logs className="size-4" />
                  View Logs
                </Button>
              </Link>
            </div>
          </EmptyStateContainer>
        ) : (
          <DataTable
            columns={columns}
            data={incidents}
            paginationComponent={DataTablePaginationSimple}
          />
        )}
      </Section>
    </SectionGroup>
  );
}
