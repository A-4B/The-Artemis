'use client';

import { Button } from '@/components/ui';

/**
 * "Export to PDF" (spec §2F) is done with the browser's own print-to-PDF.
 * Adding a server-side PDF engine would mean shipping a whole rendering stack
 * for one page, so instead the report page is styled for print and the user
 * saves it as a PDF from the print dialog. Documented in the README.
 */
export function PrintButton({ label = 'Save as PDF' }: { label?: string }) {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
