'use client';

import React, { useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import {
  X,
  MapPin,
  Calendar as CalendarIcon,
  Users,
  ShoppingBag,
  CheckSquare,
  Square,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';

const SUGGESTED_MATERIALS = [
  { id: 'gloves', label: 'Reusable work gloves' },
  { id: 'bags', label: 'Heavy-duty trash & recycling bags' },
  { id: 'grabber', label: 'Trash grabber / picker tool' },
  { id: 'water', label: 'Reusable water bottles & sunscreen' },
  { id: 'firstaid', label: 'Small first-aid kit & hand sanitizer' },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function LakeRecyclingModal() {
  const { activeQuestModal, closeQuestModal, completeQuest, quests, restoration } = useGameState();

  const [location, setLocation] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState(false);

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());

  const [friendInput, setFriendInput] = useState('');
  const [friends, setFriends] = useState<string[]>([]);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [checkedMaterials, setCheckedMaterials] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  if (activeQuestModal !== 'lake_recycling') return null;

  const quest = quests.find((q) => q.id === 'quest_lake');
  const completed = (!!quest?.completed && (restoration.lake || 0) >= 80) || submitted;

  const isLocationDone = location.trim().length >= 3;
  const isDateDone = Boolean(selectedDate);
  const isFriendsDone = friends.length > 0;
  const selectedMaterialCount = Object.values(checkedMaterials).filter(Boolean).length;
  const isMaterialsDone = selectedMaterialCount >= 2;
  const allDone = isLocationDone && isDateDone && isFriendsDone && isMaterialsDone;

  // Calendar grid computation
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    sounds.playClick();
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    sounds.playClick();
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    sounds.playClick();
    const mm = String(calMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    setSelectedDate(`${calYear}-${mm}-${dd}`);
    setCalendarOpen(false);
  };

  const handleAddFriend = () => {
    const trimmed = friendInput.trim();
    if (!trimmed) return;
    sounds.playClick();
    if (!friends.includes(trimmed)) {
      setFriends((prev) => [...prev, trimmed]);
    }
    setFriendInput('');
  };

  const handleCopyInvite = () => {
    sounds.playClick();
    const locText = location.trim() || 'our local lake';
    const dateText = selectedDate || 'this weekend';
    const msg = `Hey! Want to join me for a lake cleanup at ${locText} on ${dateText}? Bring gloves and water—let's help keep our local waterways clean!`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => undefined);
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const toggleMaterial = (id: string) => {
    sounds.playClick();
    setCheckedMaterials((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleComplete = () => {
    if (!allDone) return;
    sounds.playCoin();
    setSubmitted(true);
    completeQuest(
      'quest_lake',
      `Planned a local lake cleanup at "${location.trim()}" on ${selectedDate} with ${friends.join(', ')}.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🦭</span>
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                LOCAL LAKE CLEANUP CHECKLIST
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Crystal Lake • Organize a Cleanup with Mo the Manatee
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5">
          {/* 1. Find a Location */}
          <div className={`p-3.5 pixel-card border-2 ${isLocationDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center gap-2 text-[11px] font-bold mb-2">
              {isLocationDone ? (
                <CheckSquare className="w-4 h-4 text-[#16a34a]" />
              ) : (
                <Square className="w-4 h-4 text-[#78350f]" />
              )}
              <MapPin className="w-4 h-4 text-[#0284c7]" />
              <span>1. FIND A LAKE OR SHORELINE LOCATION</span>
            </div>
            <input
              type="text"
              placeholder="e.g. City Park Lake Trail, Oak Creek Boat Ramp..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-[#fffbeb] border-2 border-[#5c2c16] px-3 py-1.5 text-[11px] text-[#2e1005] focus:outline-none"
            />
          </div>

          {/* 2. Pick a Date (Calendar Popup) */}
          <div className={`relative p-3.5 pixel-card border-2 ${isDateDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold">
                {isDateDone ? (
                  <CheckSquare className="w-4 h-4 text-[#16a34a]" />
                ) : (
                  <Square className="w-4 h-4 text-[#78350f]" />
                )}
                <CalendarIcon className="w-4 h-4 text-[#b45309]" />
                <span>2. PICK A CLEANUP DATE</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setCalendarOpen((o) => !o);
                }}
                className="pixel-btn px-3 py-1.5 text-[10.5px] font-bold text-[#fde68a] flex items-center gap-1.5"
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>{selectedDate ? `DATE: ${selectedDate}` : 'OPEN CALENDAR'}</span>
              </button>
            </div>

            {calendarOpen && (
              <div className="mt-3 p-3 bg-[#fffbeb] border-2 border-[#2e1005] shadow-xl max-w-xs">
                <div className="flex items-center justify-between mb-2">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1 border border-[#5c2c16] bg-[#fef3c7] hover:bg-[#fde68a]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-bold text-[#2e1005]">
                    {MONTH_NAMES[calMonth]} {calYear}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1 border border-[#5c2c16] bg-[#fef3c7] hover:bg-[#fde68a]"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[9.5px] font-bold text-[#78350f] mb-1">
                  {DAY_NAMES.map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                    <div key={`empty-${idx}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const mm = String(calMonth + 1).padStart(2, '0');
                    const dd = String(day).padStart(2, '0');
                    const iso = `${calYear}-${mm}-${dd}`;
                    const isSelected = selectedDate === iso;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleSelectDay(day)}
                        className={`py-1 text-[10px] border transition-all ${
                          isSelected
                            ? 'bg-[#15803d] text-white border-[#14532d] font-bold'
                            : 'bg-[#fffbf2] border-[#d6c7a9] hover:bg-[#fef3c7] text-[#2e1005]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. Find Friends */}
          <div className={`p-3.5 pixel-card border-2 ${isFriendsDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
              <div className="flex items-center gap-2 text-[11px] font-bold">
                {isFriendsDone ? (
                  <CheckSquare className="w-4 h-4 text-[#16a34a]" />
                ) : (
                  <Square className="w-4 h-4 text-[#78350f]" />
                )}
                <Users className="w-4 h-4 text-[#7c3aed]" />
                <span>3. FIND FRIENDS TO DO IT WITH YOU</span>
              </div>

              <button
                type="button"
                onClick={handleCopyInvite}
                className="text-[9.5px] px-2 py-1 bg-[#fef3c7] border border-[#b45309] text-[#78350f] font-bold flex items-center gap-1"
              >
                {copiedInvite ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedInvite ? 'INVITE COPIED!' : 'COPY INVITE TEXT'}</span>
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add a friend's name (e.g. Maya, Jordan)..."
                value={friendInput}
                onChange={(e) => setFriendInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddFriend();
                  }
                }}
                className="flex-1 bg-[#fffbeb] border-2 border-[#5c2c16] px-3 py-1.5 text-[11px] text-[#2e1005] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddFriend}
                className="pixel-btn px-3.5 py-1.5 text-[10.5px] font-bold text-[#fde68a]"
              >
                ADD
              </button>
            </div>

            {friends.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {friends.map((f) => (
                  <span
                    key={f}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#dcfce7] border border-[#16a34a] text-[#14532d] text-[10px] font-bold"
                  >
                    {f}
                    <button
                      type="button"
                      onClick={() => setFriends((prev) => prev.filter((x) => x !== f))}
                      className="text-[#dc2626] font-bold ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4. Get Materials */}
          <div className={`p-3.5 pixel-card border-2 ${isMaterialsDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-[11px] font-bold">
                {isMaterialsDone ? (
                  <CheckSquare className="w-4 h-4 text-[#16a34a]" />
                ) : (
                  <Square className="w-4 h-4 text-[#78350f]" />
                )}
                <ShoppingBag className="w-4 h-4 text-[#15803d]" />
                <span>4. GET MATERIALS (CHECK AT LEAST 2)</span>
              </div>
              <span className="text-[10px] text-[#78350f] font-bold">
                {selectedMaterialCount}/{SUGGESTED_MATERIALS.length} READY
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {SUGGESTED_MATERIALS.map((item) => {
                const checked = Boolean(checkedMaterials[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleMaterial(item.id)}
                    className={`p-2 text-left border flex items-center gap-2 text-[10.5px] transition-all ${
                      checked
                        ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d] font-bold'
                        : 'bg-[#fffbeb] border-[#d6c7a9] text-[#5c2c16]'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-3.5 h-3.5 text-[#16a34a] flex-shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-[#78350f] flex-shrink-0" />
                    )}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            type="button"
            disabled={!allDone}
            onClick={handleComplete}
            className="w-full pixel-btn-green py-3 text-[11.5px] font-bold disabled:opacity-50"
          >
            {allDone ? 'LAUNCH LAKE CLEANUP PLAN!' : 'COMPLETE ALL 4 CHECKLIST STEPS ABOVE'}
          </button>

          {completed && (
            <div className="p-3 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[11px] font-bold">
              <Sparkles className="w-4 h-4 text-[#16a34a]" />
              <span>Lake Cleanup Planned! Mo&apos;s Crystal Lake & Golden Sweet Corn are flourishing!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
