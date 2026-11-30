import React, { useState, useEffect } from 'react';
import { Project, ProjectStatus } from '../types';
import { sampleFloorPlanHannams } from '../data/projects';
import {
  X,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Image as ImageIcon,
  Check,
} from 'lucide-react';
import {
  resolveImageUrl,
  isGoogleDriveUrl,
  isGoogleDriveFolder,
} from '../utils/googleDrive';

interface ProjectFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (project: Project) => void;
  initialProject?: Project | null;
  onDeleteProject?: (projectId: string) => void;
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialProject,
  onDeleteProject,
}) => {
  const isEditing = !!initialProject;

  const [title, setTitle] = useState('');
  const [subTitle, setSubTitle] = useState('');
  const [year, setYear] = useState('');
  const [indexNumber, setIndexNumber] = useState('');
  const [location, setLocation] = useState('');
  const [py, setPy] = useState('');
  const [spaceType, setSpaceType] = useState('');
  const [period, setPeriod] = useState('');

  // Thumbnail states
  const [thumbnailInput, setThumbnailInput] = useState('');
  const [thumbnailStatus, setThumbnailStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Floor plan states
  const [floorPlanInput, setFloorPlanInput] = useState('');
  const [floorPlanStatus, setFloorPlanStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [floorPlanSource, setFloorPlanSource] = useState<string>(sampleFloorPlanHannams);

  useEffect(() => {
    if (initialProject) {
      setTitle(initialProject.title);
      setSubTitle(initialProject.subTitle);
      setYear(initialProject.year);
      setIndexNumber(initialProject.indexNumber);
      setLocation(initialProject.location);
      const foundNum = (initialProject.area || '').match(/\d+/);
      setPy(initialProject.py || (foundNum ? `${foundNum[0]}PY` : '67PY'));
      setSpaceType(initialProject.spaceType);
      setPeriod(initialProject.period || '');

      // Thumbnail init
      const initThumb = initialProject.thumbnail || '';
      setThumbnailInput(initThumb);
      setThumbnailStatus(initThumb ? 'loading' : 'idle');

      // Floor plan init
      const initFloor = initialProject.floorPlanImage || sampleFloorPlanHannams;
      setFloorPlanSource(initFloor);
      if (initFloor === sampleFloorPlanHannams) {
        setFloorPlanInput('');
        setFloorPlanStatus('idle');
      } else if (initFloor.startsWith('data:')) {
        setFloorPlanInput('[내 PC 업로드 평면도]');
        setFloorPlanStatus('success');
      } else {
        setFloorPlanInput(initFloor);
        setFloorPlanStatus('loading');
      }
    } else {
      setTitle('');
      setSubTitle('');
      setYear('');
      setIndexNumber('');
      setLocation('');
      setPy('');
      setSpaceType('');
      setPeriod('');

      setThumbnailInput('');
      setThumbnailStatus('idle');

      setFloorPlanSource(sampleFloorPlanHannams);
      setFloorPlanInput('');
      setFloorPlanStatus('idle');
    }
  }, [initialProject, isOpen]);

  if (!isOpen) return null;

  // Thumbnail handlers
  const handleThumbnailInputChange = (val: string) => {
    setThumbnailInput(val);
    const resolved = resolveImageUrl(val.trim());
    if (resolved) {
      setThumbnailStatus('loading');
    } else {
      setThumbnailStatus('idle');
    }
  };

  // Floor plan handlers
  const handleFloorPlanInputChange = (val: string) => {
    setFloorPlanInput(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setFloorPlanSource(sampleFloorPlanHannams);
      setFloorPlanStatus('idle');
      return;
    }
    const resolved = resolveImageUrl(trimmed);
    setFloorPlanSource(resolved);
    setFloorPlanStatus('loading');
  };

  const handleResetFloorPlan = () => {
    setFloorPlanSource(sampleFloorPlanHannams);
    setFloorPlanInput('');
    setFloorPlanStatus('idle');
  };

  // Computed resolved preview URLs
  const resolvedThumbnail = resolveImageUrl(thumbnailInput.trim());
  const isThumbGDrive = isGoogleDriveUrl(thumbnailInput);
  const isThumbFolder = isGoogleDriveFolder(thumbnailInput);

  const resolvedFloorPlan = resolveImageUrl(floorPlanSource) || sampleFloorPlanHannams;
  const isFloorGDrive = isGoogleDriveUrl(floorPlanInput);
  const isFloorFolder = isGoogleDriveFolder(floorPlanInput);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const resolvedPy = py.trim() || '67PY';
    const finalThumbnail =
      resolveImageUrl(thumbnailInput.trim()) ||
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80';
    const finalFloorPlan =
      resolveImageUrl(floorPlanSource) || sampleFloorPlanHannams;

    const preservedStatus: ProjectStatus = initialProject?.status || '공사 진행 중';

    const savedProject: Project = initialProject
      ? {
          ...initialProject,
          title,
          subTitle,
          year,
          indexNumber,
          status: preservedStatus,
          location,
          area: resolvedPy,
          py: resolvedPy,
          spaceType,
          period: period.trim(),
          designer: initialProject.designer || '',
          concept: initialProject.concept || '',
          thumbnail: finalThumbnail,
          floorPlanImage: finalFloorPlan,
        }
      : {
          id: `proj-${Date.now()}`,
          indexNumber: indexNumber || '04',
          year: year || '2026',
          title: title || '신규 현장 프로젝트',
          subTitle: subTitle || 'New Interior Architecture Project',
          status: preservedStatus,
          location,
          area: resolvedPy,
          py: resolvedPy,
          spaceType,
          period: period.trim(),
          designer: '',
          concept: '',
          thumbnail: finalThumbnail,
          floorPlanImage: finalFloorPlan,
          rooms: [
            {
              id: `room-${Date.now()}-1`,
              code: '01',
              name: '거실 메인 뷰',
              enName: 'Main Living Room',
              description: '미니멀 직선미와 와이드 창호가 돋보이는 거실 뷰',
              panoramaUrl: '/panoramas/living.jpg',
              floorPlanCoords: { x: 46, y: 35 },
            },
            {
              id: `room-${Date.now()}-2`,
              code: '02',
              name: '주방 & 다이닝',
              enName: 'Kitchen & Dining Area',
              description: '통 세라믹 아일랜드와 맞춤 수납장이 설치된 다이닝 공간',
              panoramaUrl: '/panoramas/kitchen.jpg',
              floorPlanCoords: { x: 79, y: 34 },
            },
          ],
          materials: [],
        };

    onSave(savedProject);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-2xl max-h-[92vh] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between bg-[#FAFAFA]">
          <div>
            <span className="text-[11px] font-mono text-[#9E7B5C] font-semibold tracking-widest uppercase">
              PROJECT REGISTRY
            </span>
            <h3 className="text-base font-bold text-[#111111]">
              {isEditing ? '현장 프로젝트 정보 수정' : '신규 현장 프로젝트 등록'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-[#666666] hover:text-[#111111] p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#666666] mb-1 font-mono">색인 번호</label>
              <input
                type="text"
                value={indexNumber}
                onChange={(e) => setIndexNumber(e.target.value)}
                className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-[#666666] mb-1 font-mono">연도 (Year)</label>
              <input
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[#666666] mb-1">현장 프로젝트명 (한글 타이틀)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none text-sm font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-[#666666] mb-1">영문 서브타이틀</label>
            <input
              type="text"
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#666666] mb-1">현장 위치 / 소재지</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[#666666] mb-1">공간 유형 (용도)</label>
              <input
                type="text"
                value={spaceType}
                onChange={(e) => setSpaceType(e.target.value)}
                className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[#666666] mb-1">표기 평수 (PY)</label>
              <input
                type="text"
                value={py}
                onChange={(e) => setPy(e.target.value)}
                className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-[#666666] mb-1">착공일 (년/월)</label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono"
                required
              />
            </div>
          </div>

          {/* 1. 대표 썸네일 이미지 입력 및 실시간 프리뷰 */}
          <div className="pt-2 border-t border-[#F0F0F0]">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[#111111] font-semibold flex items-center space-x-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#9E7B5C]" />
                <span>대표 썸네일 이미지 (구글 드라이브 URL)</span>
              </label>
            </div>
            <input
              type="text"
              value={thumbnailInput}
              onChange={(e) => handleThumbnailInputChange(e.target.value)}
              className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono text-[11px] focus:border-[#9E7B5C] transition-colors"
              required
            />

            {/* Google Drive Status Badges */}
            {isThumbFolder && (
              <p className="mt-1 text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 border border-amber-200 flex items-center">
                <AlertCircle className="w-3 h-3 mr-1 shrink-0" />
                구글 드라이브 폴더 링크입니다. 개별 이미지 파일의 공유 링크를 넣어주세요.
              </p>
            )}
            {isThumbGDrive && !isThumbFolder && (
              <p className="mt-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 border border-emerald-200 flex items-center">
                <Check className="w-3 h-3 mr-1 shrink-0" />
                구글 드라이브 링크가 감지되어 고화질 웹 스트리밍 주소로 자동 변환되었습니다.
              </p>
            )}

            {/* Live Thumbnail Preview Box */}
            {resolvedThumbnail && (
              <div className="mt-2 p-2.5 bg-[#FAF9F7] border border-[#E8E6E1] flex items-start space-x-3">
                <div className="relative w-20 h-24 shrink-0 bg-[#EEEEEE] overflow-hidden border border-[#D5D0C6] flex items-center justify-center">
                  <img
                    src={resolvedThumbnail}
                    alt="썸네일 미리보기"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onLoad={() => setThumbnailStatus('success')}
                    onError={() => setThumbnailStatus('error')}
                  />
                  {thumbnailStatus === 'loading' && (
                    <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-[10px] text-[#666666]">
                      확인 중...
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 text-[11px] space-y-1">
                  <div className="flex items-center space-x-1.5">
                    {thumbnailStatus === 'success' && (
                      <span className="inline-flex items-center text-emerald-700 font-semibold text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> 이미지 정상 확인
                      </span>
                    )}
                    {thumbnailStatus === 'error' && (
                      <span className="inline-flex items-center text-rose-700 font-semibold text-xs">
                        <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" /> 이미지를 불러올 수 없습니다 (엑박 방지 안내)
                      </span>
                    )}
                    {thumbnailStatus === 'loading' && (
                      <span className="text-[#666666] font-medium">이미지 불러오는 중...</span>
                    )}
                  </div>

                  {thumbnailStatus === 'error' ? (
                    <div className="text-[10px] text-rose-800 space-y-1 leading-relaxed bg-rose-50 p-2 border border-rose-200">
                      <p className="font-bold">• 구글 드라이브 링크 시 확인 사항:</p>
                      <p className="text-[10px]">
                        구글 드라이브에서 해당 사진 우클릭 → <strong>공유</strong> → 일반 액세스를 <strong>'링크가 있는 모든 사용자'</strong>로 변경 후 링크를 복사해주세요.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[10px] text-[#777777] break-all line-clamp-2">
                      {resolvedThumbnail}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. 현장 평면도 이미지 입력 및 실시간 프리뷰 */}
          <div className="pt-2 border-t border-[#F0F0F0]">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[#111111] font-semibold flex items-center space-x-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#9E7B5C]" />
                <span>현장 평면도 이미지 (구글 드라이브 URL)</span>
              </label>
              {floorPlanSource !== sampleFloorPlanHannams && (
                <button
                  type="button"
                  onClick={handleResetFloorPlan}
                  className="cursor-pointer text-[11px] text-[#666666] hover:text-[#111111] flex items-center space-x-1 px-1.5 py-0.5 transition-colors"
                  title="기본 샘플 건축 평면도로 초기화"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>샘플도면 리셋</span>
                </button>
              )}
            </div>
            <input
              type="text"
              value={floorPlanInput}
              onChange={(e) => handleFloorPlanInputChange(e.target.value)}
              className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono text-[11px] focus:border-[#9E7B5C] transition-colors"
            />

            {/* Google Drive Status Badges */}
            {isFloorFolder && (
              <p className="mt-1 text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 border border-amber-200 flex items-center">
                <AlertCircle className="w-3 h-3 mr-1 shrink-0" />
                구글 드라이브 폴더 링크입니다. 개별 이미지 파일의 공유 링크를 넣어주세요.
              </p>
            )}
            {isFloorGDrive && !isFloorFolder && (
              <p className="mt-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 border border-emerald-200 flex items-center">
                <Check className="w-3 h-3 mr-1 shrink-0" />
                구글 드라이브 평면도 링크가 감지되어 고화질 웹 스트리밍 주소로 자동 변환되었습니다.
              </p>
            )}

            {/* Live Floor Plan Preview Box */}
            <div className="mt-2 p-2.5 bg-[#FAF9F7] border border-[#E8E6E1] flex items-start space-x-3">
              <div className="relative w-28 h-20 shrink-0 bg-[#FFFFFF] overflow-hidden border border-[#D5D0C6] flex items-center justify-center p-1">
                <img
                  src={resolvedFloorPlan}
                  alt="평면도 미리보기"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                  onLoad={() => setFloorPlanStatus('success')}
                  onError={(e) => {
                    setFloorPlanStatus('error');
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = sampleFloorPlanHannams;
                  }}
                />
                {floorPlanStatus === 'loading' && (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-[10px] text-[#666666]">
                    확인 중...
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 text-[11px] space-y-1">
                <div className="flex items-center space-x-1.5">
                  {floorPlanStatus === 'success' && (
                    <span className="inline-flex items-center text-emerald-700 font-semibold text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> 평면도 도면 정상 로드
                    </span>
                  )}
                  {floorPlanStatus === 'error' && (
                    <span className="inline-flex items-center text-amber-700 font-semibold text-xs">
                      <AlertCircle className="w-3.5 h-3.5 mr-1 text-amber-600" /> 도면 불러오기 실패 (기본 샘플 도면으로 자동 대체됨)
                    </span>
                  )}
                  {floorPlanStatus === 'idle' && (
                    <span className="text-[#666666] font-medium">
                      {floorPlanSource === sampleFloorPlanHannams
                        ? '기본 건축 샘플 도면 적용 중 (링크 입력 시 변경 가능)'
                        : '평면도 설정 완료'}
                    </span>
                  )}
                  {floorPlanStatus === 'loading' && (
                    <span className="text-[#666666] font-medium">도면 불러오는 중...</span>
                  )}
                </div>

                {floorPlanStatus === 'error' ? (
                  <div className="text-[10px] text-amber-800 space-y-1 leading-relaxed bg-amber-50 p-2 border border-amber-200">
                    <p className="font-bold">• 구글 드라이브 링크 시 확인 사항:</p>
                    <p className="text-[10px]">
                      구글 드라이브 파일 공유를 <strong>'링크가 있는 모든 사용자'</strong>로 설정해야 웹에서 도면을 불러올 수 있습니다.
                    </p>
                  </div>
                ) : (
                  <p className="text-[10px] text-[#777777] break-all line-clamp-2">
                    {floorPlanSource === sampleFloorPlanHannams
                      ? '기본 제공되는 고급 건축 평면도 벡터 도면'
                      : resolvedFloorPlan}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#EAEAEA]">
            <div>
              {isEditing && initialProject && onDeleteProject && (
                <button
                  type="button"
                  onClick={() => onDeleteProject(initialProject.id)}
                  className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>현장 삭제</span>
                </button>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[#666666] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#111111] text-white hover:bg-[#9E7B5C] transition-colors font-medium cursor-pointer"
              >
                {isEditing ? '변경사항 저장' : '현장 등록 완료'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
