export type ProjectStatus = '공사 진행 중' | '준공 마감 완료';

export interface Hotspot {
  id: string;
  targetRoomId: string;
  label: string;
  yaw: number; // degrees -180 to 180
  pitch: number; // degrees -90 to 90
}

export interface Room {
  id: string;
  code: string;
  name: string;
  enName: string;
  description: string;
  panoramaUrl: string;
  floorPlanCoords: {
    x: number; // 0 to 100 percentage
    y: number; // 0 to 100 percentage
  };
  hotspots?: Hotspot[];
  initialYaw?: number; // initial horizontal heading in degrees (0-359, default 0)
  initialFov?: number; // initial camera FOV in degrees (35-85, default 55)
}

export type MaterialCategory =
  | '바닥재'
  | '벽체/도장'
  | '주방가구'
  | '타일/세라믹'
  | '조명설비'
  | '위생도기'
  | '하드웨어'
  | '창호/도어'
  | '패브릭/기타';

export interface MaterialSpec {
  id: string;
  category: MaterialCategory;
  productName: string;
  brand: string;
  spec: string;
  finishColor: string;
  textureUrl: string;
  appliedRooms: string;
  notes: string;
}

export interface Project {
  id: string;
  indexNumber: string; // e.g. "01"
  year: string; // e.g. "2026"
  title: string;
  subTitle: string;
  status: ProjectStatus;
  location: string;
  area: string;
  spaceType: string;
  period: string;
  py?: string;
  designer?: string;
  concept?: string;
  thumbnail: string;
  floorPlanImage: string;
  rooms: Room[];
  materials?: MaterialSpec[];
}
