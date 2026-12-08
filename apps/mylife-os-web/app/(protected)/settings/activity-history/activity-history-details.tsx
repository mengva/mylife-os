"use client";

import { Badge } from "@workspace/ui/components/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";

export type AuditEvent = {
  id: number;
  action: "CREATE" | "UPDATE" | "DELETE";
  entity: string;
  entityId: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  description: string | null;
  createdAt: string;
};

export const actionVariant = (action: AuditEvent["action"]) => {
  switch (action) {
    case "DELETE":
      return "destructive" as const;
    case "UPDATE":
      return "secondary" as const;
    default:
      return "default" as const;
  }
};

const displayValue = (value: unknown) => {
  if (value === undefined) {
    return "—";
  }
  if (typeof value === "string") {
    return value;
  }
  return JSON.stringify(value, null, 2);
};

const getChangedFields = (event: AuditEvent) => {
  const fields = new Set([
    ...Object.keys(event.oldData ?? {}),
    ...Object.keys(event.newData ?? {}),
  ]);
  return Array.from(fields).filter((field) =>
    JSON.stringify(event.oldData?.[field]) !== JSON.stringify(event.newData?.[field]),
  );
};

export default function ActivityHistoryDetails({
  event,
  onClose,
}: {
  event: AuditEvent | null;
  onClose: () => void;
}) {
  if (!event) {
    return null;
  }

  const changedFields = getChangedFields(event);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Badge variant={actionVariant(event.action)}>{event.action}</Badge>
            {event.entity} #{event.entityId}
          </DialogTitle>
          <DialogDescription>
            {event.description || "Record activity"} · {new Date(event.createdAt).toLocaleString()}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {event.action === "UPDATE" && changedFields.length > 0 && (
            <section>
              <h3 className="mb-2 font-semibold">Changed fields</h3>
              <div className="space-y-2">
                {changedFields.map((field) => (
                  <div key={field} className="grid gap-2 rounded-md border p-3 md:grid-cols-3">
                    <strong>{field}</strong>
                    <pre className="whitespace-pre-wrap break-words text-xs text-muted-foreground">
                      {displayValue(event.oldData?.[field])}
                    </pre>
                    <pre className="whitespace-pre-wrap break-words text-xs">
                      {displayValue(event.newData?.[field])}
                    </pre>
                  </div>
                ))}
              </div>
            </section>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {event.oldData && (
              <section>
                <h3 className="mb-2 font-semibold">Previous data</h3>
                <pre className="max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(event.oldData, null, 2)}
                </pre>
              </section>
            )}
            {event.newData && (
              <section>
                <h3 className="mb-2 font-semibold">Updated data</h3>
                <pre className="max-h-72 overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(event.newData, null, 2)}
                </pre>
              </section>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
