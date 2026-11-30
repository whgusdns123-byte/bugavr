/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Project } from './types';
import { initialProjects } from './data/projects';
import { Header } from './components/Header';
import { ProjectList } from './components/ProjectList';
import { ProjectDetail } from './components/ProjectDetail';
import { ProjectFormModal } from './components/ProjectFormModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import {
  isCloudSyncConfigured,
  fetchProjectsFromCloud,
  saveProjectsToCloud,
} from './utils/cloudSync';
import {
  ArrowUp,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CloudOff,
} from 'lucide-react';

// Helper to detect and discard legacy dummy/mock projects
const isLegacyDummyProject = (p: Project): boolean => {
  const dummyTitles = ['롯데갤러리움 센텀', '이안해운대파일론', '동래 SK뷰 2차'];
  return (
    dummyTitles.some((dt) => p.title.includes(dt)) ||
    p.id === 'proj-02' ||
    p.id === 'proj-03'
  );
};

// Normalize loaded project room URLs to avoid transient blob links
const sanitizeLoadedProjects = (list: Project[]): Project[] => {
  const codeStaticMap: Record<string, string> = {
    '01': '/panoramas/living.jpg',
    '02': '/panoramas/kitchen.jpg',
    '03': '/panoramas/bedroom.jpg',
    '04': '/panoramas/entrance.jpg',
    '05': '/panoramas/bath.jpg',
  };
  return list
    .filter((p) => p && typeof p === 'object' && !isLegacyDummyProject(p))
    .map((p: Project) => ({
      ...p,
      rooms: Array.isArray(p.rooms)
        ? p.rooms.map((r) => {
            const isTransient = !r.panoramaUrl || r.panoramaUrl.startsWith('blob:');
            if (isTransient) {
              return {
                ...r,
                panoramaUrl: codeStaticMap[r.code] || '/panoramas/living.jpg',
              };
            }
            return r;
          })
        : [],
    }));
};

const loadLocalFallbackProjects = (): Project[] => {
  try {
    const saved = localStorage.getItem('buga_vr_projects_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = sanitizeLoadedProjects(parsed);
        if (sanitized.length > 0) {
          return sanitized;
        }
      }
    }
  } catch {
    // fallback
  }
  return initialProjects;
};

type SyncToastState = {
  status: 'saving' | 'saved' | 'local' | 'error';
  message: string;
} | null;

export default function App() {
  const cloudConfigured = isCloudSyncConfigured();

  // Load local/initial fallback immediately; if cloud URL is configured, hydrate via GET on mount
  const [projects, setProjects] = useState<Project[]>(loadLocalFallbackProjects);
  const [isInitialCloudLoading, setIsInitialCloudLoading] = useState<boolean>(cloudConfigured);

  // Active view: null = ProjectList (Screen 1), string = ProjectDetail (Screen 2)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  // Studio Admin / Edit Mode toggle
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);

  // Modals
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  // Cloud save toast feedback
  const [syncToast, setSyncToast] = useState<SyncToastState>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveDebounceRef = useRef<number | null>(null);
  const saveRequestIdRef = useRef<number>(0);
  const latestProjectsRef = useRef<Project[]>(projects);

  useEffect(() => {
    latestProjectsRef.current = projects;
  }, [projects]);

  const showToast = useCallback((next: SyncToastState, autoHideMs?: number) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setSyncToast(next);
    if (next && autoHideMs) {
      toastTimerRef.current = window.setTimeout(() => {
        setSyncToast(null);
      }, autoHideMs);
    }
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (saveDebounceRef.current) window.clearTimeout(saveDebounceRef.current);
    };
  }, []);

  // Fetch latest projects from Google Apps Script Web App on initial page load
  useEffect(() => {
    if (!cloudConfigured) {
      setIsInitialCloudLoading(false);
      return;
    }

    let cancelled = false;
    setIsInitialCloudLoading(true);

    fetchProjectsFromCloud()
      .then((result) => {
        if (cancelled) return;
        if (!result.empty && Array.isArray(result.projects)) {
          const sanitized = sanitizeLoadedProjects(result.projects);
          setProjects(sanitized);
          try {
            localStorage.setItem('buga_vr_projects_v2', JSON.stringify(sanitized));
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('Cloud fetch failed; using fallback project data:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setIsInitialCloudLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cloudConfigured]);

  // Persist to localStorage whenever projects change
  useEffect(() => {
    if (isInitialCloudLoading) return;
    try {
      localStorage.setItem('buga_vr_projects_v2', JSON.stringify(projects));
    } catch {
      // ignore
    }
  }, [projects, isInitialCloudLoading]);

  // Auto-sync client's registered/modified projects to server source code in dev
  useEffect(() => {
    if (isInitialCloudLoading) return;
    if (projects.length > 0) {
      fetch('/api/sync-projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projects),
      }).catch(() => {
        // silently ignore in production/offline
      });
    }
  }, [projects, isInitialCloudLoading]);

  // Save projects to Google Sheets (debounced to coalesce rapid clicks like reordering)
  const triggerCloudSave = useCallback(
    (nextProjects: Project[]) => {
      if (!isCloudSyncConfigured()) {
        showToast(
          {
            status: 'local',
            message: '로컬 저장 완료 (구글 시트 URL 미설정)',
          },
          2800
        );
        return;
      }

      if (saveDebounceRef.current) {
        window.clearTimeout(saveDebounceRef.current);
      }

      const requestId = ++saveRequestIdRef.current;
      showToast({ status: 'saving', message: '클라우드 저장 중...' });

      saveDebounceRef.current = window.setTimeout(async () => {
        try {
          await saveProjectsToCloud(nextProjects);
          if (requestId === saveRequestIdRef.current) {
            showToast({ status: 'saved', message: '저장 완료' }, 2400);
          }
        } catch (err) {
          console.error('Failed to save projects to Google Sheets:', err);
          if (requestId === saveRequestIdRef.current) {
            showToast(
              {
                status: 'error',
                message: '클라우드 저장 실패 · 다시 시도해 주세요',
              },
              5000
            );
          }
        }
      }, 220);
    },
    [showToast]
  );

  // Unified helper for all admin project mutations (StrictMode-safe)
  const commitProjectsChange = useCallback(
    (updater: (prev: Project[]) => Project[]) => {
      const prev = latestProjectsRef.current;
      const next = updater(prev);
      if (next !== prev) {
        latestProjectsRef.current = next;
        setProjects(next);
        triggerCloudSave(next);
      }
    },
    [triggerCloudSave]
  );

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  const handleCreateProject = (newProject: Project) => {
    commitProjectsChange((prev) => [newProject, ...prev]);
    setActiveProjectId(newProject.id);
  };

  const handleUpdateProject = (updated: Project) => {
    commitProjectsChange((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  const handleUpdateProjectThumbnail = (projectId: string, newThumbnail: string) => {
    commitProjectsChange((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, thumbnail: newThumbnail } : p))
    );
  };

  const handleMoveProject = (projectId: string, direction: 'prev' | 'next') => {
    commitProjectsChange((prev) => {
      const idx = prev.findIndex((p) => p.id === projectId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'prev' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (target) {
      setProjectToDelete(target);
    }
  };

  const handleConfirmDeleteProject = (projectId: string) => {
    commitProjectsChange((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
    }
    setProjectToDelete(null);
    setIsEditModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col font-sans selection:bg-[#9E7B5C]/20 selection:text-[#111111]">
      {/* 1. Header */}
      <Header
        isAdminMode={isAdminMode}
        setIsAdminMode={setIsAdminMode}
        onRequestAdminLogin={() => setIsAdminLoginModalOpen(true)}
        activeProjectTitle={activeProject ? activeProject.title : undefined}
        onNavigateHome={() => setActiveProjectId(null)}
      />

      {/* 2. Main Content View Router */}
      <main className="flex-1 bg-[#FFFFFF]">
        {isInitialCloudLoading ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3 text-[#666666] animate-fadeIn">
            <Loader2 className="w-6 h-6 text-[#9E7B5C] animate-spin" />
            <p className="text-xs font-mono tracking-wider text-[#777777]">
              아카이브 데이터를 불러오는 중...
            </p>
          </div>
        ) : activeProjectId && activeProject ? (
          /* 화면 2: 현장 상세 뷰 (3D VR 뷰어 & 인터랙션) */
          <ProjectDetail
            project={activeProject}
            allProjects={projects}
            onBackToList={() => setActiveProjectId(null)}
            onSelectProject={(id) => setActiveProjectId(id)}
            isAdminMode={isAdminMode}
            onUpdateProject={handleUpdateProject}
            onOpenEditProjectModal={() => setIsEditModalOpen(true)}
            onDeleteProject={handleDeleteProject}
          />
        ) : (
          /* 화면 1: 프로젝트 아카이브 리스트 (목록 뷰) */
          <ProjectList
            projects={projects}
            onSelectProject={(id) => {
              setActiveProjectId(id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            isAdminMode={isAdminMode}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
            onDeleteProject={handleDeleteProject}
            onUpdateThumbnail={handleUpdateProjectThumbnail}
            onMoveProject={handleMoveProject}
          />
        )}
      </main>

      {/* 3. Footer (Slim & Minimal Black Bar) */}
      <footer className="mt-3 sm:mt-4 bg-[#111111] text-white py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            {/* Left: Brand & Business Info */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#777777]">
              <span className="font-bold tracking-[0.16em] text-white uppercase font-['Outfit']">
                BUGA DESIGN STUDIO
              </span>
              <span className="text-[#333333]">|</span>
              <span>대표 박상인</span>
              <span className="text-[#333333]">|</span>
              <span>사업자등록번호 237-01-00685</span>
              <span className="text-[#333333]">|</span>
              <span>부산 해운대구 양운로 88 쌍용플래티넘트윈 102동 205호</span>
              <span className="text-[#333333]">|</span>
              <span>boogadesign@naver.com</span>
              <span className="text-[#333333]">|</span>
              <span>&copy; 2026</span>
            </div>

            {/* Right: Social Links & Scroll Top */}
            <div className="flex items-center space-x-4 shrink-0 text-xs">
              <a
                href="https://blog.naver.com/booga_no1"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#888888] hover:text-white transition-colors lowercase"
              >
                blog
              </a>
              <a
                href="https://www.instagram.com/bugadesign25/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#888888] hover:text-white transition-colors lowercase"
              >
                instagram
              </a>
              <a
                href="https://youtube.com/@bugad-h9t?si=xunSCW5elu3viLTC"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#888888] hover:text-white transition-colors lowercase"
              >
                youtube
              </a>
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="w-6 h-6 border border-[#333333] hover:border-[#666666] flex items-center justify-center text-white/70 hover:text-white transition-colors ml-1"
                title="맨 위로 이동"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AdminLoginModal
        isOpen={isAdminLoginModalOpen}
        onClose={() => setIsAdminLoginModalOpen(false)}
        onSuccess={() => setIsAdminMode(true)}
      />

      <ProjectFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={handleCreateProject}
      />

      {activeProject && (
        <ProjectFormModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleUpdateProject}
          initialProject={activeProject}
          onDeleteProject={handleDeleteProject}
        />
      )}

      {/* 현장 삭제 인앱 확인 모달 (브라우저 confirm 차단 방지) */}
      {projectToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setProjectToDelete(null)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-sm shadow-2xl p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-[#111111]">현장 삭제 확인</h3>
                <p className="text-[11px] font-mono text-[#888888] truncate">{projectToDelete.title}</p>
              </div>
            </div>

            <p className="text-xs text-[#555555] leading-relaxed">
              정말로 <strong className="text-[#111111]">[{projectToDelete.title}]</strong> 현장을 삭제하시겠습니까?<br />
              <span className="text-rose-600 font-medium">삭제된 현장 데이터는 복구할 수 없습니다.</span>
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#F0F0F0]">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                className="px-4 py-2 text-xs font-medium text-[#666666] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDeleteProject(projectToDelete.id)}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-xs cursor-pointer"
              >
                삭제 확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 클라우드 저장 상태 토스트 알림 */}
      {syncToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center space-x-2.5 px-3.5 py-2.5 text-xs shadow-xl border animate-fadeIn ${
            syncToast.status === 'error'
              ? 'bg-rose-950/95 text-white border-rose-700'
              : 'bg-[#111111]/95 text-white border-[#333333]'
          }`}
        >
          {syncToast.status === 'saving' && (
            <Loader2 className="w-3.5 h-3.5 text-[#9E7B5C] animate-spin shrink-0" />
          )}
          {syncToast.status === 'saved' && (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          {syncToast.status === 'local' && (
            <CloudOff className="w-3.5 h-3.5 text-[#AAAAAA] shrink-0" />
          )}
          {syncToast.status === 'error' && (
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          )}
          <span className="font-medium tracking-tight">{syncToast.message}</span>
          {syncToast.status === 'error' && (
            <button
              type="button"
              onClick={() => triggerCloudSave(latestProjectsRef.current)}
              className="ml-1 px-2 py-0.5 text-[11px] bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              재시도
            </button>
          )}
        </div>
      )}
    </div>
  );
}
