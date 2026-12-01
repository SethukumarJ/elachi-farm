import type { SessionUser } from "./auth-types";

export type ChangeAction = "created" | "updated" | "deleted";
export type ChangeEntity = "ledger" | "user";

export type FieldChange = {
  field: string;
  from: string;
  to: string;
};

export type ChangeLogEntry = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  actorRole: SessionUser["role"];
  action: ChangeAction;
  entity: ChangeEntity;
  entityId: string;
  summary: string;
  changes: FieldChange[];
};
