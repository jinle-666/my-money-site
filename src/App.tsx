import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

function App() {
  // 状态：当前所在的标签页 (goals, expenses, stats)
  const [activeTab, setActiveTab] = useState<'goals' | 'expenses' | 'stats'>('goals');
  
  // 表单状态
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮');
  const [expenseNote, setExpenseNote] = useState('');

  // 数据库实时数据
  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());

  if (!goals || !deposits || !expenses) return <div style={{ color: 'white', textAlign: 'center', marginTop: 100 }}>加载中...</div>;

  // 全局统计
  const totalSaved = deposits.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);

  // 导出数据 (高级备份功能)
  const exportData = () => {
    const data = JSON.stringify({ goals, deposits, expenses }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Wealth_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
  };

  // 各种操作函数
  const addGoal = async () => {
    if (!newGoalName || !newGoalTarget) return alert('请填写目标和金额');
    await db.goals.add({
      name: newGoalName, targetAmount: Number(newGoalTarget),
      monthlyPlan: Number(newGoalMonthly) || 0, status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNewGoalName(''); setNewGoalTarget(''); setNewGoalMonthly('');
  };

  const addDeposit = async (goalId: number, amountStr: string) => {
    if (!amountStr) return;
    await db.deposits.add({ goalId, amount: Number(amountStr), date: new Date().toISOString().slice(0, 10) });
  };

  const addExpense = async () => {
    if (!expenseAmount) return alert('请输入支出金额');
    await db.expenses.add({
      amount: Number(expenseAmount), category: expenseCategory,
      note: expenseNote, date: new Date().toISOString().slice(0, 10),
    });
    setExpenseAmount(''); setExpenseNote('');
  };

  const deleteGoal = async (id: number) => {
    if(window.confirm('确定删除该目标及所有相关存款记录吗？')) {
      await db.goals.delete(id);
      await db.deposits.where('goalId').equals(id).delete();
    }
  };

  // 计算分类统计
  const categoryStats = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden', background: '#09090b', fontFamily: 'system-ui, -apple-system, sans-serif', paddingBottom: 90 }}>
      
      {/* 高级极光背景 */}
      <style>{`
        @keyframes float1 { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-50px, 50px) scale(1.1); } 100% { transform: translate(0, 0) scale(1); } }
        @keyframes float2 { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(50px, -50px) scale(1.2); } 100% { transform: translate(0, 0) scale(1); } }
        .orb-1 { position: absolute; top: -10%; left: -10%; width: 60vw; height: 60vw; background: radial-gradient(circle, rgba(139,92,246,0.15) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; animation: float1 15s ease-in-out infinite; pointer-events: none; z-index: 0; }
        .orb-2 { position: absolute; bottom: -20%; right: -10%; width: 70vw; height: 70vw; background: radial-gradient(circle, rgba(6,182,212,0.12) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; animation: float2 20s ease-in-out infinite; pointer-events: none; z-index: 0; }
        .glass-card { background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 24px; padding: 24px; margin-bottom: 24px; box-shadow: 0 8px 32px rgba(0,0,0,0.4); position: relative; z-index: 1; }
        .glass-card.done { border: 1px solid rgba(250, 204, 21, 0.5); box-shadow: 0 0 30px rgba(250, 204, 21, 0.15); background: linear-gradient(180deg, rgba(250, 204, 21, 0.05) 0%, rgba(255, 255, 255, 0.03) 100%); }
        .glass-input { width: 100%; background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(255, 255, 255, 0.1); color: #fff; padding: 14px 16px; border-radius: 14px; font-size: 15px; outline: none; margin-bottom: 12px; box-sizing: border-box; transition: all 0.3s; }
        .glass-input:focus { border-color: rgba(139,92,246,0.8); box-shadow: 0 0 15px rgba(139,92,246,0.3); background: rgba(0,0,0,0.6); }
        .glass-btn { width: 100%; padding: 14px; border: none; border-radius: 14px; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.3s; color: white; }
        .glass-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
        .btn-primary { background: linear-gradient(135deg, #8b5cf6, #6366f1); box-shadow: 0 4px 20px rgba(139,92,246,0.4); }
        .btn-danger { background: linear-gradient(135deg, #ef4444, #f43f5e); box-shadow: 0 4px 20px rgba(239,68,68,0.3); }
        
        /* 底部导航栏 */
        .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(9, 9, 11, 0.8); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid rgba(255, 255, 255, 0.1); display: flex; justify-content: space-around; padding: 16px 0 24px; z-index: 100; }
        .nav-item { color: rgba(255,255,255,0.4); font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.3s; text-align: center; }
        .nav-item.active { color: #a78bfa; text-shadow: 0 0 10px rgba(167,139,250,0.5); transform: scale(1.1); }
      `}</style>

      <div className="orb-1"></div>
      <div className="orb-2"></div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '30px 20px' }}>
        
        {/* 顶部标题和导出按钮 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: '#fff', margin: 0, letterSpacing: '-1px', textShadow: '0 0 20px rgba(255,255,255,0.3)' }}>Wealth.</h1>
          <button onClick={exportData} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 12, fontSize: 13, cursor: 'pointer' }}>备份数据</button>
        </div>

        {/* 数据看板 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 30, position: 'relative', zIndex: 1 }}>
          <div className="glass-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 8, letterSpacing: 1 }}>TOTAL SAVED</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#34d399' }}>¥ {totalSaved}</div>
          </div>
          <div className="glass-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 8, letterSpacing: 1 }}>TOTAL SPENT</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#f43f5e' }}>¥ {totalExpense}</div>
          </div>
        </div>

        {/* 目标页 */}
        {activeTab === 'goals' && (
          <div>
            {goals.map((g: Goal) => {
              const saved = deposits.filter(d => d.goalId === g.id).reduce((sum, d) => sum + d.amount, 0);
              const remaining = Math.max(0, g.targetAmount - saved);
              const progress = Math.min(100, (saved / g.targetAmount) * 100);
              const isDone = progress >= 100;
              const monthsText = isDone ? "目标达成" : (g.monthlyPlan > 0 ? `还需 ${Math.ceil(remaining / g.monthlyPlan)} 个月` : "未设计划");

              return (
                <div key={g.id} className={`glass-card ${isDone ? 'done' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: isDone ? '#facc15' : '#fff' }}>
                      {isDone ? '👑 ' : ''}{g.name}
                    </div>
                    <button onClick={() => deleteGoal(g.id!)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'rgba(255,255,255,0.5)', padding: '6px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}>删除</button>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 12 }}>
                    <span>目标: ¥{g.targetAmount}</span>
                    <span style={{ color: isDone ? '#facc15' : '#a78bfa', fontWeight: 600 }}>{progress.toFixed(1)}%</span>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.1)', height: 6, borderRadius: 3, marginBottom: 16, overflow: 'hidden' }}>
                    <div style={{ width: `${progress}%`, background: isDone ? 'linear-gradient(90deg, #facc15, #f59e0b)' : 'linear-gradient(90deg, #8b5cf6, #6366f1)', height: '100%', borderRadius: 3, boxShadow: isDone ? '0 0 10px rgba(250,204,21,0.8)' : '0 0 10px rgba(139,92,246,0.8)' }} />
                  </div>

                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>剩余 ¥{remaining} · {monthsText}</div>
                  
                  {!isDone && (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input type="number" placeholder="存入金额" className="glass-input" style={{ marginBottom: 0, flex: 1 }} onKeyDown={(e: any) => {
                        if(e.key === 'Enter') { addDeposit(g.id!, e.target.value); e.target.value = ''; }
                      }} />
                      <button className="glass-btn btn-primary" style={{ width: 'auto', padding: '0 24px' }} onClick={(e: any) => {
                        const input = e.target.previousSibling;
                        addDeposit(g.id!, input.value); input.value = '';
                      }}>存入</button>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="glass-card" style={{ marginTop: 40 }}>
              <h3 style={{ color: '#fff', marginTop: 0, marginBottom: 20 }}>添加新目标</h3>
              <input placeholder="目标名称" className="glass-input" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} />
              <input placeholder="目标金额 (¥)" type="number" className="glass-input" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} />
              <input placeholder="每月计划存 (¥)" type="number" className="glass-input" value={newGoalMonthly} onChange={e => setNewGoalMonthly(e.target.value)} />
              <button className="glass-btn btn-primary" onClick={addGoal}>确认创建</button>
            </div>
          </div>
        )}

        {/* 记账页 */}
        {activeTab === 'expenses' && (
          <div>
            <div className="glass-card">
              <h3 style={{ color: '#fff', marginTop: 0, marginBottom: 20 }}>新增支出</h3>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <input placeholder="金额 (¥)" type="number" className="glass-input" style={{ marginBottom: 0, flex: 1 }} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} />
                <select className="glass-input" style={{ marginBottom: 0, flex: 1, color: '#fff' }} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}>
                  <option style={{ color: '#000' }}>餐饮</option><option style={{ color: '#000' }}>交通</option>
                  <option style={{ color: '#000' }}>购物</option><option style={{ color: '#000' }}>娱乐</option><option style={{ color: '#000' }}>其他</option>
                </select>
              </div>
              <input placeholder="备注（如：星巴克）" className="glass-input" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} />
              <button className="glass-btn btn-danger" onClick={addExpense}>记一笔</button>
            </div>

            <div className="glass-card" style={{ padding: 0, overflow: 'hidden', marginTop: 30 }}>
              {expenses.length === 0 && <div style={{ padding: 30, textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>暂无流水记录</div>}
              {expenses.slice().reverse().map((e, index) => (
                <div key={e.id} style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: index !== expenses.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 500, color: '#fff', marginBottom: 6 }}>{e.note || e.category}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{e.date} · {e.category}</div>
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 600, color: '#f43f5e' }}>- ¥{e.amount}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 统计页 */}
        {activeTab === 'stats' && (
          <div className="glass-card">
            <h3 style={{ color: '#fff', marginTop: 0, marginBottom: 24 }}>支出结构分析</h3>
            {Object.keys(categoryStats).length === 0 && <div style={{ color: 'rgba(255,255,255,0.4)', textAlign: 'center' }}>暂无数据可供分析</div>}
            
            {Object.entries(categoryStats).map(([cat, amount]) => {
              const percent = (amount / totalExpense) * 100;
              return (
                <div key={cat} style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#fff', marginBottom: 8 }}>
                    <span>{cat}</span>
                    <span style={{ fontWeight: 'bold' }}>¥{amount} ({percent.toFixed(1)}%)</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.1)', height: 8, borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${percent}%`, background: 'linear-gradient(90deg, #f43f5e, #ec4899)', height: '100%', borderRadius: 4 }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* 底部 App 导航栏 */}
      <div className="bottom-nav">
        <div className={`nav-item ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>
          <div style={{ fontSize: 20, marginBottom: 4 }}>🎯</div>目标
        </div>
        <div className={`nav-item ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => setActiveTab('expenses')}>
          <div style={{ fontSize: 20, marginBottom: 4 }}>💸</div>记账
        </div>
        <div className={`nav-item ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
          <div style={{ fontSize: 20, marginBottom: 4 }}>📊</div>统计
        </div>
      </div>

    </div>
  );
}

export default App;
