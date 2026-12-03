import type { ChatMessage, Insight, Thread } from '../types'

const linked = (text: string, threadRefs: string[]): Omit<ChatMessage, 'id' | 'role'> => ({ text, threadRefs })

export const answerQuestion = (query: string, threads: Thread[], insights: Insight[]) => {
  const q = query.toLowerCase()
  const open = insights.filter((insight) => insight.status === 'open')
  const waiting = threads.filter((thread) => thread.needsReply)

  if (/quot|pric|proposal|estimate|cost|revenue/.test(q)) {
    return linked(
      'Three conversations involve pricing right now. The most urgent is "Quotation — Q1 brand refresh" with Maya Chen — she asked for two extra workshops and is ready to approve before the end of the week. Tomás Silva is also waiting on a tier comparison, and Priya Nair asked for a six-site estimate.',
      ['t1', 't8', 't6'],
    )
  }

  if (/risk|block|legal|overdue|unpaid|problem/.test(q)) {
    return linked(
      'Two risks need attention. James Whitfield flagged the liability language in section 7 twice, which is blocking signature. Invoice 2048 with Atlas Works is nine days overdue with no confirmed payment date. I would escalate the contract to legal and follow up with finance.',
      ['t4', 't5'],
    )
  }

  if (/follow|wait|reply|respond|miss|attention|next/.test(q)) {
    return linked(
      `${waiting.length} conversations are waiting on a reply. The newest is the Q1 brand refresh quotation with Maya Chen, followed by the six-site rollout enquiry from Priya Nair. Each one has a suggested next step in Intelligence.`,
      waiting.slice(0, 4).map((thread) => thread.id),
    )
  }

  if (/renew|license|seat|budget/.test(q)) {
    return linked(
      'Vertex Logistics is the renewal to watch. Daniel Okafor expects budget approval in March and asked for a proposal with the additional seat tier. The relationship is active, with 74% strength and last contact 19 hours ago.',
      ['t2'],
    )
  }

  if (/relationship|contact|client|customer|maya|sofia|daniel|james|priya/.test(q)) {
    return linked(
      'Your strongest relationship is Sofia Reyes at Brightline Media, at 91% strength. Maya Chen is the most active right now with an open quotation. James Whitfield needs escalation on the contract. Open Relationships to see the full history and themes for each person.',
      ['t3', 't1', 't4'],
    )
  }

  if (/sales|happen|summary|overview|today|week/.test(q)) {
    return linked(
      `Here is the sales picture: ${open.filter((insight) => insight.kind === 'opportunity').length} open opportunities, ${open.filter((insight) => insight.kind === 'followup').length} follow-ups and ${open.filter((insight) => insight.kind === 'risk').length} risks. The clearest opportunity is the Q1 brand refresh quotation; the biggest risk is the contract clause with Arden Group.`,
      open.slice(0, 3).map((insight) => insight.threadId),
    )
  }

  return linked(
    `I can only answer from your connected inbox. Right now I see ${open.length} open signals and ${waiting.length} threads waiting on a reply. Try asking about quotations, risks, follow-ups, renewals or a specific person.`,
    open.slice(0, 2).map((insight) => insight.threadId),
  )
}
