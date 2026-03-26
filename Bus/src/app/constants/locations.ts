// locations.ts

export interface Location {
  id: string;
  name: string;
  km: number;
}

export const LOCATIONS: Location[] = [
  // --- METRO MANILA (ORIGIN HUBS) ---
  { id: "mnl-p", name: "Manila (Pasay)", km: 0 },
  { id: "mnl-c", name: "Manila (Cubao)", km: 10 },

  // --- FAR NORTH (ILOCOS & BENGUET) ---
  { id: "bag", name: "Baguio City", km: 250 },
  { id: "is-v", name: "Ilocos Sur (Vigan)", km: 405 },
  { id: "in-l", name: "Ilocos Norte (Laoag)", km: 485 },
  { id: "in-p", name: "Ilocos Norte (Pagudpud)", km: 560 },

  // --- FAR NORTH EAST (CAGAYAN VALLEY) ---
  { id: "isab-s", name: "Isabela (Santiago)", km: 325 },
  { id: "cag-t", name: "Cagayan (Tuguegarao)", km: 480 },
  { id: "cag-a", name: "Cagayan (Aparri)", km: 590 },

  // --- SOUTH LUZON (BICOL REGION) ---
  { id: "que-l", name: "Quezon (Lucena)", km: 130 },
  { id: "cam-n", name: "Camarines Norte (Daet)", km: 345 },
  { id: "cam-s", name: "Camarines Sur (Naga)", km: 430 },
  { id: "alb-l", name: "Albay (Legazpi)", km: 480 },
  { id: "sor-s", name: "Sorsogon City", km: 530 },
  { id: "sor-m", name: "Sorsogon (Matnog)", km: 595 },
];