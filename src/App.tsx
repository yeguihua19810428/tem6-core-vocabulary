import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TitleScreen } from './components/game/TitleScreen';
import { GameHud } from './components/game/GameHud';
import { WorldSelectModal } from './components/game/WorldSelectModal';
import { InventoryModal, type InventoryTab } from './components/game/InventoryModal';
import { NpcShopModal } from './components/game/NpcShopModal';
import { CodexModal } from './components/game/CodexModal';
import { StageClearBanner } from './components/game/StageClearBanner';
import { MapleVocabEngine } from './game/engine';
import { exportSaveJson, importSaveJson, loadSave } from './game/storage';
import type {
  GameSave,
  HudSnapshot,
  InputState,
  JobId,
  NpcModalType,
  PotionId,
} from './game/types';

function GameShell() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MapleVocabEngine | null>(null);
  const pausedByModalRef = useRef<boolean>(false);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [save, setSave] = useState<GameSave>(() => loadSave());
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryInitialTab, setInventoryInitialTab] = useState<InventoryTab>('gear');
  const [npcModal, setNpcModal] = useState<NpcModalType>(null);

  const syncSave = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      setSave({ ...engine.getSaveSnapshot() });
    }
  }, []);

  const anyModalOpen = worldMapOpen || inventoryOpen || npcModal !== null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new MapleVocabEngine(canvas, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenNpc: (modal) => {
        if (!modal) return;
        setWorldMapOpen(false);
        setInventoryOpen(false);
        setNpcModal(modal);
      },
      onOpenWorldMap: () => {
        setInventoryOpen(false);
        setNpcModal(null);
        setWorldMapOpen(true);
      },
    });

    engineRef.current = engine;
    setSave({ ...engine.getSaveSnapshot() });

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hud) return;
    syncSave();
  }, [hud?.saveVersion, syncSave]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !hud) return;
    if (anyModalOpen) {
      if (hud.screen === 'PLAYING') {
        pausedByModalRef.current = true;
        engine.setPaused(true);
      }
    } else if (pausedByModalRef.current) {
      pausedByModalRef.current = false;
      if (hud.screen === 'PAUSED') {
        engine.setPaused(false);
      }
    }
  }, [anyModalOpen, hud?.screen]);

  const closeAllModals = useCallback(() => {
    setWorldMapOpen(false);
    setInventoryOpen(false);
    setNpcModal(null);
  }, []);

  const handleStart = useCallback(
    (job: JobId, playerName: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      closeAllModals();
      engine.startNewOrContinue(job, playerName);
      syncSave();
    },
    [closeAllModals, syncSave],
  );

  const handleToggleAudio = useCallback(
    (key: 'bgm' | 'sfx' | 'autoSpeak') => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.toggleAudio(key);
      syncSave();
    },
    [syncSave],
  );

  const handleEnterTown = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    pausedByModalRef.current = false;
    closeAllModals();
    engine.enterTown();
    syncSave();
  }, [closeAllModals, syncSave]);

  const handleEnterStage = useCallback(
    (stageId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      pausedByModalRef.current = false;
      closeAllModals();
      void engine.enterStage(stageId).then(() => {
        syncSave();
      });
    },
    [closeAllModals, syncSave],
  );

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !hud) return;
    pausedByModalRef.current = false;
    engine.setPaused(hud.screen !== 'PAUSED');
  }, [hud]);

  const handleReturnTitle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    pausedByModalRef.current = false;
    closeAllModals();
    engine.returnToTitle();
    syncSave();
  }, [closeAllModals, syncSave]);

  const handleUsePotion = useCallback(
    (id: PotionId) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.usePotion(id);
      syncSave();
    },
    [syncSave],
  );

  const handleBuyPotion = useCallback(
    (id: PotionId, qty = 1): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.buyPotion(id, qty);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleBuyGear = useCallback(
    (gearId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.buyGear(gearId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleEquipGear = useCallback(
    (gearId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.equipGear(gearId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleSwitchJob = useCallback(
    (jobId: JobId) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.switchJob(jobId);
      syncSave();
    },
    [syncSave],
  );

  const handleAdvanceJob = useCallback((): boolean => {
    const engine = engineRef.current;
    if (!engine) return false;
    const ok = engine.advanceJob();
    syncSave();
    return ok;
  }, [syncSave]);

  const handleSelectOrUnlockPet = useCallback(
    (petId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.selectOrUnlockPet(petId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleUpgradeSkill = useCallback(
    (skillId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.upgradeSkill(skillId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleUpgradePassive = useCallback(
    (passiveId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.upgradePassive(passiveId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleResetSkillPoints = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.resetSkillPoints();
    syncSave();
  }, [syncSave]);

  const handleAnswerChallenge = useCallback(
    (choiceIndex: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.answerChallenge(choiceIndex);
      syncSave();
    },
    [syncSave],
  );

  const handleSpeakWord = useCallback((word?: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (word) {
      engine.speakWord(word);
    } else {
      engine.speakCurrentWord();
    }
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const handleTouchInput = useCallback(
    (key: keyof InputState, pressed: boolean) => {
      engineRef.current?.setTouchInput(key, pressed);
    },
    [],
  );

  const handleHardReset = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    pausedByModalRef.current = false;
    closeAllModals();
    engine.hardResetSave();
    syncSave();
  }, [closeAllModals, syncSave]);

  const handleExportSave = useCallback(() => {
    const current = engineRef.current?.getSaveSnapshot() ?? save;
    const json = exportSaveJson(current);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'star-island-cet6-save.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [save]);

  const handleImportSave = useCallback(
    (jsonText: string): boolean => {
      const imported = importSaveJson(jsonText);
      if (!imported) return false;
      const engine = engineRef.current;
      if (engine) {
        engine.refreshSaveFromExternal();
        syncSave();
      } else {
        setSave({ ...imported });
      }
      return true;
    },
    [syncSave],
  );

  const screen = hud?.screen ?? 'TITLE_MENU';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden select-none bg-slate-950 text-slate-100">
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {screen === 'TITLE_MENU' && (
        <TitleScreen
          save={save}
          onStart={handleStart}
          onToggleAudio={handleToggleAudio}
        />
      )}

      {(screen === 'PLAYING' || screen === 'PAUSED') && hud && (
        <GameHud
          hud={hud}
          save={save}
          onOpenWorldMap={() => {
            setInventoryOpen(false);
            setNpcModal(null);
            setWorldMapOpen(true);
          }}
          onOpenInventory={(initialTab) => {
            setWorldMapOpen(false);
            setNpcModal(null);
            setInventoryInitialTab(initialTab ?? 'gear');
            setInventoryOpen(true);
          }}
          onOpenCodex={() => {
            setWorldMapOpen(false);
            setInventoryOpen(false);
            setNpcModal('codex');
          }}
          onEnterTown={handleEnterTown}
          onTogglePause={handleTogglePause}
          onReturnTitle={handleReturnTitle}
          onToggleAudio={handleToggleAudio}
          onUsePotion={handleUsePotion}
          onAnswerChallenge={handleAnswerChallenge}
          onSpeakWord={handleSpeakWord}
          onInteract={handleInteract}
          onTouchInput={handleTouchInput}
          onHardReset={handleHardReset}
          onExportSave={handleExportSave}
        />
      )}

      {(screen === 'STAGE_CLEAR' || screen === 'GAME_OVER') && hud?.summary && (
        <StageClearBanner
          summary={hud.summary}
          onNextStage={(stageId) => handleEnterStage(stageId)}
          onRetry={() => { if (hud?.summary) handleEnterStage(hud.summary.stageId); }}
          onOpenWorldMap={() => {
            setInventoryOpen(false);
            setNpcModal(null);
            setWorldMapOpen(true);
          }}
          onEnterTown={handleEnterTown}
          onOpenMentor={() => {
            setWorldMapOpen(false);
            setInventoryOpen(false);
            setNpcModal('mentor');
          }}
          onSpeakWord={(word) => handleSpeakWord(word)}
        />
      )}

      {worldMapOpen && (
        <WorldSelectModal
          save={save}
          currentMapId={hud?.mapId ?? save.lastMapId}
          onClose={() => setWorldMapOpen(false)}
          onEnterTown={handleEnterTown}
          onEnterStage={handleEnterStage}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          save={save}
          initialTab={inventoryInitialTab}
          onClose={() => setInventoryOpen(false)}
          onEquipGear={handleEquipGear}
          onSwitchJob={handleSwitchJob}
          onAdvanceJob={handleAdvanceJob}
          onSelectOrUnlockPet={handleSelectOrUnlockPet}
          onUpgradeSkill={handleUpgradeSkill}
          onUpgradePassive={handleUpgradePassive}
          onResetSkillPoints={handleResetSkillPoints}
          onImportSave={handleImportSave}
          onExportSave={handleExportSave}
        />
      )}

      {(npcModal === 'shop' || npcModal === 'mentor') && (
        <NpcShopModal
          mode={npcModal}
          save={save}
          onClose={() => setNpcModal(null)}
          onBuyPotion={handleBuyPotion}
          onBuyGear={handleBuyGear}
          onEquipGear={handleEquipGear}
          onSwitchJob={handleSwitchJob}
          onAdvanceJob={handleAdvanceJob}
          onSelectOrUnlockPet={handleSelectOrUnlockPet}
        />
      )}

      {npcModal === 'codex' && (
        <CodexModal
          save={save}
          onClose={() => setNpcModal(null)}
          onSpeakWord={(word) => handleSpeakWord(word)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameShell />
    </ErrorBoundary>
  );
}
