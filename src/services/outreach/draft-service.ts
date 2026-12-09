import { emailTemplates } from "@/mocks/templates";
import type { EmailDraft, Lead } from "@/types";

function getDraftContext(lead: Lead) {
  const observation =
    lead.intelligence.insights.find((i) => i.category === "marketing_opportunity")?.summary ||
    lead.company.description;
  const starter = lead.intelligence.conversationStarters[0];
  const valueProp =
    "We help growth-stage teams tighten brand positioning and marketing systems without adding internal headcount.";
  const cta = "Would you be open to a short conversation next week?";
  const openingLine = `I've been looking at ${lead.company.name} and noticed an opportunity around digital presence and growth storytelling.`;

  return { observation, starter, valueProp, cta, openingLine };
}

export function buildSuggestedDraft(
  lead: Lead,
  templateId = "tpl_growth_gap"
): Omit<EmailDraft, "id" | "updatedAt"> {
  const template = emailTemplates.find((t) => t.id === templateId) || emailTemplates[0];
  const { observation, valueProp, cta, openingLine } = getDraftContext(lead);

  const replace = (text: string) =>
    text
      .replaceAll("{{company}}", lead.company.name)
      .replaceAll("{{firstName}}", lead.contact.firstName)
      .replaceAll("{{industry}}", lead.company.industry.toLowerCase())
      .replaceAll("{{city}}", lead.company.location.city)
      .replaceAll("{{observation}}", observation)
      .replaceAll("{{valueProp}}", valueProp)
      .replaceAll("{{cta}}", cta)
      .replaceAll("{{sender}}", "Alex Rivera");

  return {
    leadId: lead.id,
    recipient: lead.contact.email || lead.contact.fullName,
    subject: replace(template.subject),
    body: replace(template.body),
    openingLine,
    valueProposition: valueProp,
    callToAction: cta,
    templateId: template.id,
  };
}

/**
 * Keeps the same lead context (company, observation, value prop, CTA)
 * but restructures tone and layout — mock AI regenerate for the POC.
 */
export function regenerateDraftWithAi(
  lead: Lead,
  current: { subject: string; body: string; templateId?: string },
  variantIndex = 0
): { subject: string; body: string } {
  const { observation, starter, valueProp, cta } = getDraftContext(lead);
  const firstName = lead.contact.firstName;
  const company = lead.company.name;
  const industry = lead.company.industry.toLowerCase();

  const variants: { subject: string; body: string }[] = [
    {
      subject: `A sharper angle on ${company}'s growth story`,
      body: `Hi ${firstName},

Quick note — I revisited ${company} with a tighter lens.

What stood out: ${observation}

${valueProp}

${starter ? `One question worth exploring: ${starter}` : cta}

If useful, I can share a short outline of how similar ${industry} teams approached this.

Best,
Alex Rivera`,
    },
    {
      subject: `${company} — clearer structure for the same opportunity`,
      body: `Hi ${firstName},

I wanted to rewrite the earlier note with a cleaner structure — same context, tighter ask.

1. Observation
${observation}

2. Why it matters now
As ${company} continues to grow, brand and demand systems often lag the operational reality.

3. How we can help
${valueProp}

4. Suggested next step
${cta}

Happy to keep this brief and practical.

Best,
Alex Rivera`,
    },
    {
      subject: `Refined note for ${firstName} at ${company}`,
      body: `Hi ${firstName},

Same insight as before, just more concise:

• ${observation}
• ${valueProp}
• ${cta}

${starter ? `Optional thread to open with: ${starter}` : "No pressure either way — happy to send a one-pager if that is easier."}

Best,
Alex Rivera`,
    },
  ];

  // Prefer a different variant than the current body when possible
  const start = Math.abs(variantIndex) % variants.length;
  for (let i = 0; i < variants.length; i++) {
    const next = variants[(start + i) % variants.length];
    if (next.body.trim() !== current.body.trim()) return next;
  }
  return variants[start];
}

export { emailTemplates };
