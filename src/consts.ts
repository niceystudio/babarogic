// Site-wide constants. Single source of truth for outward links.

/** Cal.com booking link — the primary conversion action of the marketing site. */
export const CAL_URL = 'https://cal.com/babarogic';

export const EMAIL = 'goran@babarogic.com';

/** Public profiles, for structured data: they tell search engines these are all the same Goran. */
export const PROFILES = [
  'https://www.linkedin.com/in/babarogic/',
  'https://github.com/babarogic',
  'https://contra.com/babarogic',
  'https://www.toptal.com/designers/resume/goran-babarogic',
];

/** GitHub username — drives the contribution graph on the homepage. */
export const GITHUB_USER = 'babarogic';

/** Google Tag Manager container. GA4 (G-4YVPQETCSG) is a tag inside it, so never
    add the gtag.js snippet to the site as well: pageviews would count twice. */
export const GTM_ID = 'GTM-KS4HZMP';

/** Nicey, the studio site. */
export const NICEY_SITE = 'https://nicey.studio';
