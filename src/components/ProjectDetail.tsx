import React, { useState, useCallback, useMemo } from 'react';
import { Project, Room } from '../types';
import { VrViewer } from './VrViewer';
import { FloorPlanViewer } from './FloorPlanViewer';
import { RoomSelector } from './RoomSelector';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Maximize2,
  User,
  CheckCircle2,
  Clock,
  Edit3,
  Trash2,
  ChevronDown,
  Sparkles,
  ExternalLink,
  MessageSquare,
  X,
  Check,
} from 'lucide-react';

interface ProjectDetailProps {
  project: Project;
  allProjects: Project[];
  onBackToList: () => void;
  onSelectProject: (projectId: string) => void;
  isAdminMode: boolean;
  onUpdateProject: (updated: Project) => void;
  onOpenEditProjectModal: () => void;
  onDeleteProject?: (projectId: string) => void;
}

const parseRoomCodeNum = (code: string): number => {
  const num = Number.parseInt(String(code).replace(/[^0-9-]/g, ''), 10);
  return Number.isNaN(num) ? Number.MAX_SAFE_INTEGER : num;
};

const sortRoomsByCode = (rooms: Room[]): Room[] => {
  return [...rooms].sort((a, b) => {
    const diff = parseRoomCodeNum(a.code) - parseRoomCodeNum(b.code);
    if (diff !== 0) return diff;
    return a.code.localeCompare(b.code, undefined, { numeric: true });
  });
};

export const ProjectDetail: React.FC<ProjectDetailProps> = ({
  project,
  allProjects,
  onBackToList,
  onSelectProject,
  isAdminMode,
  onUpdateProject,
  onOpenEditProjectModal,
  onDeleteProject,
}) => {
  const sortedRooms = useMemo(() => sortRoomsByCode(project.rooms), [project.rooms]);

  // Currently active room in 3D VR Viewer
  const [activeRoomId, setActiveRoomId] = useState<string>(
    () => sortRoomsByCode(project.rooms)[0]?.id || ''
  );

  // Live VR viewer yaw & FOV for admin '현재 시점 적용' action
  const [currentViewerPose, setCurrentViewerPose] = useState<{ yaw: number; fov: number }>(() => {
    const firstRoom = sortRoomsByCode(project.rooms)[0];
    return {
      yaw: firstRoom?.initialYaw ?? 0,
      fov: firstRoom?.initialFov ?? 55,
    };
  });

  const handleViewerPoseChange = useCallback((yaw: number, fov: number) => {
    setCurrentViewerPose((prev) =>
      prev.yaw === yaw && prev.fov === fov ? prev : { yaw, fov }
    );
  }, []);

  // Consultation Inquiry Modal State
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryDate, setInquiryDate] = useState('');
  const [inquiryNotes, setInquiryNotes] = useState('');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const activeRoom =
    sortedRooms.find((r) => r.id === activeRoomId) ||
    sortedRooms[0] || {
      id: 'default',
      code: '01',
      name: '메인 뷰',
      enName: 'Main View',
      description: '',
      panoramaUrl: '',
      floorPlanCoords: { x: 50, y: 50 },
    };

  const getSpaceArea = () => {
    if (project.py) return project.py;
    const pyMatch = project.area.match(/(\d+)평/);
    if (pyMatch) return `${pyMatch[1]}PY`;
    const numMatch = project.area.match(/\d+/);
    return numMatch ? `${numMatch[0]}PY` : project.area;
  };

  // Handlers for Room management (automatically sorted by numeric code)
  const handleAddRoom = (newRoom: Room) => {
    const updatedRooms = sortRoomsByCode([...project.rooms, newRoom]);
    onUpdateProject({ ...project, rooms: updatedRooms });
    setActiveRoomId(newRoom.id);
  };

  const handleUpdateRoom = (updatedRoom: Room) => {
    const updatedRooms = sortRoomsByCode(
      project.rooms.map((r) => (r.id === updatedRoom.id ? updatedRoom : r))
    );
    onUpdateProject({ ...project, rooms: updatedRooms });
  };

  const handleDeleteRoom = (roomId: string) => {
    const updatedRooms = sortRoomsByCode(
      project.rooms.filter((r) => r.id !== roomId)
    );
    onUpdateProject({ ...project, rooms: updatedRooms });
    if (activeRoomId === roomId && updatedRooms.length > 0) {
      setActiveRoomId(updatedRooms[0].id);
    }
  };

  // Handler for Floor Plan & Pin positions management
  const handleUpdateFloorPlan = (newFloorPlanImage: string, updatedRooms?: Room[]) => {
    const updated = {
      ...project,
      floorPlanImage: newFloorPlanImage,
      rooms: updatedRooms ? sortRoomsByCode(updatedRooms) : sortedRooms,
    };
    onUpdateProject(updated);
  };

  return (
    <div className="py-2.5 sm:py-3.5 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 sm:space-y-3.5 animate-fadeIn">
      {/* 1. Top Sub-Navigation Bar */}
      <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-1.5">
        {/* Back to List Button */}
        <button
          onClick={onBackToList}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#111111] hover:text-[#9E7B5C] transition-colors group cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-0.5 transition-transform" />
          <span className="font-medium">
            뒤로가기
          </span>
        </button>
      </div>

      {/* 2. 상단 헤더: 현장정보 / 평면도 / 뷰셀렉터 3등분 배치 (박스 없이 세로줄 구분) */}
      <div className="py-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#E5E5E5] items-stretch">
          {/* 1) 현장정보 */}
          <div className="flex flex-col h-full pb-3 lg:pb-0 lg:pr-5 xl:pr-6">
            {/* Box Header */}
            <div className="pb-1.5 mb-2 border-b border-[#F0F0F0] flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#111111] tracking-wide">
                현장정보
              </h3>
              <div className="flex items-center space-x-1">
                {isAdminMode && (
                  <>
                    <button
                      onClick={onOpenEditProjectModal}
                      className="p-1 text-[#666666] hover:text-[#111111] transition-colors cursor-pointer"
                      title="프로젝트 기본 정보 수정"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {onDeleteProject && (
                      <button
                        onClick={() => onDeleteProject(project.id)}
                        className="p-1 text-[#888888] hover:text-red-600 transition-colors cursor-pointer"
                        title="현장 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="flex flex-col justify-between flex-1 space-y-2">
              <div>
                <div className="flex items-center space-x-2 pb-0.5">
                  <span className="text-[10px] font-mono tracking-[0.2em] text-[#9E7B5C] uppercase font-semibold">
                    {project.spaceType.includes('상업') ? 'COMMERCIAL' : 'RESIDENTIAL'}
                  </span>
                </div>

                <h1 className="text-base sm:text-lg font-bold text-[#111111] tracking-tight leading-snug">
                  {project.title}
                </h1>
              </div>

              <div className="divide-y divide-[#F2F2F2] text-xs pt-1 border-t border-[#F2F2F2]">
                <div className="py-1 flex items-center justify-between">
                  <span className="font-mono text-[#888888] tracking-wider uppercase text-[10px]">
                    LOCATION
                  </span>
                  <span className="text-[#111111] font-medium text-right text-xs truncate max-w-[140px] sm:max-w-[180px]" title={project.location}>
                    {project.location}
                  </span>
                </div>

                <div className="py-1 flex items-center justify-between">
                  <span className="font-mono text-[#888888] tracking-wider uppercase text-[10px]">
                    TYPE
                  </span>
                  <span className="text-[#111111] font-medium text-right text-xs">
                    {project.spaceType.includes('아파트') ? '아파트' : project.spaceType}
                  </span>
                </div>

                <div className="py-1 flex items-center justify-between">
                  <span className="font-mono text-[#888888] tracking-wider uppercase text-[10px]">
                    SPACE AREA
                  </span>
                  <span className="text-[#111111] font-medium text-right text-xs font-['Outfit']">
                    {getSpaceArea()}
                  </span>
                </div>

                <div className="py-1 flex items-center justify-between">
                  <span className="font-mono text-[#888888] tracking-wider uppercase text-[10px]">
                    START DATE
                  </span>
                  <span className="text-[#111111] font-medium text-right text-xs font-['Outfit']">
                    {project.period || project.year}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2) 평면도 (FloorPlanViewer) */}
          <div className="flex flex-col h-full py-3 lg:py-0 lg:px-5 xl:px-6">
            <FloorPlanViewer
              floorPlanImage={project.floorPlanImage}
              rooms={sortedRooms}
              activeRoomId={activeRoomId}
              onSelectRoom={(roomId) => setActiveRoomId(roomId)}
              projectTitle={project.title}
              isAdminMode={isAdminMode}
              onUpdateFloorPlan={handleUpdateFloorPlan}
            />
          </div>

          {/* 3) 뷰셀렉터 (RoomSelector) */}
          <div className="flex flex-col h-full pt-3 lg:pt-0 lg:pl-5 xl:pl-6">
            <RoomSelector
              rooms={sortedRooms}
              activeRoomId={activeRoomId}
              onSelectRoom={(id) => setActiveRoomId(id)}
              isAdminMode={isAdminMode}
              onAddRoom={handleAddRoom}
              onUpdateRoom={handleUpdateRoom}
              onDeleteRoom={handleDeleteRoom}
              currentViewerPose={currentViewerPose}
            />
          </div>
        </div>
      </div>

      {/* 3. 밑으로는 360 파노라마 렌더링 뷰어 */}
      <div className="space-y-1.5 pt-0.5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between border-b border-[#EAEAEA] pb-1.5 gap-1 sm:gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-[#111111]">
              360° 파노라마 렌더링 뷰어
            </h2>
            <span className="text-[11px] sm:text-xs text-[#888888] font-normal">
              [ 시공전 가이드 목적 연출된 3D 이미지로 실제와 다를 수 있습니다. ]
            </span>
            <span className="text-[11px] sm:text-xs text-[#777777] font-normal">
              | 마우스 좌클릭 드래그: 화면 전환 · 상하 휠: 화각 조절
            </span>
          </div>
          <div className="text-xs font-mono text-[#888888] shrink-0">
            {activeRoom.code} · {activeRoom.name}
          </div>
        </div>

        <div className="w-full">
          <VrViewer
            room={activeRoom}
            onNavigateRoom={(id) => setActiveRoomId(id)}
            onViewChange={handleViewerPoseChange}
            adjacentRooms={sortedRooms
              .filter((r) => r.id !== activeRoom.id)
              .map((r) => ({ id: r.id, name: r.name }))}
          />
        </div>
      </div>

      {/* Consultation Inquiry Modal (이 스타일로 상담 신청하기 팝업) */}
      {isInquiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-md shadow-2xl p-6 sm:p-7 relative">
            <button
              onClick={() => setIsInquiryModalOpen(false)}
              className="absolute top-4 right-4 text-[#888888] hover:text-[#111111] p-1 transition-colors"
              title="닫기"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1 mb-5">
              <span className="text-[11px] font-mono tracking-widest text-[#9E7B5C] font-semibold uppercase">
                CONSULTATION INQUIRY
              </span>
              <h3 className="text-lg font-bold text-[#111111]">
                인테리어 맞춤 상담 신청
              </h3>
              <p className="text-xs text-[#666666] font-light">
                <span className="font-semibold text-[#111111]">[{project.title}]</span> 스타일을 기반으로 부가 디자인 스튜디오 전문 디자이너가 1:1 상담을 도와드립니다.
              </p>
            </div>

            {inquirySubmitted ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-[#111111]">
                  상담 신청이 완료되었습니다
                </h4>
                <p className="text-xs text-[#666666] leading-relaxed max-w-xs mx-auto">
                  접수해주신 연락처로 담당 수석 디자이너가 영업일 기준 24시간 내에 연락드리겠습니다.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => setIsInquiryModalOpen(false)}
                    className="px-6 py-2 bg-[#111111] text-white text-xs font-medium hover:bg-[#9E7B5C] transition-colors"
                  >
                    확인
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setInquirySubmitted(true);
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block text-[#666666] mb-1">성함 / 고객명</label>
                  <input
                    type="text"
                    value={inquiryName}
                    onChange={(e) => setInquiryName(e.target.value)}
                    placeholder="홍길동"
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none focus:border-[#9E7B5C]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#666666] mb-1">연락처</label>
                  <input
                    type="tel"
                    value={inquiryPhone}
                    onChange={(e) => setInquiryPhone(e.target.value)}
                    placeholder="010-1234-5678"
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none focus:border-[#9E7B5C] font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#666666] mb-1">입주 또는 공사 예정 시기</label>
                  <input
                    type="text"
                    value={inquiryDate}
                    onChange={(e) => setInquiryDate(e.target.value)}
                    placeholder="예: 2026년 상반기 입주 예정"
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none focus:border-[#9E7B5C]"
                  />
                </div>

                <div>
                  <label className="block text-[#666666] mb-1">상담 문의 사항</label>
                  <textarea
                    rows={2}
                    value={inquiryNotes}
                    onChange={(e) => setInquiryNotes(e.target.value)}
                    placeholder="원하시는 시공 범위, 예산대, 평수 등을 자유롭게 남겨주세요."
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none focus:border-[#9E7B5C]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#000000] text-white text-xs font-semibold hover:bg-[#9E7B5C] transition-colors cursor-pointer"
                  >
                    상담 예약 접수하기
                  </button>
                </div>

                <div className="pt-2 border-t border-[#F0F0F0] text-center text-[10px] text-[#888888]">
                  직통 유선 상담: 02-540-8830 (평일 09:00 - 18:00)
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
