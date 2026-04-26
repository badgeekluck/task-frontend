import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 animate-pulse rounded-lg border bg-muted/40" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
