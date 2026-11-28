import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEffects';
import { BookHUD } from './components/BookHUD';
import { HotspotItem, SpreadIndex } from './data/scienceBookData';
import { BookSceneEngine } from './three/BookSceneEngine';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BookSceneEngine | null>(null);

  const [ready, setReady] = useState(false);
  const [spread, setSpread] = useState<SpreadIndex>(0);
  const [activeHotspot, setActiveHotspot] = useState<HotspotItem | null>(null);
  const [hoveredHotspot, setHoveredHotspot] = useState<HotspotItem | null>(null);
  const [dissectValue, setDissectValue] = useState(0);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new BookSceneEngine(mount, {
      onReady: () => setReady(true),
      onHotspotHover: (hs) => setHoveredHotspot(hs),
      onHotspotSelect: (hs) => {
        soundEngine.playBeamAppear();
        setActiveHotspot(hs);
        setDissectValue(0);
        setSelectedPartId(null);
      },
      onPartSelect: (partId) => {
        if (partId) {
          soundEngine.playPartSelect(1);
        }
        setSelectedPartId(partId);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSpreadChange = useCallback(
    (nextSpread: SpreadIndex) => {
      if (nextSpread === spread) return;
      const isHardcoverTurn = spread === 0 || nextSpread === 0;
      soundEngine.playPageFlip(isHardcoverTurn);
      setSpread(nextSpread);
      engineRef.current?.setSpread(nextSpread);
      if (activeHotspot && activeHotspot.spread !== nextSpread) {
        setActiveHotspot(null);
        setDissectValue(0);
        setSelectedPartId(null);
      }
    },
    [spread, activeHotspot],
  );

  const handleSelectHotspotFromList = useCallback(
    (hs: HotspotItem) => {
      if (hs.spread !== spread) {
        soundEngine.playPageFlip(hs.spread === 0 || spread === 0);
        setSpread(hs.spread);
      }
      soundEngine.playBeamAppear();
      setActiveHotspot(hs);
      setDissectValue(0);
      setSelectedPartId(null);
      engineRef.current?.focusHotspotById(hs.id);
    },
    [spread],
  );

  const handleCloseModel = useCallback(() => {
    engineRef.current?.clearActiveModel();
    setActiveHotspot(null);
    setDissectValue(0);
    setSelectedPartId(null);
  }, []);

  const handleDissectChange = useCallback((val: number) => {
    setDissectValue(val);
    engineRef.current?.setDissectFactor(val);
  }, []);

  const handleSelectPart = useCallback((partId: string | null) => {
    if (partId) {
      soundEngine.playPartSelect(0.5);
    }
    setSelectedPartId(partId);
    engineRef.current?.setSelectedPart(partId);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetCamera();
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0d131c]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="h-full w-full" />

      {/* Semantic Arabic RTL HUD Overlay */}
      <BookHUD
        ready={ready}
        spread={spread}
        activeHotspot={activeHotspot}
        hoveredHotspot={hoveredHotspot}
        dissectValue={dissectValue}
        selectedPartId={selectedPartId}
        muted={muted}
        onSpreadChange={handleSpreadChange}
        onSelectHotspotFromList={handleSelectHotspotFromList}
        onCloseModel={handleCloseModel}
        onDissectChange={handleDissectChange}
        onSelectPart={handleSelectPart}
        onToggleMute={handleToggleMute}
        onResetCamera={handleResetCamera}
      />
    </main>
  );
}
