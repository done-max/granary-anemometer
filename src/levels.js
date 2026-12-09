import { PALETTE } from "./constants.js";

/**
 * 10 handcrafted 2D levels for SILO SHIFT.
 * Jump reach: ~115px vertical, ~180px horizontal (updrafts & auger hoppers extend reach).
 */
export const LEVELS = [
  // 1. Dawn Silos
  {
    id: 1,
    name: "Dawn Silos",
    subtitle: "Learn the catwalks & calibrate your first two tower gauges.",
    parTime: 35,
    width: 1400,
    height: 760,
    spawn: { x: 80, y: 560 },
    silos: [
      { x: 260, y: 310, w: 150, h: 450, accent: PALETTE.orange },
      { x: 760, y: 240, w: 170, h: 520, accent: PALETTE.green },
    ],
    elevators: [{ x: 430, y: 320, w: 32, h: 310 }],
    chutes: [{ x1: 410, y1: 370, x2: 760, y2: 430 }],
    platforms: [
      { x: 0, y: 630, w: 460, h: 130, style: "ground" },
      { x: 520, y: 630, w: 460, h: 130, style: "ground" },
      { x: 1020, y: 630, w: 380, h: 130, style: "ground" },
      // Catwalk steps up Silo 1
      { x: 160, y: 545, w: 120, h: 18, oneWay: true },
      { x: 250, y: 460, w: 170, h: 18, oneWay: true },
      { x: 160, y: 385, w: 120, h: 18, oneWay: true },
      { x: 250, y: 310, w: 170, h: 20, oneWay: false },
      // Mid bridge to Silo 2
      { x: 500, y: 420, w: 150, h: 18, oneWay: true },
      { x: 640, y: 335, w: 130, h: 18, oneWay: true },
      { x: 750, y: 240, w: 190, h: 20, oneWay: false },
    ],
    hoppers: [],
    updrafts: [],
    valves: [],
    vents: [],
    gauges: [
      { x: 310, y: 246, targetKnots: 18, label: "S1" },
      { x: 820, y: 176, targetKnots: 22, label: "S2" },
    ],
  },

  // 2. Auger Crossing
  {
    id: 2,
    name: "Auger Crossing",
    subtitle: "Ride moving auger hoppers across the grain yard.",
    parTime: 45,
    width: 1650,
    height: 760,
    spawn: { x: 70, y: 560 },
    silos: [
      { x: 220, y: 280, w: 150, h: 480, accent: PALETTE.orange },
      { x: 1120, y: 260, w: 170, h: 500, accent: PALETTE.goldDeep },
    ],
    elevators: [{ x: 1310, y: 260, w: 34, h: 370 }],
    chutes: [{ x1: 370, y1: 350, x2: 1120, y2: 390 }],
    platforms: [
      { x: 0, y: 630, w: 400, h: 130, style: "ground" },
      { x: 1060, y: 630, w: 590, h: 130, style: "ground" },
      { x: 140, y: 540, w: 130, h: 18, oneWay: true },
      { x: 210, y: 450, w: 170, h: 18, oneWay: true },
      { x: 210, y: 365, w: 170, h: 18, oneWay: true },
      { x: 210, y: 280, w: 170, h: 20, oneWay: false },
      { x: 700, y: 430, w: 120, h: 20, oneWay: false },
      { x: 1110, y: 260, w: 190, h: 20, oneWay: false },
      { x: 1280, y: 450, w: 140, h: 18, oneWay: true },
      { x: 1240, y: 355, w: 140, h: 18, oneWay: true },
    ],
    hoppers: [
      { x: 430, y: 420, w: 115, h: 24, endX: 575, endY: 420, speed: 90 },
      { x: 840, y: 400, w: 115, h: 24, endX: 990, endY: 280, speed: 95 },
    ],
    updrafts: [],
    valves: [],
    vents: [],
    gauges: [
      { x: 270, y: 216, targetKnots: 20, label: "S1" },
      { x: 1180, y: 196, targetKnots: 25, label: "S2" },
    ],
  },

  // 3. Pneumatic Chutes
  {
    id: 3,
    name: "Pneumatic Chutes",
    subtitle: "Ride vertical wind updrafts to reach high anemometer decks.",
    parTime: 50,
    width: 1750,
    height: 820,
    spawn: { x: 70, y: 610 },
    silos: [
      { x: 340, y: 260, w: 160, h: 560, accent: PALETTE.green },
      { x: 840, y: 200, w: 160, h: 620, accent: PALETTE.orange },
      { x: 1340, y: 280, w: 160, h: 540, accent: PALETTE.goldDeep },
    ],
    elevators: [{ x: 520, y: 270, w: 32, h: 410 }],
    chutes: [
      { x1: 500, y1: 310, x2: 840, y2: 260 },
      { x1: 1000, y1: 280, x2: 1340, y2: 340 },
    ],
    platforms: [
      { x: 0, y: 680, w: 560, h: 140, style: "ground" },
      { x: 760, y: 680, w: 340, h: 140, style: "ground" },
      { x: 1260, y: 680, w: 490, h: 140, style: "ground" },
      { x: 330, y: 260, w: 180, h: 20, oneWay: false },
      { x: 580, y: 450, w: 140, h: 18, oneWay: true },
      { x: 830, y: 200, w: 180, h: 20, oneWay: false },
      { x: 1090, y: 410, w: 140, h: 18, oneWay: true },
      { x: 1330, y: 280, w: 180, h: 20, oneWay: false },
    ],
    hoppers: [],
    updrafts: [
      { id: "u1", x: 220, y: 250, w: 72, h: 430, active: true },
      { id: "u2", x: 755, y: 195, w: 68, h: 485, active: true },
      { id: "u3", x: 1255, y: 270, w: 68, h: 410, active: true },
    ],
    valves: [],
    vents: [],
    gauges: [
      { x: 395, y: 196, targetKnots: 24, label: "W1" },
      { x: 895, y: 136, targetKnots: 28, label: "W2" },
      { x: 1395, y: 216, targetKnots: 26, label: "W3" },
    ],
  },

  // 4. Valve Relay
  {
    id: 4,
    name: "Valve Relay",
    subtitle: "Turn chute diverter valves to power dormant wind updrafts.",
    parTime: 55,
    width: 1850,
    height: 820,
    spawn: { x: 80, y: 610 },
    silos: [
      { x: 320, y: 340, w: 150, h: 480, accent: PALETTE.orange },
      { x: 860, y: 220, w: 170, h: 600, accent: PALETTE.green },
      { x: 1400, y: 260, w: 160, h: 560, accent: PALETTE.orange },
    ],
    elevators: [{ x: 1050, y: 230, w: 32, h: 450 }],
    chutes: [{ x1: 470, y1: 390, x2: 860, y2: 330 }],
    platforms: [
      { x: 0, y: 680, w: 580, h: 140, style: "ground" },
      { x: 780, y: 680, w: 420, h: 140, style: "ground" },
      { x: 1320, y: 680, w: 530, h: 140, style: "ground" },
      { x: 180, y: 590, w: 120, h: 18, oneWay: true },
      { x: 310, y: 500, w: 150, h: 18, oneWay: true },
      { x: 180, y: 420, w: 120, h: 18, oneWay: true },
      { x: 310, y: 340, w: 170, h: 20, oneWay: false },
      { x: 850, y: 220, w: 190, h: 20, oneWay: false },
      { x: 1120, y: 470, w: 140, h: 18, oneWay: true },
      { x: 1390, y: 260, w: 180, h: 20, oneWay: false },
      { x: 1580, y: 570, w: 130, h: 18, oneWay: true },
    ],
    hoppers: [{ x: 580, y: 520, w: 110, h: 24, endX: 730, endY: 520, speed: 95 }],
    updrafts: [
      { id: "v1", x: 770, y: 215, w: 70, h: 465, active: false },
      { id: "v2", x: 1310, y: 255, w: 70, h: 425, active: false },
    ],
    valves: [
      { x: 380, y: 306, targetId: "v1" },
      { x: 1625, y: 536, targetId: "v2" },
    ],
    vents: [],
    gauges: [
      { x: 325, y: 276, targetKnots: 19, label: "V1" },
      { x: 920, y: 156, targetKnots: 27, label: "V2" },
      { x: 1455, y: 196, targetKnots: 30, label: "V3" },
    ],
  },

  // 5. Steamworks Yard
  {
    id: 5,
    name: "Steamworks Yard",
    subtitle: "Time your jumps past pressurized steam vents.",
    parTime: 60,
    width: 1900,
    height: 820,
    spawn: { x: 70, y: 610 },
    silos: [
      { x: 350, y: 300, w: 150, h: 520, accent: PALETTE.orange },
      { x: 900, y: 260, w: 160, h: 560, accent: PALETTE.goldDeep },
      { x: 1440, y: 220, w: 160, h: 600, accent: PALETTE.green },
    ],
    elevators: [{ x: 520, y: 310, w: 32, h: 370 }],
    chutes: [{ x1: 500, y1: 360, x2: 900, y2: 320 }],
    platforms: [
      { x: 0, y: 680, w: 620, h: 140, style: "ground" },
      { x: 780, y: 680, w: 420, h: 140, style: "ground" },
      { x: 1340, y: 680, w: 560, h: 140, style: "ground" },
      { x: 200, y: 590, w: 130, h: 18, oneWay: true },
      { x: 340, y: 500, w: 160, h: 18, oneWay: true },
      { x: 340, y: 300, w: 170, h: 20, oneWay: false },
      { x: 560, y: 450, w: 260, h: 22, oneWay: false },
      { x: 890, y: 260, w: 180, h: 20, oneWay: false },
      { x: 1120, y: 440, w: 180, h: 22, oneWay: false },
      { x: 1430, y: 220, w: 180, h: 20, oneWay: false },
    ],
    hoppers: [
      { x: 220, y: 400, w: 105, h: 24, endX: 220, endY: 310, speed: 80 },
      { x: 1170, y: 330, w: 110, h: 24, endX: 1310, endY: 230, speed: 100 },
    ],
    updrafts: [{ id: "s1", x: 810, y: 255, w: 68, h: 425, active: true }],
    valves: [],
    vents: [
      { x: 670, y: 355, period: 3.0, activeDuration: 1.3, phaseOffset: 0 },
      { x: 960, y: 585, period: 3.2, activeDuration: 1.4, phaseOffset: 1.2 },
      { x: 1190, y: 345, period: 2.8, activeDuration: 1.2, phaseOffset: 0.7 },
    ],
    gauges: [
      { x: 400, y: 236, targetKnots: 23, label: "P1" },
      { x: 955, y: 196, targetKnots: 26, label: "P2" },
      { x: 1495, y: 156, targetKnots: 31, label: "P3" },
    ],
  },

  // 6. Twin Grain Elevators
  {
    id: 6,
    name: "Twin Elevators",
    subtitle: "Climb the tall bucket-elevator shafts across three towers.",
    parTime: 65,
    width: 1950,
    height: 900,
    spawn: { x: 80, y: 710 },
    silos: [
      { x: 280, y: 240, w: 160, h: 660, accent: PALETTE.green },
      { x: 860, y: 180, w: 170, h: 720, accent: PALETTE.orange },
      { x: 1450, y: 220, w: 170, h: 680, accent: PALETTE.goldDeep },
    ],
    elevators: [
      { x: 455, y: 240, w: 34, h: 540 },
      { x: 1045, y: 190, w: 34, h: 590 },
    ],
    chutes: [
      { x1: 440, y1: 280, x2: 860, y2: 240 },
      { x1: 1030, y1: 230, x2: 1450, y2: 270 },
    ],
    platforms: [
      { x: 0, y: 780, w: 540, h: 120, style: "ground" },
      { x: 740, y: 780, w: 460, h: 120, style: "ground" },
      { x: 1340, y: 780, w: 610, h: 120, style: "ground" },
      // Climb Silo 1
      { x: 160, y: 690, w: 120, h: 18, oneWay: true },
      { x: 280, y: 595, w: 150, h: 18, oneWay: true },
      { x: 160, y: 500, w: 120, h: 18, oneWay: true },
      { x: 280, y: 405, w: 150, h: 18, oneWay: true },
      { x: 270, y: 240, w: 180, h: 20, oneWay: false },
      // Silo 2
      { x: 850, y: 180, w: 190, h: 20, oneWay: false },
      // Silo 3
      { x: 1440, y: 220, w: 190, h: 20, oneWay: false },
      { x: 1230, y: 520, w: 130, h: 18, oneWay: true },
    ],
    hoppers: [
      { x: 540, y: 360, w: 110, h: 24, endX: 700, endY: 360, speed: 105 },
      { x: 1110, y: 350, w: 110, h: 24, endX: 1280, endY: 240, speed: 110 },
    ],
    updrafts: [
      { id: "e1", x: 195, y: 235, w: 66, h: 265, active: true },
      { id: "e2", x: 775, y: 175, w: 68, h: 605, active: true },
    ],
    valves: [],
    vents: [{ x: 820, y: 685, period: 3.1, activeDuration: 1.3, phaseOffset: 0.4 }],
    gauges: [
      { x: 335, y: 176, targetKnots: 25, label: "E1" },
      { x: 920, y: 116, targetKnots: 29, label: "E2" },
      { x: 1510, y: 156, targetKnots: 32, label: "E3" },
    ],
  },

  // 7. Crosswind Viaduct
  {
    id: 7,
    name: "Crosswind Viaduct",
    subtitle: "Traverse suspended auger bridges and calibrate all four towers.",
    parTime: 70,
    width: 2250,
    height: 840,
    spawn: { x: 70, y: 630 },
    silos: [
      { x: 240, y: 320, w: 140, h: 520, accent: PALETTE.orange },
      { x: 740, y: 260, w: 150, h: 580, accent: PALETTE.green },
      { x: 1280, y: 220, w: 150, h: 620, accent: PALETTE.goldDeep },
      { x: 1840, y: 280, w: 160, h: 560, accent: PALETTE.orange },
    ],
    elevators: [{ x: 1450, y: 230, w: 32, h: 450 }],
    chutes: [
      { x1: 380, y1: 370, x2: 740, y2: 330 },
      { x1: 890, y1: 310, x2: 1280, y2: 270 },
    ],
    platforms: [
      { x: 0, y: 700, w: 430, h: 140, style: "ground" },
      { x: 1760, y: 700, w: 490, h: 140, style: "ground" },
      { x: 230, y: 320, w: 160, h: 20, oneWay: false },
      { x: 730, y: 260, w: 170, h: 20, oneWay: false },
      { x: 1020, y: 370, w: 130, h: 20, oneWay: false },
      { x: 1270, y: 220, w: 170, h: 20, oneWay: false },
      { x: 1830, y: 280, w: 180, h: 20, oneWay: false },
      { x: 1670, y: 510, w: 130, h: 18, oneWay: true },
    ],
    hoppers: [
      { x: 430, y: 350, w: 110, h: 24, endX: 590, endY: 280, speed: 105 },
      { x: 1510, y: 350, w: 110, h: 24, endX: 1670, endY: 290, speed: 110 },
    ],
    updrafts: [
      { id: "c1", x: 150, y: 315, w: 68, h: 385, active: true },
      { id: "c2", x: 1190, y: 215, w: 68, h: 260, active: true },
      { id: "c3", x: 1755, y: 275, w: 68, h: 425, active: true },
    ],
    valves: [],
    vents: [
      { x: 1065, y: 275, period: 2.9, activeDuration: 1.3, phaseOffset: 0.2 },
      { x: 1880, y: 605, period: 3.1, activeDuration: 1.4, phaseOffset: 1.1 },
    ],
    gauges: [
      { x: 285, y: 256, targetKnots: 22, label: "C1" },
      { x: 790, y: 196, targetKnots: 26, label: "C2" },
      { x: 1330, y: 156, targetKnots: 30, label: "C3" },
      { x: 1895, y: 216, targetKnots: 28, label: "C4" },
    ],
  },

  // 8. Diverter Spire
  {
    id: 8,
    name: "Diverter Spire",
    subtitle: "Unlock chained chute valves to ascend the central spire.",
    parTime: 75,
    width: 2100,
    height: 920,
    spawn: { x: 80, y: 730 },
    silos: [
      { x: 300, y: 360, w: 150, h: 560, accent: PALETTE.green },
      { x: 920, y: 160, w: 190, h: 760, accent: PALETTE.orange },
      { x: 1560, y: 280, w: 160, h: 640, accent: PALETTE.goldDeep },
    ],
    elevators: [{ x: 1130, y: 170, w: 34, h: 620 }],
    chutes: [
      { x1: 450, y1: 410, x2: 920, y2: 350 },
      { x1: 1110, y1: 240, x2: 1560, y2: 320 },
    ],
    platforms: [
      { x: 0, y: 800, w: 600, h: 120, style: "ground" },
      { x: 780, y: 800, w: 500, h: 120, style: "ground" },
      { x: 1420, y: 800, w: 680, h: 120, style: "ground" },
      { x: 290, y: 360, w: 170, h: 20, oneWay: false },
      { x: 180, y: 690, w: 120, h: 18, oneWay: true },
      { x: 290, y: 590, w: 150, h: 18, oneWay: true },
      { x: 180, y: 490, w: 120, h: 18, oneWay: true },
      { x: 300, y: 425, w: 130, h: 18, oneWay: true },
      { x: 910, y: 470, w: 210, h: 20, oneWay: false },
      { x: 910, y: 160, w: 210, h: 20, oneWay: false },
      { x: 1550, y: 280, w: 180, h: 20, oneWay: false },
      { x: 1320, y: 540, w: 140, h: 18, oneWay: true },
    ],
    hoppers: [{ x: 540, y: 520, w: 110, h: 24, endX: 720, endY: 480, speed: 110 }],
    updrafts: [
      { id: "d1", x: 830, y: 465, w: 68, h: 335, active: false },
      { id: "d2", x: 830, y: 155, w: 68, h: 310, active: false },
      { id: "d3", x: 1470, y: 275, w: 68, h: 525, active: true },
    ],
    valves: [
      { x: 360, y: 326, targetId: "d1" },
      { x: 1050, y: 436, targetId: "d2" },
    ],
    vents: [
      { x: 960, y: 375, period: 2.8, activeDuration: 1.2, phaseOffset: 0.5 },
      { x: 1510, y: 705, period: 3.0, activeDuration: 1.3, phaseOffset: 1.3 },
    ],
    gauges: [
      { x: 310, y: 296, targetKnots: 21, label: "D1" },
      { x: 940, y: 406, targetKnots: 25, label: "D2" },
      { x: 990, y: 96, targetKnots: 34, label: "D3" },
      { x: 1615, y: 216, targetKnots: 31, label: "D4" },
    ],
  },

  // 9. Stormfront Ridge
  {
    id: 9,
    name: "Stormfront Ridge",
    subtitle: "High-speed augers and rhythmic steam vents test your footing.",
    parTime: 80,
    width: 2350,
    height: 860,
    spawn: { x: 70, y: 650 },
    silos: [
      { x: 260, y: 280, w: 150, h: 580, accent: PALETTE.orange },
      { x: 820, y: 220, w: 160, h: 640, accent: PALETTE.goldDeep },
      { x: 1380, y: 240, w: 160, h: 620, accent: PALETTE.green },
      { x: 1940, y: 190, w: 170, h: 670, accent: PALETTE.orange },
    ],
    elevators: [{ x: 1560, y: 250, w: 34, h: 450 }],
    chutes: [
      { x1: 410, y1: 340, x2: 820, y2: 290 },
      { x1: 1540, y1: 290, x2: 1940, y2: 240 },
    ],
    platforms: [
      { x: 0, y: 720, w: 450, h: 140, style: "ground" },
      { x: 1280, y: 720, w: 360, h: 140, style: "ground" },
      { x: 250, y: 280, w: 170, h: 20, oneWay: false },
      { x: 810, y: 220, w: 180, h: 20, oneWay: false },
      { x: 1080, y: 420, w: 150, h: 20, oneWay: false },
      { x: 1370, y: 240, w: 180, h: 20, oneWay: false },
      { x: 1930, y: 190, w: 190, h: 20, oneWay: false },
    ],
    hoppers: [
      { x: 460, y: 340, w: 105, h: 24, endX: 650, endY: 250, speed: 125 },
      { x: 1630, y: 360, w: 105, h: 24, endX: 1800, endY: 220, speed: 130 },
    ],
    updrafts: [
      { id: "r1", x: 170, y: 275, w: 68, h: 445, active: true },
      { id: "r2", x: 1290, y: 235, w: 68, h: 485, active: false },
    ],
    valves: [{ x: 1135, y: 386, targetId: "r2" }],
    vents: [
      { x: 875, y: 125, period: 2.7, activeDuration: 1.15, phaseOffset: 0 },
      { x: 1110, y: 325, period: 2.9, activeDuration: 1.2, phaseOffset: 0.9 },
      { x: 1995, y: 95, period: 2.6, activeDuration: 1.1, phaseOffset: 0.4 },
    ],
    gauges: [
      { x: 310, y: 216, targetKnots: 28, label: "R1" },
      { x: 875, y: 156, targetKnots: 33, label: "R2" },
      { x: 1435, y: 176, targetKnots: 35, label: "R3" },
      { x: 1995, y: 126, targetKnots: 38, label: "R4" },
    ],
  },

  // 10. Grand Wind Station
  {
    id: 10,
    name: "Grand Wind Station",
    subtitle: "Calibrate all 5 master anemometers across the flagship complex.",
    parTime: 95,
    width: 2650,
    height: 920,
    spawn: { x: 70, y: 710 },
    silos: [
      { x: 250, y: 300, w: 150, h: 620, accent: PALETTE.orange },
      { x: 760, y: 220, w: 160, h: 700, accent: PALETTE.green },
      { x: 1280, y: 180, w: 170, h: 740, accent: PALETTE.goldDeep },
      { x: 1800, y: 240, w: 160, h: 680, accent: PALETTE.orange },
      { x: 2280, y: 170, w: 180, h: 750, accent: PALETTE.green },
    ],
    elevators: [
      { x: 420, y: 310, w: 34, h: 470 },
      { x: 1470, y: 190, w: 34, h: 590 },
    ],
    chutes: [
      { x1: 400, y1: 360, x2: 760, y2: 290 },
      { x1: 920, y1: 270, x2: 1280, y2: 230 },
      { x1: 1960, y1: 280, x2: 2280, y2: 220 },
    ],
    platforms: [
      { x: 0, y: 780, w: 480, h: 140, style: "ground" },
      { x: 1220, y: 780, w: 340, h: 140, style: "ground" },
      { x: 2200, y: 780, w: 450, h: 140, style: "ground" },
      { x: 240, y: 300, w: 170, h: 20, oneWay: false },
      { x: 750, y: 220, w: 180, h: 20, oneWay: false },
      { x: 1020, y: 390, w: 140, h: 20, oneWay: false },
      { x: 1270, y: 180, w: 190, h: 20, oneWay: false },
      { x: 1790, y: 240, w: 180, h: 20, oneWay: false },
      { x: 2270, y: 170, w: 200, h: 20, oneWay: false },
    ],
    hoppers: [
      { x: 470, y: 340, w: 110, h: 24, endX: 620, endY: 250, speed: 125 },
      { x: 1520, y: 320, w: 110, h: 24, endX: 1670, endY: 260, speed: 130 },
      { x: 2010, y: 310, w: 110, h: 24, endX: 2140, endY: 210, speed: 135 },
    ],
    updrafts: [
      { id: "g1", x: 160, y: 295, w: 68, h: 485, active: true },
      { id: "g2", x: 1190, y: 175, w: 68, h: 605, active: false },
      { id: "g3", x: 2190, y: 165, w: 68, h: 615, active: true },
    ],
    valves: [{ x: 1070, y: 356, targetId: "g2" }],
    vents: [
      { x: 810, y: 125, period: 2.8, activeDuration: 1.2, phaseOffset: 0 },
      { x: 1340, y: 85, period: 2.6, activeDuration: 1.1, phaseOffset: 0.8 },
      { x: 1850, y: 145, period: 2.7, activeDuration: 1.2, phaseOffset: 1.4 },
    ],
    gauges: [
      { x: 300, y: 236, targetKnots: 28, label: "M1" },
      { x: 815, y: 156, targetKnots: 32, label: "M2" },
      { x: 1340, y: 116, targetKnots: 36, label: "M3" },
      { x: 1855, y: 176, targetKnots: 38, label: "M4" },
      { x: 2345, y: 106, targetKnots: 42, label: "M5" },
    ],
  },
];
