import type { Locale } from '@/config/app';
import { DEFAULT_LOCALE, LOCALES } from '@/config/app';

/**
 * i18n scaffold (spec §4): English is complete and live; Hindi and Bengali are
 * typed against the same key set and fall back to English for any key they do
 * not translate yet. Adding a language is therefore "fill in a Partial".
 */

export const en = {
  'common.appName': 'CycleSense',
  'common.discreetName': 'Daily Notes',
  'common.tagline': 'Gentle cycle tracking and a kind look at your daily diet.',
  'common.save': 'Save',
  'common.saving': 'Saving…',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.loading': 'Loading…',
  'common.today': 'Today',
  'common.yesterday': 'Yesterday',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.optional': 'optional',
  'common.somethingWrong': 'Something went wrong. Please try again.',

  'nav.dashboard': 'Dashboard',
  'nav.calendar': 'Calendar',
  'nav.log': 'Log day',
  'nav.food': 'Food',
  'nav.insights': 'Insights',
  'nav.plan': 'Plan',
  'nav.settings': 'Settings',
  'nav.about': 'About',
  'nav.privacy': 'Privacy',
  'nav.dietScore': 'Diet score',
  'nav.signOut': 'Sign out',

  'landing.title': 'Understand your cycle. Eat a little better. Feel supported.',
  'landing.subtitle':
    'A private, gentle space to track your period, notice patterns, and get a kind, transparent diet score built around everyday Indian food.',
  'landing.ctaPrimary': 'Get started',
  'landing.ctaSecondary': 'I already have an account',
  'landing.featureCycle': 'Cycle phases and predictions you can actually understand.',
  'landing.featureDiet': 'A diet score out of 10 that shows its working, with no shaming.',
  'landing.featurePrivacy': 'Your data stays yours. Export or delete it whenever you want.',
  'landing.disclaimer':
    'CycleSense is a wellness tool. It is not a contraceptive and not a medical device.',

  'onboarding.title': 'Let’s set things up',
  'onboarding.step': 'Step {n} of {total}',
  'onboarding.consentTitle': 'Your privacy, in plain words',
  'onboarding.consentBody':
    'We store your cycle dates, daily logs and meal entries so the app can show your phases and diet score. We never sell or share your data, and there are no ad or tracking scripts. You can export or delete everything from Settings at any time.',
  'onboarding.requireConsent': 'I understand and agree to the privacy notice.',
  'onboarding.finish': 'Finish setup',

  'dashboard.greeting': 'Hello, {name}',
  'dashboard.phaseToday': 'Today’s phase',
  'dashboard.daysToPeriod': 'Days until your next period',
  'dashboard.dietToday': 'Today’s diet score',
  'dashboard.waterTitle': 'Water',
  'dashboard.logSymptoms': 'Log how you feel',
  'dashboard.logMeal': 'Log a meal',
  'dashboard.noHistory': 'Log your first period to see predictions here.',

  'diet.scoreLabel': 'Diet score',
  'diet.rolling': '7-day average',
  'diet.whyThisScore': 'Why you got {score}/10',
  'diet.tipsTitle': 'A couple of kind suggestions',

  'insights.title': 'Insights',
  'insights.alertsTitle': 'Worth a gentle check-in',

  'settings.title': 'Settings',
  'settings.privacyTitle': 'Privacy and data',

  'log.title': 'Log your day',
  'food.title': 'Food log',

  'disclaimer.prediction':
    'Predictions are estimates. This app is not a contraceptive or a medical device.',
  'disclaimer.score':
    'This score is a general wellness estimate based on the ICMR-NIN Dietary Guidelines for Indians. It is not medical or nutritional advice.',
} as const;

export type TranslationKey = keyof typeof en;

/** Hindi — partial on purpose, falls back to English for anything missing. */
export const hi: Partial<Record<TranslationKey, string>> = {
  'common.appName': 'साइकलसेंस',
  'common.tagline': 'कोमल साइकल ट्रैकिंग और आपके रोज़ के खाने पर एक सौम्य नज़र।',
  'common.save': 'सेव करें',
  'nav.dashboard': 'डैशबोर्ड',
  'nav.calendar': 'कैलेंडर',
  'nav.log': 'दिन दर्ज करें',
  'nav.food': 'खाना',
  'nav.insights': 'जानकारी',
  'nav.settings': 'सेटिंग्स',
  'dashboard.phaseToday': 'आज का चरण',
  'diet.scoreLabel': 'आहार स्कोर',
  'settings.privacyTitle': 'निजता और डेटा',
};

/** Bengali — partial on purpose, falls back to English for anything missing. */
export const bn: Partial<Record<TranslationKey, string>> = {
  'common.appName': 'সাইকেলসেন্স',
  'common.tagline': 'কোমল সাইকেল ট্র্যাকিং আর আপনার দৈনন্দিন খাবারের প্রতি এক নরম দৃষ্টি।',
  'common.save': 'সেভ করুন',
  'nav.dashboard': 'ড্যাশবোর্ড',
  'nav.calendar': 'ক্যালেন্ডার',
  'nav.log': 'দিন লিখুন',
  'nav.food': 'খাবার',
  'nav.insights': 'তথ্য',
  'nav.settings': 'সেটিংস',
  'dashboard.phaseToday': 'আজকের পর্যায়',
  'diet.scoreLabel': 'ডায়েট স্কোর',
  'settings.privacyTitle': 'গোপনীয়তা ও তথ্য',
};

export const DICTIONARIES: Record<Locale, Partial<Record<TranslationKey, string>>> = {
  en,
  hi,
  bn,
};

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  hi: 'हिन्दी',
  bn: 'বাংলা',
};

export { DEFAULT_LOCALE, LOCALES };
