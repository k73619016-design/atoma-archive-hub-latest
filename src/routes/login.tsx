import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout, Card, RoleGate, StatusBadge } from "@/components/AppLayout";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: () => (
    <RoleGate>
      <LoginPage />
    </RoleGate>
  ),
});

function LoginPage() {
  const { policies, addAudit } = useArchive();
  const { persona } = useRole();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [locked, setLocked] = useState(false);
  const [seconds, setSeconds] = useState(policies.idleTimeoutMinutes * 60);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  function verify() {
    if (locked) return;
    if (password !== "Atoma@2026" || (policies.otpEnabled && otp !== "123456")) {
      const next = attempts + 1;
      setAttempts(next);
      if (next >= policies.lockoutThreshold) {
        setLocked(true);
        addAudit({
          userLabel: `${persona.userId} / ${persona.roleLabel}`,
          category: "Authentication",
          targetMsisdn: "—",
          details: `Account locked after ${next} failed login attempts`,
          ip: "10.44.12.87",
        });
        toast.error("Account locked");
      } else {
        toast.error(
          `Invalid credentials · ${policies.lockoutThreshold - next} attempt(s) remaining`,
        );
      }
      return;
    }
    addAudit({
      userLabel: `${persona.userId} / ${persona.roleLabel}`,
      category: "Authentication",
      targetMsisdn: "—",
      details: "Password + MSISDN OTP login successful",
      ip: "10.44.12.87",
    });
    toast.success("Demo login successful");
    void navigate({ to: persona.home });
  }

  return (
    <AppLayout title="Demo Login / OTP Flow" subtitle="Password, MSISDN OTP and security controls">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_minmax(260px,1fr)]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Secure sign-in</h2>
            <StatusBadge tone={locked ? "danger" : "success"}>
              {locked ? "Locked" : "Active"}
            </StatusBadge>
          </div>
          <label
            className="mt-5 block text-xs font-medium text-muted-foreground"
            htmlFor="password"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
          />
          {policies.otpEnabled && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-muted-foreground">6-digit MSISDN OTP</p>
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <InputOTPSlot key={index} index={index} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              <p className="mt-2 text-[11px] text-muted-foreground">Demo OTP: 123456</p>
            </div>
          )}
          <button
            onClick={verify}
            disabled={locked}
            className="mt-6 w-full rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground disabled:opacity-50"
          >
            Verify &amp; sign in
          </button>
        </Card>
        <Card className="p-6">
          <h2 className="text-sm font-semibold">Security posture</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Password expiry</span>
              <b>{policies.passwordExpiryDays} days</b>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Lockout threshold</span>
              <b>{policies.lockoutThreshold} attempts</b>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Session idle timeout</span>
              <b>
                {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                {String(seconds % 60).padStart(2, "0")}
              </b>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Network</span>
              <StatusBadge tone="success">Internal network</StatusBadge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Device trust</span>
              <StatusBadge tone="success">Trusted device</StatusBadge>
            </div>
            <div className="rounded-md border border-warning/30 bg-warning/8 p-3 text-xs text-warning">
              External access: approval request pending from GS Support.
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
