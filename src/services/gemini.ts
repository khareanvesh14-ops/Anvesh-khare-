/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { TrafficAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function analyzeTrafficImage(base64Image: string, mimeType: string): Promise<TrafficAnalysis> {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          {
            text: `Analyze this traffic scene for an administrative smart traffic control system.
            1. Detect all vehicles (cars, bikes, buses, trucks, ambulances).
            2. Divide the road vertically into logical lanes (e.g., 2, 3, or 4 lanes).
            3. For each vehicle, provide its bounding box [ymin, xmin, ymax, xmax] (0-1000) and identify which lane (0, 1, 2...) it belongs to.
            4. Determine the traffic density of each lane based on vehicle count and type.
            5. Flag if any ambulance is detected in any lane.
            
            Return the results as a structured JSON object.`,
          },
          {
            inlineData: {
              data: base64Image,
              mimeType,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vehicles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ["car", "bike", "bus", "truck", "ambulance"] },
                box: {
                  type: Type.ARRAY,
                  items: { type: Type.NUMBER },
                  description: "[ymin, xmin, ymax, xmax] 0-1000",
                },
                laneId: { type: Type.INTEGER },
              },
              required: ["type", "box", "laneId"],
            },
          },
          lanes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                density: { type: Type.STRING, enum: ["low", "medium", "high"] },
                count: { type: Type.INTEGER },
                hasEmergency: { type: Type.BOOLEAN },
              },
              required: ["id", "density", "count", "hasEmergency"],
            },
          },
          overallDensity: { type: Type.STRING, enum: ["low", "medium", "high"] },
          totalCount: { type: Type.INTEGER },
          emergencyDetected: { type: Type.BOOLEAN },
        },
        required: ["vehicles", "lanes", "overallDensity", "totalCount", "emergencyDetected"],
      },
    },
  });

  const analysis = JSON.parse(response.text) as any;
  
  // Map internal format to our types
  return {
    ...analysis,
    vehicles: analysis.vehicles.map((v: any, index: number) => ({
      id: `v-${index}`,
      type: v.type,
      box: {
        ymin: v.box[0],
        xmin: v.box[1],
        ymax: v.box[2],
        xmax: v.box[3],
      },
      laneId: v.laneId,
    })),
    lanes: analysis.lanes.map((l: any) => ({
      ...l,
      status: 'RED', // Initial status, will be handled by logic
    })),
  };
}
