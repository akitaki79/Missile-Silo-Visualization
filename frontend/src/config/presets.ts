/**
 * Missile presets by TARGET country: the weapons another state could use against that
 * country's silos, and the silo hardness assumed for it. Every value cites its own source,
 * shown in the Missile section's source table.
 *
 * Lethal radius: Lawrence (2026)'s published values where his paper gives them (Chinese
 * silos); otherwise computed from yield and the assumed hardness with the Davis &
 * Schilling (1973) formula (sim/lethalRadius.ts), so the input stays traceable.
 * Reliability: no public source splits delivery vs warhead reliability per system, so
 * every preset uses Lawrence's 0.95 / 0.95 default.
 */
import { lethalRadiusM } from '@/sim/lethalRadius'
import type { Citation, HintPart, MissilePreset, NumericField, SourceLink } from '@/types'

/**
 * Sources. `short` is the one name a source goes by everywhere in the UI: "Author (Year)".
 * `label` is the full title, shown on hover. Links are DOIs wherever one exists (checked
 * against Crossref); CSIS pages and the Leitenberg report have none.
 */
const SRC = {
  lawrence: {
    short: 'Lawrence (2026)',
    label: 'Lawrence, Contemporary Security Policy 47(2), 2026',
    url: 'https://doi.org/10.1080/13523260.2025.2596143',
  },
  davisSchilling: {
    short: 'Davis & Schilling (1973)',
    label: 'Davis & Schilling, Journal of Conflict Resolution 17(2), 1973',
    url: 'https://doi.org/10.1177/002200277301700203',
  },
  sipri2026: {
    short: 'SIPRI (2026)',
    label: 'SIPRI Yearbook 2026, ch. 8: World nuclear forces',
    url: 'https://doi.org/10.1093/9780197923214.003.0008',
  },
  csisD5: {
    short: 'CSIS Missile Threat',
    label: 'CSIS Missile Threat: Trident II D5',
    url: 'https://missilethreat.csis.org/missile/trident/',
  },
  csisSs18: {
    short: 'CSIS Missile Threat',
    label: 'CSIS Missile Threat: R-36M (SS-18)',
    url: 'https://missilethreat.csis.org/missile/ss-18/',
  },
  csisDf41: {
    short: 'CSIS Missile Threat',
    label: 'CSIS Missile Threat: DF-41',
    url: 'https://missilethreat.csis.org/missile/df-41/',
  },
  csisDf5: {
    short: 'CSIS Missile Threat',
    label: 'CSIS Missile Threat: DF-5',
    url: 'https://missilethreat.csis.org/missile/df-5ab/',
  },
  csisSsn23: {
    short: 'CSIS Missile Threat',
    label: 'CSIS Missile Threat: R-29RM, citing Podvig (2001), pp. 335–337',
    url: 'https://missilethreat.csis.org/missile/ss-n-23/',
  },
  lieberPress: {
    short: 'Lieber & Press (2017)',
    label: 'Lieber & Press, International Security 41(4), 2017',
    url: 'https://doi.org/10.1162/ISEC_a_00273',
  },
  lieberPressAppendix: {
    short: 'Lieber, Press & Chipman (2017)',
    label: 'Lieber, Press & Chipman, technical appendix, 2017',
    url: 'https://doi.org/10.7910/DVN/NKZJVT',
  },
  notebookUS: {
    short: 'Kristensen et al. (2026)',
    label: 'Nuclear Notebook: United States nuclear weapons, 2026',
    url: 'https://doi.org/10.1080/00963402.2026.2633029',
  },
  notebookRussia: {
    short: 'Kristensen et al. (2026)',
    label: 'Nuclear Notebook: Russian nuclear weapons, 2026',
    url: 'https://doi.org/10.1080/00963402.2026.2659527',
  },
  notebookChina: {
    short: 'Kristensen et al. (2026)',
    label: 'Nuclear Notebook: Chinese nuclear weapons, 2026',
    url: 'https://doi.org/10.1080/00963402.2026.2691662',
  },
  snyder: {
    short: 'Snyder (2024)',
    label: 'Snyder, Science & Global Security 32, 2024',
    url: 'https://doi.org/10.1080/08929882.2024.2393537',
  },
  podvig: {
    short: 'Podvig (2008)',
    label: 'Podvig, International Security 33(1), 2008',
    url: 'https://doi.org/10.1162/isec.2008.33.1.118',
  },
  leitenberg: {
    short: 'Leitenberg',
    label: 'Leitenberg, US Counterforce Nuclear Weapon Capabilities',
    url: 'https://dgi.umd.edu/sites/default/files/2026-07/file_LeitenbergUSCounterforceNuclearWeaponCapabilities_Accessible_07212026.pdf',
  },
} satisfies Record<string, SourceLink>

/** The computed lethal radius's source: the formula, not a published value. */
export const LR_FORMULA_SOURCE: SourceLink = SRC.davisSchilling

const at = (source: SourceLink, where?: string): Citation => ({ source, where })
/** A citation inside a note, shown as a link. */
const cite = (source: SourceLink): HintPart => ({ text: source.short ?? source.label, source })

export interface PresetSet {
  /** Who would be attacking silos in this country. */
  attacker: string
  /** Silo hardness assumed for computed lethal radii, and why; sources named are links. */
  hardnessPsi: number
  hardnessNote: HintPart[]
  presets: MissilePreset[]
}

const lr = (yieldKt: number, psi: number) => Math.round(lethalRadiusM(yieldKt, psi))

/** A preset whose lethal radius is computed from yield and the set's hardness. */
function computed(
  id: string,
  label: string,
  psi: number,
  yieldKt: number,
  yieldCite: Citation,
  cepM: number,
  cepCite: Citation,
  note?: HintPart[],
): MissilePreset {
  return {
    id,
    label,
    yieldKt,
    cepM,
    lethalRadiusM: lr(yieldKt, psi),
    cites: { yieldKt: yieldCite, cepM: cepCite },
    note,
  }
}

const CHINA_PSI = 1500
const RUSSIA_PSI = 1500
const USA_PSI = 2000

const W87_NOTE: HintPart[] = [cite(SRC.lieberPressAppendix), ' give a 90 m CEP instead.']

const CHINA: PresetSet = {
  attacker: 'the United States',
  hardnessPsi: CHINA_PSI,
  hardnessNote: [
    'No public estimate for the new silos. ',
    cite(SRC.snyder),
    ' assumes nothing below 1,500 psi, which matches the 179 m lethal radius ',
    cite(SRC.lawrence),
    ' uses for the W76.',
  ],
  presets: [
    {
      id: 'd5-w76',
      label: 'Trident II D5 / W76',
      yieldKt: 100,
      cepM: 90,
      lethalRadiusM: 179,
      cites: {
        yieldKt: at(SRC.lawrence, 'Tables 1 and 3'),
        cepM: at(SRC.lawrence, 'Tables 1 and 3'),
        lethalRadiusM: at(SRC.lawrence, 'Tables 1 and 3'),
      },
    },
    {
      id: 'd5-w88',
      label: 'Trident II D5 / W88',
      yieldKt: 455,
      cepM: 90,
      lethalRadiusM: 296,
      cites: {
        yieldKt: at(SRC.lawrence, 'Tables 1 and 3'),
        cepM: at(SRC.lawrence, 'Tables 1 and 3'),
        lethalRadiusM: at(SRC.lawrence, 'Tables 1 and 3'),
      },
    },
    {
      id: 'degraded',
      label: 'Degraded accuracy (W76)',
      yieldKt: 100,
      cepM: 120,
      lethalRadiusM: 179,
      cites: {
        yieldKt: at(SRC.lawrence, 'Tables 1 and 3'),
        cepM: at(SRC.lawrence, 'Table 5'),
        lethalRadiusM: at(SRC.lawrence, 'Tables 1 and 3'),
      },
    },
    computed(
      'mm3-w87-cn',
      'Minuteman III / W87',
      CHINA_PSI,
      300,
      at(SRC.notebookUS, 'Table 1'),
      120,
      at(SRC.snyder, 'Table 8'),
      W87_NOTE,
    ),
    computed(
      'mm3-w78-cn',
      'Minuteman III / W78',
      CHINA_PSI,
      335,
      at(SRC.notebookUS, 'Table 1'),
      120,
      at(SRC.lieberPressAppendix, 'Table A1'),
    ),
  ],
}

export const PRESETS_BY_COUNTRY: Record<string, PresetSet> = {
  China: CHINA,
  Russia: {
    attacker: 'the United States',
    hardnessPsi: RUSSIA_PSI,
    hardnessNote: [
      'Soviet archival data: SS-18/SS-19 silos at most 1,500 psi, others 900 or 450; some US ' +
        'studies assume 3,000+ (',
      cite(SRC.podvig),
      '; ',
      cite(SRC.lieberPress),
      ').',
    ],
    presets: [
      computed(
        'd5-w76-ru',
        'Trident II D5 / W76-1',
        RUSSIA_PSI,
        90,
        at(SRC.sipri2026),
        90,
        at(SRC.csisD5),
      ),
      computed(
        'd5-w88-ru',
        'Trident II D5 / W88',
        RUSSIA_PSI,
        455,
        at(SRC.sipri2026),
        90,
        at(SRC.lieberPress),
      ),
      computed(
        'mm3-w87-ru',
        'Minuteman III / W87',
        RUSSIA_PSI,
        300,
        at(SRC.notebookUS, 'Table 1'),
        120,
        at(SRC.snyder, 'Table 8'),
        W87_NOTE,
      ),
      computed(
        'mm3-w78-ru',
        'Minuteman III / W78',
        RUSSIA_PSI,
        335,
        at(SRC.notebookUS, 'Table 1'),
        120,
        at(SRC.lieberPressAppendix, 'Table A1'),
      ),
    ],
  },
  'United States': {
    attacker: 'Russia or China',
    hardnessPsi: USA_PSI,
    hardnessNote: [
      'Minuteman silos were hardened to 2,000 psi by 1979 (',
      cite(SRC.snyder),
      '; ',
      cite(SRC.leitenberg),
      ').',
    ],
    presets: [
      computed(
        'ss18-us',
        'SS-18 (R-36M2)',
        USA_PSI,
        800,
        at(SRC.notebookRussia, 'Table 1'),
        500,
        at(SRC.csisSs18),
        [cite(SRC.snyder), ' gives a 120 m CEP instead, used by the SS-18 (120 m CEP) preset.'],
      ),
      computed(
        'df41-us',
        'DF-41',
        USA_PSI,
        425,
        at(SRC.notebookChina, 'Table 1'),
        100,
        at(SRC.csisDf41),
      ),
      computed(
        'df5b-us',
        'DF-5B',
        USA_PSI,
        425,
        at(SRC.notebookChina, 'Table 1'),
        300,
        at(SRC.csisDf5),
      ),
      computed(
        'ss18-snyder-us',
        'SS-18 (120 m CEP)',
        USA_PSI,
        800,
        at(SRC.notebookRussia, 'Table 1'),
        120,
        at(SRC.snyder, 'Table 8'),
        [cite(SRC.snyder), ' notes this CEP may not reflect current capability.'],
      ),
      computed(
        'sineva-us',
        'Sineva (SLBM)',
        USA_PSI,
        100,
        at(SRC.notebookRussia, 'Table 1'),
        500,
        at(SRC.csisSsn23),
        ['CEP published for the original R-29RM, not the upgrade.'],
      ),
    ],
  },
}

/**
 * Presets in display order: by name. (The data order is kept: each set's first preset is
 * its country's default.)
 */
export function byName(presets: MissilePreset[]): MissilePreset[] {
  return [...presets].sort((a, b) =>
    a.label.localeCompare(b.label, 'en', { numeric: true, sensitivity: 'base' }),
  )
}

/** Presets for silos in `country`; falls back to the China set (Lawrence) if unknown. */
export function presetSetFor(country: string | undefined): PresetSet {
  return (country && PRESETS_BY_COUNTRY[country]) || CHINA
}

/** A preset sets only these two; everything else stays as the user left it. */
const MATCH_FIELDS = ['cepM', 'lethalRadiusM'] as const

/** The preset whose values equal the current ones, if any. */
export function matchPreset(
  presets: MissilePreset[],
  values: Partial<Record<NumericField, number>>,
): MissilePreset | undefined {
  return presets.find((p) => MATCH_FIELDS.every((f) => p[f] === values[f]))
}
