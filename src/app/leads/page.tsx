import { redirect } from "next/navigation";

/** The old discovery screen was split into Dashboard (/dashboard) and ICP Builder (/icp). */
export default function LegacyLeadsPage() {
  redirect("/dashboard");
}
