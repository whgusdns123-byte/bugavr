import React, { useState } from 'react';
import { Room } from '../types';
import { Maximize2, X, Compass, MapPin, ZoomIn, Eye, SlidersHorizontal, Edit3 } from 'lucide-react';
import { FloorPlanEditorModal } from './FloorPlanEditorModal';
import { resolveImageUrl } from '../utils/googleDrive';
import { sampleFloorPlanHannams } from '../data/projects';

interface FloorPlanViewerProps {
  floorPlanImage: string;
  rooms: Room[];
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void;
  projectTitle: string;
  isAdminMode?: boolean;
  onUpdateFloorPlan?: (newFloorPlanImage: string, updatedRooms: Room[]) => void;
}

export const FloorPlanViewer: React.FC<FloorPlanViewerProps> = ({
  floorPlanImage,
  rooms,
  activeRoomId,
  onSelectRoom,
  projectTitle,
  isAdminMode = false,
  onUpdateFloorPlan,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);

  const resolvedFloorPlan = resolveImageUrl(floorPlanImage) || sampleFloorPlanHannams;

  return (
    <>
      {/* Floor Plan Section (Clean, without outer box) */}
      <div className="relative flex flex-col h-full group">
        {/* Floor Plan Canvas / Graphic with Interactive Spatial Pins */}
        <div 
          onClick={() => setIsModalOpen(true)}
          className="relative flex-1 w-full h-full min-h-[170px] sm:min-h-[190px] bg-[#FFFFFF] border border-[#EEEEEE] flex items-center justify-center p-2 cursor-pointer overflow-hidden transition-colors hover:border-[#CCCCCC]"
        >
          {/* Floating Header Overlaid on Top of Floor Plan */}
          <div className="absolute top-2 left-2.5 right-2.5 z-30 flex items-center justify-between pointer-events-none">
            <div className="flex items-center space-x-1.5 pointer-events-auto">
              <h3 className="text-xs font-bold text-[#111111] tracking-wide bg-white/90 backdrop-blur-xs px-1.5 py-0.5 border border-[#EEEEEE]">
                평면도
              </h3>
              {isAdminMode && (
                <span className="text-[10px] font-mono text-[#9E7B5C] bg-[#FAF6F0] px-1.5 py-0.5 border border-[#9E7B5C]/20">
                  EDIT
                </span>
              )}
            </div>

            <div className="flex items-center space-x-1.5 pointer-events-auto">
              {/* Floor Plan & Pin Position Editor Button (Admin only) */}
              {isAdminMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditorModalOpen(true);
                  }}
                  className="inline-flex items-center space-x-1 text-[11px] font-medium text-[#9E7B5C] hover:text-[#111111] bg-white/95 hover:bg-[#FAF6F0] px-2 py-0.5 border border-[#9E7B5C]/30 shadow-2xs transition-colors cursor-pointer"
                  title="평면도 이미지 업로드 및 뷰 번호표 위치 드래그 설정"
                >
                  <Edit3 className="w-3 h-3 text-[#9E7B5C]" />
                  <span>도면/핀 편집</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center space-x-1 text-[11px] font-medium text-[#555555] hover:text-[#111111] bg-white/95 hover:bg-[#F7F7F7] px-2 py-0.5 border border-[#E0E0E0] shadow-2xs transition-colors cursor-pointer"
                title="도면 전체 확대 보기"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>확대</span>
              </button>
            </div>
          </div>

          <div className="relative w-full h-full max-w-md pt-5 pb-4 mx-auto flex items-center justify-center">
            {/* Floor Plan Blueprint */}
            <img
              src={resolvedFloorPlan}
              alt="Architectural Floor Plan"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = sampleFloorPlanHannams;
              }}
              className="max-h-full max-w-full object-contain pointer-events-none drop-shadow-xs"
            />

            {/* Overlaid Spatial Pins */}
            {rooms.map((room) => {
              const isActive = room.id === activeRoomId;
              const { x, y } = room.floorPlanCoords;

              return (
                <button
                  key={room.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRoom(room.id);
                  }}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 group/pin z-20 focus:outline-none transition-transform ${
                    isActive ? 'scale-115' : 'hover:scale-110'
                  }`}
                  title={`${room.code}. ${room.name} (${room.enName})`}
                >
                  {/* Active Pulse Animation */}
                  {isActive && (
                    <span className="absolute -inset-1.5 rounded-full bg-[#9E7B5C]/35 animate-ping pointer-events-none" />
                  )}

                  <div
                    className={`relative w-7 h-7 rounded-full flex items-center justify-center font-mono text-[10px] font-bold shadow-md transition-all ${
                      isActive
                        ? 'bg-[#9E7B5C] text-[#FFFFFF] ring-2 ring-white ring-offset-1'
                        : 'bg-[#111111] text-[#FFFFFF] hover:bg-[#9E7B5C]'
                    }`}
                  >
                    {room.code}
                  </div>

                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover/pin:flex flex-col items-center pointer-events-none z-30">
                    <div className="px-2 py-1 bg-[#111111] text-white text-[10px] font-sans whitespace-nowrap shadow-md">
                      {room.name}
                    </div>
                    <div className="w-1.5 h-1.5 bg-[#111111] rotate-45 -mt-0.5" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Overlay Info */}
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-mono text-[#888888] pointer-events-none">
            <span>CLICKS PIN TO CHANGE VR ROOM</span>
            <span className="text-[#9E7B5C] font-semibold">● ACTIVE ROOM</span>
          </div>
        </div>
      </div>

      {/* Enlarged Floor Plan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between bg-[#FAFAFA]">
              <div className="space-y-0.5">
                <span className="text-xs font-mono text-[#9E7B5C] font-semibold">
                  ARCHITECTURAL BLUEPRINT &amp; SPATIAL NODES
                </span>
                <h3 className="text-lg font-bold text-[#111111]">
                  {projectTitle} · 평면도 상세 뷰
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                {isAdminMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsEditorModalOpen(true);
                    }}
                    className="inline-flex items-center space-x-1 text-xs font-medium text-[#9E7B5C] bg-[#FAF6F0] px-3 py-1.5 border border-[#9E7B5C]/30 hover:bg-[#F2EFE9] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>도면 및 핀 위치 설정</span>
                  </button>
                )}
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-[#666666] hover:text-[#111111] hover:bg-[#EEEEEE] transition-colors"
                  title="닫기"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Large Map & Pins */}
            <div className="relative flex-1 p-6 bg-[#FFFFFF] flex items-center justify-center min-h-[380px] sm:min-h-[460px] overflow-auto">
              <div className="relative w-full max-w-3xl aspect-[16/10] flex items-center justify-center">
                <img
                  src={resolvedFloorPlan}
                  alt="High-Res Architectural Floor Plan"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = sampleFloorPlanHannams;
                  }}
                  className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                />

                {rooms.map((room) => {
                  const isActive = room.id === activeRoomId;
                  const { x, y } = room.floorPlanCoords;

                  return (
                    <button
                      key={room.id}
                      onClick={() => {
                        onSelectRoom(room.id);
                        setIsModalOpen(false);
                      }}
                      style={{
                        left: `${x}%`,
                        top: `${y}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 group/pin z-20 focus:outline-none transition-transform ${
                        isActive ? 'scale-125' : 'hover:scale-115'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute -inset-2 rounded-full bg-[#9E7B5C]/40 animate-ping pointer-events-none" />
                      )}

                      <div
                        className={`relative w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold shadow-lg transition-all ${
                          isActive
                            ? 'bg-[#9E7B5C] text-[#FFFFFF] ring-3 ring-white'
                            : 'bg-[#111111] text-[#FFFFFF] hover:bg-[#9E7B5C]'
                        }`}
                      >
                        {room.code}
                      </div>

                      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 px-2.5 py-1 bg-[#111111]/90 text-white text-[11px] whitespace-nowrap shadow-md">
                        {room.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer: Room List Buttons */}
            <div className="p-4 sm:p-5 border-t border-[#EAEAEA] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2 text-xs text-[#666666]">
                <MapPin className="w-4 h-4 text-[#9E7B5C]" />
                <span>핀을 클릭하면 360° VR 파노라마 시점이 해당 공간으로 전환됩니다.</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {rooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => {
                      onSelectRoom(room.id);
                      setIsModalOpen(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-mono transition-all ${
                      room.id === activeRoomId
                        ? 'bg-[#9E7B5C] text-white font-semibold'
                        : 'bg-[#F2EFE9] text-[#333333] hover:bg-[#E5E1D8]'
                    }`}
                  >
                    {room.code}. {room.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floor Plan & Pin Position Editor Modal */}
      {isEditorModalOpen && (
        <FloorPlanEditorModal
          isOpen={isEditorModalOpen}
          onClose={() => setIsEditorModalOpen(false)}
          currentFloorPlanImage={floorPlanImage}
          rooms={rooms}
          projectTitle={projectTitle}
          onSave={(newImage, updatedRooms) => {
            if (onUpdateFloorPlan) {
              onUpdateFloorPlan(newImage, updatedRooms);
            }
          }}
        />
      )}
    </>
  );
};
