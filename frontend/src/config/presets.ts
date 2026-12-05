/**
 * Missile presets by TARGET country: the weapons another state could use against that
 * country's silos, and the silo hardness assumed for it. Every number cites a source.
 *
 * Lethal radius: Lawrence (2026)'s published values where his paper gives them (Chinese
 * silos); otherwise computed from yield and the assumed hardness with the Davis &
 * Schilling (1973) formula (sim/lethalRadius.ts), so the input stays traceable.
 * Reliability: no public source splits delivery vs warhead reliability per system, so
 * every preset uses Lawrence's 0.95 / 0.95 default.
 */
import { lethalRadiusM } from '@/sim/lethalRadius'
import type { MissilePreset, NumericField, SourceLink } from '@/types'

const SRC = {
  lawrence: {
    short: 'Lawrence 2026',
    label: 'Lawrence (2026)',
    url: 'https://doi.org/10.1080/13523260.2025.2596143',
  },
  sipri2026: {
    short: 'SIPRI 2026',
    label: 'SIPRI Yearbook 2026, ch. 8',
    url: 'https://www.sipri.org/sites/default/files/YB26%2008%20World%20Nuclear%20Forces.pdf',
  },
  csisMm3: {
    short: 'CSIS',
    label: 'CSIS Missile Threat: Minuteman III',
    url: 'https://missilethreat.csis.org/missile/minuteman-iii/',
  },
  csisD5: {
    short: 'CSIS',
    label: 'CSIS Missile Threat: Trident II D5',
    url: 'https://missilethreat.csis.org/missile/trident/',
  },
  csisSs18: {
    short: 'CSIS',
    label: 'CSIS Missile Threat: R-36M (SS-18)',
    url: 'https://missilethreat.csis.org/missile/ss-18/',
  },
  csisDf41: {
    short: 'CSIS',
    label: 'CSIS Missile Threat: DF-41',
    url: 'https://missilethreat.csis.org/missile/df-41/',
  },
  csisDf5: {
    short: 'CSIS',
    label: 'CSIS Missile Threat: DF-5',
    url: 'https://missilethreat.csis.org/missile/df-5ab/',
  },
  lieberPress: {
    short: 'Lieber & Press 2017',
    label: 'Lieber & Press, International Security 41(4), 2017',
    url: 'https://www.belfercenter.org/sites/default/files/pantheon_files/files/publication/isec_a_00273_LieberPress.pdf',
  },
  notebookRussia: {
    short: 'Kristensen et al. 2026',
    label: 'Nuclear Notebook: Russian nuclear weapons 2026',
    url: 'https://thebulletin.org/wp-content/uploads/2026/05/rbul_a_2659527_t0001-full.pdf',
  },
  notebookChina: {
    short: 'Kristensen et al. 2026',
    label: 'Nuclear Notebook: Chinese nuclear weapons 2026',
    url: 'https://thebulletin.org/wp-content/uploads/2026/07/rbul_a_2691662_t0001.pdf',
  },
  snyder: {
    short: 'Snyder 2024',
    label: 'Snyder, Science & Global Security 32 (2024)',
    url: 'https://scienceandglobalsecurity.org/archive/sgs32snyder.pdf',
  },
  podvig: {
    short: 'Podvig 2008',
    label: 'Podvig, International Security 33(1), 2008',
    url: 'https://russianforces.org/podvig/2008/06/the_window_of_vulnerability_that_wasnt.html',
  },
  notebookUS: {
    short: 'Kristensen et al. 2026',
    label: 'Nuclear Notebook: United States nuclear weapons 2026',
    url: 'https://thebulletin.org/wp-content/uploads/2026/03/rbul_a_2633029_t0001.pdf',
  },
  lieberPressAppendix: {
    short: 'Lieber, Press & Chipman 2017',
    label: 'Lieber, Press & Chipman, technical appendix (2017), Table A1',
    url: 'https://doi.org/10.7910/DVN/NKZJVT',
  },
  csisSsn23: {
    short: 'Podvig 2001 (via CSIS)',
    label: 'CSIS Missile Threat: R-29RM, citing Podvig (2001), pp. 335–337',
    url: 'https://missilethreat.csis.org/missile/ss-n-23/',
  },
  leitenberg: {
    short: 'Leitenberg',
    label: 'Leitenberg, US Counterforce Nuclear Weapon Capabilities',
    url: 'https://dgi.umd.edu/sites/default/files/2026-07/file_LeitenbergUSCounterforceNuclearWeaponCapabilities_Accessible_07212026.pdf',
  },
} satisfies Record<string, SourceLink>

export interface PresetSet {
  /** Who would be attacking silos in this country, for the hint. */
  attacker: string
  /** Silo hardness assumed for computed lethal radii. */
  hardnessPsi: number
  hardnessNote: string
  hardnessSources: SourceLink[]
  presets: MissilePreset[]
  /** Systems with no public CEP, so no preset (said in the hint). */
  missing?: string
}

const lr = (yieldKt: number, psi: number) => Math.round(lethalRadiusM(yieldKt, psi))

function computed(
  id: string,
  label: string,
  yieldKt: number,
  cepM: number,
  psi: number,
  sources: SourceLink[],
  hint?: string,
): MissilePreset {
  return {
    id,
    label,
    yieldKt,
    cepM,
    lethalRadiusM: lr(yieldKt, psi),
    hint:
      hint ?? `${yieldKt} kt; lethal radius from yield vs ${psi.toLocaleString('en-US')} psi silos`,
    source: `${label}: ${yieldKt} kt, CEP ${cepM} m; LR from yield vs ${psi.toLocaleString('en-US')} psi (Davis & Schilling)`,
    sources,
  }
}

const CHINA_PSI = 1500
const RUSSIA_PSI = 1500
const USA_PSI = 2000

const CHINA: PresetSet = {
  attacker: 'United States',
  hardnessPsi: CHINA_PSI,
  hardnessNote:
    'No public estimate for the new silos; Snyder assumes nothing below 1,500 psi, which matches Lawrence’s 179 m for the W76',
  hardnessSources: [SRC.snyder],
  presets: [
    {
      id: 'd5-w76',
      label: 'Trident II D5 / W76',
      yieldKt: 100,
      cepM: 90,
      lethalRadiusM: 179,
      hint: '100 kt. All values from Lawrence (2026), Tables 1 and 3',
      source: 'Lawrence (2026), Tables 1 & 3: 100 kt, CEP 90 m, LR 179 m',
      sources: [SRC.lawrence],
    },
    {
      id: 'd5-w88',
      label: 'Trident II D5 / W88',
      yieldKt: 455,
      cepM: 90,
      lethalRadiusM: 296,
      hint: '455 kt. All values from Lawrence (2026), Tables 1 and 3',
      source: 'Lawrence (2026), Tables 1 & 3: 455 kt, CEP 90 m, LR 296 m',
      sources: [SRC.lawrence],
    },
    {
      id: 'degraded',
      label: 'Degraded accuracy (W76)',
      yieldKt: 100,
      cepM: 120,
      lethalRadiusM: 179,
      hint: 'Lawrence (2026), Table 5: the W76 with a 120 m CEP',
      source: 'Lawrence (2026), Table 5: CEP 120 m; other values as the W76',
      sources: [SRC.lawrence],
    },
    computed(
      'mm3-w87-cn',
      'Minuteman III / W87',
      300,
      120,
      CHINA_PSI,
      [SRC.notebookUS, SRC.snyder],
      '300 kt. CEP 120 m per Snyder; Lieber & Press use 90 m',
    ),
    computed('mm3-w78-cn', 'Minuteman III / W78', 335, 120, CHINA_PSI, [
      SRC.notebookUS,
      SRC.lieberPressAppendix,
    ]),
  ],
  missing: 'Sentinel (W87-1): no public yield or CEP',
}

export const PRESETS_BY_COUNTRY: Record<string, PresetSet> = {
  China: CHINA,
  Russia: {
    attacker: 'United States',
    hardnessPsi: RUSSIA_PSI,
    hardnessNote:
      'Soviet archival data: SS-18/SS-19 silos at most 1,500 psi (others 900 or 450); some US studies assume 3,000+',
    hardnessSources: [SRC.podvig, SRC.lieberPress],
    presets: [
      computed('d5-w76-ru', 'Trident II D5 / W76-1', 90, 90, RUSSIA_PSI, [
        SRC.sipri2026,
        SRC.csisD5,
      ]),
      computed('d5-w88-ru', 'Trident II D5 / W88', 455, 90, RUSSIA_PSI, [
        SRC.sipri2026,
        SRC.lieberPress,
      ]),
      computed(
        'mm3-w87-ru',
        'Minuteman III / W87',
        300,
        120,
        RUSSIA_PSI,
        [SRC.notebookUS, SRC.snyder],
        '300 kt. CEP 120 m per Snyder; Lieber & Press use 90 m',
      ),
      computed('mm3-w78-ru', 'Minuteman III / W78', 335, 120, RUSSIA_PSI, [
        SRC.notebookUS,
        SRC.lieberPressAppendix,
      ]),
    ],
  },
  'United States': {
    attacker: 'Russia or China',
    hardnessPsi: USA_PSI,
    hardnessNote: 'Minuteman silos were hardened to 2,000 psi by 1979',
    hardnessSources: [SRC.snyder, SRC.leitenberg],
    presets: [
      computed(
        'ss18-us',
        'SS-18 (R-36M2)',
        800,
        500,
        USA_PSI,
        [SRC.notebookRussia, SRC.csisSs18],
        '800 kt. CEP 500 m per CSIS; Snyder (2024) uses 120 m',
      ),
      computed('df41-us', 'DF-41', 425, 100, USA_PSI, [SRC.notebookChina, SRC.csisDf41]),
      computed('df5b-us', 'DF-5B', 425, 300, USA_PSI, [SRC.notebookChina, SRC.csisDf5]),
      // Snyder's SS-18 CEP; he notes it is not known whether it reflects current capability.
      computed(
        'ss18-snyder-us',
        'SS-18 (Snyder 2024)',
        800,
        120,
        USA_PSI,
        [SRC.snyder, SRC.notebookRussia],
        'Snyder’s CEP; he notes it may not reflect current capability',
      ),
      // CEP published for the original R-29RM; none public for the Sineva/Layner upgrade.
      computed(
        'sineva-us',
        'Sineva (SLBM)',
        100,
        500,
        USA_PSI,
        [SRC.notebookRussia, SRC.csisSsn23],
        '100 kt. CEP published for the original R-29RM, not the upgrade',
      ),
    ],
    missing: 'Yars, Sarmat, DF-31A/AG, DF-31B and JL-3: no public CEP',
  },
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
