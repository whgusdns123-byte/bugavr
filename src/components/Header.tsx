import React, { useState } from 'react';
import { Edit3, Check, X } from 'lucide-react';

interface HeaderProps {
  isAdminMode: boolean;
  setIsAdminMode: (val: boolean) => void;
  onRequestAdminLogin: () => void;
  activeProjectTitle?: string;
  onNavigateHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isAdminMode,
  setIsAdminMode,
  onRequestAdminLogin,
  activeProjectTitle: _activeProjectTitle,
  onNavigateHome,
}) => {
  // Notice text state with persistent localStorage support
  const [noticeText, setNoticeText] = useState<string>(() => {
    try {
      return (
        localStorage.getItem('buga_header_notice') ||
        '※ 2026년 상반기 하이엔드 주거 인테리어 상담 접수 중입니다.'
      );
    } catch {
      return '※ 2026년 상반기 하이엔드 주거 인테리어 상담 접수 중입니다.';
    }
  });

  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [tempNotice, setTempNotice] = useState('');

  const handleSaveNotice = () => {
    const trimmed = tempNotice.trim();
    setNoticeText(trimmed);
    try {
      localStorage.setItem('buga_header_notice', trimmed);
    } catch {
      // ignore
    }
    setIsEditingNotice(false);
  };

  const handleStartEdit = () => {
    setTempNotice(noticeText);
    setIsEditingNotice(true);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#EAEAEA] transition-colors">
      <div className="max-w-[1720px] mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-13 sm:h-14">
          {/* Left: Brand & Logo + Notice in small grey text */}
          <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1 mr-3 sm:mr-4">
            <button
              onClick={onNavigateHome}
              className="text-left group focus:outline-none shrink-0 cursor-pointer"
            >
              <div className="flex items-center">
                <span className="font-bold text-lg sm:text-xl tracking-tight leading-none text-[#111111] uppercase font-['Outfit'] transition-colors group-hover:text-[#9E7B5C]">
                  BUGA VR ARCHIVE
                </span>
              </div>
            </button>

            {/* Notice next to logo (회색 작은 글씨, 관리자 모드 수정 가능) */}
            <div className="flex items-center pl-3 sm:pl-4 border-l border-[#EAEAEA] min-w-0">
              {isEditingNotice ? (
                <div className="flex items-center space-x-1.5 w-full max-w-xs sm:max-w-sm md:max-w-md">
                  <input
                    type="text"
                    value={tempNotice}
                    onChange={(e) => setTempNotice(e.target.value)}
                    placeholder="공지사항 한 줄 문구를 입력하세요..."
                    className="w-full px-2 py-1 text-xs text-[#111111] bg-white border border-[#9E7B5C] outline-none font-normal shadow-xs"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveNotice();
                      if (e.key === 'Escape') setIsEditingNotice(false);
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSaveNotice}
                    className="px-2 py-1 bg-[#111111] text-white text-[11px] hover:bg-[#9E7B5C] transition-colors shrink-0 cursor-pointer"
                    title="저장"
                  >
                    저장
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingNotice(false)}
                    className="px-1.5 py-1 text-[#666666] text-[11px] hover:text-[#111111] shrink-0 cursor-pointer"
                    title="취소"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-1.5 min-w-0">
                  <span
                    className="text-[11px] text-[#777777] font-light truncate max-w-[170px] sm:max-w-[280px] md:max-w-[420px] lg:max-w-[560px]"
                    title={noticeText}
                  >
                    {noticeText || (isAdminMode ? '(공지사항을 입력해주세요)' : '')}
                  </span>
                  {isAdminMode && (
                    <button
                      type="button"
                      onClick={handleStartEdit}
                      className="p-1 text-[#9E7B5C] hover:text-[#111111] transition-colors cursor-pointer shrink-0"
                      title="공지사항 문구 수정"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Consultation Inquiry & Clean, Box-free Admin Login Text */}
          <div className="flex items-center space-x-3.5 sm:space-x-5 shrink-0">
            <a
              href="https://www.bugadesign.kr/#consulting"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors tracking-tight focus:outline-none"
              title="상담 문의"
            >
              상담 문의
            </a>

            {isAdminMode ? (
              <div className="flex items-center space-x-3">
                <span className="text-[11px] font-mono text-[#9E7B5C] font-semibold tracking-wider">
                  ADMIN MODE
                </span>
                <span className="text-[#CCCCCC]">/</span>
                <button
                  type="button"
                  onClick={() => setIsAdminMode(false)}
                  className="text-xs font-medium text-[#777777] hover:text-[#111111] transition-colors focus:outline-none cursor-pointer"
                  title="관리자 모드 종료"
                >
                  로그아웃
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRequestAdminLogin}
                className="text-xs font-medium text-[#666666] hover:text-[#111111] transition-colors tracking-tight focus:outline-none cursor-pointer"
                title="관리자 로그인"
              >
                관리자 로그인
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
