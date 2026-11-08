/**
 * Coming flavours for the /store vote.
 *
 * Names and ingredient lists match the live site bundle
 * (https://www.smoothieoperator.com.au/ → page chunk FLAVORS) and the
 * original repo list in commit ec2f96d, lib/flavors.ts.
 * Black Forest Powerhouse is excluded. Do not paraphrase these strings.
 *
 * The current lib/flavors.ts teasers are shorter and omit the dry pouch.
 * Homepage cards still use those teasers. This list is store-only.
 */

export type ComingFlavor = {
  id: string;
  name: string;
  frozen: readonly string[];
  dry: readonly string[];
};

export const COMING_FLAVORS = [
  {
    id: "ultimate-green-fuel",
    name: "Ultimate Green Fuel",
    frozen: ["Pineapple", "Banana", "Spinach"],
    dry: ["Spirulina", "Hemp Seeds"],
  },
  {
    id: "pb-j-antioxidant-bomb",
    name: "PB & J Antioxidant Bomb",
    frozen: ["Blueberries", "Raspberries", "Banana"],
    dry: ["Chia", "Linseeds", "Powdered Peanut Butter"],
  },
  {
    id: "salted-caramel-energiser",
    name: "Salted Caramel Energiser",
    frozen: ["Banana", "Medjool Dates"],
    dry: ["Maca", "Linseeds", "Almond Butter", "Sea Salt"],
  },
  {
    id: "sunrise-flame",
    name: "Sunrise Flame",
    frozen: ["Peaches", "Mango", "Fresh Ginger"],
    dry: ["Turmeric", "Black Pepper", "Hemp", "Chia"],
  },
] as const satisfies readonly ComingFlavor[];

export type ComingFlavorId = (typeof COMING_FLAVORS)[number]["id"];

export function isComingFlavorId(id: string): id is ComingFlavorId {
  return COMING_FLAVORS.some((flavor) => flavor.id === id);
}

export function comingFlavorById(id: string): ComingFlavor | undefined {
  return COMING_FLAVORS.find((flavor) => flavor.id === id);
}
