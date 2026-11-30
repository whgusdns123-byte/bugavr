import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Room } from '../types';
import {
  Compass,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Upload,
  Sparkles,
  Link as LinkIcon,
  HardDrive,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Play,
  ExternalLink,
  Crosshair,
} from 'lucide-react';
import {
  resolvePanoramaUrl,
  extractGoogleDriveId,
  isGoogleDriveUrl,
} from '../utils/googleDrive';

interface RoomSelectorProps {
  rooms: Room[];
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void;
  isAdminMode: boolean;
  onAddRoom: (newRoom: Room) => void;
  onUpdateRoom: (updatedRoom: Room) => void;
  onDeleteRoom: (roomId: string) => void;
  currentViewerPose?: { yaw: number; fov: number };
}

export const RoomSelector: React.FC<RoomSelectorProps> = ({
  rooms,
  activeRoomId,
  onSelectRoom,
  isAdminMode,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
  currentViewerPose,
}) => {
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [isAddingNew, setIsAddingNew] = useState<boolean>(false);

  const sortedRooms = useMemo(() => {
    const parseCodeNum = (code: string) => {
      const num = Number.parseInt(String(code).replace(/[^0-9-]/g, ''), 10);
      return Number.isNaN(num) ? Number.MAX_SAFE_INTEGER : num;
    };
    return [...rooms].sort((a, b) => {
      const diff = parseCodeNum(a.code) - parseCodeNum(b.code);
      if (diff !== 0) return diff;
      return a.code.localeCompare(b.code, undefined, { numeric: true });
    });
  }, [rooms]);

  // Admin quick initial viewpoint controls for the currently selected room
  const activeRoom = sortedRooms.find((r) => r.id === activeRoomId) || sortedRooms[0];
  const [yawInput, setYawInput] = useState<string>(
    String(activeRoom?.initialYaw ?? 0)
  );
  const [fovInput, setFovInput] = useState<string>(
    String(activeRoom?.initialFov ?? 55)
  );
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeRoom) return;
    setYawInput(String(activeRoom.initialYaw ?? 0));
    setFovInput(String(activeRoom.initialFov ?? 55));
  }, [activeRoom?.id, activeRoom?.initialYaw, activeRoom?.initialFov]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const flashSavedNotice = () => {
    setSavedNotice(true);
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedNotice(false);
    }, 1500);
  };

  const normalizeYaw = (val: number) => Math.round(((val % 360) + 360) % 360) % 360;
  const clampFov = (val: number) => Math.round(Math.min(85, Math.max(35, val)));

  const handleSaveInitialView = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeRoom) return;

    const parsedYaw = Number(yawInput);
    const parsedFov = Number(fovInput);
    const nextYaw = Number.isFinite(parsedYaw) ? normalizeYaw(parsedYaw) : 0;
    const nextFov = Number.isFinite(parsedFov) ? clampFov(parsedFov) : 55;

    setYawInput(String(nextYaw));
    setFovInput(String(nextFov));

    onUpdateRoom({
      ...activeRoom,
      initialYaw: nextYaw,
      initialFov: nextFov,
    });
    flashSavedNotice();
  };

  const handleApplyCurrentViewerPose = () => {
    if (!activeRoom || !currentViewerPose) return;

    const nextYaw = normalizeYaw(currentViewerPose.yaw);
    const nextFov = clampFov(currentViewerPose.fov);

    setYawInput(String(nextYaw));
    setFovInput(String(nextFov));

    onUpdateRoom({
      ...activeRoom,
      initialYaw: nextYaw,
      initialFov: nextFov,
    });
    flashSavedNotice();
  };

  // Form states
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formEnName, setFormEnName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPanoUrl, setFormPanoUrl] = useState('');
  const [initialPanoUrl, setInitialPanoUrl] = useState('');
  const [formCoordX, setFormCoordX] = useState(50);
  const [formCoordY, setFormCoordY] = useState(50);

  // Connection Test States: 'idle' | 'testing' | 'success' | 'error'
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testResultMsg, setTestResultMsg] = useState<string>('');
  const [testedImageDims, setTestedImageDims] = useState<{ width: number; height: number } | null>(null);

  const startEdit = (room: Room, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingRoom(room);
    setIsAddingNew(false);
    setFormCode(room.code);
    setFormName(room.name);
    setFormEnName(room.enName);
    setFormDesc(room.description);
    setFormPanoUrl(room.panoramaUrl);
    setInitialPanoUrl(room.panoramaUrl);
    setTestStatus('idle');
    setTestResultMsg('');
    setTestedImageDims(null);
    setFormCoordX(room.floorPlanCoords.x);
    setFormCoordY(room.floorPlanCoords.y);
  };

  const startAdd = () => {
    setIsAddingNew(true);
    setEditingRoom(null);
    const nextNum = String(rooms.length + 1).padStart(2, '0');
    const defaultPano = '/panoramas/living.jpg';
    setFormCode(nextNum);
    setFormName('신규 공간');
    setFormEnName('New Space');
    setFormDesc('새로운 인테리어 360 공간 설명');
    setFormPanoUrl(defaultPano);
    setInitialPanoUrl('');
    setTestStatus('idle');
    setTestResultMsg('');
    setTestedImageDims(null);
    setFormCoordX(50);
    setFormCoordY(50);
  };

  // URL Change detection: whether URL is different from when the modal was opened
  const isUrlChanged = formPanoUrl.trim() !== initialPanoUrl.trim();

  // Reset test status when URL changes
  useEffect(() => {
    setTestStatus('idle');
    setTestResultMsg('');
    setTestedImageDims(null);
  }, [formPanoUrl]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormPanoUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const gdriveId = extractGoogleDriveId(formPanoUrl);
  const isGdrive = isGoogleDriveUrl(formPanoUrl);
  const resolvedPreviewUrl = resolvePanoramaUrl(formPanoUrl);

  // Connection Test Execution
  const runConnectionTest = () => {
    const targetUrl = resolvePanoramaUrl(formPanoUrl.trim());
    if (!targetUrl) {
      setTestStatus('error');
      setTestResultMsg('URL이 비어 있습니다. 유효한 이미지 주소를 입력해 주세요.');
      return;
    }

    setTestStatus('testing');
    setTestResultMsg('파노라마 이미지 서버 연결 및 로딩 테스트 중...');
    setTestedImageDims(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timeoutId = setTimeout(() => {
      setTestStatus('error');
      setTestResultMsg('연결 시간 초과 (10초). 구글 드라이브 파일의 공유 권한("링크가 있는 모든 사용자 - 뷰어")을 확인해 주세요.');
    }, 10000);

    img.onload = () => {
      clearTimeout(timeoutId);
      setTestStatus('success');
      setTestedImageDims({ width: img.naturalWidth, height: img.naturalHeight });
      setTestResultMsg(`연결 성공! 정상 수신 완료 (${img.naturalWidth} x ${img.naturalHeight}px)`);
    };

    img.onerror = () => {
      clearTimeout(timeoutId);
      setTestStatus('error');
      if (isGdrive) {
        setTestResultMsg('이미지를 불러올 수 없습니다. 구글 드라이브 파일의 공유 설정이 "링크가 있는 모든 사용자 - 뷰어"로 되어 있는지 확인해 주세요.');
      } else {
        setTestResultMsg('이미지 연결 실패. 올바른 이미지 URL인지 또는 외부 접근이 가능한지 확인해 주세요.');
      }
    };

    img.src = targetUrl;
  };

  const saveRoomForm = (e: React.FormEvent) => {
    e.preventDefault();
    const finalPanoUrl = resolvePanoramaUrl(formPanoUrl);

    if (isAddingNew) {
      const newRoom: Room = {
        id: `room-${Date.now()}`,
        code: formCode || String(rooms.length + 1).padStart(2, '0'),
        name: formName || '새 공간',
        enName: formEnName || formName || 'New Space',
        description: formDesc || '',
        panoramaUrl: finalPanoUrl,
        floorPlanCoords: {
          x: Number(formCoordX) || 50,
          y: Number(formCoordY) || 50,
        },
      };
      onAddRoom(newRoom);
      setIsAddingNew(false);
    } else if (editingRoom) {
      const updated: Room = {
        ...editingRoom,
        code: formCode,
        name: formName,
        panoramaUrl: finalPanoUrl,
      };
      onUpdateRoom(updated);
      setEditingRoom(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="pb-1.5 mb-2 border-b border-[#F0F0F0] flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-[#111111] tracking-wide">
            뷰 셀렉터
          </h3>
        </div>

        {isAdminMode && (
          <button
            onClick={startAdd}
            className="inline-flex items-center space-x-1 px-2 py-0.5 text-[11px] font-mono bg-[#111111] text-[#FFFFFF] hover:bg-[#9E7B5C] transition-colors"
            title="새 공간 추가"
          >
            <Plus className="w-3 h-3" />
            <span>추가</span>
          </button>
        )}
      </div>

      {/* Room Button List */}
      <div
        className={`space-y-0.5 flex-1 overflow-y-auto pr-1 scrollbar-thin ${
          isAdminMode ? 'max-h-[95px] sm:max-h-[112px]' : 'max-h-[135px] sm:max-h-[155px]'
        }`}
      >
        {sortedRooms.map((room) => {
          const isActive = room.id === activeRoomId;
          const displayName = room.name.endsWith('뷰') ? room.name : `${room.name} 뷰`;

          return (
            <div
              key={room.id}
              onClick={() => onSelectRoom(room.id)}
              className={`group relative px-2 py-1 cursor-pointer transition-all flex items-center justify-between ${
                isActive
                  ? 'bg-[#FAF8F5] text-[#111111] font-bold border-l-2 border-[#9E7B5C]'
                  : 'bg-transparent text-[#444444] hover:bg-[#F9F9F9] hover:text-[#111111] border-l-2 border-transparent'
              }`}
            >
              <div className="flex items-center space-x-1.5 min-w-0">
                <span className={`text-xs font-mono ${isActive ? 'text-[#9E7B5C] font-bold' : 'text-[#888888]'}`}>
                  {room.code} .
                </span>
                <span className="text-xs truncate">
                  {displayName}
                </span>
              </div>

              {/* Right: Active Indicator or Admin Actions */}
              <div className="flex items-center space-x-1 shrink-0">
                {isActive && !isAdminMode && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9E7B5C]" />
                )}

                {isAdminMode && (
                  <div className="flex items-center space-x-1 opacity-90 group-hover:opacity-100">
                    <button
                      onClick={(e) => startEdit(room, e)}
                      className="p-1 text-[#666666] hover:text-[#111111] hover:bg-black/5 cursor-pointer"
                      title="공간 정보 및 360 URL 수정"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    {rooms.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`'${room.name}' 공간을 삭제하시겠습니까?`)) {
                            onDeleteRoom(room.id);
                          }
                        }}
                        className="p-1 text-[#888888] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="공간 삭제"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Admin Only: Compact Initial Yaw & FOV Editor for Active View */}
      {isAdminMode && activeRoom ? (
        <form
          onSubmit={handleSaveInitialView}
          className="mt-1.5 pt-1.5 border-t border-[#EAEAEA] bg-[#FAF9F7] px-2 py-1.5 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold text-[#555555] truncate">
              [{activeRoom.code}] 시작 시점 설정
            </span>
            <div className="flex items-center space-x-1 shrink-0">
              {savedNotice && (
                <span className="text-[10px] font-medium text-emerald-700 flex items-center">
                  <Check className="w-2.5 h-2.5 mr-0.5" />
                  저장됨
                </span>
              )}
              <button
                type="button"
                onClick={handleApplyCurrentViewerPose}
                className="inline-flex items-center space-x-1 px-1.5 py-0.5 text-[10px] font-medium bg-[#FFFFFF] border border-[#9E7B5C] text-[#9E7B5C] hover:bg-[#9E7B5C] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                title="현재 360° 뷰어의 각도와 화각(FOV)을 바로 적용 및 저장"
              >
                <Crosshair className="w-2.5 h-2.5" />
                <span>현재 시점 적용</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <label className="flex items-center space-x-1 text-[10px] text-[#666666] flex-1 min-w-0">
              <span className="shrink-0">각도(°)</span>
              <input
                type="number"
                min={0}
                max={359}
                step={1}
                value={yawInput}
                onChange={(e) => setYawInput(e.target.value)}
                className="w-full min-w-0 px-1.5 py-0.5 bg-[#FFFFFF] border border-[#D4D4D4] text-[11px] font-mono text-[#111111] focus:border-[#9E7B5C] outline-none"
              />
            </label>

            <label className="flex items-center space-x-1 text-[10px] text-[#666666] flex-1 min-w-0">
              <span className="shrink-0">FOV</span>
              <input
                type="number"
                min={35}
                max={85}
                step={1}
                value={fovInput}
                onChange={(e) => setFovInput(e.target.value)}
                className="w-full min-w-0 px-1.5 py-0.5 bg-[#FFFFFF] border border-[#D4D4D4] text-[11px] font-mono text-[#111111] focus:border-[#9E7B5C] outline-none"
              />
            </label>

            <button
              type="submit"
              className="px-2 py-0.5 bg-[#111111] text-[#FFFFFF] hover:bg-[#9E7B5C] text-[10px] font-medium transition-colors shrink-0 cursor-pointer"
              title="입력한 시작 각도와 화각 저장"
            >
              저장
            </button>
          </div>
        </form>
      ) : (
        /* Bottom Spatial Guidance Notice (Visitors) */
        <div className="px-3 py-1.5 bg-[#FFFFFF] border-t border-[#EAEAEA] text-[11px] text-[#888888] flex items-center justify-between">
          <span>선택 시 360° 시점 연동</span>
          <Compass className="w-3 h-3 text-[#9E7B5C]" />
        </div>
      )}

      {/* Edit / Add Room Modal */}
      {(editingRoom || isAddingNew) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-3">
              <h3 className="text-sm font-bold text-[#111111]">
                {isAddingNew ? '신규 공간 추가' : `[${editingRoom?.code}] 공간 설정 편집`}
              </h3>
              <button
                onClick={() => {
                  setEditingRoom(null);
                  setIsAddingNew(false);
                }}
                className="text-[#666666] hover:text-[#111111] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveRoomForm} className="space-y-4 text-xs">
              {/* 1. 순번 */}
              <div>
                <label className="block text-[#444444] font-semibold mb-1">
                  순번
                </label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  placeholder="01"
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] focus:border-[#9E7B5C] outline-none font-mono"
                  required
                />
              </div>

              {/* 2. 공간명칭 */}
              <div>
                <label className="block text-[#444444] font-semibold mb-1">
                  공간명칭
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="예: 거실 뷰"
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] focus:border-[#9E7B5C] outline-none"
                  required
                />
              </div>

              {/* 3. 파노라마 이미지 URL [ 구글드라이브 연동할것 ] */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#444444] font-semibold">
                    파노라마 이미지 URL [ 구글드라이브 연동할것 ]
                  </label>
                  <label className="cursor-pointer text-[11px] text-[#9E7B5C] hover:underline flex items-center space-x-1">
                    <Upload className="w-3 h-3" />
                    <span>PC 파일 불러오기</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={formPanoUrl}
                  onChange={(e) => setFormPanoUrl(e.target.value)}
                  placeholder="구글드라이브 공유 링크 (https://drive.google.com/file/d/...) 또는 이미지 URL"
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] focus:border-[#9E7B5C] outline-none font-mono text-[11px]"
                  required
                />

                {/* URL 변동 감지 및 연결 테스트 컨트롤 바 */}
                <div className="mt-2.5 p-2.5 bg-[#F9F9F9] border border-[#E5E5E5] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      {isUrlChanged ? (
                        <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 border border-amber-200">
                          <AlertCircle className="w-3 h-3 text-amber-600" />
                          <span>URL 변동 감지됨</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-[11px] text-[#666666]">
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>현재 적용된 이미지</span>
                        </span>
                      )}
                    </div>

                    {/* 연결 테스트 버튼 */}
                    <button
                      type="button"
                      onClick={runConnectionTest}
                      disabled={testStatus === 'testing' || !formPanoUrl.trim()}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1 text-[11px] font-medium transition-all ${
                        isUrlChanged
                          ? 'bg-[#9E7B5C] text-[#FFFFFF] hover:bg-[#856549] shadow-2xs animate-pulse hover:animate-none'
                          : 'bg-[#111111] text-[#FFFFFF] hover:bg-[#333333]'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      <RefreshCw className={`w-3 h-3 ${testStatus === 'testing' ? 'animate-spin' : ''}`} />
                      <span>{testStatus === 'testing' ? '연결 테스트 중...' : '연결 테스트'}</span>
                    </button>
                  </div>

                  {/* 연결 테스트 결과 상태 */}
                  {testStatus === 'testing' && (
                    <div className="flex items-center space-x-2 text-[11px] text-[#666666] bg-[#FFFFFF] p-2 border border-[#E5E5E5]">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#9E7B5C]" />
                      <span>{testResultMsg}</span>
                    </div>
                  )}

                  {testStatus === 'success' && (
                    <div className="flex items-start space-x-2 text-[11px] text-emerald-800 bg-emerald-50/80 p-2 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-emerald-900">{testResultMsg}</div>
                        <div className="text-[10px] text-emerald-700 mt-0.5">
                          360 파노라마 뷰어에서 정상적으로 렌더링 가능한 이미지입니다.
                        </div>
                      </div>
                    </div>
                  )}

                  {testStatus === 'error' && (
                    <div className="flex items-start space-x-2 text-[11px] text-rose-800 bg-rose-50/80 p-2 border border-rose-200">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-rose-900">연결 테스트 실패</div>
                        <p className="text-[10px] text-rose-700 mt-0.5 leading-relaxed">
                          {testResultMsg}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Google Drive Detection Notice */}
                {isGdrive ? (
                  <div className="mt-2 p-2.5 bg-[#F4F9F4] border border-[#CDE5D0] rounded-xs space-y-1">
                    <div className="flex items-center space-x-1.5 text-[#2E7D32] font-semibold text-[11px]">
                      <Check className="w-3.5 h-3.5" />
                      <span>구글 드라이브 원본 해상도 연동 감지 완료{gdriveId ? ` (ID: ${gdriveId})` : ''}</span>
                    </div>
                    <p className="text-[11px] text-[#444444]">
                      구글 드라이브 공유 링크가 압축 없는 <strong>원본 해상도(=s0, 4000×2000 등 100% 해상도 유지)</strong> 스트리밍으로 자동 변환됩니다.
                    </p>
                    <p className="text-[10px] text-[#666666]">
                      * 구글 드라이브 파일의 공유 설정이 <strong>'링크가 있는 모든 사용자 - 뷰어'</strong>로 설정되어 있는지 확인해 주세요.
                    </p>
                  </div>
                ) : (
                  <p className="text-[10px] text-[#888888] mt-1.5">
                    * 구글 드라이브 이미지 공유링크를 넣으시면 자동으로 360 뷰어 스트리밍으로 연동됩니다.
                  </p>
                )}

                {/* Image Live Preview */}
                {formPanoUrl && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-[#888888]">파노라마 이미지 미리보기</span>
                      {testedImageDims && (
                        <span className="text-[10px] font-mono text-[#9E7B5C]">
                          해상도: {testedImageDims.width} × {testedImageDims.height}
                        </span>
                      )}
                    </div>
                    <div className="relative aspect-[2/1] w-full max-h-[120px] bg-[#111111] border border-[#E0E0E0] overflow-hidden flex items-center justify-center">
                      <img
                        src={resolvedPreviewUrl}
                        alt="파노라마 미리보기"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[#EAEAEA]">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRoom(null);
                    setIsAddingNew(false);
                  }}
                  className="px-4 py-2 text-[#666666] hover:bg-[#F5F5F5] transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111111] text-white hover:bg-[#9E7B5C] transition-colors font-medium"
                >
                  {isAddingNew ? '새 공간 등록' : '변경사항 저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
