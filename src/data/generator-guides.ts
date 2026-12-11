/**
 * Formula and worked-example copy for the four document generators.
 *
 * Kept out of the island bundles and rendered by GeneratorPageLayout from the
 * page path. The numbers match the prefilled examples in data/generators, so
 * the explanation and the live preview cannot disagree.
 */
export interface GeneratorGuide {
  formula: readonly string[];
  workedExample: string;
}

export const GENERATOR_GUIDES: Readonly<Record<string, GeneratorGuide>> = {
  '/generators/invoice-generator/': {
    formula: [
      'Line total = quantity × unit price, after that line’s discount.',
      'Subtotal = the sum of all line totals.',
      'Tax = taxable subtotal × the rate for the chosen market.',
      'Total = subtotal + tax. The document prints net, tax and total separately so the buyer can reconcile them.',
    ],
    workedExample:
      'The prefilled invoice bills £1,200 for brand identity and 7.5 hours at £95.50 for a design system. That is £1,916.25 net; VAT at 20% is £383.25, making the total £2,299.50. Change any quantity or rate and the preview recalculates all three figures.',
  },
  '/generators/quote-generator/': {
    formula: [
      'Line total = quantity × unit price, then any line discount.',
      'Quoted total = sum of line totals + tax at the rate shown on the quote.',
      'The expiry date is the issue date plus the validity period you choose; it does not change the arithmetic.',
    ],
    workedExample:
      'The prefilled quote prices discovery at £1,800 and 12 hours of design-system work at £95.50, adds 20% VAT, and expires 30 days after issue. The expiry is a separate promise from the price: it stops an old quote being accepted after your costs have moved.',
  },
  '/generators/receipt-generator/': {
    formula: [
      'Net = sum of the line totals actually paid.',
      'Tax = net × the rate recorded on the original invoice.',
      'Amount received = net + tax − any balance you choose to leave outstanding.',
    ],
    workedExample:
      'The prefilled receipt records £1,200 of brand identity and two hours at £95.50, so the net is £1,391. VAT at 20% is £278.20. The amount received is £1,669.20 with no balance outstanding.',
  },
  '/generators/payment-reminder-generator/': {
    formula: [
      'Days overdue = today − the invoice due date. A reminder before the due date is a nudge, not a chase.',
      'Choose the tone from that gap: neutral first, firmer only after an agreed follow-up window has passed.',
      'The message always names the invoice number, the amount and the new date, so the client can act without asking.',
    ],
    workedExample:
      'The prefilled reminder names INV-0042, refers to the agreed due date and keeps a neutral tone. Edit the date, amount and tone for the real invoice; the document updates as you type and never sends anything itself.',
  },
};

export function generatorGuideFor(path: string): GeneratorGuide | undefined {
  return GENERATOR_GUIDES[path];
}
