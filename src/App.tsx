import { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

// 全局多语言字典（利用这层配置，让应用显得非常专业）
const i18n = {
  zh: {
    subtitle: '私人财富管理',
    title: '财富中心',
    importBtn: '导入',
    backupBtn: '备份',
    totalAssets: '总资产',
    totalLiabilities: '总支出',
    targets: '目标',
    expenses: '记账',
    analytics: '统计',
    remove: '移除',
    targetAmount: '目标金额',
    progress: '进度',
    remaining: '剩余',
    depositAmount: '存入金额',
    add: '存入',
    newObjective: '新目标',
    objectiveName: '目标名称 (例如: 买车)',
    targetPrice: '目标金额 (¥)',
    create: '创建目标',
    monthlyLimit: '本月预算',
    edit: '设置',
    setLimit: '输入金额',
    save: '保存',
    spent: '已花费',
    limit: '预算',
    recordExpense: '记录支出',
    amount: '金额 (¥)',
    description: '备注 (例如: 咖啡)',
    commit: '确认记录',
    noData: '暂无数据',
    total: '总计',
    categories: {
      food: '餐饮',
      transport: '交通',
      shopping: '购物',
      fun: '娱乐',
      other: '其他'
    }
  },
  en: {
    subtitle: 'PRIVATE WEALTH',
    title: 'Wealth.',
    importBtn: 'Import',
    backupBtn: 'Backup',
    totalAssets: 'TOTAL ASSETS',
    totalLiabilities: 'TOTAL LIABILITIES',
    targets: 'TARGETS',
    expenses: 'EXPENSES',
    analytics: 'ANALYTICS',
    remove: 'Remove',
    targetAmount: 'Target',
    progress: 'Progress',
    remaining: 'Remaining',
    depositAmount: 'Deposit amount',
    add: 'Add',
    newObjective: 'New Objective',
    objectiveName: 'Objective Name',
    targetPrice: 'Target Amount (¥)',
    create: 'Create Objective',
    monthlyLimit: 'Monthly Limit',
    edit: 'Edit',
    setLimit: 'Set limit',
    save: 'Save',
    spent: 'Spent',
    limit: 'Limit',
    recordExpense: 'Record Expense',
    amount: 'Amount (¥)',
    description: 'Description',
    commit: 'Commit',
    noData: 'No data',
    total: 'TOTAL',
    categories: {
      food: 'Food',
      transport: 'Transport',
      shopping: 'Shopping',
      fun: 'Entertainment',
      other: 'Others'
    }
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'goals' | 'expenses' | 'stats'>('goals');
  
  // 语言设置（默认读取本地缓存，没有则用中文）
  const [lang, setLang] = useState<'zh' | 'en'>(() => {
    return (localStorage.getItem('appLang') as 'zh' | 'en') || 'zh';
  });
  const t = i18n[lang];

  useEffect(() => {
    localStorage.setItem('appLang', lang);
  }, [lang]);

  // 表单状态
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮'); // 数据库里依然存中文值防止错乱
  const [expenseNote, setExpenseNote] = useState('');

  // 预算设置
  const [budget, setBudget] = useState(() => Number(localStorage.getItem('monthlyBudget')) || 0);
  const [isSettingBudget, setIsSettingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState('');

  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('monthlyBudget', budget.toString());
  }, [budget]);

  if (!goals || !deposits || !expenses) return <div style={{ color: '#888', textAlign: 'center', marginTop: 100, letterSpacing: 2 }}>LOADING...</div>;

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
          if(window.confirm(lang === 'zh' ? '覆盖当前数据？' : 'Overwrite current data?')) {
            await db.goals.clear(); await db.deposits.clear(); await db.expenses.clear();
            await db.goals.bulkAdd(data.goals);
            await db.deposits.bulkAdd(data.deposits);
            await db.expenses.bulkAdd(data.expenses);
            alert(lang === 'zh' ? '恢复成功' : 'Success');
          }
        }
      } catch (err) { alert(lang === 'zh' ? '文件损坏' : 'Invalid File'); }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const addGoal = async () => {
    if (!newGoalName || !newGoalTarget) return;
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
    if (!expenseAmount) return;
    await db.expenses.add({
      amount: Number(expenseAmount), category: expenseCategory,
      note: expenseNote, date: new Date().toISOString().slice(0, 10),
    });
    setExpenseAmount(''); setExpenseNote('');
  };

  const deleteGoal = async (id: number) => {
    if(window.confirm(lang === 'zh' ? '确认删除？' : 'Confirm delete?')) {
      await db.goals.delete(id);
      await db.deposits.where('goalId').equals(id).delete();
    }
  };

  const categoryStats = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const chartColors = ['#E5E5E5', '#A3A3A3', '#737373', '#404040', '#171717'];
  let currentOffset = 0;

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: '#0A0A0A', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', paddingBottom: 100 }}>
      
      <style>{`
        .bg-grid {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 0;
          background-size: 40px 40px;
          background-image: linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
          mask-image: radial-gradient(circle at center, black 40%, transparent 80%);
          -webkit-mask-image: radial-gradient(circle at center, black 40%, transparent 80%);
          pointer-events: none;
        }
        .luxury-card { 
          background: rgba(18, 18, 18, 0.7); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); 
          border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 20px; padding: 24px; margin-bottom: 24px; 
          box-shadow: 0 10px 40px -10px rgba(0,0,0,0.8); position: relative; z-index: 1; transition: all 0.3s ease;
        }
        .luxury-card:hover { border-color: rgba(255, 255, 255, 0.15); }
        .luxury-card.done { 
          border: 1px solid rgba(229, 193, 118, 0.4); 
          background: linear-gradient(180deg, rgba(229, 193, 118, 0.05) 0%, rgba(18, 18, 18, 0.8) 100%);
          box-shadow: 0 0 30px rgba(229, 193, 118, 0.08); 
        }
        .luxury-input { 
          width: 100%; background: rgba(0, 0, 0, 0.5); border: 1px solid rgba(255, 255, 255, 0.1); 
          color: #EDEDED; padding: 14px 16px; border-radius: 12px; font-size: 15px; outline: none; 
          margin-bottom: 12px; box-sizing: border-box; transition: all 0.3s; font-family: inherit;
        }
        .luxury-input:focus { border-color: rgba(255, 255, 255, 0.3); background: rgba(0,0,0,0.8); }
        .luxury-btn { 
          width: 100%; padding: 14px; border: none; border-radius: 12px; font-size: 15px; font-weight: 500; 
          cursor: pointer; transition: all 0.2s; color: #0A0A0A; background: #EDEDED; letter-spacing: 1px;
        }
        .luxury-btn:hover { background: #FFFFFF; transform: translateY(-1px); }
        .btn-outline { background: transparent; border: 1px solid rgba(255,255,255,0.2); color: #EDEDED; }
        .btn-outline:hover { background: rgba(255,255,255,0.05); }
        
        .lang-toggle { 
          display: flex; gap: 4px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); 
          border-radius: 20px; padding: 4px; cursor: pointer; user-select: none;
        }
        .lang-btn { 
          padding: 4px 12px; border-radius: 16px; font-size: 12px; font-weight: 600; 
          color: #666; transition: all 0.3s; 
        }
        .lang-btn.active { background: #EDEDED; color: #0A0A0A; }
        
        .bottom-nav { 
          position: fixed; bottom: 0; left: 0; right: 0; background: rgba(10, 10, 10, 0.85); 
          backdrop-filter: blur(20px); border-top: 1px solid rgba(255, 255, 255, 0.05); 
          display: flex; justify-content: space-around; padding: 16px 0 28px; z-index: 100; 
        }
        .nav-item { color: #666; font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.3s; text-align: center; letter-spacing: 1px; }
        .nav-item.active { color: #EDEDED; transform: scale(1.05); }
        .donut-chart { transition: stroke-dashoffset 1s ease-in-out; transform-origin: center; transform: rotate(-90deg); }
        ::-webkit-scrollbar { width: 0px; }
      `}</style>

      <div className="bg-grid"></div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px', position: 'relative', zIndex: 1 }}>
        
        {/* 顶部 Header (含语言切换) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
          <div>
            <div style={{ fontSize: 12, color: '#666', letterSpacing: 2, marginBottom: 4 }}>{t.subtitle}</div>
            <h1 style={{ fontSize: 36, fontWeight: 600, color: '#EDEDED', margin: 0, letterSpacing: '-0.5px' }}>{t.title}</h1>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
            {/* 语言切换器 */}
            <div className="lang-toggle" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>
              <div className={`lang-btn ${lang === 'zh' ? 'active' : ''}`}>中</div>
              <div className={`lang-btn ${lang === 'en' ? 'active' : ''}`}>EN</div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => fileInputRef.current?.click()} style={{ background: 'transparent', border: 'none', color: '#666', fontSize: 13, cursor: 'pointer' }}>{t.importBtn}</button>
              <button onClick={exportData} style={{ background: 'transparent', border: 'none', color: '#666', fontSize: 13, cursor: 'pointer' }}>{t.backupBtn}</button>
              <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
            </div>
          </div>
        </div>

        {/* 数据看板 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 30 }}>
          <div className="luxury-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 8, letterSpacing: 1 }}>{t.totalAssets}</div>
            <div style={{ fontSize: 28, fontWeight: 500, color: '#EDEDED' }}>¥ {totalSaved.toLocaleString()}</div>
          </div>
          <div className="luxury-card" style={{ marginBottom: 0, padding: 20 }}>
            <div style={{ fontSize: 11, color: '#666', marginBottom: 8, letterSpacing: 1 }}>{t.totalLiabilities}</div>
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
                    <button onClick={() => deleteGoal(g.id!)} style={{ background: 'none', border: 'none', color: '#555', fontSize: 13, cursor: 'pointer' }}>{t.remove}</button>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#888', marginBottom: 12 }}>
                    <span>{t.targetAmount}: ¥{g.targetAmount.toLocaleString()}</span>
                    <span style={{ color: isDone ? '#E5C176' : '#EDEDED' }}>{progress.toFixed(1)}%</span>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.05)', height: 4, borderRadius: 2, marginBottom: 16 }}>
                    <div style={{ width: `${progress}%`, background: isDone ? '#E5C176' : '#EDEDED', height: '100%', borderRadius: 2, transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                  </div>

                  <div style={{ fontSize: 13, color: '#666', marginBottom: 20 }}>{t.remaining} ¥{remaining.toLocaleString()}</div>
                  
                  {!isDone && (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input type="number" placeholder={t.depositAmount} className="luxury-input" style={{ marginBottom: 0, flex: 1 }} onKeyDown={(e: any) => {
                        if(e.key === 'Enter') { addDeposit(g.id!, e.target.value); e.target.value = ''; }
                      }} />
                      <button className="luxury-btn" style={{ width: 'auto', padding: '0 24px' }} onClick={(e: any) => {
                        const input = e.target.previousSibling;
                        addDeposit(g.id!, input.value); input.value = '';
                      }}>{t.add}</button>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="luxury-card" style={{ marginTop: 40 }}>
              <h3 style={{ color: '#EDEDED', marginTop: 0, marginBottom: 20, fontSize: 16, fontWeight: 500 }}>{t.newObjective}</h3>
              <input placeholder={t.objectiveName} className="luxury-input" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} />
              <input placeholder={t.targetPrice} type="number" className="luxury-input" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} />
              <button className="luxury-btn btn-outline" onClick={addGoal}>{t.create}</button>
            </div>
          </div>
        )}

        {/* 记账页 */}
        {activeTab === 'expenses' && (
          <div>
            <div className="luxury-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ color: '#EDEDED', margin: 0, fontSize: 16, fontWeight: 500 }}>{t.monthlyLimit}</h3>
                <button onClick={() => { setTempBudget(budget.toString()); setIsSettingBudget(!isSettingBudget); }} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 13 }}>{t.edit}</button>
              </div>
              
              {isSettingBudget ? (
                <div style={{ display: 'flex', gap: 10 }}>
                  <input type="number" placeholder={t.setLimit} className="luxury-input" style={{ marginBottom: 0, flex: 1 }} value={tempBudget} onChange={e => setTempBudget(e.target.value)} />
                  <button className="luxury-btn" style={{ width: 'auto', padding: '0 20px' }} onClick={() => { setBudget(Number(tempBudget)); setIsSettingBudget(false); }}>{t.save}</button>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: isOverBudget ? '#FF453A' : '#888', marginBottom: 12 }}>
                    <span>{t.spent}: ¥{monthExpense}</span>
                    <span>{t.limit}: ¥{budget}</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.05)', height: 4, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${budgetPercent}%`, background: isOverBudget ? '#FF453A' : '#EDEDED', height: '100%', borderRadius: 2, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )}
            </div>

            <div className="luxury-card">
              <h3 style={{ color: '#EDEDED', marginTop: 0, marginBottom: 20, fontSize: 16, fontWeight: 500 }}>{t.recordExpense}</h3>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <input placeholder={t.amount} type="number" className="luxury-input" style={{ marginBottom: 0, flex: 1 }} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} />
                
                {/* 分类下拉框（界面显示翻译，数据库存固定中文） */}
                <select className="luxury-input" style={{ marginBottom: 0, flex: 1, color: '#EDEDED' }} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}>
                  <option value="餐饮" style={{ color: '#000' }}>{t.categories.food}</option>
                  <option value="交通" style={{ color: '#000' }}>{t.categories.transport}</option>
                  <option value="购物" style={{ color: '#000' }}>{t.categories.shopping}</option>
                  <option value="娱乐" style={{ color: '#000' }}>{t.categories.fun}</option>
                  <option value="其他" style={{ color: '#000' }}>{t.categories.other}</option>
                </select>
              </div>
              <input placeholder={t.description} className="luxury-input" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} />
              <button className="luxury-btn" onClick={addExpense}>{t.commit}</button>
            </div>
            
            <div className="luxury-card" style={{ padding: 0, overflow: 'hidden', border: 'none', background: 'transparent', boxShadow: 'none' }}>
              {expenses.slice().reverse().map((e) => (
                <div key={e.id} style={{ padding: '16px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 400, color: '#EDEDED', marginBottom: 4 }}>{e.note || (t.categories as any)[Object.keys(t.categories).find(k => (t.categories as any)[k] === e.category) || 'other'] || e.category}</div>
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
            <h3 style={{ color: '#EDEDED', marginTop: 0, marginBottom: 30, width: '100%', textAlign: 'left', fontSize: 16, fontWeight: 500 }}>{t.analytics}</h3>
            
            {totalExpense === 0 ? (
              <div style={{ color: '#555', padding: 40 }}>{t.noData}</div>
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
                  <div style={{ fontSize: 11, color: '#666', letterSpacing: 1, marginBottom: 4 }}>{t.total}</div>
                  <div style={{ fontSize: 18, fontWeight: 500, color: '#EDEDED' }}>¥{totalExpense.toLocaleString()}</div>
                </div>
              </div>
            )}

            <div style={{ width: '100%' }}>
              {Object.entries(categoryStats).map(([cat, amount], index) => {
                // 翻译图表里的分类名称
                const catKey = Object.keys(t.categories).find(k => (t.categories as any)[k] === cat) || 
                               Object.keys(i18n.zh.categories).find(k => (i18n.zh.categories as any)[k] === cat);
                const displayCat = catKey ? (t.categories as any)[catKey] : cat;

                return (
                  <div key={cat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 8, height: 8, borderRadius: 4, background: chartColors[index % chartColors.length] }}></div>
                      <span style={{ color: '#888', fontSize: 13 }}>{displayCat}</span>
                    </div>
                    <span style={{ color: '#EDEDED', fontSize: 14, fontWeight: 500 }}>¥{amount.toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* 底部导航栏 */}
      <div className="bottom-nav">
        <div className={`nav-item ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>{t.targets}</div>
        <div className={`nav-item ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => setActiveTab('expenses')}>{t.expenses}</div>
        <div className={`nav-item ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>{t.analytics}</div>
      </div>

    </div>
  );
}
