"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_ROLES, inferRole } from "@/services/contacts/contact-utils";
import type { ContactCandidate, ContactRole, EmailVerificationState } from "@/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-zinc-600">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export type ContactFormValues = Omit<ContactCandidate, "id" | "leadId" | "createdAt">;

/** Mounted only while open, so the form always starts from `initial`. */
export function ContactDialog({
  initial,
  onClose,
  onSave,
}: {
  initial?: ContactCandidate;
  onClose: () => void;
  onSave: (values: ContactFormValues) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [role, setRole] = useState<ContactRole>(initial?.role ?? "Other");
  const [roleTouched, setRoleTouched] = useState(Boolean(initial));
  const [department, setDepartment] = useState(initial?.department ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [emailState, setEmailState] = useState<EmailVerificationState>(initial?.emailState ?? "unverified");
  const [linkedInUrl, setLinkedInUrl] = useState(initial?.linkedInUrl ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [linkedinOnly, setLinkedinOnly] = useState(initial?.linkedinOnly ?? false);
  const [submitted, setSubmitted] = useState(false);

  const errors = {
    name: name.trim() ? "" : "Name is required",
    title: title.trim() ? "" : "Job title is required",
    email: email.trim() && !EMAIL_RE.test(email.trim()) ? "Enter a valid email address" : "",
  };
  const hasErrors = Object.values(errors).some(Boolean);

  function save() {
    setSubmitted(true);
    if (hasErrors) return;
    const hasEmail = Boolean(email.trim());
    onSave({
      name: name.trim(),
      title: title.trim(),
      role,
      department: department.trim() || undefined,
      email: hasEmail ? email.trim() : undefined,
      emailState: hasEmail ? (emailState === "unknown" ? "unverified" : emailState) : "unknown",
      linkedInUrl: linkedInUrl.trim() || undefined,
      phone: phone.trim() || undefined,
      notes: notes.trim() || undefined,
      source: initial?.source ?? "manual",
      confidence: initial?.confidence ?? 70,
      whyThisPerson: initial?.whyThisPerson,
      linkedinOnly: !hasEmail && linkedinOnly && Boolean(linkedInUrl.trim()),
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit contact" : "Add contact"}</DialogTitle>
          <DialogDescription>
            A primary contact needs an email, or must be explicitly marked as reachable through LinkedIn only.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name *" error={submitted ? errors.name : ""}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Cooper" />
          </Field>
          <Field label="Job title *" error={submitted ? errors.title : ""}>
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!roleTouched) setRole(inferRole(e.target.value));
              }}
              placeholder="Chief Marketing Officer"
            />
          </Field>
          <Field label="Role">
            <SelectMenu
              value={role}
              onChange={(v) => {
                setRole(v as ContactRole);
                setRoleTouched(true);
              }}
              options={CONTACT_ROLES.map((r) => ({ value: r, label: r }))}
            />
          </Field>
          <Field label="Department">
            <Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Marketing" />
          </Field>
          <Field label="Email" error={errors.email}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@company.com" />
          </Field>
          <Field label="Email status">
            <SelectMenu
              value={emailState}
              onChange={(v) => setEmailState(v as EmailVerificationState)}
              options={[
                { value: "verified", label: "Verified" },
                { value: "unverified", label: "Unverified" },
                { value: "unknown", label: "Unknown" },
              ]}
            />
          </Field>
          <Field label="LinkedIn URL">
            <Input
              value={linkedInUrl}
              onChange={(e) => setLinkedInUrl(e.target.value)}
              placeholder="https://www.linkedin.com/in/…"
            />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 0100" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[72px]" />
            </Field>
          </div>
          {!email.trim() && (
            <label className="flex cursor-pointer items-start gap-3 text-sm text-zinc-700 sm:col-span-2">
              <Switch
                checked={linkedinOnly}
                onCheckedChange={setLinkedinOnly}
                disabled={!linkedInUrl.trim()}
                aria-label="Reachable through LinkedIn only"
                className="mt-0.5"
              />
              <span>
                Reachable through LinkedIn only
                <span className="block text-xs text-zinc-500">
                  Required to use a contact without an email as primary. Needs a LinkedIn URL.
                </span>
              </span>
            </label>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{initial ? "Save changes" : "Add contact"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
