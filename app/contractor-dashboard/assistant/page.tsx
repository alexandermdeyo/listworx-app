'use client';

import AssistantChat from '@/components/assistant/AssistantChat';

const STARTERS = [
  { label: 'Draft an email', prompt: 'Help me write an email to a customer. Here is the situation: ' },
  { label: 'Reply to a customer text', prompt: 'A customer texted me this. Help me write a short, professional reply:\n\n' },
  { label: 'Write a social caption', prompt: 'Write a Facebook and Instagram caption for a job I just finished. The job was: ' },
  { label: 'Respond to a review', prompt: 'Help me respond to this review on Google:\n\n' },
  { label: 'What does an employee really cost me?', prompt: 'Walk me through what one employee really costs me per billable hour. My numbers: wage $__ an hour, ' },
  { label: 'Price a job', prompt: 'Help me check my price on a job. Here are the details: ' },
];

export default function MiaPage() {
  return (
    <AssistantChat
      endpoint="/api/contractor/assistant"
      starters={STARTERS}
      backHref="/contractor-dashboard"
      backLabel="Dashboard"
      intro="MIA drafts emails, texts, captions and review replies, and answers business questions from the Contractor Business Playbook. She never sends or posts anything. You review and send."
      footnote="For legal, tax or licensing questions MIA gives general information only. Confirm with your own attorney, accountant or licensing board. Don't paste Social Security numbers or bank details."
      introKey="lw-mia-intro-contractor"
      introText="I'm MIA, your My IronClad Assistant. I can draft emails, build posts from your job photos, and answer questions about running your business. Everything I write waits for your approval before it goes anywhere."
      signedOutText="Sign in with your contractor account and finish your application to use MIA."
    />
  );
}
