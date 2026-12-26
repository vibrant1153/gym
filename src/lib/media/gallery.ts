import { z } from "zod";

export type MediaPlacement = "hero" | "login";

export const localizedTextSchema = z.object({
  en: z.string().trim().min(1).max(160),
  am: z.string().trim().min(1).max(160),
  om: z.string().trim().min(1).max(160),
});

export const siteMediaAssetSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  placement: z.enum(["hero", "login"]),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(300)
    .refine(
      (val) =>
        /^\/(?:images\/gym|uploads\/media|api\/photo)\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)$/.test(val),
      "Image URL must reference a local /images/gym/ or /uploads/media/ asset.",
    ),
  sortOrder: z.number().int().min(0).max(100),
  isActive: z.boolean(),
  alt: localizedTextSchema,
  title: localizedTextSchema,
  highlight: localizedTextSchema,
  subtitle: localizedTextSchema,
});

export const siteMediaCollectionSchema = z
  .array(siteMediaAssetSchema)
  .min(2)
  .max(20)
  .refine(
    (items) => items.some((item) => item.placement === "hero" && item.isActive),
    "At least one active hero slide is required.",
  )
  .refine(
    (items) => items.some((item) => item.placement === "login" && item.isActive),
    "At least one active login panel photo is required.",
  );

export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type SiteMediaAsset = z.infer<typeof siteMediaAssetSchema>;

/**
 * Default local licensed gym photographs and editable athletic headlines.
 * Admins can replace, edit headlines/alt text, and reorder slides via /admin.
 */
export const DEFAULT_SITE_MEDIA: readonly SiteMediaAsset[] = [
  {
    id: "hero-training",
    placement: "hero",
    imageUrl: "/images/gym/hero-training.jpg",
    sortOrder: 0,
    isActive: true,
    alt: {
      en: "Athlete preparing for a barbell deadlift on a black lifting platform with subtle green lighting",
      am: "አትሌት በጥቁር የክብደት ማንሻ መድረክ ላይ ለባርቤል ስልጠና ሲዘጋጅ",
      om: "Atileetii waltajjii gurraacha irratti shaakala ulfaataaf qophaa'aa jiru",
    },
    title: {
      en: "TRAIN HARD.",
      am: "በትጋት ይሠሩ።",
      om: "CIMAA SHAAKALAA.",
    },
    highlight: {
      en: "BECOME STRONGER.",
      am: "የበለጠ ይጠንክሩ።",
      om: "CAALAATTI CIMAADHA.",
    },
    subtitle: {
      en: "Olympic lifting platforms, calibrated weights, and intentional strength coaching in Addis Ababa.",
      am: "ዘመናዊ የክብደት ማንሻ መድረኮች፣ የተደራጀ ስልጠና እና ለውጤት የተዘጋጀ ቦታ በአዲስ አበባ።",
      om: "Waltajjii ulfaataa, meeshaa safaramaa fi leenjii humnaa qindaa'aa Finfinnee keessatti.",
    },
  },
  {
    id: "hero-coaching",
    placement: "hero",
    imageUrl: "/images/gym/hero-coaching.jpg",
    sortOrder: 1,
    isActive: true,
    alt: {
      en: "Personal trainer guiding a gym member on standing dumbbell shoulder press technique",
      am: "የግል አሰልጣኝ ለአባል ትክክለኛ የዳምቤል አነሳስ ቴክኒክ ሲያሳይ",
      om: "Leenjisaan dhuunfaa miseensaaf tooftaa daambelii sirrii agarsiisaa jiru",
    },
    title: {
      en: "PUSH YOUR LIMITS.",
      am: "ድንበርዎን ያስፉ።",
      om: "DAANGAA DARBAA.",
    },
    highlight: {
      en: "BUILD YOUR STRENGTH.",
      am: "ጥንካሬዎን ይገንቡ።",
      om: "HUMNA KEESSAN IJAARAA.",
    },
    subtitle: {
      en: "Hands-on coaching on every lift, tailored for both first-timers and competitive lifters.",
      am: "ለጀማሪዎችም ሆነ ለላቁ አትሌቶች የተዘጋጀ የቅርብ የአሰልጣኝ ክትትል እና እገዛ።",
      om: "Deeggarsa leenjisaa dhihoo jalqabootaa fi atileetota muuxannoo qabaniif qophaa'e.",
    },
  },
  {
    id: "hero-group",
    placement: "hero",
    imageUrl: "/images/gym/hero-group.jpg",
    sortOrder: 2,
    isActive: true,
    alt: {
      en: "Small group functional conditioning session with kettlebells and battle ropes on dark gym turf",
      am: "አነስተኛ ቡድን በኬትልቤል እና በባትል ሮፕ የጋራ የአካል ብቃት ስልጠና ሲሰራ",
      om: "Gareen xiqqaan waltajjii irratti keetilbeelii fi funyoo waliin shaakalaa jiru",
    },
    title: {
      en: "NO EXCUSES.",
      am: "ያለ ምክንያት።",
      om: "SABABA MALEE.",
    },
    highlight: {
      en: "JUST RESULTS.",
      am: "እውነተኛ ውጤት ብቻ።",
      om: "BU'AA QOFA.",
    },
    subtitle: {
      en: "High-output conditioning groups timed around morning and evening Addis Ababa routines.",
      am: "ከአዲስ አበባ የሥራ ሰዓት ጋር የተጣጣሙ የጠዋት እና የማታ የቡድን ብቃት ክፍለ-ጊዜዎች።",
      om: "Shaakala garee humna guddaa qabu kan sa'aatii ganamaa fi galgalaa Finfinnee wajjin walsimu.",
    },
  },
  {
    id: "hero-interior",
    placement: "hero",
    imageUrl: "/images/gym/hero-interior.jpg",
    sortOrder: 3,
    isActive: true,
    alt: {
      en: "Modern gym training floor with matte-black power racks, benches, dumbbell rows, and green accent lighting",
      am: "ዘመናዊ የጂም ውስጣዊ ገጽታ ከክብደት ማንሻ መደርደሪያዎች እና አረንጓዴ መብራት ጋር",
      om: "Keessa jiimii ammayyaa rakiiwwan humnaa, teessoo fi ifa magariisa qabu",
    },
    title: {
      en: "STRONGER",
      am: "በየቀኑ",
      om: "GUYYAA HUNDAA",
    },
    highlight: {
      en: "EVERY DAY.",
      am: "ይበልጥ ጠንካራ።",
      om: "CAALAATTI CIMAA.",
    },
    subtitle: {
      en: "Disciplined floor layout, clean air, and extended daily hours seven days a week.",
      am: "ንጹሕ የስልጠና ክፍሎች፣ ጥሩ አየር እና በሳምንት ሰባት ቀን ረጅም የመክፈቻ ሰዓታት።",
      om: "Iddoo shaakalaa qulqulluu fi sa'aatii hojii dheeraa torban guutuu.",
    },
  },
  {
    id: "login-studio",
    placement: "login",
    imageUrl: "/images/gym/login-studio.jpg",
    sortOrder: 0,
    isActive: true,
    alt: {
      en: "Athlete standing calmly beside a loaded squat rack in a dark emerald-lit fitness studio",
      am: "አትሌት በጥቁር እና አረንጓዴ ብርሃን በተሞላ ስቱዲዮ ውስጥ ከስኳት ራክ አጠገብ ቆሞ",
      om: "Atileetii istuudiyoo dukkana fi magariisa ifaa keessatti rakii bira dhaabatu",
    },
    title: {
      en: "MEMBER ACCESS.",
      am: "የአባላት መግቢያ።",
      om: "SEENSA MISEENSAA.",
    },
    highlight: {
      en: "STAY CONSISTENT.",
      am: "ቀጣይነት ይኑርዎት።",
      om: "ITTI FUFINSAN HOJJADHAA.",
    },
    subtitle: {
      en: "Sign in with your Ethiopian mobile number to manage your gym access and account security.",
      am: "የጂም መለያዎን እና ደህንነትዎን ለማስተዳደር በኢትዮጵያ ስልክ ቁጥርዎ ይግቡ።",
      om: "Eenyummaa fi nageenya jiimii keessanii bulchuuf lakkoofsa bilbilaa keessaniin seenaa.",
    },
  },
] as const;

export function sortMediaAssets(items: readonly SiteMediaAsset[]): SiteMediaAsset[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Detect image type strictly by leading magic bytes (never trusting file extension). */
export function detectSafeImageExtension(bytes: Uint8Array): "png" | "jpg" | "webp" | null {
  if (bytes.length < 12) return null;

  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}
