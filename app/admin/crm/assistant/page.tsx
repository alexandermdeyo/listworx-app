'use client';

import AssistantChat from '@/components/assistant/AssistantChat';

const STARTERS = [
  { label: 'Recruit a contractor', prompt: 'Write a short outreach email to a [trade] contractor in [county] inviting him to join the ListWorx network. ' },
  { label: 'Follow up: signed up, no application', prompt: 'Write a friendly follow-up email to a contractor who created a ListWorx login but never finished his application. His name is ' },
  { label: 'Realtor or brokerage outreach', prompt: 'Write an email introducing ListWorx to a realtor at ' },
  { label: 'Supplier partner pitch', prompt: 'Write a pitch to a supplier about becoming a ListWorx partner. The supplier is ' },
  { label: 'How are we doing?', prompt: 'Give me a quick rundown: pending applications, contractors who signed up but never applied, open job requests, and referrals sent this week.' },
  { label: 'ListWorx social post', prompt: 'Write a Facebook and Instagram post for ListWorx about ' },
  { label: 'Reply to an inquiry', prompt: 'Help me reply to this message someone sent ListWorx:\n\n' },
];

export default function AdminAssistantPage() {
  return (
    <AssistantChat
      endpoint="/api/admin/assistant"
      starters={STARTERS}
      backHref="/admin/crm"
      backLabel="Admin CRM"
      subtitle="My IronClad Assistant · Admin"
      intro="MIA drafts recruiting and partner outreach, follow-ups, ListWorx posts and replies, and answers business questions from the Playbook. She can look up live ListWorx data (read only). She never sends, posts or changes anything."
      footnote="MIA won't make up member counts, results or prices: it leaves a blank for you to fill. For legal or tax questions she gives general information only."
      signedOutText="Admin sign-in required."
    />
  );
}
