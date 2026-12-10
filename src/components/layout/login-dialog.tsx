"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/store/auth-store";

export function LoginDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);

  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(user?.name || "");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = login(email, password, name);
    if (!ok) {
      setError("Enter an email and password to continue.");
      return;
    }
    setPassword("");
    setError("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{user ? "Account" : "Sign in"}</DialogTitle>
          <DialogDescription>
            {user
              ? "Update your session or sign out of Lead Intelligence."
              : "Sign in to continue working in Lead Intelligence."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="cursor-text"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="submit" className="cursor-pointer">
              {user ? "Update session" : "Sign in"}
            </Button>
            {user && (
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer"
                onClick={() => {
                  logout();
                  setPassword("");
                  onOpenChange(false);
                }}
              >
                Sign out
              </Button>
            )}
          </div>
          <p className="text-[11px] text-zinc-400">
            Local sign-in for this prototype only — no credentials leave the browser.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
