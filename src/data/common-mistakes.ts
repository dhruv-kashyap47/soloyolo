/**
 * Page-specific mistakes readers actually make with these tools.
 *
 * Keyed by canonical path so the shared tool layouts can render one section
 * below every calculator, generator and country guide without duplicating copy
 * in twenty-seven page files. The entries are deliberately concrete: a fresh
 * list of generic "tips" would be commodity content and would not help anyone.
 */
export const COMMON_MISTAKES: Readonly<Record<string, readonly string[]>> = {
  '/calculators/hourly-rate-calculator/': [
    'Dividing by the hours in your calendar instead of the hours you can actually bill. Sales, admin and sick days are not billable capacity.',
    'Treating a one-off expensive month as your annual cost base. Use a full year so seasonal software and insurance are represented.',
    'Forgetting that a rate is a floor, not a quote. A fixed-price project with rework risk needs more than the break-even number.',
  ],
  '/calculators/freelance-rate-calculator/': [
    'Counting every working hour as invoiceable. The unbillable share is the point of this tool, so do not set it to zero to make the rate look smaller.',
    'Adding a buffer on top of costs you have already marked up. Pick one method for covering risk, not two.',
    'Using gross revenue as take-home pay. Tax and benefits are part of the income target, not an afterthought.',
  ],
  '/calculators/project-profit-calculator/': [
    'Leaving your own time out of the cost. If you would not work for nothing on someone else’s project, do not price your own as free.',
    'Ignoring direct costs that arrive mid-project, such as subcontractor invoices or paid APIs; they belong in the same column as software.',
    'Confusing a large invoice with a profitable project. Read the margin, not the revenue.',
  ],
  '/calculators/payment-processing-fee-calculator/': [
    'Assuming the listed card percentage is the whole fee. A fixed per-transaction charge matters most on small invoices.',
    'Comparing a monthly plan with a per-transaction plan at only one ticket size. The break-even depends on your average invoice.',
    'Adding the fee to the invoice after you quote it. Decide who absorbs it before you agree a price.',
  ],
  '/calculators/vat-gst-sales-tax-calculator/': [
    'Applying the same tax name and rate in every country. The label, registration threshold and invoice fields differ.',
    'Adding tax to a price that was already quoted tax-inclusive. This doubles part of the amount and produces the wrong total.',
    'Treating the calculator as registration advice. It applies the rate you chose; it cannot decide whether you must register.',
  ],
  '/calculators/retainer-pricing-calculator/': [
    'Pricing the retainer from the hourly rate you charge ad hoc. A committed block of hours is a different product with different risk.',
    'Forgetting the discount when you calculate profit. A promised discount has to be applied before the margin is checked.',
    'Treating unused hours as free revenue. If they roll over, they are a liability, not profit.',
  ],
  '/calculators/break-even-calculator/': [
    'Using a contribution margin that still includes fixed costs. Only costs that change with the unit belong in the margin.',
    'Assuming the break-even volume is a sales forecast. It is the volume at which profit is zero, nothing more.',
    'Rounding the unit count down before you act. Partial units still need to be sold, so round up.',
  ],
  '/calculators/markup-vs-margin-calculator/': [
    'Quoting a 30% margin by adding 30% to cost. That is a 23% margin, not 30%.',
    'Mixing the two words in a contract. "Margin" and "markup" describe different bases, so name the one you meant.',
    'Checking markup against revenue instead of cost. The denominator changes the answer.',
  ],
  '/generators/invoice-generator/': [
    'Leaving the invoice number blank or reusing one. Keep a consistent sequence so both you and the client can find the document later.',
    'Omitting your registration number where the buyer needs it for a tax invoice. Check the destination country guide before sending.',
    'Saving only a screenshot. Use the browser print dialogue to produce a PDF so the text stays selectable and searchable.',
  ],
  '/generators/quote-generator/': [
    'Sending a quote with no expiry date. An open-ended price can be accepted months later, after your costs have moved.',
    'Describing the deliverable so broadly that "done" is disputed later. Name the files, revisions and handover in the line items.',
    'Forgetting to state whether the price includes tax. The invoice that follows must match what the quote promised.',
  ],
  '/generators/receipt-generator/': [
    'Recording the gross amount when only part was paid. A receipt should state what was actually received and what balance remains.',
    'Leaving out the payment method and date. Both matter when you reconcile the transaction later.',
    'Treating a receipt as a tax invoice. Some jurisdictions require extra fields on an invoice; the country guides list them.',
  ],
  '/generators/payment-reminder-generator/': [
    'Chasing before the agreed due date. A reminder sent too early reads as an error, not a prompt.',
    'Using a vague subject line. Put the invoice number in the message so the client can find it without asking.',
    'Escalating the tone in the first message. Start neutral; save firmer wording for a later follow-up.',
  ],
  '/us/invoice-generator/': [
    'Assuming a federal tax ID belongs on every invoice. Requirement depends on the transaction and the buyer.',
    'Leaving out the state and local tax details when they apply to the sale.',
    'Calling a document a tax invoice without checking what the buyer’s state requires.',
  ],
  '/uk/invoice-generator/': [
    'Omitting your VAT registration number once you are registered. It is a required field on a VAT invoice.',
    'Using "VAT" on a document when the sale is outside the scope or exempt. The wording has to match the supply.',
    'Forgetting the VAT registration number of a business buyer when the reverse charge applies.',
  ],
  '/uk/vat-invoice-generator/': [
    'Charging VAT before you are registered, or failing to charge it once you are.',
    'Showing a total that does not match the net plus VAT line. The arithmetic is checked as closely as the wording.',
    'Treating the reduced rate as the default. Most services use the standard rate; check before you issue the invoice.',
  ],
  '/ca/invoice-generator/': [
    'Mixing GST and PST in one line without showing the split. Buyers need to see what each tax is.',
    'Using the federal number where a provincial registration number is expected.',
    'Assuming every province applies the same combined rate. The place of supply decides it.',
  ],
  '/ca/gst-hst-invoice-generator/': [
    'Applying HST in a province that uses GST and PST separately.',
    'Leaving the tax registration number off a document that the buyer needs for input tax credits.',
    'Copying an old rate without checking the current one. Tax rates change, and the source links are on this page.',
  ],
  '/au/invoice-generator/': [
    'Leaving the ABN off a tax invoice. A business buyer needs it to claim a credit.',
    'Calling a receipt a tax invoice when the required tax invoice fields are missing.',
    'Assuming GST applies to every sale. GST-free and input-taxed supplies need different wording.',
  ],
  '/au/tax-invoice-generator/': [
    'Showing GST as included when the quoted price was exclusive, or the other way round.',
    'Omitting the total amount of GST when the invoice is over the threshold that requires it.',
    'Using last year’s rate without checking the official source linked below.',
  ],
  '/de/invoice-generator/': [
    'Omitting the VAT identification number or the tax number when the document requires it.',
    'Writing the address in a format the recipient cannot use for their own records.',
    'Assuming the reverse-charge note is optional in cross-border cases.',
  ],
  '/de/vat-invoice-generator/': [
    'Mixing the 19% and 7% rates without identifying which supply each line belongs to.',
    'Treating an EU business-to-business supply like a domestic one. The reverse charge changes who accounts for the tax.',
    'Assuming an invoice from a small business is exempt from the usual fields. The small-business rule has its own conditions.',
  ],
  '/ch/invoice-generator/': [
    'Using an EU VAT number in place of the Swiss MWST number.',
    'Forgetting to state the currency clearly when a client could assume euros.',
    'Omitting the tax rate or amount where the invoice must show it.',
  ],
  '/ch/vat-invoice-generator/': [
    'Applying the standard Swiss rate to goods that qualify for the reduced rate, or the reverse.',
    'Assuming EU VAT rules apply to a Swiss supply. The two systems are separate.',
    'Rounding the tax line differently from the total and leaving a visible mismatch.',
  ],
  '/in/invoice-generator/': [
    'Leaving out the GSTIN when the buyer needs it and you are registered.',
    'Treating a B2B invoice and a B2C invoice as the same document. The required fields differ.',
    'Mixing tax-exclusive and tax-inclusive prices in the same quote and invoice.',
  ],
  '/in/gst-invoice-generator/': [
    'Using HSN or SAC codes as an afterthought. They belong on the line items where they are required.',
    'Applying one GST rate to mixed goods and services in the same line.',
    'Assuming e-invoicing rules apply to every turnover band. Check the current threshold in the official source.',
  ],
  '/ae/invoice-generator/': [
    'Omitting the TRN when the recipient needs it for a tax invoice.',
    'Assuming a free-zone supply follows the same rules as an onshore supply.',
    'Leaving the invoice in an unspecified currency. State it on the document.',
  ],
  '/ae/vat-invoice-generator/': [
    'Applying the standard rate to a supply that is zero-rated or exempt.',
    'Forgetting that the tax invoice must show the VAT amount separately where it applies.',
    'Using an old rate because the last invoice already had it. Confirm against the official source.',
  ],
};

export function commonMistakesFor(path: string): readonly string[] | undefined {
  return COMMON_MISTAKES[path];
}
