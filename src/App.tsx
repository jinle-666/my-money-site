import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

function App() {
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');
  
  const goals = useLiveQuery(() => db.goals.toArray());

  if (!goals) return <div>加载中...</div>;

  async function addGoal() {
    if (!newGoalName || !newGoalTarget) return;
    await db.goals.add({
      name: newGoalName,
      targetAmount: Number(newGoalTarget),
      monthlyPlan: Number(newGoalMonthly) || 0,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNewGoalName(''); setNewGoalTarget(''); setNewGoalMonthly('');
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: 20, fontFamily: 'sans-serif' }}>
      <h1>💰 我的存钱目标</h1>
      
      <div style={{ background: '#f5f5f5', padding: 16, borderRadius: 8, marginBottom: 20 }}>
        <h3>添加新目标</h3>
        <input placeholder="目标名称（比如 买相机）" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} style={{ marginRight: 8, marginBottom: 8 }} />
        <input placeholder="目标金额" type="number" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} style={{ marginRight: 8, marginBottom: 8 }} />
        <input placeholder="每月计划存（可选）" type="number" value={newGoalMonthly} onChange={e => setNewGoalMonthly(e.target.value)} style={{ marginRight: 8, marginBottom: 8 }} />
        <button onClick={addGoal} style={{ padding: '4px 12px' }}>添加目标</button>
      </div>

      <h2>目标列表</h2>
      {goals.length === 0 && <p>还没有目标，在上面添加一个吧。</p>}
      {goals.map((g: Goal) => (
        <div key={g.id} style={{ border: '1px solid #ccc', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <h3>{g.name}</h3>
          <p>目标 {g.targetAmount} 元 · 每月计划存 {g.monthlyPlan} 元</p>
        </div>
      ))}
    </div>
  );
}

export default App;