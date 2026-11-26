"use client";

import { useState } from "react";
import { recordTeardownRequest } from "@/lib/experiments/hero-client";

export function RequestForm() {
  const [sent, setSent] = useState(false);
  if (sent) return <p role="status">Recorded. If this visit came from an enrolled hero, the event went to Flagsmith.</p>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        recordTeardownRequest();
        setSent(true);
      }}
    >
      <button className="btn btn-primary" type="submit">
        Send demo request
      </button>
    </form>
  );
}
