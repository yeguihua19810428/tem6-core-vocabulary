import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CodexModal } from './components/game/CodexModal';
import { TdGameHud } from './components/td/TdGameHud';
import { TdSectorSelect } from './components/td/TdSectorSelect';
import { TdTitleScreen } from './components/td/TdTitleScreen';
import { RiftTdEngine } from './game/td/engine';
import { loadTdSave } from './game/td/storage';
import {
  tdSaveToCodexSave,
  type OperatorId,
  type TdHudSnapshot,
  type TdSave,
  type TechUpgradeDef,
} from './game/td/types';
import type { VocabItem } from './types';

function RiftProtocolShell() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RiftTdEngine | null>(null);
  const pausedByModalRef = useRef(false);

  const [hud, setHud] = useState<TdHudSnapshot | null>(null);
  const [save, setSave] = useState<TdSave>(() => loadTdSave());
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [sectorModalTab, setSectorModalTab] = useState<'sectors' | 'tech'>('sectors');
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexTab, setCodexTab] = useState<'codex' | 'mistakes' | 'sprint'>('codex');

  const syncSave = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      setSave({ ...engine.getSaveSnapshot() });
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RiftTdEngine(canvas, (snapshot) => {
      setHud(snapshot);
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

  const anyModalOpen = sectorModalOpen || codexOpen;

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

  const codexSave = useMemo(() => tdSaveToCodexSave(save), [save]);

  const handleStartDeploy = useCallback(
    (opId?: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      pausedByModalRef.current = false;
      setSectorModalOpen(false);
      setCodexOpen(false);
      void engine.startOperation(opId).then(() => syncSave());
    },
    [syncSave],
  );

  const handleOpenSectors = useCallback((tab: 'sectors' | 'tech' = 'sectors') => {
    setCodexOpen(false);
    setSectorModalTab(tab);
    setSectorModalOpen(true);
  }, []);

  const handleOpenCodex = useCallback((tab: 'codex' | 'mistakes' | 'sprint' = 'codex') => {
    setSectorModalOpen(false);
    setCodexTab(tab);
    setCodexOpen(true);
  }, []);

  const handleToggleAudio = useCallback(
    (key: 'bgm' | 'sfx' | 'autoSpeak') => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.toggleAudio(key);
      syncSave();
    },
    [syncSave],
  );

  const handleUpgradeTech = useCallback(
    (id: TechUpgradeDef['id']) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.upgradeTech(id);
      syncSave();
    },
    [syncSave],
  );

  const handleSelectCard = useCallback((id: OperatorId | null) => {
    engineRef.current?.selectOperatorCard(id);
  }, []);

  const handleDeselect = useCallback(() => {
    engineRef.current?.deselectAll();
  }, []);

  const handleToggleSpeed = useCallback(() => {
    engineRef.current?.toggleSpeed();
  }, []);

  const handleSetPaused = useCallback((paused: boolean) => {
    pausedByModalRef.current = false;
    engineRef.current?.setPaused(paused);
  }, []);

  const handleCallNextWaveEarly = useCallback(() => {
    engineRef.current?.callNextWaveEarly();
  }, []);

  const handleTriggerCipher = useCallback(() => {
    engineRef.current?.triggerCipherManual();
  }, []);

  const handleAnswerCipher = useCallback(
    (choiceIndex: number) => {
      engineRef.current?.answerCipher(choiceIndex);
      syncSave();
    },
    [syncSave],
  );

  const handleSpeakWord = useCallback((word?: string) => {
    engineRef.current?.speakWord(word);
  }, []);

  const handleBookmarkWord = useCallback(
    (vocabId: string) => {
      engineRef.current?.bookmarkWordAsMistake(vocabId);
      syncSave();
    },
    [syncSave],
  );

  const handleBookmarkVocabItem = useCallback(
    (item: VocabItem, unitLabel?: string) => {
      engineRef.current?.bookmarkVocabItem(item, unitLabel);
      syncSave();
    },
    [syncSave],
  );

  const handleToggleMistakeMastered = useCallback(
    (vocabId: string) => {
      engineRef.current?.toggleMistakeMastered(vocabId);
      syncSave();
    },
    [syncSave],
  );

  const handleRemoveMistake = useCallback(
    (vocabId: string) => {
      engineRef.current?.removeMistake(vocabId);
      syncSave();
    },
    [syncSave],
  );

  const handleClearMasteredMistakes = useCallback(() => {
    engineRef.current?.clearMasteredMistakes();
    syncSave();
  }, [syncSave]);

  const handleRevealCipherWord = useCallback(() => {
    engineRef.current?.revealCipherWord();
  }, []);

  const handleDismissOnboarding = useCallback(() => {
    engineRef.current?.dismissOnboarding();
    syncSave();
  }, [syncSave]);

  const handleUpgradeOp = useCallback(() => {
    engineRef.current?.upgradeSelectedOperator();
  }, []);

  const handleRetreatOp = useCallback(() => {
    engineRef.current?.retreatSelectedOperator();
  }, []);

  const handleTriggerOpSkill = useCallback(() => {
    engineRef.current?.triggerSelectedOperatorSkill();
  }, []);

  const handleToggleContinuousDeploy = useCallback(() => {
    engineRef.current?.toggleContinuousDeploy();
  }, []);

  const handleCycleOpPriority = useCallback(() => {
    engineRef.current?.cycleSelectedOperatorPriority();
  }, []);

  const handleTriggerQuickSkill = useCallback((uid: number) => {
    engineRef.current?.triggerOperatorSkillByUid(uid);
  }, []);

  const handleRetryFinalWave = useCallback(() => {
    engineRef.current?.retryFinalWave();
  }, []);

  const handleReturnToTitle = useCallback(() => {
    pausedByModalRef.current = false;
    setSectorModalOpen(false);
    setCodexOpen(false);
    engineRef.current?.returnToTitle();
    syncSave();
  }, [syncSave]);

  const handleHardReset = useCallback(() => {
    pausedByModalRef.current = false;
    setSectorModalOpen(false);
    setCodexOpen(false);
    engineRef.current?.hardReset();
    syncSave();
  }, [syncSave]);

  const screen = hud?.screen ?? 'TITLE';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#060911] text-slate-100 select-none">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none" />

      {screen === 'TITLE' && (
        <div className="absolute inset-0 z-30">
          <TdTitleScreen
            save={save}
            onStartDeploy={() => handleStartDeploy(save.lastOpId)}
            onOpenSectors={() => handleOpenSectors('sectors')}
            onOpenCodex={handleOpenCodex}
            onToggleAudio={handleToggleAudio}
          />
        </div>
      )}

      {screen !== 'TITLE' && hud && (
        <TdGameHud
          hud={hud}
          save={save}
          onSelectCard={handleSelectCard}
          onDeselect={handleDeselect}
          onToggleSpeed={handleToggleSpeed}
          onToggleContinuousDeploy={handleToggleContinuousDeploy}
          onSetPaused={handleSetPaused}
          onCallNextWaveEarly={handleCallNextWaveEarly}
          onTriggerCipher={handleTriggerCipher}
          onAnswerCipher={handleAnswerCipher}
          onSpeakWord={handleSpeakWord}
          onBookmarkWord={handleBookmarkWord}
          onRevealCipherWord={handleRevealCipherWord}
          onDismissOnboarding={handleDismissOnboarding}
          onUpgradeOp={handleUpgradeOp}
          onRetreatOp={handleRetreatOp}
          onTriggerOpSkill={handleTriggerOpSkill}
          onCycleOpPriority={handleCycleOpPriority}
          onTriggerQuickSkill={handleTriggerQuickSkill}
          onRetryFinalWave={handleRetryFinalWave}
          onOpenSectors={handleOpenSectors}
          onOpenCodex={handleOpenCodex}
          onToggleAudio={handleToggleAudio}
          onRestartOp={() => handleStartDeploy(hud.opId)}
          onStartNextOp={(opId) => handleStartDeploy(opId)}
          onReturnToTitle={handleReturnToTitle}
          onHardReset={handleHardReset}
        />
      )}

      {sectorModalOpen && (
        <TdSectorSelect
          save={save}
          activeOpId={hud?.opId ?? save.lastOpId}
          initialTab={sectorModalTab}
          onClose={() => setSectorModalOpen(false)}
          onDeploy={(opId) => handleStartDeploy(opId)}
          onUpgradeTech={handleUpgradeTech}
        />
      )}

      {codexOpen && (
        <CodexModal
          save={codexSave}
          initialTab={codexTab}
          onClose={() => setCodexOpen(false)}
          onSpeakWord={(word) => handleSpeakWord(word)}
          onBookmarkWord={handleBookmarkVocabItem}
          onToggleMistakeMastered={handleToggleMistakeMastered}
          onRemoveMistake={handleRemoveMistake}
          onClearMasteredMistakes={handleClearMasteredMistakes}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RiftProtocolShell />
    </ErrorBoundary>
  );
}
