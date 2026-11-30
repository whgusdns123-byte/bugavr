import React, { useState, useRef, useEffect } from 'react';
import { Project } from '../types';
import {
  Plus,
  Trash2,
  Camera,
  X,
  Upload,
  Check,
  CheckCircle2,
  AlertCircle,
  Link2,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  resolveImageUrl,
  isGoogleDriveUrl,
  isGoogleDriveFolder,
} from '../utils/googleDrive';

interface ProjectListProps {
  projects: Project[];
  onSelectProject: (projectId: string) => void;
  isAdminMode: boolean;
  onOpenCreateModal: () => void;
  onDeleteProject?: (projectId: string) => void;
  onUpdateThumbnail?: (projectId: string, newThumbnail: string) => void;
  onMoveProject?: (projectId: string, direction: 'prev' | 'next') => void;
}

const readFileAsOptimizedDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
    reader.onload = () => {
      const rawDataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1200;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
};

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  onSelectProject,
  isAdminMode,
  onOpenCreateModal,
  onDeleteProject,
  onUpdateThumbnail,
  onMoveProject,
}) => {
  const [editingThumbProject, setEditingThumbProject] = useState<Project | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [uploadError, setUploadError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editingThumbProject) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingThumbProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingThumbProject]);

  const openThumbnailModal = (project: Project) => {
    setEditingThumbProject(project);
    setUploadError('');
    if (project.thumbnail && project.thumbnail.startsWith('data:')) {
      setUrlInput('');
      setUploadedDataUrl(project.thumbnail);
      setUploadedFileName('현재 등록된 로컬 이미지');
      setPreviewStatus('success');
    } else {
      setUrlInput(project.thumbnail || '');
      setUploadedDataUrl(null);
      setUploadedFileName('');
      setPreviewStatus(project.thumbnail ? 'loading' : 'idle');
    }
  };

  const closeThumbnailModal = () => {
    setEditingThumbProject(null);
    setUrlInput('');
    setUploadedDataUrl(null);
    setUploadedFileName('');
    setPreviewStatus('idle');
    setUploadError('');
  };

  const handleUrlInputChange = (val: string) => {
    setUrlInput(val);
    setUploadedDataUrl(null);
    setUploadedFileName('');
    setUploadError('');
    const resolved = resolveImageUrl(val.trim());
    setPreviewStatus(resolved ? 'loading' : 'idle');
  };

  const handleLocalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('이미지 파일(JPG, PNG, WebP 등)만 업로드할 수 있습니다.');
      return;
    }
    try {
      setUploadError('');
      setPreviewStatus('loading');
      const dataUrl = await readFileAsOptimizedDataUrl(file);
      setUploadedDataUrl(dataUrl);
      setUploadedFileName(file.name);
      setUrlInput('');
      setPreviewStatus('success');
    } catch {
      setUploadError('이미지를 불러오는 중 오류가 발생했습니다.');
      setPreviewStatus('error');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const resolvedPreviewUrl = uploadedDataUrl || resolveImageUrl(urlInput.trim());
  const isThumbGDrive = !uploadedDataUrl && isGoogleDriveUrl(urlInput);
  const isThumbFolder = !uploadedDataUrl && isGoogleDriveFolder(urlInput);

  const handleSaveThumbnail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingThumbProject || !onUpdateThumbnail) return;
    const finalThumbnail = uploadedDataUrl || resolveImageUrl(urlInput.trim());
    if (!finalThumbnail || isThumbFolder) return;
    onUpdateThumbnail(editingThumbProject.id, finalThumbnail);
    closeThumbnailModal();
  };

  const getPyString = (p: Project) => {
    if (p.py) return p.py;
    const match = p.area.match(/(\d+)평/);
    if (match) return `${match[1]}PY`;
    const numMatch = p.area.match(/\d+/);
    return numMatch ? `${numMatch[0]}PY` : p.area;
  };

  return (
    <div className="pt-3 pb-10 sm:pt-4 sm:pb-12 max-w-[1720px] mx-auto px-3 sm:px-5 lg:px-6 animate-fadeIn">
      {/* 관리자 모드 전용 신규 현장 등록 버튼 */}
      {isAdminMode && (
        <div className="mb-3 flex items-center justify-end">
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-[#111111] text-[#FFFFFF] text-xs font-medium tracking-wider uppercase hover:bg-[#9E7B5C] transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>신규 현장 등록</span>
          </button>
        </div>
      )}

      {/* 현장 카드 그리드 (4열 반응형 - 타이트한 건축 아카이브 갤러리) */}
      {projects.length === 0 ? (
        <div className="text-center py-20 bg-[#FFFFFF] border border-[#EAEAEA] p-8">
          <p className="text-sm text-[#777777]">등록된 프로젝트가 없습니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-2.5 gap-y-5 sm:gap-x-3 sm:gap-y-6">
          {projects.map((project, index) => {
            const isFirst = index === 0;
            const isLast = index === projects.length - 1;

            return (
              <article
                key={project.id}
                onClick={() => onSelectProject(project.id)}
                className="group cursor-pointer flex flex-col"
              >
                {/* 썸네일 이미지 */}
                <div className="relative aspect-[4/5] overflow-hidden bg-[#F2F2F2]">
                  <img
                    src={resolveImageUrl(project.thumbnail) || 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80'}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80';
                    }}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-104"
                    loading="lazy"
                  />

                  {/* 관리자 모드 시 좌측 상단 순서 이동 버튼 (앞으로/뒤로) */}
                  {isAdminMode && onMoveProject && (
                    <div
                      className="absolute top-2 left-2 z-30 flex items-center space-x-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <button
                        type="button"
                        disabled={isFirst}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (!isFirst) onMoveProject(project.id, 'prev');
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                        }}
                        className={`p-1.5 transition-all pointer-events-auto ${
                          isFirst
                            ? 'bg-[#111111]/40 text-white/40 cursor-not-allowed'
                            : 'bg-[#111111]/85 hover:bg-[#9E7B5C] text-white shadow-md cursor-pointer hover:scale-110 active:scale-95'
                        }`}
                        title={isFirst ? '이미 첫 번째 위치입니다' : '앞으로 이동'}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isLast}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (!isLast) onMoveProject(project.id, 'next');
                        }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                        }}
                        className={`p-1.5 transition-all pointer-events-auto ${
                          isLast
                            ? 'bg-[#111111]/40 text-white/40 cursor-not-allowed'
                            : 'bg-[#111111]/85 hover:bg-[#9E7B5C] text-white shadow-md cursor-pointer hover:scale-110 active:scale-95'
                        }`}
                        title={isLast ? '이미 마지막 위치입니다' : '뒤로 이동'}
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* 관리자 모드 시 우측 상단 액션 버튼 (썸네일 변경 + 현장 삭제) */}
                  {isAdminMode && (onUpdateThumbnail || onDeleteProject) && (
                    <div
                      className="absolute top-2 right-2 z-30 flex items-center space-x-1.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      {onUpdateThumbnail && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            openThumbnailModal(project);
                          }}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                          }}
                          className="p-1.5 bg-[#111111]/85 hover:bg-[#9E7B5C] text-white transition-all shadow-md cursor-pointer pointer-events-auto hover:scale-110 active:scale-95"
                          title={`${project.title} 썸네일 변경`}
                        >
                          <Camera className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteProject && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onDeleteProject(project.id);
                          }}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                          }}
                          className="p-1.5 bg-[#111111]/85 hover:bg-rose-600 text-white transition-all shadow-md cursor-pointer pointer-events-auto hover:scale-110 active:scale-95"
                          title={`${project.title} 현장 삭제`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* 하단 심플 정보: 좌측(현장명/년도) + 우측(평수) */}
                <div className="mt-2 flex items-baseline justify-between px-0.5">
                  <div className="space-y-0.5 min-w-0 pr-2">
                    <h2 className="text-[13px] sm:text-[14px] font-medium text-[#111111] group-hover:text-[#9E7B5C] transition-colors truncate">
                      {project.title}
                    </h2>
                    <p className="text-[11px] sm:text-[12px] text-[#777777] font-light font-['Outfit']">
                      {project.year}
                    </p>
                  </div>

                  <span className="text-[12px] sm:text-[13px] text-[#333333] font-['Outfit'] font-normal shrink-0">
                    {getPyString(project)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 관리자 모드 썸네일 빠른 변경 미니 모달 */}
      {editingThumbProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={closeThumbnailModal}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-md shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-[#EAEAEA] flex items-center justify-between bg-[#FAFAFA]">
              <div className="min-w-0 pr-3">
                <span className="text-[10px] font-mono text-[#9E7B5C] font-semibold tracking-widest uppercase block">
                  THUMBNAIL UPDATE
                </span>
                <h3 className="text-sm font-bold text-[#111111] truncate">
                  {editingThumbProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeThumbnailModal}
                className="text-[#666666] hover:text-[#111111] p-1 cursor-pointer shrink-0"
                title="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSaveThumbnail} className="p-5 space-y-4 text-xs">
              {/* URL 입력 (구글 드라이브 링크 자동 변환) */}
              <div className="space-y-1.5">
                <label className="text-[#111111] font-semibold flex items-center space-x-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#9E7B5C]" />
                  <span>이미지 URL / 구글 드라이브 공유 링크</span>
                </label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => handleUrlInputChange(e.target.value)}
                  placeholder="구글 드라이브 공유 링크 또는 이미지 URL 붙여넣기"
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] placeholder-[#AAAAAA] outline-none font-mono text-[11px] focus:border-[#9E7B5C] transition-colors"
                />

                {isThumbFolder && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 border border-amber-200 flex items-center">
                    <AlertCircle className="w-3 h-3 mr-1 shrink-0" />
                    구글 드라이브 폴더 링크입니다. 개별 이미지 파일 링크를 넣어주세요.
                  </p>
                )}
                {isThumbGDrive && !isThumbFolder && (
                  <p className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 border border-emerald-200 flex items-center">
                    <Check className="w-3 h-3 mr-1 shrink-0" />
                    구글 드라이브 링크가 고화질 스트리밍 주소로 자동 변환되었습니다.
                  </p>
                )}
              </div>

              {/* 로컬 파일 업로드 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#666666] font-medium">또는 내 PC에서 이미지 파일 업로드</span>
                  {uploadedFileName && (
                    <span className="text-[11px] text-emerald-700 font-medium truncate max-w-[180px]">
                      {uploadedFileName}
                    </span>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLocalFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 px-3 border border-dashed border-[#CCCCCC] hover:border-[#9E7B5C] bg-[#FAFAFA] hover:bg-[#FAF7F2] text-[#444444] hover:text-[#111111] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#9E7B5C]" />
                  <span>로컬 이미지 파일 선택</span>
                </button>
                {uploadError && (
                  <p className="text-[11px] text-rose-600">{uploadError}</p>
                )}
              </div>

              {/* 실시간 썸네일 미리보기 */}
              {resolvedPreviewUrl && (
                <div className="p-2.5 bg-[#FAF9F7] border border-[#E8E6E1] flex items-start space-x-3">
                  <div className="relative w-20 aspect-[4/5] shrink-0 bg-[#EEEEEE] overflow-hidden border border-[#D5D0C6] flex items-center justify-center">
                    <img
                      src={resolvedPreviewUrl}
                      alt="썸네일 미리보기"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onLoad={() => setPreviewStatus('success')}
                      onError={() => setPreviewStatus('error')}
                    />
                    {previewStatus === 'loading' && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-[10px] text-[#666666]">
                        확인 중...
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 text-[11px] space-y-1">
                    <div className="flex items-center space-x-1.5">
                      {previewStatus === 'success' && (
                        <span className="inline-flex items-center text-emerald-700 font-semibold text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> 이미지 정상 확인
                        </span>
                      )}
                      {previewStatus === 'error' && (
                        <span className="inline-flex items-center text-rose-700 font-semibold text-xs">
                          <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" /> 이미지 불러오기 실패
                        </span>
                      )}
                      {previewStatus === 'loading' && (
                        <span className="text-[#666666] font-medium">이미지 불러오는 중...</span>
                      )}
                    </div>

                    {previewStatus === 'error' ? (
                      <p className="text-[10px] text-rose-800 leading-relaxed bg-rose-50 p-2 border border-rose-200">
                        구글 드라이브 공유 설정을 <strong>&apos;링크가 있는 모든 사용자&apos;</strong>로 변경한 뒤 링크를 복사해 주세요.
                      </p>
                    ) : (
                      <p className="text-[10px] text-[#777777] break-all line-clamp-2">
                        {uploadedDataUrl
                          ? `로컬 업로드 이미지 (${uploadedFileName || '적용 준비 완료'})`
                          : resolvedPreviewUrl}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[#EAEAEA]">
                <button
                  type="button"
                  onClick={closeThumbnailModal}
                  className="px-4 py-2 text-[#666666] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={!resolvedPreviewUrl || isThumbFolder}
                  className="px-4 py-2 bg-[#111111] text-white hover:bg-[#9E7B5C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer"
                >
                  변경 저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
