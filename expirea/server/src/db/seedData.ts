/**
 * Seed records intentionally contain obviously fake [SAMPLE] values,
 * status: 'unverified', empty sources, and lastVerified: null.
 * Replace them only after verifying against official government sources.
 */
export const SEED_DOCUMENT_TYPES = [
  {
    slug: 'passport',
    name: 'Passport',
    category: 'Travel & Identity',
    region: 'India (Sample)',
    authority: '[SAMPLE] Official Passport Authority — replace with verified agency name',
    summary:
      '[SAMPLE] Placeholder guidance for passport expiry tracking. Replace all fields after verifying with official sources.',
    validityRule:
      '[SAMPLE] Example validity rule placeholder (not verified — do not rely on this text).',
    validityDays: null,
    renewalWindow:
      '[SAMPLE] Example renewal window placeholder — verify lead time on the official portal.',
    steps: [
      {
        order: 1,
        title: '[SAMPLE] Check official portal requirements',
        detail: '[SAMPLE] Confirm current renewal eligibility and rules directly from the official authority.',
      },
      {
        order: 2,
        title: '[SAMPLE] Gather required supporting items',
        detail: '[SAMPLE] Prepare only items requested by the official checklist (never upload ID scans to Expirea).',
      },
      {
        order: 3,
        title: '[SAMPLE] Submit application through official channel',
        detail: '[SAMPLE] Book appointment or submit online via the verified official website.',
      },
    ],
    requiredItems: [
      '[SAMPLE] Placeholder item A — verify officially',
      '[SAMPLE] Placeholder item B — verify officially',
    ],
    fee: {
      amount: null,
      currency: 'INR',
      notes: '[SAMPLE] Fee not yet verified — check official source.',
    },
    sources: [],
    lastVerified: null,
    status: 'unverified' as const,
    archived: false,
  },
  {
    slug: 'driving-licence',
    name: 'Driving Licence',
    category: 'Transport',
    region: 'India (Sample)',
    authority: '[SAMPLE] Regional Transport Authority — replace with verified state authority',
    summary:
      '[SAMPLE] Placeholder guidance for driving licence renewal rules. Rules may vary by region and age bracket.',
    validityRule:
      '[SAMPLE] Example validity rule placeholder (not verified — verify for your state/category).',
    validityDays: null,
    renewalWindow:
      '[SAMPLE] Example renewal window placeholder — check official transport authority guidance.',
    steps: [
      {
        order: 1,
        title: '[SAMPLE] Verify licence category and state rules',
        detail: '[SAMPLE] Check whether private or commercial renewal rules apply officially.',
      },
      {
        order: 2,
        title: '[SAMPLE] Complete required forms and checks',
        detail: '[SAMPLE] Follow official medical or documentation instructions if applicable.',
      },
      {
        order: 3,
        title: '[SAMPLE] Track official processing status',
        detail: '[SAMPLE] Record only your new issue and expiry dates in Expirea.',
      },
    ],
    requiredItems: [
      '[SAMPLE] Placeholder application form — verify officially',
      '[SAMPLE] Placeholder address proof — verify officially',
    ],
    fee: {
      amount: null,
      currency: 'INR',
      notes: '[SAMPLE] Fee not yet verified — check official source.',
    },
    sources: [],
    lastVerified: null,
    status: 'unverified' as const,
    archived: false,
  },
  {
    slug: 'vehicle-pollution-certificate',
    name: 'Vehicle Pollution Certificate',
    category: 'Transport',
    region: 'India (Sample)',
    authority: '[SAMPLE] Authorised Emission Testing Centre / Transport Department',
    summary:
      '[SAMPLE] Placeholder guidance for vehicle emission / pollution certificate checks. Replace with verified local rules.',
    validityRule:
      '[SAMPLE] Example validity rule placeholder (not verified — varies by vehicle type and fuel).',
    validityDays: null,
    renewalWindow:
      '[SAMPLE] Example renewal window placeholder — check official transport guidelines.',
    steps: [
      {
        order: 1,
        title: '[SAMPLE] Locate an authorised testing centre',
        detail: '[SAMPLE] Verify authorisation via the official transport department directory.',
      },
      {
        order: 2,
        title: '[SAMPLE] Complete emission test',
        detail: '[SAMPLE] Confirm test receipt displays the updated expiry date.',
      },
    ],
    requiredItems: [
      '[SAMPLE] Vehicle present for inspection — verify officially',
      '[SAMPLE] Previous certificate if requested — verify officially',
    ],
    fee: {
      amount: null,
      currency: 'INR',
      notes: '[SAMPLE] Fee not yet verified — check official source.',
    },
    sources: [],
    lastVerified: null,
    status: 'unverified' as const,
    archived: false,
  },
  {
    slug: 'vehicle-insurance',
    name: 'Vehicle Insurance',
    category: 'Transport',
    region: 'India (Sample)',
    authority: '[SAMPLE] Licensed Insurer / Insurance Regulator (verify officially)',
    summary:
      '[SAMPLE] Placeholder guidance for motor insurance policy expiry tracking. Always verify terms on your insurer policy.',
    validityRule:
      '[SAMPLE] Example validity rule placeholder (not verified — depends on policy term chosen).',
    validityDays: null,
    renewalWindow:
      '[SAMPLE] Example renewal window placeholder — check your policy schedule for renewal terms.',
    steps: [
      {
        order: 1,
        title: '[SAMPLE] Review current policy coverage',
        detail: '[SAMPLE] Compare official insurer renewal terms before the policy lapses.',
      },
      {
        order: 2,
        title: '[SAMPLE] Renew and save updated policy dates',
        detail: '[SAMPLE] Store only the expiry date in Expirea, never the policy number.',
      },
    ],
    requiredItems: [
      '[SAMPLE] Policy summary details (kept privately with your insurer)',
      '[SAMPLE] Inspection if requested after a lapse — verify with insurer',
    ],
    fee: {
      amount: null,
      currency: 'INR',
      notes: '[SAMPLE] Premium varies by insurer and coverage — not yet verified.',
    },
    sources: [],
    lastVerified: null,
    status: 'unverified' as const,
    archived: false,
  },
  {
    slug: 'income-certificate',
    name: 'Income Certificate',
    category: 'Civic & Revenue',
    region: 'State-specific (Sample)',
    authority: '[SAMPLE] Local Revenue / State e-District Office — verify for your state',
    summary:
      '[SAMPLE] Placeholder guidance for income certificate validity and renewal. Rules differ by state.',
    validityRule:
      '[SAMPLE] Example validity rule placeholder (not verified — check state revenue authority).',
    validityDays: null,
    renewalWindow:
      '[SAMPLE] Example renewal window placeholder — verify lead time for scholarship or scheme deadlines.',
    steps: [
      {
        order: 1,
        title: '[SAMPLE] Confirm your state e-District portal',
        detail: '[SAMPLE] Locate the official state portal before gathering documents.',
      },
      {
        order: 2,
        title: '[SAMPLE] Submit supporting declarations',
        detail: '[SAMPLE] Follow official income declaration requirements.',
      },
    ],
    requiredItems: [
      '[SAMPLE] Placeholder identity/address item — verify officially',
      '[SAMPLE] Placeholder income proof item — verify officially',
    ],
    fee: {
      amount: null,
      currency: 'INR',
      notes: '[SAMPLE] Fee not yet verified — check official state portal.',
    },
    sources: [],
    lastVerified: null,
    status: 'unverified' as const,
    archived: false,
  },
  {
    slug: 'voter-id',
    name: 'Voter ID',
    category: 'Civic & Identity',
    region: 'India (Sample)',
    authority: '[SAMPLE] Election Authority — replace with verified official commission name',
    summary:
      '[SAMPLE] Placeholder guidance for voter registration updates and card details. Never enter EPIC numbers in Expirea.',
    validityRule:
      '[SAMPLE] Example validity rule placeholder (not verified — check official election portal).',
    validityDays: null,
    renewalWindow:
      '[SAMPLE] Example update window placeholder — verify revision schedules on the official portal.',
    steps: [
      {
        order: 1,
        title: '[SAMPLE] Check official electoral roll status',
        detail: '[SAMPLE] Use only the official election authority portal for status checks.',
      },
      {
        order: 2,
        title: '[SAMPLE] Request corrections if needed',
        detail: '[SAMPLE] Submit official update forms when your address or details change.',
      },
    ],
    requiredItems: [
      '[SAMPLE] Placeholder residence proof — verify officially',
      '[SAMPLE] Placeholder photograph requirement — verify officially',
    ],
    fee: {
      amount: null,
      currency: 'INR',
      notes: '[SAMPLE] Fee not yet verified — check official source.',
    },
    sources: [],
    lastVerified: null,
    status: 'unverified' as const,
    archived: false,
  },
];
