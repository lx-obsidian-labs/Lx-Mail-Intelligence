import type { Contact, Insight, Message, Theme, Thread } from '../types'

export const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

const message = (
  id: string,
  threadId: string,
  from: string,
  hours: number,
  body: string[],
): Message => ({ id, threadId, from, timestamp: hoursAgo(hours), body })

export const contacts: Contact[] = [
  {
    id: 'c1',
    name: 'Maya Chen',
    email: 'maya.chen@northwind.studio',
    company: 'Northwind Studio',
    role: 'Brand Director',
    color: '#f97316',
    strength: 88,
    lastContact: hoursAgo(2),
    tags: ['Brand refresh', 'Priority'],
  },
  {
    id: 'c2',
    name: 'Tomás Silva',
    email: 'tomas.silva@atlasworks.co',
    company: 'Atlas Works',
    role: 'Procurement Lead',
    color: '#0ea5e9',
    strength: 72,
    lastContact: hoursAgo(9),
    tags: ['Tier comparison', 'Invoice'],
  },
  {
    id: 'c3',
    name: 'Priya Nair',
    email: 'priya.nair@sixthsense.retail',
    company: 'Sixth Sense Retail',
    role: 'Operations Director',
    color: '#8b5cf6',
    strength: 66,
    lastContact: hoursAgo(5),
    tags: ['Rollout', 'Estimate'],
  },
  {
    id: 'c4',
    name: 'Daniel Okafor',
    email: 'daniel.okafor@vertexlogistics.com',
    company: 'Vertex Logistics',
    role: 'Head of Logistics',
    color: '#10b981',
    strength: 74,
    lastContact: hoursAgo(19),
    tags: ['Renewal', 'Budget'],
  },
  {
    id: 'c5',
    name: 'Sofia Reyes',
    email: 'sofia.reyes@brightline.media',
    company: 'Brightline Media',
    role: 'Partnership Lead',
    color: '#ec4899',
    strength: 91,
    lastContact: hoursAgo(4),
    tags: ['Expansion', 'Partner'],
  },
  {
    id: 'c6',
    name: 'James Whitfield',
    email: 'james.whitfield@ardengroup.legal',
    company: 'Arden Group',
    role: 'General Counsel',
    color: '#ef4444',
    strength: 63,
    lastContact: hoursAgo(7),
    tags: ['Contract', 'Legal'],
  },
  {
    id: 'c7',
    name: 'Elena Rossi',
    email: 'elena.rossi@cobalthealth.io',
    company: 'Cobalt Health',
    role: 'Product Manager',
    color: '#14b8a6',
    strength: 58,
    lastContact: hoursAgo(26),
    tags: ['Onboarding', 'New'],
  },
]

export const threads: Thread[] = [
  {
    id: 't1',
    subject: 'Quotation — Q1 brand refresh',
    participants: ['c1'],
    unread: true,
    starred: true,
    needsReply: true,
    updatedAt: hoursAgo(2),
    snippet: 'Maya asked for two extra workshops and is ready to approve this week.',
    tags: ['quotation', 'brand'],
    messages: [
      message('m1', 't1', 'c1', 6, [
        'Hi Alex — the leadership team loved the direction. We would like to add two extra workshops to the programme before we sign off.',
        'If you can send the revised quotation by Thursday, I can get approval before the end of the week.',
      ]),
      message('m2', 't1', 'me', 4, [
        'That is great to hear, Maya. I will update the scope with the two workshops and share the revised numbers tomorrow.',
      ]),
      message('m3', 't1', 'c1', 2, [
        'Perfect. The board meeting is Thursday morning, so anything before that works.',
      ]),
    ],
  },
  {
    id: 't2',
    subject: 'Vertex Logistics — annual renewal',
    participants: ['c4'],
    unread: false,
    starred: false,
    needsReply: true,
    updatedAt: hoursAgo(19),
    snippet: 'Daniel expects budget approval in March and wants the added seat tier.',
    tags: ['renewal', 'budget'],
    messages: [
      message('m4', 't2', 'c4', 30, [
        'We are planning the 2027 budget now. Can you put together a renewal proposal that includes the additional seat tier we discussed?',
      ]),
      message('m5', 't2', 'me', 24, [
        'Absolutely. I will include the added seats and the volume pricing for the full logistics team.',
      ]),
      message('m6', 't2', 'c4', 19, [
        'Thanks. Budget approval lands in March, so having the numbers before then keeps us on track.',
      ]),
    ],
  },
  {
    id: 't3',
    subject: 'Brightline Media partnership expansion',
    participants: ['c5'],
    unread: false,
    starred: true,
    needsReply: false,
    updatedAt: hoursAgo(4),
    snippet: 'Sofia wants to extend the co-marketing programme into two new regions.',
    tags: ['partnership', 'expansion'],
    messages: [
      message('m7', 't3', 'c5', 8, [
        'The first two months of the co-marketing programme outperformed our targets. We would like to extend it into the Nordics and Iberia.',
      ]),
      message('m8', 't3', 'me', 6, [
        'That is excellent news. I will sketch a scope for both regions and share it for review.',
      ]),
      message('m9', 't3', 'c5', 4, [
        'Looking forward to it. The team is ready whenever you are.',
      ]),
    ],
  },
  {
    id: 't4',
    subject: 'Contract review — Arden Group',
    participants: ['c6'],
    unread: true,
    starred: false,
    needsReply: true,
    updatedAt: hoursAgo(7),
    snippet: 'James flagged the liability language in section 7 twice.',
    tags: ['contract', 'legal'],
    messages: [
      message('m10', 't4', 'c6', 28, [
        'I have reviewed the agreement. Section 7 still exposes us to uncapped liability, which our board will not accept.',
      ]),
      message('m11', 't4', 'me', 20, [
        'Understood. I will raise it with our legal team and come back with revised language.',
      ]),
      message('m12', 't4', 'c6', 7, [
        'Thank you. To be clear: we cannot sign until that clause is resolved. This is the only thing blocking us.',
      ]),
    ],
  },
  {
    id: 't5',
    subject: 'Invoice 2048 — overdue balance',
    participants: ['c2'],
    unread: false,
    starred: false,
    needsReply: false,
    updatedAt: hoursAgo(30),
    snippet: 'Invoice 2048 is nine days overdue with no confirmed payment date.',
    tags: ['invoice', 'finance'],
    messages: [
      message('m13', 't5', 'me', 60, [
        'Hi Tomás — a reminder that invoice 2048 is now nine days overdue. Could you confirm when payment is scheduled?',
      ]),
      message('m14', 't5', 'c2', 30, [
        'Our finance team is reviewing it. I do not have a confirmed date yet, but I will chase them today.',
      ]),
    ],
  },
  {
    id: 't6',
    subject: 'Six-site rollout estimate',
    participants: ['c3'],
    unread: true,
    starred: false,
    needsReply: true,
    updatedAt: hoursAgo(5),
    snippet: 'Priya asked for a six-site estimate before the regional board meeting.',
    tags: ['estimate', 'rollout'],
    messages: [
      message('m15', 't6', 'c3', 9, [
        'We would like to roll out to six sites this quarter. Can you send a consolidated estimate?',
      ]),
      message('m16', 't6', 'c3', 5, [
        'Just flagging that the regional board meets on Thursday, so the numbers would be very helpful before then.',
      ]),
    ],
  },
  {
    id: 't7',
    subject: 'Cobalt Health onboarding kickoff',
    participants: ['c7'],
    unread: false,
    starred: false,
    needsReply: false,
    updatedAt: hoursAgo(26),
    snippet: 'Elena confirmed the kickoff for next Tuesday and shared the team list.',
    tags: ['onboarding'],
    messages: [
      message('m17', 't7', 'c7', 34, [
        'Quick update — the kickoff is confirmed for next Tuesday at 10:00. I have attached the participant list.',
      ]),
      message('m18', 't7', 'me', 28, [
        'Great, thank you. I will send an agenda before the session.',
      ]),
    ],
  },
  {
    id: 't8',
    subject: 'Tier comparison for Atlas Works',
    participants: ['c2'],
    unread: false,
    starred: false,
    needsReply: true,
    updatedAt: hoursAgo(9),
    snippet: 'Tomás is waiting on a tier comparison before he can recommend the upgrade.',
    tags: ['tier', 'quotation'],
    messages: [
      message('m19', 't8', 'c2', 12, [
        'Before I recommend the upgrade internally, could you send a clear comparison of the two tiers?',
      ]),
      message('m20', 't8', 'c2', 9, [
        'Ideally side by side on seats, support and reporting. That is what the committee will ask about.',
      ]),
    ],
  },
]

export const insights: Insight[] = [
  {
    id: 'i1',
    kind: 'opportunity',
    title: 'Q1 brand refresh ready to approve',
    detail:
      'Maya Chen asked for two extra workshops and is ready to approve before the end of the week.',
    threadId: 't1',
    confidence: 92,
    createdAt: hoursAgo(1),
    suggestedAction: 'Send revised quotation',
    status: 'open',
  },
  {
    id: 'i2',
    kind: 'risk',
    title: 'Liability clause is blocking Arden contract',
    detail:
      'James Whitfield flagged section 7 liability language twice. Legal review is the last step before signature.',
    threadId: 't4',
    confidence: 88,
    createdAt: hoursAgo(3),
    suggestedAction: 'Escalate to legal',
    status: 'open',
  },
  {
    id: 'i3',
    kind: 'risk',
    title: 'Invoice 2048 is nine days overdue',
    detail:
      'Atlas Works has not confirmed a payment date. The balance is still outstanding with finance.',
    threadId: 't5',
    confidence: 81,
    createdAt: hoursAgo(8),
    suggestedAction: 'Chase finance',
    status: 'open',
  },
  {
    id: 'i4',
    kind: 'followup',
    title: 'Six-site estimate is waiting on you',
    detail:
      'Priya Nair needs the consolidated estimate before the regional board meeting on Thursday.',
    threadId: 't6',
    confidence: 76,
    createdAt: hoursAgo(4),
    suggestedAction: 'Send six-site estimate',
    status: 'open',
  },
  {
    id: 'i5',
    kind: 'followup',
    title: 'Tier comparison for Atlas Works',
    detail:
      'Tomás Silva is holding the upgrade decision until he sees a side-by-side tier comparison.',
    threadId: 't8',
    confidence: 70,
    createdAt: hoursAgo(6),
    suggestedAction: 'Share tier comparison',
    status: 'open',
  },
  {
    id: 'i6',
    kind: 'opportunity',
    title: 'Vertex renewal budget lands in March',
    detail:
      'Daniel Okafor expects budget approval in March and asked for a proposal with the added seat tier.',
    threadId: 't2',
    confidence: 84,
    createdAt: hoursAgo(10),
    suggestedAction: 'Draft renewal proposal',
    status: 'open',
  },
  {
    id: 'i7',
    kind: 'opportunity',
    title: 'Brightline expansion into two regions',
    detail:
      'Sofia Reyes wants to extend the co-marketing programme into the Nordics and Iberia. Relationship strength is 91%.',
    threadId: 't3',
    confidence: 79,
    createdAt: hoursAgo(2),
    suggestedAction: 'Propose expansion scope',
    status: 'open',
  },
  {
    id: 'i8',
    kind: 'followup',
    title: 'Cobalt Health kickoff next Tuesday',
    detail: 'Elena Rossi confirmed the kickoff and shared the participant list.',
    threadId: 't7',
    confidence: 68,
    createdAt: hoursAgo(20),
    suggestedAction: 'Prepare kickoff agenda',
    status: 'acted',
  },
]

export const themes: Theme[] = [
  {
    id: 'th1',
    name: 'Brand & design',
    description: 'Refresh work, workshops and creative direction across active accounts.',
    threadCount: 12,
    trend: 'up',
    keywords: ['brand', 'refresh', 'design', 'workshop'],
  },
  {
    id: 'th2',
    name: 'Contracts & legal',
    description: 'Signature blockers, liability language and legal review cycles.',
    threadCount: 6,
    trend: 'flat',
    keywords: ['contract', 'liability', 'legal', 'signature'],
  },
  {
    id: 'th3',
    name: 'Renewals & budget',
    description: 'Annual renewals, seat tiers and budget timing from finance teams.',
    threadCount: 9,
    trend: 'up',
    keywords: ['renewal', 'license', 'seat', 'budget'],
  },
  {
    id: 'th4',
    name: 'Invoicing & payment',
    description: 'Outstanding invoices, payment dates and finance follow-ups.',
    threadCount: 5,
    trend: 'down',
    keywords: ['invoice', 'payment', 'overdue', 'finance'],
  },
  {
    id: 'th5',
    name: 'Rollouts & estimates',
    description: 'Multi-site rollouts and consolidated estimates before board meetings.',
    threadCount: 7,
    trend: 'up',
    keywords: ['rollout', 'site', 'estimate'],
  },
]
