import { Suspense } from "react";
import { LedgerApp } from "@/components/ledger-app";

export default function Home() {
  return (
    <Suspense>
      <LedgerApp view="overview" />
    </Suspense>
  );
}
