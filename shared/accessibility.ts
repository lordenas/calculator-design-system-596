/**
 * Accessibility profile IDs (internal). User-facing labels come from i18n.
 */
export const A11Y_PROFILE_IDS = [
  "EN301549_WCAG21_AA",
  "UK_WCAG21_AA",
  "SECTION508_WCAG21_AA",
  "WCAG21_AA_AR",
  "WCAG21_AA_CIS",
  "WCAG21_AA_FA",
  "WCAG21_AA_DEFAULT",
] as const;

export type A11yProfileId = (typeof A11Y_PROFILE_IDS)[number];

/** Country code to default accessibility profile. */
const COUNTRY_TO_PROFILE: Record<string, A11yProfileId> = {
  // EU
  de: "EN301549_WCAG21_AA",
  fr: "EN301549_WCAG21_AA",
  es: "EN301549_WCAG21_AA",
  pl: "EN301549_WCAG21_AA",
  nl: "EN301549_WCAG21_AA",
  se: "EN301549_WCAG21_AA",
  // UK
  uk: "UK_WCAG21_AA",
  // US
  us: "SECTION508_WCAG21_AA",
  // Arabic Gulf / North Africa
  ae: "WCAG21_AA_AR",
  sa: "WCAG21_AA_AR",
  qa: "WCAG21_AA_AR",
  eg: "WCAG21_AA_AR",
  // CIS
  ru: "WCAG21_AA_CIS",
  by: "WCAG21_AA_CIS",
  kz: "WCAG21_AA_CIS",
  uz: "WCAG21_AA_CIS",
  ua: "WCAG21_AA_CIS",
  // Iran
  iran: "WCAG21_AA_FA",
  // India, Brazil, global fallback
  in: "WCAG21_AA_DEFAULT",
  br: "WCAG21_AA_DEFAULT",
  global: "WCAG21_AA_DEFAULT",
};

export function getDefaultA11yProfile(country: string): A11yProfileId {
  return COUNTRY_TO_PROFILE[country] ?? "WCAG21_AA_DEFAULT";
}

export function isA11yProfileId(value: string): value is A11yProfileId {
  return A11Y_PROFILE_IDS.includes(value as A11yProfileId);
}
