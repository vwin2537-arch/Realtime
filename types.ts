
export enum SiteStatus {
  NORMAL = 'ปกติ',
  CROWDED = 'หนาแน่น',
  FULL = 'เต็ม',
  CLOSED = 'ปิดให้บริการ'
}

export interface WaterfallLevel {
  level: string;
  status: SiteStatus;
  note?: string;
}

export interface CampingZone {
  id: string;
  name: string;
  tentCount: number;
  capacity: number;
  status: SiteStatus;
}

export interface ParkingArea {
  name: string;
  availableSpots: number;
  totalSpots: number;
  status: SiteStatus;
}

export interface SafetyInfo {
  teamStatus: string;
  minorCases: number;
  majorCases: number;
  caseSummary: string;
  majorIncidents: string; // Keeping for compatibility with sheet log
}

export interface ParkData {
  parkName: string;
  parkLogo: string;
  lastUpdate: string;
  totalTourists: number;
  vehiclesIn: number;
  totalTents: number;
  totalPeopleInCamping: number;
  waterfalls: WaterfallLevel[];
  campingZones: CampingZone[];
  parkingAreas: ParkingArea[];
  safety: SafetyInfo;
  announcements: string[];
}
