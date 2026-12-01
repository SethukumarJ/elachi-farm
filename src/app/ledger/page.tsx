import { Suspense } from "react";
import { LedgerApp } from "@/components/ledger-app";

export default function LedgerPage() {
  return (
    <Suspense>
      <LedgerApp view="ledger" />
    </Suspense>
  );
}
