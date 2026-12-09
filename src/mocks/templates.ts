import type { EmailTemplate } from "@/types";

export const emailTemplates: EmailTemplate[] = [
  {
    id: "tpl_growth_gap",
    name: "Growth + Digital Gap",
    description: "For companies expanding with uneven online presence",
    subject: "Quick thought on {{company}}'s digital presence",
    body: `Hi {{firstName}},

I've been looking at {{company}} and noticed {{observation}}.

At SimpliCreative, we help {{industry}} businesses tighten their brand and marketing systems as they grow — without adding internal headcount.

{{valueProp}}

Would you be open to a short conversation next week?

Best,
{{sender}}`,
  },
  {
    id: "tpl_review_signal",
    name: "Reviews & Reputation",
    description: "When Google reviews or local presence show opportunity",
    subject: "Idea for {{company}} around local reputation",
    body: `Hi {{firstName}},

I came across {{company}} while researching {{industry}} brands in {{city}}. {{observation}}

We've helped similar teams turn review and local presence gaps into clearer brand storytelling and better inbound conversations.

{{cta}}

Happy to share a couple of examples if useful.

Best,
{{sender}}`,
  },
  {
    id: "tpl_hiring_signal",
    name: "Hiring / Expansion Signal",
    description: "For companies showing growth or hiring activity",
    subject: "Congrats on the momentum at {{company}}",
    body: `Hi {{firstName}},

{{observation}}

As teams scale, marketing and brand often become the bottleneck before headcount catches up. SimpliCreative partners with growth-stage {{industry}} companies to build clearer positioning and campaign systems.

{{valueProp}}

Open to a brief intro chat?

Best,
{{sender}}`,
  },
];
