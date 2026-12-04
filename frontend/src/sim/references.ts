/**
 * Sources the simulation implements. Every sim module's header cites one of these
 * by key and names the formula it implements. DOIs checked against Crossref.
 */
export interface Reference {
  short: string
  full: string
  url: string
}

export const REFERENCES = {
  davisSchilling1973: {
    short: 'Davis & Schilling (1973)',
    full:
      'Lynn Etheridge Davis and Warner R. Schilling, "All You Ever Wanted to Know About ' +
      'MIRV and ICBM Calculations But Were Not Cleared to Ask," Journal of Conflict ' +
      'Resolution 17(2): 207–242, 1973.',
    url: 'https://doi.org/10.1177/002200277301700203',
  },
  lawrence2026: {
    short: 'Lawrence (2026)',
    full:
      'Christopher Lawrence, "The balance of nuclear humility: Techno-optimism, complexity, ' +
      'and the perils of nuclear primacy," Contemporary Security Policy 47(2): 619–654, 2026.',
    url: 'https://doi.org/10.1080/13523260.2025.2596143',
  },
} as const satisfies Record<string, Reference>

export type ReferenceKey = keyof typeof REFERENCES
