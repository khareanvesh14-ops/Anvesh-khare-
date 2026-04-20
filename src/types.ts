/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export type VehicleType = 'car' | 'bike' | 'bus' | 'truck' | 'ambulance';
export type Density = 'low' | 'medium' | 'high';

export interface Vehicle {
  id: string;
  type: VehicleType;
  box: BoundingBox;
  laneId: number;
}

export interface LaneData {
  id: number;
  density: Density;
  count: number;
  hasEmergency: boolean;
  status: 'RED' | 'GREEN';
}

export interface TrafficAnalysis {
  vehicles: Vehicle[];
  lanes: LaneData[];
  overallDensity: Density;
  totalCount: number;
  emergencyDetected: boolean;
}

export type OperationMode = 'AUTO' | 'MANUAL' | 'EMERGENCY' | 'NIGHT';

export interface LocationConfig {
  id: string;
  name: string;
  type: 'HIGH' | 'MODERATE' | 'LOW';
  description: string;
  baseImage: string;
  riskFactor: number; // 0-100
  pastEvents: string[];
  coords: { x: number; y: number }; // Percentage for simple map plot
}
