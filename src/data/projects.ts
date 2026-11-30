import { Project } from '../types';

// High quality architectural floor plan SVG representations
export const sampleFloorPlanHannams = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="100%" height="100%">
  <rect width="800" height="500" fill="#F7F6F3" />
  <!-- Grid Lines -->
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#EAE6DF" stroke-width="0.8" />
    </pattern>
  </defs>
  <rect width="800" height="500" fill="url(#grid)" />

  <!-- Outer Walls -->
  <rect x="50" y="40" width="700" height="420" fill="#FFFFFF" stroke="#2B2724" stroke-width="5" />
  
  <!-- Internal Partitions -->
  <!-- Entrance & Hallway Partition -->
  <line x1="220" y1="40" x2="220" y2="280" stroke="#2B2724" stroke-width="3.5" />
  <line x1="50" y1="280" x2="360" y2="280" stroke="#2B2724" stroke-width="3.5" />

  <!-- Living & Kitchen Division -->
  <line x1="520" y1="40" x2="520" y2="300" stroke="#2B2724" stroke-width="3.5" />
  <line x1="360" y1="300" x2="750" y2="300" stroke="#2B2724" stroke-width="3.5" />

  <!-- Master Suite Division -->
  <line x1="360" y1="280" x2="360" y2="460" stroke="#2B2724" stroke-width="3.5" />

  <!-- Room Zone Accents (Subtle Architectural Fills) -->
  <rect x="52" y="42" width="166" height="236" fill="#FBF9F6" opacity="0.6" />
  <rect x="222" y="42" width="296" height="256" fill="#F4EFEA" opacity="0.4" />
  <rect x="522" y="42" width="226" height="256" fill="#F9F7F4" opacity="0.5" />
  <rect x="362" y="302" width="386" height="156" fill="#F5F1EB" opacity="0.3" />
  <rect x="52" y="282" width="306" height="176" fill="#F2ECE4" opacity="0.4" />

  <!-- Architectural Furniture Symbols -->
  <!-- Living Sofa & Coffee Table -->
  <rect x="270" y="90" width="160" height="40" rx="4" fill="#DDD7CE" stroke="#777" stroke-width="1" />
  <rect x="310" y="150" width="80" height="35" rx="3" fill="#EAE5DC" stroke="#888" stroke-width="1" />

  <!-- Kitchen Island -->
  <rect x="570" y="100" width="130" height="55" rx="2" fill="#CFBEAC" stroke="#5E4E3E" stroke-width="1.5" />
  <line x1="570" y1="70" x2="740" y2="70" stroke="#999" stroke-width="1" stroke-dasharray="4" />

  <!-- Master Bed -->
  <rect x="420" y="340" width="100" height="100" rx="4" fill="#DDD6CC" stroke="#666" stroke-width="1.5" />
  <rect x="430" y="345" width="35" height="25" rx="2" fill="#FFF" />
  <rect x="475" y="345" width="35" height="25" rx="2" fill="#FFF" />

  <!-- Bath Tub -->
  <rect x="90" y="350" width="80" height="45" rx="20" fill="#E8E4DD" stroke="#666" stroke-width="1.5" />

  <!-- Room Labels -->
  <text x="135" y="160" font-family="sans-serif" font-size="12" font-weight="600" fill="#555" text-anchor="middle">01 ENTRANCE</text>
  <text x="370" y="230" font-family="sans-serif" font-size="13" font-weight="700" fill="#333" text-anchor="middle">02 LIVING ROOM</text>
  <text x="635" y="200" font-family="sans-serif" font-size="12" font-weight="600" fill="#555" text-anchor="middle">03 KITCHEN &amp; DINING</text>
  <text x="590" y="380" font-family="sans-serif" font-size="13" font-weight="700" fill="#333" text-anchor="middle">04 MASTER SUITE</text>
  <text x="180" y="370" font-family="sans-serif" font-size="11" font-weight="600" fill="#555" text-anchor="middle">05 LUXURY BATH</text>

  <!-- Compass / North Arrow -->
  <g transform="translate(730, 80)">
    <circle cx="0" cy="0" r="16" fill="#FFF" stroke="#CCC" />
    <path d="M 0 -12 L 4 0 L -4 0 Z" fill="#9E7B5C" />
    <path d="M 0 12 L 4 0 L -4 0 Z" fill="#888" />
    <text x="0" y="-15" font-family="sans-serif" font-size="9" font-weight="bold" fill="#333" text-anchor="middle">N</text>
  </g>

  <!-- Scale Indicator -->
  <g transform="translate(620, 440)">
    <line x1="0" y1="0" x2="80" y2="0" stroke="#333" stroke-width="2" />
    <line x1="0" y1="-3" x2="0" y2="3" stroke="#333" stroke-width="2" />
    <line x1="80" y1="-3" x2="80" y2="3" stroke="#333" stroke-width="2" />
    <text x="40" y="-6" font-family="sans-serif" font-size="9" fill="#555" text-anchor="middle">SCALE 1:50 (5m)</text>
  </g>
</svg>
`)}`;

export const sampleFloorPlanSeongsu = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="100%" height="100%">
  <rect width="800" height="500" fill="#F8F8F7" />
  <rect x="60" y="50" width="680" height="400" fill="#FFFFFF" stroke="#1F2327" stroke-width="5" />
  
  <!-- Partitions -->
  <line x1="320" y1="50" x2="320" y2="450" stroke="#1F2327" stroke-width="3" />
  <line x1="320" y1="240" x2="740" y2="240" stroke="#1F2327" stroke-width="3" />
  <line x1="60" y1="260" x2="320" y2="260" stroke="#1F2327" stroke-width="3" />

  <!-- Labels -->
  <text x="190" y="150" font-family="sans-serif" font-size="13" font-weight="bold" fill="#333" text-anchor="middle">01 PANORAMA LIVING</text>
  <text x="190" y="360" font-family="sans-serif" font-size="12" font-weight="bold" fill="#555" text-anchor="middle">02 ISLAND KITCHEN</text>
  <text x="530" y="150" font-family="sans-serif" font-size="13" font-weight="bold" fill="#333" text-anchor="middle">03 MASTER SUITE</text>
  <text x="530" y="350" font-family="sans-serif" font-size="12" font-weight="bold" fill="#555" text-anchor="middle">04 TERRACE LOUNGE</text>
</svg>
`)}`;

export const initialProjects: Project[] = [
  {
    id: 'proj-01',
    indexNumber: '01',
    year: '2026',
    title: '대연동 KCC Klenze 쇼룸',
    subTitle: 'Daeyeon KCC Klenze Premium Residence Showroom',
    status: '공사 진행 중',
    location: '부산광역시 남구 대연동',
    area: '35PY',
    py: '35PY',
    spaceType: '쇼룸 / 하이엔드 주거',
    period: '2026.03',
    designer: 'BUGA DESIGN STUDIO',
    concept: 'KCC 하이엔드 창호 Klenze 시공 및 최고급 주거 인테리어 3D 공간 연출',
    thumbnail:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
    floorPlanImage: sampleFloorPlanHannams,
    rooms: [
      {
        id: 'room-01-living',
        code: '01',
        name: '거실 메인 뷰',
        enName: 'Panoramic Living Room',
        description: 'KCC Klenze 하이엔드 시스템 창호와 개방형 360 공간 연출.',
        panoramaUrl: '/panoramas/living.jpg',
        floorPlanCoords: { x: 46, y: 35 },
      },
      {
        id: 'room-01-kitchen',
        code: '02',
        name: '주방 & 다이닝',
        enName: 'Kitchen & Dining Space',
        description: '하이엔드 슬랩 아일랜드와 프리미엄 다이닝 공간.',
        panoramaUrl: '/panoramas/kitchen.jpg',
        floorPlanCoords: { x: 79, y: 34 },
      },
      {
        id: 'room-01-master',
        code: '03',
        name: '마스터 침실',
        enName: 'Master Bedroom Suite',
        description: '아늑한 웜톤 마감과 안락한 마스터 침실 뷰.',
        panoramaUrl: '/panoramas/bedroom.jpg',
        floorPlanCoords: { x: 68, y: 78 },
      },
      {
        id: 'room-01-entrance',
        code: '04',
        name: '현관 & 전실 복도',
        enName: 'Grand Entrance & Hall',
        description: '디딤석과 간접 라이팅이 적용된 입구 시퀀스.',
        panoramaUrl: '/panoramas/entrance.jpg',
        floorPlanCoords: { x: 17, y: 32 },
      },
      {
        id: 'room-01-bath',
        code: '05',
        name: '마스터 욕실',
        enName: 'Master Spa Bath',
        description: '호텔 스파 감성의 최고급 욕실 뷰.',
        panoramaUrl: '/panoramas/bath.jpg',
        floorPlanCoords: { x: 22, y: 74 },
      },
    ],
  },
];
