import type Phaser from 'phaser';

export function preloadWorldAssets(scene: Phaser.Scene): void {
  // Detailed grass backgrounds
  scene.load.image('grass_flourish', '/assets/grass_flourish.png');
  scene.load.image('grass_dead', '/assets/grass_dead.png');

  // Pixel-art biome backgrounds (Dying/polluted vs Flourishing/clean) - see scripts/generate_biome_backgrounds.py
  scene.load.image('biome_lake_dead', '/assets/biomes/lake_dead.png');
  scene.load.image('biome_lake_flourish', '/assets/biomes/lake_flourish.png');
  scene.load.image('biome_forest_dead', '/assets/biomes/forest_dead.png');
  scene.load.image('biome_forest_flourish', '/assets/biomes/forest_flourish.png');
  scene.load.image('biome_tundra_dead', '/assets/biomes/tundra_dead.png');
  scene.load.image('biome_tundra_flourish', '/assets/biomes/tundra_flourish.png');
  scene.load.image('biome_grasslands_dead', '/assets/biomes/grasslands_dead.png');
  scene.load.image('biome_grasslands_flourish', '/assets/biomes/grasslands_flourish.png');
  scene.load.image('biome_desert_dead', '/assets/biomes/desert_dead.png');
  scene.load.image('biome_desert_flourish', '/assets/biomes/desert_flourish.png');
  scene.load.image('biome_reefs_dead', '/assets/biomes/reefs_dead.png');
  scene.load.image('biome_reefs_flourish', '/assets/biomes/reefs_flourish.png');

  // Sprites & generated images
  scene.load.image('old_farmer', '/assets/sprites/old_farmer.png');
  scene.load.image('old_farmer_lounge', '/assets/sprites/old_farmer_lounge.png');
  scene.load.image('trees', '/assets/sprites/trees.png');
  scene.load.image('trees_blossom', '/assets/sprites/trees_blossom.png');
  scene.load.image('crop_flourish', '/assets/crops/crop_flourish.png');
  scene.load.image('crop_grasslands_flourish', '/assets/crops/crop_grasslands_flourish.png');
  scene.load.image('crop_forest_flourish', '/assets/crops/crop_forest_flourish.png');
  scene.load.image('crop_desert_flourish', '/assets/crops/crop_desert_flourish.png');
  scene.load.image('crop_baby', '/assets/crops/crop_baby.png');
  scene.load.image('crop_empty_plot', '/assets/crops/crop_empty_plot.png');
  scene.load.image('glow_aura', '/assets/sprites/glow_aura.png');
  scene.load.image('produce_corn', '/assets/crops/produce_corn.png');
  scene.load.image('produce_apple', '/assets/crops/produce_apple.png');
  scene.load.image('produce_coffee', '/assets/crops/produce_coffee.png');
  scene.load.image('produce_wheat', '/assets/crops/produce_wheat.png');
  scene.load.image('produce_tundra_flower', '/assets/crops/produce_tundra_flower.png');
  scene.load.image('produce_rice', '/assets/crops/produce_rice.png');
  scene.load.image('produce_bread', '/assets/crops/produce_bread.png');
  scene.load.image('produce_coffee_cup', '/assets/crops/produce_coffee_cup.png');

  // Honeybrook Town Sprites, NPC Buildings & Full People
  scene.load.image('barn', '/assets/sprites/barn.png');
  scene.load.image('florist', '/assets/sprites/florist.png');
  (['npc_bldg_1', 'npc_bldg_2', 'npc_bldg_3', 'npc_bldg_4', 'npc_bldg_5'] as const).forEach((key) => {
    scene.load.image(key, `/assets/sprites/${key}.png`);
    scene.load.image(`${key}_dark`, `/assets/sprites/${key}_dark.png`);
  });
  ([
    'shop_bakery',
    'shop_coffee_shop',
    'shop_grocer',
    'shop_diner',
    'shop_florist',
    'shop_farm_supply',
  ] as const).forEach((key) => {
    scene.load.image(key, `/assets/sprites/${key}.png`);
    scene.load.image(`${key}_dark`, `/assets/sprites/${key}_dark.png`);
  });
  scene.load.image('person_grandma', '/assets/sprites/person_grandma.png');
  scene.load.image('person_grandma_blush', '/assets/sprites/person_grandma_blush.png');
  scene.load.image('person_baker', '/assets/sprites/person_baker.png');
  scene.load.image('person_barista', '/assets/sprites/person_barista.png');
  scene.load.image('person_grocer', '/assets/sprites/person_grocer.png');
  scene.load.image('person_diner', '/assets/sprites/person_diner.png');
  scene.load.image('person_florist', '/assets/sprites/person_florist.png');
  scene.load.image('person_supply', '/assets/sprites/person_supply.png');
  scene.load.image('town_fountain', '/assets/sprites/town_fountain.png');
  scene.load.image('town_pool', '/assets/sprites/town_pool.png');
  scene.load.image('sidewalk_light', '/assets/sprites/sidewalk_light.png');
  scene.load.image('town_bush', '/assets/sprites/town_bush.png');
  scene.load.image('farm_arrow_sign', '/assets/sprites/farm_arrow_sign.png');
  scene.load.image('town_arrow_sign', '/assets/sprites/town_arrow_sign.png');
  scene.load.image('wooden_sign', '/assets/sprites/wooden_sign.png');
  scene.load.image('path_town', '/assets/paths/path_town.png?v=2');
  scene.load.image('town_ground', '/assets/town_ground.png');

  // Animals
  scene.load.image('manatee', '/assets/sprites/manatee.png');
  scene.load.image('red_panda', '/assets/sprites/red_panda.png');
  scene.load.image('polar_bear', '/assets/sprites/polar_bear.png');
  scene.load.image('butterfly', '/assets/sprites/butterfly.png');
  scene.load.image('cheetah', '/assets/sprites/cheetah.png');
  scene.load.image('sea_turtle', '/assets/sprites/sea_turtle.png');
  (['manatee', 'red_panda', 'polar_bear', 'butterfly', 'cheetah', 'sea_turtle'] as const).forEach((id) => {
    scene.load.image(`${id}_sad`, `/assets/sprites/${id}_sad.png`);
  });

  // Biome Paths (drawn straight & turn PNGs)
  scene.load.image('path_straight', '/assets/paths/path_straight.png');
  scene.load.image('path_turn', '/assets/paths/path_turn.png');
  scene.load.image('path_t', '/assets/paths/path_t.png');
  scene.load.image('path_cross', '/assets/paths/path_cross.png');
  scene.load.image('path_farm', '/assets/paths/path_farm.png');
  scene.load.image('path_farm_dead', '/assets/paths/path_farm_dead.png');
  scene.load.image('path_farm_dead_turn', '/assets/paths/path_farm_dead_turn.png');
  scene.load.image('path_farm_dead_t', '/assets/paths/path_farm_dead_t.png');
  scene.load.image('path_farm_dead_cross', '/assets/paths/path_farm_dead_cross.png');
  scene.load.image('path_farm_dead_cap', '/assets/paths/path_farm_dead_cap.png');
  scene.load.image('path_lake', '/assets/paths/path_lake.png');
  scene.load.image('path_forest', '/assets/paths/path_forest.png');
  scene.load.image('path_tundra', '/assets/paths/path_tundra.png');
  scene.load.image('path_tundra_ice', '/assets/paths/path_tundra_ice.png');
  scene.load.image('path_tundra_melted', '/assets/paths/path_tundra_melted.png');
  scene.load.image('path_grasslands', '/assets/paths/path_grasslands.png');
  scene.load.image('path_desert', '/assets/paths/path_desert.png');
  scene.load.image('path_reefs', '/assets/paths/path_reefs.png');

  // Miniature Biome Easter Egg Sprites
  scene.load.image('mushroom', '/assets/sprites/mushroom.png');
  scene.load.image('pip', '/assets/sprites/pip.png');
  scene.load.image('koa', '/assets/sprites/koa.png');
  scene.load.image('fish', '/assets/sprites/fish.png');
  scene.load.image('cactus', '/assets/sprites/cactus.png');
  scene.load.image('cactus_trunk', '/assets/sprites/cactus_trunk.png');
  scene.load.image('cactus_arm', '/assets/sprites/cactus_arm.png');
  scene.load.image('tall_grass', '/assets/sprites/tall_grass.png');
  scene.load.image('ice_patch', '/assets/sprites/ice_patch.png');
}
