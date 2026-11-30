import React, { useState, useRef, useEffect } from 'react';
import { Room } from '../types';
import {
  X,
  RotateCcw,
  Check,
  Move,
  Info,
  MapPin,
  Image as ImageIcon,
} from 'lucide-react';
import { sampleFloorPlanHannams } from '../data/projects';
import { resolveImageUrl, resolvePanoramaUrl, isGoogleDriveUrl } from '../utils/googleDrive';

interface FloorPlanEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFloorPlanImage: string;
  rooms: Room[];
  projectTitle: string;
  onSave: (newFloorPlanImage: string, updatedRooms: Room[]) => void;
}

export const FloorPlanEditorModal: React.FC<FloorPlanEditorModalProps> = ({
  isOpen,
  onClose,
  currentFloorPlanImage,
  rooms,
  projectTitle: _projectTitle,
  onSave,
}) => {
  // Floor plan image state
  const [floorPlanImage, setFloorPlanImage] = useState<string>(currentFloorPlanImage);
  const [urlInput, setUrlInput] = useState<string>('');

  // Room coordinates map: roomId -> { x, y }
  const [coordsMap, setCoordsMap] = useState<Record<string, { x: number; y: number }>>({});
  
  // Selected room for click-to-place
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id || '');
  
  // Dragging state
  const [draggingRoomId, setDraggingRoomId] = useState<string | null>(null);
  const [_dragCurrentCoords, setDragCurrentCoords] = useState<{ x: number; y: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize coordinates from rooms prop
  useEffect(() => {
    if (isOpen) {
      setFloorPlanImage(currentFloorPlanImage);
      setUrlInput(currentFloorPlanImage.startsWith('data:') ? '' : currentFloorPlanImage);
      const initialMap: Record<string, { x: number; y: number }> = {};
      rooms.forEach((r) => {
        initialMap[r.id] = {
          x: r.floorPlanCoords?.x ?? 50,
          y: r.floorPlanCoords?.y ?? 50,
        };
      });
      setCoordsMap(initialMap);
      if (rooms.length > 0) {
        setSelectedRoomId(rooms[0].id);
      }
    }
  }, [isOpen, currentFloorPlanImage, rooms]);

  if (!isOpen) return null;

  // Handle URL or Google Drive link input
  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    const resolved = resolveImageUrl(urlInput.trim());
    setFloorPlanImage(resolved);
  };

  // Reset to default architectural sample blueprint
  const handleResetToDefault = () => {
    if (window.confirm('평면도 이미지를 기본 샘플 도면으로 되돌리시겠습니까?')) {
      setFloorPlanImage(sampleFloorPlanHannams);
      setUrlInput('');
    }
  };

  // Helper to calculate percentage coords from pointer or mouse event
  const calculateCoordsFromEvent = (
    e: React.PointerEvent | React.MouseEvent | PointerEvent | MouseEvent
  ) => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;

    const clampedX = Math.round(Math.max(2, Math.min(98, rawX)));
    const clampedY = Math.round(Math.max(2, Math.min(98, rawY)));

    return { x: clampedX, y: clampedY };
  };

  // Pointer Down on a specific pin -> Start dragging
  const handlePinPointerDown = (roomId: string, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setDraggingRoomId(roomId);
    setSelectedRoomId(roomId);

    const coords = calculateCoordsFromEvent(e);
    if (coords) {
      setDragCurrentCoords(coords);
    }
  };

  // Container Pointer Move -> If dragging, update coordinates smoothly
  const handleContainerPointerMove = (e: React.PointerEvent) => {
    if (!draggingRoomId) return;
    e.preventDefault();
    const coords = calculateCoordsFromEvent(e);
    if (coords) {
      setDragCurrentCoords(coords);
      setCoordsMap((prev) => ({
        ...prev,
        [draggingRoomId]: coords,
      }));
    }
  };

  // Container Pointer Up / Window Pointer Up -> Finish dragging
  const handleContainerPointerUp = (e: React.PointerEvent) => {
    if (draggingRoomId) {
      const coords = calculateCoordsFromEvent(e);
      if (coords) {
        setCoordsMap((prev) => ({
          ...prev,
          [draggingRoomId]: coords,
        }));
      }
      setDraggingRoomId(null);
      setDragCurrentCoords(null);
    }
  };

  // Container Click -> Click-to-place selected room pin
  const handleContainerClick = (e: React.MouseEvent) => {
    // Only place if not just ending a drag
    if (draggingRoomId) return;
    if (!selectedRoomId) return;

    const coords = calculateCoordsFromEvent(e);
    if (coords) {
      setCoordsMap((prev) => ({
        ...prev,
        [selectedRoomId]: coords,
      }));
    }
  };

  // Global listener for pointerup to avoid stuck dragging when pointer leaves container
  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (draggingRoomId) {
        setDraggingRoomId(null);
        setDragCurrentCoords(null);
      }
    };
    window.addEventListener('pointerup', handleGlobalPointerUp);
    return () => window.removeEventListener('pointerup', handleGlobalPointerUp);
  }, [draggingRoomId]);

  // Handle Save
  const handleSave = () => {
    const updatedRooms = rooms.map((r) => {
      const coords = coordsMap[r.id] || r.floorPlanCoords || { x: 50, y: 50 };
      return {
        ...r,
        floorPlanCoords: coords,
      };
    });

    onSave(floorPlanImage, updatedRooms);
    onClose();
  };

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 sm:p-5 animate-fadeIn">
      <div className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* 1. Modal Header */}
        <div className="px-5 py-3.5 border-b border-[#EAEAEA] flex items-center justify-between bg-[#FAFAFA]">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-bold text-xs">
              <Move className="w-4 h-4 text-[#C9A982]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#111111]">
                평면도 및 뷰 번호표 위치 설정
              </h3>
              <p className="text-[11px] text-[#666666]">
                도면 이미지 URL을 등록하고, 뷰셀렉터 번호표를 마우스로 드래그하여 평면도 상 원하는 위치에 배치하세요.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#666666] hover:text-[#111111] hover:bg-[#EEEEEE] transition-colors"
            title="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Top Blueprint Upload & Settings Bar */}
        <div className="p-3.5 sm:p-4 bg-[#F8F7F4] border-b border-[#EAEAEA] space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#111111] flex items-center space-x-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#9E7B5C]" />
              <span>평면도 이미지 등록 (구글 드라이브 / 웹 URL)</span>
            </span>

            <button
              type="button"
              onClick={handleResetToDefault}
              className="inline-flex items-center space-x-1 text-[11px] text-[#666666] hover:text-[#111111] transition-colors self-start sm:self-auto"
              title="기본 샘플 도면으로 리셋"
            >
              <RotateCcw className="w-3 h-3" />
              <span>기본 도면 복원</span>
            </button>
          </div>

          {/* URL Input */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://drive.google.com/file/d/... 또는 이미지 URL 입력"
                className="w-full px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#CCCCCC] text-[#111111] focus:border-[#9E7B5C] outline-none font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-3.5 py-1.5 bg-[#111111] hover:bg-[#9E7B5C] text-white text-xs font-medium transition-colors shrink-0"
            >
              도면 적용
            </button>
            {isGoogleDriveUrl(urlInput) && (
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 border border-emerald-200 flex items-center shrink-0">
                구글 드라이브 무손실 연동
              </span>
            )}
          </div>
        </div>

        {/* 3. Room Pin Toolbar (View Selector Pills) */}
        <div className="px-4 py-2.5 bg-[#FFFFFF] border-b border-[#EAEAEA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-[#111111]">
              뷰 번호표 선택:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {rooms.map((room) => {
                const isSelected = room.id === selectedRoomId;
                const coords = coordsMap[room.id] || { x: 50, y: 50 };
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoomId(room.id)}
                    className={`inline-flex items-center space-x-1.5 px-2.5 py-1 text-xs font-mono transition-all border ${
                      isSelected
                        ? 'bg-[#9E7B5C] text-white border-[#9E7B5C] shadow-xs font-semibold'
                        : 'bg-[#FAF9F7] text-[#333333] border-[#E0DCD3] hover:border-[#9E7B5C]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold">
                      {room.code}
                    </span>
                    <span>{room.name}</span>
                    <span className="text-[10px] opacity-75 font-sans">
                      ({coords.x}%, {coords.y}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-[11px] text-[#666666] flex items-center space-x-1.5 font-medium">
            <Info className="w-3.5 h-3.5 text-[#9E7B5C] shrink-0" />
            <span>
              <strong>드래그:</strong> 번호표를 잡고 이동 | <strong>클릭:</strong> 선택된 뷰를 클릭 위치로 즉시 배치
            </span>
          </div>
        </div>

        {/* 4. Interactive Blueprint Canvas & Pin Placement */}
        <div className="relative flex-1 bg-[#F4F3F0] p-4 sm:p-6 overflow-auto min-h-[380px] sm:min-h-[460px] flex items-center justify-center select-none">
          {/* Blueprint Canvas Box */}
          <div
            ref={containerRef}
            onClick={handleContainerClick}
            onPointerMove={handleContainerPointerMove}
            onPointerUp={handleContainerPointerUp}
            className="relative w-full max-w-4xl aspect-[16/10] bg-[#FFFFFF] border-2 border-dashed border-[#D5D0C6] shadow-md flex items-center justify-center cursor-crosshair overflow-hidden"
            style={{ touchAction: 'none' }}
          >
            {/* Background Floor Plan Image */}
            <img
              src={resolveImageUrl(floorPlanImage) || sampleFloorPlanHannams}
              alt="Floor Plan Under Configuration"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = sampleFloorPlanHannams;
              }}
              className="w-full h-full object-contain pointer-events-none drop-shadow-xs"
              draggable={false}
            />

            {/* Grid Overlay Guide Lines (Subtle) */}
            <div className="absolute inset-0 pointer-events-none border border-[#CCCCCC]/30" />

            {/* Overlaid Interactive Pins */}
            {rooms.map((room) => {
              const coords = coordsMap[room.id] || { x: 50, y: 50 };
              const isSelected = room.id === selectedRoomId;
              const isDragging = draggingRoomId === room.id;

              return (
                <div
                  key={room.id}
                  onPointerDown={(e) => handlePinPointerDown(room.id, e)}
                  style={{
                    left: `${coords.x}%`,
                    top: `${coords.y}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-grab active:cursor-grabbing transition-transform ${
                    isDragging
                      ? 'scale-125 z-40'
                      : isSelected
                      ? 'scale-115 z-30'
                      : 'hover:scale-110'
                  }`}
                >
                  {/* Glowing Pulse Ring for Selected or Dragging Pin */}
                  {(isSelected || isDragging) && (
                    <span className="absolute -inset-2 rounded-full bg-[#9E7B5C]/40 animate-ping pointer-events-none" />
                  )}

                  {/* Pin Circle Badge */}
                  <div
                    className={`relative w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold shadow-lg transition-all border-2 ${
                      isDragging
                        ? 'bg-[#C9A982] text-[#FFFFFF] border-white ring-4 ring-[#9E7B5C]/50'
                        : isSelected
                        ? 'bg-[#9E7B5C] text-[#FFFFFF] border-white ring-2 ring-[#9E7B5C]'
                        : 'bg-[#111111] text-[#FFFFFF] border-white/80 hover:bg-[#9E7B5C]'
                    }`}
                  >
                    {room.code}
                  </div>

                  {/* Floating Tag with Name & Live Coords */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 px-2 py-0.5 bg-[#111111]/90 text-white text-[10px] whitespace-nowrap shadow-md pointer-events-none flex items-center space-x-1">
                    <span>{room.name}</span>
                    <span className="text-[#C9A982] font-mono font-semibold">
                      ({coords.x}%, {coords.y}%)
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Help Overlay on Top Right */}
            <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs px-2.5 py-1.5 border border-[#E5E5E5] text-[11px] font-mono text-[#555555] shadow-xs pointer-events-none">
              <span>ACTIVE PIN: {selectedRoom ? `[${selectedRoom.code}] ${selectedRoom.name}` : '-'}</span>
            </div>
          </div>
        </div>

        {/* 5. Modal Footer: Status Bar & Action Buttons */}
        <div className="p-3.5 sm:p-4 border-t border-[#EAEAEA] bg-[#FAFAFA] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-xs text-[#555555]">
            <MapPin className="w-4 h-4 text-[#9E7B5C] shrink-0" />
            <span>
              총 <strong>{rooms.length}개</strong> 공간 뷰 핀이 연결되어 있습니다. 설정을 저장하면 도면 및 360 뷰어에 즉시 반영됩니다.
            </span>
          </div>

          <div className="flex items-center space-x-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2 border border-[#CCCCCC] bg-[#FFFFFF] hover:bg-[#F5F5F5] text-xs font-medium text-[#444444] transition-colors"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-5 py-2 bg-[#111111] hover:bg-[#9E7B5C] text-xs font-semibold text-white transition-colors shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>설정 저장 완료</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
