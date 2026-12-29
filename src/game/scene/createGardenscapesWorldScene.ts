import type PhaserType from 'phaser';
import { BiomeId, AnimalId, CharacterConfig, FarmCropBiome } from '@/types/game';
import { ANIMALS } from '@/data/animals';
import { isGrandmaTalkingAboutBarnaby } from '@/data/dialogues';
import { sounds } from '@/utils/soundEffects';
import { Hotspot, PhaserWorldBridge } from '@/game/types';
import {
  WalkableRect,
  isPointOnWalkablePath,
  getClosestPointOnWalkablePath,
  hasDirectLineOfSight,
  findPath,
} from '@/game/scene/pathfinding';
import { preloadWorldAssets } from '@/game/scene/preloadAssets';
import {
  composeCharacterDataUrl,
  createRandomCharacterConfig,
  getCharacterConfigKey,
} from '@/utils/characterSprite';

interface TownWalkingNpcSnapshot {
  x: number;
  y: number;
  flipX: boolean;
  speed: number;
  swayPhase: number;
  waypoints: { x: number; y: number }[];
  pauseUntil: number;
}

interface TownWalkingNpc {
  index: number;
  config: CharacterConfig;
  container: PhaserType.GameObjects.Container;
  sprite: PhaserType.GameObjects.Image;
  openTexKey: string | null;
  blinkTexKey: string | null;
  isBlinking: boolean;
  nextBlinkAt: number;
  blinkEndAt: number;
  speed: number;
  swayPhase: number;
  waypoints: { x: number; y: number }[];
  pauseUntil: number;
}

export function createGardenscapesWorldScene(
  Phaser: typeof PhaserType,
  bridge: PhaserWorldBridge
) {
  return class GardenscapesWorldScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerBody!: Phaser.Physics.Arcade.Body;
  private customPlayerTexSeq: number = 0;
  private currentCustomPlayerTexKey: string | null = null;
  private currentCustomPlayerBlinkTexKey: string | null = null;
  private blinkTimerEvent: PhaserType.Time.TimerEvent | null = null;
  private cursors!: any;
  private moveTarget: { x: number; y: number } | null = null;
  private currentPathWaypoints: { x: number; y: number }[] = [];
  private readonly TILE_SIZE: number = 15;
  public currentRoomId: BiomeId = 'clearing';
  public restorationData: Record<BiomeId, number> | null = null;
  private worldContainer!: Phaser.GameObjects.Container;
  private easterEggsContainer!: Phaser.GameObjects.Container;
  private footprintsContainer!: Phaser.GameObjects.Container;
  private signsContainer!: Phaser.GameObjects.Container;
  private lastFootprintPos: { x: number; y: number } = { x: 700, y: 420 };
  private footstepToggle: boolean = false;
  private readonly FOOTSTEP_DISTANCE: number = 16;
  private pathPolygons: Phaser.Geom.Rectangle[] = [];
  private walkablePolygons: WalkableRect[] = [];
  private currentHotspots: Hotspot[] = [];
  private nearbyHotspot: Hotspot | null = null;
  private isTransitioning: boolean = false;
  private transitionCooldownUntil: number = 0;
  private speed: number = 290;
  public canvasW: number = 1400;
  public canvasH: number = 750;
  public defaultZoom: number = 1.38;
  public currentZoom: number = 1.38;
  private nextStepTime: number = 0;
  private stepInterval: number = 250;
  private ignorePathClickUntil: number = 0;
  private lastUpdatePerfTime: number = 0;
  private mushroomObj: Phaser.GameObjects.Container | null = null;
  private mushroomJumpTween: Phaser.Tweens.Tween | null = null;
  private tundraIcePatch: Phaser.Geom.Rectangle | null = null;
  private isSlidingOnIce: boolean = false;
  private lastIceSlideSoundTime: number = 0;
  private nextFarmerBreathTime: number = 0;
  private isShivering: boolean = false;
  private grasslandsGrassPatch: {
    x: number;
    y: number;
    container: Phaser.GameObjects.Container;
    restingButterflies?: Phaser.GameObjects.Image[];
    triggered: boolean;
    readyAt: number;
  } | null = null;
  private pipObj: {
    container: Phaser.GameObjects.Container;
    rippleContainer?: Phaser.GameObjects.Container | null;
    sprite: Phaser.GameObjects.Image;
    pipSprite?: Phaser.GameObjects.Image | null;
    baseX: number;
    baseY: number;
    isSpinning: boolean;
  } | null = null;
  private nextPipBubbleTime: number = 0;
  private currentSpeechBubble: Phaser.GameObjects.Container | null = null;
  private currentSpeechBubbleHalfW: number = 70;
  private currentSpeechBubbleTail: Phaser.GameObjects.Triangle | null = null;
  private speechBubbleFollowTarget: { x: number; y: number } | null = null;
  private speechBubbleFollowOffsetY: number = -60;
  private virtualDir: { x: number; y: number } = { x: 0, y: 0 };
  private koaHoverPrompt: Phaser.GameObjects.Container | null = null;
  private interactiveForestTrees: {
    container: Phaser.GameObjects.Container | Phaser.GameObjects.Image;
    sprite: Phaser.GameObjects.Image;
    season: 'summer' | 'autumn';
  }[] = [];
  private roomTimers: Phaser.Time.TimerEvent[] = [];
  private retiringFarmerSprite: Phaser.GameObjects.Image | null = null;
  private retiringFarmerBubble: Phaser.GameObjects.Container | null = null;
  private retiredFarmerSprite: Phaser.GameObjects.Image | null = null;
  private retiredFarmerBubble: Phaser.GameObjects.Container | null = null;
  private retiredFarmerFloatTweens: Phaser.Tweens.Tween[] = [];
  private grandmaPersonSprite: Phaser.GameObjects.Image | null = null;
  private grandmaBubble: Phaser.GameObjects.Container | null = null;
  private retiredFarmerHome: { x: number; y: number } = { x: 1240, y: 604 };
  private grandmaPorchPos: { x: number; y: number } = { x: 1176, y: 355 };
  private isFarmerVisitingGrandma: boolean = false;
  private isGrandmaTalkingToBarnaby: boolean = false;
  private townNpcRoster: CharacterConfig[] = [];
  private activeTownNpcs: TownWalkingNpc[] = [];
  private npcTextureLoadPromises: Map<
    string,
    Promise<{ openKey: string; blinkKey: string } | null>
  > = new Map();
  private townOpenShopXs: number[] = [];
  private townLitHouseXs: number[] = [];
  private nonBlockingOverlayWalkTracker: {
    key: string;
    startPlayerX: number;
    startPlayerY: number;
    initialDist: number;
    minDist: number;
  } | null = null;

  constructor() {
    super({ key: 'GardenscapesWorldScene' });
  }

  public applyZoom(zoom: number) {
    const clamped = Phaser.Math.Clamp(zoom, 1.0, 2.2);
    this.currentZoom = clamped;
    this.cameras.main.setZoom(clamped);
    bridge.onZoomChange(clamped);
  }

  public resetZoom() {
    this.applyZoom(this.defaultZoom);
    if (this.player) {
      this.cameras.main.centerOn(this.player.x, this.player.y);
    }
  }

  public setVirtualDirection(dx: number, dy: number) {
    this.virtualDir = { x: dx, y: dy };
  }

  public suppressNextPathClick(ms: number = 350) {
    if (this.time) {
      this.ignorePathClickUntil = Math.max(this.ignorePathClickUntil, this.time.now + ms);
    }
  }

  private isVerticalViewport(): boolean {
    if (typeof window !== 'undefined') {
      return window.innerHeight > window.innerWidth;
    }
    return this.scale.height > this.scale.width;
  }

  preload() {
    preloadWorldAssets(this);
  }

  create() {
    this.canvasW = Math.max(1400, this.scale.width || 1400);
    this.canvasH = 750;

    this.physics.world.setBounds(0, 0, this.canvasW, this.canvasH);
    this.cameras.main.setBounds(0, 0, this.canvasW, this.canvasH);
    this.cameras.main.setRoundPixels(true);

    // Set little green sprout custom cursor
    this.input.setDefaultCursor("url('/assets/sprout_cursor.svg') 2 4, auto");

    this.worldContainer = this.add.container(0, 0);
    this.worldContainer.setDepth(1);

    this.easterEggsContainer = this.add.container(0, 0);
    this.easterEggsContainer.setDepth(25);

    this.footprintsContainer = this.add.container(0, 0);
    this.footprintsContainer.setDepth(15);

    this.signsContainer = this.add.container(0, 0);
    this.signsContainer.setDepth(35);

    // Setup Arrow Keys ONLY for keyboard navigation (strictly NO spacebar/letter capture)
    if (this.input.keyboard) {
      this.input.keyboard.clearCaptures();
      this.cursors = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP, false),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN, false),
        left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT, false),
        right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT, false),
      };
    }

    // Click-to-move along paths (supports multi-turn navigation, obstacle avoidance & path-snapping)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      sounds.initCtx();
      const rawTouchEvent = pointer.event as TouchEvent | undefined;
      if (rawTouchEvent?.touches && rawTouchEvent.touches.length >= 2) {
        this.ignorePathClickUntil = this.time.now + 350;
        return;
      }
      if (this.isTransitioning) return;
      if (this.isMovementBlockedByPopup()) return;
      if (this.time.now < this.ignorePathClickUntil) return;

      // Always compute live camera-transformed world coordinates for accurate click-to-move while zoomed/panned
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const clickX = worldPt.x;
      const clickY = worldPt.y;

      const target = this.getClosestPointOnWalkablePath(clickX, clickY);
      const clickDistFromPath = Phaser.Math.Distance.Between(clickX, clickY, target.x, target.y);

      // Allow clicks directly on path or within 95px (wider snap radius in vertical phone mode where touch is primary)
      const maxSnapDist = this.isVerticalViewport() ? 260 : 95;
      if (clickDistFromPath <= maxSnapDist) {
        this.walkPlayerTo(clickX, clickY);
      }
    });

    // Smooth mouse wheel / pinch zooming with bounds clamping (paused when movement is blocked by a popup)
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: any, _deltaX: number, deltaY: number) => {
      if (this.isMovementBlockedByPopup()) return;
      const targetZoom = Phaser.Math.Clamp(this.cameras.main.zoom - deltaY * 0.0012, 1.0, 2.2);
      this.applyZoom(targetZoom);
    });

    // Create Farmer Avatar Sprite
    const initialBiome = bridge.stateRef.current.currentBiome;
    const initialX = initialBiome === 'town' ? 632 : this.canvasW / 2;
    const initialY = initialBiome === 'town' ? 428 : 420;
    this.createFarmerPlayer(initialX, initialY);

    // Initial Room Build & Biome Background Music
    this.currentRoomId = bridge.stateRef.current.currentBiome;
    this.buildRoom(this.currentRoomId);
    sounds.setBiome(this.currentRoomId);

    // START ZOOMED IN ON MAP & FOLLOW USER AT CONSTANT 1:1 SPEED (no lerp ramp-up delay)
    this.applyZoom(this.defaultZoom);
    this.cameras.main.startFollow(this.player, false, 1, 1);
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  private createFarmerPlayer(x: number, y: number) {
    this.player = this.add.container(x, y);
    this.player.setDepth(50);

    // Soft ground shadow anchored precisely directly under the soles of the boots
    const shadow = this.add.ellipse(0, 0, 30, 9, 0x000000, 0.45);

    // Ensure a 1x1 transparent placeholder texture exists until custom character sprite is ready
    if (!this.textures.exists('player_placeholder')) {
      const canvasTex = this.textures.createCanvas('player_placeholder', 1, 1);
      if (canvasTex) {
        canvasTex.refresh();
      }
    }

    const initialKey = this.currentCustomPlayerTexKey && this.textures.exists(this.currentCustomPlayerTexKey)
      ? this.currentCustomPlayerTexKey
      : 'player_placeholder';

    // Custom player image sprite with origin at the bottom feet (0.5, 1.0)
    this.playerSprite = this.add.image(0, 0, initialKey);
    this.playerSprite.setDisplaySize(44, 58);
    this.playerSprite.setOrigin(0.5, 1.0);
    if (initialKey === 'player_placeholder') {
      this.playerSprite.setVisible(false);
    }

    this.player.add([shadow, this.playerSprite]);
    this.physics.add.existing(this.player);

    this.playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    this.playerBody.setCircle(14, -14, -20);
    this.playerBody.setCollideWorldBounds(true);
    this.lastFootprintPos = { x, y };

    if (bridge.stateRef.current.customCharacterDataUrl) {
      this.updatePlayerSpriteDataUrl(
        bridge.stateRef.current.customCharacterDataUrl,
        bridge.stateRef.current.customCharacterBlinkDataUrl
      );
    }

    if (!this.blinkTimerEvent) {
      this.blinkTimerEvent = this.time.addEvent({
        delay: 2800,
        loop: true,
        callback: () => {
          if (
            !this.playerSprite ||
            !this.playerSprite.scene ||
            !this.currentCustomPlayerBlinkTexKey ||
            !this.currentCustomPlayerTexKey ||
            !this.textures.exists(this.currentCustomPlayerBlinkTexKey)
          ) {
            return;
          }
          const openKey = this.currentCustomPlayerTexKey;
          const blinkKey = this.currentCustomPlayerBlinkTexKey;
          this.playerSprite.setTexture(blinkKey);
          this.playerSprite.setDisplaySize(44, 58);
          this.playerSprite.setOrigin(0.5, 1.0);

          this.time.delayedCall(130, () => {
            if (this.playerSprite && this.playerSprite.scene && this.textures.exists(openKey)) {
              this.playerSprite.setTexture(openKey);
              this.playerSprite.setDisplaySize(44, 58);
              this.playerSprite.setOrigin(0.5, 1.0);
            }
          });
        },
      });
    }
  }

  public updatePlayerSpriteDataUrl(dataUrl: string | null, blinkDataUrl?: string | null) {
    if (!dataUrl || !this.textures) return;
    const seq = ++this.customPlayerTexSeq;

    const img = new Image();
    img.onload = () => {
      if (!this.scene || !this.textures) return;
      const nextKey = `custom_player_${seq}`;
      this.textures.addImage(nextKey, img);
      const prevKey = this.currentCustomPlayerTexKey;
      this.currentCustomPlayerTexKey = nextKey;

      if (this.playerSprite && this.playerSprite.scene) {
        this.playerSprite.setTexture(nextKey);
        this.playerSprite.setDisplaySize(44, 58);
        this.playerSprite.setOrigin(0.5, 1.0);
        this.playerSprite.setVisible(true);
      }

      if (prevKey && prevKey !== nextKey && this.textures.exists(prevKey)) {
        this.textures.remove(prevKey);
      }
    };
    img.src = dataUrl;

    if (blinkDataUrl) {
      const blinkImg = new Image();
      blinkImg.onload = () => {
        if (!this.scene || !this.textures) return;
        const nextBlinkKey = `custom_player_blink_${seq}`;
        this.textures.addImage(nextBlinkKey, blinkImg);
        const prevBlinkKey = this.currentCustomPlayerBlinkTexKey;
        this.currentCustomPlayerBlinkTexKey = nextBlinkKey;

        if (prevBlinkKey && prevBlinkKey !== nextBlinkKey && this.textures.exists(prevBlinkKey)) {
          this.textures.remove(prevBlinkKey);
        }
      };
      blinkImg.src = blinkDataUrl;
    }
  }

  private isMovementBlockedByPopup(): boolean {
    return Boolean(bridge.stateRef.current.isMovementBlocked);
  }

  private getActiveWalkablePolygons(): WalkableRect[] {
    return this.walkablePolygons.length > 0 ? this.walkablePolygons : this.pathPolygons;
  }

  private walkPlayerTo(targetX: number, targetY: number) {
    if (this.isMovementBlockedByPopup()) return;

    const target = this.getClosestPointOnWalkablePath(targetX, targetY);
    const playerStart = this.isPointOnWalkablePath(this.player.x, this.player.y, 4)
      ? { x: this.player.x, y: this.player.y }
      : this.getClosestPointOnWalkablePath(this.player.x, this.player.y);

    const waypoints = this.findPath(playerStart.x, playerStart.y, target.x, target.y);

    // Only skip a nearly identical first waypoint (< 2px) so corner waypoints around obstacles are never dropped
    if (
      waypoints.length > 0 &&
      Phaser.Math.Distance.Between(this.player.x, this.player.y, waypoints[0].x, waypoints[0].y) < 2
    ) {
      waypoints.shift();
    }

    if (waypoints.length > 0) {
      this.currentPathWaypoints = waypoints;
      this.moveTarget = waypoints[waypoints.length - 1];

      const ripple = this.add.circle(target.x, target.y, 8, 0xfbbf24, 0.9);
      this.tweens.add({
        targets: ripple,
        scale: 2.2,
        alpha: 0,
        duration: 300,
        onComplete: () => ripple.destroy(),
      });
    }
  }

  public rebuildCurrentRoom(newRestoration?: Record<BiomeId, number> | null) {
    if (newRestoration) {
      this.restorationData = newRestoration;
    }
    if (!this.worldContainer) return;
    this.buildRoom(this.currentRoomId);
  }

  /**
   * Opposite-side room transition handler:
   * Spawns comfortably far away from the edge (180-260px buffer)
   * so it never accidentally triggers an immediate room switch.
   */
  public changeRoom(biome: BiomeId, customSpawn?: { x: number; y: number }) {
    if ((biome === this.currentRoomId && !customSpawn) || this.isTransitioning) return;
    this.isTransitioning = true;
    sounds.playBloom();
    sounds.setBiome(biome);
    this.nextStepTime = this.time ? this.time.now + 600 : 0;

    const previousRoom = this.currentRoomId;

    let executed = false;
    const finishTransition = () => {
      if (executed) return;
      executed = true;

      this.currentRoomId = biome;
      this.buildRoom(biome);

      // Maintain user's zoom setting when moving between locations
      this.applyZoom(this.currentZoom);

      // Determine entry coordinates close to the entrance (safely offset from edge to not trigger back-transition)
      const w = this.canvasW;
      if (customSpawn) {
        this.teleportPlayer(customSpawn.x, customSpawn.y);
      } else if (biome === 'town') {
        if (previousRoom === 'clearing') {
          // Entering town from Farm: spawn at the eastern road
          this.teleportPlayer(w - 140, 428);
          if (this.playerSprite) this.playerSprite.setFlipX(true);
        } else {
          // Initial spawn on Honeybrook Town Main Street
          this.teleportPlayer(632, 428);
        }
      } else if (biome === 'clearing') {
        // Entering Bayer Farm from Town or a biome:
        if (previousRoom === 'town') {
          // Entered from Town on the West -> spawn near the town road entrance
          this.teleportPlayer(130, 210);
          if (this.playerSprite) this.playerSprite.setFlipX(false);
        } else if (previousRoom === 'lake') {
          // Lake is on Left -> entered farm on Left edge, spawn close to entrance at x = 70
          this.teleportPlayer(70, 420);
          if (this.playerSprite) this.playerSprite.setFlipX(true);
        } else if (previousRoom === 'grasslands') {
          // Grasslands is on Right -> entered farm on Right edge, spawn close to entrance at x = w - 70
          this.teleportPlayer(w - 70, 420);
          if (this.playerSprite) this.playerSprite.setFlipX(false);
        } else if (previousRoom === 'forest') {
          // Forest is North-West -> entered farm at North-West lane, spawn close to entrance at y = 70
          this.teleportPlayer(190, 70);
        } else if (previousRoom === 'tundra') {
          // Tundra is North-Center -> entered farm at North Avenue, spawn close to entrance at y = 70
          this.teleportPlayer(w / 2, 70);
        } else if (previousRoom === 'reefs') {
          // Reefs is South-Center -> entered farm at South Avenue, spawn close to entrance at y = 680
          this.teleportPlayer(w / 2, 680);
        } else if (previousRoom === 'desert') {
          // Desert is South-East -> entered farm at South-East lane, spawn close to entrance at y = 680
          this.teleportPlayer(w - 170, 680);
        } else {
          this.teleportPlayer(w / 2, 420);
        }
      } else {
        // Entering a specific Biome from Bayer Farm:
        if (biome === 'lake') {
          // Exited Farm on Left -> enter Lake on RIGHT edge close to entrance at x = w - 70
          this.teleportPlayer(w - 70, 375);
          if (this.playerSprite) this.playerSprite.setFlipX(false);
        } else if (biome === 'grasslands') {
          // Exited Farm on Right -> enter Grasslands on LEFT edge close to entrance at x = 70
          this.teleportPlayer(70, 375);
          if (this.playerSprite) this.playerSprite.setFlipX(true);
        } else if (biome === 'forest' || biome === 'tundra') {
          // Exited Farm on Top -> enter at BOTTOM edge close to entrance at y = 680
          this.teleportPlayer(w / 2, 680);
        } else if (biome === 'reefs' || biome === 'desert') {
          // Exited Farm on Bottom -> enter at TOP edge close to entrance at y = 70
          this.teleportPlayer(w / 2, 70);
        } else {
          this.teleportPlayer(w / 2, 375);
        }
      }

      if (biome === 'tundra') {
        this.nextFarmerBreathTime = this.time.now + 350;
      } else {
        this.isShivering = false;
        if (this.playerSprite) {
          this.playerSprite.x = 0;
          this.playerSprite.angle = 0;
        }
      }

      // Center camera immediately over player at new spawn and follow at constant 1:1 speed
      this.cameras.main.centerOn(this.player.x, this.player.y);
      this.cameras.main.startFollow(this.player, false, 1, 1);

      this.cameras.main.fadeIn(150, 0, 0, 0);
      this.time.delayedCall(200, () => {
        this.isTransitioning = false;
        // Add 1.2s cooldown so rapid edge/gate triggers cannot happen immediately after spawning
        this.transitionCooldownUntil = this.time.now + 1200;
      });
    };

    this.cameras.main.fadeOut(150, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, finishTransition);
    this.time.delayedCall(220, finishTransition);
  }

  private teleportPlayer(x: number, y: number) {
    this.player.setPosition(x, y);
    if (this.playerBody) {
      this.playerBody.reset(x, y);
      this.playerBody.setVelocity(0, 0);
    }
    this.moveTarget = null;
    this.currentPathWaypoints = [];
    this.cameras.main.centerOn(x, y);
    this.nextStepTime = (this.time ? this.time.now : 0) + 400;
  }

  private isPointOnWalkablePath(x: number, y: number, margin: number = 0): boolean {
    return isPointOnWalkablePath(this.getActiveWalkablePolygons(), x, y, margin);
  }

  private getClosestPointOnWalkablePath(x: number, y: number): { x: number; y: number } {
    return getClosestPointOnWalkablePath(this.getActiveWalkablePolygons(), x, y);
  }

  private hasDirectLineOfSight(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    margin: number = 0
  ): boolean {
    return hasDirectLineOfSight(this.getActiveWalkablePolygons(), x1, y1, x2, y2, margin);
  }

  private findPath(
    startX: number,
    startY: number,
    targetX: number,
    targetY: number
  ): { x: number; y: number }[] {
    return findPath(
      this.getActiveWalkablePolygons(),
      this.canvasW,
      this.canvasH,
      this.TILE_SIZE,
      startX,
      startY,
      targetX,
      targetY
    );
  }

  private buildRoom(biome: BiomeId) {
    if (!this.worldContainer) return;
    const previousTownNpcSnapshots = new Map<number, TownWalkingNpcSnapshot>();
    if (biome === 'town' && this.activeTownNpcs.length > 0) {
      for (const npc of this.activeTownNpcs) {
        previousTownNpcSnapshots.set(npc.index, {
          x: npc.container.x,
          y: npc.container.y,
          flipX: npc.sprite.flipX,
          speed: npc.speed,
          swayPhase: npc.swayPhase,
          waypoints: npc.waypoints.map((pt) => ({ x: pt.x, y: pt.y })),
          pauseUntil: npc.pauseUntil,
        });
      }
    }
    this.clearActiveTownNpcs();

    this.worldContainer.removeAll(true);
    this.easterEggsContainer.removeAll(true);
    this.footprintsContainer.removeAll(true);
    this.signsContainer.removeAll(true);
    this.roomTimers.forEach((t) => t.destroy());
    this.roomTimers = [];
    this.pathPolygons = [];
    this.walkablePolygons = [];
    this.currentHotspots = [];
    this.nearbyHotspot = null;
    bridge.stateRef.current.activeHotspotId = null;
    if (this.player) {
      this.lastFootprintPos = { x: this.player.x, y: this.player.y };
    }

    // Reset miniature easter egg state
    this.mushroomObj = null;
    if (this.mushroomJumpTween) {
      this.mushroomJumpTween.stop();
      this.mushroomJumpTween = null;
    }
    this.tundraIcePatch = null;
    this.isSlidingOnIce = false;
    this.grasslandsGrassPatch = null;
    this.pipObj = null;
    this.interactiveForestTrees = [];
    if (this.currentSpeechBubble) {
      this.currentSpeechBubble.destroy();
      this.currentSpeechBubble = null;
    }
    this.currentSpeechBubbleTail = null;
    this.speechBubbleFollowTarget = null;
    this.koaHoverPrompt = null;
    this.retiringFarmerSprite = null;
    this.retiringFarmerBubble = null;
    this.retiredFarmerSprite = null;
    this.retiredFarmerBubble = null;
    this.retiredFarmerFloatTweens = [];
    this.grandmaPersonSprite = null;
    this.grandmaBubble = null;
    this.isFarmerVisitingGrandma = false;
    this.isGrandmaTalkingToBarnaby = false;
    this.nonBlockingOverlayWalkTracker = null;
    (this as any)._lastGrandmaViewPos = null;
    (this as any)._lastFarmerIntroViewPos = null;
    (this as any)._lastFarmerConsultViewPos = null;
    if (this.playerSprite) {
      this.playerSprite.y = 0;
      this.playerSprite.angle = 0;
    }

    const currentRestorationVal = (this.restorationData?.[biome] ?? bridge.stateRef.current.restoration?.[biome] ?? 0);
    const isQuestCompleted = Boolean(bridge.stateRef.current.quests?.some((q: any) => q.biome === biome && q.completed));
    const isRestored = currentRestorationVal > 0 || isQuestCompleted;

    if (biome === 'town') {
      this.buildCuteUrbanTownRoom(previousTownNpcSnapshots);
    } else if (biome === 'clearing') {
      this.buildMaximalistFarmRoom(isRestored);
    } else {
      this.buildMaximalistBiomeRoom(biome, isRestored);
    }
  }

  private registerHotspot(hs: Hotspot) {
    this.currentHotspots.push(hs);
  }

  // ===============================================================
  // INTERACTIVE OBJECT HOVER GLOW HELPER
  // Makes clickable objects glow radiant golden amber on hover
  // ===============================================================
  private makeClickableAndGlow(
    target: any,
    onClick?: (pointer: Phaser.Input.Pointer) => void,
    options?: {
      glowRadius?: number;
      glowColor?: number;
      parentContainer?: Phaser.GameObjects.Container;
      glowOffset?: { x: number; y: number };
    }
  ) {
    target.setInteractive({ useHandCursor: true });

    let activeGlow: Phaser.GameObjects.Image | null = null;
    let activeTween: Phaser.Tweens.Tween | null = null;

    target.on('pointerover', () => {
      if (this.isMovementBlockedByPopup()) return;
      // 1. Highlight tint on sprite
      if (typeof target.setTint === 'function') {
        target.setTint(0xfff8b0);
      }

      // 2. Additive luminous glow halo aura
      if (!activeGlow && this.textures.exists('glow_aura')) {
        const ox = options?.glowOffset?.x ?? 0;
        const oy = options?.glowOffset?.y ?? 0;
        const gx = target.x !== undefined ? target.x + ox : ox;
        const gy = target.y !== undefined ? target.y + oy : oy;
        const container = options?.parentContainer || target.parentContainer;

        if (container && typeof container.add === 'function') {
          activeGlow = this.add.image(gx, gy, 'glow_aura');
          const radius = options?.glowRadius || Math.max(target.displayWidth || 60, target.displayHeight || 60) * 1.35;
          activeGlow.setDisplaySize(radius, radius);
          activeGlow.setBlendMode(Phaser.BlendModes.ADD);
          activeGlow.setTint(options?.glowColor || 0xffea00);
          activeGlow.setAlpha(0.7);
          container.add(activeGlow);
          container.sendToBack(activeGlow);
          activeTween = this.tweens.add({
            targets: activeGlow,
            alpha: { from: 0.5, to: 0.95 },
            duration: 650,
            yoyo: true,
            repeat: -1,
          });
        }
      }

      // 3. WebGL postFX glow if supported
      try {
        if (target.postFX?.addGlow) {
          target._hoverGlowFX = target.postFX.addGlow(0xfde047, 4, 0, false, 0.1, 8);
        }
      } catch {}
    });

    target.on('pointerout', () => {
      if (typeof target.clearTint === 'function') {
        target.clearTint();
      }
      if (activeTween) {
        activeTween.stop();
        activeTween = null;
      }
      if (activeGlow) {
        activeGlow.destroy();
        activeGlow = null;
      }
      try {
        if (target._hoverGlowFX && target.postFX?.remove) {
          target.postFX.remove(target._hoverGlowFX);
          target._hoverGlowFX = null;
        }
      } catch {}
    });

    if (onClick) {
      target.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
        event?.stopPropagation?.();
        pointer.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 250;
        if (this.isMovementBlockedByPopup()) return;
        onClick(pointer);
      });
    }
  }

  // ===============================================================
  // VINTAGE WOODEN POSTED SIGN HELPER (COMPACT RUSTIC SIGNS)
  // Crisp, high-resolution (3x) text with balanced, slim wooden posts
  // ===============================================================
  private createVintageWoodenSign(
    x: number,
    y: number,
    title: string,
    subtitle?: string,
    width: number = 135,
    baseHeight: number = 28,
    statusColor: string = '#fde68a',
    onClick?: () => void,
    postPos: 'bottom' | 'top' | 'none' = 'bottom'
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    // Legible pixel art font: Silkscreen at 3x resolution for tack-sharp camera zoom
    const pixelFont = "'Silkscreen', monospace";

    // Title Text: Pure white, clean 1.0px outline, resolution: 3 to stay crisp and readable
    const titleFontSize = subtitle ? '11px' : '11.5px';
    const titleText = this.add.text(0, 0, title, {
      fontSize: titleFontSize,
      fontStyle: 'bold',
      fontFamily: pixelFont,
      color: '#ffffff',
      stroke: '#140702',
      strokeThickness: 1.0,
      shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
      wordWrap: { width: width - 12, useAdvancedWrap: true },
      align: 'center',
      resolution: 3,
    }).setOrigin(0.5);

    let subText: Phaser.GameObjects.Text | null = null;
    if (subtitle) {
      subText = this.add.text(0, 0, subtitle, {
        fontSize: '9.5px',
        fontStyle: 'normal',
        fontFamily: pixelFont,
        color: statusColor || '#fde68a',
        stroke: '#140702',
        strokeThickness: 1.0,
        shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
        wordWrap: { width: width - 12, useAdvancedWrap: true },
        align: 'center',
        resolution: 3,
      }).setOrigin(0.5);
    }

    // Compact padding so sign fits snugly around text
    const titleHeight = Math.ceil(titleText.height);
    const subHeight = subText ? Math.ceil(subText.height) : 0;
    const textSpacing = 2;
    const verticalPadding = 12;
    const totalContentHeight = titleHeight + (subHeight > 0 ? subHeight + textSpacing : 0);
    const actualHeight = Math.max(baseHeight, Math.round(totalContentHeight + verticalPadding));

    // Integer-rounded positioning to prevent subpixel rasterization blurring
    if (subText) {
      titleText.y = Math.round(-actualHeight / 2 + verticalPadding / 2 + titleHeight / 2);
      subText.y = Math.round(titleText.y + titleHeight / 2 + textSpacing + subHeight / 2);
    } else {
      titleText.y = 0;
    }

    // Replacement wooden sign sprite (827x817; board occupies top ~56.7%, centered at y=0.283)
    const boardW = Math.max(width, 135);
    const boardH = Math.max(actualHeight + 6, 42);
    const totalImgH = boardH * (817 / 463);
    const signImg = this.add.image(0, 0, 'wooden_sign');
    signImg.setDisplaySize(boardW, totalImgH);
    if (postPos === 'top') {
      signImg.setFlipY(true);
      signImg.setOrigin(0.5, 1 - 0.283);
    } else {
      signImg.setOrigin(0.5, 0.283);
    }

    container.add(signImg);
    container.add(titleText);
    if (subText) {
      container.add(subText);
    }

    if (onClick) {
      this.makeClickableAndGlow(signImg, onClick, { parentContainer: container, glowRadius: width * 1.15 });
      titleText.setInteractive({ useHandCursor: true });
      titleText.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
        event?.stopPropagation?.();
        pointer.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 250;
        if (this.isMovementBlockedByPopup()) return;
        onClick();
      });
      if (subText) {
        subText.setInteractive({ useHandCursor: true });
        subText.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
          event?.stopPropagation?.();
          pointer.event?.stopPropagation?.();
          this.ignorePathClickUntil = this.time.now + 250;
          if (this.isMovementBlockedByPopup()) return;
          onClick();
        });
      }
    }

    this.signsContainer.add(container);
    return container;
  }

  // ===============================================================
  // INTEGRATED SHOP EMBLEM SIGN (WOODEN HANGING ICON PLAQUE)
  // ===============================================================
  private createIntegratedShopEmblemSign(
    x: number,
    y: number,
    iconSprite: string,
    woodColor: number,
    trimColor: number,
    onClick?: () => void
  ) {
    const container = this.add.container(x, y);

    // Subtle mounting bracket/post connecting sign into the shop eaves
    const bracket = this.add.rectangle(0, -11, 14, 4, 0x3b200d);
    const chainL = this.add.rectangle(-5, -8, 1.5, 5, 0x57534e);
    const chainR = this.add.rectangle(5, -8, 1.5, 5, 0x57534e);

    // Warm wooden plaque blended into the building facade
    const w = 24;
    const h = 20;
    const shadow = this.add.rectangle(1, 2, w, h, 0x000000, 0.28);
    const rim = this.add.rectangle(0, 1, w, h, trimColor);
    const face = this.add.rectangle(0, 1, w - 3, h - 3, woodColor);

    const emblem = this.add.image(0, 1, iconSprite);
    emblem.setDisplaySize(14, 14);

    container.add([bracket, chainL, chainR, shadow, rim, face, emblem]);

    if (onClick) {
      this.makeClickableAndGlow(face, onClick, { parentContainer: container, glowRadius: w + 4 });
    }
    this.worldContainer.add(container);
    return container;
  }

  /**
   * Composites a non-square grass photo at 1:1 scale across (w, h) using
   * alternating mirrored tiles and soft edge feathering so there is no
   * stretching/distortion and no obvious hard-edged repetition.
   */
  private createSeamlessGrassBackground(key: string, w: number, h: number): Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite {
    const cacheKey = `${key}_bg_${w}x${h}`;
    if (!this.textures.exists(cacheKey)) {
      const srcTex = this.textures.get(key);
      const srcImage = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
      const srcW = srcImage?.width ?? 0;
      const srcH = srcImage?.height ?? 0;

      if (!srcImage || srcW <= 0 || srcH <= 0) {
        return this.add.tileSprite(w / 2, h / 2, w, h, key);
      }

      const canvasTex = this.textures.createCanvas(cacheKey, w, h);
      const ctx = canvasTex?.getContext();
      if (!canvasTex || !ctx) {
        return this.add.tileSprite(w / 2, h / 2, w, h, key);
      }

      const overlapX = Math.min(180, Math.floor(srcW * 0.25));
      const overlapY = Math.min(140, Math.floor(srcH * 0.25));
      const stepX = Math.max(1, srcW - overlapX);
      const stepY = Math.max(1, srcH - overlapY);

      const tileCanvas = document.createElement('canvas');
      tileCanvas.width = srcW;
      tileCanvas.height = srcH;
      const tileCtx = tileCanvas.getContext('2d');

      if (tileCtx) {
        for (let row = 0; row * stepY < h; row++) {
          for (let col = 0; col * stepX < w; col++) {
            const destX = col * stepX;
            const destY = row * stepY;
            const flipX = col % 2 === 1;
            const flipY = row % 2 === 1;

            tileCtx.globalCompositeOperation = 'source-over';
            tileCtx.clearRect(0, 0, srcW, srcH);
            tileCtx.save();
            tileCtx.translate(flipX ? srcW : 0, flipY ? srcH : 0);
            tileCtx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
            tileCtx.drawImage(srcImage, 0, 0, srcW, srcH);
            tileCtx.restore();

            tileCtx.globalCompositeOperation = 'destination-in';
            if (col > 0) {
              const gradX = tileCtx.createLinearGradient(0, 0, srcW, 0);
              gradX.addColorStop(0, 'rgba(0,0,0,0)');
              gradX.addColorStop(overlapX / srcW, 'rgba(0,0,0,1)');
              gradX.addColorStop(1, 'rgba(0,0,0,1)');
              tileCtx.fillStyle = gradX;
              tileCtx.fillRect(0, 0, srcW, srcH);
            }
            if (row > 0) {
              const gradY = tileCtx.createLinearGradient(0, 0, 0, srcH);
              gradY.addColorStop(0, 'rgba(0,0,0,0)');
              gradY.addColorStop(overlapY / srcH, 'rgba(0,0,0,1)');
              gradY.addColorStop(1, 'rgba(0,0,0,1)');
              tileCtx.fillStyle = gradY;
              tileCtx.fillRect(0, 0, srcW, srcH);
            }

            ctx.drawImage(tileCanvas, destX, destY);
          }
        }
        canvasTex.refresh();
      }
    }

    return this.add.image(w / 2, h / 2, cacheKey);
  }

  // ===============================================================
  // CUTE URBAN TOWN: HONEYBROOK (1400x750 SCREEN-WIDE)
  // ===============================================================
  private buildCuteUrbanTownRoom(
    previousNpcSnapshots: Map<number, TownWalkingNpcSnapshot> = new Map()
  ) {
    const w = this.canvasW;
    const h = this.canvasH;

    // 1. Dead Grass until fixed, then Lush Green Park & Meadow Ground
    const clearingRestorationVal = (this.restorationData?.['clearing'] ?? bridge.stateRef.current.restoration?.['clearing'] ?? 0);
    const isClearingQuestCompleted = Boolean(bridge.stateRef.current.quests?.some((q: any) => q.biome === 'clearing' && q.completed));
    const isGrassRestored = clearingRestorationVal > 0 || isClearingQuestCompleted;

    const grassKey = isGrassRestored ? 'grass_flourish' : 'grass_dead';
    const ground = this.createSeamlessGrassBackground(grassKey, w, h);
    this.worldContainer.add(ground);

    // 2. Clean, Even Single Main Street + Dead-End Fountain Cul-de-Sac (NO path going off left side!)
    this.pathPolygons = [
      // Dead-End Fountain Cul-de-Sac on the West end of the road (stops at x = 136, NO left path!)
      new Phaser.Geom.Rectangle(136, 368, 132, 128),
      // Single Smooth Horizontal Main Street running from beneath the Fountain East to the Farm
      new Phaser.Geom.Rectangle(200, 396, w - 140, 72),
      // Short Path South to the Honeybrook Town Pool
      new Phaser.Geom.Rectangle(1096, 468, 56, 136),
    ];
    this.walkablePolygons = [...this.pathPolygons];

    // Render Seamless Pebble Texture on the Road & Cul-de-Sac
    this.renderBiomePaths('path_town');

    // 3. Dead-End Fountain at the West Terminus of the Road (Generated sprite + Animated Flowing Water!)
    const fountainX = 198;
    const fountainY = 426;
    const fountain = this.add.image(fountainX, fountainY, 'town_fountain');
    fountain.setDisplaySize(130, 136);
    this.worldContainer.add(fountain);

    // Animated Flowing Water Jets & Sparkling Basin Ripples
    const fountainFlowTimer = this.time.addEvent({
      delay: 140,
      loop: true,
      callback: () => {
        // Spawn two water droplets arcing left & right from the top spout into the basin
        [-1, 1].forEach((dir) => {
          const drop = this.add.circle(
            fountainX + dir * 4,
            fountainY - 38,
            Phaser.Math.FloatBetween(1.8, 2.8),
            Phaser.Math.RND.pick([0xe0f2fe, 0x7dd3fc, 0x38bdf8]),
            0.9
          );
          this.worldContainer.add(drop);
          const targetX = fountainX + dir * Phaser.Math.Between(22, 34);
          const targetY = fountainY + Phaser.Math.Between(6, 14);
          this.tweens.add({
            targets: drop,
            x: targetX,
            y: { value: targetY, ease: 'Quad.easeIn' },
            alpha: { from: 0.95, to: 0.1 },
            duration: 520,
            onComplete: () => {
              drop.destroy();
            },
          });
        });
      },
    });
    this.roomTimers.push(fountainFlowTimer);

    const fountainShimmerTimer = this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => {
        const rx = fountainX + Phaser.Math.Between(-30, 30);
        const ry = fountainY + Phaser.Math.Between(4, 16);
        const ring = this.add.ellipse(rx, ry, 8, 4, 0xffffff, 0);
        ring.setStrokeStyle(1.2, 0xe0f2fe, 0.75);
        this.worldContainer.add(ring);
        this.tweens.add({
          targets: ring,
          scaleX: 2.2,
          scaleY: 1.8,
          alpha: 0,
          duration: 700,
          ease: 'Sine.easeOut',
          onComplete: () => ring.destroy(),
        });
      },
    });
    this.roomTimers.push(fountainShimmerTimer);

    // 4. Extra Greenery: Generated Flowering Bushes & Trees (No polygon bushes!)
    const bushPositions = [
      { x: 112, y: 365 },
      { x: 105, y: 428 },
      { x: 112, y: 492 },
      { x: 175, y: 338 },
      { x: 175, y: 520 },
      { x: 1015, y: 342 },
      { x: 1128, y: 342 },
      { x: 1055, y: 520 },
      { x: 1338, y: 520 },
    ];
    bushPositions.forEach((bp) => {
      const bush = this.add.image(bp.x, bp.y, 'town_bush');
      bush.setDisplaySize(54, 46);
      this.worldContainer.add(bush);
    });

    // 5. COMMERCIAL SHOPS — Closer Together, Along One Road & On the SAME Side (North Side)!
    const shopRow: {
      id: 'bakery' | 'coffee_shop' | 'grocer' | 'diner' | 'florist' | 'farm_supply';
      sprite: string;
      x: number;
      y: number;
      emblemSprite: string;
      signBg: number;
      signBorder: number;
      hotspotName: string;
    }[] = [
      {
        id: 'bakery',
        sprite: 'bakery',
        x: 322,
        y: 262,
        emblemSprite: 'produce_bread',
        signBg: 0x7c2d12,
        signBorder: 0xd97706,
        hotspotName: 'Enter Bakery',
      },
      {
        id: 'coffee_shop',
        sprite: 'coffee_shop',
        x: 456,
        y: 262,
        emblemSprite: 'produce_coffee_cup',
        signBg: 0x451a03,
        signBorder: 0x92400e,
        hotspotName: 'Enter Coffee Shop',
      },
      {
        id: 'grocer',
        sprite: 'grocer',
        x: 590,
        y: 262,
        emblemSprite: 'produce_corn',
        signBg: 0x14532d,
        signBorder: 0x4d7c0f,
        hotspotName: 'Enter Grocery Store',
      },
      {
        id: 'diner',
        sprite: 'diner',
        x: 724,
        y: 262,
        emblemSprite: 'produce_rice',
        signBg: 0x7f1d1d,
        signBorder: 0xb45309,
        hotspotName: 'Enter Diner',
      },
      {
        id: 'florist',
        sprite: 'florist',
        x: 858,
        y: 262,
        emblemSprite: 'produce_tundra_flower',
        signBg: 0x115e59,
        signBorder: 0xca8a04,
        hotspotName: 'Enter Florist Shop',
      },
      {
        id: 'farm_supply',
        sprite: 'farm_supply',
        x: 992,
        y: 262,
        emblemSprite: 'produce_wheat',
        signBg: 0x5c2c16,
        signBorder: 0xb45309,
        hotspotName: 'Enter Farm Supply',
      },
    ];

    const inv = bridge.stateRef.current.cropInventory ?? {
      wheat: 0,
      corn: 0,
      apple: 0,
      coffee_beans: 0,
      sunflower: 0,
      rice: 0,
    };
    const supply = bridge.stateRef.current.townFoodSupply;

    const isShopOpen = (id: typeof shopRow[number]['id']): { open: boolean } => {
      switch (id) {
        case 'bakery':
          return {
            open: (inv.wheat ?? 0) >= 1 || (supply?.breadBaked ?? 0) >= 1,
          };
        case 'coffee_shop':
          return {
            open: (inv.coffee_beans ?? 0) >= 1 || (supply?.coffeeBrewed ?? 0) >= 1,
          };
        case 'grocer':
          return {
            open:
              (inv.corn ?? 0) >= 1 ||
              (inv.apple ?? 0) >= 1 ||
              (inv.sunflower ?? 0) >= 1 ||
              (supply?.groceriesStocked ?? 0) >= 1,
          };
        case 'diner':
          return {
            open:
              (inv.corn ?? 0) >= 1 ||
              (inv.apple ?? 0) >= 1 ||
              (inv.sunflower ?? 0) >= 1 ||
              (inv.wheat ?? 0) >= 1 ||
              (supply?.mealsServed ?? 0) >= 1,
          };
        case 'florist':
          return {
            open: (inv.sunflower ?? 0) >= 1 || (supply?.flowersSold ?? 0) >= 1,
          };
        case 'farm_supply':
          return { open: true };
      }
    };

    shopRow.forEach((shop) => {
      const { open } = isShopOpen(shop.id);
      const textureKey = open ? `shop_${shop.id}` : `shop_${shop.id}_dark`;
      const bldg = this.add.image(shop.x, shop.y, textureKey);
      bldg.setDisplaySize(136, 136);
      const enterShop = () => {
        sounds.playClick();
        if (!open) {
          this.spawnFloatingBubble(
            shop.x,
            shop.y - 60,
            'This shop closed down due to lack of supplies.'
          );
          return;
        }
        bridge.stateRef.current.openTownBuilding(shop.id);
      };
      this.makeClickableAndGlow(bldg, enterShop);
      this.worldContainer.add(bldg);

      // Small emblem sign integrated directly into the building facade
      this.createIntegratedShopEmblemSign(
        shop.x,
        shop.y - 26,
        shop.emblemSprite,
        shop.signBg,
        shop.signBorder,
        enterShop
      );

      this.registerHotspot({
        id: `town_bldg_${shop.id}`,
        name: open ? shop.hotspotName : `${shop.hotspotName} (Closed)`,
        x: shop.x,
        y: shop.y + 82,
        iconSprite: textureKey,
        type: 'town_building',
        buildingId: shop.id,
      });
    });

    // 6. GRANDMA'S HOUSE (Consistent with the other houses)
    const grandmaHouse = this.add.image(1126, 262, 'npc_bldg_1');
    grandmaHouse.setDisplaySize(136, 136);
    this.makeClickableAndGlow(grandmaHouse, () => {
      sounds.playClick();
      bridge.stateRef.current.openTownBuilding('grandma');
    });
    this.worldContainer.add(grandmaHouse);

    // FULL PERSON: Grandma Evelyn standing right in front of her porch (stays right here when talking!)
    const grandmaX = 1176;
    const grandmaY = 355;
    const grandmaPerson = this.add.image(grandmaX, grandmaY, 'person_grandma');
    grandmaPerson.setDisplaySize(38, 76).setOrigin(0.5, 1.0);
    this.grandmaPersonSprite = grandmaPerson;
    this.syncGrandmaSpriteTexture();
    this.tweens.add({
      targets: grandmaPerson,
      y: { from: grandmaY, to: grandmaY - 3 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const openGrandma = () => {
      sounds.playClick();
      bridge.stateRef.current.openTownBuilding('grandma');
    };
    this.makeClickableAndGlow(grandmaPerson, openGrandma, { glowRadius: 72 });
    this.worldContainer.add(grandmaPerson);

    this.grandmaBubble = this.createIdleEllipsisBubble(grandmaX, grandmaY - 82, openGrandma);
    this.grandmaBubble.setVisible(bridge.stateRef.current.activeTownBuilding !== 'grandma');

    this.registerHotspot({
      id: 'town_bldg_grandma',
      name: 'Talk to Grandma Evelyn',
      x: grandmaX,
      y: grandmaY,
      iconSprite: 'person_grandma',
      type: 'town_building',
      buildingId: 'grandma',
    });

    // 6b. Glowing Sidewalk Lights (added BEFORE south-row houses so houses layer on top)
    // 6 lights per row (1.5x the original 4), evenly spaced & slightly smaller
    const lampXs = [278, 436, 595, 753, 912, 1070];
    lampXs.forEach((lx) => {
      // North sidewalk light (off the road, centered at y = 382)
      const nLamp = this.add.image(lx, 382, 'sidewalk_light').setDisplaySize(44, 34).setOrigin(0.5, 0.5);
      // South grass/sidewalk light (off the road, centered at y = 496)
      const sLamp = this.add.image(lx, 496, 'sidewalk_light').setDisplaySize(44, 34).setOrigin(0.5, 0.5);
      this.worldContainer.add([nLamp, sLamp]);
    });

    // 7. OTHER SIDE OF THE ROAD (South Side): Residential NPC Houses
    // Lights start off and turn on one-by-one as crops return (symbolizing families moving back in)
    const cropBiomes = ['lake', 'forest', 'tundra', 'grasslands', 'reefs', 'desert'] as const;
    const cropPlots = bridge.stateRef.current.cropPlots ?? {};
    const returnedCropsCount = cropBiomes.filter((b) => {
      const plot = cropPlots[b];
      return plot?.status === 'grown' || (plot?.harvestCount ?? 0) > 0;
    }).length;

    const npcBuildingKeys = ['npc_bldg_1', 'npc_bldg_2', 'npc_bldg_3', 'npc_bldg_4', 'npc_bldg_5'];
    const npcXs = [322, 488, 654, 820, 986];
    npcXs.forEach((nx, idx) => {
      const isLit = idx < returnedCropsCount;
      const key = isLit ? npcBuildingKeys[idx] : `${npcBuildingKeys[idx]}_dark`;
      const npcBldg = this.add.image(nx, 560, key);
      npcBldg.setDisplaySize(140, 140);
      this.worldContainer.add(npcBldg);
    });

    // 7b. HONEYBROOK TOWN SWIMMING POOL (South-East Park) & RETIRED FARMER
    const poolX = 1246;
    const poolY = 580;

    const poolSprite = this.add.image(poolX, poolY, 'town_pool');
    poolSprite.setDisplaySize(176, 121);
    this.worldContainer.add(poolSprite);

    // Animated sparkling water splashes & shimmering ripples (matching the fountain!)
    const poolSplashTimer = this.time.addEvent({
      delay: 200,
      loop: true,
      callback: () => {
        const sx = poolX + Phaser.Math.Between(-38, 34);
        const sy = poolY + Phaser.Math.Between(-18, 16);
        const drop = this.add.circle(
          sx,
          sy,
          Phaser.Math.FloatBetween(1.6, 2.6),
          Phaser.Math.RND.pick([0xe0f2fe, 0x7dd3fc, 0x38bdf8]),
          0.85
        );
        this.worldContainer.add(drop);
        this.tweens.add({
          targets: drop,
          x: sx + Phaser.Math.Between(-8, 8),
          y: { value: sy - Phaser.Math.Between(6, 12), ease: 'Sine.easeOut' },
          alpha: { from: 0.9, to: 0 },
          duration: 480,
          onComplete: () => drop.destroy(),
        });
      },
    });
    this.roomTimers.push(poolSplashTimer);

    const poolRippleTimer = this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => {
        const rx = poolX + Phaser.Math.Between(-40, 34);
        const ry = poolY + Phaser.Math.Between(-18, 18);
        const ring = this.add.ellipse(rx, ry, 10, 5, 0xffffff, 0);
        ring.setStrokeStyle(1.2, 0xe0f2fe, 0.8);
        this.worldContainer.add(ring);
        this.tweens.add({
          targets: ring,
          scaleX: 2.3,
          scaleY: 1.8,
          alpha: 0,
          duration: 800,
          ease: 'Sine.easeOut',
          onComplete: () => ring.destroy(),
        });
      },
    });
    this.roomTimers.push(poolRippleTimer);

    this.grandmaPorchPos = { x: grandmaX, y: grandmaY };
    if (bridge.stateRef.current.hasFarmerRetired) {
      const retiredFarmerX = poolX - 6;
      const retiredFarmerY = poolY + 24;
      this.retiredFarmerHome = { x: retiredFarmerX, y: retiredFarmerY };
      const retiredFarmer = this.add.image(retiredFarmerX, retiredFarmerY, 'old_farmer_lounge');
      retiredFarmer.setDisplaySize(52, 80).setOrigin(0.5, 1.0);
      this.retiredFarmerSprite = retiredFarmer;
      this.startRetiredFarmerFloat();
      const openConsult = () => {
        if (this.isFarmerVisitingGrandma) return;
        sounds.playClick();
        bridge.stateRef.current.openFarmerConsultModal();
      };
      this.makeClickableAndGlow(retiredFarmer, openConsult, { glowRadius: 85 });
      this.worldContainer.add(retiredFarmer);

      this.retiredFarmerBubble = this.createIdleEllipsisBubble(
        retiredFarmerX,
        retiredFarmerY - 84,
        openConsult
      );
      this.retiredFarmerBubble.setVisible(
        !bridge.stateRef.current.isFarmerConsultOpen && !this.isFarmerVisitingGrandma
      );

      this.registerHotspot({
        id: 'town_retired_farmer',
        name: 'Consult Farmer Barnaby',
        x: retiredFarmerX,
        y: retiredFarmerY,
        iconSprite: 'old_farmer_lounge',
        type: 'farmer_consult',
      });
    }

    // 7c. Town Trees (rendered after houses & pool so they appear in front)
    const treePositions = [
      // West Green Park (Blocking off left side behind fountain with lush nature)
      { x: 58, y: 170 },
      { x: 92, y: 275 },
      { x: 52, y: 390 },
      { x: 64, y: 505 },
      { x: 95, y: 625 },
      { x: 185, y: 245 },
      { x: 195, y: 615 },
      // North Canopy Behind Shops
      { x: 255, y: 135 },
      { x: 1185, y: 225 },
      { x: 1315, y: 145 },
      // South-East Park Grove (framing the Town Pool)
      { x: 1058, y: 635 },
      { x: 1354, y: 615 },
    ];
    treePositions.forEach((pos, idx) => {
      const treeKey = idx % 3 === 1 || idx % 5 === 2 ? 'trees_blossom' : 'trees';
      const tree = this.add.image(pos.x, pos.y, treeKey);
      tree.setDisplaySize(88, 88).setOrigin(0.5, 0.85);
      this.worldContainer.add(tree);
      this.tweens.add({
        targets: tree,
        angle: { from: -2, to: 2 },
        duration: 2200 + (idx % 5) * 320,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    // 8. Eastern Road Edge: Generated Wooden Arrow Sign Pointing to Bayer Farm
    const isFarmUnlocked = Boolean(bridge.stateRef.current.isBiomePathUnlocked('clearing'));
    const triggerFarm = () => {
      if (!bridge.stateRef.current.isBiomePathUnlocked('clearing')) {
        sounds.playBuzzer();
        this.spawnFloatingBubble(
          w - 95,
          318,
          'Talk to Grandma Evelyn before heading to the farm!'
        );
        return;
      }
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('clearing');
    };

    const farmRoadContainer = this.add.container(w - 65, 430);
    farmRoadContainer.setSize(115, 68);
    farmRoadContainer.setInteractive({ useHandCursor: true });
    farmRoadContainer.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerFarm();
    });
    this.worldContainer.add(farmRoadContainer);

    const farmArrowSign = this.add.image(w - 78, 395, 'farm_arrow_sign');
    farmArrowSign.setDisplaySize(88, 73).setOrigin(0.5, 1.0);
    if (!isFarmUnlocked) {
      farmArrowSign.setTint(0xa8a29e).setAlpha(0.88);
    }
    this.makeClickableAndGlow(farmArrowSign, triggerFarm, { glowRadius: 96 });
    const farmArrowLabel = this.add.text(w - 78 - 5, 395 - 51, 'FARM', {
      fontSize: '10px',
      fontStyle: 'bold',
      fontFamily: "'Silkscreen', monospace",
      color: isFarmUnlocked ? '#ffffff' : '#e7e5e4',
      stroke: '#140702',
      strokeThickness: 1.5,
      shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
      resolution: 3,
    }).setOrigin(0.5);
    this.worldContainer.add([farmArrowSign, farmArrowLabel]);

    if (!isFarmUnlocked) {
      const farmLockBadge = this.add.text(w - 82, 395 - 82, 'TALK TO GRANDMA', {
        fontFamily: '"Silkscreen", monospace',
        fontSize: '8px',
        color: '#fef3c7',
        backgroundColor: '#5c2c16',
        padding: { x: 5, y: 2.5 },
        resolution: 3,
      }).setOrigin(0.5);
      this.worldContainer.add(farmLockBadge);
    }

    this.registerHotspot({
      id: 'town_gate_farm',
      name: 'Travel to Farm',
      x: w - 85,
      y: 430,
      type: 'gate',
      targetBiome: 'clearing',
    });

    // 10. Randomly-Generated Walking Town NPCs as Honeybrook Becomes Populated
    const openFoodShopsCount = (
      ['bakery', 'coffee_shop', 'grocer', 'diner', 'florist'] as const
    ).filter((id) => isShopOpen(id).open).length;
    const stockedShopsCount = [
      (supply?.breadBaked ?? 0) > 0,
      (supply?.coffeeBrewed ?? 0) > 0,
      (supply?.groceriesStocked ?? 0) > 0,
      (supply?.mealsServed ?? 0) > 0,
      (supply?.flowersSold ?? 0) > 0,
    ].filter(Boolean).length;

    this.townOpenShopXs = shopRow
      .filter((s) => isShopOpen(s.id).open)
      .map((s) => s.x);
    this.townLitHouseXs = npcXs.filter((_, idx) => idx < returnedCropsCount);

    const fromCrops = returnedCropsCount > 0 ? returnedCropsCount + 1 : 0;
    const fromShops =
      stockedShopsCount > 0 ? stockedShopsCount : openFoodShopsCount > 0 ? 1 : 0;
    const targetNpcCount = Math.min(10, fromCrops + fromShops);

    this.spawnTownWalkingNpcs(targetNpcCount, previousNpcSnapshots);
  }

  private clearActiveTownNpcs() {
    for (const npc of this.activeTownNpcs) {
      if (npc.container && npc.container.scene) {
        npc.container.destroy();
      }
    }
    this.activeTownNpcs = [];
  }

  private getTownNpcWalkablePolys(): WalkableRect[] {
    const maxMainStreetRight = Math.max(1180, this.canvasW - 155);
    return [
      // Fountain Cul-de-Sac plaza
      { x: 142, y: 374, width: 124, height: 116 },
      // Horizontal Main Street (kept safely west of the Farm exit trigger)
      { x: 200, y: 402, width: maxMainStreetRight - 200, height: 60 },
      // South walkway down to the Honeybrook Town Pool (overlaps Main Street for A* turns)
      { x: 1102, y: 430, width: 44, height: 166 },
    ];
  }

  private getTownNpcObstacles(): WalkableRect[] {
    // Stone fountain water basin in the center of the West cul-de-sac
    return [{ x: 168, y: 404, width: 60, height: 46 }];
  }

  private loadNpcCharacterTextures(
    config: CharacterConfig
  ): Promise<{ openKey: string; blinkKey: string } | null> {
    const cfgId = getCharacterConfigKey(config).replace(/[^a-z0-9_]/gi, '');
    const openKey = `npc_char_open_${cfgId}`;
    const blinkKey = `npc_char_blink_${cfgId}`;

    if (this.textures.exists(openKey) && this.textures.exists(blinkKey)) {
      return Promise.resolve({ openKey, blinkKey });
    }

    const existing = this.npcTextureLoadPromises.get(cfgId);
    if (existing) return existing;

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    const promise = Promise.all([
      composeCharacterDataUrl(config, { cropToBounds: true, eyesOpen: true }),
      composeCharacterDataUrl(config, { cropToBounds: true, eyesOpen: false }),
    ])
      .then(async ([openUrl, blinkUrl]) => {
        if (!openUrl || !blinkUrl) return null;
        const [openImg, blinkImg] = await Promise.all([
          loadImg(openUrl),
          loadImg(blinkUrl),
        ]);
        if (!this.scene || !this.textures) return null;
        if (!this.textures.exists(openKey)) {
          this.textures.addImage(openKey, openImg);
        }
        if (!this.textures.exists(blinkKey)) {
          this.textures.addImage(blinkKey, blinkImg);
        }
        return { openKey, blinkKey };
      })
      .catch((err) => {
        console.warn('Could not compose town NPC sprite:', err);
        this.npcTextureLoadPromises.delete(cfgId);
        return null;
      });

    this.npcTextureLoadPromises.set(cfgId, promise);
    return promise;
  }

  private pickNextTownNpcDestination(
    fromX: number,
    fromY: number
  ): { x: number; y: number } {
    const polys = this.getTownNpcWalkablePolys();
    const obstacles = this.getTownNpcObstacles();
    const maxMainStreetRight = Math.max(1180, this.canvasW - 165);

    const candidates: { x: number; y: number }[] = [];

    // Open shopfronts along North side of Main Street + Grandma's porch
    for (const sx of this.townOpenShopXs) {
      candidates.push({
        x: sx + Phaser.Math.Between(-24, 24),
        y: Phaser.Math.Between(406, 418),
      });
    }
    candidates.push({
      x: 1140 + Phaser.Math.Between(-24, 24),
      y: Phaser.Math.Between(406, 420),
    });

    // Lit residential houses along South side of Main Street
    for (const hx of this.townLitHouseXs) {
      candidates.push({
        x: hx + Phaser.Math.Between(-26, 26),
        y: Phaser.Math.Between(446, 458),
      });
    }

    // Fountain cul-de-sac perimeter spots (around the basin)
    candidates.push(
      { x: Phaser.Math.Between(238, 262), y: Phaser.Math.Between(388, 472) },
      { x: Phaser.Math.Between(170, 226), y: Phaser.Math.Between(378, 396) },
      { x: Phaser.Math.Between(170, 226), y: Phaser.Math.Between(458, 482) },
      { x: Phaser.Math.Between(148, 160), y: Phaser.Math.Between(404, 454) }
    );

    // Town pool walkway
    candidates.push({
      x: Phaser.Math.Between(1108, 1138),
      y: Phaser.Math.Between(500, 586),
    });

    // Several general Main Street promenade points for lively east-west strolling
    for (let i = 0; i < 4; i++) {
      candidates.push({
        x: Phaser.Math.Between(255, maxMainStreetRight),
        y: Phaser.Math.Between(408, 456),
      });
    }

    // Shuffle and pick a destination comfortably far away so NPCs take real walks
    const shuffled = Phaser.Utils.Array.Shuffle([...candidates]);
    for (const raw of shuffled) {
      const snapped = getClosestPointOnWalkablePath(
        polys,
        raw.x,
        raw.y,
        obstacles,
        4,
        3
      );
      if (Phaser.Math.Distance.Between(fromX, fromY, snapped.x, snapped.y) >= 120) {
        return snapped;
      }
    }

    const fallback = shuffled[0] ?? { x: 640, y: 430 };
    return getClosestPointOnWalkablePath(
      polys,
      fallback.x,
      fallback.y,
      obstacles,
      4,
      3
    );
  }

  private assignTownNpcRoute(npc: TownWalkingNpc) {
    const polys = this.getTownNpcWalkablePolys();
    const obstacles = this.getTownNpcObstacles();
    const startX = npc.container.x;
    const startY = npc.container.y;
    const dest = this.pickNextTownNpcDestination(startX, startY);

    const route = findPath(
      polys,
      this.canvasW,
      this.canvasH,
      this.TILE_SIZE,
      startX,
      startY,
      dest.x,
      dest.y,
      obstacles,
      2
    );

    if (
      route.length > 0 &&
      Phaser.Math.Distance.Between(startX, startY, route[0].x, route[0].y) < 2
    ) {
      route.shift();
    }

    npc.waypoints = route;
  }

  private spawnTownWalkingNpcs(
    targetCount: number,
    previousSnapshots: Map<number, TownWalkingNpcSnapshot>
  ) {
    if (targetCount <= 0) {
      // Reset roster if town is completely unpopulated (e.g. new game / game reset)
      this.townNpcRoster = [];
      return;
    }

    const playerConfig = bridge.stateRef.current.characterConfig;
    while (this.townNpcRoster.length < targetCount) {
      const exclude = playerConfig
        ? [playerConfig, ...this.townNpcRoster]
        : [...this.townNpcRoster];
      this.townNpcRoster.push(createRandomCharacterConfig(exclude));
    }

    if (!this.textures.exists('player_placeholder')) {
      const canvasTex = this.textures.createCanvas('player_placeholder', 1, 1);
      canvasTex?.refresh();
    }

    const polys = this.getTownNpcWalkablePolys();
    const obstacles = this.getTownNpcObstacles();
    const now = this.time ? this.time.now : 0;

    // Curated spawn anchors across Honeybrook so townsfolk appear well-spaced
    const spawnAnchors: { x: number; y: number }[] = [
      ...this.townLitHouseXs.map((hx) => ({ x: hx, y: 452 })),
      ...this.townOpenShopXs.map((sx) => ({ x: sx, y: 412 })),
      { x: 248, y: 428 },
      { x: 520, y: 432 },
      { x: 780, y: 424 },
      { x: 1045, y: 436 },
      { x: 1124, y: 535 },
    ];

    for (let i = 0; i < targetCount; i++) {
      const config = this.townNpcRoster[i];
      const snapshot = previousSnapshots.get(i);

      let startX: number;
      let startY: number;
      if (snapshot) {
        startX = snapshot.x;
        startY = snapshot.y;
      } else {
        const anchor = spawnAnchors[i % spawnAnchors.length];
        const jitterX = anchor.x + ((i * 37) % 36) - 18;
        const jitterY = anchor.y + ((i * 19) % 16) - 8;
        const snapped = getClosestPointOnWalkablePath(
          polys,
          jitterX,
          jitterY,
          obstacles,
          4,
          3
        );
        startX = snapped.x;
        startY = snapped.y;
      }

      const container = this.add.container(startX, startY);
      container.setDepth(42 + (startY / this.canvasH) * 10);

      const shadow = this.add.ellipse(0, 0, 30, 9, 0x000000, 0.42);
      const sprite = this.add.image(0, 0, 'player_placeholder');
      sprite.setDisplaySize(44, 58);
      sprite.setOrigin(0.5, 1.0);
      sprite.setVisible(false);
      if (snapshot) {
        sprite.setFlipX(snapshot.flipX);
      } else {
        sprite.setFlipX(i % 2 === 0);
      }

      container.add([shadow, sprite]);

      const npc: TownWalkingNpc = {
        index: i,
        config,
        container,
        sprite,
        openTexKey: null,
        blinkTexKey: null,
        isBlinking: false,
        nextBlinkAt: now + Phaser.Math.Between(1200, 3800),
        blinkEndAt: 0,
        speed: snapshot ? snapshot.speed : Phaser.Math.Between(64, 92),
        swayPhase: snapshot ? snapshot.swayPhase : Phaser.Math.FloatBetween(0, Math.PI * 2),
        waypoints: snapshot ? snapshot.waypoints : [],
        pauseUntil: snapshot
          ? snapshot.pauseUntil
          : i % 3 === 2
          ? now + Phaser.Math.Between(600, 1600)
          : now,
      };

      if (!snapshot && npc.pauseUntil <= now) {
        this.assignTownNpcRoute(npc);
      }

      this.activeTownNpcs.push(npc);

      this.loadNpcCharacterTextures(config).then((keys) => {
        if (!keys || !npc.sprite || !npc.sprite.scene || !this.textures) return;
        npc.openTexKey = keys.openKey;
        npc.blinkTexKey = keys.blinkKey;
        const activeKey = npc.isBlinking ? keys.blinkKey : keys.openKey;
        if (this.textures.exists(activeKey)) {
          npc.sprite.setTexture(activeKey);
          npc.sprite.setDisplaySize(44, 58);
          npc.sprite.setOrigin(0.5, 1.0);
          npc.sprite.setVisible(true);
        }
      });
    }
  }

  private updateTownWalkingNpcs(time: number, dt: number) {
    if (this.currentRoomId !== 'town' || this.activeTownNpcs.length === 0) return;

    const polys = this.getTownNpcWalkablePolys();
    const obstacles = this.getTownNpcObstacles();

    for (const npc of this.activeTownNpcs) {
      if (!npc.container || !npc.container.scene) continue;

      // Periodic randomized eye blinking (matching main character)
      if (npc.openTexKey && npc.blinkTexKey) {
        if (!npc.isBlinking && time >= npc.nextBlinkAt) {
          if (this.textures.exists(npc.blinkTexKey)) {
            npc.isBlinking = true;
            npc.blinkEndAt = time + 130;
            npc.sprite.setTexture(npc.blinkTexKey);
            npc.sprite.setDisplaySize(44, 58);
            npc.sprite.setOrigin(0.5, 1.0);
          } else {
            npc.nextBlinkAt = time + 2800;
          }
        } else if (npc.isBlinking && time >= npc.blinkEndAt) {
          npc.isBlinking = false;
          npc.nextBlinkAt = time + Phaser.Math.Between(2400, 4200);
          if (this.textures.exists(npc.openTexKey)) {
            npc.sprite.setTexture(npc.openTexKey);
            npc.sprite.setDisplaySize(44, 58);
            npc.sprite.setOrigin(0.5, 1.0);
          }
        }
      }

      if (time < npc.pauseUntil) {
        npc.sprite.angle = 0;
        continue;
      }

      if (npc.waypoints.length === 0) {
        this.assignTownNpcRoute(npc);
        if (npc.waypoints.length === 0) {
          npc.pauseUntil = time + Phaser.Math.Between(900, 1800);
          npc.sprite.angle = 0;
          continue;
        }
      }

      let remainingStep = npc.speed * dt;
      let curX = npc.container.x;
      let curY = npc.container.y;
      let moveDirX = 0;

      while (remainingStep > 0 && npc.waypoints.length > 0) {
        const target = npc.waypoints[0];
        const dx = target.x - curX;
        const dy = target.y - curY;
        const dist = Math.hypot(dx, dy);

        if (Math.abs(dx) > 0.05) {
          moveDirX = dx;
        }

        if (dist <= remainingStep) {
          curX = target.x;
          curY = target.y;
          remainingStep -= dist;
          npc.waypoints.shift();
          if (npc.waypoints.length === 0) {
            // Reached destination: pause briefly to browse/chat/admire before strolling on
            npc.pauseUntil = time + Phaser.Math.Between(1200, 3400);
          }
        } else {
          const nx = curX + (dx / dist) * remainingStep;
          const ny = curY + (dy / dist) * remainingStep;
          if (isPointOnWalkablePath(polys, nx, ny, 3, obstacles, 1)) {
            curX = nx;
            curY = ny;
          } else {
            npc.waypoints = [];
            npc.pauseUntil = time + Phaser.Math.Between(500, 1200);
          }
          remainingStep = 0;
        }
      }

      const movedDist = Phaser.Math.Distance.Between(
        npc.container.x,
        npc.container.y,
        curX,
        curY
      );

      if (movedDist > 0.05) {
        npc.container.setPosition(curX, curY);
        npc.container.setDepth(42 + (curY / this.canvasH) * 10);

        // Same facing convention as main character (flipX=true facing right, false facing left)
        if (moveDirX > 0.05) {
          npc.sprite.setFlipX(true);
        } else if (moveDirX < -0.05) {
          npc.sprite.setFlipX(false);
        }

        npc.sprite.angle = Math.sin(time * 0.012 + npc.swayPhase) * 4.2;
      } else {
        npc.sprite.angle = 0;
      }
    }
  }

  // ===============================================================
  // FULL-WIDTH HORIZONTAL BAYER FARM (1400x750 SCREEN-WIDE)
  // ===============================================================
  private buildMaximalistFarmRoom(isFarmRestoredParam?: boolean) {
    const w = this.canvasW;
    const h = this.canvasH;
    const currentRestorationVal = (this.restorationData?.['clearing'] ?? bridge.stateRef.current.restoration?.['clearing'] ?? 0);
    const isQuestCompleted = Boolean(bridge.stateRef.current.quests?.some((q: any) => q.biome === 'clearing' && q.completed));
    const isFarmRestored = isFarmRestoredParam ?? (currentRestorationVal > 0 || isQuestCompleted);

    // 1. Detailed Grass Background spanning full width without distortion
    const grassKey = isFarmRestored ? 'grass_flourish' : 'grass_dead';
    const lawn = this.createSeamlessGrassBackground(grassKey, w, h);
    this.worldContainer.add(lawn);

    // 2. Walkable Dirt Path Network (Connected core farm loop + biome exits unlocked as seeds are planted)
    const isPlanted = (b: FarmCropBiome) => bridge.stateRef.current.isBiomePathUnlocked(b);
    this.pathPolygons = [
      // Central Main Plaza
      new Phaser.Geom.Rectangle(w / 2 - 70, 350, 140, 140),
      // Core Horizontal Farm Avenue (connects West Town Connector to Central Plaza & East Desert/Grasslands junction)
      new Phaser.Geom.Rectangle(160, 390, w - 300, 60),
      // West Town Road leading offscreen West to Honeybrook Town + Connector down to Main Farm Avenue
      new Phaser.Geom.Rectangle(-60, 180, 280, 60),
      new Phaser.Geom.Rectangle(160, 180, 60, 270),
    ];
    if (isPlanted('lake')) {
      // West Highway extending offscreen West to Crystal Lake
      this.pathPolygons.push(new Phaser.Geom.Rectangle(-60, 390, 220, 60));
    }
    if (isPlanted('grasslands')) {
      // East Highway extending offscreen East to Prairie Grasslands
      this.pathPolygons.push(new Phaser.Geom.Rectangle(w - 200, 390, 260, 60));
    }
    if (isPlanted('tundra')) {
      // North Avenue extending offscreen North to Glacial Tundra (connects cleanly into Central Plaza)
      this.pathPolygons.push(new Phaser.Geom.Rectangle(w / 2 - 30, -60, 60, 480));
    }
    if (isPlanted('reefs')) {
      // South Avenue extending offscreen South to Coral Reefs (connects cleanly into Central Plaza)
      this.pathPolygons.push(new Phaser.Geom.Rectangle(w / 2 - 30, 420, 60, 390));
    }
    if (isPlanted('forest')) {
      // North-West Lane extending offscreen North to Forest
      this.pathPolygons.push(new Phaser.Geom.Rectangle(160, -60, 60, 240));
    }
    if (isPlanted('desert')) {
      // South-East Lane extending offscreen South to Desert
      this.pathPolygons.push(new Phaser.Geom.Rectangle(w - 200, 450, 60, 360));
    }
    this.walkablePolygons = [...this.pathPolygons];
    if (isPlanted('desert')) {
      // Overlap horizontal avenue cleanly for corner pathfinding without altering path rendering
      this.walkablePolygons.push({ x: w - 200, y: 390, width: 60, height: 420 });
    }

    // Render Packed Dirt Paths (use grassless dirt path before farm grass is restored)
    this.renderBiomePaths(isFarmRestored ? 'path_farm' : 'path_farm_dead');

    // 3. Buildings & Orchard Grove
    // Farmhouse Cottage (clickable with hover glow)
    const house = this.add.image(w / 2 - 360, 120, 'npc_bldg_1');
    house.setDisplaySize(140, 140);
    this.makeClickableAndGlow(house, () => {
      sounds.playClick();
      bridge.stateRef.current.openProfileOnDonations();
    });
    this.worldContainer.add(house);

    // Clumped Orchard Grove
    const trees1 = this.add.image(w / 2 - 230, 115, 'trees').setDisplaySize(95, 95).setOrigin(0.5, 0.85);
    const trees2 = this.add.image(w / 2 - 150, 110, 'trees_blossom').setDisplaySize(95, 95).setOrigin(0.5, 0.85);
    const trees3 = this.add.image(w / 2 - 190, 145, 'trees').setDisplaySize(100, 100).setOrigin(0.5, 0.85);
    this.worldContainer.add([trees1, trees2, trees3]);

    // Dynamic tree wind swaying tweens
    [trees1, trees2, trees3].forEach((t, i) => {
      this.tweens.add({
        targets: t,
        angle: { from: -2.2, to: 2.2 },
        duration: 2400 + i * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: i * 300,
      });
    });

    // Ambient gentle leaves drifting from the orchard
    const orchardLeafTimer = this.time.addEvent({
      delay: 1100,
      loop: true,
      callback: () => {
        const lx = Phaser.Math.Between(w / 2 - 260, w / 2 - 130);
        const ly = Phaser.Math.Between(90, 150);
        const leaf = this.add.ellipse(lx, ly, 5, 2.5, isFarmRestored ? 0x22c55e : 0x78716c, 0.8);
        this.worldContainer.add(leaf);
        this.tweens.add({
          targets: leaf,
          x: lx + Phaser.Math.Between(40, 110),
          y: ly + Phaser.Math.Between(70, 160),
          angle: 180,
          alpha: 0,
          duration: 2600,
          ease: 'Quad.easeOut',
          onComplete: () => leaf.destroy(),
        });
      },
    });
    this.roomTimers.push(orchardLeafTimer);

    // Barn & Silo (decorative farm scenery)
    const barn = this.add.image(w / 2 + 350, 120, 'barn');
    barn.setDisplaySize(150, 150);
    this.worldContainer.add(barn);

    // 4. Six Dedicated Crop Fields (Displays Specific Dead, Baby, or Flourishing Image!)
    this.renderFarmCropField(w / 2 - 360, 290, 'lake', 'Golden Sweet Corn', 'Lake Water Polluted');
    this.renderFarmCropField(w / 2 - 170, 290, 'forest', 'Canopy Coffee Beans', 'Wildfire Smoke Blight');
    this.renderFarmCropField(w / 2 + 170, 200, 'tundra', 'Tundra Flowers', 'Arctic Freeze-Thaw Shift');
    this.renderFarmCropField(w / 2 + 350, 290, 'grasslands', 'Prairie Wheat', 'Pesticide & Topsoil Loss');
    this.renderFarmCropField(w / 2 - 170, 580, 'reefs', 'Coastal Tidal Rice', 'Boat Propellers & Oil');
    this.renderFarmCropField(w / 2 + 330, 580, 'desert', 'Sunfire Oasis Apples', 'Aquifer Depleted');

    // 5. Elemental Biome Portals (Replaced signs with living environmental indicators)
    this.renderElementalBiomePortals(isFarmRestored);

    // 6. Retiring Farmer NPC (present on the farm until the player takes over the farm)
    if (!bridge.stateRef.current.hasFarmerRetired) {
      const retiringFarmerX = w / 2;
      const retiringFarmerY = 420;
      const retiringFarmer = this.add.image(retiringFarmerX, retiringFarmerY, 'old_farmer');
      retiringFarmer.setDisplaySize(44, 66).setOrigin(0.5, 1.0);
      this.retiringFarmerSprite = retiringFarmer;
      this.tweens.add({
        targets: retiringFarmer,
        y: { from: retiringFarmerY, to: retiringFarmerY - 3 },
        duration: 1300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const openIntro = () => {
        sounds.playClick();
        bridge.stateRef.current.openFarmerIntroModal();
      };
      this.makeClickableAndGlow(retiringFarmer, openIntro, { glowRadius: 85 });
      this.worldContainer.add(retiringFarmer);

      this.retiringFarmerBubble = this.createIdleEllipsisBubble(
        retiringFarmerX,
        retiringFarmerY - 72,
        openIntro
      );
      this.retiringFarmerBubble.setVisible(!bridge.stateRef.current.isFarmerIntroOpen);
    }

    // NOTE: Per specification, no easter eggs are on the farm!
  }

  private renderBiomePaths(textureKey?: string) {
    const isDockPath = textureKey === 'path_lake' || textureKey === 'path_reefs';
    const isTundraIcePath = textureKey === 'path_tundra_ice' || textureKey === 'path_tundra_melted';
    const isTownPath = textureKey === 'path_town';
    const isDeadFarmPath = textureKey === 'path_farm_dead';
    const isCustomStraightPath = isDockPath || isTundraIcePath || isTownPath;
    const straightKey = isDeadFarmPath
      ? 'path_farm_dead'
      : isCustomStraightPath
        ? textureKey!
        : 'path_straight';
    const turnKey = isDeadFarmPath ? 'path_farm_dead_turn' : 'path_turn';
    const tKey = isDeadFarmPath ? 'path_farm_dead_t' : 'path_t';
    const crossKey = isDeadFarmPath ? 'path_farm_dead_cross' : 'path_cross';
    const straightHeight =
      textureKey === 'path_tundra_ice'
        ? 355
        : textureKey === 'path_tundra_melted'
          ? 532
          : isTownPath
            ? 356
            : isDockPath
              ? 409
              : 242;
    const CORE_STROKE_PX =
      textureKey === 'path_tundra_ice'
        ? 310
        : textureKey === 'path_tundra_melted'
          ? 400
          : isTownPath
            ? 356
            : isDockPath
              ? 250
              : 145;
    const TURN_ARM_PX = 220;

    type Span = {
      start: number;
      end: number;
      center: number;
      thickness: number;
      isHoriz: boolean;
      cuts: Array<[number, number]>;
    };

    const horizSpans: Span[] = [];
    const vertSpans: Span[] = [];
    const plazas: Phaser.Geom.Rectangle[] = [];

    this.pathPolygons.forEach((poly) => {
      if (Math.abs(poly.width - poly.height) <= 16) {
        plazas.push(poly);
      } else if (poly.width > poly.height) {
        horizSpans.push({
          start: poly.x,
          end: poly.x + poly.width,
          center: poly.y + poly.height / 2,
          thickness: poly.height,
          isHoriz: true,
          cuts: [],
        });
      } else {
        vertSpans.push({
          start: poly.y,
          end: poly.y + poly.height,
          center: poly.x + poly.width / 2,
          thickness: poly.width,
          isHoriz: false,
          cuts: [],
        });
      }
    });

    const mergeCollinearSpans = (spans: Span[]): Span[] => {
      const sorted = [...spans].sort((a, b) => a.center - b.center || a.start - b.start);
      const merged: Span[] = [];
      for (const s of sorted) {
        const match = merged.find(
          (m) =>
            Math.abs(m.center - s.center) <= 2 &&
            Math.abs(m.thickness - s.thickness) <= 2 &&
            s.start <= m.end + 4 &&
            s.end >= m.start - 4
        );
        if (match) {
          match.start = Math.min(match.start, s.start);
          match.end = Math.max(match.end, s.end);
        } else {
          merged.push({ ...s, cuts: [] });
        }
      }
      return merged;
    };

    const mergedHorizSpans = mergeCollinearSpans(horizSpans);
    const mergedVertSpans = mergeCollinearSpans(vertSpans);

    const drawStraightInterval = (
      a: number,
      b: number,
      center: number,
      thickness: number,
      isHoriz: boolean
    ) => {
      const len = b - a;
      if (len <= 2) return;
      const scale = thickness / CORE_STROKE_PX;
      const fullSegLen = 1024 * scale;
      // Slight overlap on custom/bridge segments eliminates 1px semi-transparent edge gaps,
      // while path_town tiles edge-to-edge so half-cobblestones join seamlessly at seams.
      const overlap = isTownPath ? 0.5 : isCustomStraightPath ? 8 * scale : 0;
      const stepLen = Math.max(1, fullSegLen - overlap);

      let cursor = a;
      let segIndex = 0;
      while (cursor + fullSegLen <= b + 0.5) {
        const mid = cursor + fullSegLen * 0.5;
        const img = this.add.image(
          isHoriz ? mid : center,
          isHoriz ? center : mid,
          straightKey
        );
        img.setOrigin(0.5, 0.5).setScale(scale);
        if (!isHoriz) img.setAngle(90);
        if (!isCustomStraightPath && segIndex % 2 === 1) img.setFlipX(true);
        this.worldContainer.add(img);
        cursor += stepLen;
        segIndex++;
      }

      const rem = b - cursor;
      if (rem > 2) {
        const cropW = Math.min(1024, Math.max(2, Math.round(rem / scale)));
        const cropX = isTownPath ? 0 : Math.round((1024 - cropW) / 2);
        const mid = isTownPath ? cursor + fullSegLen * 0.5 : cursor + rem * 0.5;
        const img = this.add.image(
          isHoriz ? mid : center,
          isHoriz ? center : mid,
          straightKey
        );
        img.setOrigin(0.5, 0.5).setScale(scale);
        img.setCrop(cropX, 0, cropW, straightHeight);
        if (!isHoriz) img.setAngle(90);
        if (!isCustomStraightPath && segIndex % 2 === 1) img.setFlipX(true);
        this.worldContainer.add(img);
      }
    };

    const drawSpanWithCuts = (span: Span) => {
      if (span.cuts.length === 0) {
        drawStraightInterval(span.start, span.end, span.center, span.thickness, span.isHoriz);
        return;
      }
      const sorted = [...span.cuts].sort((x, y) => x[0] - y[0]);
      let cursor = span.start;
      for (const [cutStart, cutEnd] of sorted) {
        if (cutStart > cursor) {
          drawStraightInterval(
            cursor,
            Math.min(cutStart, span.end),
            span.center,
            span.thickness,
            span.isHoriz
          );
        }
        cursor = Math.max(cursor, cutEnd);
      }
      if (cursor < span.end) {
        drawStraightInterval(cursor, span.end, span.center, span.thickness, span.isHoriz);
      }
    };

    // Detect all junctions (90-degree corners, T-junctions, and 4-way intersections)
    // and place path_t for T-junctions or path_turn for corners/4-way intersections,
    // cutting the straight spans to attach cleanly.
    const turnPlacements: Array<{
      cx: number;
      cy: number;
      scale: number;
      flipX: boolean;
      flipY: boolean;
    }> = [];
    const tPlacements: Array<{
      cx: number;
      cy: number;
      scaleX: number;
      scaleY: number;
      angle: number;
      flipY: boolean;
    }> = [];
    const crossPlacements: Array<{
      cx: number;
      cy: number;
      scaleX: number;
      scaleY: number;
    }> = [];

    if (!isCustomStraightPath) {
      mergedHorizSpans.forEach((h) => {
      mergedVertSpans.forEach((v) => {
        const cx = v.center;
        const cy = h.center;
        const halfH = h.thickness / 2;
        const halfV = v.thickness / 2;

        const touchesPlaza = plazas.some(
          (p) =>
            cx >= p.x - 4 &&
            cx <= p.x + p.width + 4 &&
            cy >= p.y - 4 &&
            cy <= p.y + p.height + 4 &&
            v.start <= p.y + p.height + 4 &&
            v.end >= p.y - 4
        );

        const intersects =
          cx >= h.start - halfV - 4 &&
          cx <= h.end + halfV + 4 &&
          ((cy >= v.start - halfH - 4 && cy <= v.end + halfH + 4) || touchesPlaza);
        if (!intersects) return;

        const hasLeft = h.start < cx - h.thickness * 0.6;
        const hasRight = h.end > cx + h.thickness * 0.6;
        const hasUp = v.start < cy - v.thickness * 0.6;
        const hasDown = v.end > cy + v.thickness * 0.6;

        const horizCount = (hasLeft ? 1 : 0) + (hasRight ? 1 : 0);
        const vertCount = (hasUp ? 1 : 0) + (hasDown ? 1 : 0);
        if (horizCount === 0 || vertCount === 0) return;

        const scaleH = h.thickness / CORE_STROKE_PX;
        const scaleV = v.thickness / CORE_STROKE_PX;

        if (horizCount + vertCount === 4) {
          if (isDeadFarmPath) {
            const armLenX = TURN_ARM_PX * scaleV;
            const armLenY = TURN_ARM_PX * scaleH;
            crossPlacements.push({ cx, cy, scaleX: scaleV, scaleY: scaleH });
            h.cuts.push([cx - armLenX, cx + armLenX]);
            v.cuts.push([cy - armLenY, cy + armLenY]);
          } else {
            // Dedicated uninterrupted 4-way cross piece (asymmetrical 1022x1024 drawing:
            // vertical dirt arm centered at x=650, width=280; horizontal dirt arm centered at y=479, height=307;
            // bottom arm ends at y=935; straight path dirt width is 157 at scale=thickness/CORE_STROKE_PX)
            const crossScaleX = (157 / 280) * scaleV;
            const crossScaleY = (157 / 307) * scaleH;
            crossPlacements.push({ cx, cy, scaleX: crossScaleX, scaleY: crossScaleY });
            h.cuts.push([cx - 650 * crossScaleX + 2, cx + 372 * crossScaleX - 2]);
            v.cuts.push([cy - 479 * crossScaleY + 2, cy + 456 * crossScaleY - 2]);
          }
        } else if (horizCount + vertCount === 3) {
          // Dedicated T-junction piece (default path_t has stem pointing UP)
          if (hasLeft && hasRight && hasUp) {
            tPlacements.push({ cx, cy, scaleX: scaleV, scaleY: scaleH, angle: 0, flipY: false });
          } else if (hasLeft && hasRight && hasDown) {
            tPlacements.push({ cx, cy, scaleX: scaleV, scaleY: scaleH, angle: 0, flipY: true });
          } else if (hasUp && hasDown && hasRight) {
            tPlacements.push({ cx, cy, scaleX: scaleH, scaleY: scaleV, angle: 90, flipY: false });
          } else if (hasUp && hasDown && hasLeft) {
            tPlacements.push({ cx, cy, scaleX: scaleH, scaleY: scaleV, angle: -90, flipY: false });
          }
          const armLenX = TURN_ARM_PX * scaleV;
          const armLenY = TURN_ARM_PX * scaleH;
          h.cuts.push([
            hasLeft ? cx - armLenX : cx - halfV - 4,
            hasRight ? cx + armLenX : cx + halfV + 4,
          ]);
          v.cuts.push([
            hasUp ? cy - armLenY : cy - halfH - 4,
            hasDown ? cy + armLenY : cy + halfH + 4,
          ]);
        } else {
          const avgThickness = (h.thickness + v.thickness) / 2;
          const scale = avgThickness / CORE_STROKE_PX;
          const armLen = TURN_ARM_PX * scale;

          // Place a path_turn for 90-degree corners
          if (hasLeft && hasUp) turnPlacements.push({ cx, cy, scale, flipX: false, flipY: false });
          if (hasRight && hasUp) turnPlacements.push({ cx, cy, scale, flipX: true, flipY: false });
          if (hasLeft && hasDown) turnPlacements.push({ cx, cy, scale, flipX: false, flipY: true });
          if (hasRight && hasDown) turnPlacements.push({ cx, cy, scale, flipX: true, flipY: true });

          h.cuts.push([
            hasLeft ? cx - armLen : cx - halfV - 4,
            hasRight ? cx + armLen : cx + halfV + 4,
          ]);
          v.cuts.push([
            hasUp ? cy - armLen : cy - halfH - 4,
            hasDown ? cy + armLen : cy + halfH + 4,
          ]);
        }
      });
      });
    }

    const capPlacements: Array<{
      cx: number;
      cy: number;
      scale: number;
      angle: number;
    }> = [];

    if (isDeadFarmPath) {
      [...mergedHorizSpans, ...mergedVertSpans].forEach((span) => {
        const limit = span.isHoriz ? this.canvasW : this.canvasH;
        const scale = span.thickness / CORE_STROKE_PX;
        const armLen = TURN_ARM_PX * scale;
        if (span.end - span.start <= armLen + span.thickness) return;

        if (
          span.start > 4 &&
          !span.cuts.some(([cs, ce]) => cs <= span.start + 4 && ce >= span.start)
        ) {
          const capPos = span.start + span.thickness * 0.5;
          capPlacements.push({
            cx: span.isHoriz ? capPos : span.center,
            cy: span.isHoriz ? span.center : capPos,
            scale,
            angle: span.isHoriz ? 180 : -90,
          });
          span.cuts.push([span.start - 4, capPos + armLen]);
        }

        if (
          span.end < limit - 4 &&
          !span.cuts.some(([cs, ce]) => cs <= span.end && ce >= span.end - 4)
        ) {
          const capPos = span.end - span.thickness * 0.5;
          capPlacements.push({
            cx: span.isHoriz ? capPos : span.center,
            cy: span.isHoriz ? span.center : capPos,
            scale,
            angle: span.isHoriz ? 0 : 90,
          });
          span.cuts.push([capPos - armLen, span.end + 4]);
        }
      });
    }

    // Render all straight segments (with junction cuts) and turns — no stretched plaza rects
    mergedHorizSpans.forEach(drawSpanWithCuts);
    mergedVertSpans.forEach(drawSpanWithCuts);

    // Render feathered brush end-caps on onscreen dead-ends for dead-grass farm paths
    capPlacements.forEach((c) => {
      const capImg = this.add.image(c.cx, c.cy, 'path_farm_dead_cap');
      capImg.setOrigin(0.5, 0.5).setScale(c.scale).setAngle(c.angle);
      this.worldContainer.add(capImg);
    });

    // Render all turn pieces at 90-degree corners
    turnPlacements.forEach((t) => {
      const turnImg = this.add.image(t.cx, t.cy, turnKey);
      turnImg.setOrigin(0.5, 0.5);
      turnImg.setDisplaySize(440 * t.scale, 440 * t.scale);
      turnImg.setFlip(t.flipX, t.flipY);
      this.worldContainer.add(turnImg);
    });

    // Render all T-junction pieces
    tPlacements.forEach((t) => {
      const tImg = this.add.image(t.cx, t.cy, tKey);
      tImg.setOrigin(0.5, 0.5);
      tImg.setDisplaySize(440 * t.scaleX, 440 * t.scaleY);
      tImg.setAngle(t.angle);
      tImg.setFlipY(t.flipY);
      this.worldContainer.add(tImg);
    });

    // Render all 4-way cross pieces (using asymmetrical intersection origin for path_cross)
    crossPlacements.forEach((c) => {
      const crossImg = this.add.image(c.cx, c.cy, crossKey);
      if (isDeadFarmPath) {
        crossImg.setOrigin(0.5, 0.5);
        crossImg.setDisplaySize(440 * c.scaleX, 440 * c.scaleY);
      } else {
        crossImg.setOrigin(650 / 1022, 479 / 1024);
        crossImg.setDisplaySize(1022 * c.scaleX, 1024 * c.scaleY);
      }
      this.worldContainer.add(crossImg);
    });
  }

  // CROP FIELD: Displays Empty Plot, Dead Picture, Baby Sprouts, or Flourishing Picture with Vintage Wooden Sign
  private renderFarmCropField(
    x: number,
    y: number,
    biome: FarmCropBiome,
    cropName: string,
    crisisNotice: string
  ) {
    const isRestored = (this.restorationData?.[biome] ?? bridge.stateRef.current.restoration?.[biome] ?? 0) >= 80;
    const isFarmGrassRestored =
      (this.restorationData?.['clearing'] ?? bridge.stateRef.current.restoration?.['clearing'] ?? 0) >= 80 ||
      Boolean(bridge.stateRef.current.quests?.some((q: any) => q.biome === 'clearing' && q.completed));
    const hasFarmerRetired = Boolean(bridge.stateRef.current.hasFarmerRetired);
    const isPrairieLocked = biome === 'grasslands' && (!hasFarmerRetired || !isFarmGrassRestored);
    const isWheatBlockedByDeadGrass = biome === 'grasslands' && !isFarmGrassRestored;
    const currentPlot = bridge.stateRef.current.cropPlots?.[biome];
    const isPlanted = Boolean(currentPlot?.planted);
    const hasSeedsInBag = Boolean(bridge.stateRef.current.ownedSeeds?.[biome]);
    const hasUpgrade = Boolean(bridge.stateRef.current.ownedUpgrades?.[biome]);
    const isBaby = isPlanted && currentPlot?.status === 'growing';
    const isReadyToHarvest = isPlanted && isRestored && !isBaby && !isWheatBlockedByDeadGrass;

    const container = this.add.container(x, y);

    // Raise crop position vertically away from the sign so they never overlap
    const cropOffsetY = -26;

    if (isPrairieLocked) {
      const lockedPlotImg = this.add.image(0, cropOffsetY + 4, 'crop_empty_plot');
      lockedPlotImg.setDisplaySize(98, 66).setTint(0xa8a29e).setAlpha(0.85);
      container.add(lockedPlotImg);

      const lockBadge = this.add.text(0, cropOffsetY - 30, 'CLOSED OFF', {
        fontFamily: '"Silkscreen", monospace',
        fontSize: '8.5px',
        color: '#fef3c7',
        backgroundColor: '#5c2c16',
        padding: { x: 6, y: 3 },
      }).setOrigin(0.5);
      container.add(lockBadge);

      const showLockedReason = () => {
        sounds.playBuzzer();
        this.spawnFloatingBubble(
          x,
          y - 55,
          !hasFarmerRetired
            ? 'Closed! Talk to Farmer Barnaby to take over the farm first.'
            : 'Closed! Fix the farm grass (Water Usage Pledge) before accessing Prairie Wheat.'
        );
      };

      this.makeClickableAndGlow(lockedPlotImg, showLockedReason, { parentContainer: container, glowRadius: 110 });
      this.worldContainer.add(container);

      this.createVintageWoodenSign(
        x,
        y + 46,
        cropName,
        'Retire Farmer & Fix Grass',
        155,
        28,
        '#fde68a',
        showLockedReason,
        'bottom'
      );
      return;
    }

    if (!isPlanted) {
      // Generated isometric empty tilled soil plot sprite
      const emptyPlotImg = this.add.image(0, cropOffsetY + 4, 'crop_empty_plot');
      emptyPlotImg.setDisplaySize(98, 66);
      container.add(emptyPlotImg);

      if (hasSeedsInBag) {
        const seedBadge = this.add.text(0, cropOffsetY - 30, 'PLANT SEEDS', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '7.5px',
          color: '#86efac',
          backgroundColor: '#14532d',
          padding: { x: 5, y: 3 },
        }).setOrigin(0.5);
        container.add(seedBadge);
      }

      this.makeClickableAndGlow(emptyPlotImg, () => {
        if (bridge.stateRef.current.ownedSeeds?.[biome]) {
          bridge.stateRef.current.plantCropSeed(biome);
        } else {
          sounds.playClick();
          this.spawnFloatingBubble(
            x,
            y - 55,
            'Nothing seems to be growing... ask Farmer Barnaby what to do.'
          );
        }
      }, { parentContainer: container, glowRadius: 110 });

      this.worldContainer.add(container);

      const subLabel = hasSeedsInBag ? 'Click to Plant!' : 'Empty Plot';
      const subColor = hasSeedsInBag ? '#86efac' : '#cbd5e1';
      this.createVintageWoodenSign(
        x,
        y + 46,
        cropName,
        subLabel,
        145,
        28,
        subColor,
        () => {
          if (bridge.stateRef.current.ownedSeeds?.[biome]) {
            bridge.stateRef.current.plantCropSeed(biome);
          } else {
            sounds.playClick();
            this.spawnFloatingBubble(
              x,
              y - 55,
              'Nothing seems to be growing... ask Farmer Barnaby what to do.'
            );
          }
        },
        'bottom'
      );

      this.currentHotspots.push({
        id: `crop_${biome}`,
        name: `${cropName} (${hasSeedsInBag ? 'Ready to Plant' : 'Empty Plot'})`,
        x,
        y: y + cropOffsetY,
        type: 'crop',
        targetBiome: biome,
      });
      return;
    }

    // Real Image Sprite (Empty Plot vs Baby Sprout vs Flourishing image) raised cleanly away from sign
    let textureKey = 'crop_empty_plot';
    if (isBaby) {
      textureKey = 'crop_baby';
    } else if (isReadyToHarvest) {
      textureKey = this.textures.exists(`crop_${biome}_flourish`) ? `crop_${biome}_flourish` : 'crop_flourish';
    }

    const isEmptyPlot = textureKey === 'crop_empty_plot';
    const cropImage = this.add.image(0, isEmptyPlot ? cropOffsetY + 4 : cropOffsetY, textureKey);
    if (isEmptyPlot) {
      cropImage.setDisplaySize(98, 66);
    } else {
      cropImage.setDisplaySize(100, 100);
    }

    container.add(cropImage);

    // Clickable Harm Factors & Yield Status badge above planted plot
    const statusBadgeText = !isRestored
      ? '2 Harm Factors (i)'
      : hasUpgrade
      ? '2x Optimal Yield'
      : '1x Suboptimal (i)';
    const statusBadgeBg = !isRestored ? '#7f1d1d' : hasUpgrade ? '#14532d' : '#78350f';
    const statusBadgeColor = !isRestored ? '#fecaca' : hasUpgrade ? '#86efac' : '#fde047';
    const harmBadge = this.add
      .text(0, isEmptyPlot ? cropOffsetY - 32 : cropOffsetY - 46, statusBadgeText, {
        fontFamily: '"Silkscreen", monospace',
        fontSize: '7.5px',
        color: statusBadgeColor,
        backgroundColor: statusBadgeBg,
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5);
    container.add(harmBadge);
    this.makeClickableAndGlow(
      harmBadge,
      () => {
        if (!isRestored) {
          sounds.playClick();
          this.spawnFloatingBubble(
            x,
            y - 55,
            '2 harm factors: ask Farmer Barnaby in town!'
          );
        } else if (isWheatBlockedByDeadGrass) {
          sounds.playBuzzer();
          this.spawnFloatingBubble(
            x,
            y - 55,
            'Restore the farm grass (Water Usage Pledge) before harvesting Prairie Wheat!'
          );
        } else if (!hasUpgrade) {
          sounds.playClick();
          this.spawnFloatingBubble(
            x,
            y - 55,
            '1 harm factor: ask Farmer Barnaby in town!'
          );
        } else if (isBaby) {
          sounds.playClick();
          this.spawnFloatingBubble(
            x,
            y - 55,
            'Not ripe yet!'
          );
        } else if (isReadyToHarvest) {
          cropImage.emit('pointerdown');
        }
      },
      { parentContainer: container, glowRadius: 55 }
    );

    // Clickable & glows on hover!
    this.makeClickableAndGlow(cropImage, () => {
      if (isReadyToHarvest) {
        // Harvest crop!
        sounds.playBloom();
        const success = bridge.stateRef.current.harvestCrop(biome);
        if (success) {
          // Sprout particles
          for (let i = 0; i < 8; i++) {
            const sp = this.add.circle(x + Phaser.Math.Between(-25, 25), y + Phaser.Math.Between(-15, 15), 3, 0x86efac).setDepth(46);
            this.tweens.add({
              targets: sp,
              y: sp.y - Phaser.Math.Between(20, 50),
              alpha: 0,
              duration: 800,
              onComplete: () => sp.destroy(),
            });
          }
          this.rebuildCurrentRoom(this.restorationData);
        }
      } else if (isBaby) {
        sounds.playClick();
        this.spawnFloatingBubble(
          x,
          y - 55,
          'Not ripe yet!'
        );
      } else if (isWheatBlockedByDeadGrass && isRestored) {
        sounds.playBuzzer();
        this.spawnFloatingBubble(
          x,
          y - 55,
          'Restore the farm grass (Water Usage Pledge) before harvesting Prairie Wheat!'
        );
      } else {
        sounds.playClick();
        this.spawnFloatingBubble(
          x,
          y - 55,
          '2 harm factors: ask Farmer Barnaby in town!'
        );
      }
    }, { parentContainer: container, glowRadius: 130 });

    this.worldContainer.add(container);

    // Vintage wooden posted sign cleanly positioned below the raised crop
    let subLabel = `! ${crisisNotice}`;
    let subColor = '#fca5a5';
    if (isBaby) {
      const now = Date.now();
      const timeRemainingMs = currentPlot?.plantedAt ? Math.max(0, currentPlot.growDurationMs - (now - currentPlot.plantedAt)) : 0;
      const mins = Math.ceil(timeRemainingMs / 60000);
      subLabel = `Baby Sprouts (${mins}m left)`;
      subColor = '#fef08a';
    } else if (isReadyToHarvest) {
      subLabel = hasUpgrade ? 'Harvest (2x Optimal!)' : 'Harvest (1x Suboptimal)';
      subColor = hasUpgrade ? '#86efac' : '#fde047';
    } else if (isWheatBlockedByDeadGrass && isRestored) {
      subLabel = 'Restore Farm Grass First';
      subColor = '#fde047';
    }
    this.createVintageWoodenSign(
      x,
      y + 46,
      cropName,
      subLabel,
      145,
      28,
      subColor,
      () => {
        if (isReadyToHarvest) {
          cropImage.emit('pointerdown');
        } else if (isBaby) {
          sounds.playClick();
          this.spawnFloatingBubble(
            x,
            y - 55,
            'Not ripe yet!'
          );
        } else if (isWheatBlockedByDeadGrass && isRestored) {
          sounds.playBuzzer();
          this.spawnFloatingBubble(
            x,
            y - 55,
            'Restore the farm grass (Water Usage Pledge) before harvesting Prairie Wheat!'
          );
        } else {
          sounds.playClick();
          this.spawnFloatingBubble(
            x,
            y - 55,
            '2 harm factors: ask Farmer Barnaby in town!'
          );
        }
      },
      'bottom'
    );

    this.currentHotspots.push({
      id: `crop_${biome}`,
      name: `${cropName} (${isBaby ? 'Growing' : (isReadyToHarvest ? 'Flourishing' : 'Crisis')})`,
      x,
      y: y + cropOffsetY,
      iconSprite: textureKey,
      type: 'crop',
      targetBiome: biome,
    });
  }

  // ===============================================================
  // ELEMENTAL BIOME PORTALS (VISUAL STORYTELLING INDICATORS)
  // Replaces wooden text signs with living environmental indicators:
  // 1. Lake: Wooden pier dock extending into blue water with swimming fish
  // 2. Arctic Tundra: Glacial ice sheet with fractures & frost sparkles
  // 3. Cloud Forest: Forest trees framing the trail with mushrooms & leafy canopy
  // 4. Desert Oasis: Golden sand dunes with saguaro cactus & desert stones
  // 5. Coral Reefs: Turquoise tidal lagoon with swaying sea anemone & bubbles
  // 6. Prairie Grasslands: Waving golden prairie grass with wild sunflowers
  // ===============================================================
  private renderElementalBiomePortals(isFarmRestored: boolean = true) {
    const w = this.canvasW;
    const isUnlocked = (b: FarmCropBiome) => bridge.stateRef.current.isBiomePathUnlocked(b);
    const portalPathKey = isFarmRestored ? 'path_straight' : 'path_farm_dead';
    const townPathScale = isFarmRestored ? 0.5 : 60 / 145;
    const biomePathScale = isFarmRestored ? 0.55 : 60 / 145;
    this.createTownRoadPortal(60, 210, portalPathKey, townPathScale);
    if (isUnlocked('lake')) this.createLakeDockPortal(60, 420, portalPathKey, biomePathScale);
    if (isUnlocked('forest')) this.createForestGrovePortal(190, 40, portalPathKey, biomePathScale);
    if (isUnlocked('tundra')) this.createTundraIcePortal(w / 2, 38, portalPathKey, biomePathScale);
    if (isUnlocked('grasslands')) this.createGrasslandsPrairiePortal(w - 65, 420, portalPathKey, biomePathScale);
    if (isUnlocked('desert')) this.createDesertOasisPortal(w - 170, 705, portalPathKey, biomePathScale);
    if (isUnlocked('reefs')) this.createReefsAnemonePortal(w / 2, 705, portalPathKey, biomePathScale);
  }

  // 0. TOWN ROAD PORTAL (Paved cobblestone street path + wooden arrow sign leading to Honeybrook)
  private createTownRoadPortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.5
  ) {
    const container = this.add.container(x, y);

    // Cobblestone path fading in from the western offscreen edge towards Honeybrook Town
    const townTile = this.add.image(-20, 0, portalPathKey);
    townTile.setScale(portalPathScale).setCrop(352, 0, 320, 242);
    townTile.setAlpha(1.0, 0.0, 1.0, 0.0);

    container.add([townTile]);
    this.worldContainer.add(container);

    const triggerTown = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('town');
    };

    const bindPortalClick = (obj: Phaser.GameObjects.GameObject, action: () => void) => {
      obj.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
        event?.stopPropagation?.();
        pointer.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 250;
        if (this.isMovementBlockedByPopup()) return;
        action();
      });
    };

    container.setSize(120, 75);
    container.setInteractive({ useHandCursor: true });
    bindPortalClick(container, triggerTown);

    const townArrowSign = this.add.image(x + 18, y - 28, 'town_arrow_sign');
    townArrowSign.setDisplaySize(88, 73).setOrigin(0.5, 1.0);
    this.makeClickableAndGlow(townArrowSign, triggerTown, { glowRadius: 96 });
    const townArrowLabel = this.add.text(x + 18 + 5, y - 28 - 51, 'TOWN', {
      fontSize: '10px',
      fontStyle: 'bold',
      fontFamily: "'Silkscreen', monospace",
      color: '#ffffff',
      stroke: '#140702',
      strokeThickness: 1.5,
      shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
      resolution: 3,
    }).setOrigin(0.5);
    this.worldContainer.add([townArrowSign, townArrowLabel]);

    this.registerHotspot({
      id: 'portal_town',
      name: 'Visit Honeybrook Town',
      x: x + 40,
      y: y,
      type: 'gate',
      targetBiome: 'town',
    });
  }

  // 1. LAKE DOCK (Fade-in lake water image path + wooden pier + swimming fish)
  private createLakeDockPortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.55
  ) {
    const container = this.add.container(x, y);

    // Real seamless lake path texture fading in from the western offscreen edge
    const lakeTile = this.add.image(-20, 0, portalPathKey);
    lakeTile.setScale(portalPathScale).setCrop(366, 0, 291, 242);
    lakeTile.setAlpha(1.0, 0.0, 1.0, 0.0);

    // Shimmering water ripple expanding and fading
    const ripple = this.add.ellipse(-25, 12, 55, 26, 0xffffff, 0.4);
    this.tweens.add({
      targets: ripple,
      scaleX: 1.4,
      scaleY: 1.4,
      alpha: 0,
      duration: 2200,
      repeat: -1,
      ease: 'Sine.easeOut',
    });

    // Wooden dock pier planks extending out onto the water
    const dockElements: Phaser.GameObjects.GameObject[] = [lakeTile, ripple];
    const supportTop = this.add.rectangle(-12, -18, 70, 5, 0x3e1a06);
    const supportBottom = this.add.rectangle(-12, 18, 70, 5, 0x3e1a06);
    dockElements.push(supportTop, supportBottom);

    for (let i = 0; i < 5; i++) {
      const px = -40 + i * 14;
      const plank = this.add.rectangle(px, 0, 11, 46, 0x78350f).setStrokeStyle(1, 0x451a03);
      const nailTop = this.add.circle(px, -16, 1.2, 0xd97706);
      const nailBottom = this.add.circle(px, 16, 1.2, 0xd97706);
      dockElements.push(plank, nailTop, nailBottom);
    }

    // Mooring post with wrapped nautical rope
    const piling = this.add.rectangle(26, -20, 10, 18, 0x451a03);
    const rope = this.add.rectangle(26, -20, 12, 4, 0xfde68a);
    dockElements.push(piling, rope);

    // Procedural freshwater fish sprite swimming beside the dock
    const fish = this.add.image(-28, 22, 'fish');
    fish.setDisplaySize(28, 28);
    this.tweens.add({
      targets: fish,
      y: 16,
      angle: -8,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Rising water bubbles
    const bubble = this.add.circle(-18, 14, 2.5, 0xffffff, 0.75);
    this.tweens.add({
      targets: bubble,
      y: -14,
      alpha: 0,
      duration: 1800,
      repeat: -1,
      ease: 'Cubic.easeOut',
    });

    dockElements.push(fish, bubble);
    container.add(dockElements);

    const triggerLake = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('lake');
    };

    container.setSize(100, 70);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerLake();
    });
    fish.setInteractive({ useHandCursor: true });
    fish.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerLake();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_lake',
      name: 'Lake Dock',
      x,
      y,
      iconSprite: 'fish',
      type: 'gate',
      targetBiome: 'lake',
    });
  }

  // 2. CLOUD FOREST TREES (Fade-in woodland path image + majestic tree sprites & mushroom)
  private createForestGrovePortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.55
  ) {
    const container = this.add.container(x, y);

    // Real seamless forest path texture fading in from northern offscreen edge
    const forestTile = this.add.image(0, -10, portalPathKey);
    forestTile.setScale(portalPathScale).setCrop(412, 0, 200, 242).setAngle(90);
    forestTile.setAlpha(1.0, 0.0, 1.0, 0.0);

    // Two majestic woodland tree sprites flanking the trail exit
    const leftTree = this.add.image(-40, -10, 'trees');
    leftTree.setDisplaySize(70, 70);
    const rightTree = this.add.image(40, -10, 'trees_blossom');
    rightTree.setDisplaySize(70, 70);

    // Soft emerald canopy arch connecting treetops overhead
    const canopyArch = this.add.ellipse(0, -30, 76, 24, 0x14532d, 0.65);

    // Wild woodland mushroom beside stepping stones
    const mushroom = this.add.image(-18, 20, 'mushroom');
    mushroom.setDisplaySize(22, 22);
    this.tweens.add({
      targets: mushroom,
      angle: 6,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Falling woodland leaf drifting down
    const leaf = this.add.ellipse(0, -10, 4, 6, 0x22c55e, 0.85);
    this.tweens.add({
      targets: leaf,
      y: 20,
      x: 8,
      angle: 120,
      duration: 2500,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    container.add([forestTile, leftTree, rightTree, mushroom, leaf]);

    const triggerForest = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('forest');
    };

    container.setSize(100, 70);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerForest();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_forest',
      name: 'Cloud Forest',
      x,
      y,
      iconSprite: 'trees',
      type: 'gate',
      targetBiome: 'forest',
    });
  }

  // 3. ARCTIC TUNDRA ICE (Fade-in snow path image + layered glacial ice PNG floes)
  private createTundraIcePortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.55
  ) {
    const container = this.add.container(x, y);

    // Real seamless frozen tundra path texture fading in from the northern edge
    const tundraTile = this.add.image(0, -10, portalPathKey);
    tundraTile.setScale(portalPathScale).setCrop(412, 0, 200, 242).setAngle(90);
    tundraTile.setAlpha(1.0, 0.0, 1.0, 0.0);

    // Layered realistic glacial pack ice sprites using crisp PNGs
    const iceFloeLeft = this.add.image(-18, 3, 'ice_patch');
    iceFloeLeft.setDisplaySize(48, 34);
    iceFloeLeft.setRotation(-0.12);
    iceFloeLeft.setAlpha(0.9);

    const iceFloeRight = this.add.image(16, 7, 'ice_patch');
    iceFloeRight.setDisplaySize(52, 36);
    iceFloeRight.setRotation(0.18);
    iceFloeRight.setAlpha(0.88);

    const iceTexture = this.add.image(0, 4, 'ice_patch');
    iceTexture.setDisplaySize(82, 56);
    iceTexture.setAlpha(0.95);

    container.add([tundraTile, iceFloeLeft, iceFloeRight, iceTexture]);

    const triggerTundra = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('tundra');
    };

    container.setSize(76, 50);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerTundra();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_tundra',
      name: 'Arctic Tundra',
      x,
      y,
      iconSprite: 'ice_patch',
      type: 'gate',
      targetBiome: 'tundra',
    });
  }

  // 4. PRAIRIE GRASSLANDS (Fade-in prairie path image + tall grass sprite & butterfly)
  private createGrasslandsPrairiePortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.55
  ) {
    const container = this.add.container(x, y);

    // Real seamless prairie grasslands path texture fading in from eastern edge
    const grasslandsTile = this.add.image(20, 0, portalPathKey);
    grasslandsTile.setScale(portalPathScale).setCrop(366, 0, 291, 242);
    grasslandsTile.setAlpha(0.0, 1.0, 0.0, 1.0);

    // Real tall grass sprite waving in the breeze
    const tallGrass = this.add.image(20, -8, 'tall_grass');
    tallGrass.setDisplaySize(48, 52);
    this.tweens.add({
      targets: tallGrass,
      angle: 5,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    container.add([grasslandsTile, tallGrass]);

    const triggerGrasslands = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('grasslands');
    };

    container.setSize(80, 60);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerGrasslands();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_grasslands',
      name: 'Prairie Grasslands',
      x,
      y,
      iconSprite: 'tall_grass',
      type: 'gate',
      targetBiome: 'grasslands',
    });
  }

  // 5. DESERT OASIS (Fade-in desert sand path image + saguaro cactus sprite)
  private createDesertOasisPortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.55
  ) {
    const container = this.add.container(x, y);

    // Real seamless desert sand path texture fading in from southern edge
    const desertTile = this.add.image(0, 15, portalPathKey);
    desertTile.setScale(portalPathScale).setCrop(412, 0, 200, 242).setAngle(90);
    desertTile.setAlpha(0.0, 1.0, 0.0, 1.0);

    // Real saguaro cactus sprite standing proud beside the sandy trail
    const cactus = this.add.image(22, -4, 'cactus');
    cactus.setDisplaySize(48, 54);

    // Subtle warm desert shimmer sparkle
    const heatShimmer = this.add.circle(-14, -4, 2, 0xfef08a, 0.75);
    this.tweens.add({
      targets: heatShimmer,
      alpha: { from: 0.2, to: 0.9 },
      scale: { from: 0.6, to: 1.3 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
    });

    container.add([desertTile, cactus, heatShimmer]);

    const triggerDesert = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('desert');
    };

    container.setSize(85, 60);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerDesert();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_desert',
      name: 'Desert Oasis',
      x,
      y,
      iconSprite: 'cactus',
      type: 'gate',
      targetBiome: 'desert',
    });
  }

  // 6. CORAL REEFS ANEMONE (Fade-in reef ocean path image + marine life sprite & bubbles)
  private createReefsAnemonePortal(
    x: number,
    y: number,
    portalPathKey: string = 'path_straight',
    portalPathScale: number = 0.55
  ) {
    const container = this.add.container(x, y);

    // Real seamless turquoise coral reef path texture fading in from southern edge
    const reefsTile = this.add.image(0, 15, portalPathKey);
    reefsTile.setScale(portalPathScale).setCrop(412, 0, 200, 242).setAngle(90);
    reefsTile.setAlpha(0.0, 1.0, 0.0, 1.0);

    // Reef fish sprite swimming in the translucent tidal water
    const creature = this.add.image(16, 6, 'pip');
    creature.setDisplaySize(28, 28);
    this.tweens.add({
      targets: creature,
      y: 0,
      angle: 6,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Ascending sea bubble
    const bubble = this.add.circle(4, 12, 2.5, 0xffffff, 0.7);
    this.tweens.add({
      targets: bubble,
      y: -14,
      alpha: 0,
      duration: 1800,
      repeat: -1,
      ease: 'Cubic.easeOut',
    });

    container.add([reefsTile, creature, bubble]);

    const triggerReefs = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('reefs');
    };

    container.setSize(86, 52);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerReefs();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_reefs',
      name: 'Coral Reefs',
      x,
      y,
      iconSprite: 'sea_turtle',
      type: 'gate',
      targetBiome: 'reefs',
    });
  }

  // 7. FARM RETURN GATEWAY (Clear gateway back to Bayer Farm)
  private createFarmReturnPortal(x: number, y: number) {
    const container = this.add.container(x, y);

    // 1. Subtle, static opaque light on ground (no glowing/pulsing polygons)
    const subtleLight = this.add.ellipse(0, 10, 64, 20, 0xfef3c7, 0.2);

    // 2. Rustic farm wooden gateway arch posts
    const postLeft = this.add.rectangle(-24, 2, 8, 36, 0x451a03).setStrokeStyle(1.5, 0x2e1005);
    const postRight = this.add.rectangle(24, 2, 8, 36, 0x451a03).setStrokeStyle(1.5, 0x2e1005);
    const archBeam = this.add.rectangle(0, -14, 58, 7, 0x78350f).setStrokeStyle(1.5, 0x451a03);
    const crossRail = this.add.rectangle(0, 12, 54, 4.5, 0x78350f);

    // 3. Brass farm lantern hanging on central crook with soft static light
    const crook = this.add.rectangle(0, -18, 3, 7, 0x292524);
    const lanternBody = this.add.rectangle(0, -9, 8, 10, 0xb45309).setStrokeStyle(1, 0x78350f);
    const flame = this.add.circle(0, -9, 3.5, 0xfef08a);
    const halo = this.add.circle(0, -9, 8, 0xfde68a, 0.25);

    // 4. Fresh green farm sprouts at gate base
    const sprout1 = this.add.ellipse(-20, 16, 5, 9, 0x4ade80).setRotation(0.4);
    const sprout2 = this.add.ellipse(20, 16, 5, 9, 0x22c55e).setRotation(-0.4);
    const sprout3 = this.add.ellipse(0, -23, 4, 8, 0x86efac).setRotation(0.2);

    // 5. Single clear illuminated wooden plaque sign "TO FARM"
    const signBg = this.add.rectangle(0, -31, 98, 20, 0x3e1a06).setStrokeStyle(2, 0xfde68a);
    const signText = this.add.text(0, -31, 'TO FARM', {
      fontFamily: 'Press Start 2P, monospace',
      fontSize: '8px',
      color: '#fef08a',
    }).setOrigin(0.5, 0.5);

    container.add([
      subtleLight,
      postLeft,
      postRight,
      archBeam,
      crossRail,
      crook,
      lanternBody,
      halo,
      flame,
      sprout1,
      sprout2,
      sprout3,
      signBg,
      signText,
    ]);

    const triggerReturn = () => {
      sounds.playClick();
      bridge.stateRef.current.setCurrentBiome('clearing');
    };

    container.setSize(100, 56);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      triggerReturn();
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: 'gate_clearing',
      name: 'Return to Bayer Farm',
      x,
      y,
      iconSprite: 'npc_bldg_1',
      type: 'gate',
      targetBiome: 'clearing',
    });
  }

  // ===============================================================
  // FULL-WIDTH BIOME ROOMS (SCREEN-WIDE HIGH-RES IMAGES)
  // ===============================================================
  private buildMaximalistBiomeRoom(biome: BiomeId, isRestored: boolean) {
    const w = this.canvasW;
    const h = this.canvasH;

    // 1. Biome Background (use seamless 1:1 photos for grassy & water biomes)
    if (biome === 'grasslands' || biome === 'forest') {
      const grassKey = isRestored ? 'grass_flourish' : 'grass_dead';
      const bgImage = this.createSeamlessGrassBackground(grassKey, w, h);
      this.worldContainer.add(bgImage);
    } else if (biome === 'lake' || biome === 'reefs') {
      const waterKey = `biome_${biome}_${isRestored ? 'flourish' : 'dead'}`;
      const bgImage = this.createSeamlessGrassBackground(waterKey, w, h);
      this.worldContainer.add(bgImage);
    } else {
      const bgKey = `biome_${biome}_${isRestored ? 'flourish' : 'dead'}`;
      const bgImage = this.add.image(w / 2, h / 2, bgKey);
      bgImage.setDisplaySize(w, h);
      this.worldContainer.add(bgImage);
    }

    // 2. Walkable paths designed for opposite-side entry/exit
    let pathKey = 'path_farm';
    if (biome === 'lake') {
      pathKey = 'path_lake';
      this.pathPolygons = [
        new Phaser.Geom.Rectangle(160, 340, w - 100, 70),
      ];
    } else if (biome === 'grasslands') {
      pathKey = 'path_grasslands';
      this.pathPolygons = [
        new Phaser.Geom.Rectangle(-60, 340, w - 100, 70),
        new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 480),
      ];
    } else if (biome === 'forest') {
      pathKey = 'path_forest';
      this.pathPolygons = [
        new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 670),
        new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
      ];
    } else if (biome === 'tundra') {
      pathKey = isRestored ? 'path_tundra_ice' : 'path_tundra_melted';
      this.pathPolygons = [
        new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 670),
        new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
      ];
    } else if (biome === 'desert') {
      pathKey = 'path_desert';
      this.pathPolygons = [
        new Phaser.Geom.Rectangle(w / 2 - 40, -60, 80, 710),
        new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
      ];
    } else if (biome === 'reefs') {
      pathKey = 'path_reefs';
      this.pathPolygons = [
        new Phaser.Geom.Rectangle(w / 2 - 40, -60, 80, 560),
      ];
    }

    this.renderBiomePaths(pathKey);
    this.walkablePolygons = [...this.pathPolygons];

    // 3. Animal Friend at Center (w / 2, 330)
    const animalId = this.getAnimalForBiome(biome);
    if (animalId) {
      this.spawnBiomeAnimal(animalId, w / 2, 330, isRestored);
    }

    // 4. Action Plan Quest Station at (w / 2, 180)
    this.spawnBiomeQuestStation(biome, isRestored);

    // Dynamic Environmental Effects (Dynamic water ripples/caustics/sparkles and swaying trees/leaves)
    if (biome === 'lake') {
      this.createDynamicLakeWater(isRestored);
    } else if (biome === 'reefs') {
      this.createDynamicReefWater(isRestored);
    } else if (biome === 'forest') {
      this.createDynamicForestEnvironment(isRestored);
    }

    // 5. Miniature Biome Easter Eggs (Only unlocked after environment has been healed!)
    if (isRestored) {
      if (biome === 'forest') {
        this.spawnForestEasterEggs();
      } else if (biome === 'tundra') {
        this.spawnTundraEasterEggs();
      } else if (biome === 'grasslands') {
        this.spawnGrasslandsEasterEggs();
      } else if (biome === 'desert') {
        this.spawnDesertEasterEggs();
      } else if (biome === 'reefs') {
        this.spawnReefEasterEggs();
      } else if (biome === 'lake') {
        this.spawnLakeEasterEggs();
      }
    }

    // 6. Return to Bayer Farm Portal placed at exit edge (Rustic farm gateway)
    if (biome === 'lake') {
      this.createFarmReturnPortal(w - 70, 375);
    } else if (biome === 'grasslands') {
      this.createFarmReturnPortal(70, 375);
    } else if (biome === 'forest' || biome === 'tundra') {
      this.createFarmReturnPortal(w / 2, 715);
    } else if (biome === 'reefs' || biome === 'desert') {
      this.createFarmReturnPortal(w / 2, 35);
    }
  }

  private spawnBiomeQuestStation(biome: BiomeId, isRestored: boolean) {
    const questMap: Partial<Record<BiomeId, { name: string; action: any }>> = {
      lake: { name: "Saving Mo's Marsh Guide", action: 'lake_recycling' },
      forest: { name: 'Fire Prevention & Email Campaign', action: 'forest_campaign' },
      tundra: { name: 'Coal Plant Shutdown Petition', action: 'tundra_petition' },
      grasslands: { name: 'Bayer Pollinator & Buffer Program', action: 'grasslands_farming' },
      desert: { name: 'Desert Health Across the USA', action: 'desert_aquifer' },
      reefs: { name: 'Safe Passage & Reef-Safe Vacation', action: 'reef_navigation' },
    };

    const qInfo = questMap[biome];
    if (!qInfo || !qInfo.action) return;

    const triggerAction = () => {
      if (this.isMovementBlockedByPopup()) return;
      sounds.playClick();
      bridge.stateRef.current.openQuestModal(qInfo.action);
    };

    const signX = this.canvasW / 2;
    const signY = 180;
    const signWidth = 210;
    const signColor = '#fde68a';

    const title = isRestored
      ? `✓ RESTORED: ${qInfo.name}`
      : `ACTION PLAN: ${qInfo.name}`;
    const subtitle = isRestored
      ? 'Habitat Flourishing • Tap to review'
      : biome === 'lake'
        ? 'Tap to read & complete the guide'
        : 'Tap sign to launch action plan';

    this.createVintageWoodenSign(
      signX,
      signY,
      title,
      subtitle,
      signWidth,
      32,
      signColor,
      triggerAction,
      'bottom'
    );

    this.currentHotspots.push({
      id: `quest_${biome}`,
      name: qInfo.name,
      x: signX,
      y: signY,
      type: 'quest',
      questAction: qInfo.action,
    });
  }

  // ===============================================================
  // DYNAMIC WATER & FOREST ENVIRONMENTAL EFFECTS
  // ===============================================================
  private createDynamicLakeWater(isRestored: boolean) {
    // 1. Glistening horizontal surface water ripples
    const rippleStreaks = [
      { x: 260, y: 220, width: 110 },
      { x: 420, y: 270, width: 140 },
      { x: 220, y: 460, width: 95 },
      { x: 360, y: 520, width: 130 },
      { x: 170, y: 320, width: 85 },
      { x: 490, y: 450, width: 105 },
    ];

    rippleStreaks.forEach((pt, i) => {
      const streak = this.add.ellipse(
        pt.x,
        pt.y,
        pt.width,
        5,
        isRestored ? 0xbae6fd : 0x0284c7,
        isRestored ? 0.45 : 0.35
      );
      this.worldContainer.add(streak);
      this.tweens.add({
        targets: streak,
        scaleX: { from: 0.85, to: 1.25 },
        alpha: { from: 0.25, to: 0.65 },
        x: pt.x + (i % 2 === 0 ? 10 : -10),
        duration: 1800 + i * 250,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    // 2. Periodic expanding water ripple rings
    const rippleTimer = this.time.addEvent({
      delay: 1300,
      loop: true,
      callback: () => {
        const rx = Phaser.Math.Between(160, 520);
        const ry = Phaser.Math.Between(190, 540);
        const ring = this.add.ellipse(rx, ry, 18, 9, 0x000000, 0);
        ring.setStrokeStyle(1.5, isRestored ? 0xa5f3fc : 0x38bdf8, 0.75);
        this.worldContainer.add(ring);
        this.tweens.add({
          targets: ring,
          scaleX: 3.2,
          scaleY: 2.5,
          alpha: 0,
          duration: 2100,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy(),
        });
      },
    });
    this.roomTimers.push(rippleTimer);

    // 3. Sunlight water sparkles / glints
    const glintTimer = this.time.addEvent({
      delay: 600,
      loop: true,
      callback: () => {
        const gx = Phaser.Math.Between(150, 540);
        const gy = Phaser.Math.Between(180, 550);
        const star = this.add.star(gx, gy, 4, 2, 5, isRestored ? 0xffffff : 0x7dd3fc, 0);
        this.worldContainer.add(star);
        this.tweens.add({
          targets: star,
          scale: { from: 0.2, to: 1.15 },
          alpha: { from: 0, to: 0.9 },
          duration: 450,
          yoyo: true,
          ease: 'Sine.easeInOut',
          onComplete: () => star.destroy(),
        });
      },
    });
    this.roomTimers.push(glintTimer);
  }

  private createDynamicReefWater(isRestored: boolean) {
    const w = this.canvasW;

    // 1. Dynamic undersea caustics ribbons
    const caustics = [
      { x: 260, y: 220, w: 120, h: 5 },
      { x: 440, y: 270, w: 150, h: 6 },
      { x: 290, y: 490, w: 130, h: 5 },
      { x: 520, y: 530, w: 110, h: 5 },
      { x: w - 280, y: 230, w: 140, h: 6 },
      { x: w - 220, y: 470, w: 115, h: 5 },
    ];

    caustics.forEach((cp, i) => {
      const band = this.add.ellipse(
        cp.x,
        cp.y,
        cp.w,
        cp.h,
        isRestored ? 0x67e8f9 : 0x0284c7,
        0.4
      );
      this.worldContainer.add(band);
      this.tweens.add({
        targets: band,
        scaleX: { from: 0.85, to: 1.25 },
        scaleY: { from: 0.7, to: 1.4 },
        alpha: { from: 0.2, to: 0.65 },
        x: cp.x + (i % 2 === 0 ? 14 : -14),
        duration: 2200 + i * 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    // 2. Translucent bubbles rising from reef seabed
    const bubbleTimer = this.time.addEvent({
      delay: 480,
      loop: true,
      callback: () => {
        const bx = Phaser.Math.Between(180, w - 180);
        const by = Phaser.Math.Between(440, 680);
        const radius = Phaser.Math.Between(2, 5);
        const bubble = this.add.circle(bx, by, radius, isRestored ? 0xe0f2fe : 0x7dd3fc, 0.75);
        bubble.setStrokeStyle(1, 0xffffff, 0.6);
        this.worldContainer.add(bubble);
        this.tweens.add({
          targets: bubble,
          y: by - Phaser.Math.Between(130, 250),
          x: bx + Phaser.Math.Between(-25, 25),
          alpha: 0,
          duration: Phaser.Math.Between(2200, 3500),
          ease: 'Quad.easeOut',
          onComplete: () => bubble.destroy(),
        });
      },
    });
    this.roomTimers.push(bubbleTimer);

    // 3. Aqua ocean surface sparkles
    const reefGlintTimer = this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => {
        const gx = Phaser.Math.Between(180, w - 180);
        const gy = Phaser.Math.Between(140, 600);
        const glint = this.add.star(gx, gy, 4, 2, 5, isRestored ? 0x67e8f9 : 0x38bdf8, 0);
        this.worldContainer.add(glint);
        this.tweens.add({
          targets: glint,
          scale: { from: 0.2, to: 1.1 },
          alpha: { from: 0, to: 0.85 },
          duration: 500,
          yoyo: true,
          ease: 'Sine.easeInOut',
          onComplete: () => glint.destroy(),
        });
      },
    });
    this.roomTimers.push(reefGlintTimer);
  }

  private createDynamicForestEnvironment(isRestored: boolean) {
    const w = this.canvasW;
    const cx = w / 2;

    // Very dense old-growth canopy trees across all 4 quadrants and outer borders
    // Positioned with strict clearance from:
    // - Vertical path: x in [cx - 75, cx + 75]
    // - Horizontal path: y in [310, 440] for x in [cx - 480, cx + 480]
    // - Mushroom Easter Egg at (cx - 410, 375)
    // - Paku at (cx, 330) and Quest station at (cx, 180)
    const denseForestTreePositions = [
      // --- North-West Dense Grove (Top-Left quadrant) ---
      { x: cx - 580, y: 70, size: 110, depth: 10 },
      { x: cx - 480, y: 65, size: 115, depth: 10 },
      { x: cx - 380, y: 70, size: 105, depth: 10 },
      { x: cx - 280, y: 65, size: 110, depth: 10 },
      { x: cx - 180, y: 75, size: 100, depth: 10 },
      { x: cx - 95,  y: 70, size: 95, depth: 10 },

      { x: cx - 550, y: 140, size: 115, depth: 12 },
      { x: cx - 440, y: 135, size: 110, depth: 12 },
      { x: cx - 330, y: 145, size: 115, depth: 12 },
      { x: cx - 220, y: 150, size: 105, depth: 12 },
      { x: cx - 105, y: 145, size: 100, depth: 12 },

      { x: cx - 520, y: 215, size: 110, depth: 14 },
      { x: cx - 410, y: 210, size: 115, depth: 14 },
      { x: cx - 300, y: 220, size: 110, depth: 14 },
      { x: cx - 190, y: 225, size: 105, depth: 14 },
      { x: cx - 100, y: 220, size: 95, depth: 14 },

      { x: cx - 460, y: 285, size: 95, depth: 16 },
      { x: cx - 350, y: 280, size: 95, depth: 16 },
      { x: cx - 240, y: 285, size: 90, depth: 16 },
      { x: cx - 115, y: 280, size: 85, depth: 16 },

      // --- North-East Dense Grove (Top-Right quadrant) ---
      { x: cx + 95,  y: 70, size: 95, depth: 10 },
      { x: cx + 180, y: 75, size: 100, depth: 10 },
      { x: cx + 280, y: 65, size: 110, depth: 10 },
      { x: cx + 380, y: 70, size: 105, depth: 10 },
      { x: cx + 480, y: 65, size: 115, depth: 10 },
      { x: cx + 580, y: 70, size: 110, depth: 10 },

      { x: cx + 105, y: 145, size: 100, depth: 12 },
      { x: cx + 220, y: 150, size: 105, depth: 12 },
      { x: cx + 330, y: 145, size: 115, depth: 12 },
      { x: cx + 440, y: 135, size: 110, depth: 12 },
      { x: cx + 550, y: 140, size: 115, depth: 12 },

      { x: cx + 100, y: 220, size: 95, depth: 14 },
      { x: cx + 190, y: 225, size: 105, depth: 14 },
      { x: cx + 300, y: 220, size: 110, depth: 14 },
      { x: cx + 410, y: 210, size: 115, depth: 14 },
      { x: cx + 520, y: 215, size: 110, depth: 14 },

      { x: cx + 115, y: 280, size: 85, depth: 16 },
      { x: cx + 240, y: 285, size: 90, depth: 16 },
      { x: cx + 350, y: 280, size: 95, depth: 16 },
      { x: cx + 460, y: 285, size: 95, depth: 16 },

      // --- South-West Dense Grove (Bottom-Left quadrant) ---
      { x: cx - 470, y: 460, size: 95, depth: 18 },
      { x: cx - 350, y: 455, size: 95, depth: 18 },
      { x: cx - 230, y: 460, size: 90, depth: 18 },
      { x: cx - 110, y: 455, size: 85, depth: 18 },

      { x: cx - 530, y: 535, size: 115, depth: 20 },
      { x: cx - 420, y: 530, size: 110, depth: 20 },
      { x: cx - 310, y: 535, size: 115, depth: 20 },
      { x: cx - 200, y: 540, size: 105, depth: 20 },
      { x: cx - 100, y: 535, size: 100, depth: 20 },

      { x: cx - 480, y: 625, size: 110, depth: 22 },
      { x: cx - 370, y: 620, size: 115, depth: 22 },
      { x: cx - 260, y: 625, size: 110, depth: 22 },
      { x: cx - 120, y: 620, size: 100, depth: 22 },

      // --- South-East Dense Grove (Bottom-Right quadrant) ---
      { x: cx + 110, y: 455, size: 85, depth: 18 },
      { x: cx + 230, y: 460, size: 90, depth: 18 },
      { x: cx + 350, y: 455, size: 95, depth: 18 },
      { x: cx + 470, y: 460, size: 95, depth: 18 },

      { x: cx + 100, y: 535, size: 100, depth: 20 },
      { x: cx + 200, y: 540, size: 105, depth: 20 },
      { x: cx + 310, y: 535, size: 115, depth: 20 },
      { x: cx + 420, y: 530, size: 110, depth: 20 },
      { x: cx + 530, y: 535, size: 115, depth: 20 },

      { x: cx + 120, y: 620, size: 100, depth: 22 },
      { x: cx + 260, y: 625, size: 110, depth: 22 },
      { x: cx + 370, y: 620, size: 115, depth: 22 },
      { x: cx + 480, y: 625, size: 110, depth: 22 },

      // --- Outer Border Flanks (Far West & Far East) ---
      { x: cx - 570, y: 345, size: 95, depth: 15 },
      { x: cx - 570, y: 420, size: 95, depth: 17 },
      { x: cx + 570, y: 345, size: 95, depth: 15 },
      { x: cx + 570, y: 420, size: 95, depth: 17 },
    ];

    denseForestTreePositions.forEach((pos, i) => {
      const treeKey = i % 3 === 1 || i % 5 === 0 ? 'trees_blossom' : 'trees';
      const tree = this.add.image(pos.x, pos.y, treeKey);
      tree.setDisplaySize(pos.size, pos.size);
      tree.setOrigin(0.5, 0.85);
      tree.setDepth(pos.depth);
      if (!isRestored) {
        tree.setTint(0x78716c);
      }
      this.worldContainer.add(tree);
      this.tweens.add({
        targets: tree,
        angle: { from: -2.0, to: 2.0 },
        duration: 2400 + (i % 7) * 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: (i % 5) * 200,
      });
    });

    // 2. Drifting leaves / embers across the breeze
    const leafColors = isRestored
      ? [0x16a34a, 0x22c55e, 0x4ade80, 0xca8a04]
      : [0x78716c, 0xa8a29e, 0x57534e, 0xef4444];

    const leafTimer = this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => {
        const lx = Phaser.Math.Between(100, w - 100);
        const ly = Phaser.Math.Between(20, 280);
        const color = Phaser.Utils.Array.GetRandom(leafColors);
        const leaf = this.add.ellipse(lx, ly, 6, 3, color, 0.85);
        this.worldContainer.add(leaf);
        this.tweens.add({
          targets: leaf,
          x: lx + Phaser.Math.Between(60, 160),
          y: ly + Phaser.Math.Between(120, 260),
          angle: 360,
          alpha: 0,
          duration: Phaser.Math.Between(2600, 4200),
          ease: 'Quad.easeOut',
          onComplete: () => leaf.destroy(),
        });
      },
    });
    this.roomTimers.push(leafTimer);
  }

  private getAnimalForBiome(biome: BiomeId): AnimalId | null {
    if (biome === 'forest') return 'red_panda';
    if (biome === 'lake') return 'manatee';
    if (biome === 'tundra') return 'polar_bear';
    if (biome === 'grasslands') return 'butterfly';
    if (biome === 'desert') return 'cheetah';
    if (biome === 'reefs') return 'sea_turtle';
    return null;
  }

  private spawnBiomeAnimal(animalId: AnimalId, x: number, y: number, isRestored: boolean) {
    const info = ANIMALS[animalId];
    const hasMiniGame = ['manatee', 'butterfly', 'cheetah', 'polar_bear', 'sea_turtle', 'red_panda'].includes(animalId);
    const container = this.add.container(x, y);

    // Ground shadow
    const shadow = this.add.ellipse(0, 44, 76, 22, 0x000000, 0.35);

    // Ambient breathing glow (gloomy grey until the biome is restored)
    const glow = this.add.circle(0, 0, 46, isRestored ? 0x10b981 : 0x64748b, 0.25);
    this.tweens.add({ targets: glow, scale: 1.25, alpha: 0.08, duration: 900, yoyo: true, repeat: -1 });

    // Animal image sprite: sad until its biome is restored, then happy
    const sprite = this.add.image(0, 0, isRestored ? animalId : `${animalId}_sad`);
    sprite.setDisplaySize(80, 80);
    sprite.setOrigin(0.5, 0.5);

    // Happy friends bounce; sad ones slump slowly
    this.tweens.add({
      targets: sprite,
      y: isRestored ? sprite.y - 6 : sprite.y + 3,
      duration: isRestored ? 1400 : 2200,
      yoyo: true,
      repeat: -1,
    });

    container.add([shadow, glow, sprite]);

    // Little pixel rain cloud hanging over sad friends until their biome is restored
    if (!isRestored) {
      const cloud = this.add.container(0, -66);
      const puffs = this.add.graphics();
      puffs.fillStyle(0x334155, 1);
      puffs.fillRect(-26, -6, 52, 16);
      puffs.fillRect(-18, -14, 20, 8);
      puffs.fillRect(-2, -18, 18, 12);
      puffs.fillStyle(0x64748b, 1);
      puffs.fillRect(-24, -4, 48, 12);
      puffs.fillRect(-16, -12, 16, 8);
      puffs.fillRect(0, -16, 14, 12);
      puffs.fillStyle(0x94a3b8, 1);
      puffs.fillRect(-14, -10, 8, 4);
      puffs.fillRect(2, -14, 8, 4);
      cloud.add(puffs);

      [-16, -4, 8, 18].forEach((dropX, i) => {
        const drop = this.add.rectangle(dropX, 12, 3, 7, 0x60a5fa);
        cloud.add(drop);
        this.tweens.add({
          targets: drop,
          y: 34,
          alpha: { from: 1, to: 0 },
          duration: 650,
          delay: i * 170,
          repeat: -1,
        });
      });

      this.tweens.add({ targets: cloud, x: 5, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      container.add(cloud);
    }

    const triggerChat = () => {
      sounds.playClick();
      bridge.stateRef.current.openDialogue(animalId);
    };

    this.makeClickableAndGlow(sprite, triggerChat, { parentContainer: container, glowRadius: 110 });

    // Floating name label below the animal
    const nameLabel = this.add.text(0, 54, info.name, {
      fontSize: '12px',
      fontStyle: 'bold',
      fontFamily: "'Silkscreen', monospace",
      color: '#ffffff',
      stroke: '#140702',
      strokeThickness: 3,
      align: 'center',
      resolution: 3,
    }).setOrigin(0.5);
    container.add(nameLabel);
    this.tweens.add({
      targets: nameLabel,
      y: 58,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.worldContainer.add(container);

    this.currentHotspots.push({
      id: `animal_${animalId}`,
      name: hasMiniGame ? `Play with ${info.name}` : `Talk to ${info.name}`,
      x,
      y,
      iconSprite: animalId,
      type: 'animal',
      animalId,
    });
  }

  // ===============================================================
  // MINIATURE BIOME EASTER EGGS (UNLOCKED AFTER ENVIRONMENT HEALED)
  // ===============================================================

  // BAYER FARM EASTER EGGS (Bouncy mushroom, season-changing orchard trees, fluttering butterflies)
  private spawnFarmEasterEggs(orchardTrees: Phaser.GameObjects.Image[]) {
    const w = this.canvasW;

    // 1. Bouncy Mushroom on the northern corner of the central plaza
    const mx = w / 2 - 110;
    const my = 365;

    const mContainer = this.add.container(mx, my);
    mContainer.setDepth(22);

    const mShadow = this.add.ellipse(0, 16, 40, 14, 0x000000, 0.45);
    const mSprite = this.add.image(0, 0, 'mushroom');
    mSprite.setDisplaySize(48, 48);
    mSprite.setName('mushroom_sprite');

    const mGlow = this.add.circle(0, 2, 24, 0xef4444, 0.2);
    this.tweens.add({
      targets: mGlow,
      scale: 1.3,
      alpha: 0.05,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    mContainer.add([mShadow, mGlow, mSprite]);

    mSprite.setInteractive({ useHandCursor: true });
    mSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      this.walkPlayerTo(mx, my);
    });

    this.easterEggsContainer.add(mContainer);
    this.mushroomObj = mContainer;

    // 2. Interactive Orchard Trees (Change seasons Summer <-> Autumn on click)
    orchardTrees.forEach((tSprite) => {
      const treeData = {
        container: tSprite,
        sprite: tSprite,
        season: 'summer' as 'summer' | 'autumn',
      };
      this.interactiveForestTrees.push(treeData);

      tSprite.setInteractive({ useHandCursor: true });
      tSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 250;
        this.toggleForestTreeSeason(treeData);
      });
    });

    // 3. Tall Grass Patch in Farm Meadow (Butterflies swarm only when walked through)
    const gx = w / 2 + 110;
    const gy = 365;

    const grassContainer = this.add.container(gx, gy);
    grassContainer.setDepth(18);

    const grassSprite = this.add.image(0, 0, 'tall_grass');
    grassSprite.setDisplaySize(64, 64);
    grassContainer.add(grassSprite);

    this.easterEggsContainer.add(grassContainer);

    this.grasslandsGrassPatch = {
      x: gx,
      y: gy,
      container: grassContainer,
      restingButterflies: [],
      triggered: false,
      readyAt: 0,
    };

    grassSprite.setInteractive({ useHandCursor: true });
    grassSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      this.walkPlayerTo(gx, gy);
    });
  }

  // 1. FOREST EASTER EGGS: Bouncy mushroom in corner of path & season-changing trees
  private spawnForestEasterEggs() {
    const w = this.canvasW;

    // Mushroom in corner of path (dead-end of western horizontal trail)
    const mx = w / 2 - 410;
    const my = 375;

    const mContainer = this.add.container(mx, my);
    mContainer.setDepth(22);

    const mShadow = this.add.ellipse(0, 16, 40, 14, 0x000000, 0.45);
    const mSprite = this.add.image(0, 0, 'mushroom');
    mSprite.setDisplaySize(48, 48);
    mSprite.setName('mushroom_sprite');

    // Ambient gentle pulse (scale never exceeds 1.0)
    const mGlow = this.add.circle(0, 2, 24, 0xef4444, 0.2);
    this.tweens.add({
      targets: mGlow,
      scale: { from: 1.0, to: 0.75 },
      alpha: { from: 0.25, to: 0.08 },
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    mContainer.add([mShadow, mGlow, mSprite]);

    // Clickable & glows on hover
    this.makeClickableAndGlow(mSprite, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      this.walkPlayerTo(mx, my);
    }, { parentContainer: mContainer, glowRadius: 65 });

    this.easterEggsContainer.add(mContainer);
    this.mushroomObj = mContainer;

    // Interactive season-changing trees around the forest
    this.interactiveForestTrees = [];
    const treePositions = [
      { x: w / 2 - 300, y: 220 },
      { x: w / 2 + 300, y: 220 },
      { x: w / 2 - 300, y: 530 },
      { x: w / 2 + 300, y: 530 },
      { x: w / 2 - 440, y: 210 },
      { x: w / 2 + 440, y: 210 },
    ];

    treePositions.forEach((pos, idx) => {
      const tContainer = this.add.container(pos.x, pos.y);
      tContainer.setDepth(24);

      const treeKey = idx % 2 === 1 ? 'trees_blossom' : 'trees';
      const tSprite = this.add.image(0, 0, treeKey);
      tSprite.setDisplaySize(115, 115);
      tSprite.setOrigin(0.5, 0.5);

      // Gentle ambient swaying in the breeze
      this.tweens.add({
        targets: tSprite,
        angle: { from: -2.2, to: 2.2 },
        duration: 2500 + Math.random() * 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: Math.random() * 500,
      });

      tContainer.add(tSprite);

      const treeData = {
        container: tContainer,
        sprite: tSprite,
        season: 'summer' as 'summer' | 'autumn',
      };
      this.interactiveForestTrees.push(treeData);

      // Clickable & glows on hover
      this.makeClickableAndGlow(tSprite, (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 250;
        this.toggleForestTreeSeason(treeData);
      }, { parentContainer: tContainer, glowRadius: 130 });

      this.easterEggsContainer.add(tContainer);
    });
  }

  private toggleForestTreeSeason(treeData: {
    container: Phaser.GameObjects.Container | Phaser.GameObjects.Image;
    sprite: Phaser.GameObjects.Image;
    season: 'summer' | 'autumn';
  }) {
    sounds.playRustle();

    // Joyful wobble
    this.tweens.add({
      targets: treeData.sprite,
      angle: { from: -4, to: 4 },
      duration: 80,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        treeData.sprite.angle = 0;
      },
    });

    if (treeData.season === 'summer') {
      treeData.season = 'autumn';
      const autumnTints = [0xf59e0b, 0xea580c, 0xd97706, 0xf97316];
      const tint = autumnTints[Phaser.Math.Between(0, autumnTints.length - 1)];
      treeData.sprite.setTint(tint);
      this.spawnAutumnLeafParticles(treeData.container.x, treeData.container.y - 25);
    } else {
      treeData.season = 'summer';
      treeData.sprite.clearTint();
      this.spawnSummerSparkleParticles(treeData.container.x, treeData.container.y - 25);
    }
  }

  private spawnMushroomSporeParticles(x: number, y: number) {
    const sporeColors = [0xfef08a, 0xfca5a5, 0xffffff, 0xfde047];
    for (let i = 0; i < 7; i++) {
      const sp = this.add.circle(
        x + Phaser.Math.Between(-16, 16),
        y + Phaser.Math.Between(-8, 8),
        Phaser.Math.Between(2, 4),
        sporeColors[i % sporeColors.length],
        0.9
      );
      sp.setDepth(55);
      this.tweens.add({
        targets: sp,
        x: sp.x + Phaser.Math.Between(-28, 28),
        y: sp.y - Phaser.Math.Between(15, 36),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(450, 750),
        onComplete: () => sp.destroy(),
      });
    }
  }

  private spawnAutumnLeafParticles(x: number, y: number) {
    const leafColors = [0xf59e0b, 0xea580c, 0xd97706, 0xef4444, 0xfbbf24];
    for (let i = 0; i < 16; i++) {
      const leaf = this.add.ellipse(
        x + Phaser.Math.Between(-45, 45),
        y + Phaser.Math.Between(-35, 15),
        8,
        5,
        leafColors[i % leafColors.length],
        0.95
      );
      leaf.setDepth(55);
      const driftX = Phaser.Math.Between(-40, 40);
      const fallY = Phaser.Math.Between(60, 110);
      this.tweens.add({
        targets: leaf,
        x: leaf.x + driftX,
        y: leaf.y + fallY,
        angle: Phaser.Math.Between(120, 360),
        alpha: 0,
        duration: Phaser.Math.Between(1200, 2000),
        ease: 'Quad.easeOut',
        onComplete: () => leaf.destroy(),
      });
    }
  }

  private spawnSummerSparkleParticles(x: number, y: number) {
    for (let i = 0; i < 10; i++) {
      const sp = this.add.circle(
        x + Phaser.Math.Between(-35, 35),
        y + Phaser.Math.Between(-25, 25),
        3,
        0x86efac,
        0.9
      );
      sp.setDepth(55);
      this.tweens.add({
        targets: sp,
        y: sp.y - 45,
        alpha: 0,
        scale: 0.3,
        duration: 900,
        onComplete: () => sp.destroy(),
      });
    }
  }

  // 2. TUNDRA EASTER EGG: Patch of ice on less-used path that the sprite can slide on
  private spawnTundraEasterEggs() {
    const w = this.canvasW;

    // Ice patch on western horizontal side path
    const iceX = w / 2 - 270;
    const iceY = 375;
    const iceW = 160;
    const iceH = 65;

    this.tundraIcePatch = new Phaser.Geom.Rectangle(iceX - iceW / 2, iceY - iceH / 2, iceW, iceH);

    const iceContainer = this.add.container(iceX, iceY);
    iceContainer.setDepth(12);

    // Sparkling frost glint (scale never exceeds 1.0)
    const glint = this.add.circle(45, -16, 3, 0xffffff, 0.9);
    this.tweens.add({
      targets: glint,
      scale: { from: 0.6, to: 1.0 },
      alpha: { from: 0.3, to: 1.0 },
      duration: 700,
      yoyo: true,
      repeat: -1,
    });

    // Layered realistic crystalline pack ice floes using ice_patch PNGs
    const iceImg1 = this.add.image(-48, 0, 'ice_patch').setDisplaySize(74, 56).setRotation(-0.06).setAlpha(0.92);
    const iceImg2 = this.add.image(0, 2, 'ice_patch').setDisplaySize(82, 60).setAlpha(0.96);
    const iceImg3 = this.add.image(48, -1, 'ice_patch').setDisplaySize(76, 54).setRotation(0.08).setAlpha(0.92);

    iceContainer.setSize(iceW, iceH);
    this.makeClickableAndGlow(iceContainer, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      this.walkPlayerTo(iceX, iceY);
    }, { parentContainer: iceContainer, glowRadius: 90 });

    iceContainer.add([iceImg1, iceImg2, iceImg3, glint]);
    this.easterEggsContainer.add(iceContainer);
  }

  private spawnIceGliderParticles(x: number, y: number) {
    for (let i = 0; i < 2; i++) {
      const spark = this.add.circle(
        x + Phaser.Math.Between(-8, 8),
        y + Phaser.Math.Between(-2, 4),
        Phaser.Math.Between(2, 3),
        0xffffff,
        0.85
      );
      spark.setDepth(55);
      this.tweens.add({
        targets: spark,
        alpha: 0,
        scale: 0.2,
        duration: 250,
        onComplete: () => spark.destroy(),
      });
    }
  }

  // Farmer shivers from the biting cold before exhaling frosty breath
  private triggerFarmerColdShiverAndBreath() {
    if (!this.player || !this.playerSprite || this.currentRoomId !== 'tundra' || this.isShivering) return;

    this.isShivering = true;
    try {
      sounds.playShiver();
    } catch {}

    // Rapid teeth-chattering shiver tremor on the player sprite
    this.tweens.add({
      targets: this.playerSprite,
      x: { from: -2.5, to: 2.5 },
      angle: { from: -4, to: 4 },
      duration: 38,
      yoyo: true,
      repeat: 7, // ~300ms shiver tremor
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.playerSprite) {
          this.playerSprite.x = 0;
          this.playerSprite.angle = 0;
        }
        this.isShivering = false;

        // Right after shivering, the cold breath puff comes out!
        if (this.currentRoomId === 'tundra') {
          this.spawnFarmerBreath();
        }
      },
    });
  }

  // Visible farmer's breath in the freezing Arctic Tundra
  private spawnFarmerBreath() {
    if (!this.player || !this.playerSprite || this.currentRoomId !== 'tundra') return;

    const facingRight = this.playerSprite.flipX;
    const mouthX = this.player.x + (facingRight ? 11 : -11);
    const mouthY = this.player.y - 42;

    // Emit soft drifting puffs of frosty condensed breath
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 85, () => {
        if (!this.player || this.currentRoomId !== 'tundra') return;

        const size = 2.5 + i * 1.2;
        const breath = this.add.circle(
          mouthX + (facingRight ? i * 2 : -i * 2),
          mouthY + (i === 1 ? -1 : 1),
          size,
          0xf0f9ff,
          0.75
        );
        breath.setDepth(55);

        const driftX = facingRight ? (12 + i * 6) : (-12 - i * 6);
        const driftY = -(8 + i * 4);

        this.tweens.add({
          targets: breath,
          x: breath.x + driftX,
          y: breath.y + driftY,
          scale: 1.8,
          alpha: 0,
          duration: 750 + i * 100,
          ease: 'Sine.easeOut',
          onComplete: () => breath.destroy(),
        });
      });
    }
  }

  // 3. GRASSLANDS EASTER EGG: Patch of grass with butterflies that fly up and away
  private spawnGrasslandsEasterEggs() {
    const w = this.canvasW;

    // Patch of grass along the path
    const gx = w / 2 + 250;
    const gy = 375;

    const grassContainer = this.add.container(gx, gy);
    grassContainer.setDepth(18);

    const grassSprite = this.add.image(0, 0, 'tall_grass');
    grassSprite.setDisplaySize(64, 64);
    grassContainer.add(grassSprite);

    this.easterEggsContainer.add(grassContainer);

    this.grasslandsGrassPatch = {
      x: gx,
      y: gy,
      container: grassContainer,
      restingButterflies: [],
      triggered: false,
      readyAt: 0,
    };

    // Clickable & glows on hover
    this.makeClickableAndGlow(grassSprite, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      this.walkPlayerTo(gx, gy);
    }, { parentContainer: grassContainer, glowRadius: 85 });
  }

  private triggerButterflySwarm(
    gx: number,
    gy: number,
    grassContainer: Phaser.GameObjects.Container,
    restingButterflies?: Phaser.GameObjects.Image[]
  ) {
    sounds.playFlutter();

    // Rustle grass blades (wobble only, scale never exceeds 1.0)
    this.tweens.add({
      targets: grassContainer,
      angle: { from: -4, to: 4 },
      scaleX: 1.0,
      scaleY: 0.85,
      duration: 90,
      yoyo: true,
      repeat: 3,
    });

    // Swarm of vibrant butterflies flying up and away into the sky (about half their original size: 12x12)
    const colors = [0xf97316, 0x38bdf8, 0xfacc15, 0xec4899, 0xa855f7, 0x22c55e];

    for (let i = 0; i < 11; i++) {
      const startX = gx + Phaser.Math.Between(-18, 18);
      const startY = gy + Phaser.Math.Between(-15, 5);

      const bf = this.add.image(startX, startY, 'butterfly');
      bf.setDisplaySize(9, 12);
      bf.setTint(colors[i % colors.length]);
      bf.setDepth(60);

      const flapScaleX = bf.scaleX;

      // Gentle, natural butterfly wing flapping
      this.tweens.add({
        targets: bf,
        scaleX: { from: flapScaleX, to: -flapScaleX },
        duration: Phaser.Math.Between(190, 240),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      // Upward & away flight trajectory
      const targetX = gx + Phaser.Math.Between(-180, 180);
      const targetY = -70; // ascends into the open sky

      this.tweens.add({
        targets: bf,
        x: targetX,
        y: targetY,
        duration: Phaser.Math.Between(1800, 2600),
        ease: 'Sine.easeOut',
        onComplete: () => {
          bf.destroy();
        },
      });
    }
  }

  private respawnRestingButterflies(patch: {
    container: Phaser.GameObjects.Container;
    restingButterflies?: Phaser.GameObjects.Image[];
  }) {
    // Resting butterflies remain hidden; butterflies only appear in swarm when user walks through grass
  }

  // 4. DESERT EASTER EGG: Cacti that wave (two arms; one arm moves as if waving)
  private spawnDesertEasterEggs() {
    const w = this.canvasW;

    const cactusPositions = [
      { x: w / 2 - 250, y: 240, scale: 1.0 },
      { x: w / 2 + 250, y: 480, scale: 1.05 },
      { x: w / 2 - 320, y: 500, scale: 0.95 },
    ];

    cactusPositions.forEach((pos) => {
      const cContainer = this.add.container(pos.x, pos.y);
      cContainer.setDepth(20);
      cContainer.setScale(pos.scale);

      const shadow = this.add.ellipse(0, 36, 56, 18, 0x000000, 0.35);

      // Trunk with stationary left arm
      const trunk = this.add.image(0, 0, 'cactus_trunk');
      trunk.setDisplaySize(76, 76);

      // Right arm that waves back and forth
      const arm = this.add.image(16, -2, 'cactus_arm');
      arm.setDisplaySize(54, 54);
      arm.setOrigin(0.25, 0.8);

      // Friendly waving animation
      const waveTween = this.tweens.add({
        targets: arm,
        angle: { from: -16, to: 32 },
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      cContainer.add([shadow, trunk, arm]);

      const onCactusClick = (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 200;
        sounds.playClick();

        waveTween.setTimeScale(2.5);
        this.time.delayedCall(1600, () => waveTween.setTimeScale(1.0));

        this.spawnFloatingBubble(pos.x, pos.y - 48, 'Howdy!');
      };

      // Clickable & glows on hover
      this.makeClickableAndGlow(trunk, onCactusClick, { parentContainer: cContainer, glowRadius: 85 });
      this.makeClickableAndGlow(arm, onCactusClick, { parentContainer: cContainer, glowRadius: 65 });

      this.easterEggsContainer.add(cContainer);
    });
  }

  // 5. REEF EASTER EGG: Koa (and reunited Pip) in their sea anemone
  private spawnReefEasterEggs() {
    const w = this.canvasW;

    const reefX = this.isVerticalViewport() ? w / 2 + 108 : w / 2 + 250;
    const reefY = 270;

    // Sea anemone cluster on the coral seabed
    const anemoneContainer = this.add.container(reefX, reefY + 45);
    anemoneContainer.setDepth(16);

    const shadow = this.add.ellipse(0, 18, 54, 16, 0x000000, 0.35);
    anemoneContainer.add(shadow);

    const tentacleColors = [0xf472b6, 0xa855f7, 0xec4899, 0x38bdf8];
    for (let i = -4; i <= 4; i++) {
      const tentacle = this.add.ellipse(
        i * 6,
        -10 + Math.abs(i) * 2,
        8,
        28,
        tentacleColors[(i + 4) % tentacleColors.length]
      );
      this.tweens.add({
        targets: tentacle,
        angle: { from: -14, to: 14 },
        duration: 1100 + i * 100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      anemoneContainer.add(tentacle);
    }
    this.easterEggsContainer.add(anemoneContainer);

    // Koa (adult reef damselfish) container
    const koaContainer = this.add.container(reefX, reefY);
    koaContainer.setDepth(25);

    const koaSprite = this.add.image(0, 0, 'koa');
    koaSprite.setDisplaySize(62, 62);
    koaSprite.setOrigin(0.5, 0.5);
    koaContainer.add(koaSprite);

    // Reunited Pip if guided home!
    let pipSprite: Phaser.GameObjects.Image | null = null;
    if (bridge.stateRef.current.isPipGuidedHome) {
      pipSprite = this.add.image(-28, -14, 'pip');
      pipSprite.setDisplaySize(42, 42);
      pipSprite.setOrigin(0.5, 0.5);
      pipSprite.setData('baseScale', pipSprite.scaleX);
      koaContainer.add(pipSprite);
    }

    this.easterEggsContainer.add(koaContainer);

    const reefFishData = {
      container: koaContainer,
      rippleContainer: null,
      sprite: koaSprite,
      pipSprite,
      baseX: reefX,
      baseY: reefY,
      isSpinning: false,
    };
    this.pipObj = reefFishData;

    const onReefFishClick = (pointer: Phaser.Input.Pointer, _lx?: number, _ly?: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;

      if (bridge.stateRef.current.isPipGuidedHome) {
        // Reunited loop-de-loop spin!
        this.triggerPipLoop(reefFishData);
        this.showSpeechBubble(
          koaContainer.x,
          koaContainer.y - 56,
          [
            { text: 'Koa: "Thank you for bringing Pip home!"', color: '#e9d5ff' },
            { text: 'Pip: "Home sweet reef!"', color: '#fde68a', italic: true },
          ],
          3800,
          koaContainer,
          -56
        );
      } else {
        sounds.playBubble();
        bridge.stateRef.current.setHasInteractedWithKoa(true);

        this.showSpeechBubble(
          koaContainer.x,
          koaContainer.y - 56,
          [
            { text: 'Koa: "I\'m searching for my son Pip, have you seen him?"', color: '#e9d5ff' },
          ],
          3800,
          koaContainer,
          -56
        );

        const koaBase = koaSprite.scaleX;
        this.tweens.add({
          targets: koaSprite,
          scaleX: { from: koaBase, to: koaBase * 1.15 },
          scaleY: { from: koaBase, to: koaBase * 0.9 },
          yoyo: true,
          duration: 250,
        });
      }
    };

    koaSprite.setInteractive({ useHandCursor: true });
    koaSprite.on('pointerdown', onReefFishClick);
    if (pipSprite) {
      pipSprite.setInteractive({ useHandCursor: true });
      pipSprite.on('pointerdown', onReefFishClick);
    }

    // Floating interaction indicator when nearby Koa
    const hoverContainer = this.add.container(reefX, reefY - 48);
    hoverContainer.setDepth(26);
    hoverContainer.setAlpha(0);

    const crispFont = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    const hoverText = this.add.text(0, 0, 'Tap to interact', {
      fontSize: '10px',
      fontStyle: 'bold',
      fontFamily: crispFont,
      color: '#ffffff',
      stroke: '#140702',
      strokeThickness: 1.2,
      resolution: 3,
      shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
    }).setOrigin(0.5);

    const padW = hoverText.width + 16;
    const padH = hoverText.height + 8;
    const hoverBg = this.add.rectangle(0, 0, padW, padH, 0x1c1917, 0.88)
      .setStrokeStyle(1.2, 0xf59e0b, 0.9);

    hoverContainer.add([hoverBg, hoverText]);
    this.easterEggsContainer.add(hoverContainer);
    this.koaHoverPrompt = hoverContainer;

    hoverBg.setInteractive({ useHandCursor: true });
    hoverBg.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      this.triggerKoaInteract();
    });

    this.tweens.add({
      targets: hoverContainer,
      y: reefY - 52,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // 6. LAKE EASTER EGGS: Pip lost in freshwater pond (triggers modal after talking to Koa)
  private spawnLakeEasterEggs() {
    const pipX = 1140;
    const pipY = 245;

    if (!bridge.stateRef.current.isPipGuidedHome) {
      // Layered aquatic ripples under Pip in the pond
      const rippleContainer = this.add.container(pipX, pipY + 18);
      rippleContainer.setDepth(14);
      const waterRipple1 = this.add.ellipse(0, 0, 56, 24, 0x38bdf8, 0.45);
      const waterRipple2 = this.add.ellipse(0, 0, 38, 16, 0xbae6fd, 0.35);
      this.tweens.add({
        targets: waterRipple1,
        scaleX: { from: 0.8, to: 1.35 },
        scaleY: { from: 0.8, to: 1.35 },
        alpha: { from: 0.5, to: 0.05 },
        duration: 1500,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.tweens.add({
        targets: waterRipple2,
        scaleX: { from: 0.7, to: 1.2 },
        scaleY: { from: 0.7, to: 1.2 },
        alpha: { from: 0.4, to: 0.08 },
        duration: 1200,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      rippleContainer.add([waterRipple1, waterRipple2]);
      this.easterEggsContainer.add(rippleContainer);

      const pipContainer = this.add.container(pipX, pipY);
      pipContainer.setDepth(25);

      const pipSprite = this.add.image(0, 0, 'pip');
      pipSprite.setDisplaySize(54, 54);
      pipSprite.setOrigin(0.5, 0.5);
      pipSprite.setData('baseScale', pipSprite.scaleX);

      pipContainer.add(pipSprite);
      this.easterEggsContainer.add(pipContainer);

      const lakePipData = {
        container: pipContainer,
        rippleContainer,
        sprite: pipSprite,
        pipSprite: null,
        baseX: pipX,
        baseY: pipY,
        isSpinning: false,
      };
      this.pipObj = lakePipData;

      const onPipInteract = (pointer?: Phaser.Input.Pointer, _lx?: number, _ly?: number, event?: any) => {
        event?.stopPropagation?.();
        pointer?.event?.stopPropagation?.();
        this.ignorePathClickUntil = this.time.now + 250;
        if (this.isMovementBlockedByPopup()) return;
        sounds.playBubble();
        this.growPip(pipSprite);

        if (!bridge.stateRef.current.hasInteractedWithKoa) {
          this.triggerPipLoop(lakePipData);
          this.showSpeechBubble(
            pipContainer.x,
            pipContainer.y - 45,
            [
              { text: "What's Pip doing here?", color: '#bae6fd' },
              { text: 'Pip: "Splash and swim, round the bend!"', color: '#fde68a', italic: true },
            ],
            3800,
            pipContainer,
            -45
          );
        } else {
          bridge.stateRef.current.openPipModal();
        }
      };

      pipSprite.setInteractive({ useHandCursor: true });
      pipSprite.on('pointerdown', onPipInteract);
    } else {
      // Pip has been safely guided home to Coral Reef!
      const lilyContainer = this.add.container(pipX, pipY);
      lilyContainer.setDepth(15);
      const pad = this.add.ellipse(0, 0, 48, 22, 0x15803d, 0.85);
      const flower = this.add.circle(6, -4, 6, 0xf472b6, 0.9);
      const petal = this.add.circle(6, -4, 3, 0xfde68a, 1.0);
      lilyContainer.add([pad, flower, petal]);
      this.easterEggsContainer.add(lilyContainer);
    }
  }

  private triggerPipLoop(pipData: {
    container: Phaser.GameObjects.Container;
    sprite: Phaser.GameObjects.Image;
    pipSprite?: Phaser.GameObjects.Image | null;
    baseX: number;
    baseY: number;
    isSpinning: boolean;
  }) {
    if (pipData.isSpinning) return;
    pipData.isSpinning = true;
    sounds.playBubble();

    // Burst bubbles
    for (let i = 0; i < 7; i++) {
      this.spawnWaterBubble(
        pipData.container.x + Phaser.Math.Between(-18, 18),
        pipData.container.y + Phaser.Math.Between(-12, 12)
      );
    }

    const targets = [pipData.sprite];
    if (pipData.pipSprite) targets.push(pipData.pipSprite);
    if (pipData.pipSprite) this.growPip(pipData.pipSprite);

    this.tweens.add({
      targets,
      angle: 360,
      duration: 650,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        pipData.sprite.angle = 0;
        if (pipData.pipSprite) pipData.pipSprite.angle = 0;
        pipData.isSpinning = false;
      },
    });
  }

  private growPip(sprite: Phaser.GameObjects.Image) {
    const PIP_GROW = 1.35;
    const base = (sprite.getData('baseScale') as number | undefined) ?? sprite.scaleX;
    sprite.setData('baseScale', base);
    (sprite.getData('shrinkTimer') as Phaser.Time.TimerEvent | undefined)?.remove();
    this.tweens.add({ targets: sprite, scale: base * PIP_GROW, duration: 250, ease: 'Back.easeOut' });
    sprite.setData(
      'shrinkTimer',
      this.time.delayedCall(5000, () => {
        this.tweens.add({ targets: sprite, scale: base, duration: 400, ease: 'Sine.easeInOut' });
        sprite.setData('shrinkTimer', undefined);
      })
    );
  }

  public triggerPipInteract() {
    if (this.currentRoomId !== 'lake' || bridge.stateRef.current.isPipGuidedHome) return;
    const pipX = 1140;
    const pipY = 245;
    sounds.playBubble();

    if (!bridge.stateRef.current.hasInteractedWithKoa) {
      if (this.pipObj) this.triggerPipLoop(this.pipObj);
      this.showSpeechBubble(pipX, pipY - 45, [
        { text: "What's Pip doing here?", color: '#bae6fd' },
        { text: 'Pip: "Splash and swim, round the bend!"', color: '#fde68a', italic: true },
      ]);
    } else {
      bridge.stateRef.current.openPipModal();
    }
  }

  public triggerKoaInteract() {
    if (this.currentRoomId !== 'reefs') return;
    const reefX = this.isVerticalViewport() ? this.canvasW / 2 + 108 : this.canvasW / 2 + 250;
    const reefY = 270;

    if (bridge.stateRef.current.isPipGuidedHome) {
      if (this.pipObj) this.triggerPipLoop(this.pipObj);
      this.showSpeechBubble(reefX, reefY - 56, [
        { text: 'Koa: "Thank you for bringing Pip home!"', color: '#e9d5ff' },
        { text: 'Pip: "Home sweet reef!"', color: '#fde68a', italic: true },
      ]);
    } else {
      sounds.playBubble();
      bridge.stateRef.current.setHasInteractedWithKoa(true);
      this.showSpeechBubble(reefX, reefY - 56, [
        { text: 'Koa: "I\'m searching for my son Pip, have you seen him?"', color: '#e9d5ff' },
      ]);
    }
  }

  private spawnWaterBubble(x: number, y: number) {
    const bubble = this.add.circle(x, y, Phaser.Math.Between(3, 6), 0xbae6fd, 0.85)
      .setStrokeStyle(1, 0xffffff, 0.9);
    bubble.setDepth(55);

    this.tweens.add({
      targets: bubble,
      y: y - Phaser.Math.Between(50, 90),
      x: x + Phaser.Math.Between(-12, 12),
      alpha: 0,
      duration: Phaser.Math.Between(900, 1500),
      ease: 'Sine.easeOut',
      onComplete: () => bubble.destroy(),
    });
  }

  private spawnFloatingBubble(x: number, y: number, text: string) {
    const bubbleCont = this.add.container(x, y);
    bubbleCont.setDepth(60);

    const isVert = this.isVerticalViewport();
    const camView = this.cameras.main.worldView;
    const wrapWidth =
      isVert && camView.width > 0
        ? Math.min(250, Math.max(150, Math.floor(camView.width - 36)))
        : 250;

    const label = this.add.text(0, 0, text, {
      fontSize: '10px',
      fontStyle: 'bold',
      fontFamily: '"Silkscreen", monospace',
      color: '#3b200d',
      align: 'center',
      wordWrap: { width: wrapWidth },
    }).setOrigin(0.5);

    const padW = Math.max(84, label.width + 22);
    const padH = label.height + 16;

    // Clamp horizontally so bubbles near farm/camera edges never clip off-screen
    const halfW = padW / 2 + 12;
    const minClampX = isVert && camView.width > 0 ? Math.max(halfW, camView.x + halfW) : halfW;
    const maxClampX =
      isVert && camView.width > 0
        ? Math.max(minClampX, Math.min(this.canvasW - halfW, camView.right - halfW))
        : Math.max(halfW, this.canvasW - halfW);
    const clampedX = Phaser.Math.Clamp(x, minClampX, maxClampX);
    bubbleCont.x = clampedX;

    const bg = this.add.graphics();
    // Subtle wooden drop shadow
    bg.fillStyle(0x2e1005, 0.28);
    bg.fillRoundedRect(-padW / 2 + 2, -padH / 2 + 3, padW, padH, 10);
    // Warm parchment fill & wood border matching FarmerModal / Grandma dialogue
    bg.fillStyle(0xfffdf4, 0.98);
    bg.lineStyle(2.5, 0x5c2c16, 1);
    bg.fillRoundedRect(-padW / 2, -padH / 2, padW, padH, 10);
    bg.strokeRoundedRect(-padW / 2, -padH / 2, padW, padH, 10);

    // Small speech-bubble pointer tail toward the target
    const tailOffsetX = Phaser.Math.Clamp(x - clampedX, -padW / 2 + 16, padW / 2 - 16);
    bg.fillStyle(0x5c2c16, 1);
    bg.fillTriangle(tailOffsetX - 6, padH / 2 - 1, tailOffsetX + 6, padH / 2 - 1, tailOffsetX, padH / 2 + 7);
    bg.fillStyle(0xfffdf4, 1);
    bg.fillTriangle(tailOffsetX - 4, padH / 2 - 2, tailOffsetX + 4, padH / 2 - 2, tailOffsetX, padH / 2 + 4);

    bubbleCont.add([bg, label]);

    this.tweens.add({
      targets: bubbleCont,
      y: y - 24,
      alpha: 0,
      delay: 1400,
      duration: 700,
      ease: 'Quad.easeOut',
      onComplete: () => bubbleCont.destroy(),
    });
  }

  private createIdleEllipsisBubble(
    x: number,
    y: number,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const bubble = this.add.container(x, y);
    bubble.setDepth(64);
    this.worldContainer.add(bubble);

    const bg = this.add.graphics();
    bg.fillStyle(0xfffdf4, 0.96);
    bg.lineStyle(2.2, 0x5c2c16, 1);
    bg.fillRoundedRect(-20, -24, 40, 22, 10);
    bg.strokeRoundedRect(-20, -24, 40, 22, 10);
    // Pointer tail
    bg.fillStyle(0x5c2c16, 1);
    bg.fillTriangle(-5, -2, 5, -2, 0, 5);
    bg.fillStyle(0xfffdf4, 1);
    bg.fillTriangle(-3.5, -3, 3.5, -3, 0, 2.5);

    const dots = this.add.text(0, -14, '...', {
      fontSize: '13px',
      fontStyle: 'bold',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      color: '#3b200d',
      resolution: 3,
    }).setOrigin(0.5);

    const hit = this.add.rectangle(0, -12, 44, 28, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.isMovementBlockedByPopup()) return;
      onClick();
    });

    bubble.add([bg, dots, hit]);
    return bubble;
  }

  private showSpeechBubble(
    x: number,
    y: number,
    lines: { text: string; color?: string; italic?: boolean }[],
    duration: number = 3800,
    followTarget?: { x: number; y: number } | null,
    followOffsetY: number = -60
  ) {
    if (this.currentSpeechBubble) {
      this.currentSpeechBubble.destroy();
      this.currentSpeechBubble = null;
    }

    this.speechBubbleFollowTarget = followTarget || null;
    this.speechBubbleFollowOffsetY = followOffsetY;

    const bubble = this.add.container(x, y);
    bubble.setDepth(70);
    this.currentSpeechBubble = bubble;

    const crispFont = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    const textObjects: Phaser.GameObjects.Text[] = [];
    let maxW = 0;
    let totalH = 0;
    const isVert = this.isVerticalViewport();
    const camView = this.cameras.main.worldView;
    const speechWrapW =
      isVert && camView.width > 0 ? Math.max(150, Math.floor(camView.width - 36)) : undefined;

    lines.forEach((l, i) => {
      const txt = this.add.text(0, totalH, l.text, {
        fontSize: i === 0 ? '11px' : '10.5px',
        fontStyle: l.italic ? 'italic' : 'bold',
        fontFamily: crispFont,
        color: l.color || '#ffffff',
        stroke: '#140702',
        strokeThickness: 1.5,
        resolution: 3,
        align: 'center',
        ...(speechWrapW ? { wordWrap: { width: speechWrapW } } : {}),
        shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
      }).setOrigin(0.5, 0);

      maxW = Math.max(maxW, txt.width);
      totalH += txt.height + 3;
      textObjects.push(txt);
    });

    const padX = 14;
    const padY = 9;
    const bubbleW = Math.max(maxW + padX * 2, 140);
    const bubbleH = totalH + padY * 2 - 3;

    // Rounded background rectangle (rich dark wood slate)
    const bg = this.add.rectangle(0, -bubbleH / 2, bubbleW, bubbleH, 0x1c1917, 0.94)
      .setStrokeStyle(1.5, 0xf59e0b, 0.95);

    // Little triangle pointer tail pointing down toward speaker
    const tail = this.add.triangle(
      0,
      0,
      -5, -1,
      5, -1,
      0, 7,
      0x1c1917
    );
    this.currentSpeechBubbleHalfW = bubbleW / 2;
    this.currentSpeechBubbleTail = tail;

    if (isVert && camView.width > 0) {
      const halfBW = bubbleW / 2 + 6;
      const minBX = Math.max(halfBW, camView.x + halfBW);
      const maxBX = Math.max(minBX, Math.min(this.canvasW - halfBW, camView.right - halfBW));
      const clampedBX = Phaser.Math.Clamp(x, minBX, maxBX);
      bubble.x = clampedBX;
      tail.x = Phaser.Math.Clamp(x - clampedBX, -bubbleW / 2 + 12, bubbleW / 2 - 12);
    }

    // Reposition texts centered in bubble
    let startY = -bubbleH + padY;
    textObjects.forEach((txt) => {
      txt.y = startY;
      startY += txt.height + 3;
    });

    bubble.add([bg, tail, ...textObjects]);

    // Subtle gentle bounce pop-in
    bubble.setScale(0.85);
    bubble.setAlpha(0);
    this.tweens.add({
      targets: bubble,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    // Smooth fade out after duration
    this.time.delayedCall(duration, () => {
      if (bubble && bubble.scene) {
        this.tweens.add({
          targets: bubble,
          alpha: 0,
          y: y - 10,
          duration: 350,
          ease: 'Sine.easeIn',
          onComplete: () => {
            if (this.currentSpeechBubble === bubble) {
              this.currentSpeechBubble = null;
            }
            bubble.destroy();
          },
        });
      }
    });

    // Click bubble to dismiss early without triggering ground click-to-move
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event?: any) => {
      event?.stopPropagation?.();
      pointer.event?.stopPropagation?.();
      this.ignorePathClickUntil = this.time.now + 250;
      if (this.currentSpeechBubble === bubble) {
        this.currentSpeechBubble = null;
      }
      bubble.destroy();
    });
  }

  private startRetiredFarmerFloat() {
    this.stopRetiredFarmerFloat();
    const farmer = this.retiredFarmerSprite;
    if (!farmer || !farmer.scene) return;
    const { x: homeX, y: homeY } = this.retiredFarmerHome;
    farmer.setPosition(homeX, homeY);
    farmer.setAngle(0);
    const driftX = this.tweens.add({
      targets: farmer,
      x: { from: homeX - 10, to: homeX + 10 },
      duration: 3200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const bobY = this.tweens.add({
      targets: farmer,
      y: { from: homeY - 4, to: homeY + 4 },
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.retiredFarmerFloatTweens = [driftX, bobY];
  }

  private stopRetiredFarmerFloat() {
    this.retiredFarmerFloatTweens.forEach((tw) => tw.stop());
    this.retiredFarmerFloatTweens = [];
  }

  private syncGrandmaSpriteTexture() {
    if (!this.grandmaPersonSprite || !this.grandmaPersonSprite.scene) return;
    const s = bridge.stateRef.current;
    const isTalkingAboutBarnaby =
      s.activeTownBuilding === 'grandma' &&
      isGrandmaTalkingAboutBarnaby(s.isGrandmaBarnabyMode, s.grandmaDialogStep);
    const shouldBlush = this.isGrandmaTalkingToBarnaby || isTalkingAboutBarnaby;
    const desiredKey = shouldBlush ? 'person_grandma_blush' : 'person_grandma';
    if (this.grandmaPersonSprite.texture.key !== desiredKey) {
      this.grandmaPersonSprite.setTexture(desiredKey);
      this.grandmaPersonSprite.setDisplaySize(38, 76).setOrigin(0.5, 1.0);
    }
  }

  public triggerFarmerVisitGrandma() {
    if (this.currentRoomId !== 'town' || !this.retiredFarmerSprite || this.isFarmerVisitingGrandma) {
      return;
    }
    this.isFarmerVisitingGrandma = true;
    this.stopRetiredFarmerFloat();

    const farmer = this.retiredFarmerSprite;
    const targetX = this.grandmaPorchPos.x + 44;
    const targetY = this.grandmaPorchPos.y + 4;

    farmer.setTexture('old_farmer');
    farmer.setDisplaySize(44, 76).setOrigin(0.5, 1.0);
    farmer.setAngle(0);

    let walkBob = this.tweens.add({
      targets: farmer,
      angle: { from: -4, to: 4 },
      duration: 180,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: farmer,
      x: targetX,
      y: targetY,
      duration: 1800,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (!farmer.scene) return;
        walkBob.stop();
        farmer.setAngle(0);
        this.isGrandmaTalkingToBarnaby = true;
        this.syncGrandmaSpriteTexture();

        // Beat 1: Barnaby greets Grandma Evelyn
        this.showSpeechBubble(
          targetX,
          targetY - 82,
          [
            { text: 'Farmer Barnaby', color: '#86efac' },
            { text: 'Evening, Evelyn! Heard you baked oatmeal cookies?' },
          ],
          2500
        );

        // Beat 2: Grandma Evelyn responds
        const t2 = this.time.delayedCall(2600, () => {
          if (!farmer.scene || this.currentRoomId !== 'town') return;
          this.showSpeechBubble(
            this.grandmaPorchPos.x,
            this.grandmaPorchPos.y - 82,
            [
              { text: 'Grandma Evelyn', color: '#fbcfe8' },
              { text: 'Oh, Barnaby! I saved a warm tray just for you!' },
            ],
            2600
          );
        });
        this.roomTimers.push(t2);

        // Beat 3: Barnaby thanks her before heading back
        const t3 = this.time.delayedCall(5300, () => {
          if (!farmer.scene || this.currentRoomId !== 'town') return;
          this.showSpeechBubble(
            targetX,
            targetY - 82,
            [
              { text: 'Farmer Barnaby', color: '#86efac' },
              { text: 'Best cookies in Honeybrook! Back to the pool I go!' },
            ],
            2300
          );
        });
        this.roomTimers.push(t3);

        // Beat 4: Barnaby walks back to the pool and resumes lounging
        const t4 = this.time.delayedCall(7700, () => {
          this.isGrandmaTalkingToBarnaby = false;
          this.syncGrandmaSpriteTexture();
          if (!farmer.scene || this.currentRoomId !== 'town') return;
          walkBob = this.tweens.add({
            targets: farmer,
            angle: { from: -4, to: 4 },
            duration: 180,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.tweens.add({
            targets: farmer,
            x: this.retiredFarmerHome.x,
            y: this.retiredFarmerHome.y,
            duration: 1800,
            ease: 'Sine.easeInOut',
            onComplete: () => {
              walkBob.stop();
              farmer.setAngle(0);
              if (farmer.scene) {
                farmer.setTexture('old_farmer_lounge');
                farmer.setDisplaySize(52, 80).setOrigin(0.5, 1.0);
                this.startRetiredFarmerFloat();
              }
              this.isFarmerVisitingGrandma = false;
            },
          });
        });
        this.roomTimers.push(t4);
      },
    });
  }

  update(time: number, delta: number) {
    const perfNow = typeof performance !== 'undefined' ? performance.now() : time;
    const rawElapsedSec =
      this.lastUpdatePerfTime > 0 ? (perfNow - this.lastUpdatePerfTime) / 1000 : (delta || 16.67) / 1000;
    this.lastUpdatePerfTime = perfNow;

    if (this.isTransitioning) return;

    this.syncGrandmaSpriteTexture();

    // Freeze all player movement whenever any modal, overlay, or speech bubble pop-up is open
    if (this.isMovementBlockedByPopup()) {
      this.currentPathWaypoints = [];
      this.moveTarget = null;
      this.virtualDir = { x: 0, y: 0 };
      if (this.playerBody) {
        this.playerBody.setVelocity(0, 0);
      }
      if (this.playerSprite && !this.mushroomJumpTween && !this.isShivering) {
        this.playerSprite.angle = 0;
      }
      for (const npc of this.activeTownNpcs) {
        if (npc.sprite && npc.sprite.scene) {
          npc.sprite.angle = 0;
        }
      }
      if (this.currentSpeechBubble && this.speechBubbleFollowTarget) {
        this.currentSpeechBubble.x = this.speechBubbleFollowTarget.x;
        this.currentSpeechBubble.y = this.speechBubbleFollowTarget.y + this.speechBubbleFollowOffsetY;
      }
      if (this.retiringFarmerBubble && this.retiringFarmerSprite) {
        this.retiringFarmerBubble.x = this.retiringFarmerSprite.x;
        this.retiringFarmerBubble.y = this.retiringFarmerSprite.y - 72;
        this.retiringFarmerBubble.setVisible(!bridge.stateRef.current.isFarmerIntroOpen);
      }
      if (this.retiredFarmerBubble && this.retiredFarmerSprite) {
        this.retiredFarmerBubble.x = this.retiredFarmerSprite.x;
        this.retiredFarmerBubble.y = this.retiredFarmerSprite.y - 84;
        this.retiredFarmerBubble.setVisible(
          !bridge.stateRef.current.isFarmerConsultOpen && !this.isFarmerVisitingGrandma
        );
      }
      if (this.grandmaBubble && this.grandmaPersonSprite) {
        this.grandmaBubble.x = this.grandmaPersonSprite.x;
        this.grandmaBubble.y = this.grandmaPersonSprite.y - 82;
        this.grandmaBubble.setVisible(
          bridge.stateRef.current.activeTownBuilding !== 'grandma' && !this.isFarmerVisitingGrandma
        );
      }
      this.broadcastNpcScreenPositions(false);
      return;
    }

    const activeTag =
      typeof document !== 'undefined' ? (document.activeElement?.tagName || '').toLowerCase() : '';
    const isTypingInInput =
      activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';

    let vx = 0;
    let vy = 0;

    // 1. Navigation uses ARROW KEYS (or portrait touch D-pad) (disabled while typing in inputs)
    const isArrowDown =
      !isTypingInInput &&
      this.cursors &&
      (this.cursors.left?.isDown ||
        this.cursors.right?.isDown ||
        this.cursors.up?.isDown ||
        this.cursors.down?.isDown);
    const hasVirtualDir =
      !isTypingInInput && (this.virtualDir.x !== 0 || this.virtualDir.y !== 0);

    if (isArrowDown || hasVirtualDir) {
      // Arrow keys / virtual D-pad immediately override click waypoints
      this.currentPathWaypoints = [];
      this.moveTarget = null;

      if (isArrowDown) {
        if (this.cursors.left?.isDown) vx -= 1;
        if (this.cursors.right?.isDown) vx += 1;
        if (this.cursors.up?.isDown) vy -= 1;
        if (this.cursors.down?.isDown) vy += 1;
      } else {
        vx = this.virtualDir.x;
        vy = this.virtualDir.y;
      }
    }

    // Use unsmoothed wall-clock elapsed time so Phaser's focus cooldown / delta smoothing never slows initial movement
    const dt = rawElapsedSec > 0 ? Math.min(rawElapsedSec, 0.12) : 0.016;

    // Check if sprite is on Tundra Glacial Ice Patch
    const isOnIce =
      this.currentRoomId === 'tundra' &&
      this.tundraIcePatch &&
      this.tundraIcePatch.contains(this.player.x, this.player.y);

    this.isSlidingOnIce = !!isOnIce;
    const isCoffeeBoosted = Boolean(
      bridge.stateRef.current.speedBoostUntil && Date.now() < bridge.stateRef.current.speedBoostUntil
    );
    // Actual movement multiplier is 1.5x (UI displays 2x speed)
    const speedMultiplier = isCoffeeBoosted ? 1.5 : 1;
    const currentSpeed = (isOnIce ? 480 : this.speed) * speedMultiplier;

    const prevX = this.player.x;
    const prevY = this.player.y;
    let newX = prevX;
    let newY = prevY;
    let moveDirX = 0;

    const minBoundX = 14;
    const maxBoundX = this.canvasW - 14;
    const minBoundY = 20;
    const maxBoundY = this.canvasH - 8;

    if ((isArrowDown || hasVirtualDir) && (vx !== 0 || vy !== 0)) {
      moveDirX = vx;
      const len = Math.hypot(vx, vy);
      const nvx = vx / len;
      const nvy = vy / len;
      const totalStep = currentSpeed * dt;
      const subSteps = Math.max(1, Math.ceil(totalStep / 4));
      const step = totalStep / subSteps;

      for (let i = 0; i < subSteps; i++) {
        const candX = Phaser.Math.Clamp(newX + nvx * step, minBoundX, maxBoundX);
        const candY = Phaser.Math.Clamp(newY + nvy * step, minBoundY, maxBoundY);

        const canMoveBoth = this.isPointOnWalkablePath(candX, candY, 3);
        const canMoveX = nvx !== 0 && this.isPointOnWalkablePath(candX, newY, 3);
        const canMoveY = nvy !== 0 && this.isPointOnWalkablePath(newX, candY, 3);

        if (canMoveBoth) {
          newX = candX;
          newY = candY;
        } else if (canMoveX && !canMoveY) {
          newX = candX;
        } else if (canMoveY && !canMoveX) {
          newY = candY;
        } else {
          // Recovery if slightly off-path: allow movement strictly back toward the nearest walkable point
          const curClosest = this.getClosestPointOnWalkablePath(newX, newY);
          const curDist = Phaser.Math.Distance.Between(newX, newY, curClosest.x, curClosest.y);
          const nextClosest = this.getClosestPointOnWalkablePath(candX, candY);
          const nextDist = Phaser.Math.Distance.Between(candX, candY, nextClosest.x, nextClosest.y);
          if (curDist > 0.5 && nextDist < curDist) {
            newX = candX;
            newY = candY;
          } else {
            break;
          }
        }
      }
    } else if (this.currentPathWaypoints.length > 0) {
      // 2. Exact frame-rate-independent polyline stepping (prevents overshooting at high speed)
      let remainingStep = currentSpeed * dt;

      while (remainingStep > 0 && this.currentPathWaypoints.length > 0) {
        const target = this.currentPathWaypoints[0];
        const dx = target.x - newX;
        const dy = target.y - newY;
        const dist = Math.hypot(dx, dy);

        if (Math.abs(dx) > 0.05) {
          moveDirX = dx;
        }

        if (dist <= remainingStep) {
          newX = Phaser.Math.Clamp(target.x, minBoundX, maxBoundX);
          newY = Phaser.Math.Clamp(target.y, minBoundY, maxBoundY);
          remainingStep -= dist;
          this.currentPathWaypoints.shift();
          if (this.currentPathWaypoints.length === 0) {
            this.moveTarget = null;
          }
        } else {
          const candX = Phaser.Math.Clamp(newX + (dx / dist) * remainingStep, minBoundX, maxBoundX);
          const candY = Phaser.Math.Clamp(newY + (dy / dist) * remainingStep, minBoundY, maxBoundY);
          if (this.isPointOnWalkablePath(candX, candY, 4)) {
            newX = candX;
            newY = candY;
          } else {
            // Re-route cleanly around obstacles if needed instead of bumping or skipping destination
            const finalGoal = this.currentPathWaypoints[this.currentPathWaypoints.length - 1];
            const safeStart = this.getClosestPointOnWalkablePath(newX, newY);
            const rerouted = this.findPath(safeStart.x, safeStart.y, finalGoal.x, finalGoal.y);
            this.currentPathWaypoints = rerouted;
            if (rerouted.length === 0) {
              this.moveTarget = null;
            }
          }
          remainingStep = 0;
        }
      }
    }

    const movedThisFrame = Phaser.Math.Distance.Between(prevX, prevY, newX, newY);
    const isMoving = movedThisFrame > 0.2;

    if (newX !== prevX || newY !== prevY) {
      this.player.setPosition(newX, newY);
    }
    if (this.currentRoomId === 'town') {
      this.player.setDepth(42 + (newY / this.canvasH) * 10);
      this.updateTownWalkingNpcs(time, dt);
    } else if (this.player.depth !== 50) {
      this.player.setDepth(50);
    }
    if (this.playerBody) {
      this.playerBody.reset(newX, newY);
      this.playerBody.setVelocity(0, 0);
    }

    // Dismiss non-blocking in-world conversation overlays (e.g. finished multi-part dialogue with no buttons)
    // once the player walks away from the speaker.
    const worldState = bridge.stateRef.current;
    let nonBlockingNpcKey: string | null = null;
    let npcSpeakerPos: { x: number; y: number } | null = null;
    if (!worldState.isMovementBlocked) {
      if (this.currentRoomId === 'town' && worldState.activeTownBuilding === 'grandma') {
        nonBlockingNpcKey = 'grandma';
        npcSpeakerPos = this.grandmaPersonSprite
          ? { x: this.grandmaPersonSprite.x, y: this.grandmaPersonSprite.y }
          : this.grandmaPorchPos;
      } else if (
        this.currentRoomId === 'clearing' &&
        worldState.isFarmerIntroOpen &&
        this.retiringFarmerSprite
      ) {
        nonBlockingNpcKey = 'farmer_intro';
        npcSpeakerPos = { x: this.retiringFarmerSprite.x, y: this.retiringFarmerSprite.y };
      }
    }

    if (nonBlockingNpcKey && npcSpeakerPos) {
      const distToSpeaker = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        npcSpeakerPos.x,
        npcSpeakerPos.y
      );
      if (
        !this.nonBlockingOverlayWalkTracker ||
        this.nonBlockingOverlayWalkTracker.key !== nonBlockingNpcKey
      ) {
        this.nonBlockingOverlayWalkTracker = {
          key: nonBlockingNpcKey,
          startPlayerX: this.player.x,
          startPlayerY: this.player.y,
          initialDist: distToSpeaker,
          minDist: distToSpeaker,
        };
      } else {
        this.nonBlockingOverlayWalkTracker.minDist = Math.min(
          this.nonBlockingOverlayWalkTracker.minDist,
          distToSpeaker
        );
        const distFromStart = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          this.nonBlockingOverlayWalkTracker.startPlayerX,
          this.nonBlockingOverlayWalkTracker.startPlayerY
        );
        if (
          isMoving &&
          distToSpeaker > 140 &&
          (distToSpeaker > this.nonBlockingOverlayWalkTracker.minDist + 40 ||
            (distFromStart > 75 &&
              distToSpeaker >= this.nonBlockingOverlayWalkTracker.initialDist - 5))
        ) {
          this.nonBlockingOverlayWalkTracker = null;
          if (nonBlockingNpcKey === 'grandma') {
            worldState.closeTownBuilding();
          } else if (nonBlockingNpcKey === 'farmer_intro') {
            worldState.closeFarmerIntroModal();
          }
        }
      }
    } else {
      this.nonBlockingOverlayWalkTracker = null;
    }

    if (isMoving) {
      if (moveDirX > 0.05) {
        if (this.playerSprite) this.playerSprite.setFlipX(true);
      } else if (moveDirX < -0.05) {
        if (this.playerSprite) this.playerSprite.setFlipX(false);
      }

      if (isOnIce) {
        // Ice skating posture: tilt slightly and spray frost sparks
        if (this.playerSprite && !this.isShivering) {
          this.playerSprite.angle = moveDirX >= 0 ? 8 : -8;
        }
        this.spawnIceGliderParticles(this.player.x, this.player.y);
        if (time >= this.lastIceSlideSoundTime) {
          sounds.playIceSlide();
          this.lastIceSlideSoundTime = time + 260;
        }
      } else {
        if (this.playerSprite && !this.isShivering) {
          this.playerSprite.angle = Math.sin(time * 0.015) * 5;
        }
        // Spawn footprints while walking (fading after 3 seconds)
        const movedDist = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          this.lastFootprintPos.x,
          this.lastFootprintPos.y
        );
        if (movedDist >= this.FOOTSTEP_DISTANCE) {
          this.spawnFootprint();
          this.lastFootprintPos = { x: this.player.x, y: this.player.y };
        }
      }
    } else {
      if (this.playerSprite && !this.mushroomJumpTween && !this.isShivering) {
        this.playerSprite.angle = 0;
      }
    }

    // Step sounds for when avatar is moving around on the map (suppressed while sliding on ice)
    if (isMoving) {
      const effectiveStepInterval = isCoffeeBoosted ? Math.round(this.stepInterval / 1.35) : this.stepInterval;
      if (!isOnIce && time >= this.nextStepTime) {
        sounds.playStep(this.currentRoomId);
        this.nextStepTime = time + effectiveStepInterval;
      }
    } else {
      // Reset so footsteps trigger promptly when walking starts again
      this.nextStepTime = Math.min(this.nextStepTime, time + 40);
    }

    // ===============================================================
    // TUNDRA COLD BREATH & SHIVER: Farmer shivers before frosty breath puff
    // ===============================================================
    if (this.currentRoomId === 'tundra' && this.player && this.playerSprite) {
      if (time >= this.nextFarmerBreathTime && !this.isShivering) {
        this.triggerFarmerColdShiverAndBreath();
        this.nextFarmerBreathTime = time + Phaser.Math.Between(2600, 3600);
      }
    }

    // ===============================================================
    // FOREST MUSHROOM BOUNCING EASTER EGG (NOT ON FARM)
    // If sprite gets on top of mushroom, start jumping up and down
    // ===============================================================
    if (this.currentRoomId === 'forest' && this.mushroomObj) {
      const distToMushroom = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.mushroomObj.x,
        this.mushroomObj.y
      );

      if (distToMushroom < 28) {
        if (!this.mushroomJumpTween) {
          sounds.playBoing();
          const mSprite = this.mushroomObj.getByName('mushroom_sprite') as Phaser.GameObjects.Image;
          if (mSprite) {
            // Squash/stretch peaks at ~100px wide (half the previous 200px max)
            const maxBounceScale = 100 / mSprite.width;
            this.tweens.add({
              targets: mSprite,
              scaleX: maxBounceScale,
              scaleY: maxBounceScale * 0.8,
              duration: 110,
              yoyo: true,
              ease: 'Sine.easeInOut',
            });
          }
          this.mushroomJumpTween = this.tweens.add({
            targets: this.playerSprite,
            y: -44,
            duration: 220,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: () => {
              this.mushroomJumpTween = null;
            },
          });
          this.spawnMushroomSporeParticles(this.mushroomObj.x, this.mushroomObj.y);
        }
      } else if (!this.mushroomJumpTween && this.playerSprite && this.playerSprite.y !== 0) {
        this.playerSprite.y = 0;
      }
    }

    // ===============================================================
    // GRASSLANDS & FARM BUTTERFLY PATCH EASTER EGG
    // When sprite walks through grass, butterflies fly up and away
    // ===============================================================
    if ((this.currentRoomId === 'grasslands' || this.currentRoomId === 'clearing') && this.grasslandsGrassPatch) {
      const patch = this.grasslandsGrassPatch;
      const distToPatch = Phaser.Math.Distance.Between(this.player.x, this.player.y, patch.x, patch.y);

      if (distToPatch < 42 && !patch.triggered) {
        patch.triggered = true;
        patch.readyAt = time + 7500;
        this.triggerButterflySwarm(patch.x, patch.y, patch.container, patch.restingButterflies);
      } else if (patch.triggered && time > patch.readyAt && distToPatch > 90) {
        patch.triggered = false;
        this.respawnRestingButterflies(patch);
      }
    }

    // ===============================================================
    // REEF & LAKE DAMSELFISH (KOA & PIP) SWIMMING EASTER EGG
    // ===============================================================
    if ((this.currentRoomId === 'reefs' || this.currentRoomId === 'lake') && this.pipObj) {
      const fish = this.pipObj;
      if (!fish.isSpinning) {
        const t = time * 0.0016;
        fish.container.x = fish.baseX + Math.sin(t) * 44;
        fish.container.y = fish.baseY + Math.sin(t * 2) * 16;
        if (fish.rippleContainer) {
          fish.rippleContainer.setPosition(fish.container.x, fish.container.y + 18);
        }
        fish.sprite.flipX = Math.cos(t) > 0;
        fish.sprite.angle = Math.sin(time * 0.012) * 6;
        if (fish.pipSprite) {
          fish.pipSprite.flipX = Math.cos(t) > 0;
          fish.pipSprite.angle = Math.sin(time * 0.012 + 0.5) * 8;
        }
      }
      if (time >= this.nextPipBubbleTime) {
        this.spawnWaterBubble(fish.container.x, fish.container.y - 10);
        this.nextPipBubbleTime = time + Phaser.Math.Between(800, 1600);
      }
    }

    // Keep active Phaser speech bubble attached to moving character if it has a follow target
    if (this.currentSpeechBubble && this.speechBubbleFollowTarget) {
      const targetX = this.speechBubbleFollowTarget.x;
      if (this.isVerticalViewport() && this.cameras.main.worldView.width > 0) {
        const camView = this.cameras.main.worldView;
        const halfBW = this.currentSpeechBubbleHalfW + 6;
        const minBX = Math.max(halfBW, camView.x + halfBW);
        const maxBX = Math.max(minBX, Math.min(this.canvasW - halfBW, camView.right - halfBW));
        const clampedBX = Phaser.Math.Clamp(targetX, minBX, maxBX);
        this.currentSpeechBubble.x = clampedBX;
        if (this.currentSpeechBubbleTail && this.currentSpeechBubbleTail.scene) {
          this.currentSpeechBubbleTail.x = Phaser.Math.Clamp(
            targetX - clampedBX,
            -this.currentSpeechBubbleHalfW + 12,
            this.currentSpeechBubbleHalfW - 12
          );
        }
      } else {
        this.currentSpeechBubble.x = targetX;
      }
      this.currentSpeechBubble.y = this.speechBubbleFollowTarget.y + this.speechBubbleFollowOffsetY;
    }

    // Proximity hover prompt for Koa in Coral Reefs (fades in when near, disappears when speech active)
    if (this.currentRoomId === 'reefs' && this.koaHoverPrompt) {
      const koaDefaultX = this.isVerticalViewport() ? this.canvasW / 2 + 108 : this.canvasW / 2 + 250;
      const koaPos = this.pipObj ? this.pipObj.container : { x: koaDefaultX, y: 270 };
      this.koaHoverPrompt.x = koaPos.x;
      this.koaHoverPrompt.y = koaPos.y - 48;
      const distToKoa = Phaser.Math.Distance.Between(this.player.x, this.player.y, koaPos.x, koaPos.y);
      const shouldShow = distToKoa < 140 && !this.currentSpeechBubble;
      const targetAlpha = shouldShow ? 1 : 0;
      if (this.koaHoverPrompt.alpha !== targetAlpha) {
        const nextAlpha = Phaser.Math.Linear(this.koaHoverPrompt.alpha, targetAlpha, 0.15);
        this.koaHoverPrompt.setAlpha(nextAlpha);
        if (Math.abs(this.koaHoverPrompt.alpha - targetAlpha) < 0.05) {
          this.koaHoverPrompt.setAlpha(targetAlpha);
        }
      }
    }

    // Keep idle "..." speech bubbles attached to NPCs and hidden while speaking
    if (this.retiringFarmerBubble && this.retiringFarmerSprite) {
      this.retiringFarmerBubble.x = this.retiringFarmerSprite.x;
      this.retiringFarmerBubble.y = this.retiringFarmerSprite.y - 72;
      this.retiringFarmerBubble.setVisible(!bridge.stateRef.current.isFarmerIntroOpen);
    }
    if (this.retiredFarmerBubble && this.retiredFarmerSprite) {
      this.retiredFarmerBubble.x = this.retiredFarmerSprite.x;
      this.retiredFarmerBubble.y = this.retiredFarmerSprite.y - 84;
      this.retiredFarmerBubble.setVisible(
        !bridge.stateRef.current.isFarmerConsultOpen && !this.isFarmerVisitingGrandma
      );
    }
    if (this.grandmaBubble && this.grandmaPersonSprite) {
      this.grandmaBubble.x = this.grandmaPersonSprite.x;
      this.grandmaBubble.y = this.grandmaPersonSprite.y - 82;
      this.grandmaBubble.setVisible(
        bridge.stateRef.current.activeTownBuilding !== 'grandma' && !this.isFarmerVisitingGrandma
      );
    }

    // ===============================================================
    // OPPOSITE-SIDE SCREEN EDGE TRANSITIONS
    // "If a user exits a page, make them enter the new page on the opposite side"
    // Guarded by transitionCooldownUntil so players can never instantly re-trigger!
    // ===============================================================
    if (time > this.transitionCooldownUntil) {
      const w = this.canvasW;
      const h = this.canvasH;
      if (this.currentRoomId === 'town') {
        if (this.player.x >= w - 28 && this.player.y >= 350 && this.player.y <= 490) {
          if (bridge.stateRef.current.isBiomePathUnlocked('clearing')) {
            bridge.stateRef.current.setCurrentBiome('clearing');
            return;
          }
          if (time > ((this as any)._lastLockedFarmEdgeNoticeTime || 0) + 2200) {
            (this as any)._lastLockedFarmEdgeNoticeTime = time;
            sounds.playBuzzer();
            this.spawnFloatingBubble(
              w - 95,
              318,
              'Talk to Grandma Evelyn before heading to the farm!'
            );
          }
        }
      } else if (this.currentRoomId === 'clearing') {
        const isUnlocked = (b: FarmCropBiome) => bridge.stateRef.current.isBiomePathUnlocked(b);
        if (this.player.x <= 28 && this.player.y >= 150 && this.player.y <= 270) {
          bridge.stateRef.current.setCurrentBiome('town');
          return;
        }
        if (this.player.x <= 28 && isUnlocked('lake')) {
          bridge.stateRef.current.setCurrentBiome('lake');
          return;
        }
        if (this.player.x >= w - 28 && isUnlocked('grasslands')) {
          bridge.stateRef.current.setCurrentBiome('grasslands');
          return;
        }
        if (this.player.y <= 28 && this.player.x < 450 && isUnlocked('forest')) {
          bridge.stateRef.current.setCurrentBiome('forest');
          return;
        }
        if (this.player.y <= 28 && this.player.x >= 450 && isUnlocked('tundra')) {
          bridge.stateRef.current.setCurrentBiome('tundra');
          return;
        }
        if (this.player.y >= h - 28 && this.player.x < w - 450 && isUnlocked('reefs')) {
          bridge.stateRef.current.setCurrentBiome('reefs');
          return;
        }
        if (this.player.y >= h - 28 && this.player.x >= w - 450 && isUnlocked('desert')) {
          bridge.stateRef.current.setCurrentBiome('desert');
          return;
        }
      } else {
        if (this.currentRoomId === 'lake' && this.player.x >= w - 28) {
          bridge.stateRef.current.setCurrentBiome('clearing');
          return;
        }
        if (this.currentRoomId === 'grasslands' && this.player.x <= 28) {
          bridge.stateRef.current.setCurrentBiome('clearing');
          return;
        }
        if (
          (this.currentRoomId === 'forest' || this.currentRoomId === 'tundra') &&
          this.player.y >= h - 28
        ) {
          bridge.stateRef.current.setCurrentBiome('clearing');
          return;
        }
        if (
          (this.currentRoomId === 'reefs' || this.currentRoomId === 'desert') &&
          this.player.y <= 28
        ) {
          bridge.stateRef.current.setCurrentBiome('clearing');
          return;
        }
      }
    }

    // Proximity to hotspots for interactive prompt display
    let nearest: Hotspot | null = null;
    let nearestDist = Infinity;

    for (const hs of this.currentHotspots) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, hs.x, hs.y);
      const radius = hs.type === 'farmer_consult' ? 120 : 75;
      if (dist < radius && dist < nearestDist) {
        nearestDist = dist;
        nearest = hs;
      }
    }

    this.nearbyHotspot = nearest;

    if (nearest?.id !== bridge.stateRef.current.activeHotspotId) {
      bridge.stateRef.current.activeHotspotId = nearest?.id || null;
      bridge.onNearbyHotspotChange(nearest);
    }

    // Update screen-space position so the popup tracks the portal during camera movement.
    // Only push to React state when the rounded-pixel position actually changes (avoids 60fps re-renders).
    if (nearest && nearest.type !== 'town_building') {
      const cam = this.cameras.main;
      const canvasEl = this.game?.canvas;
      const containerEl = bridge.getContainerElement();
      let screenX = Math.round((nearest.x - cam.worldView.x) * cam.zoom);
      let screenY = Math.round((nearest.y - cam.worldView.y) * cam.zoom);
      if (canvasEl && containerEl) {
        const cRect = canvasEl.getBoundingClientRect();
        const pRect = containerEl.getBoundingClientRect();
        const scaleW = this.scale.width || this.canvasW;
        const scaleH = this.scale.height || this.canvasH;
        screenX = Math.round(
          cRect.left - pRect.left + (nearest.x - cam.worldView.x) * cam.zoom * (cRect.width / scaleW)
        );
        screenY = Math.round(
          cRect.top - pRect.top + (nearest.y - cam.worldView.y) * cam.zoom * (cRect.height / scaleH)
        );
      }
      const prev = (this as any)._lastHotspotScreenPos as { x: number; y: number } | null;
      if (!prev || prev.x !== screenX || prev.y !== screenY) {
        (this as any)._lastHotspotScreenPos = { x: screenX, y: screenY };
        bridge.onHotspotScreenPosChange({ x: screenX, y: screenY });
      }
    } else {
      if ((this as any)._lastHotspotScreenPos !== null) {
        (this as any)._lastHotspotScreenPos = null;
        bridge.onHotspotScreenPosChange(null);
      }
    }

    this.broadcastNpcScreenPositions(false);
  }

  public broadcastNpcScreenPositions(force: boolean = false) {
    if (!this.game?.canvas || typeof window === 'undefined') return;
    const s = bridge.stateRef.current;
    if (
      !force &&
      s.activeTownBuilding !== 'grandma' &&
      !s.isFarmerIntroOpen &&
      !s.isFarmerConsultOpen
    ) {
      return;
    }
    const cam = this.cameras.main;
    const rect = this.game.canvas.getBoundingClientRect();
    const scaleW = this.scale.width || this.canvasW;
    const scaleH = this.scale.height || this.canvasH;
    const toViewport = (worldX: number, worldY: number) => ({
      x: Math.round(rect.left + ((worldX - cam.worldView.x) * cam.zoom) * (rect.width / scaleW)),
      y: Math.round(rect.top + ((worldY - cam.worldView.y) * cam.zoom) * (rect.height / scaleH)),
    });

    if (this.currentRoomId === 'town') {
      const gX = this.grandmaPersonSprite ? this.grandmaPersonSprite.x : this.grandmaPorchPos.x;
      const gY = this.grandmaPersonSprite ? this.grandmaPersonSprite.y - 82 : this.grandmaPorchPos.y - 82;
      const gPos = toViewport(gX, gY);
      const prevG = (this as any)._lastGrandmaViewPos as { x: number; y: number } | null;
      if (force || !prevG || prevG.x !== gPos.x || prevG.y !== gPos.y) {
        (this as any)._lastGrandmaViewPos = gPos;
        window.dispatchEvent(new CustomEvent('grandma-screen-pos', { detail: gPos }));
      }

      if (this.retiredFarmerSprite) {
        const fPos = toViewport(this.retiredFarmerSprite.x, this.retiredFarmerSprite.y - 84);
        const prevFC = (this as any)._lastFarmerConsultViewPos as { x: number; y: number } | null;
        if (force || !prevFC || prevFC.x !== fPos.x || prevFC.y !== fPos.y) {
          (this as any)._lastFarmerConsultViewPos = fPos;
          window.dispatchEvent(new CustomEvent('farmer-consult-screen-pos', { detail: fPos }));
        }
      }
    } else if (this.currentRoomId === 'clearing' && this.retiringFarmerSprite) {
      const fiPos = toViewport(this.retiringFarmerSprite.x, this.retiringFarmerSprite.y - 72);
      const prevFI = (this as any)._lastFarmerIntroViewPos as { x: number; y: number } | null;
      if (force || !prevFI || prevFI.x !== fiPos.x || prevFI.y !== fiPos.y) {
        (this as any)._lastFarmerIntroViewPos = fiPos;
        window.dispatchEvent(new CustomEvent('farmer-intro-screen-pos', { detail: fiPos }));
      }
    }
  }

  // Spawn cute little footprints that fade away after 3 seconds
  private spawnFootprint() {
    if (this.isTransitioning) return;

    const moveAngle = Phaser.Math.Angle.Between(
      this.lastFootprintPos.x,
      this.lastFootprintPos.y,
      this.player.x,
      this.player.y
    );

    // Alternate left and right foot offset slightly perpendicular to movement vector
    const sideOffset = this.footstepToggle ? 5 : -5;
    this.footstepToggle = !this.footstepToggle;

    const perpAngle = moveAngle + Math.PI / 2;
    const fx = this.player.x + Math.cos(perpAngle) * sideOffset;
    const fy = this.player.y + Math.sin(perpAngle) * sideOffset;

    // Footprints are gray until a biome is healed
    const currentRestorationVal = (this.restorationData?.[this.currentRoomId] ?? bridge.stateRef.current.restoration?.[this.currentRoomId] ?? 0);
    const isCurrentQuestCompleted = Boolean(bridge.stateRef.current.quests?.some((q: any) => q.biome === this.currentRoomId && q.completed));
    const isCurrentBiomeHealed = currentRestorationVal > 0 || isCurrentQuestCompleted;

    const hasHealedAnyBiome =
      Object.values(this.restorationData ?? bridge.stateRef.current.restoration ?? {}).some((val: any) => Number(val) > 0) ||
      Boolean(bridge.stateRef.current.quests?.some((q: any) => q.completed));

    const isHealed = this.currentRoomId === 'clearing'
      ? (isCurrentBiomeHealed || hasHealedAnyBiome)
      : isCurrentBiomeHealed;

    let printColor = 0x808080; // neutral gray until a biome is healed
    let printAlpha = 0.85;
    let strokeColor = 0x404040; // dark gray outline

    if (isHealed) {
      printColor = 0x241105; // rich dark loam boot print
      printAlpha = 0.85;
      strokeColor = 0x140702;

      if (this.currentRoomId === 'tundra') {
        printColor = 0x1d4ed8; // crisp snow blue indentation
        printAlpha = 0.8;
        strokeColor = 0x1e3a8a;
      } else if (this.currentRoomId === 'lake' || this.currentRoomId === 'reefs') {
        printColor = 0x0369a1; // wet splash water print
        printAlpha = 0.85;
        strokeColor = 0x075985;
      } else if (this.currentRoomId === 'desert') {
        printColor = 0x78350f; // deep sand tread
        printAlpha = 0.85;
        strokeColor = 0x451a03;
      } else if (this.currentRoomId === 'forest') {
        printColor = 0x1c1917; // rich woodland humus
        printAlpha = 0.85;
        strokeColor = 0x0c0a09;
      } else if (this.currentRoomId === 'grasslands') {
        printColor = 0x271908; // deep topsoil
        printAlpha = 0.85;
        strokeColor = 0x140b03;
      }
    }

    const foot = this.add.container(fx, fy);
    foot.setRotation(moveAngle);

    // Detailed boot print: Front sole + Back heel with subtle crisp edge
    const sole = this.add.ellipse(3, 0, 9, 6, printColor, printAlpha).setStrokeStyle(1, strokeColor, 0.4);
    const heel = this.add.ellipse(-3.5, 0, 5, 4.5, printColor, printAlpha * 0.95).setStrokeStyle(1, strokeColor, 0.4);

    foot.add([sole, heel]);
    this.footprintsContainer.add(foot);

    // Dynamic footstep ripples & splashes in water biomes
    if (this.currentRoomId === 'lake' || this.currentRoomId === 'reefs') {
      const waterRipple = this.add.ellipse(fx, fy, 14, 8, 0x38bdf8, 0);
      waterRipple.setStrokeStyle(1.5, 0x7dd3fc, 0.85);
      this.footprintsContainer.add(waterRipple);
      this.tweens.add({
        targets: waterRipple,
        scaleX: 2.8,
        scaleY: 2.2,
        alpha: 0,
        duration: 650,
        ease: 'Sine.easeOut',
        onComplete: () => waterRipple.destroy(),
      });

      for (let i = 0; i < 3; i++) {
        const splashDrop = this.add.circle(
          fx + Phaser.Math.Between(-8, 8),
          fy + Phaser.Math.Between(-4, 4),
          Phaser.Math.Between(1.5, 2.5),
          0xe0f2fe,
          0.85
        );
        this.footprintsContainer.add(splashDrop);
        this.tweens.add({
          targets: splashDrop,
          y: splashDrop.y - Phaser.Math.Between(6, 14),
          alpha: 0,
          duration: 350,
          ease: 'Quad.easeOut',
          onComplete: () => splashDrop.destroy(),
        });
      }
    }

    // Footprint: fully visible for 0.5s, then smoothly fades out over 1.8s
    this.tweens.add({
      targets: foot,
      alpha: 0,
      delay: 500,
      duration: 1800,
      ease: 'Quad.easeOut',
      onComplete: () => {
        foot.destroy();
      },
    });
  }
}
}

export type GardenscapesWorldSceneInstance = InstanceType<
  ReturnType<typeof createGardenscapesWorldScene>
>;
