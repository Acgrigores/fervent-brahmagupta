import { TownBuildingId } from '@/types/game';
import { CROP_SELL_PRICES, COFFEE_BEAN_PRICE, COFFEE_CUP_PRICE } from '@/context/gameStateDefaults';

/**
 * ============================================================================
 * OAKVALE CHARACTER DIALOGUES
 * ============================================================================
 * Edit the text in this file to customize what each character says by hand!
 *
 * Placeholders you can use inside quotes:
 *   {count} -> current number of stocked items in that shop
 *   {cash}  -> player's current Town Cash amount (for Farm Supply)
 *
 * Note: Animal guardian greetings (Mo, Aura, Zuri, Nanuk, Coralia, Paku)
 * are located in `src/data/animals.ts` under each animal's `initialGreeting`.
 * ============================================================================
 */

export const GRANDMA_DIALOGUES: string[] = [
  "Oh, hello darling! It's so lovely to see a young, friendly face in Honeybrook! Our little street has been so quiet today. Pierre hasn’t set out any warm loaves at his bakery for the day yet.",
  "I still remember when the aroma of freshly baked bread and roasted Canopy coffee wafted down Main Street every morning. Everyone would gather by the fountain and share heartwarming stories.",
  "Oh, I almost forgot! I baked a warm batch of oatmeal cookies with the last of my flour. Would you like to take some with you, sweetheart?",
  "Our shops have been missing fresh wheat, coffee beans, corn, apples, and flowers for weeks. Once our townspeople can buy these crops again, the warm spirit of Honeybrook will be restored! Oh also, I think you dropped this!",
];

export const GRANDMA_FARMER_CRUSH_DIALOGUES: string[] = [
  "Oh my... have you seen Barnaby lounging by the pool in those sunglasses and overalls? *blushes* Do you think he’s seen my new hairstyle?",
  "Can you keep a secret? I saved an extra tray of oatmeal cookies for Barnaby just in case he comes to visit from the pool... Oh, look at me blushing like a schoolgirl!",
];

export function getGrandmaDialogues(isFarmUnlocked: boolean): string[] {
  return isFarmUnlocked ? GRANDMA_FARMER_CRUSH_DIALOGUES : GRANDMA_DIALOGUES;
}

export function isGrandmaTalkingAboutBarnaby(
  isBarnabyMode: boolean,
  step: number
): boolean {
  const lines = getGrandmaDialogues(isBarnabyMode);
  if (lines.length === 0) return false;
  const clamped = Math.max(0, Math.min(step, lines.length - 1));
  const line = lines[clamped];
  return GRANDMA_FARMER_CRUSH_DIALOGUES.includes(line) || /\bbarnaby\b/i.test(line);
}

export const FARMER_INTRO_DIALOGUES: string[] = [
    "Hey there, neighbor! I've been running this farm for forty years, but lately the crops won’t flourish anymore. Something has gone wrong in all the biomes.",
    "I've decided to retire and relax by the pool in Honeybrook, and I'm giving the whole farm to you! Restore the biomes to save the crops, sell harvest in town, and buy new seeds at the Farm Supply shop. The town of Honeybrook is counting on you!",
  "Keep an eye out: every crop has TWO harm factors—its biome crisis AND a real farming challenge like depleted uncycled soil or wind lodging that makes yields suboptimal. Ask me by the town pool anytime and I'll tell you which Bayer upgrade to buy at Farm Supply!",
];

export const FARMER_CONSULT_GREETING =
  "Ah, retirement is wonderful! There's no place in the world I'd rather be. What's on your mind, neighbor?";

export interface ShopDialogueEntry {
  shopkeeperName: string;
  shopkeeperRole: string;
  shopkeeperEmpty: string;
  shopkeeperStocked: string;
}

export type ShopBuildingId = Exclude<TownBuildingId, 'grandma'>;

export const SHOP_DIALOGUES: Record<ShopBuildingId, ShopDialogueEntry> = {
  bakery: {
    shopkeeperName: 'Baker Pierre',
    shopkeeperRole: 'Master Boulanger',
    shopkeeperEmpty:
      `Bonjour, mon ami! Look at my poor bakery. Every shelf is empty, and the townspeople are so hungry. Bring me Prairie Wheat and I’ll bake fresh bread for $${CROP_SELL_PRICES.wheat} a basket!`,
    shopkeeperStocked:
      'Magnifique! We have {count} golden loaves on the shelves. Now I can feed the hungry townspeople! Merci, mon ami!',
  },
  coffee_shop: {
    shopkeeperName: 'Barista Maya',
    shopkeeperRole: 'Head Roaster',
    shopkeeperEmpty:
      `Hi, friend! I’m so glad to see you, and I really need your help. I’ve run out of espresso beans, and I only have a few cups of coffee left to give out! Supply Canopy Coffee Beans for $${COFFEE_BEAN_PRICE} a bag or buy a fresh cup of coffee for $${COFFEE_CUP_PRICE} to get 2x walking speed for 2 minutes!`,
    shopkeeperStocked:
      `Wow, I can make so much coffee now! Thanks, friend! I knew I could count on you. We’ve brewed {count} cups for Honeybrook! Want to brew more beans (+$${COFFEE_BEAN_PRICE}) or buy a cup of coffee ($${COFFEE_CUP_PRICE}) for 2x speed for 2 minutes?`,
  },
  grocer: {
    shopkeeperName: 'Grocer Arthur',
    shopkeeperRole: 'Market Keeper',
    shopkeeperEmpty:
      'Oh darling, thank goodness you’re here! I just sold the last of my produce, and I have none left to give out. This is a disaster! The townspeople are so hungry! Bring Sweet Corn, Oasis Apples, Tidal Rice, or Tundraflowers to fill the bins!',
    shopkeeperStocked:
      'Wow darling, you’re the best! We’ve stocked {count} fresh produce crates! Have more harvest to share?',
  },
  diner: {
    shopkeeperName: 'Chef Rosie',
    shopkeeperRole: 'Diner Cook',
    shopkeeperEmpty:
      'Hi there, sweetie pie! I have had to turn so many hungry souls away because I’ve got no supplies left! Sell me Wheat, Corn, Apples, Rice, or Tundraflowers so I can feed these hungry customers!',
    shopkeeperStocked:
      'Ah, thank you for the supplies, sweetie pie! We’ve served {count} hot diner meals today! The customers are calling you a hero!',
  },
  florist: {
    shopkeeperName: 'Florist Flora',
    shopkeeperRole: 'Master Florist',
    shopkeeperEmpty:
      `Hey, buttercup! I could really use your help. All my vases are standing empty. I have no fresh flowers left! Bring me Tundraflowers and I’ll pay you $${CROP_SELL_PRICES.sunflower} per bouquet!`,
    shopkeeperStocked:
      'My shop is blossoming with color thanks to you! Look how bright the shop is with {count} bouquets arranged! You really are the best, buttercup!',
  },
  farm_supply: { 
    shopkeeperName: 'Shopkeeper Hank',
    shopkeeperRole: 'Seed & Bayer Agronomy Merchant',
    shopkeeperEmpty:
      'Howdy, cupcake! You have ${cash}. I stock seeds for new plots AND Bayer Crop Science upgrades to cure on-farm harm factors and double your harvest yields!',
    shopkeeperStocked:
      'Howdy, cupcake! You have ${cash}. Browse our Crop Seeds or pick up Bayer Crop Science upgrades to solve suboptimal yields and double production!',
  },
};

export function formatDialogue(
  template: string,
  vars: { count?: number; cash?: number } = {}
): string {
  return template
    .replace(/\{count\}/g, String(vars.count ?? 0))
    .replace(/\{cash\}/g, String(vars.cash ?? 0));
}
