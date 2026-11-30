import React, { useState } from 'react';
import { Lock, X, AlertCircle, CheckCircle2 } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [adminId, setAdminId] = useState('');
  const [adminPw, setAdminPw] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminId.trim() === 'buga01' && adminPw.trim() === 'interior01') {
      setErrorMessage('');
      onSuccess();
      onClose();
    } else {
      setErrorMessage('아이디 또는 비밀번호가 올바르지 않습니다.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-[#FFFFFF] border border-[#E5E5E5] w-full max-w-sm shadow-2xl p-6 sm:p-7 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#888888] hover:text-[#111111] p-1 transition-colors"
          title="닫기"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 mb-5">
          <div className="flex items-center space-x-2 text-[#9E7B5C]">
            <Lock className="w-4 h-4" />
            <span className="text-[11px] font-mono tracking-widest font-semibold uppercase">
              BUGA STUDIO ADMIN AUTH
            </span>
          </div>
          <h3 className="text-lg font-bold text-[#111111]">
            스튜디오 관리자 로그인
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMessage && (
            <div className="flex items-center space-x-2 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-[#555555] mb-1">
              관리자 ID
            </label>
            <input
              type="text"
              value={adminId}
              onChange={(e) => {
                setAdminId(e.target.value);
                setErrorMessage('');
              }}
              autoFocus
              className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#CCCCCC] text-[#111111] focus:border-[#9E7B5C] outline-none font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-[#555555] mb-1">
              비밀번호 PW
            </label>
            <input
              type="password"
              value={adminPw}
              onChange={(e) => {
                setAdminPw(e.target.value);
                setErrorMessage('');
              }}
              className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#CCCCCC] text-[#111111] focus:border-[#9E7B5C] outline-none font-mono"
              required
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-2.5 bg-[#111111] hover:bg-[#9E7B5C] text-white text-xs font-medium tracking-wider uppercase transition-colors shadow-xs"
            >
              관리자 모드 접속
            </button>
          </div>
        </form>

        <div className="mt-4 pt-3 border-t border-[#F0F0F0] text-center">
          <p className="text-[11px] font-mono text-[#999999]">
            BUGA DESIGN STUDIO · INTERNAL SYSTEM
          </p>
        </div>
      </div>
    </div>
  );
};
