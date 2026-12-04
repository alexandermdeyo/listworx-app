'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { buildWebsiteBadgeSnippet, canShowWebsiteBadge, WEBSITE_BADGE_ALT } from '@/lib/website-badge';
import { CircleCheck as CheckCircle2, Copy } from 'lucide-react';

interface WebsiteBadgeProps {
  contractorId: string;
  partnerStatus?: string | null;
}

export default function WebsiteBadge({ contractorId, partnerStatus }: WebsiteBadgeProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  if (!contractorId || !canShowWebsiteBadge(partnerStatus)) return null;

  const snippet = buildWebsiteBadgeSnippet(contractorId);

  async function handleCopy() {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_e) {
      setCopyError(true);
    }
  }

  return (
    <div id="website-badge" className="scroll-mt-24 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-base font-bold text-gray-900">Website Badge</h3>
      <div className="flex flex-col items-center gap-4">
        <img
          src="/brand/badge-kit/ironclad-standards-240.png"
          alt={WEBSITE_BADGE_ALT}
          className="h-24 w-24 object-contain"
        />

        <textarea
          readOnly
          value={snippet}
          rows={5}
          aria-label="Website badge HTML snippet"
          onFocus={(event) => event.currentTarget.select()}
          className="w-full resize-none rounded-md border border-gray-300 bg-gray-50 p-2 font-mono text-xs text-gray-700"
        />

        <Button
          onClick={handleCopy}
          variant="outline"
          size="sm"
          className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          {copied ? (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="mr-2 h-4 w-4" />
              Copy snippet
            </>
          )}
        </Button>

        {copyError && (
          <p className="text-center text-xs text-red-600">
            Couldn&apos;t copy automatically. Click the box, select all, and copy it.
          </p>
        )}

        <p className="text-center text-xs text-gray-500">
          Add this badge to your website. It links to your ListWorx profile, where homeowners can see your verified status and send you a job request.
        </p>
      </div>
    </div>
  );
}
