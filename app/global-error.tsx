"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#F7F7F5", color: "#111", padding: 24 }}>
        <h1 style={{ fontSize: 22 }}>Something went wrong.</h1>
        <p style={{ color: "#6B6B6B" }}>Please reload the page.</p>
        <button onClick={reset} style={{ marginTop: 12, padding: "12px 18px", borderRadius: 12, background: "#111", color: "#fff", border: 0 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
