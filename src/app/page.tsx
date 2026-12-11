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
import NemoLostModal from '@/components/popups/NemoLostModal';
import TownBuildingModal from '@/components/town/TownBuildingModal';
import BarnMarketModal from '@/components/popups/BarnMarketModal';
import FarmerModal from '@/components/popups/FarmerModal';
import InventoryModal from '@/components/popups/InventoryModal';
import CharacterPickerModal from '@/components/popups/CharacterPickerModal';

export default function Home() {
  return (
    <GameStateProvider>
      <main className="relative flex flex-col h-screen w-screen overflow-hidden bg-[#1c1917] text-stone-900 font-sans">
        {/* Top Navigation HUD with World Flourish Meter & Treasury */}
        <TopNavHUD />

        {/* Central Game Canvas Container */}
        <div className="relative flex-1 w-full h-full overflow-hidden flex flex-col">
          <GameCanvas />
          <NotificationToast />

        {/* Dialogue & Quest Modals Overlay */}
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
          <NemoLostModal />
          <TownBuildingModal />
          <BarnMarketModal />
          <FarmerModal />
          <InventoryModal />
          <CharacterPickerModal />
        </div>

        {/* Bottom Dummy Ad Banner for Eco-Sponsorship */}
        <div className="relative z-[60] flex-shrink-0">
          <DummyAdBanner />
        </div>
      </main>
    </GameStateProvider>
  );
}
