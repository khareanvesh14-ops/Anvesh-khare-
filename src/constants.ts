/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LocationConfig } from './types';

export const LOCATIONS: LocationConfig[] = [
  {
    id: 'mp-nagar',
    name: 'MP Nagar Zone 1 & 2',
    type: 'HIGH',
    description: 'Central business district with heavy commercial traffic.',
    baseImage: 'https://images.unsplash.com/photo-1545147458-9407338568e2?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 85,
    pastEvents: ['Frequent bottlenecking at 6 PM', 'High pedestrian activity near malls'],
    coords: { x: 50, y: 55 }
  },
  {
    id: 'hamidia-road',
    name: 'Hamidia Road',
    type: 'HIGH',
    description: 'Major transit route near railway station.',
    baseImage: 'https://images.unsplash.com/photo-1566633806327-048756382103?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 90,
    pastEvents: ['Heavy congestion during train arrivals', 'Illegal parking issues'],
    coords: { x: 45, y: 35 }
  },
  {
    id: 'nadra-bus-stand',
    name: 'Nadra Bus Stand',
    type: 'HIGH',
    description: 'High volume of buses and inter-city traffic.',
    baseImage: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 95,
    pastEvents: ['Unpredictable bus maneuvering', 'Highest risk of minor accidents'],
    coords: { x: 40, y: 30 }
  },
  {
    id: 'new-market',
    name: 'New Market',
    type: 'HIGH',
    description: 'Posh shopping area with dense car and pedestrian flow.',
    baseImage: 'https://images.unsplash.com/photo-1605149059405-194ef8169571?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 80,
    pastEvents: ['Severe weekend bottlenecks', 'Parking overflows onto main road'],
    coords: { x: 48, y: 48 }
  },
  {
    id: 'bhanpur-bypass',
    name: 'Bhanpur Bypass',
    type: 'HIGH',
    description: 'Heavy vehicle bypass area.',
    baseImage: 'https://images.unsplash.com/photo-1473830394358-91588751b241?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 88,
    pastEvents: ['Truck lane violations', 'High-speed hazard zone'],
    coords: { x: 75, y: 20 }
  },
  {
    id: 'prabhat-chauraha',
    name: 'Prabhat Chauraha',
    type: 'HIGH',
    description: 'Major intersection connecting old and new city.',
    baseImage: 'https://images.unsplash.com/photo-1510133769068-070824fe9b40?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 82,
    pastEvents: ['Inter-junction synchronicity issues'],
    coords: { x: 60, y: 40 }
  },
  {
    id: 'vip-road',
    name: 'VIP Road',
    type: 'MODERATE',
    description: 'Scenic lake-side road with controlled traffic flow.',
    baseImage: 'https://images.unsplash.com/photo-1449034446853-66c86144b0ad?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 30,
    pastEvents: ['Safe driving record', 'Occasional tourist congestion'],
    coords: { x: 30, y: 45 }
  },
  {
    id: 'arera-colony',
    name: 'Arera Colony',
    type: 'MODERATE',
    description: 'Residential area with moderate daily commuting.',
    baseImage: 'https://images.unsplash.com/photo-1605149059405-194ef8169571?auto=format&fit=crop&q=80&w=1000',
    riskFactor: 40,
    pastEvents: ['School zone rush hours'],
    coords: { x: 55, y: 70 }
  }
];

export const VEHICLE_COLORS: Record<string, string> = {
  car: '#3b82f6', // blue-500
  bike: '#f59e0b', // amber-500
  bus: '#8b5cf6', // violet-500
  truck: '#ef4444', // red-500
  ambulance: '#10b981', // emerald-500
};
