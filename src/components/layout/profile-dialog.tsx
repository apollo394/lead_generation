"use client";

import { LogOut, Mail, Pencil, ShieldCheck, Building2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/store/auth-store";

export function ProfileDialog({
  open,
  onOpenChange,
  onEdit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
}) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  if (!user) return null;

  const details = [
    { icon: UserRound, label: "Full name", value: user.name },
    { icon: Mail, label: "Email", value: user.email },
    { icon: Building2, label: "Workspace", value: "SimpliCreative" },
    { icon: ShieldCheck, label: "Access", value: "Verification & outreach (human-controlled)" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Your profile</DialogTitle>
          <DialogDescription>Basic account information for this session.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 rounded-xl bg-teal-50 p-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-700 text-base font-semibold text-white">
            {user.initials}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-zinc-900">{user.name}</div>
            <div className="text-xs text-teal-800">Signed in</div>
          </div>
        </div>

        <ul className="mt-3 divide-y divide-zinc-100">
          {details.map(({ icon: Icon, label, value }) => (
            <li key={label} className="flex items-start gap-3 py-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wide text-zinc-400">{label}</div>
                <div className="break-words text-sm text-zinc-800">{value}</div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onEdit();
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> Edit account
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              logout();
              onOpenChange(false);
            }}
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
