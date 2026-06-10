/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DefectStatus = 'Open' | 'In Progress' | 'Resolved';

export interface Defect {
  refNo: string;
  date: string;
  time: string;
  reportedBy: string;
  contactNo: string;
  level: string;
  room: string;
  area: string; // empty if no sub-area
  defectType: string;
  defectDescription: string; // custom description if defectType is "Other"
  photos: string[]; // Base64 strings or URLs
  remarks: string;
  status: DefectStatus;
  lastUpdated: string;
  synced?: boolean;
}

export interface LevelConfig {
  id: string;
  name: string;
}

export interface RoomConfig {
  id: string;
  levelId: string; // links to LevelConfig.id or is general
  name: string;
  hasSubAreas: boolean;
}

export interface AreaConfig {
  id: string;
  roomId: string; // links to RoomConfig.name or id
  name: string;
}

export interface DefectTypeConfig {
  id: string;
  name: string;
}

export interface AppConfig {
  gasUrl: string;
  adminPin: string;
}
