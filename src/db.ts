import Dexie, { type EntityTable } from 'dexie';

export interface Goal {
  id: number;
  name: string;
  targetAmount: number;
  monthlyPlan: number;
  status: string;
  createdAt: string;
}

const db = new Dexie('MoneySiteDB') as Dexie & {
  goals: EntityTable<Goal, 'id'>;
};

db.version(1).stores({
  goals: '++id, status',
});

export { db };