import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TitleScreen } from './components/game/TitleScreen';
import { GameHud } from './components/game/GameHud';
import { WorldSelectModal } from './components/game/WorldSelectModal';
import { InventoryModal, type InventoryTab } from './components/game/InventoryModal';
import { NpcShopModal } from './components/game/NpcShopModal';
import { CodexModal } from './components/game/CodexModal';
import { ProgressionModal } from './components/game/ProgressionModal';
import { StageClearBanner } from './components/game/StageClearBanner';
import { MapleVocabEngine } from './game/engine';
import { exportSaveJson, importSaveJson, loadSave } from './game/storage';
import type {
  GameSave,
  HudSnapshot,
  InputState,
  JobId,
  NpcModalType,
  PlayerTitleId,
  PotionId,
  TrailSkinId,
} from './game/types';

function GameShell() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MapleVocabEngine | null>(null);
  const pausedByModalRef = useRef<boolean>(false);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [renderMode, setRenderMode] = useState<'3d' | '2d'>('3d');
  const [save, setSave] = useState<GameSave>(() => loadSave());
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryInitialTab, setInventoryInitialTab] = useState<InventoryTab>('gear');
  const [progressionOpen, setProgressionOpen] = useState(false);
  const [npcModal, setNpcModal] = useState<NpcModalType>(null);
  const [codexInitialTab, setCodexInitialTab] = useState<'codex' | 'mistakes' | 'sprint'>('codex');

  const syncSave = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      setSave({ ...engine.getSaveSnapshot() });
    }
  }, []);

  const anyModalOpen = worldMapOpen || inventoryOpen || progressionOpen || npcModal !== null;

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
        setProgressionOpen(false);
        setCodexInitialTab('codex');
        setNpcModal(modal);
      },
      onOpenWorldMap: () => {
        setInventoryOpen(false);
        setProgressionOpen(false);
        setNpcModal(null);
        setWorldMapOpen(true);
      },
    });

    engineRef.current = engine;
    if (threeMountRef.current) {
      engine.attach3DContainer(threeMountRef.current);
    }
    setRenderMode(engine.getRenderMode());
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
    setProgressionOpen(false);
    setNpcModal(null);
  }, []);

  const handleStart = useCallback(
    (job: JobId, playerName: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      pausedByModalRef.current = false;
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

  const handleEnterJumpQuest = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    pausedByModalRef.current = false;
    closeAllModals();
    engine.enterJumpQuest();
    syncSave();
  }, [closeAllModals, syncSave]);

  const handleEnterTower = useCallback(
    (floor: number, riskMode = false) => {
      const engine = engineRef.current;
      if (!engine) return;
      pausedByModalRef.current = false;
      closeAllModals();
      void engine.enterTower(floor, riskMode).then(() => syncSave());
    },
    [closeAllModals, syncSave],
  );

  const handleEnterDailyRun = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    pausedByModalRef.current = false;
    closeAllModals();
    void engine.enterDailyRun().then(() => syncSave());
  }, [closeAllModals, syncSave]);

  const handleBuyOrEquipTrail = useCallback(
    (id: TrailSkinId) => {
      const engine = engineRef.current;
      if (!engine) return { ok: false, message: '引擎未就绪' };
      const res = engine.buyOrEquipTrail(id);
      syncSave();
      return res;
    },
    [syncSave],
  );

  const handleSelectTitle = useCallback(
    (id: PlayerTitleId) => {
      const engine = engineRef.current;
      if (!engine) return { ok: false, message: '引擎未就绪' };
      const res = engine.selectTitle(id);
      syncSave();
      return res;
    },
    [syncSave],
  );

  const handleEnhanceGear = useCallback(
    (gearId: string) => {
      const engine = engineRef.current;
      if (!engine) return { ok: false, success: false, message: '引擎未就绪', newStar: 0 };
      const res = engine.enhanceGear(gearId);
      syncSave();
      return res;
    },
    [syncSave],
  );

  const handleReforgeGear = useCallback(
    (gearId: string) => {
      const engine = engineRef.current;
      if (!engine) return { ok: false, label: '引擎未就绪' };
      const res = engine.reforgeGear(gearId);
      syncSave();
      return res;
    },
    [syncSave],
  );

  const handleBuyMaterial = useCallback(
    (kind: 'scroll' | 'stone', qty = 1): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.buyMaterial(kind, qty);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleEquipBossRelic = useCallback(
    (relicId: string | null): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.equipBossRelic(relicId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleEvolvePet = useCallback(
    (petId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.evolvePet(petId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleTriggerPetSkill = useCallback(() => {
    engineRef.current?.triggerPetSkill();
  }, []);

  const handleClaimDailyQuest = useCallback(
    (questId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.claimDailyQuest(questId);
      syncSave();
      return ok;
    },
    [syncSave],
  );

  const handleClaimAchievement = useCallback(
    (achId: string): boolean => {
      const engine = engineRef.current;
      if (!engine) return false;
      const ok = engine.claimAchievement(achId);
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

  const handlePickRunBuff = useCallback((idx: number) => {
    engineRef.current?.pickRunBuff(idx);
    syncSave();
  }, [syncSave]);

  const handleResolveGamble = useCallback((idx: number) => {
    engineRef.current?.resolveChestGamble(idx);
    syncSave();
  }, [syncSave]);

  const handleSkipGamble = useCallback(() => {
    engineRef.current?.skipChestGamble();
    syncSave();
  }, [syncSave]);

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
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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

  const handleToggleRenderMode = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = engine.getRenderMode() === '3d' ? '2d' : '3d';
    const actual = engine.setRenderMode(next);
    setRenderMode(actual);
  }, []);

  const screen = hud?.screen ?? 'TITLE_MENU';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden select-none bg-slate-950 text-slate-100">
      <div ref={threeMountRef} className="pointer-events-none absolute inset-0" />
      <canvas ref={canvasRef} className="relative z-[1] block h-full w-full touch-none" />

      {screen === 'TITLE_MENU' && (
        <TitleScreen
          save={save}
          onStart={handleStart}
          onOpenSprint={() => {
            setCodexInitialTab('sprint');
            setNpcModal('codex');
          }}
          onEnterDailyRun={handleEnterDailyRun}
          onToggleAudio={handleToggleAudio}
        />
      )}

      {(screen === 'PLAYING' || screen === 'PAUSED') && hud && (
        <GameHud
          hud={hud}
          save={save}
          onOpenWorldMap={() => {
            setInventoryOpen(false);
            setProgressionOpen(false);
            setNpcModal(null);
            setWorldMapOpen(true);
          }}
          onOpenInventory={(initialTab) => {
            setWorldMapOpen(false);
            setProgressionOpen(false);
            setNpcModal(null);
            setInventoryInitialTab(initialTab ?? 'gear');
            setInventoryOpen(true);
          }}
          onOpenProgression={() => {
            setWorldMapOpen(false);
            setInventoryOpen(false);
            setNpcModal(null);
            setProgressionOpen(true);
          }}
          onOpenCodex={() => {
            setWorldMapOpen(false);
            setInventoryOpen(false);
            setProgressionOpen(false);
            setCodexInitialTab('codex');
            setNpcModal('codex');
          }}
          onEnterTown={handleEnterTown}
          onTogglePause={handleTogglePause}
          onReturnTitle={handleReturnTitle}
          onToggleAudio={handleToggleAudio}
          onUsePotion={handleUsePotion}
          onAnswerChallenge={handleAnswerChallenge}
          onPickRunBuff={handlePickRunBuff}
          onResolveGamble={handleResolveGamble}
          onSkipGamble={handleSkipGamble}
          onSpeakWord={handleSpeakWord}
          onInteract={handleInteract}
          onTriggerPetSkill={handleTriggerPetSkill}
          onTouchInput={handleTouchInput}
          onHardReset={handleHardReset}
          onExportSave={handleExportSave}
          renderMode={renderMode}
          onToggleRenderMode={handleToggleRenderMode}
        />
      )}

      {(screen === 'STAGE_CLEAR' || screen === 'GAME_OVER') && hud?.summary && (
        <StageClearBanner
          summary={hud.summary}
          save={save}
          jobId={save.job}
          onNextStage={(stageId) => handleEnterStage(stageId)}
          onEnterTower={handleEnterTower}
          onRetry={() => {
            const sum = hud?.summary;
            if (!sum) return;
            if (sum.isTowerFloor && sum.towerFloor) handleEnterTower(sum.towerFloor);
            else if (sum.stageId === 'jump-quest') handleEnterJumpQuest();
            else handleEnterStage(sum.stageId);
          }}
          onOpenWorldMap={() => {
            setInventoryOpen(false);
            setProgressionOpen(false);
            setNpcModal(null);
            setWorldMapOpen(true);
          }}
          onEnterTown={handleEnterTown}
          onOpenMentor={() => {
            setWorldMapOpen(false);
            setInventoryOpen(false);
            setProgressionOpen(false);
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
          onEnterTower={handleEnterTower}
          onEnterJumpQuest={handleEnterJumpQuest}
          onEnterDailyRun={handleEnterDailyRun}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          save={save}
          initialTab={inventoryInitialTab}
          onClose={() => setInventoryOpen(false)}
          onEquipGear={handleEquipGear}
          onEnhanceGear={handleEnhanceGear}
          onReforgeGear={handleReforgeGear}
          onEquipBossRelic={handleEquipBossRelic}
          onSwitchJob={handleSwitchJob}
          onAdvanceJob={handleAdvanceJob}
          onSelectOrUnlockPet={handleSelectOrUnlockPet}
          onEvolvePet={handleEvolvePet}
          onUpgradeSkill={handleUpgradeSkill}
          onUpgradePassive={handleUpgradePassive}
          onResetSkillPoints={handleResetSkillPoints}
          onBuyOrEquipTrail={handleBuyOrEquipTrail}
          onSelectTitle={handleSelectTitle}
          onImportSave={handleImportSave}
          onExportSave={handleExportSave}
        />
      )}

      {progressionOpen && (
        <ProgressionModal
          save={save}
          onClose={() => setProgressionOpen(false)}
          onClaimDailyQuest={handleClaimDailyQuest}
          onClaimAchievement={handleClaimAchievement}
        />
      )}

      {(npcModal === 'shop' || npcModal === 'mentor') && (
        <NpcShopModal
          mode={npcModal}
          save={save}
          onClose={() => setNpcModal(null)}
          onBuyPotion={handleBuyPotion}
          onBuyGear={handleBuyGear}
          onBuyMaterial={handleBuyMaterial}
          onEquipGear={handleEquipGear}
          onSwitchJob={handleSwitchJob}
          onAdvanceJob={handleAdvanceJob}
          onSelectOrUnlockPet={handleSelectOrUnlockPet}
          onEvolvePet={handleEvolvePet}
        />
      )}

      {npcModal === 'codex' && (
        <CodexModal
          save={save}
          initialTab={codexInitialTab}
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
