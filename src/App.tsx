import { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

export default function App() {
  const [activeTab, setActiveTab] = useState<'goals' | 'expenses' | 'stats'>('goals');
  
  // 表单状态
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮');
  const [expenseNote, setExpenseNote] = useState('');

  // 预算设置
  const [budget, setBudget] = useState(() => Number(localStorage.getItem('monthlyBudget')) || 0);
  const [isSettingBudget, setIsSettingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState('');

  // 数据库读取
  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('monthlyBudget', budget.toString());
  }, [budget]);

  if (!goals || !deposits || !expenses) return <div style={{ color: '#888', textAlign: 'center', marginTop: 100, letterSpacing: 2 }}>INITIALIZING...</div>;

  // 统计计算
  const totalSaved = deposits.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthExpense = expenses.filter(e => e.date.startsWith(currentMonth)).reduce((s, e) => s + e.amount, 0);
  const budgetPercent = budget > 0 ? Math.min(100, (monthExpense / budget) * 100) : 0;
  const isOverBudget = budget > 0 && monthExpense > budget;

  const exportData = () => {
    const data = JSON.stringify({ goals, deposits, expenses }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Wealth_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.goals && data.deposits && data.expenses) {
          if(window.confirm('覆盖当前数据？')) {
            await db.goals.clear(); await db.deposits.clear(); await db.expenses.clear();
            await db.goals.bulkAdd(data.goals);
            await db.deposits.bulkAdd(data.deposits);
            await db.expenses.bulkAdd(data.expenses);
            alert('恢复成功');
          }
        }
      } catch (err) { alert('文件损坏'); }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const addGoal = async () => {
    if (!newGoalName || !newGoalTarget) return alert('请输入目标信息');
    await db.goals.add({
      name: newGoalName, targetAmount: Number(newGoalTarget),
      monthlyPlan: 0, status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNewGoalName(''); setNewGoalTarget('');
  };

  const addDeposit = async (goalId: number, amountStr: string) => {
    if (!amountStr) return;
    await db.deposits.add({ goalId, amount: Number(amountStr), date: new Date().toISOString().slice(0, 10) });
  };

  const addExpense = async () => {
    if (!expenseAmount) return alert('请输入金额');
    await db.expenses.add({
      amount: Number(expenseAmount), category: expenseCategory,
      note: expenseNote, date: new Date().toISOString().slice(0, 10),
    });
    setExpenseAmount(''); setExpenseNote('');
  };

  const deleteGoal = async (id: number) => {
    if(window.confirm('确认删除？')) {
      await db.goals.delete(id);
      await db.deposits.where('goalId').equals(id).delete();
    }
  };

  const categoryStats = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  // 极简高级配色
  const chartColors = ['#E5E5E5', '#A3A3A3', '#737373', '#404040', '#171717'];
  let currentOffset = 0;

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: '#0A0A0A', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', paddingBottom: 100 }}>
      
      <style>{`
        /* 极其高级的深空网格背景 */
        .bg-grid {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 0;
          background-size: 40px 40px;
          background-image: linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
          mask-image: radial-gradient(circle at center, black 40%, transparent 80%);
          -webkit-mask-image: radial-gradient(circle at center, black 40%, transparent 80%);
          pointer-events: none;
        }

        /* 黑曜石磨砂卡片 */
        .luxury-card { 
          background: rgba(18, 18, 18, 0.7); 
          backdrop-filter: blur(20px); 
          -webkit-backdrop-filter: blur(20px); 
          border: 1px solid rgba(255, 255, 255, 0.08); 
          border-radius: 20px; 
          padding: 24px; 
          margin-bottom: 24px; 
          box-shadow: 0 10px 40px -10px rgba(0,0,0,0.8); 
          position: relative; 
          z-index: 1; 
          transition: all 0.3s ease;
        }
        
        .luxury-card:hover { border-color: rgba(255, 255, 255, 0.15); }

        /* 达成目标：香槟金流光 */
        .luxury-card.done { 
          border: 1px solid rgba(229, 193, 118, 0.4); 
          background: linear-gradient(180deg, rgba(229, 193, 118, 0.05) 0%, rgba(18, 18, 18, 0.8) 100%);
          box-shadow: 0 0 30px rgba(229, 193, 118, 0.08); 
        }

        .luxury-input { 
          width: 100%; background: rgba(0, 0, 0, 0.5); border: 1px solid rgba(255, 255, 255, 0.1); 
          color: #EDEDED; padding: 14px 16px; border-radius: 12px; font-size: 15px; outline: none; 
          margin-bottom: 12px; box-sizing: border-box; transition: all 0.3s; 
          font-family: inherit;
        }
        .luxury-input:focus { border-color: rgba(255, 255, 255, 0.3); background: rgba(0,0,0,0.8); }
        
        .luxury-btn { 
          width: 100%; padding: 14px; border: none; border-radius: 12px; font-size: 15px; font-weight: 500; 
          cursor: pointer; transition: all 0.2s; color: #0A0A0A; 
          background: #EDEDED;
          letter-spacing: 1px;
        }
        .luxury-btn:hover { background: #FFFFFF; transform: translateY(-1px); }
        .luxury-btn:active { transform: translateY(0); }
        
        .btn-outline {
          background: transparent; border: 1px solid rgba(255,255,255,0.2); color: #EDEDED;
        }
        .btn-outline:hover { background: rgba(255,255,255,0.05); }

        /* 底部导航 */
        .bottom-nav { 
          position: fixed; bottom: 0; left: 0; right: 0; 
          background: rgba(10, 10, 10, 0.85); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); 
          border-top: 1px solid rgba(255, 255, 255, 0.05); display: flex; justify-content: space-around; 
          padding: 16px 0 28px; z-index: 100; 
        }
        .nav-item { color: #666; font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.3s; text-align: center; letter-spacing: 1px; }
        .nav-item.active { color: #EDEDED; transform: scale(1.05); }
        
        .donut-chart { transition: stroke-dashoffset 1s ease-in-out; transform-origin: center; transform: rotate(-90deg); }
        
        /* 隐藏滚动条让页面更干净 */
        ::-webkit-scrollbar { width: 0px; background: transparent; }
      `}</style>

      <div className="bg-grid"></div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px', position: 'relative', zIndex: 1 }}>
        
        {/* 顶部 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
          <div>
            <div style={{ fontSize: 12, color: '#666', letterSpacing: 2, marginBottom: 4 }}>PRIVATE BANKING</div>
            <h1 style={{ fontSize: 36, fontWeight: 600, color: '#EDEDED', margin: 0, letterSpacing: '-0.5px' }}>Wealth.</h1>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => fileInputRef.current?.click()} style={{ background: 'transparent', border: 'none', color: '#666', fontSize: 13, cursor: 'pointer' }}>Import</button>
            <button onClick={exportData} style={{ background: 'transparent', border: 'none', color: '#666', fontSize: 13, cursor: 'pointer' }}>Backup</button>
            <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
          </div>
        </div>

        {/* 数据看板 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 30 }}>
          <div className="luxury-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 8, letterSpacing: 1 }}>TOTAL ASSETS</div>
            <div style={{ fontSize: 28, fontWeight: 500, color: '#EDEDED' }}>¥ {totalSaved.toLocaleString()}</div>
          </div>
          <div className="luxury-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 8, letterSpacing: 1 }}>TOTAL LIABILITIES</div>
            <div style={{ fontSize: 28, fontWeight: 500, color: '#EDEDED' }}>¥ {totalExpense.toLocaleString()}</div>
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

              return (
                <div key={g.id} className={`luxury-card ${isDone ? 'done' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div style={{ fontSize: 18, fontWeight: 500, color: isDone ? '#E5C176' : '#EDEDED', letterSpacing: 0.5 }}>
                      {g.name}
                    </div>
                    <button onClick={() => deleteGoal(g.id!)} style={{ background: 'none', border: 'none', color: '#555', fontSize: 13, cursor: 'pointer' }}>Remove</button>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#888', marginBottom: 12 }}>
                    <span>Target: ¥{g.targetAmount.toLocaleString()}</span>
                    <span style={{ color: isDone ? '#E5C176' : '#EDEDED' }}>{progress.toFixed(1)}%</span>
                  </div>

                  {/* 极简进金属进度条 */}
                  <div style={{ background: 'rgba(255,255,255,0.05)', height: 4, borderRadius: 2, marginBottom: 16 }}>
                    <div style={{ width: `${progress}%`, background: isDone ? '#E5C176' : '#EDEDED', height: '100%', borderRadius: 2, transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                  </div>

                  <div style={{ fontSize: 13, color: '#666', marginBottom: 20 }}>Remaining ¥{remaining.toLocaleString()}</div>
                  
                  {!isDone && (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input type="number" placeholder="Deposit amount" className="luxury-input" style={{ marginBottom: 0, flex: 1 }} onKeyDown={(e: any) => {
                        if(e.key === 'Enter') { addDeposit(g.id!, e.target.value); e.target.value = ''; }
                      }} />
                      <button className="luxury-btn" style={{ width: 'auto', padding: '0 24px' }} onClick={(e: any) => {
                        const input = e.target.previousSibling;
                        addDeposit(g.id!, input.value); input.value = '';
                      }}>Add</button>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="luxury-card" style={{ marginTop: 40 }}>
              <h3 style={{ color: '#EDEDED', marginTop: 0, marginBottom: 20, fontSize: 16, fontWeight: 500 }}>New Objective</h3>
              <input placeholder="Objective Name" className="luxury-input" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} />
              <input placeholder="Target Amount (¥)" type="number" className="luxury-input" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} />
              <button className="luxury-btn btn-outline" onClick={addGoal}>Create</button>
            </div>
          </div>
        )}

        {/* 记账页 */}
        {activeTab === 'expenses' && (
          <div>
            <div className="luxury-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ color: '#EDEDED', margin: 0, fontSize: 16, fontWeight: 500 }}>Monthly Limit</h3>
                <button onClick={() => { setTempBudget(budget.toString()); setIsSettingBudget(!isSettingBudget); }} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 13 }}>Edit</button>
              </div>
              
              {isSettingBudget ? (
                <div style={{ display: 'flex', gap: 10 }}>
                  <input type="number" placeholder="Set limit" className="luxury-input" style={{ marginBottom: 0, flex: 1 }} value={tempBudget} onChange={e => setTempBudget(e.target.value)} />
                  <button className="luxury-btn" style={{ width: 'auto', padding: '0 20px' }} onClick={() => { setBudget(Number(tempBudget)); setIsSettingBudget(false); }}>Save</button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: isOverBudget ? '#FF453A' : '#888', marginBottom: 12 }}>
                    <span>Spent: ¥{monthExpense}</span>
                    <span>Limit: ¥{budget}</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.05)', height: 4, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${budgetPercent}%`, background: isOverBudget ? '#FF453A' : '#EDEDED', height: '100%', borderRadius: 2, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )}
            </div>

            <div className="luxury-card">
              <h3 style={{ color: '#EDEDED', marginTop: 0, marginBottom: 20, fontSize: 16, fontWeight: 500 }}>Record Expense</h3>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <input placeholder="Amount (¥)" type="number" className="luxury-input" style={{ marginBottom: 0, flex: 1 }} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} />
                <select className="luxury-input" style={{ marginBottom: 0, flex: 1, color: '#EDEDED' }} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}>
                  <option style={{ color: '#000' }}>餐饮</option><option style={{ color: '#000' }}>交通</option>
                  <option style={{ color: '#000' }}>购物</option><option style={{ color: '#000' }}>娱乐</option><option style={{ color: '#000' }}>其他</option>
                </select>
              </div>
              <input placeholder="Description" className="luxury-input" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} />
              <button className="luxury-btn" onClick={addExpense}>Commit</button>
            </div>
            
            <div className="luxury-card" style={{ padding: 0, overflow: 'hidden', border: 'none', background: 'transparent', boxShadow: 'none' }}>
              {expenses.slice().reverse().map((e, index) => (
                <div key={e.id} style={{ padding: '16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 400, color: '#EDEDED', marginBottom: 4 }}>{e.note || e.category}</div>
                    <div style={{ fontSize: 12, color: '#555' }}>{e.date}</div>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 500, color: '#EDEDED' }}>-¥{e.amount}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 统计页 */}
        {activeTab === 'stats' && (
          <div className="luxury-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ color: '#EDEDED', marginTop: 0, marginBottom: 30, width: '100%', textAlign: 'left', fontSize: 16, fontWeight: 500 }}>Analytics</h3>
            
            {totalExpense === 0 ? (
              <div style={{ color: '#555', padding: 40 }}>No data</div>
            ) : (
              <div style={{ position: 'relative', width: 200, height: 200, marginBottom: 40 }}>
                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
                  {Object.entries(categoryStats).map(([cat, amount], index) => {
                    const percent = (amount / totalExpense) * 100;
                    const strokeDasharray = `${percent} ${100 - percent}`;
                    const strokeDashoffset = 25 - currentOffset;
                    currentOffset += percent;
                    return (
                      <circle key={cat} cx="50" cy="50" r="40" fill="transparent" stroke={chartColors[index % chartColors.length]}
                        strokeWidth="8" strokeDasharray={strokeDasharray} strokeDashoffset={strokeDashoffset}
                        className="donut-chart" pathLength="100"
                      />
                    );
                  })}
                </svg>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                  <div style={{ fontSize: 11, color: '#666', letterSpacing: 1, marginBottom: 4 }}>TOTAL</div>
                  <div style={{ fontSize: 18, fontWeight: 500, color: '#EDEDED' }}>¥{totalExpense.toLocaleString()}</div>
                </div>
              </div>
            )}

            <div style={{ width: '100%' }}>
              {Object.entries(categoryStats).map(([cat, amount], index) => (
                <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 4, background: chartColors[index % chartColors.length] }}></div>
                    <span style={{ color: '#888', fontSize: 13 }}>{cat}</span>
                  </div>
                  <span style={{ color: '#EDEDED', fontSize: 14, fontWeight: 500 }}>¥{amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* 底部导航栏 */}
      <div className="bottom-nav">
        <div className={`nav-item ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>TARGETS</div>
        <div className={`nav-item ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => setActiveTab('expenses')}>EXPENSES</div>
        <div className={`nav-item ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>ANALYTICS</div>
      </div>

    </div>
  );
}
