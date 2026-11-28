import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FlaskConical,
  Layers,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  HOTSPOTS,
  HotspotItem,
  MODEL_REFERENCE_IMAGES,
  SPREAD_INFO,
  SpreadIndex,
} from '../data/scienceBookData';

interface BookHUDProps {
  ready: boolean;
  spread: SpreadIndex;
  activeHotspot: HotspotItem | null;
  hoveredHotspot: HotspotItem | null;
  dissectValue: number;
  selectedPartId: string | null;
  muted: boolean;
  onSpreadChange: (spread: SpreadIndex) => void;
  onSelectHotspotFromList: (hotspot: HotspotItem) => void;
  onCloseModel: () => void;
  onDissectChange: (value: number) => void;
  onSelectPart: (partId: string | null) => void;
  onToggleMute: () => void;
  onResetCamera: () => void;
}

export const BookHUD: React.FC<BookHUDProps> = ({
  ready,
  spread,
  activeHotspot,
  hoveredHotspot,
  dissectValue,
  selectedPartId,
  muted,
  onSpreadChange,
  onSelectHotspotFromList,
  onCloseModel,
  onDissectChange,
  onSelectPart,
  onToggleMute,
  onResetCamera,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [cardMinimized, setCardMinimized] = useState(false);
  const [plateZoomOpen, setPlateZoomOpen] = useState(false);
  const [plateFailed, setPlateFailed] = useState(false);

  useEffect(() => {
    setPlateFailed(false);
    setPlateZoomOpen(false);
  }, [activeHotspot?.id]);

  const selectedPart =
    activeHotspot?.parts.find((p) => p.id === selectedPartId) ?? null;

  const spreadMeta = SPREAD_INFO[spread];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between select-none">
      {/* Top Bar */}
      <header className="pointer-events-auto flex items-center justify-between gap-6 border-b border-slate-800/80 bg-slate-950/90 px-5 py-3">
        <div className="flex items-center gap-4 overflow-hidden">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <BookOpen className="h-5 w-5 text-teal-400" />
            <h1 className="font-display text-base font-bold tracking-tight text-slate-100 sm:text-lg">
              أطلس العلوم ثلاثي الأبعاد
            </h1>
          </div>
          <div className="hidden items-center gap-2 text-xs text-slate-400 md:flex truncate">
            <span>{spreadMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{spreadMeta.pagesLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-teal-400/90">20 موضعاً تفاعلياً</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetCamera}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            title="إعادة ضبط زاوية الكاميرا"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
            <span>إعادة الكاميرا</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'تفعيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-teal-400" />
            )}
            <span className="hidden sm:inline">{muted ? 'صامت' : 'الصوت'}</span>
          </button>
        </div>
      </header>

      {/* Loading Screen Overlay until textures compile */}
      {!ready && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-center bg-slate-950 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-teal-400" />
          <p className="mt-4 font-display text-base font-semibold text-slate-200">
            جاري تجهيز صفحات الكتاب والمجسمات ثلاثية الأبعاد...
          </p>
        </div>
      )}

      {/* Active 3D Scientific Model Inspection & Dissection Card */}
      {activeHotspot && (
        <aside
          className="pointer-events-auto fixed top-16 right-4 z-20 flex max-h-[calc(100vh-148px)] w-[350px] max-w-[calc(100vw-2rem)] flex-col rounded-xl border border-slate-700/80 bg-slate-950/95 shadow-2xl"
        >
          {/* Card Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="tabular-nums font-medium text-teal-400">
                  نموذج {activeHotspot.index} / 20
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">صفحة {activeHotspot.page}</span>
                <span aria-hidden="true">·</span>
                <span>{activeHotspot.category}</span>
              </div>
              <h2 className="mt-1 font-display text-base font-bold leading-snug text-white">
                {activeHotspot.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">{activeHotspot.subtitle}</p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setCardMinimized((v) => !v)}
                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
                title={cardMinimized ? 'توسيع البطاقة' : 'طي البطاقة'}
              >
                {cardMinimized ? <ChevronDown className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={onCloseModel}
                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-950/70 hover:text-rose-300 cursor-pointer"
                title="إغلاق العرض ثلاثي الأبعاد"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!cardMinimized && (
            <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-sm">
              {/* Photorealistic Medical-Atlas Organ Visual */}
              <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                {!plateFailed ? (
                  <div className="group relative aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={MODEL_REFERENCE_IMAGES[activeHotspot.modelType]}
                      alt={`صورة تشريحية واقعية: ${activeHotspot.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => setPlateFailed(true)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />
                    <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-200">
                        صورة تشريحية واقعية مرجعية
                      </span>
                      <button
                        type="button"
                        onClick={() => setPlateZoomOpen(true)}
                        className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-950/90 px-2 py-1 text-[11px] font-medium text-teal-300 transition-colors hover:bg-slate-800 cursor-pointer"
                        title="تكبير الصورة التشريحية"
                      >
                        <Maximize2 className="h-3 w-3" />
                        <span>تكبير</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 p-4 text-center">
                    <FlaskConical className="h-7 w-7 text-teal-400/80" />
                    <span className="mt-2 text-xs font-medium text-slate-300">{activeHotspot.title}</span>
                  </div>
                )}
              </div>

              {/* Concise Summary */}
              <p className="leading-relaxed text-slate-200">{activeHotspot.summary}</p>

              {/* Extracted Chemical Equation */}
              <div className="rounded-lg border border-teal-800/60 bg-slate-900 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-400">
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>{activeHotspot.equationLabel}</span>
                </div>
                <div className="font-chem mt-1.5 overflow-x-auto text-center text-xs font-medium tracking-wide text-amber-300">
                  {activeHotspot.equation}
                </div>
              </div>

              {/* Dissection / Explode Controls */}
              <div className="space-y-2.5 border-t border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Layers className="h-3.5 w-3.5 text-sky-400" />
                    <span>تفكيك المجسم (تشريح ثلاثي الأبعاد)</span>
                  </div>
                  <span className="tabular-nums text-xs font-semibold text-sky-400">
                    {Math.round(dissectValue * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(dissectValue * 100)}
                    onChange={(e) => onDissectChange(Number(e.target.value) / 100)}
                    aria-label="نسبة تفكيك أجزاء المجسم"
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-800 accent-teal-400"
                  />
                  <button
                    type="button"
                    onClick={() => onDissectChange(dissectValue > 0.5 ? 0 : 1)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {dissectValue > 0.5 ? 'تجميع' : 'تفكيك'}
                  </button>
                </div>
              </div>

              {/* Interactive Dissectible Parts */}
              <div className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-xs font-semibold text-slate-300">
                  الأجزاء التشريحية (اضغط لعزل الجزء):
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {activeHotspot.parts.map((part) => {
                    const isSelected = selectedPartId === part.id;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => onSelectPart(isSelected ? null : part.id)}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-right text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-teal-500/80 bg-teal-950/60 text-white'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: part.color }}
                          />
                          <span className="truncate font-medium">{part.name}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {isSelected ? 'مُحدّد' : 'تحديد'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedPart && (
                  <div className="rounded-lg border border-sky-800/60 bg-sky-950/40 px-3 py-2 text-xs leading-relaxed text-sky-100">
                    <span className="font-bold text-sky-300">{selectedPart.name}: </span>
                    {selectedPart.role}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Fullscreen Lightbox Modal for Photorealistic Organ Plate */}
      {activeHotspot && plateZoomOpen && !plateFailed && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-6"
          onClick={() => setPlateZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div>
                <h3 className="font-display text-base font-bold text-white">{activeHotspot.title}</h3>
                <p className="text-xs text-slate-400">{activeHotspot.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setPlateZoomOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="إغلاق التكبير"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative aspect-[4/3] w-full bg-slate-900">
              <img
                src={MODEL_REFERENCE_IMAGES[activeHotspot.modelType]}
                alt={`عرض مكبر: ${activeHotspot.title}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Dock & Hover Tooltip */}
      <div className="pointer-events-none flex flex-col items-center pb-4 px-4">
        {hoveredHotspot && (
          <div className="mb-2.5 rounded-lg border border-teal-500/50 bg-slate-950/95 px-3.5 py-1.5 text-xs font-medium text-teal-200 shadow-lg">
            اضغط على الرسم ({hoveredHotspot.index}) لعرض المجسم ثلاثي الأبعاد: {hoveredHotspot.title}
          </div>
        )}

        {/* 20-Model Quick Catalog Popover */}
        {catalogOpen && !dockCollapsed && (
          <div className="pointer-events-auto mb-2.5 w-full max-w-[820px] rounded-xl border border-slate-700/80 bg-slate-950/95 p-3.5 shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-display text-sm font-bold text-white">
                فهرس الرسوم التفاعلية الكامل (20 موضعاً عبر الصفحات الخمس)
              </span>
              <button
                type="button"
                onClick={() => setCatalogOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="thin-scroll grid max-h-[260px] grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2 md:grid-cols-3">
              {HOTSPOTS.map((hs) => {
                const isCurrent = activeHotspot?.id === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => {
                      onSelectHotspotFromList(hs);
                      setCatalogOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-right text-xs transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-teal-400 bg-teal-950/70 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80'
                    }`}
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold text-slate-950 tabular-nums"
                      style={{ backgroundColor: hs.accentColor }}
                    >
                      {hs.index}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{hs.title}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">صفحة {hs.page}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Collapsible Bottom Dock */}
        <div className="pointer-events-auto flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-700/80 bg-slate-950/95 px-3 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>إظهار أدوات الكتاب</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>إخفاء الشريط</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/95 px-3.5 py-2.5 shadow-2xl">
              {/* RTL Page Flip Controls */}
              <button
                type="button"
                disabled={spread === 0}
                onClick={() => onSpreadChange(Math.max(0, spread - 1) as SpreadIndex)}
                className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
                <span>السابق</span>
              </button>

              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
                {([0, 1, 2] as SpreadIndex[]).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSpreadChange(idx)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      spread === idx
                        ? 'bg-teal-500 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {SPREAD_INFO[idx].label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={spread === 2}
                onClick={() => onSpreadChange(Math.min(2, spread + 1) as SpreadIndex)}
                className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>التالي</span>
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="hidden h-5 w-px bg-slate-800 sm:block" />

              <button
                type="button"
                onClick={() => setCatalogOpen((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  catalogOpen
                    ? 'border-teal-500 bg-teal-950 text-teal-200'
                    : 'border-slate-700/80 bg-slate-900 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <List className="h-3.5 w-3.5 text-teal-400" />
                <span>فهرس النماذج (20)</span>
              </button>

              <span className="hidden text-[11px] text-slate-400 lg:inline whitespace-nowrap">
                اسحب للتدوير 360° · عجلة الفأرة للتقريب
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
