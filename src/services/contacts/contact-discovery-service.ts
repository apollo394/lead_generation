import type { ContactCandidate, ContactRole, ContactSource, EmailVerificationState } from "@/types";
import { domainOf } from "@/services/discovery/discovery-service";
import { explainCandidate, icpJobTitles } from "@/services/contacts/contact-utils";
import { useIcpStore } from "@/store/icp-store";
import { useLeadStore } from "@/store/lead-store";

const FIRST = ["Alex", "Jordan", "Priya", "Marcus", "Elena", "Sofia", "Daniel", "Hannah", "Ravi", "Chloe", "Owen", "Maya"];
const LAST = ["Brooks", "Nguyen", "Patel", "Hughes", "Moreno", "Whitaker", "Lindqvist", "Okafor", "Bennett", "Reyes", "Khan", "Ellis"];

const TITLES: { title: string; role: ContactRole; department: string }[] = [
  { title: "Chief Executive Officer", role: "CEO", department: "Leadership" },
  { title: "Chief Operating Officer", role: "COO", department: "Operations" },
  { title: "Founder", role: "Founder", department: "Leadership" },
  { title: "Chief Marketing Officer", role: "CMO", department: "Marketing" },
  { title: "VP Marketing", role: "VP Marketing", department: "Marketing" },
  { title: "Head of Marketing", role: "Head of Marketing", department: "Marketing" },
  { title: "Operations Manager", role: "Other", department: "Operations" },
  { title: "Office Manager", role: "Other", department: "Administration" },
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Mock contact discovery. Returns 2-5 seeded candidates for a lead. It never selects a primary
 * contact and never contacts anyone: a human chooses the primary in the Qualified Leads panel.
 */
export const ContactDiscoveryService = {
  async find(leadId: string): Promise<ContactCandidate[]> {
    const lead = useLeadStore.getState().leads.find((l) => l.id === leadId);
    if (!lead) return [];
    const rand = mulberry32(hash(lead.id + lead.company.name));
    const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

    const domain =
      domainOf(lead.company.website) ||
      `${lead.company.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.example`;
    const icp = useIcpStore.getState().profiles.find((p) => p.id === useIcpStore.getState().activeIcpId);
    const icpTitles = icpJobTitles(icp);

    const count = 2 + Math.floor(rand() * 4); // 2..5
    const pool = [...TITLES].sort(() => rand() - 0.5).slice(0, count);
    const sources: ContactSource[] = ["apollo", "hunter"];
    const usedNames = new Set<string>();

    const candidates = pool.map((t, i): ContactCandidate => {
      let name = "";
      do {
        name = `${pick(FIRST)} ${pick(LAST)}`;
      } while (usedNames.has(name));
      usedNames.add(name);
      const [first, last] = name.toLowerCase().split(" ");
      const hasEmail = rand() < 0.8;
      const emailState: EmailVerificationState = !hasEmail
        ? "unknown"
        : rand() < 0.55
          ? "verified"
          : "unverified";
      const base: ContactCandidate = {
        id: `cc_${lead.id}_${i}_${hash(name).toString(36)}`,
        leadId: lead.id,
        name,
        title: t.title,
        role: t.role,
        department: t.department,
        email: hasEmail ? `${first}.${last}@${domain}` : undefined,
        emailState,
        linkedInUrl: rand() < 0.85 ? `https://www.linkedin.com/in/${first}-${last}` : undefined,
        source: pick(sources),
        confidence: Math.round(55 + rand() * 40),
        createdAt: new Date().toISOString(),
      };
      return { ...base, whyThisPerson: explainCandidate(base, icpTitles) };
    });

    await delay(900 + Math.floor(rand() * 600));
    return candidates;
  },
};
