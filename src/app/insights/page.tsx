import { Suspense } from "react";
import { LedgerApp } from "@/components/ledger-app";

export default function InsightsPage() {
  return (
    <Suspense>
      <LedgerApp view="insights" />
    </Suspense>
  );
}
