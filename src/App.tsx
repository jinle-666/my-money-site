import { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

export default function App() {
  const [activeTab, setActiveTab] = useState<'goals' | 'expenses' | 'stats'>('goals');
  
  // 表单状态
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮');
  const [expenseNote, setExpenseNote] = useState('');

  // 预算设置（存在 localStorage 里，不占用数据库）
  const [budget, setBudget] = useState(() => Number(localStorage.getItem('monthlyBudget')) || 0);
  const [isSettingBudget, setIsSettingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState('');

  // 读取数据库
  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('monthlyBudget', budget.toString());
  }, [budget]);

  if (!goals || !deposits || !expenses) return <div style={{ color: 'white', textAlign: 'center', marginTop: 100 }}>加载中...</div>;

  // 统计计算
  const totalSaved = deposits.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  
  // 当月预算计算
  const currentMonth = new Date().toISOString().slice(0, 7); // "2023-10"
  const monthExpense = expenses.filter(e => e.date.startsWith(currentMonth)).reduce((s, e) => s + e.amount, 0);
  const budgetPercent = budget > 0 ? Math.min(100, (monthExpense / budget) * 100) : 0;
  const isOverBudget = budget > 0 && monthExpense > budget;

  // 导出备份
  const exportData = () => {
    const data = JSON.stringify({ goals, deposits, expenses }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Wealth_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
  };

  // 导入恢复
  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.goals && data.deposits && data.expenses) {
          if(window.confirm('导入将覆盖当前所有数据，确定继续吗？')) {
            await db.goals.clear(); await db.deposits.clear(); await db.expenses.clear();
            await db.goals.bulkAdd(data.goals);
            await db.deposits.bulkAdd(data.deposits);
            await db.expenses.bulkAdd(data.expenses);
            alert('数据恢复成功！');
          }
        } else {
          alert('文件格式不正确');
        }
      } catch (err) {
        alert('读取文件失败');
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // 重置 input
  };

  // 各种操作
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

  // 生成分类统计数据供环形图使用
  const categoryStats = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const colors = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981'];
  let currentOffset = 0;

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: '#09090b', fontFamily: 'system-ui, -apple-system, sans-serif', paddingBottom: 90 }}>
      
      <style>{`
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-15px); } 100% { transform: translateY(0px); } }
        .orb { position: absolute; border-radius: 50%; filter: blur(80px); z-index: 0; opacity: 0.6; animation: float 10s infinite; }
        .orb-1 { top: -10%; left: -10%; width: 60vw; height: 60vw; background: #8b5cf6; }
        .orb-2 { bottom: 10%; right: -10%; width: 50vw; height: 50vw; background: #06b6d4; animation-delay: -5s; }
        
        .glass-card { background: rgba(255, 255, 255, 0.04); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 24px; padding: 24px; margin-bottom: 24px; box-shadow: 0 8px 32px rgba(0,0,0,0.4); position: relative; z-index: 1; transition: transform 0.2s; }
        .glass-card.done { border: 1px solid rgba(250, 204, 21, 0.5); box-shadow: 0 0 30px rgba(250, 204, 21, 0.15); background: linear-gradient(180deg, rgba(250, 204, 21, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%); }
        
        .glass-input { width: 100%; background: rgba(0, 0, 0, 0.4); border: 1px solid rgba(255, 255, 255, 0.1); color: #fff; padding: 14px 16px; border-radius: 14px; font-size: 15px; outline: none; margin-bottom: 12px; box-sizing: border-box; transition: all 0.3s; }
        .glass-input:focus { border-color: rgba(139,92,246,0.8); box-shadow: 0 0 15px rgba(139,92,246,0.3); background: rgba(0,0,0,0.6); }
        .glass-btn { width: 100%; padding: 14px; border: none; border-radius: 14px; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.2s; color: white; }
        .glass-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
        .btn-primary { background: linear-gradient(135deg, #8b5cf6, #6366f1); box-shadow: 0 4px 20px rgba(139,92,246,0.4); }
        .btn-danger { background: linear-gradient(135deg, #ef4444, #f43f5e); box-shadow: 0 4px 20px rgba(239,68,68,0.3); }
        
        .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(9, 9, 11, 0.85); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1px solid rgba(255, 255, 255, 0.1); display: flex; justify-content: space-around; padding: 16px 0 24px; z-index: 100; }
        .nav-item { color: rgba(255,255,255,0.4); font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.3s; text-align: center; }
        .nav-item.active { color: #a78bfa; text-shadow: 0 0 10px rgba(167,139,250,0.5); transform: scale(1.1); }
        
        .donut-chart { transition: stroke-dashoffset 1s ease-in-out; transform-origin: center; transform: rotate(-90deg); }
      `}</style>

      <div className="orb orb-1"></div>
      <div className="orb orb-2"></div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '30px 20px' }}>
        
        {/* 顶部 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: '#fff', margin: 0, letterSpacing: '-1px' }}>Wealth.</h1>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => fileInputRef.current?.click()} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '8px 12px', borderRadius: 12, fontSize: 13, cursor: 'pointer' }}>导入</button>
            <button onClick={exportData} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '8px 12px', borderRadius: 12, fontSize: 13, cursor: 'pointer' }}>备份</button>
            <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
          </div>
        </div>

        {/* 数据看板 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 30, position: 'relative', zIndex: 1 }}>
          <div className="glass-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>TOTAL SAVED</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#34d399' }}>¥ {totalSaved}</div>
          </div>
          <div className="glass-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>TOTAL SPENT</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#f43f5e' }}>¥ {totalExpense}</div>
          </div>
        </div>

        {/* 目标页 */}
        {activeTab === 'goals' && (
          <div style={{ position: 'relative', zIndex: 1 }}>
            {goals.map((g: Goal) => {
              const saved = deposits.filter(d => d.goalId === g.id).reduce((sum, d) => sum + d.amount, 0);
              const remaining = Math.max(0, g.targetAmount - saved);
              const progress = Math.min(100, (saved / g.targetAmount) * 100);
              const isDone = progress >= 100;

              return (
                <div key={g.id} className={`glass-card ${isDone ? 'done' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: isDone ? '#facc15' : '#fff' }}>
                      {isDone ? '👑 ' : ''}{g.name}
                    </div>
                    <button onClick={() => deleteGoal(g.id!)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', fontSize: 12, cursor: 'pointer' }}>删除</button>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 12 }}>
                    <span>目标: ¥{g.targetAmount}</span>
                    <span style={{ color: isDone ? '#facc15' : '#a78bfa', fontWeight: 600 }}>{progress.toFixed(1)}%</span>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.1)', height: 6, borderRadius: 3, marginBottom: 16 }}>
                    <div style={{ width: `${progress}%`, background: isDone ? '#facc15' : 'linear-gradient(90deg, #8b5cf6, #6366f1)', height: '100%', borderRadius: 3, boxShadow: '0 0 10px rgba(139,92,246,0.5)' }} />
                  </div>

                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 16 }}>剩余 ¥{remaining}</div>
                  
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
              <button className="glass-btn btn-primary" onClick={addGoal}>确认创建</button>
            </div>
          </div>
        )}

        {/* 记账页 */}
        {activeTab === 'expenses' && (
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <h3 style={{ color: '#fff', margin: 0 }}>本月预算</h3>
                <button onClick={() => { setTempBudget(budget.toString()); setIsSettingBudget(!isSettingBudget); }} style={{ background: 'none', border: 'none', color: '#a78bfa', cursor: 'pointer' }}>设置</button>
              </div>
              
              {isSettingBudget ? (
                <div style={{ display: 'flex', gap: 10 }}>
                  <input type="number" placeholder="输入本月总预算" className="glass-input" style={{ marginBottom: 0, flex: 1 }} value={tempBudget} onChange={e => setTempBudget(e.target.value)} />
                  <button className="glass-btn btn-primary" style={{ width: 'auto', padding: '0 20px' }} onClick={() => { setBudget(Number(tempBudget)); setIsSettingBudget(false); }}>保存</button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: isOverBudget ? '#f43f5e' : '#fff', marginBottom: 8 }}>
                    <span>已花: ¥{monthExpense}</span>
                    <span>预算: ¥{budget}</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.1)', height: 10, borderRadius: 5, overflow: 'hidden' }}>
                    <div style={{ width: `${budgetPercent}%`, background: isOverBudget ? '#f43f5e' : '#34d399', height: '100%', borderRadius: 5, transition: 'width 0.5s' }} />
                  </div>
                  {isOverBudget && <div style={{ color: '#f43f5e', fontSize: 12, marginTop: 8 }}>⚠️ 警告：本月支出已超出预算！</div>}
                </div>
              )}
            </div>

            <div className="glass-card">
              <h3 style={{ color: '#fff', marginTop: 0, marginBottom: 20 }}>新增支出</h3>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <input placeholder="金额 (¥)" type="number" className="glass-input" style={{ marginBottom: 0, flex: 1 }} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} />
                <select className="glass-input" style={{ marginBottom: 0, flex: 1, color: '#fff' }} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}>
                  <option style={{ color: '#000' }}>餐饮</option><option style={{ color: '#000' }}>交通</option>
                  <option style={{ color: '#000' }}>购物</option><option style={{ color: '#000' }}>娱乐</option><option style={{ color: '#000' }}>其他</option>
                </select>
              </div>
              <input placeholder="备注" className="glass-input" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} />
              <button className="glass-btn btn-danger" onClick={addExpense}>记一笔</button>
            </div>
          </div>
        )}

        {/* 统计页 - 环形图 */}
        {activeTab === 'stats' && (
          <div className="glass-card" style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ color: '#fff', marginTop: 0, marginBottom: 20, width: '100%', textAlign: 'left' }}>支出结构分析</h3>
            
            {totalExpense === 0 ? (
              <div style={{ color: 'rgba(255,255,255,0.4)', padding: 40 }}>暂无数据可供分析</div>
            ) : (
              <div style={{ position: 'relative', width: 220, height: 220, margin: '20px 0' }}>
                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
                  {Object.entries(categoryStats).map(([cat, amount], index) => {
                    const percent = (amount / totalExpense) * 100;
                    const strokeDasharray = `${percent} ${100 - percent}`;
                    const strokeDashoffset = 25 - currentOffset;
                    currentOffset += percent;
                    return (
                      <circle
                        key={cat}
                        cx="50" cy="50" r="40"
                        fill="transparent"
                        stroke={colors[index % colors.length]}
                        strokeWidth="12"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        className="donut-chart"
                        pathLength="100"
                      />
                    );
                  })}
                </svg>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>总支出</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#fff' }}>¥{totalExpense}</div>
                </div>
              </div>
            )}

            <div style={{ width: '100%', marginTop: 20 }}>
              {Object.entries(categoryStats).map(([cat, amount], index) => (
                <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 5, background: colors[index % colors.length] }}></div>
                    <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>{cat}</span>
                  </div>
                  <span style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>¥{amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* 底部导航栏 */}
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
