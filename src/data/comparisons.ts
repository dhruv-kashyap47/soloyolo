/**
 * Factual comparison content for /compare/.
 *
 * Every claim below was read from the official source listed on its page on the
 * checked date shown there (2026-12-12 or 2026-12-13). Anything unverifiable is
 * listed in `caveats` and is
 * printed on the page; it is never presented as a fact about the competitor.
 * The prose is deliberately written per competitor, not generated from one
 * template, so each page has a distinct search purpose.
 */

export interface ComparisonSource {
  label: string;
  url: string;
}

export interface FactRow {
  label: string;
  soloyolo: string;
  competitor: string;
}

export interface Difference {
  heading: string;
  /** Plain prose. Kept as one paragraph so the visible text and the page agree. */
  body: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface Comparison {
  slug: string;
  competitor: string;
  competitorUrl: string;
  h1: string;
  seoTitle: string;
  description: string;
  /** Answer-first paragraph placed directly under the H1. */
  answer: string;
  eyebrow: string;
  checkedOn: string;
  atAGlance: readonly FactRow[];
  differences: readonly Difference[];
  chooseSoloYolo: readonly string[];
  chooseCompetitor: readonly string[];
  caveats: readonly string[];
  faqs: readonly Faq[];
  sources: readonly ComparisonSource[];
  related: readonly string[];
  toolHref: string;
  toolLabel: string;
}

const CHECKED = '2026-12-12';

export const COMPARISONS: readonly Comparison[] = [
  {
    slug: 'soloyolo-vs-portant',
    competitor: 'Portant',
    competitorUrl: 'https://portant.co/',
    h1: 'SoloYolo vs Portant',
    seoTitle: 'soloyolo vs Portant: which fits your workflow?',
    description:
      'Compare SoloYolo and Portant on price, signup, where documents are made, PDF output, document types and free limits. Facts checked 12 December 2026 with official sources.',
    answer:
      'Both tools make an invoice PDF in the browser without an account. SoloYolo is a free set of four document generators plus eight pricing calculators; Portant offers a free invoice generator and a separate paid product for automated document workflows. Choose SoloYolo if you also need a quote, receipt, reminder or a rate calculation. Choose Portant if you need documents generated from HubSpot or want e-signatures and conditional logic.',
    eyebrow: 'Tool comparison',
    checkedOn: CHECKED,
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers who want documents and the pricing maths in one place',
        competitor: 'Teams automating document workflows from a CRM',
      },
      {
        label: 'Cost',
        soloyolo: 'Free, with no paid tier',
        competitor:
          'Free invoice generator; the automation product lists a free plan (30 documents/month), Pro at $42/month billed annually and Team at $125/month billed annually',
      },
      {
        label: 'Account',
        soloyolo: 'None',
        competitor: 'None for the free generator; required for the automation product',
      },
      {
        label: 'Where the document is made',
        soloyolo: 'Entirely in your browser',
        competitor: 'In the browser for the free generator; server-side in the paid product',
      },
      {
        label: 'Where your data goes',
        soloyolo:
          'Stays in the browser. Business details are kept locally only if you choose to keep them.',
        competitor:
          'The free generator states details never leave the browser; the paid product syncs with Drive, OneDrive and HubSpot',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor:
          'Free tools include invoice, commercial invoice, quote, estimate, purchase order and receipt; the product adds proposals, contracts and statements of work',
      },
      {
        label: 'PDF',
        soloyolo: 'Print and choose Save as PDF in the browser dialogue',
        competitor: 'Direct PDF download from the free generator',
      },
      {
        label: 'Free limits',
        soloyolo: 'No document cap and no watermark',
        competitor:
          'Free generator is unlimited with no watermark; the paid product free plan is 30 documents/month with Portant branding',
      },
    ],
    differences: [
      {
        heading: 'Where each tool stops',
        body: 'Portant free invoice generator is a single, simple document: it produces an invoice and stops there. Its wider, paid product is built around generating and sending documents from a workflow, with e-signatures, line items and conditional logic on the higher tiers. SoloYolo covers a shorter chain but a wider set of needs around it: set your rate, send a quote, invoice the work, record the payment and chase it if it is late. The four document generators share one arithmetic engine, so an amount agreed in a quote and carried into an invoice is calculated the same way.',
      },
      {
        heading: 'Privacy is architectural on both free tools',
        body: "Portant says of its free generator that your details never leave your browser, that nothing is uploaded and that an uploaded logo stays in the browser and is never sent to a server. SoloYolo works the same way: the generators run in the browser and nothing is uploaded; keeping your business details is an opt-in local choice. The difference appears if you move up a tier. Portant's paid product stores and syncs documents through services such as Drive, OneDrive and HubSpot. SoloYolo has no paid tier and no cloud storage to move to.",
      },
      {
        heading: 'Cost and commitment',
        body: "Neither tool asks for a card to start. Portant free generator is genuinely free with no signup or trial timer, and the separate automation product has a free plan before paid tiers. SoloYolo has no upgrade path at all: every generator and calculator is free, with no account and no document cap. If your work already lives in HubSpot, Portant's paid product may save more time than the difference in price. If you want to open a tool, make a document and leave, the extra tiers are not something you need to evaluate.",
      },
    ],
    chooseSoloYolo: [
      'You want a quote, receipt or payment reminder as well as an invoice',
      'You want to work out a rate, a margin or a project profit before you send the document',
      'You want no account, no cloud history and no paid tier to consider later',
      'You want country-specific invoice fields for one of eight markets',
    ],
    chooseCompetitor: [
      'You need documents generated automatically from HubSpot',
      'You need e-signatures or conditional logic in a document workflow',
      'You want a direct PDF download from a single, simple invoice generator',
      'You want to collaborate on document templates inside a paid product',
    ],
    caveats: [
      'Portant non-annual monthly prices were not present in the pricing page text we checked; confirm them on the official pricing page before deciding.',
      'We could not verify whether the “send it by email” control on Portant free generator requires an account.',
    ],
    faqs: [
      {
        question: 'Does the free Portant invoice generator need an account?',
        answer:
          'No. Portant describes that generator as free with no signup, no email, no watermark and no trial timer, and says you can create and download as many invoices as you like. An account is needed only for its separate document automation product.',
      },
      {
        question: 'Does Portant upload invoice details to a server?',
        answer:
          'Portant states that the free generator keeps details in your browser and that uploaded logos are never sent to a server. Its paid product is different: it stores and syncs documents to services such as Drive, OneDrive and HubSpot.',
      },
      {
        question: 'Can Portant replace a freelance rate calculator?',
        answer:
          "Not on the evidence we checked. Portant is a document generator and automation product. It does not publish a rate, margin or project-profit calculation as part of the free generator. SoloYolo's eight calculators cover that step before the document is created.",
      },
      {
        question: 'Which is cheaper, SoloYolo or Portant?',
        answer:
          'SoloYolo is free with no paid tier. Portant free invoice generator is also free with no signup. Portant separate automation product has a free plan and paid tiers; at the time we checked, Pro was listed at $42/month billed annually and Team at $125/month billed annually. The two free tools therefore cost the same: nothing.',
      },
    ],
    sources: [
      { label: 'Portant free invoice generator', url: 'https://portant.co/invoice-generator/' },
      { label: 'Portant free tools', url: 'https://portant.co/free-tools/' },
      { label: 'Portant pricing', url: 'https://portant.co/pricing' },
    ],
    related: [
      'soloyolo-vs-invoice-generator-com',
      'best-free-invoice-generators',
      'best-freelance-pricing-calculators',
    ],
    toolHref: '/generators/invoice-generator/',
    toolLabel: 'Open the invoice generator',
  },
  {
    slug: 'soloyolo-vs-invoice-generator-com',
    competitor: 'Invoice-Generator.com',
    competitorUrl: 'https://invoice-generator.com/',
    h1: 'SoloYolo vs Invoice-Generator.com',
    seoTitle: 'soloyolo vs Invoice-Generator.com: an honest comparison',
    description:
      'Compare SoloYolo with Invoice-Generator.com on signup, PDF download, document types, storage, sending and the free API limit. Facts checked 12 December 2026 with official sources.',
    answer:
      'Invoice-Generator.com is a long-running free web generator with a wide template library and a developer API. Its PDF download needs no account; sending invoices and storing them online do. SoloYolo is a smaller set of four generators plus eight calculators, all client-side with no account. Choose Invoice-Generator.com for its range of document types and localization. Choose SoloYolo if you want the pricing calculation, the document and the follow-up in one place, with nothing stored in the cloud.',
    eyebrow: 'Tool comparison',
    checkedOn: CHECKED,
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers who want pricing tools and documents together',
        competitor: 'People who need many document types or an invoice API',
      },
      {
        label: 'Cost',
        soloyolo: 'Free, with no paid tier',
        competitor:
          'Web generator free with no limits; API free up to 100 invoices/month, with paid API plans whose price is not published on the official pages',
      },
      {
        label: 'Account',
        soloyolo: 'None',
        competitor: 'None for PDF download; account needed to send, store online or use the API',
      },
      {
        label: 'Where the document is made',
        soloyolo: 'Entirely in your browser',
        competitor:
          'No server copies of downloaded invoices are kept; the site does not explicitly say where PDF rendering happens. The API generates PDFs on request.',
      },
      {
        label: 'Where your data goes',
        soloyolo: 'Browser only; optional local storage of your business details',
        competitor:
          'Downloaded invoices are saved in browser local storage with no server copies; sent invoices are stored in the cloud',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor:
          'Invoice, receipt, quote, estimate, credit note, purchase order, sales order, pro forma invoice, timesheet, work order, account statement and packing slip',
      },
      {
        label: 'PDF',
        soloyolo: 'Print and choose Save as PDF',
        competitor: 'Direct PDF download; the API can also produce UBL e-invoices',
      },
      {
        label: 'Free limits',
        soloyolo: 'No document cap',
        competitor:
          'No limit on web downloads; API free tier 100 invoices/month; browser-only history is lost if you clear browser data',
      },
    ],
    differences: [
      {
        heading: 'Breadth versus a connected workflow',
        body: 'The clearest difference is scope. Invoice-Generator.com publishes a very long list of document types and matching templates, including purchase orders, packing slips and timesheets, plus an API that can generate PDF and UBL documents in several languages. SoloYolo does four document types. What it adds is the step before and after the document: eight calculators for rates, profit, margin, fees, tax, retainers and break-even, and a payment reminder that follows the same invoice number and amount.',
      },
      {
        heading: 'History, storage and recovery',
        body: 'Invoice-Generator.com says downloaded invoices are saved to browser local storage and that it keeps no copies on its servers; clearing browser history deletes them irrecoverably. An optional account adds cloud storage for invoices you send. SoloYolo similarly keeps your reusable business details in local storage only when you opt in, and has no cloud history at all. Neither tool should be treated as long-term document archival unless you save your own PDF copies.',
      },
      {
        heading: 'Sending and the API',
        body: 'If you want the tool to email an invoice, Invoice-Generator.com requires an account and stores that invoice in the cloud. Its developer API is free to 100 invoices per month and generates PDFs on request; the paid API price was not published on the official pages we checked. SoloYolo has no sending service and no API: you print or save a PDF and send it yourself. That is less automation, but it is also why there is no account, no cloud copy and no usage tier to monitor.',
      },
    ],
    chooseSoloYolo: [
      'You want to calculate your rate or profit before creating the document',
      'You want a quote, receipt and reminder that follow the same numbers',
      'You want no account and no cloud copy of what you send',
      'You want invoice fields and tax terms for one of eight specific markets',
    ],
    chooseCompetitor: [
      'You need purchase orders, packing slips, timesheets or other specialist templates',
      'You want to email invoices from the tool and keep them in an online account',
      'You want an API to generate PDF or UBL invoices from your own system',
      'You need one of the published language localizations through the API',
    ],
    caveats: [
      'Invoice-Generator.com documents that it keeps no server copies of downloaded invoices, but does not explicitly state that PDF rendering itself happens in the browser. We have not claimed that it does.',
      'The price of paid API plans was not published on the official pages we checked.',
      'The site states modern browser requirements and local storage availability; very old or locked-down browsers may not work.',
    ],
    faqs: [
      {
        question: 'Can I download a PDF from Invoice-Generator.com without signing up?',
        answer:
          'Yes for the web generator: its help pages say there are no limits and no signup needed to create and download an invoice. An account is needed only if you want to send the invoice through the site or store it online.',
      },
      {
        question: 'Does Invoice-Generator.com keep a copy of my invoice?',
        answer:
          'It says it does not maintain server copies of downloaded invoices; those are saved in your browser local storage. Invoices you send through the site are stored in the cloud under your account. Clearing browser data removes the local ones permanently.',
      },
      {
        question: 'Is there a free API?',
        answer:
          'Yes, a free API tier capped at 100 invoices per month is documented on the official developer page. Above that you need a paid subscription; the price was not published on the pages we checked.',
      },
      {
        question: 'Which tool has more document types?',
        answer:
          'Invoice-Generator.com publishes a much wider template catalogue, including purchase orders, packing slips, timesheets and pro forma invoices. SoloYolo focuses on four documents and adds calculators and country guides around them.',
      },
    ],
    sources: [
      { label: 'Invoice-Generator.com', url: 'https://invoice-generator.com/' },
      { label: 'Official help', url: 'https://invoice-generator.com/help' },
      { label: 'Developer / API documentation', url: 'https://invoice-generator.com/developers' },
    ],
    related: ['soloyolo-vs-portant', 'best-free-invoice-generators'],
    toolHref: '/generators/quote-generator/',
    toolLabel: 'Open the quote generator',
  },
  {
    slug: 'soloyolo-vs-invoicemodo',
    competitor: 'InvoiceModo',
    competitorUrl: 'https://invoicemodo.com/',
    h1: 'SoloYolo vs InvoiceModo',
    seoTitle: 'soloyolo vs InvoiceModo: which generator fits?',
    description:
      'Compare SoloYolo and InvoiceModo on GST fields, signup, browser-local storage, PDF templates, document types and local history limits. Facts checked 12 December 2026.',
    answer:
      'InvoiceModo is a free, no-registration, browser-local generator with an India-first feature set: CGST, SGST and IGST, GSTIN, HSN/SAC and a UPI QR code. SoloYolo is also free and browser-local, but covers eight market configurations and adds quotes, receipts, reminders and eight pricing calculators. Choose InvoiceModo for Indian GST invoicing in a dedicated tool. Choose SoloYolo for the wider document chain or for a market other than India.',
    eyebrow: 'Tool comparison',
    checkedOn: CHECKED,
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers working across several markets who also need pricing tools',
        competitor: 'Indian freelancers and small businesses issuing GST invoices',
      },
      {
        label: 'Cost',
        soloyolo: 'Free, with no paid tier',
        competitor:
          'Free workflow; its terms describe a $7/month Pro plan as planned but not yet available for purchase',
      },
      {
        label: 'Account',
        soloyolo: 'None',
        competitor: 'None for the free workflow',
      },
      {
        label: 'Where the document is made',
        soloyolo: 'Entirely in your browser',
        competitor: 'Locally in the browser using local storage',
      },
      {
        label: 'Where your data goes',
        soloyolo: 'Browser only; business details are opt-in local storage',
        competitor:
          'Everything is saved locally; the privacy page says data is not transmitted to or stored on its servers on the free plan',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor:
          'GST invoices and estimates/quotations/proformas with one-click conversion to an invoice; we could not verify a standalone receipt generator',
      },
      {
        label: 'PDF',
        soloyolo: 'Print and choose Save as PDF',
        competitor: 'Direct PDF download with seven A4 templates',
      },
      {
        label: 'Free limits',
        soloyolo: 'No document cap and no footer branding requirement',
        competitor:
          'Local history capped at 50 invoices and 200 clients; free documents carry a “Made with InvoiceModo” footer',
      },
    ],
    differences: [
      {
        heading: 'India-first versus multi-market',
        body: 'InvoiceModo is built around Indian GST invoicing. Its published features include CGST, SGST and IGST, GSTIN, PAN, HSN/SAC, place of supply and a UPI QR code, and it can turn a quotation or proforma into an invoice in one step. SoloYolo India guide covers the equivalent fields for a tax invoice, including the CGST/SGST or IGST split, but its generator also switches currency, tax terminology, registration labels and required fields for eight markets. If all your work is domestic Indian GST, a dedicated tool is a reasonable choice. If your clients span borders, the market switch matters more.',
      },
      {
        heading: 'Local history and branding',
        body: 'Both tools keep data on your device. InvoiceModo publishes specific local limits: up to 50 invoices in history and 200 saved clients, with a “Made with InvoiceModo” footer on free documents. SoloYolo does not offer a document history at all; it offers an opt-in local business profile so you do not retype your details. Neither is a safe place to keep the only copy of an invoice. Save the PDF for your own records in both cases.',
      },
      {
        heading: 'The Pro plan was not on sale when we checked',
        body: 'InvoiceModo terms, last updated 16 May 2026, describe a Pro plan at $7/month with unlimited downloads, premium templates, custom logo upload, email sending and removal of the footer, but call those features “planned but not available for purchase yet”. We have not verified that the plan can be bought today. SoloYolo has no equivalent decision to make: every document generator and calculator is free with no upgrade prompt.',
      },
    ],
    chooseSoloYolo: [
      'You work with clients in more than one of the eight configured markets',
      'You need a quote, receipt or reminder alongside the invoice',
      'You want to calculate your rate, margin or project profit first',
      'You want no document-count limit in local history to work around',
    ],
    chooseCompetitor: [
      'You issue Indian GST invoices and want CGST/SGST/IGST fields with a UPI QR',
      'You want seven A4 PDF templates and a direct download',
      'You want to convert an estimate or proforma to an invoice in one step',
      'You prefer a tool with a local client address book',
    ],
    caveats: [
      'InvoiceModo home page appears to offer logo upload and saved business details in the free flow while its terms list custom logo upload as a Pro feature. We have not resolved that conflict and have not claimed either as a free feature here.',
      'We could not verify a standalone receipt generator on InvoiceModo.',
      'Whether the $7/month Pro plan is currently purchasable was not verified; the terms we read called it planned.',
    ],
    faqs: [
      {
        question: 'Does InvoiceModo need an account?',
        answer:
          'No for the free workflow. Its terms state that no registration or credit card is required, and its privacy page says invoice data is saved locally in the browser rather than on its servers.',
      },
      {
        question: 'How many invoices can InvoiceModo keep locally?',
        answer:
          'Its privacy page gives a local history limit of 50 invoices and a client address book limit of 200 clients. Clearing browser storage removes them permanently.',
      },
      {
        question: 'Can InvoiceModo issue an Indian GST tax invoice?',
        answer:
          'Yes. Its published features include CGST, SGST and IGST, GSTIN, PAN, HSN/SAC, place of supply and a UPI QR code. SoloYolo India GST page covers the same split and fields with a dated official source.',
      },
      {
        question: 'Is there a paid InvoiceModo plan?',
        answer:
          'The terms describe a $7/month Pro plan with extra templates, email sending and unlimited downloads, but describe it as planned and not available for purchase. We could not confirm that it can be bought today.',
      },
    ],
    sources: [
      { label: 'InvoiceModo', url: 'https://invoicemodo.com/' },
      { label: 'Invoice editor', url: 'https://invoicemodo.com/invoice' },
      { label: 'Terms', url: 'https://invoicemodo.com/terms' },
      { label: 'Privacy', url: 'https://invoicemodo.com/privacy' },
    ],
    related: ['soloyolo-vs-portant', 'soloyolo-vs-invoice-generator-com'],
    toolHref: '/in/gst-invoice-generator/',
    toolLabel: 'Open the India GST invoice page',
  },
  {
    slug: 'soloyolo-vs-zoho-invoice',
    competitor: 'Zoho Invoice',
    competitorUrl: 'https://www.zoho.com/invoice/',
    h1: 'SoloYolo vs Zoho Invoice',
    seoTitle: 'soloyolo vs Zoho Invoice: free, but very different',
    description:
      'Compare SoloYolo and Zoho Invoice on account requirements, free-tier limits, hosting, PDF output and privacy claims. Facts checked 12 December 2026 with official Zoho pages.',
    answer:
      'Zoho Invoice is a free-for-life, account-based cloud invoicing app with online storage, recurring invoices, expenses and time tracking. SoloYolo needs no account and does its work in the browser. Choose Zoho Invoice if you want a hosted system that manages customers and recurring billing. Choose SoloYolo if you want a one-off document or a rate calculation without creating an account or putting customer data in a cloud app.',
    eyebrow: 'Tool comparison',
    checkedOn: CHECKED,
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'One-off documents and pricing work with no account',
        competitor: 'Businesses that want a hosted invoicing system with recurring billing',
      },
      {
        label: 'Cost',
        soloyolo: 'Free, with no paid tier',
        competitor:
          'Free forever with no subscription; the upgrade path is the separate paid Zoho Billing product',
      },
      {
        label: 'Account',
        soloyolo: 'None',
        competitor: 'Required for the Zoho Invoice app',
      },
      {
        label: 'Where the document is made',
        soloyolo: 'Entirely in your browser',
        competitor: 'Hosted cloud application with web and mobile access',
      },
      {
        label: 'Where your data goes',
        soloyolo: 'Browser only; optional local storage',
        competitor:
          'Stored in your Zoho account; Zoho states it shows no ads and does not sell your information',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor:
          'Invoices, quotes, credit notes and recurring invoices, plus expenses and projects',
      },
      {
        label: 'PDF',
        soloyolo: 'Print and choose Save as PDF',
        competitor:
          'Email invoices or save them as a PDF; its standalone generator offers download/print',
      },
      {
        label: 'Free limits',
        soloyolo: 'No document cap',
        competitor:
          '2 users, 500 invoices per year, 3 projects and 3 custom fields; no multi-currency or custom branding',
      },
    ],
    differences: [
      {
        heading: 'A document versus a hosted system',
        body: 'These tools solve different problems. Zoho Invoice is a system of record: customers, recurring invoices, credit notes, expenses, time tracking, projects and reports all live in one account, accessible from a browser or phone. SoloYolo does not keep a customer database or send anything. It produces a document you print or save as a PDF, and it sits beside calculators that work out the number before the document exists. If you need ongoing billing, a hosted system is the right shape. If you need one invoice today, an account is overhead.',
      },
      {
        heading: 'Free does not mean unlimited',
        body: 'Zoho Invoice is genuinely free with no subscription, but its official knowledge base lists firm limits: two users, 500 invoices per year, three projects and three custom fields. Multi-currency, custom branding, subscription management and automation are not included, and larger needs move to paid Zoho Billing. SoloYolo has no account and no document cap, but it also has no recurring billing, customer portal or reporting. The right question is which limit you would actually hit.',
      },
      {
        heading: 'Two different privacy stories',
        body: "Zoho publicly states that it shows no ads and does not sell your information. That is a policy claim about a hosted service. SoloYolo's privacy is a property of the architecture: the generators run in your browser, inputs are not uploaded, and only an optional local profile is stored on your device. Neither model is automatically better for every person. If you want data available from multiple devices, a hosted account helps. If you want the data never to leave the device, a browser-local tool is the only one of the two that can do that.",
      },
    ],
    chooseSoloYolo: [
      'You want a document now and do not want to create an account',
      'You want the rate, margin or project profit calculated alongside the document',
      'You want inputs to stay in the browser rather than in a hosted account',
      'You issue more than a few hundred invoices a year and do not want a tier change',
    ],
    chooseCompetitor: [
      'You need recurring invoices, a customer portal, expenses or time tracking',
      'You want to work from a phone and a web app with the same data',
      'You want an established hosted system with a documented upgrade path',
      'You need credit notes and project reporting in the same place',
    ],
    caveats: [
      'Whether Zoho standalone free invoice generator allows download or print without an account is not explicitly stated on the pages we checked.',
      'A two-organizations limit appears in third-party reviews but could not be verified on official Zoho pages.',
      'We have quoted Zoho published policy statement about ads and data sale; we have not independently audited its security or storage practices.',
    ],
    faqs: [
      {
        question: 'Is Zoho Invoice really free?',
        answer:
          'Yes. Zoho publishes it as free forever with no subscription fees. The free tier is bounded: its help pages list 2 users, 500 invoices per year, 3 projects and 3 custom fields. Paid Zoho Billing is a separate product for larger needs.',
      },
      {
        question: 'Does Zoho Invoice require an account?',
        answer:
          'The Zoho Invoice app does; you set up an account to use it. Its standalone free invoice generator offers download and print plus a “save online” option, but the pages we checked did not explicitly say whether download alone is account-free.',
      },
      {
        question: 'Can Zoho Invoice handle multiple currencies?',
        answer:
          "Multi-currency is listed as not available on the free Zoho Invoice tier and as part of the upgrade to Zoho Billing. SoloYolo's generator can format one document in eight currencies but does not convert between them.",
      },
      {
        question: 'Which keeps my data on my own device?',
        answer:
          'SoloYolo. The generators run in the browser and nothing is uploaded. Zoho Invoice is a hosted application, so your customer and invoice data lives in your Zoho account.',
      },
    ],
    sources: [
      { label: 'Zoho Invoice pricing', url: 'https://www.zoho.com/us/invoice/pricing/' },
      {
        label: 'Zoho Invoice free plan FAQ',
        url: 'https://www.zoho.com/us/invoice/kb/general/zoho-invoice-free.html',
      },
      {
        label: 'Zoho Invoice limits and upgrade path',
        url: 'https://www.zoho.com/us/invoice/kb/general/zoho-invoice-to-zoho-billing.html',
      },
      {
        label: 'Zoho free invoice generator',
        url: 'https://www.zoho.com/us/invoice/free-invoice-generator.html',
      },
    ],
    related: ['soloyolo-vs-wave', 'soloyolo-vs-refrens', 'best-freelance-pricing-calculators'],
    toolHref: '/generators/invoice-generator/',
    toolLabel: 'Open the invoice generator',
  },
  {
    slug: 'soloyolo-vs-wave',
    competitor: 'Wave',
    competitorUrl: 'https://www.waveapps.com/',
    h1: 'SoloYolo vs Wave',
    seoTitle: 'soloyolo vs Wave: invoicing and bookkeeping compared',
    description:
      'Compare SoloYolo and Wave on cost, Pro features, payment fees, account requirements, PDF export and the 2026 legacy plan change. Facts checked 12 December 2026.',
    answer:
      'Wave is a free-to-start, account-based invoicing and bookkeeping product with optional card payments and a paid Pro plan. SoloYolo is free, accountless and browser-local, with no payment processing. Choose Wave if you want invoices, bills and bookkeeping in one cloud ledger. Choose SoloYolo if you need a document and the rate behind it, with nothing uploaded and no payment fees to think about.',
    eyebrow: 'Tool comparison',
    checkedOn: CHECKED,
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers who want a document and a price without an account',
        competitor: 'Small businesses that want invoicing and bookkeeping in one place',
      },
      {
        label: 'Cost',
        soloyolo: 'Free, with no paid tier',
        competitor:
          'Starter $0; Pro $19 USD/month or $190/year ($25 CAD/month or $250/year); payment processing fees apply',
      },
      {
        label: 'Account',
        soloyolo: 'None',
        competitor: 'Required',
      },
      {
        label: 'Where the document is made',
        soloyolo: 'Entirely in your browser',
        competitor: 'Hosted cloud product with a web dashboard and mobile app',
      },
      {
        label: 'Where your data goes',
        soloyolo: 'Browser only; optional local storage',
        competitor: 'Held in your Wave account; bank connections use Plaid',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor: 'Invoices, estimates, bills and bookkeeping records; receipts via add-on',
      },
      {
        label: 'PDF',
        soloyolo: 'Print and choose Save as PDF',
        competitor:
          'Export and download PDF; some official help paths describe PDF or link sending as Pro or payments-only',
      },
      {
        label: 'Free limits',
        soloyolo: 'No document cap',
        competitor:
          'Starter has unlimited invoices and estimates; branding removal, automated reminders, attachments, multiple users and mobile invoicing are Pro features; receipts are a paid add-on',
      },
    ],
    differences: [
      {
        heading: 'A ledger versus a document',
        body: 'Wave covers the whole back office: invoices, estimates, bills, bookkeeping records, bank connections and reports in one hosted account, with card payments available in supported countries. SoloYolo covers a shorter chain: work out your rate, produce a document, record payment and follow up. It does not connect to a bank, reconcile transactions or process money. If you need a general ledger, Wave is doing more. If you need an invoice in five minutes without signing up, that extra machinery is not useful.',
      },
      {
        heading: 'What “free” includes',
        body: 'Wave Starter genuinely costs $0 and includes unlimited invoices and estimates. The costs arrive elsewhere: card payments are quoted at 2.9% plus $0.60 per card transaction (3.4% plus $0.60 for Amex), Pro is $19 USD/month or $190/year for branding removal, automated reminders, attachments, multiple users and mobile invoicing, and receipt scanning is an add-on. SoloYolo has no payment processing, no paid tier and no add-ons, but also no way to take a card payment inside the tool.',
      },
      {
        heading: 'The legacy plan change is worth knowing',
        body: 'Wave published a plan change effective 1 June 2026: legacy businesses without payments, payroll or another paid service were moved to Starter, and features such as bank connections for transaction imports and collaborator access changed unless they upgraded to Pro. We report this as a documented change, not as a criticism. It is a reminder to read the current plan page rather than rely on older articles about Wave being free in every respect.',
      },
    ],
    chooseSoloYolo: [
      'You want a document without creating an account or connecting a bank',
      'You want to calculate your rate, margin or project profit first',
      'You want your inputs to stay on your own device',
      'You do not want payment processing fees or a Pro decision',
    ],
    chooseCompetitor: [
      'You want invoices, bills and bookkeeping in one cloud account',
      'You need recurring billing, bank connections or financial reports',
      'You want to accept card payments through the invoicing tool',
      'You need multiple users or a mobile invoicing app',
    ],
    caveats: [
      'Wave official help articles differ on which plans can download or export PDFs, and its pricing table marks some PDF/link sending features as Pro-only. Confirm in your own account before relying on it.',
      'We have quoted Wave published prices; promotional rates and the legacy-plan rules can change, so check the official pricing page.',
      'We have not verified the detail of Wave security and privacy policies beyond what its pricing and help pages state.',
    ],
    faqs: [
      {
        question: 'Is Wave still free?',
        answer:
          'Wave Starter is $0 and includes unlimited invoices, estimates and bookkeeping records. Pro is $19 USD/month or $190/year and adds branding removal, automated reminders, attachments, multiple users and mobile invoicing. Card payments and some add-ons cost extra.',
      },
      {
        question: 'Do I need an account to use Wave?',
        answer:
          'Yes. Wave is a hosted product with a web dashboard and mobile app. SoloYolo needs no account; the generators and calculators run in your browser.',
      },
      {
        question: 'What changed for legacy Wave users in 2026?',
        answer:
          'Wave says that on 1 June 2026, legacy businesses without payments, payroll or another paid service moved to the Starter plan. Bank connections for transaction imports and collaborator access were affected unless the business upgraded to Pro.',
      },
      {
        question: 'Can Wave calculate my freelance rate?',
        answer:
          "Wave published features are invoicing, estimates, bills and bookkeeping. We did not find a published rate, margin or project-profit calculator in it. SoloYolo's eight calculators cover those numbers before you create a document.",
      },
    ],
    sources: [
      { label: 'Wave pricing', url: 'https://www.waveapps.com/pricing' },
      {
        label: 'Is Wave free?',
        url: 'https://support.waveapps.com/hc/en-us/articles/208621296-Is-Wave-free',
      },
      {
        label: 'FAQ for legacy businesses',
        url: 'https://support.waveapps.com/hc/en-us/articles/26449863006612-FAQ-Plans-for-legacy-businesses',
      },
      {
        label: 'Export an invoice as PDF',
        url: 'https://support.waveapps.com/hc/en-us/articles/4416673958676-Print-or-export-invoices-in-Wave',
      },
    ],
    related: ['soloyolo-vs-zoho-invoice', 'best-free-invoice-generators'],
    toolHref: '/calculators/payment-processing-fee-calculator/',
    toolLabel: 'Open the payment fee calculator',
  },
  {
    slug: 'soloyolo-vs-refrens',
    competitor: 'Refrens',
    competitorUrl: 'https://www.refrens.com/',
    h1: 'SoloYolo vs Refrens',
    seoTitle: 'soloyolo vs Refrens: which invoicing tool fits?',
    description:
      'Compare SoloYolo and Refrens on account requirements, free document limits, pricing, cloud storage, PDF options and document types. Facts checked 12 December 2026 with official sources.',
    answer:
      'Refrens is a cloud invoicing and sales workspace with a mandatory account, online document storage and a limited free document allowance. SoloYolo is free, accountless and browser-local. Choose Refrens if you want quotations, orders, online payments and CRM-style workflows in one hosted system. Choose SoloYolo if you want a private one-off document and the pricing calculation behind it, with nothing stored online.',
    eyebrow: 'Tool comparison',
    checkedOn: CHECKED,
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers who want documents plus pricing tools, with no account',
        competitor: 'Businesses that want a hosted sales and invoicing workspace',
      },
      {
        label: 'Cost',
        soloyolo: 'Free, with no paid tier',
        competitor:
          'Free tier with a document allowance; annual plans listed at $150, $480 and $700, with extra users, API, templates and signature credits charged separately',
      },
      {
        label: 'Account',
        soloyolo: 'None',
        competitor: 'Required to use the generator',
      },
      {
        label: 'Where the document is made',
        soloyolo: 'Entirely in your browser',
        competitor: 'Cloud, web-based application',
      },
      {
        label: 'Where your data goes',
        soloyolo: 'Browser only; optional local storage',
        competitor:
          'Saved online; Refrens publishes encryption and certification claims that we have not independently audited',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor:
          'Invoices, quotations, proforma invoices, purchase and sales orders, credit/debit notes, delivery challans, payment receipts and recurring invoices',
      },
      {
        label: 'PDF',
        soloyolo: 'Print and choose Save as PDF',
        competitor: 'Download PDF, print, email, WhatsApp or secure link',
      },
      {
        label: 'Free limits',
        soloyolo: 'No document cap',
        competitor:
          'The current pricing and generator FAQs say 15 documents per year, with Refrens branding; other official pages give different figures',
      },
    ],
    differences: [
      {
        heading: 'A sales workspace versus a focused tool set',
        body: 'Refrens is closer to a small CRM than a document generator: quotations, proforma invoices, purchase and sales orders, delivery challans, recurring invoices and payment receipts all live in one online account, with one-click conversion between document types. SoloYolo deliberately does less. It has four document generators and eight calculators, linked so the number in a quote can be carried into an invoice and followed up. If your process needs orders and delivery notes, Refrens covers ground SoloYolo does not. If it needs a clear price and a clean invoice, extra modules are not an advantage.',
      },
      {
        heading: 'Allowances and where documents live',
        body: 'Refrens current pricing and generator pages state a free allowance of 15 documents per year, with Refrens branding on free documents. Other pages on the same site quote 20 and 50, so confirm the current figure before you rely on it. Documents are saved online in your account. SoloYolo has no document allowance and no stored document history; each document is made when you need it and saved by you as a PDF. That is a deliberate trade: no cloud archive, but nothing of yours sits on a server either.',
      },
      {
        heading: 'Account and trust model',
        body: 'Refrens says an account is necessary to use its invoice generator. Its published claims include encrypted cloud storage and ISO/IEC 27001:2022 certification; we quote those as the company claims and have not independently audited them. SoloYolo cannot offer an online account because it has no server-side document flow: the work happens in your browser, and the only data kept is an optional local business profile. Which model you prefer depends on whether you need access from several devices more than you need the data to stay on one.',
      },
    ],
    chooseSoloYolo: [
      'You want to create a document without signing up',
      'You want the pricing calculation and the document in one flow',
      'You want no annual document allowance to track',
      'You want inputs to stay in the browser rather than in a cloud account',
    ],
    chooseCompetitor: [
      'You need quotations, proforma invoices, purchase orders or delivery challans',
      'You want documents saved online and available across devices',
      'You want to accept online payments through the invoicing product',
      'You want one-click conversion from a quote to an invoice inside a hosted system',
    ],
    caveats: [
      'Refrens official pages conflict on the free document allowance: the pricing and generator FAQs say 15 per year, while another product page says 20 and a blog page says 50. We have used 15 as the most consistently stated figure and flagged the conflict.',
      'Marketing copy on one Refrens page says “unlimited invoices” while the pricing pages state a document cap. We have not resolved that conflict.',
      'Refrens encryption and ISO certification are the company published claims; we have not verified them independently.',
      'Monthly and three-year plan prices were not present in the page text we checked.',
    ],
    faqs: [
      {
        question: 'Do I need a Refrens account to generate an invoice?',
        answer:
          "Yes. Refrens generator FAQ says a Refrens account is necessary to use it. SoloYolo's generator needs no account and runs in the browser.",
      },
      {
        question: 'How many free documents does Refrens allow?',
        answer:
          'The current pricing and generator pages say 15 documents a year with Refrens branding. Some other Refrens pages give different figures, so check the official pricing page for the current number.',
      },
      {
        question: 'Does Refrens store invoices online?',
        answer:
          'Yes. Refrens describes itself as a web-based application where documents are saved online, and publishes claims about encryption and certification. SoloYolo stores no documents online; you keep the PDF you save.',
      },
      {
        question: 'What does Refrens add beyond an invoice?',
        answer:
          'Its document set includes quotations, proforma invoices, purchase and sales orders, credit and debit notes, delivery challans and recurring invoices, with conversion between them. SoloYolo adds calculators and country guides instead of sales-workspace modules.',
      },
    ],
    sources: [
      { label: 'Refrens pricing', url: 'https://www.refrens.com/pricing' },
      {
        label: 'Free online invoice generator',
        url: 'https://www.refrens.com/en-us/free-online-invoice-generator',
      },
      {
        label: 'Free online invoicing software',
        url: 'https://www.refrens.com/en-us/free-online-invoicing-software',
      },
    ],
    related: ['soloyolo-vs-zoho-invoice', 'best-free-invoice-generators'],
    toolHref: '/generators/receipt-generator/',
    toolLabel: 'Open the receipt generator',
  },
  {
    slug: 'soloyolo-vs-upwork',
    competitor: 'Upwork',
    competitorUrl: 'https://www.upwork.com/',
    h1: 'soloyolo vs Upwork',
    seoTitle: 'soloyolo vs Upwork: rate calculator to invoice',
    description:
      "Compare soloyolo with Upwork's free Freelance Rate Calculator on how the rate is found, where the invoice comes from, fees and what stays on the server. Sources checked 13 December 2026.",
    answer:
      'Upwork free Freelance Rate Calculator estimates a minimum hourly rate from your costs and target income, with a built-in 60% billable-hours assumption and a 25% tax set-aside. soloyolo freelance rate calculator asks you for your own non-billable share and deliberately leaves income tax out, then puts the number beside free quote and invoice generators you can use without an account. Choose Upwork if you want clients, contracts and automatic hourly invoices inside a marketplace. Choose soloyolo if you already have clients and want the rate and the document in one free browser toolset.',
    eyebrow: 'Tool comparison',
    checkedOn: '2026-12-13',
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers with their own clients who want a rate and a document',
        competitor: 'Freelancers finding contracts and work inside a marketplace',
      },
      {
        label: 'Free rate calculator',
        soloyolo:
          'Income, costs, working weeks, non-billable share and profit buffer; income tax is not modelled',
        competitor:
          'Costs and target monthly income, with 60% of hours assumed billable and a 25% tax set-aside',
      },
      {
        label: 'Account for the calculator',
        soloyolo: 'None',
        competitor: 'None for the public calculator page',
      },
      {
        label: 'From rate to invoice',
        soloyolo:
          'The rate is worked out in the browser; use the quote, invoice and receipt generators on the same free site and print or save as PDF',
        competitor:
          'Set the rate on a profile or contract; hourly invoices are generated from Work Diary hours. No automatic carry-over from the calculator is documented',
      },
      {
        label: 'Billing cost',
        soloyolo: 'Free documents, no account and no per-invoice fee',
        competitor:
          'Freelancer service fee varies by contract (0–15%); Direct Contracts list a 5% freelancer fee',
      },
      {
        label: 'Where invoice data lives',
        soloyolo:
          'No document copies are stored; an optional business profile stays in this browser',
        competitor:
          'Invoices and transaction records are held in the account; a support page gives a five-year retention period',
      },
      {
        label: 'Document types',
        soloyolo: 'Invoice, quote, receipt, payment reminder',
        competitor:
          'Marketplace hourly invoices and milestone billing; invoices downloaded from transaction history',
      },
      {
        label: 'Tax in the calculation',
        soloyolo: 'Left out on purpose and stated on the page',
        competitor: 'A 25% tax set-aside is built into the calculator',
      },
    ],
    differences: [
      {
        heading: 'A marketplace and a toolset are different products',
        body: 'Upwork is built around finding work and running contracts. Once an hourly contract exists, the Work Diary drives a weekly invoice and milestone payments are held in escrow. That is a complete billing chain, but it is tied to the marketplace and to an account. soloyolo does not match clients or take a fee. It gives you a rate calculator and free document generators for clients you found yourself, with no account between the two.',
      },
      {
        heading: 'The two calculators make different assumptions',
        body: 'Upwork calculator asks for monthly costs and a target income, then assumes 60% of working hours are billable and sets aside 25% for tax. soloyolo asks you to enter your non-billable share and a profit buffer instead, and states that income tax is not modelled. Neither approach is universally right: a fixed tax set-aside may suit one freelancer and mislead another. The useful question is whether you can see and change the assumption behind your number.',
      },
      {
        heading: 'Where the invoice actually comes from',
        body: 'We found no official page documenting an export from Upwork calculator into a contract or invoice. Its calculator states that personal information is not stored, and the invoicing path starts with a profile, contract and Work Diary. soloyolo has no stored calculator inputs either, but the rate calculation and the four document generators are on the same free, client-side site, so the number moves from one page to the next without opening a second app. Neither tool claims a one-click transfer of the calculated rate; both rely on you carrying the figure across.',
      },
    ],
    chooseSoloYolo: [
      'You already have clients and want a rate and a PDF document without a marketplace',
      'You want to set your own non-billable share rather than accept a 60% assumption',
      'You want quote, invoice, receipt and reminder generators with no account',
      'You want to keep your document data in the browser rather than in an account',
    ],
    chooseCompetitor: [
      'You want to find clients and manage contracts inside a marketplace',
      'You want hourly invoices generated automatically from tracked Work Diary hours',
      'You want milestone escrow and marketplace payment protection',
      'You want a published freelance-rate guide alongside a cost-based calculator',
    ],
    caveats: [
      'We did not interactively test Upwork calculator arithmetic; the tool description comes from its official page.',
      'No official page documents an export from the calculator into a contract or invoice. We report the absence of a documented handoff, not proof that one cannot exist.',
      'Marketplace service fees and client fees change; check the official fee and pricing pages before deciding.',
    ],
    faqs: [
      {
        question: 'Does the Upwork Freelance Rate Calculator need a login?',
        answer:
          'The calculator is a public page on Upwork tools and no signup wall was visible when we checked. Upwork is not the same as an account-free billing flow: contracts, Work Diary and invoices all require an Upwork account.',
      },
      {
        question: 'How does Upwork arrive at its minimum hourly rate?',
        answer:
          'It takes monthly costs and a target income, works out the yearly figure, assumes about 60% of your working hours are billable and sets aside 25% for tax. soloyolo asks you for your non-billable share and a buffer and leaves income tax out, so the two numbers are not directly comparable.',
      },
      {
        question: 'Can the Upwork calculator result become an invoice?',
        answer:
          'We found no documented export from the calculator into an invoice. Upwork says the calculator does not store personal information, and its hourly invoices come from Work Diary hours on a contract. You carry the rate into the contract yourself.',
      },
      {
        question: 'Is Upwork invoicing stored on its servers?',
        answer:
          'Yes. Upwork support documentation describes invoices and transaction history inside your account, with a five-year retention period. soloyolo stores no document copies on a server; you save the PDF yourself.',
      },
      {
        question: 'Which is cheaper if I already have my own clients?',
        answer:
          'soloyolo document generators are free with no account and no per-invoice fee. Upwork freelancer service fees vary by contract, with a published range of 0–15% and 5% on Direct Contracts. The marketplace may still be worth it for client discovery and payment protection.',
      },
    ],
    sources: [
      {
        label: 'Upwork Freelance Rate Calculator',
        url: 'https://www.upwork.com/tools/freelance-rate-calculator',
      },
      { label: 'Upwork tools', url: 'https://www.upwork.com/tools' },
      {
        label: 'Upwork hourly contract and invoice terms',
        url: 'https://www.upwork.com/legal/escrow-hourly',
      },
      { label: 'Upwork Direct Contracts', url: 'https://www.upwork.com/direct-contracts' },
      {
        label: 'Upwork freelancer service fees',
        url: 'https://support.upwork.com/hc/en-us/articles/211062538-Freelancer-Service-Fees',
      },
      {
        label: 'Upwork invoice and transaction history help',
        url: 'https://support.upwork.com/hc/en-us/articles/218680988',
      },
    ],
    related: ['soloyolo-vs-bonsai-calculators', 'best-freelance-pricing-calculators'],
    toolHref: '/calculators/freelance-rate-calculator/',
    toolLabel: 'Open the freelance rate calculator',
  },
  {
    slug: 'soloyolo-vs-salarybox',
    competitor: 'SalaryBox',
    competitorUrl: 'https://salarybox.in/',
    h1: 'soloyolo vs SalaryBox',
    seoTitle: 'soloyolo vs SalaryBox: freelance rate calculator compared',
    description:
      'Compare soloyolo with SalaryBox free Freelance Rate Calculator: Indian market benchmark, billable hours, invoice templates, payroll plans and browser-local documents. Checked 13 December 2026.',
    answer:
      'SalaryBox free Freelance Rate Calculator gives a minimum hourly rate and an Indian market benchmark, with no signup. soloyolo freelance rate calculator works from your own income, costs, non-billable time and buffer, then carries the number into free browser-based quote and invoice generators for eight markets. Choose SalaryBox if you want an India-specific benchmark or payroll tools for staff. Choose soloyolo if you need a client-ready PDF without an account or a payroll subscription.',
    eyebrow: 'Tool comparison',
    checkedOn: '2026-12-13',
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers who need documents across eight markets',
        competitor: 'Indian freelancers benchmarking rates and businesses running payroll',
      },
      {
        label: 'Free rate calculator',
        soloyolo:
          'Income, annual costs, working weeks, non-billable share and profit buffer; rates entered by you',
        competitor:
          'Field, experience, net income, expenses, weeks off and billable hours, plus an Indian market benchmark',
      },
      {
        label: 'Signup',
        soloyolo: 'None',
        competitor: 'None for the calculator page, as stated on the page',
      },
      {
        label: 'Currency and market',
        soloyolo: 'Eight currencies for formatting; eight localized invoice guides',
        competitor: 'INR focus with an Indian market benchmark panel',
      },
      {
        label: 'From rate to document',
        soloyolo:
          'Free quote, invoice, receipt and reminder generators in the browser; print or Save as PDF',
        competitor:
          'Free Word and Excel invoice and GST templates you fill in; no online generator driven by the calculator was found',
      },
      {
        label: 'Adjacent product',
        soloyolo: 'No paid tier and no payroll product',
        competitor:
          'Attendance, payroll and HR app with payslips; Starter ₹1,500/month and Business ₹3,000/month when billed quarterly, plus per-user charges',
      },
      {
        label: 'Privacy',
        soloyolo: 'Nothing uploaded; optional business profile stays in this browser',
        competitor: 'Cloud app; its privacy policy lists invoices among collected financial data',
      },
      {
        label: 'Worked formula shown',
        soloyolo: 'Billable hours and the buffer are shown beside the result',
        competitor:
          'Publishes a formula and cites 1,000–1,200 realistic billable hours a year in India',
      },
    ],
    differences: [
      {
        heading: 'A benchmark beside the floor',
        body: 'SalaryBox combines a cost-based minimum rate with a comparison against reported Indian freelance rates for the field and experience level you choose. That is useful if your main question is whether your rate is normal in India. soloyolo does not publish a market benchmark; it shows the billable hours, costs and buffer behind your own floor. The two answer different questions, and a benchmark is a sanity check rather than a substitute for covering your costs.',
      },
      {
        heading: 'Payroll app versus document tools',
        body: "SalaryBox's core product is attendance, payroll and HR for businesses, with payslips in paid plans. Its free tools include invoice templates in Word and Excel and a salary slip generator. soloyolo has no payroll product: it stops at pricing maths and the documents you send to clients. If you need to pay staff, SalaryBox covers ground soloyolo does not. If you need to bill a client, the free generators are the shorter path.",
      },
      {
        heading: 'Templates versus generated documents',
        body: 'A downloadable Word or Excel template is a starting point you fill in and export yourself. soloyolo generators calculate line totals, discounts and tax as you type, then print the preview or save it as a PDF from the browser. We found no documented export from either SalaryBox calculator into one of its templates, so the rate has to be carried across manually in both cases; the difference is what happens after you type it in.',
      },
    ],
    chooseSoloYolo: [
      'You want a document you can print or save as a PDF without signing up',
      'You work with clients in more than one of the eight configured markets',
      'You want quotes, receipts and reminders alongside the rate calculation',
      'You do not need payroll, attendance or an HR app',
    ],
    chooseCompetitor: [
      'You want an India-specific market benchmark next to your minimum rate',
      'You need payroll, attendance or payslips for a team',
      'You prefer fillable Word or Excel invoice and GST templates',
      'You already use SalaryBox for other parts of your business',
    ],
    caveats: [
      'We did not interactively test SalaryBox calculator arithmetic; the tool description comes from its official page.',
      'No official page documents an export from the calculator into an invoice or template. We report an absent documented handoff, not proof one cannot exist.',
      'SalaryBox app prices and per-user charges were read from its pricing page on the checked date; verify current figures before subscribing.',
      'Its privacy policy was last modified 21 May 2026 and describes server-side collection of invoice data; review the current policy for your own situation.',
    ],
    faqs: [
      {
        question: 'Is the SalaryBox freelance rate calculator free and account-free?',
        answer:
          'The calculator page says it is completely free and needs no signup. SalaryBox app plans are separate paid products for payroll and attendance, with per-user charges.',
      },
      {
        question: 'What makes the SalaryBox rate different from a plain cost-based rate?',
        answer:
          'It adds an Indian market benchmark panel based on the field and experience level you choose, alongside the minimum rate from your income, expenses and billable hours. soloyolo shows only your own floor, with your non-billable share and buffer visible.',
      },
      {
        question: 'Can SalaryBox turn that rate into an invoice?',
        answer:
          'Its free tools include invoice and GST templates in Word and Excel, which you fill in yourself. We found no online invoice generator on the free-tools page driven by the calculator, so the rate must be entered manually.',
      },
      {
        question: 'Does SalaryBox store invoice data on a server?',
        answer:
          'Its privacy policy lists invoices, payment confirmations and reimbursement records under financial data it collects, and describes a cloud app. soloyolo uploads no document data and stores no copies of what you generate.',
      },
      {
        question: 'Can I use SalaryBox invoicing for clients outside India?',
        answer:
          'Its calculator and benchmark are India-focused and its invoice templates include GST formats. soloyolo offers eight currencies for formatting and eight market guides with local tax terminology.',
      },
    ],
    sources: [
      {
        label: 'SalaryBox Freelance Rate Calculator',
        url: 'https://salarybox.in/freelance-rate-calculator',
      },
      { label: 'SalaryBox free tools', url: 'https://salarybox.in/free-tools/' },
      {
        label: 'SalaryBox invoice formats',
        url: 'https://salarybox.in/download-invoice-formats',
      },
      { label: 'SalaryBox pricing', url: 'https://salarybox.in/pricing' },
      { label: 'SalaryBox privacy policy', url: 'https://salarybox.in/privacy-policy/' },
    ],
    related: ['soloyolo-vs-upwork', 'best-freelance-pricing-calculators'],
    toolHref: '/calculators/freelance-rate-calculator/',
    toolLabel: 'Open the freelance rate calculator',
  },
  {
    slug: 'soloyolo-vs-bonsai-calculators',
    competitor: 'Bonsai Calculators',
    competitorUrl: 'https://www.hellobonsai.com/',
    h1: 'soloyolo vs Bonsai Calculators',
    seoTitle: 'soloyolo vs Bonsai Calculators: free tools compared',
    description:
      'Compare soloyolo with Bonsai free calculators: market benchmarks, billable-hours maths, invoice generator, account rules and paid plans. Sources checked 13 December 2026.',
    answer:
      'Bonsai free tools include a Freelance Rates Explorer that benchmarks peer rates and a Billable Hours Calculator that starts from a rate you have already chosen. No Bonsai free calculator turns your target income and non-billable time into a recommended rate. soloyolo freelance rate calculator does that and sits beside free quote and invoice generators with no account. Choose Bonsai for market benchmarks and a paid client-management suite. Choose soloyolo for the rate maths and the PDF documents in one free browser toolset.',
    eyebrow: 'Tool comparison',
    checkedOn: '2026-12-13',
    atAGlance: [
      {
        label: 'Best suited to',
        soloyolo: 'Freelancers who want a defensible rate and free client-ready documents',
        competitor: 'Freelancers who want market benchmarks and a paid client workflow',
      },
      {
        label: 'Free rate tool',
        soloyolo:
          'Target income, costs, working weeks, non-billable share and buffer give a sustainable hourly rate',
        competitor:
          'Freelance Rates Explorer filters role, skill, experience and location for peer market rates; no income or cost inputs',
      },
      {
        label: 'Billable hours',
        soloyolo: 'Non-billable percentage is an input to the rate calculation',
        competitor:
          'Billable Hours Calculator takes a rate you already chose and multiplies it by hours',
      },
      {
        label: 'Free document generator',
        soloyolo: 'Four generators: invoice, quote, receipt and payment reminder',
        competitor: 'A free one-off invoice generator produces a downloadable PDF',
      },
      {
        label: 'Account',
        soloyolo: 'No account on any tool',
        competitor:
          'Free tools appear usable without signup, though no official FAQ says so; the 7-day trial needs an account, and a card is requested only when you choose a paid plan after the trial',
      },
      {
        label: 'Paid product',
        soloyolo: 'No paid tier',
        competitor:
          'Basic $9, Essentials $19, Premium $29 and Elite $49 per user/month billed annually; invoices, proposals and contracts from Essentials',
      },
      {
        label: 'Documented rate to invoice path',
        soloyolo:
          'Rate calculation and document generators are on the same free site; carry the number across yourself',
        competitor:
          'Paid product documents rate to time entry to invoice; no calculator-to-invoice handoff is documented',
      },
      {
        label: 'Privacy claim',
        soloyolo: 'Generators run in the browser and nothing is uploaded',
        competitor:
          'Only the signature maker explicitly says it runs in the browser; that claim is not made for the other calculators',
      },
    ],
    differences: [
      {
        heading: 'Benchmark and billable hours are not a sustainable rate',
        body: 'Bonsai Rates Explorer reports what other freelancers charge by role, skill, experience and location. It is a useful sanity check. Its Billable Hours Calculator takes a rate you have already picked and shows what those hours are worth. Neither asks for your target income and business costs together with the share of your week you cannot bill. soloyolo freelance rate calculator uses those inputs and shows the billable hours and buffer behind the result, so you can argue with your own number before quoting.',
      },
      {
        heading: 'Where the PDF actually comes from',
        body: 'Bonsai does publish a free invoice generator, so a one-off PDF is available without paying. Its wider billing chain sits in the paid product, where a rate is set on a member, project or service, tracked time is pre-filled and "Invoice Unbilled Hours" builds the invoice. We found no official page saying a free calculator result can be carried into that flow or into the free invoice generator. soloyolo has no paid chain: the rate calculator and four document generators are all free and account-free, and you carry the number between them.',
      },
      {
        heading: 'One roof, two price models',
        body: 'Bonsai Calculators are part of Bonsai, a platform acquired by Zoom in late 2025 that remains standalone under the Bonsai brand. Its free tools lead into a paid suite priced per user. soloyolo is maintained by a sole operator with no paid tier and no upgrade path. That does not make one better for everyone: if you need proposals, contracts, scheduling and a client portal, Bonsai paid plans do considerably more. If you need a rate and an invoice today without an account, the extra surface is overhead.',
      },
    ],
    chooseSoloYolo: [
      'You want a rate derived from your own income, costs and non-billable time',
      'You want quote, receipt and reminder generators as well as an invoice',
      'You want every tool free with no account and no card details',
      'You want a published browser-local privacy position for the generators',
    ],
    chooseCompetitor: [
      'You want to compare your rate with peer data from 500,000+ freelancers',
      'You need proposals, contracts, a client portal and scheduling in one paid suite',
      'You track billable time and want invoices generated from those time entries',
      'You want a free one-off invoice generator from an established brand',
    ],
    caveats: [
      'Bonsai does not publish an FAQ explicitly confirming that the free calculators need no account; that reading is inferred from the public pages.',
      'No official documentation says a free calculator result can be carried into an invoice. The paid rate-to-time-entry-to-invoice chain is documented and is a different thing.',
      'The self-employment tax tool is labelled 2025 and was last updated in December 2024; we have not presented its figures as current.',
      'The pricing page shows an "up to 4 months free" promotion without stating its terms, so we have not claimed a specific discount.',
    ],
    faqs: [
      {
        question: 'Does Bonsai have a freelance hourly rate calculator?',
        answer:
          'We found no standalone calculator on the official site that turns a target income, costs and non-billable hours into a recommended rate. Its Rates Explorer benchmarks peer rates, and its Billable Hours Calculator multiplies a rate you already chose.',
      },
      {
        question: 'Do Bonsai free calculators require an account?',
        answer:
          'The public tool pages render their inputs without a signup wall and the invoice generator offers a direct download, but Bonsai does not publish an FAQ that explicitly confirms this. The seven-day product trial requires an account; a card is requested only when you choose a paid plan after the trial.',
      },
      {
        question: 'Can Bonsai turn a calculator result into an invoice?',
        answer:
          'No official page documents that handoff. In the paid product the documented chain is a billable rate set on a member, project or service, then time entries, then "Invoice Unbilled Hours". That is not a calculator feeding an invoice.',
      },
      {
        question: 'Is Bonsai still an independent product?',
        answer:
          'Zoom announced the acquisition in November 2025 and it closed in December 2025. Both companies say Bonsai remains a standalone platform and keeps the Bonsai brand.',
      },
      {
        question: 'Are all Bonsai free calculators client-side?',
        answer:
          'Only the online signature maker explicitly says it works in the browser with no data transmitted. We have not extended that claim to the other calculators, because Bonsai does not publish it.',
      },
    ],
    sources: [
      {
        label: 'Bonsai Freelance Rates Explorer',
        url: 'https://www.hellobonsai.com/rates/freelance',
      },
      {
        label: 'Bonsai Billable Hours Calculator',
        url: 'https://www.hellobonsai.com/resources/billable-hours-calculator',
      },
      {
        label: 'Bonsai free invoice generator',
        url: 'https://www.hellobonsai.com/invoice-generator',
      },
      { label: 'Bonsai pricing', url: 'https://www.hellobonsai.com/pricing' },
      {
        label: 'Bonsai help: setting billable rates',
        url: 'https://help.hellobonsai.com/en/articles/9115931-how-to-set-billable-and-cost-rates',
      },
      {
        label: 'Bonsai help: invoicing tracked time',
        url: 'https://help.hellobonsai.com/en/articles/1898575-invoicing-your-tracked-time',
      },
      {
        label: 'Zoom on the Bonsai acquisition',
        url: 'https://www.zoom.com/en/blog/zoom-acquires-bonsai/',
      },
    ],
    related: ['soloyolo-vs-upwork', 'best-freelance-pricing-calculators'],
    toolHref: '/calculators/freelance-rate-calculator/',
    toolLabel: 'Open the freelance rate calculator',
  },
] as const;

export function getComparison(slug: string): Comparison | undefined {
  return COMPARISONS.find((comparison) => comparison.slug === slug);
}

/** Labels for the two editorial roundups when they are linked from a `related` list. */
export const ROUNDUP_LABELS: Readonly<Record<string, string>> = {
  'best-free-invoice-generators': 'Best free invoice generators',
  'best-freelance-pricing-calculators': 'Best freelance pricing calculators',
};

/** Every known /compare/ slug, named comparisons and roundups alike. */
export function isComparisonSlug(slug: string): boolean {
  return Boolean(getComparison(slug) || ROUNDUP_LABELS[slug]);
}

/** Short, factual descriptions used by the hub and the roundup. */
export const COMPARISON_INDEX: readonly {
  slug: string;
  name: string;
  oneLine: string;
  bestFor: string;
}[] = [
  {
    slug: 'soloyolo-vs-portant',
    name: 'Portant',
    oneLine: 'Free browser generator plus a paid document-automation product.',
    bestFor: 'HubSpot-driven document workflows',
  },
  {
    slug: 'soloyolo-vs-invoice-generator-com',
    name: 'Invoice-Generator.com',
    oneLine: 'Large template catalogue, no-signup PDF download and a developer API.',
    bestFor: 'Many document types and API use',
  },
  {
    slug: 'soloyolo-vs-invoicemodo',
    name: 'InvoiceModo',
    oneLine: 'Free, browser-local generator with an India GST feature set.',
    bestFor: 'Indian GST invoices',
  },
  {
    slug: 'soloyolo-vs-zoho-invoice',
    name: 'Zoho Invoice',
    oneLine: 'Free-for-life hosted invoicing app with firm free-tier limits.',
    bestFor: 'Hosted recurring billing',
  },
  {
    slug: 'soloyolo-vs-wave',
    name: 'Wave',
    oneLine: 'Free-to-start invoicing and bookkeeping with paid Pro and add-ons.',
    bestFor: 'Invoicing plus a cloud ledger',
  },
  {
    slug: 'soloyolo-vs-refrens',
    name: 'Refrens',
    oneLine: 'Cloud sales workspace with an account and a free document allowance.',
    bestFor: 'Quotes, orders and online payments',
  },
  {
    slug: 'soloyolo-vs-upwork',
    name: 'Upwork',
    oneLine: 'Free cost-based rate calculator with marketplace contracts and hourly invoices.',
    bestFor: 'Finding contracts and tracking billable hours',
  },
  {
    slug: 'soloyolo-vs-salarybox',
    name: 'SalaryBox',
    oneLine:
      'Free rate calculator with an India benchmark, plus payroll tools and invoice templates.',
    bestFor: 'Indian rate benchmarking and payroll',
  },
  {
    slug: 'soloyolo-vs-bonsai-calculators',
    name: 'Bonsai Calculators',
    oneLine: 'Market benchmarks and billable-hours tools that lead into a paid client suite.',
    bestFor: 'Peer rate data and a paid client workflow',
  },
];

/**
 * Only the six named invoice-tool comparisons belong in the invoice roundup.
 * Keeping this list explicit stops a future calculator comparison from being
 * silently added to a list of invoice generators.
 */
const INVOICE_COMPARISON_SLUGS = [
  'soloyolo-vs-portant',
  'soloyolo-vs-invoice-generator-com',
  'soloyolo-vs-invoicemodo',
  'soloyolo-vs-zoho-invoice',
  'soloyolo-vs-wave',
  'soloyolo-vs-refrens',
] as const;

/**
 * Editorial roundup. Framed as "which tool fits which job", not a universal
 * ranking: we have not tested every product and say so on the page.
 */
export const INVOICE_ROUNDUP = {
  seoTitle: 'Best Free Invoice Generators in 2026: 7 Options Compared',
  description:
    'A factual comparison of seven free invoice generators: SoloYolo, Portant, Invoice-Generator.com, InvoiceModo, Zoho Invoice, Wave and Refrens. Criteria, limits and sources checked 12 December 2026.',
  h1: 'Best free invoice generators, compared by what they are good at',
  answer:
    'There is no single best free invoice generator for everyone. If you want a document without an account, compare SoloYolo, Portant free generator, Invoice-Generator.com and InvoiceModo. If you need a hosted system, compare Zoho Invoice, Wave and Refrens. Below is what each one actually offers, what “free” includes, and who each suits, checked against official pages on 12 December 2026.',
  checkedOn: CHECKED,
  criteria: [
    {
      heading: 'Can you start without an account?',
      body: 'For a one-off invoice, a signup step is real friction. SoloYolo, Portant free generator, Invoice-Generator.com download path and InvoiceModo all work without one. Zoho Invoice, Wave and Refrens require an account for their apps.',
    },
    {
      heading: 'Where does the document get made, and where does the data go?',
      body: 'SoloYolo and InvoiceModo state that generation happens in the browser with no server storage. Portant free generator says details never leave the browser. Invoice-Generator.com says it keeps no server copies of downloaded invoices but does not explicitly say where rendering happens. Zoho Invoice, Wave and Refrens are hosted services: your data lives in your account.',
    },
    {
      heading: 'What does “free” actually include?',
      body: 'SoloYolo has no document cap and no paid tier. Portant free generator is unlimited; its separate product has a 30-document free plan and paid tiers. Invoice-Generator.com web download is unlimited; its free API stops at 100 invoices a month. InvoiceModo free history is capped at 50 invoices and 200 clients. Zoho Invoice is free forever but capped at 500 invoices a year and two users. Wave Starter is $0 with unlimited invoices. Refrens current pages say 15 free documents a year.',
    },
    {
      heading: 'What else do you need around the invoice?',
      body: 'SoloYolo adds quotes, receipts, reminders, country guides and eight calculators. Invoice-Generator.com has the widest template catalogue and an API. Zoho Invoice, Wave and Refrens add hosted workflows such as recurring billing, bookkeeping, payments and sales documents.',
    },
  ],
  picks: [
    {
      name: 'soloyolo',
      bestFor: 'Documents plus the pricing maths, with no account',
      summary:
        'Four document generators, eight calculators and eight market guides. Everything runs in the browser with no signup and no document cap.',
      watch:
        'No cloud document history and no sending service; you save and send the PDF yourself.',
    },
    ...INVOICE_COMPARISON_SLUGS.map((slug) => {
      const item = COMPARISON_INDEX.find((entry) => entry.slug === slug);
      if (!item) throw new Error(`Missing invoice comparison: ${slug}`);
      return {
        name: item.name,
        bestFor: item.bestFor,
        summary: item.oneLine,
        watch:
          {
            Portant:
              'The automation product is separate from the free generator; paid tiers apply.',
            'Invoice-Generator.com':
              'Browser-only local history is lost if you clear browser data; sending needs an account.',
            InvoiceModo:
              'Local history is capped at 50 invoices and 200 clients; the Pro plan was not on sale when we checked.',
            'Zoho Invoice': 'Free tier caps at 500 invoices a year, two users and three projects.',
            Wave: 'An account is required; branding control, reminders and multiple users are Pro features.',
            Refrens:
              'An account is required and the free document allowance is small and inconsistently stated.',
          }[item.name] ?? '',
      };
    }),
  ],
  faqs: [
    {
      question: 'Which free invoice generator needs no signup?',
      answer:
        'SoloYolo, Portant free invoice generator, Invoice-Generator.com download path and InvoiceModo free workflow all work without an account. Zoho Invoice, Wave and Refrens require an account for their applications.',
    },
    {
      question: 'Which one keeps my invoice data in the browser?',
      answer:
        'SoloYolo and InvoiceModo state that generation happens locally with no server storage. Portant free generator says details never leave the browser. Invoice-Generator.com says it keeps no server copies of downloaded invoices, but does not explicitly state where rendering happens.',
    },
    {
      question: 'Is a free generator enough for a tax invoice?',
      answer:
        'Often, if you enter the right fields and rate yourself. SoloYolo has separate, sourced guides for eight markets with the fields each expects. A generator cannot decide which tax applies to your sale; check your own tax authority or an accountant.',
    },
    {
      question: 'How do I turn an invoice into a PDF?',
      answer:
        "SoloYolo prints the preview and you choose Save as PDF in the browser dialogue. Portant, InvoiceModo, Invoice-Generator.com, Zoho Invoice, Wave and Refrens offer direct PDF download or export in at least one of their paths; check each product's current plan before relying on a specific export route.",
    },
  ],
  sources: [
    { label: 'Portant pricing and free tools', url: 'https://portant.co/pricing' },
    { label: 'Invoice-Generator.com help', url: 'https://invoice-generator.com/help' },
    { label: 'InvoiceModo privacy', url: 'https://invoicemodo.com/privacy' },
    { label: 'Zoho Invoice pricing', url: 'https://www.zoho.com/us/invoice/pricing/' },
    { label: 'Wave pricing', url: 'https://www.waveapps.com/pricing' },
    { label: 'Refrens pricing', url: 'https://www.refrens.com/pricing' },
  ],
} as const;

/**
 * The "best freelance pricing calculators" intent is mostly answered by tools
 * that do not actually calculate a rate. We say so on the page rather than
 * pretending every free tool is equivalent. Each pick was verified on its
 * official page on 2026-12-12.
 */
export const PRICING_ROUNDUP = {
  seoTitle: 'Best Freelance Pricing Calculators: 7 Free Tools Compared',
  description:
    'Seven free freelance pricing tools compared by what they actually compute: income-goal rate calculators, billable-hours tools and market benchmarks. Facts checked 12 December 2026.',
  h1: 'Freelance pricing calculators: which ones actually calculate your rate?',
  answer:
    'Many tools labelled “freelance rate calculator” do something else. A market benchmark tells you what others charge; a billable-hours tool tells you what your chosen rate is worth. Only a handful turn your own income target, costs and hours into a rate. This page separates those three jobs and names free tools for each, checked against their official pages on 12 December 2026.',
  checkedOn: CHECKED,
  categories: [
    {
      heading: '1. Income-goal rate calculators',
      body: 'These take a target income, adjust for costs and the hours you can actually bill, and return a required hourly rate. They are the closest match to “what should I charge?”. SoloYolo Freelance Rate Calculator uses a target income, annual costs, working weeks, weekly hours, a non-billable share and a profit buffer; it deliberately does not model income tax. FreelanceRateLab also takes an estimated tax rate and grosses up the income target before adding expenses and a buffer. eInvoiceGenerator tool adds a tax rate, weeks off, utilisation and a buffer, and returns a recommended rate and a minimum viable rate. Harvest Advanced Hourly Rate Calculator takes a target income, working weeks, hours per week, billable share and annual expenses, and shows a break-even rate plus a recommended rate with a 20% buffer.',
    },
    {
      heading: '2. Billable-hours and effective-rate tools',
      body: 'FreshBooks free Billable Hours Calculator starts from an hourly rate you have already chosen. You enter time entries and a rounding rule, and it returns billable and non-billable hours, the amount to bill and your effective hourly rate. That is useful for checking what a rate is worth after unbilled time, but it cannot tell you what rate to set. The same applies to Bonsai free Billable Hours Calculator.',
    },
    {
      heading: '3. Market benchmarks',
      body: 'Bonsai Freelance Rates Explorer is a rate database built from reported freelance rates; you filter by role, skill, experience and location to see what others charge. Harvest Hourly Rate Calculator publishes benchmark ranges from anonymised customer data. Both answer “what does the market pay?”, not “what do I need to charge?”. A benchmark is a useful sanity check after you have calculated your own floor.',
    },
  ],
  picks: [
    {
      name: 'SoloYolo Freelance Rate Calculator',
      bestFor: 'A sustainable floor from your own income target and hours',
      summary:
        'Target income, annual costs, working weeks, weekly hours, non-billable share and profit buffer. Income tax is deliberately left out and stated on the page.',
      href: '/calculators/freelance-rate-calculator/',
      cost: 'Free, no account',
    },
    {
      name: 'SoloYolo Hourly Rate Calculator',
      bestFor: 'Converting a target annual figure into an hourly figure quickly',
      summary:
        'A narrower calculation than the freelance rate tool: it turns an annual target and a weekly schedule into an hourly figure before the non-billable adjustments.',
      href: '/calculators/hourly-rate-calculator/',
      cost: 'Free, no account',
    },
    {
      name: 'FreelanceRateLab Freelance Rate Calculator',
      bestFor: 'An income-goal rate that also grosses up for an estimated tax rate',
      summary:
        'Takes take-home income, billable efficiency, weekly hours, time off, monthly expenses, an estimated tax rate and a safety buffer; returns a required hourly rate and the hours behind it. The site states it runs in the browser with no signup.',
      href: 'https://freelanceratelab.com/',
      cost: 'Free, no signup',
    },
    {
      name: 'eInvoiceGenerator Freelance Rate Calculator',
      bestFor: 'Seeing a recommended rate alongside a minimum viable rate',
      summary:
        'Uses take-home pay, expenses, tax, weeks off, hours per week, utilisation and a buffer to return a recommended rate, a day rate and a minimum viable rate.',
      href: 'https://www.einvoicegenerator.com/tools/freelance-rate-calculator',
      cost: 'Free tool',
    },
    {
      name: 'Harvest Advanced Hourly Rate Calculator',
      bestFor: 'A break-even rate and a buffered recommendation side by side',
      summary:
        'Inputs are target annual income, working weeks, hours per week, billable percentage and annual expenses; the output is a break-even rate and a recommended rate with a 20% buffer.',
      href: 'https://www.getharvest.com/calculators/advanced-hourly-rate-calculator',
      cost: 'Free tool',
    },
    {
      name: 'Bonsai Freelance Rates Explorer',
      bestFor: 'Checking a rate against reported market rates',
      summary:
        'An interactive market-rate database filtered by role, skill, experience and location. It benchmarks what others charge; it does not compute a rate from your own costs and hours.',
      href: 'https://www.hellobonsai.com/rates/freelance',
      cost: 'Free public page',
    },
    {
      name: 'FreshBooks Billable Hours Calculator',
      bestFor: 'Checking what an already-chosen rate is actually worth',
      summary:
        'Enter time entries, your chosen hourly rate and a rounding rule to see billable and non-billable hours and an effective hourly rate. It does not set a rate for you.',
      href: 'https://www.freshbooks.com/tools/free-billable-hours-calculator',
      cost: 'Free tool',
    },
  ],
  faqs: [
    {
      question: 'What is a freelance rate calculator supposed to calculate?',
      answer:
        'A rate-setting calculator turns your own numbers into an hourly rate: a target income, your business costs, the weeks and hours you work, the share of those hours you can bill, and a buffer for lean months. Market databases and billable-hours tools answer different questions and are often labelled rate calculators too.',
    },
    {
      question: 'Do freelance rate calculators include income tax?',
      answer:
        "It depends on the tool. SoloYolo deliberately does not model income tax and says so on the page. FreelanceRateLab asks for an estimated tax rate and grosses up the income target before adding costs. Treat every result as a pre-tax or estimated figure according to the tool's own explanation.",
    },
    {
      question: 'Why is my hourly rate higher than I expected?',
      answer:
        "Mostly because of non-billable time. A 40-hour week with 40% non-billable work contains 24 billable hours, not 40. Adding annual costs and a buffer raises the figure further. SoloYolo's freelance rate page shows the billable hours behind its result so you can see where the number came from.",
    },
    {
      question: 'Can a market benchmark replace a rate calculation?',
      answer:
        'No. A benchmark tells you what other people report charging; it cannot tell you what you need to earn to cover your own costs and time. Use the benchmark as a sanity check after calculating your floor, not instead of it.',
    },
  ],
  sources: [
    { label: 'FreelanceRateLab calculator', url: 'https://freelanceratelab.com/' },
    {
      label: 'eInvoiceGenerator rate calculator',
      url: 'https://www.einvoicegenerator.com/tools/freelance-rate-calculator',
    },
    {
      label: 'Harvest advanced hourly rate calculator',
      url: 'https://www.getharvest.com/calculators/advanced-hourly-rate-calculator',
    },
    {
      label: 'Bonsai Freelance Rates Explorer',
      url: 'https://www.hellobonsai.com/rates/freelance',
    },
    {
      label: 'Bonsai billable hours calculator',
      url: 'https://www.hellobonsai.com/resources/billable-hours-calculator',
    },
    {
      label: 'Harvest hourly rate benchmark',
      url: 'https://www.getharvest.com/resources/hourly-rate-calculator',
    },
    {
      label: 'FreshBooks billable hours calculator',
      url: 'https://www.freshbooks.com/tools/free-billable-hours-calculator',
    },
  ],
} as const;
