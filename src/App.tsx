import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

function App() {
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');

  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮');
  const [expenseNote, setExpenseNote] = useState('');

  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());

  if (!goals || !deposits || !expenses) return <div style={{ color: 'white', textAlign: 'center', marginTop: 100, fontSize: 20, letterSpacing: 2 }}>✨ 正在唤醒财富引擎...</div>;

  const totalSaved = deposits.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);

  async function addGoal() {
    if (!newGoalName || !newGoalTarget) return alert('请填写目标和金额');
    await db.goals.add({
      name: newGoalName,
      targetAmount: Number(newGoalTarget),
      monthlyPlan: Number(newGoalMonthly) || 0,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNewGoalName(''); setNewGoalTarget(''); setNewGoalMonthly('');
  }

  async function addDeposit(goalId: number, amountStr: string) {
    if (!amountStr) return;
    await db.deposits.add({
      goalId: goalId,
      amount: Number(amountStr),
      date: new Date().toISOString().slice(0, 10),
    });
  }

  async function addExpense() {
    if (!expenseAmount) return alert('请输入支出金额');
    await db.expenses.add({
      amount: Number(expenseAmount),
      category: expenseCategory,
      note: expenseNote,
      date: new Date().toISOString().slice(0, 10),
    });
    setExpenseAmount(''); setExpenseNote('');
  }

  async function deleteGoal(id: number) {
    if(window.confirm('确定要删除这个目标吗？')) {
      await db.goals.delete(id);
      await db.deposits.where('goalId').equals(id).delete();
    }
  }

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden', background: '#09090b', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
      
      {/* 高级动态极光背景 */}
      <style>{`
        @keyframes float1 { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-50px, 50px) scale(1.1); } 100% { transform: translate(0, 0) scale(1); } }
        @keyframes float2 { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(50px, -50px) scale(1.2); } 100% { transform: translate(0, 0) scale(1); } }
        .orb-1 { position: absolute; top: -10%; left: -10%; width: 60vw; height: 60vw; background: radial-gradient(circle, rgba(139,92,246,0.15) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; animation: float1 15s ease-in-out infinite; pointer-events: none; }
        .orb-2 { position: absolute; bottom: -20%; right: -10%; width: 70vw; height: 70vw; background: radial-gradient(circle, rgba(6,182,212,0.12) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; animation: float2 20s ease-in-out infinite; pointer-events: none; }
        .orb-3 { position: absolute; top: 40%; left: 30%; width: 40vw; height: 40vw; background: radial-gradient(circle, rgba(236,72,153,0.08) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; animation: float1 25s ease-in-out infinite reverse; pointer-events: none; }

        .glass-card { background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 24px; padding: 24px; margin-bottom: 24px; box-shadow: 0 8px 32px rgba(0,0,0,0.4); transition: transform 0.3s ease, border-color 0.3s ease; }
        .glass-card:hover { border-color: rgba(255, 255, 255, 0.15); }
        
        .glass-input { width: 100%; background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(255, 255, 255, 0.1); color: #fff; padding: 14px 16px; border-radius: 14px; font-size: 15px; outline: none; margin-bottom: 12px; transition: all 0.3s ease; box-sizing: border-box; }
        .glass-input:focus { border-color: rgba(139,92,246,0.8); box-shadow: 0 0 15px rgba(139,92,246,0.3); background: rgba(0,0,0,0.6); }
        .glass-input::placeholder { color: rgba(255, 255, 255, 0.3); }
        
        .glass-btn { width: 100%; padding: 14px; border: none; border-radius: 14px; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.3s ease; color: white; }
        .glass-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
        .glass-btn:active { transform: translateY(0); }
        .btn-primary { background: linear-gradient(135deg, #8b5cf6, #6366f1); box-shadow: 0 4px 20px rgba(139,92,246,0.4); }
        .btn-danger { background: linear-gradient(135deg, #ef4444, #f43f5e); box-shadow: 0 4px 20px rgba(239,68,68,0.3); }
        
        select.glass-input { appearance: none; background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e"); background-repeat: no-repeat; background-position: right 1rem center; background-size: 1em; }
        
        .text-glow { text-shadow: 0 0 20px rgba(255,255,255,0.3); }
      `}</style>

      {/* 极光背景元素 */}
      <div className="orb-1"></div>
      <div className="orb-2"></div>
      <div className="orb-3"></div>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
        
        <h1 className="text-glow" style={{ fontSize: 36, fontWeight: 800, color: '#fff', margin: '0 0 32px 0', letterSpacing: '-1px' }}>Wealth.</h1>

        {/* 顶部数据总览 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 32 }}>
          <div className="glass-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: 500, marginBottom: 8, letterSpacing: 1 }}>TOTAL SAVED</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>¥ {totalSaved}</div>
          </div>
          <div className="glass-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: 500, marginBottom: 8, letterSpacing: 1 }}>TOTAL SPENT</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>¥ {totalExpense}</div>
          </div>
        </div>

        {/* 目标列表 */}
        <div style={{ fontSize: 20, fontWeight: 600, color: '#fff', marginBottom: 16 }}>目标追踪</div>
        {goals.map((g: Goal) => {
          const saved = deposits.filter(d => d.goalId === g.id).reduce((sum, d) => sum + d.amount, 0);
          const remaining = Math.max(0, g.targetAmount - saved);
          const progress = Math.min(100, (saved / g.targetAmount) * 100);
          const monthsText = remaining <= 0 ? "已完成" : (g.monthlyPlan > 0 ? `还需 ${Math.ceil(remaining / g.monthlyPlan)} 个月` : "未设计划");

          return (
            <div key={g.id} className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 18, fontWeight: 600, color: '#fff' }}>{g.name}</div>
                <button onClick={() => deleteGoal(g.id!)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'rgba(255,255,255,0.5)', padding: '6px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer', transition: 'all 0.2s' }}>删除</button>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 12 }}>
                <span>目标: ¥{g.targetAmount}</span>
                <span style={{ color: progress >= 100 ? '#34d399' : '#a78bfa', fontWeight: 600 }}>{progress.toFixed(1)}%</span>
              </div>

              {/* 科技感进度条 */}
              <div style={{ background: 'rgba(255,255,255,0.1)', height: 6, borderRadius: 3, marginBottom: 16, overflow: 'hidden' }}>
                <div style={{ width: `${progress}%`, background: progress >= 100 ? '#34d399' : 'linear-gradient(90deg, #8b5cf6, #6366f1)', height: '100%', borderRadius: 3, boxShadow: '0 0 10px rgba(139,92,246,0.8)', transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)' }} />
              </div>

              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>
                剩余 ¥{remaining} <span style={{ margin: '0 8px' }}>|</span> {monthsText}
              </div>
              
              <div style={{ display: 'flex', gap: 10 }}>
                <input type="number" placeholder="存入金额" className="glass-input" style={{ marginBottom: 0, flex: 1 }} onKeyDown={(e: any) => {
                  if(e.key === 'Enter') { addDeposit(g.id!, e.target.value); e.target.value = ''; }
                }} />
                <button className="glass-btn btn-primary" style={{ width: 'auto', padding: '0 24px', borderRadius: 14 }} onClick={(e: any) => {
                  const input = e.target.previousSibling;
                  addDeposit(g.id!, input.value); input.value = '';
                }}>存入</button>
              </div>
            </div>
          );
        })}

        {/* 添加新目标 */}
        <div style={{ fontSize: 20, fontWeight: 600, color: '#fff', margin: '32px 0 16px' }}>创建目标</div>
        <div className="glass-card">
          <input placeholder="目标名称 (如：环球旅行基金)" className="glass-input" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} />
          <input placeholder="目标金额 (¥)" type="number" className="glass-input" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} />
          <input placeholder="每月计划存 (¥)" type="number" className="glass-input" value={newGoalMonthly} onChange={e => setNewGoalMonthly(e.target.value)} />
          <button className="glass-btn btn-primary" onClick={addGoal} style={{ marginTop: 8 }}>添加目标</button>
        </div>

        {/* 日常支出记录 */}
        <div style={{ fontSize: 20, fontWeight: 600, color: '#fff', margin: '32px 0 16px' }}>记录支出</div>
        <div className="glass-card">
          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <input placeholder="金额 (¥)" type="number" className="glass-input" style={{ marginBottom: 0, flex: 1 }} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} />
            <select className="glass-input" style={{ marginBottom: 0, flex: 1 }} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}>
              <option style={{ color: '#000' }}>餐饮</option>
              <option style={{ color: '#000' }}>交通</option>
              <option style={{ color: '#000' }}>购物</option>
              <option style={{ color: '#000' }}>娱乐</option>
              <option style={{ color: '#000' }}>其他</option>
            </select>
          </div>
          <input placeholder="备注 (如：星巴克买咖啡)" className="glass-input" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} />
          <button className="glass-btn btn-danger" onClick={addExpense} style={{ marginTop: 8 }}>确认支出</button>
        </div>

        {/* 支出流水 */}
        <div style={{ fontSize: 20, fontWeight: 600, color: '#fff', margin: '32px 0 16px' }}>最近流水</div>
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          {expenses.length === 0 && <div style={{ padding: 30, textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>暂无流水记录</div>}
          {expenses.slice().reverse().map((e, index) => (
            <div key={e.id} style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: index !== expenses.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none', transition: 'background 0.2s' }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 500, color: '#fff', marginBottom: 6 }}>{e.note || e.category}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', letterSpacing: 1 }}>{e.date} · {e.category}</div>
              </div>
              <div style={{ fontSize: 18, fontWeight: 600, color: '#f43f5e' }}>- ¥{e.amount}</div>
            </div>
          ))}
        </div>

        <div style={{ height: 60 }}></div>
      </div>
    </div>
  );
}

export default App;
