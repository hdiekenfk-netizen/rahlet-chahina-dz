export interface ExpenseItem {
  id: string;
  label: string;
  amount: number;
}

export interface Trip {
  id: string;
  date: string; // YYYY-MM-DD
  fromState: string;
  fromDaira?: string;
  fromCommune?: string;
  fromRegion?: string;
  toState: string;
  toDaira?: string;
  toCommune?: string;
  toRegion?: string;
  distanceKm: number;
  freight: number;
  fuel: number;
  cargoType: string;
  truckNumber?: string;
  extraExpenses: ExpenseItem[];
  totalExpenses: number;
  netProfit: number;
  notes?: string;
}

export interface MaintenanceItem {
  id: string;
  title: string;
  currentKm: number;
  targetKm: number;
  date: string;
  cost: number;
  done: boolean;
}
