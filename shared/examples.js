export const examples = [
  {
    label: 'E-commerce support',
    input: { businessName: 'Relay AI', offering: 'We help e-commerce teams automate repetitive order-status and returns questions with an AI support assistant, with human escalation for complex requests.', company: 'Northstar Goods', contactName: 'Alex', role: 'Head of Customer Experience', industry: 'E-commerce', context: 'A small online retailer with five support agents. The team handles repetitive order-status questions and returns requests. They want to keep people available for complex issues. Budget and purchase timeline are unknown.', tone: 'Professional', goal: 'Book a discovery call' },
    result: {
      score: 78, summary: 'The stated support workload fits Relay AI’s offering. This is an illustrative assessment; budget, buying authority and integration needs remain unknown.',
      reasons: ['Repetitive order-status and returns questions align with the supplied automation offering.', 'Human escalation fits the team’s goal of keeping agents available for complex issues.', 'A five-person support team is a concrete starting point for scoping a pilot.'],
      missingInformation: ['Which helpdesk and commerce systems does the team use?', 'What is the monthly ticket volume and budget?', 'Who approves a pilot, and what is the expected timeline?'],
      email: { subject: 'A question about support at Northstar Goods', body: 'Hi Alex,\n\nYour team’s focus on keeping people available for complex issues stood out in the context shared with us. Relay AI helps e-commerce teams handle repetitive order-status and returns questions, with human escalation when needed.\n\nWould a short discovery call help us explore whether this could fit Northstar Goods’ support workflow?\n\nBest,\nThe Relay AI team' },
      followUps: [
        { subject: 'Exploring a focused support pilot', body: 'Hi Alex,\n\nOne way to explore fit would be to start with a single type of repetitive support question, such as order status. We would first need to understand your existing tools and escalation process.\n\nWould you be open to a brief conversation about that workflow?\n\nBest,\nThe Relay AI team' },
        { subject: 'Is support automation a current priority?', body: 'Hi Alex,\n\nIs automating repetitive support questions a priority for Northstar Goods right now? If it is, we would be happy to discuss where Relay AI might fit. If the timing is not right, no problem at all.\n\nBest,\nThe Relay AI team' },
      ],
    },
  },
  {
    label: 'Agency reporting',
    input: { businessName: 'ClearReport', offering: 'We build automated marketing reporting workflows that combine campaign exports into a recurring client report, with a human review step before delivery.', company: 'Brightline Studio', contactName: 'Sam', role: 'Agency Operations Lead', industry: 'Marketing agency', context: 'The agency prepares weekly reports for eight clients using spreadsheet exports. The operations lead wants to reduce repetitive formatting. Their campaign tools, budget and timeline have not been shared.', tone: 'Friendly', goal: 'Offer a product demo' },
  },
  {
    label: 'B2B onboarding',
    input: { businessName: 'WelcomeFlow', offering: 'We help B2B software teams turn their existing onboarding documentation into an AI assistant that answers setup questions and escalates uncertain answers to a person.', company: 'Fieldnote Systems', contactName: '', role: 'Customer Success Lead', industry: 'B2B software', context: 'The customer success team repeats setup guidance during onboarding. They already have written documentation. It is not known how often the documentation changes or whether it can be shared with an AI provider.', tone: 'Direct', goal: 'Start a conversation' },
  },
];
