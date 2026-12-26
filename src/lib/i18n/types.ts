export type Locale = "en" | "am" | "om";

export type TranslationReviewStatus = "verified_source" | "needs_native_review";

export interface TranslationDictionary {
  meta: {
    locale: Locale;
    nativeName: string;
    shortLabel: string;
    reviewStatus: TranslationReviewStatus;
    reviewNotice: string;
  };
  nav: {
    skipToMain: string;
    brandTitle: string;
    brandSubtitle: string;
    overview: string;
    dateAndClock: string;
    themeLab: string;
    systemHealth: string;
    openMenu: string;
    closeMenu: string;
    navigationLabel: string;
  };
  controls: {
    languageLabel: string;
    themeLabel: string;
    darkMode: string;
    lightMode: string;
    calendarLabel: string;
    gregorianCalendar: string;
    ethiopianCalendar: string;
    clockLabel: string;
    internationalClock: string;
    ethiopianClock: string;
    savedNotice: string;
  };
  hero: {
    badge: string;
    title: string;
    description: string;
    currentAddisLabel: string;
    canonicalDateLabel: string;
    activeModeLabel: string;
  };
  converter: {
    heading: string;
    subheading: string;
    canonicalInputLabel: string;
    gregorianOutputLabel: string;
    ethiopianOutputLabel: string;
    ethiopianRoundTripHeading: string;
    ethYearLabel: string;
    ethMonthLabel: string;
    ethDayLabel: string;
    roundTripResultLabel: string;
    leapYearBadge: string;
    standardYearBadge: string;
    invalidDateError: string;
    presetsHeading: string;
    presetMeskerem2017: string;
    presetPagume2015: string;
    presetPagume2019: string;
    presetToday: string;
    clockHeading: string;
    timeInputLabel: string;
    internationalOutputLabel: string;
    ethiopianClockOutputLabel: string;
    dayPeriodLabel: string;
    presetMorning7: string;
    presetNoon12: string;
    presetEvening19: string;
    presetMidnight00: string;
  };
  dayPeriods: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
    midnightNote: string;
    noonNote: string;
  };
  months: {
    gregorian: readonly [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    ethiopian: readonly [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
  };
  themeLab: {
    heading: string;
    subheading: string;
    accentLabel: string;
    customHexLabel: string;
    applyHex: string;
    resetDefault: string;
    invalidHexError: string;
    contrastHeading: string;
    bodyContrastLabel: string;
    buttonContrastLabel: string;
    linkContrastLabel: string;
    passBadge: string;
    sampleButton: string;
    sampleLinkText: string;
    presets: {
      neonGreen: string;
      electricLime: string;
      amberGold: string;
      iceCyan: string;
      crimsonPulse: string;
    };
  };
  system: {
    heading: string;
    subheading: string;
    configuredBadge: string;
    actionNeededBadge: string;
    publicReadyText: string;
    missingText: string;
    serviceRoleConfigured: string;
    serviceRolePending: string;
    healthLinkLabel: string;
    portsLabel: string;
    footerLeft: string;
    footerRight: string;
  };
  auth: {
    loginLink: string;
    portalLink: string;
    adminLink: string;
    loginTitle: string;
    loginSubtitle: string;
    phoneLabel: string;
    phonePlaceholder: string;
    passwordLabel: string;
    signInButton: string;
    signingIn: string;
    rotatedNotice: string;
    backHome: string;
    logoutButton: string;
    portalTitle: string;
    portalSubtitle: string;
    adminTitle: string;
    adminSubtitle: string;
    securityTitle: string;
    securitySubtitle: string;
    securityLink: string;
    roleLabel: string;
    phoneOnFileLabel: string;
    currentPasswordLabel: string;
    newPasswordLabel: string;
    newPhoneLabel: string;
    verificationCheckLabel: string;
    verificationNoteLabel: string;
    handoverCheckLabel: string;
    rotateButton: string;
    handoverHeading: string;
    recoveryHeading: string;
    targetPhoneLabel: string;
    recoveryReasonLabel: string;
    recoverButton: string;
    smsNotice: string;
  };
  landing: {
    brandName: string;
    brandTagline: string;
    navPrograms: string;
    navCoaching: string;
    navHours: string;
    displayPrefsButton: string;
    heroPause: string;
    heroPlay: string;
    heroPrev: string;
    heroNext: string;
    heroSlideLabel: string;
    heroEyebrow: string;
    ctaPrimary: string;
    ctaSecondary: string;
    programsHeading: string;
    programsSubheading: string;
    pillarStrengthTitle: string;
    pillarStrengthBody: string;
    pillarCoachingTitle: string;
    pillarCoachingBody: string;
    pillarGroupTitle: string;
    pillarGroupBody: string;
    coachingHeading: string;
    coachingBody: string;
    coachingPoint1: string;
    coachingPoint2: string;
    coachingPoint3: string;
    hoursHeading: string;
    hoursSubheading: string;
    todayLabel: string;
    openWindowLabel: string;
    openWindowDetail: string;
    weeklyHoursLabel: string;
    weeklyHoursValue: string;
    draftTranslationBadge: string;
  };
  mediaAdmin: {
    heading: string;
    subheading: string;
    heroPlacement: string;
    loginPlacement: string;
    activeLabel: string;
    moveUp: string;
    moveDown: string;
    replaceImageLabel: string;
    uploading: string;
    altEnLabel: string;
    altAmLabel: string;
    altOmLabel: string;
    titleEnLabel: string;
    saveChanges: string;
    saving: string;
    resetDefaults: string;
    savedSuccess: string;
  };
}
