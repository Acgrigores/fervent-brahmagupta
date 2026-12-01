import { TownBuildingId } from '@/types/game';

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
  "Oh, hello dearie! It's so lovely to see a friendly face in Oakvale. Look how quiet our little street has been—not a single warm loaf in Pierre's bakery window yet.",
  "I still remember when the aroma of fresh winter-wheat bread and roasted Canopy coffee drifted down Main Street every morning. Everyone used to gather by the fountain!",
  "Oh! I almost forgot—I baked one last batch of oatmeal cookies with the very last bit of flour in my pantry. Would you like one, sweetheart?",
  "Whenever the shops have fresh wheat, coffee beans, corn, apples, winter wheat, and flowers again, Oakvale will be bustling like old times!",
];

export const FARMER_INTRO_DIALOGUES: string[] = [
  "Howdy, neighbor! I've tended this Central Eco-Farm for forty years, but lately I can't get any of my crops to grow anymore. Something's wrong in all the surrounding biomes.",
  "I'm retiring to relax by the pool in Oakvale Town, and I'm giving the whole farm to you! Restore the biomes to revive the crops, sell harvest in town, and buy new seeds at Farm Supply.",
];

export const FARMER_CONSULT_GREETING =
  "Ah, nothing beats retiring by the pool! Pick a crop below and I'll tell you what's going on with it.";

export interface ShopDialogueEntry {
  shopkeeperName: string;
  shopkeeperRole: string;
  shopkeeperEmpty: string;
  shopkeeperStocked: string;
  customerName: string;
  customerEmpty: string;
  customerStocked: string;
}

export type ShopBuildingId = Exclude<TownBuildingId, 'grandma'>;

export const SHOP_DIALOGUES: Record<ShopBuildingId, ShopDialogueEntry> = {
  bakery: {
    shopkeeperName: 'Baker Pierre',
    shopkeeperRole: 'Master Boulanger',
    shopkeeperEmpty:
      'Bonjour! Look at my poor bakery—every shelf is empty and the oven is cold. Bring me Winter Wheat and I’ll bake fresh bread for $15 a sheaf!',
    shopkeeperStocked:
      'Magnifique! We have {count} golden loaves on the shelves! Care to bake more Winter Wheat?',
    customerName: 'Leo',
    customerEmpty:
      'I came in hoping for a warm baguette, but every single shelf is empty!',
    customerStocked:
      "Mmm! The smell of Pierre's fresh golden winter-wheat bread fills the whole street!",
  },
  coffee_shop: {
    shopkeeperName: 'Barista Maya',
    shopkeeperRole: 'Head Roaster',
    shopkeeperEmpty:
      'My espresso hopper is completely empty! Supply Canopy Coffee Beans and I’ll pay $18 a bag!',
    shopkeeperStocked:
      'Look at those full bean racks—we’ve brewed {count} cups for Oakvale!',
    customerName: 'Leo',
    customerEmpty:
      'No coffee beans in the hopper... Oakvale mornings are tough without espresso!',
    customerStocked:
      "This shade-grown Canopy Coffee is the smoothest roast I've ever tasted!",
  },
  grocer: {
    shopkeeperName: 'Grocer Arthur',
    shopkeeperRole: 'Market Keeper',
    shopkeeperEmpty:
      'Every produce crate in my store is bare! Bring Sweet Corn, Sugar Melons, or Tidal Rice to fill the bins!',
    shopkeeperStocked:
      'We’ve stocked {count} fresh produce crates! Have more harvest to share?',
    customerName: 'Leo',
    customerEmpty:
      'Look at these wooden crates—not an ear of corn or melon in sight!',
    customerStocked:
      'Fresh sweet corn, crisp melons, and tidal rice! My market basket is full again!',
  },
  diner: {
    shopkeeperName: 'Chef Rosie',
    shopkeeperRole: 'Diner Cook',
    shopkeeperEmpty:
      'My counter has zero plates of food! Sell me Corn, Sunflowers, Melons, or Rice so I can fire up the grill!',
    shopkeeperStocked:
      'Order up! We’ve served {count} hot diner meals today!',
    customerName: 'Leo',
    customerEmpty:
      'The booths are clean, but the kitchen grill has zero ingredients to cook!',
    customerStocked:
      "Hot corn chowder, steamed rice bowls, and sunflower specials—Rosie's Diner is back!",
  },
  florist: {
    shopkeeperName: 'Florist Flora',
    shopkeeperRole: 'Master Florist',
    shopkeeperEmpty:
      'Every vase in my conservatory is empty! Bring me Giant Sunflowers and I’ll pay $16 per bouquet!',
    shopkeeperStocked:
      'Look how bright the shop is with {count} sunflower bouquets arranged!',
    customerName: 'Leo',
    customerEmpty:
      "Every ceramic flower vase in Flora's shop is completely empty!",
    customerStocked:
      'Bright golden Giant Sunflowers everywhere! This conservatory smells like sunshine!',
  },
  farm_supply: {
    shopkeeperName: 'Shopkeeper Hank',
    shopkeeperRole: 'Seed Merchant',
    shopkeeperEmpty:
      'Howdy! You have ${cash} in Town Cash. I sell seeds for each new crop as your farm grows!',
    shopkeeperStocked:
      'Howdy! You have ${cash} in Town Cash. I sell seeds for each new crop as your farm grows!',
    customerName: 'Leo',
    customerEmpty:
      'Hank sells seeds for each new crop as your farm grows!',
    customerStocked:
      'With new seeds planted on the farm, new biome paths will open up!',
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
