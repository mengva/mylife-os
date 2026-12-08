"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { apiClient } from "@/lib/axios";
import { Loading } from "@/components/loading";
import ActivityHistoryDetails, {
  actionVariant,
  type AuditEvent,
} from "./activity-history-details";

type AuditResponse = {
  meta: {
    currentPage: number;
    pageCount: number;
    totalCount: number;
    previousPage: number | null;
    nextPage: number | null;
  };
  result: AuditEvent[];
};

type AuditFilters = {
  page: number;
  search: string;
  action: string;
  entity: string;
  from: string;
  to: string;
};

const fetchAuditEvents = async ({
  page,
  search,
  action,
  entity,
  from,
  to,
}: AuditFilters) => {
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (search.trim()) {
    params.set("search", search.trim());
  }
  if (action) {
    params.set("action", action);
  }
  if (entity.trim()) {
    params.set("entity", entity.trim());
  }
  if (from) {
    params.set("from", new Date(`${from}T00:00:00`).toISOString());
  }
  if (to) {
    params.set("to", new Date(`${to}T23:59:59.999`).toISOString());
  }
  return apiClient.get<AuditResponse>(`/audit-logs?${params.toString()}`);
};

function EventTable({
  events,
  onSelect,
}: {
  events: AuditEvent[];
  onSelect: (event: AuditEvent) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Action</TableHead>
          <TableHead>Entity</TableHead>
          <TableHead>Record</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Date and time</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => (
          <TableRow
            key={event.id}
            className="cursor-pointer"
            onClick={() => onSelect(event)}
          >
            <TableCell>
              <Badge variant={actionVariant(event.action)}>{event.action}</Badge>
            </TableCell>
            <TableCell className="font-medium">{event.entity}</TableCell>
            <TableCell>{event.entityId}</TableCell>
            <TableCell>{event.description || "—"}</TableCell>
            <TableCell>{new Date(event.createdAt).toLocaleString()}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function ActivityHistoryPage() {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditEvent | null>(null);

  const query = useQuery({
    queryKey: ["activity-history", search, action, entity, from, to, page],
    queryFn: () => fetchAuditEvents({ page, search, action, entity, from, to }),
  });

  const response = query.data as (AuditResponse & { status?: string }) | undefined;
  const events = response?.result ?? [];
  const meta = response?.meta;

  let eventContent: ReactNode;
  if (query.isLoading) {
    eventContent = <Loading />;
  } else if (query.isError) {
    eventContent = (
      <p className="p-8 text-center text-destructive">
        Could not load activity history.
      </p>
    );
  } else if (events.length === 0) {
    eventContent = (
      <p className="p-8 text-center text-muted-foreground">
        No activity matches these filters.
      </p>
    );
  } else {
    eventContent = <EventTable events={events} onSelect={setSelected} />;
  }

  return (
    <main className="space-y-6">
      <header>
        <div className="flex items-center gap-2">
          <Activity className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Activity History</h1>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Review changes made to your account and records.
        </p>
      </header>

      <section
        className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-2 xl:grid-cols-5"
        aria-label="Activity filters"
      >
        {/* Search */}
        <label className="relative">
          <span className="sr-only">Search activity</span>
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search activity"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </label>

        {/* Action – converted to shadcn Select */}
        <div>
          <span className="sr-only">Filter by action</span>
          <Select
            value={action || "all"}
            onValueChange={(value) => {
              setPage(1);
              setAction(value === "all" ? "" : value);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="All actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              <SelectItem value="CREATE">Create</SelectItem>
              <SelectItem value="UPDATE">Update</SelectItem>
              <SelectItem value="DELETE">Delete</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Entity */}
        <label>
          <span className="sr-only">Filter by entity</span>
          <Input
            placeholder="Entity name"
            value={entity}
            onChange={(event) => {
              setPage(1);
              setEntity(event.target.value);
            }}
          />
        </label>

        {/* From date */}
        <label>
          <span className="sr-only">From date</span>
          <Input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(event) => {
              setPage(1);
              setFrom(event.target.value);
            }}
          />
        </label>

        {/* To date */}
        <label>
          <span className="sr-only">To date</span>
          <Input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(event) => {
              setPage(1);
              setTo(event.target.value);
            }}
          />
        </label>
      </section>

      <section className="rounded-lg border bg-card">
        {eventContent}
        <footer className="flex items-center justify-between border-t p-3 text-sm text-muted-foreground">
          <span>{meta ? `${meta.totalCount} events` : ""}</span>
          <div className="flex items-center gap-2">
            <span>
              Page {meta?.currentPage ?? page} of {meta?.pageCount ?? 1}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={!meta?.previousPage}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={!meta?.nextPage}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </footer>
      </section>

      <ActivityHistoryDetails
        event={selected}
        onClose={() => setSelected(null)}
      />
    </main>
  );
}