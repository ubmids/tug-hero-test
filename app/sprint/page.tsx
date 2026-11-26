import { RequestForm } from "./request-form";

export default function SprintPage() {
  return (
    <main className="sprint">
      <h1 id="request">Teardown request (demo)</h1>
      <p>
        On tughq.com this is the real request form. Here it only records the
        <code> teardown_request_submitted</code> event for the current page view, so you can see the
        secondary metric reach Flagsmith. Nothing else is sent.
      </p>
      <RequestForm />
    </main>
  );
}
