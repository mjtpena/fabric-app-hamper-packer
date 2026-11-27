export const HAMPER_CONFIG = {
  /** Base wicker basket cost per hamper ($). */
  BASKET_COST: 6.5,
  /** Paper shred, ribbon, and sleeve cost per hamper ($). */
  WRAP_COST: 2.4,
  /** Empty wicker basket tare weight (grams). */
  BASKET_G: 420,
  /** Packing and QA days before delivery (business days). */
  PACK_DAYS: 3,
  /** Courier tier freight rates ($). */
  FREIGHT: {
    SATCHEL: 9.5,
    BOX: 16.0,
  },
  /** Required categories for a balanced hamper. */
  REQUIRED_CATEGORIES: ['sweet', 'savoury', 'drink'] as const,
  /** Maximum alcoholic items per hamper. */
  MAX_ALCOHOL_ITEMS: 1,
} as const;
