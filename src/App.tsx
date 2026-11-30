import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

function App() {
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');

  const [depositGoalId, setDepositGoalId] = useState<number | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  // 实时获取目标和存钱记录
  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());

  if (!goals || !deposits) return <div>加载中...</div>;

  // 添加目标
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

  // 存入一笔钱
  async function addDeposit() {
    if (!depositGoalId || !depositAmount) return;
    await db.deposits.add({
      goalId: depositGoalId,
      amount: Number(depositAmount),
      date: new Date().toISOString().slice(0, 10),
    });
    setDepositAmount('');
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: 20, fontFamily: 'sans-serif' }}>
      <h1 style={{ textAlign: 'center' }}>💰 我的存钱目标</h1>
      
      {/* 添加目标区 */}
      <div style={{ background: '#f5f5f5', padding: 16, borderRadius: 8, marginBottom: 20 }}>
        <h3>添加新目标</h3>
        <input placeholder="目标名称（比如 买相机）" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} style={{ marginRight: 8, marginBottom: 8, padding: 4 }} />
        <input placeholder="目标金额" type="number" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} style={{ marginRight: 8, marginBottom: 8, padding: 4 }} />
        <input placeholder="每月计划存（可选）" type="number" value={newGoalMonthly} onChange={e => setNewGoalMonthly(e.target.value)} style={{ marginRight: 8, marginBottom: 8, padding: 4 }} />
        <button onClick={addGoal} style={{ padding: '4px 12px', cursor: 'pointer' }}>添加目标</button>
      </div>

      {/* 存入区 */}
      <div style={{ background: '#e8f4f8', padding: 16, borderRadius: 8, marginBottom: 20 }}>
        <h3>存入一笔钱</h3>
        <select onChange={e => setDepositGoalId(Number(e.target.value))} value={depositGoalId ?? ''} style={{ marginRight: 8, padding: 4 }}>
          <option value="">选择目标</option>
          {goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <input placeholder="金额" type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} style={{ marginRight: 8, padding: 4 }} />
        <button onClick={addDeposit} style={{ padding: '4px 12px', cursor: 'pointer' }}>存入</button>
      </div>

      <h2>目标列表</h2>
      {goals.length === 0 && <p>还没有目标，在上面添加一个吧。</p>}
      {goals.map((g: Goal) => {
        // 计算这个目标下存了多少钱
        const saved = deposits.filter(d => d.goalId === g.id).reduce((sum, d) => sum + d.amount, 0);
        const remaining = Math.max(0, g.targetAmount - saved);
        const progress = Math.min(100, (saved / g.targetAmount) * 100);
        
        // 计算还要几个月
        let monthsText = "";
        if (remaining <= 0) {
          monthsText = "🎉 目标已达成！";
        } else if (g.monthlyPlan > 0) {
          const months = Math.ceil(remaining / g.monthlyPlan);
          monthsText = `按计划还需约 ${months} 个月`;
        }

        return (
          <div key={g.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 16, marginBottom: 12, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>{g.name}</h3>
            <p style={{ margin: '0 0 10px 0', color: '#666' }}>
              目标 {g.targetAmount} 元 · 已存 {saved} 元 · 剩余 {remaining} 元
            </p>
            
            {/* 进度条 */}
            <div style={{ background: '#eee', height: 16, borderRadius: 8, marginBottom: 10, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, background: '#41b883', height: '100%', transition: 'width 0.3s' }} />
            </div>
            
            <p style={{ margin: 0, fontSize: '14px', color: '#41b883', fontWeight: 'bold' }}>
              进度 {progress.toFixed(1)}% {monthsText}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default App;
