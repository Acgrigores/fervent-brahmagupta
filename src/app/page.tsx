'use client';

import React from 'react';
import { GameStateProvider } from '@/context/GameStateContext';
import GameCanvas from '@/components/game/GameCanvas';
import TopNavHUD from '@/components/hud/TopNavHUD';
import NotificationToast from '@/components/hud/NotificationToast';
import DummyAdBanner from '@/components/ads/DummyAdBanner';
import DialogueModal from '@/components/dialogue/DialogueModal';
import ProfileModal from '@/components/profile/ProfileModal';
import QuestsDrawer from '@/components/quests/QuestsDrawer';

// Eco-Quest Modals
import WildfireQuenchModal from '@/components/quests/WildfireQuenchModal';
import LakeRecyclingModal from '@/components/quests/LakeRecyclingModal';
import ForestFireModal from '@/components/quests/ForestFireModal';
import TundraPetitionModal from '@/components/quests/TundraPetitionModal';
import GrasslandsFarmingModal from '@/components/quests/GrasslandsFarmingModal';
import ReefNavigationModal from '@/components/quests/ReefNavigationModal';
import DesertAquiferModal from '@/components/quests/DesertAquiferModal';

// Story & Crop Context Modals
import GamePremiseModal from '@/components/popups/GamePremiseModal';
import CropCrisisModal from '@/components/popups/CropCrisisModal';
import PipLostModal from '@/components/popups/PipLostModal';
import TownBuildingModal from '@/components/town/TownBuildingModal';
import FarmerModal from '@/components/popups/FarmerModal';
import InventoryModal from '@/components/popups/InventoryModal';
import CharacterPickerModal from '@/components/popups/CharacterPickerModal';
import CardboardVROverlay from '@/components/vr/CardboardVROverlay';

export default function Home() {
  return (
    <GameStateProvider>
      <main data-vr-main="true" className="relative flex flex-col h-screen portrait:h-[100dvh] w-screen portrait:max-w-[100vw] overflow-hidden bg-[#1c1917] text-stone-900 font-sans">
        {/* Top Navigation HUD with World Flourish Meter & Treasury */}
        <TopNavHUD />

        {/* Central Game Canvas Container */}
        <div className="relative flex-1 w-full h-full overflow-hidden flex flex-col">
          <GameCanvas />
          <NotificationToast />

        {/* Dialogue & Quest Modals Overlay */}
          <div data-vr-modals="true" className="contents">
          <DialogueModal />
          <WildfireQuenchModal />
          <LakeRecyclingModal />
          <ForestFireModal />
          <TundraPetitionModal />
          <GrasslandsFarmingModal />
          <ReefNavigationModal />
          <DesertAquiferModal />
          <ProfileModal />
          <QuestsDrawer />
          <GamePremiseModal />
          <CropCrisisModal />
          <PipLostModal />
          <TownBuildingModal />
          <FarmerModal />
          <InventoryModal />
          <CharacterPickerModal />
          </div>
        </div>

        {/* Bottom Dummy Ad Banner for Eco-Sponsorship */}
        <div className="relative z-[60] flex-shrink-0">
          <DummyAdBanner />
        </div>
      </main>
      <CardboardVROverlay />
    </GameStateProvider>
  );
}
