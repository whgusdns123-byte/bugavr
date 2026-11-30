import React, { useState, useMemo } from 'react';
import { MaterialSpec, MaterialCategory } from '../types';
import {
  Plus,
  Edit2,
  Trash2,
  Table,
  LayoutGrid,
  ExternalLink,
  X,
  Upload,
  Check,
  Tag,
  Palette,
  Maximize2,
} from 'lucide-react';

interface MaterialSpecsProps {
  materials: MaterialSpec[];
  isAdminMode: boolean;
  onAddMaterial: (newMat: MaterialSpec) => void;
  onUpdateMaterial: (updatedMat: MaterialSpec) => void;
  onDeleteMaterial: (matId: string) => void;
}

const CATEGORIES: ('전체' | MaterialCategory)[] = [
  '전체',
  '바닥재',
  '벽체/도장',
  '타일/세라믹',
  '주방가구',
  '조명설비',
  '위생도기',
  '하드웨어',
  '패브릭/기타',
];

export const MaterialSpecs: React.FC<MaterialSpecsProps> = ({
  materials,
  isAdminMode,
  onAddMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
}) => {
  const [viewType, setViewType] = useState<'table' | 'cards'>('cards');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMat, setEditingMat] = useState<MaterialSpec | null>(null);

  const [formCategory, setFormCategory] = useState<MaterialCategory>('바닥재');
  const [formProductName, setFormProductName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formSpec, setFormSpec] = useState('');
  const [formFinishColor, setFormFinishColor] = useState('');
  const [formTextureUrl, setFormTextureUrl] = useState('');
  const [formAppliedRooms, setFormAppliedRooms] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const openAddModal = () => {
    setEditingMat(null);
    setFormCategory('바닥재');
    setFormProductName('');
    setFormBrand('');
    setFormSpec('');
    setFormFinishColor('');
    setFormTextureUrl(
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80'
    );
    setFormAppliedRooms('거실, 주방');
    setFormNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (mat: MaterialSpec) => {
    setEditingMat(mat);
    setFormCategory(mat.category);
    setFormProductName(mat.productName);
    setFormBrand(mat.brand);
    setFormSpec(mat.spec);
    setFormFinishColor(mat.finishColor);
    setFormTextureUrl(mat.textureUrl);
    setFormAppliedRooms(mat.appliedRooms);
    setFormNotes(mat.notes);
    setIsModalOpen(true);
  };

  const handleTextureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormTextureUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMat) {
      onUpdateMaterial({
        ...editingMat,
        category: formCategory,
        productName: formProductName,
        brand: formBrand,
        spec: formSpec,
        finishColor: formFinishColor,
        textureUrl: formTextureUrl,
        appliedRooms: formAppliedRooms,
        notes: formNotes,
      });
    } else {
      const newMat: MaterialSpec = {
        id: `mat-${Date.now()}`,
        category: formCategory,
        productName: formProductName,
        brand: formBrand,
        spec: formSpec,
        finishColor: formFinishColor,
        textureUrl: formTextureUrl,
        appliedRooms: formAppliedRooms,
        notes: formNotes,
      };
      onAddMaterial(newMat);
    }
    setIsModalOpen(false);
  };

  const [isTableModalOpen, setIsTableModalOpen] = useState(false);

  return (
    <div className="flex flex-col h-full">
      {/* Header: 매트리얼 리스트 (깔끔한 무박스 헤더) */}
      <div className="pb-2.5 mb-3 border-b border-[#F0F0F0] flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h2 className="text-xs font-bold text-[#111111] tracking-tight">
            매트리얼 리스트
          </h2>
          <span className="text-[10px] font-mono text-[#888888]">
            총 {materials.length}종
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsTableModalOpen(true)}
            className="text-[11px] text-[#666666] hover:text-[#111111] transition-colors flex items-center space-x-1"
            title="스펙표 전체보기"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">스펙표 전체보기</span>
          </button>

          {isAdminMode && (
            <button
              onClick={openAddModal}
              className="inline-flex items-center space-x-1 px-2 py-0.5 bg-[#111111] text-white text-[11px] font-medium hover:bg-[#9E7B5C] transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>자재 추가</span>
            </button>
          )}
        </div>
      </div>

      {/* Material Items: 네모박스 없이 각 칸을 세로줄로만 깔끔하게 구분 & 여유로운 스크롤 */}
      <div className="overflow-y-auto max-h-[320px] sm:max-h-[360px] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-3 flex-1 scrollbar-thin pr-1">
        {materials.length === 0 ? (
          <div className="text-center py-8 text-[11px] text-[#888888] col-span-full">
            등록된 자재 내역이 없습니다.
          </div>
        ) : (
          materials.map((mat) => (
            <div
              key={mat.id}
              className="px-3 py-2 border-r border-[#EAEAEA] flex items-center space-x-3 group relative hover:bg-[#FAF9F7]/60 transition-colors"
            >
              {/* Texture Thumbnail: 확대된 샘플 사진 */}
              <div
                onClick={() => setPreviewImage(mat.textureUrl)}
                className="w-16 h-16 sm:w-18 sm:h-18 shrink-0 bg-[#F5F5F5] overflow-hidden cursor-pointer relative group/img border border-[#EAEAEA] shadow-2xs"
                title="샘플 사진 확대보기"
              >
                <img
                  src={mat.textureUrl}
                  alt={mat.productName}
                  className="w-full h-full object-cover group-hover/img:scale-108 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity text-white">
                  <ExternalLink className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Info Column: 썸네일 사진과 제품명, 규격 스펙 표시 */}
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-mono text-[#9E7B5C] font-semibold shrink-0">
                    {mat.category}
                  </span>
                </div>
                <h4 className="text-xs sm:text-[13px] font-bold text-[#111111] truncate leading-tight">
                  {mat.productName}
                </h4>
                <p className="text-[11px] text-[#666666] font-mono truncate">
                  {mat.spec || mat.appliedRooms || '-'}
                </p>
              </div>

              {/* Admin Actions */}
              {isAdminMode && (
                <div className="flex flex-col space-y-1 shrink-0 pl-1 border-l border-[#F0F0F0]">
                  <button
                    onClick={() => openEditModal(mat)}
                    className="p-1 text-[#666666] hover:text-[#111111] hover:bg-[#F0F0F0]"
                    title="수정"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`'${mat.productName}' 자재를 삭제하시겠습니까?`)) {
                        onDeleteMaterial(mat.id);
                      }
                    }}
                    className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                    title="삭제"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Bottom Sub-info bar: 깔끔한 구분선 */}
      <div className="pt-2.5 mt-2 border-t border-[#F0F0F0] flex items-center justify-between text-[11px] text-[#888888]">
        <span>이미지 클릭 시 텍스처 확대</span>
        <button
          onClick={() => setIsTableModalOpen(true)}
          className="text-[#9E7B5C] hover:underline font-mono text-[10px]"
        >
          스펙표 전체보기 &gt;
        </button>
      </div>

      {/* Full Spec Table Modal */}
      {isTableModalOpen && (
        <div
          onClick={() => setIsTableModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E5E5] w-full max-w-4xl max-h-[85vh] shadow-2xl flex flex-col p-5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-2.5">
              <div>
                <span className="text-[10px] font-mono tracking-wider text-[#9E7B5C] font-semibold uppercase block">
                  ARCHITECTURAL MATERIAL SPECIFICATIONS
                </span>
                <h3 className="text-base font-bold text-[#111111]">
                  매트리얼 리스트 상세 스펙표
                </h3>
              </div>
              <button
                onClick={() => setIsTableModalOpen(false)}
                className="p-1 text-[#666666] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto overflow-y-auto flex-1 border border-[#E5E5E5] max-h-[68vh] sm:max-h-[72vh] scrollbar-thin">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] border-b border-[#EAEAEA] text-[#777777] font-mono uppercase tracking-wider sticky top-0 z-10 shadow-2xs">
                  <tr>
                    <th className="py-2.5 px-3 w-24 sm:w-28">샘플 사진</th>
                    <th className="py-2.5 px-3 w-20">구분</th>
                    <th className="py-2.5 px-3">제품명</th>
                    <th className="py-2.5 px-3">규격 / 스펙</th>
                    <th className="py-2.5 px-3">적용 공간</th>
                    {isAdminMode && <th className="py-2.5 px-3 text-right w-16">관리</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F0F0] text-[#333333]">
                  {materials.map((mat) => (
                    <tr key={mat.id} className="hover:bg-[#FAF9F7] transition-colors">
                      <td className="py-2.5 px-3">
                        <div
                          onClick={() => setPreviewImage(mat.textureUrl)}
                          className="w-18 h-18 sm:w-22 sm:h-22 bg-[#F5F5F5] overflow-hidden cursor-pointer relative group/img border border-[#E0E0E0] shadow-2xs shrink-0"
                          title="샘플 사진 확대보기"
                        >
                          <img
                            src={mat.textureUrl}
                            alt={mat.productName}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80';
                            }}
                            className="w-full h-full object-cover group-hover/img:scale-108 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-mono">
                            <ExternalLink className="w-3.5 h-3.5 mr-0.5" />
                            <span>확대</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#9E7B5C] font-semibold text-xs whitespace-nowrap">
                        {mat.category}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-[#111111] text-xs sm:text-sm">
                        {mat.productName}
                        {mat.notes && (
                          <p className="text-[11px] text-[#777777] font-normal mt-0.5 line-clamp-2">
                            {mat.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#555555] text-xs">
                        {mat.spec || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#444444]">
                        {mat.appliedRooms || '-'}
                      </td>
                      {isAdminMode && (
                        <td className="py-2.5 px-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setIsTableModalOpen(false);
                              openEditModal(mat);
                            }}
                            className="text-[#555555] hover:text-[#111111] p-1"
                            title="수정"
                          >
                            <Edit2 className="w-3.5 h-3.5 inline" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`'${mat.productName}' 자재를 삭제하시겠습니까?`)) {
                                onDeleteMaterial(mat.id);
                              }
                            }}
                            className="text-rose-600 hover:text-rose-800 p-1"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setIsTableModalOpen(false)}
                className="px-4 py-1.5 bg-[#111111] text-white text-xs hover:bg-[#9E7B5C] transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Texture Zoom Preview Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white p-3 max-w-lg w-full border border-white/20 shadow-2xl relative"
          >
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-2 right-2 p-1.5 bg-black/70 text-white hover:bg-black transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImage}
              alt="Texture Preview"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}

      {/* Add / Edit Material Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white border border-[#E5E5E5] w-full max-w-lg shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-3">
              <h3 className="text-base font-bold text-[#111111]">
                {editingMat ? '마감재 스펙 수정' : '신규 마감재 등록'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#666666] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#666666] mb-1">분류 카테고리</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as MaterialCategory)}
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
                  >
                    {CATEGORIES.filter((c) => c !== '전체').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#666666] mb-1">제조사 / 브랜드 (선택)</label>
                  <input
                    type="text"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    placeholder="예: Listone Giordano (선택)"
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#666666] mb-1">제품명</label>
                <input
                  type="text"
                  value={formProductName}
                  onChange={(e) => setFormProductName(e.target.value)}
                  placeholder="예: 클래식 내추럴 브러시드 오크 원목마루"
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#666666] mb-1">규격 / 치수</label>
                  <input
                    type="text"
                    value={formSpec}
                    onChange={(e) => setFormSpec(e.target.value)}
                    placeholder="예: 190 × 1900 × 14T"
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[#666666] mb-1">마감 컬러 / 코드 (선택)</label>
                  <input
                    type="text"
                    value={formFinishColor}
                    onChange={(e) => setFormFinishColor(e.target.value)}
                    placeholder="예: Warm Natural Oak (선택)"
                    className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[#666666]">텍스처 이미지 URL</label>
                  <label className="cursor-pointer text-[11px] text-[#9E7B5C] hover:underline flex items-center space-x-1">
                    <Upload className="w-3 h-3" />
                    <span>내 PC에서 이미지 첨부</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleTextureUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={formTextureUrl}
                  onChange={(e) => setFormTextureUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none font-mono text-[11px]"
                  required
                />
              </div>

              <div>
                <label className="block text-[#666666] mb-1">시공 적용 공간</label>
                <input
                  type="text"
                  value={formAppliedRooms}
                  onChange={(e) => setFormAppliedRooms(e.target.value)}
                  placeholder="예: 거실, 다이닝, 마스터 침실"
                  className="w-full px-3 py-2 border border-[#CCCCCC] text-[#111111] outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-[#EAEAEA]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-[#666666] hover:bg-[#F5F5F5] transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111111] text-white hover:bg-[#9E7B5C] transition-colors font-medium"
                >
                  {editingMat ? '수정 내용 저장' : '마감재 등록'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
