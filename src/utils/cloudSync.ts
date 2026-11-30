import { Project } from '../types';

/**
 * ============================================================================
 * Google Apps Script 웹 앱 URL 설정
 * ----------------------------------------------------------------------------
 * 구글 스프레드시트 [확장 프로그램 > Apps Script]에서 배포한 웹 앱 URL
 * (https://script.google.com/macros/s/.../exec)을 아래 따옴표 안에 붙여넣으세요.
 * (또는 Vercel 환경변수 VITE_GAS_WEB_APP_URL 로도 설정 가능합니다.)
 * ============================================================================
 */
export const GAS_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbximGBbYYX194Dos4RN2ULrJll_FEmEnCNq7TiGQFCMzbacmO17hN4XPkWZdEEObvyt/exec';

export function getCloudSyncUrl(): string {
  const direct = GAS_WEB_APP_URL.trim();
  if (direct) return direct;
  const envUrl = (import.meta.env.VITE_GAS_WEB_APP_URL as string | undefined)?.trim();
  return envUrl || '';
}

export function isCloudSyncConfigured(): boolean {
  const url = getCloudSyncUrl();
  return url.startsWith('http://') || url.startsWith('https://');
}

export interface CloudLoadResult {
  projects: Project[] | null;
  empty?: boolean;
  updatedAt?: string;
}

/**
 * Google Apps Script 웹 앱에서 최신 프로젝트 목록을 불러옵니다 (GET).
 */
export async function fetchProjectsFromCloud(): Promise<CloudLoadResult> {
  const url = getCloudSyncUrl();
  if (!url) {
    return { projects: null, empty: true };
  }

  // 캐시 방지를 위한 타임스탬프 쿼리 추가
  const separator = url.includes('?') ? '&' : '?';
  const requestUrl = `${url}${separator}t=${Date.now()}`;

  const response = await fetch(requestUrl, {
    method: 'GET',
    redirect: 'follow',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const text = await response.text();
  if (!text || !text.trim()) {
    return { projects: null, empty: true };
  }

  const parsed = JSON.parse(text);

  // 응답 형식 1: { ok: true, empty: true, projects: null }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    if (parsed.empty === true || parsed.projects === null) {
      return { projects: null, empty: true, updatedAt: parsed.updatedAt };
    }
    if (Array.isArray(parsed.projects)) {
      return {
        projects: parsed.projects as Project[],
        empty: false,
        updatedAt: parsed.updatedAt,
      };
    }
    if (parsed.ok === false) {
      throw new Error(parsed.error || '구글 시트 데이터를 불러오지 못했습니다.');
    }
  }

  // 응답 형식 2: Project[] 배열 직접 반환
  if (Array.isArray(parsed)) {
    return {
      projects: parsed as Project[],
      empty: parsed.length === 0,
    };
  }

  return { projects: null, empty: true };
}

export interface CloudSaveResult {
  ok: boolean;
  updatedAt?: string;
  error?: string;
}

/**
 * 전체 프로젝트 JSON 배열을 Google Apps Script 웹 앱으로 전송해 영구 저장합니다 (POST).
 * CORS Preflight(OPTIONS)를 방지하기 위해 Apps Script 표준 text/plain 헤더를 사용합니다.
 */
export async function saveProjectsToCloud(projects: Project[]): Promise<CloudSaveResult> {
  const url = getCloudSyncUrl();
  if (!url) {
    return { ok: false, error: 'NOT_CONFIGURED' };
  }

  const payload = JSON.stringify({
    action: 'save',
    projects,
    updatedAt: new Date().toISOString(),
  });

  const response = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: payload,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const text = await response.text();
  try {
    const parsed = JSON.parse(text);
    if (parsed && parsed.ok === false) {
      throw new Error(parsed.error || '시트 저장 처리 중 오류가 발생했습니다.');
    }
    return {
      ok: true,
      updatedAt: parsed?.updatedAt,
    };
  } catch {
    // 일부 환경에서 텍스트 응답만 내려오는 경우 HTTP 200이면 성공으로 간주
    return { ok: true };
  }
}
