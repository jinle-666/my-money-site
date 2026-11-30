import { useState, useEffect, useRef } from 'react';

// ================= 类型定义 =================
interface Goal { id: string; name: string; targetAmount: number; savedAmount: number; saveCycle: 'daily' | 'weekly' | 'monthly'; saveAmount: number; createdAt: number; }
interface Budget { id: string; category: string; limit: number; spent: number; createdAt: number; }
interface FixedBill { id: string; name: string; amount: number; dueDay: number; lastPaidMonth: string; }
interface Transaction { id: string; type: 'goal' | 'budget'; refId: string; name: string; amount: number; date: number; }
type ThemeColor = 'blue' | 'purple' | 'green';

interface AppSettings {
  currency: '¥' | '$' | '€'; hideAmounts: boolean; confirmDelete: boolean; themeColor: ThemeColor;
}

// ================= 全局 CSS (极其干净的天空主题) =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root {
      color-scheme: light !important;
      --bg-base: #e0f2fe; 
      --card-bg: rgba(255, 255, 255, 0.6); 
      --card-border: rgba(255, 255, 255, 0.9); 
      --text-main: #0f172a; 
      --text-muted: #475569; 
      --success: #059669; 
      --danger: #e11d48; 
      --glass-blur: blur(20px); 
      --radius-lg: 16px;
      --radius-md: 10px;
      --primary: #0ea5e9;
      --grad: linear-gradient(135deg, #0ea5e9, #38bdf8); 
      --mesh-1: rgba(56, 189, 248, 0.5); 
      --mesh-2: rgba(167, 139, 250, 0.3); 
      --mesh-3: rgba(45, 212, 191, 0.4); 
    }
    
    [data-theme="purple"] { --bg-base: #f5f3ff; --primary: #8b5cf6; --grad: linear-gradient(135deg, #8b5cf6, #d946ef); --mesh-1: rgba(167, 139, 250, 0.5); --mesh-2: rgba(56, 189, 248, 0.3); --mesh-3: rgba(251, 113, 133, 0.3); }
    [data-theme="green"] { --bg-base: #ecfdf5; --primary: #10b981; --grad: linear-gradient(135deg, #10b981, #14b8a6); --mesh-1: rgba(52, 211, 153, 0.5); --mesh-2: rgba(250, 204, 21, 0.3); --mesh-3: rgba(56, 189, 248, 0.4); }

    html, body { 
      margin: 0; padding: 0;
      background-color: var(--bg-base) !important; 
      color: var(--text-main); 
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; 
      -webkit-font-smoothing: antialiased; 
      min-height: 100vh; overflow-x: hidden; 
    }

    body::before {
      content: ''; position: fixed; inset: -20%; z-index: -1;
      background-image: 
        radial-gradient(circle at 20% 20%, var(--mesh-1), transparent 50%),
        radial-gradient(circle at 80% 60%, var(--mesh-2), transparent 50%),
        radial-gradient(circle at 40% 90%, var(--mesh-3), transparent 50%);
      filter: blur(80px); animation: skyMove 15s ease-in-out infinite alternate; pointer-events: none;
    }
    @keyframes skyMove { 0% { transform: scale(1) rotate(0deg); } 100% { transform: scale(1.1) rotate(8deg); } }

    * { box-sizing: border-box; }
    
    .glass-card { 
      background: var(--card-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); 
      border: 1px solid var(--card-border); border-radius: var(--radius-lg); 
      box-shadow: 0 4px 20px rgba(14, 165, 233, 0.05); 
      transition: all 0.2s ease; 
    }
    .glass-card:hover { transform: translateY(-2px); background: rgba(255, 255, 255, 0.8); }
    
    .glass-modal { 
      background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); 
      border: 1px solid rgba(255, 255, 255, 0.9); box-shadow: 0 20px 40px -10px rgba(14, 165, 233, 0.15); 
    }

    .btn-primary { background: var(--grad); color: white; border: none; border-radius: var(--radius-md); font-weight: 600; cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 8px rgba(14, 165, 233, 0.3); }
    .btn-primary:active { transform: scale(0.96); }
    
    .btn-glass { background: rgba(255, 255, 255, 0.8); color: var(--text-main); border: 1px solid rgba(255, 255, 255, 0.9); border-radius: var(--radius-md); font-weight: 600; cursor: pointer; transition: background 0.2s; }
    .btn-glass:hover { background: white; }
    
    input, select { 
      background: rgba(255, 255, 255, 0.8) !important; border: 1px solid rgba(255, 255, 255, 0.9) !important; 
      color: var(--text-main) !important; border-radius: var(--radius-md); 
      padding: 12px 14px; font-size: 0.95rem; outline: none; font-family: inherit; 
    }
    input:focus, select:focus { border-color: var(--primary) !important; background: white !important; }
    input::placeholder { color: #94a3b8; }

    .segmented-control { display: flex; background: rgba(255, 255, 255, 0.5); padding: 4px; border-radius: 12px; }
    .segmented-btn { flex: 1; padding: 8px 0; text-align: center; font-size: 0.9rem; font-weight: 600; color: var(--text-muted); cursor: pointer; border-radius: 8px; transition: all 0.2s; border: none; background: transparent; }
    .segmented-btn.active { color: var(--text-main); background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }

    .grid-container { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    
    ::-webkit-scrollbar { width: 4px; height: 4px; } ::-webkit-scrollbar-thumb { background: rgba(14, 165, 233, 0.2); border-radius: 10px; }
    
    @media (max-width: 600px) {
      .header-container { flex-direction: column; align-items: flex-start !important; gap: 12px; }
      .grid-container { grid-template-columns: 1fr !important; }
    }
  `;
  document.head.appendChild(style);
};

// 简约环形进度条
const CircularProgress = ({ progress, size = 48, strokeWidth = 5 }: any) => {
  const radius = (size - strokeWidth) / 2; 
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs>
        <linearGradient id="gradNormal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--primary)" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(14, 165, 233, 0.1)" strokeWidth={strokeWidth} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="url(#gradNormal)" strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
    </svg>
  );
};

const getEstimatedDate = (target: number, saved: number, amount: number, cycle: 'daily' | 'weekly' | 'monthly') => {
  if (saved >= target) return "已完成"; if (!amount || amount <= 0) return "未设计划";
  const remaining = target - saved; const d = new Date();
  if (cycle === 'monthly') { d.setMonth(d.getMonth() + Math.ceil(remaining / amount)); return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月`; }
  if (cycle === 'weekly') d.setDate(d.getDate() + Math.ceil(remaining / amount) * 7);
  else d.setDate(d.getDate() + Math.ceil(remaining / amount));
  return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};

const formatShortNumber = (num: number) => {
  if (num >= 10000) return (num / 10000).toFixed(1) + 'w';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
  return num.toString();
};

// ================= 主应用 =================
export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [bills, setBills] = useState<FixedBill[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ currency: '¥', hideAmounts: false, confirmDelete: true, themeColor: 'blue' });

  const [activeTab, setActiveTab] = useState<'goals' | 'budgets' | 'stats'>('goals');
  const [showSettings, setShowSettings] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isAddBudgetOpen, setIsAddBudgetOpen] = useState(false);
  const [isAddBillOpen, setIsAddBillOpen] = useState(false);
  const [actionModal, setActionModal] = useState<{ isOpen: boolean; type: 'goal' | 'budget'; mode: 'add' | 'subtract'; id: string; } | null>(null);
  const [actionAmount, setActionAmount] = useState(''); 
  const [actionDate, setActionDate] = useState('');

  const [goalForm, setGoalForm] = useState({ name: '', target: '', cycle: 'monthly' as const, amount: '' });
  const [budgetForm, setBudgetForm] = useState({ category: '', limit: '' });
  const [billForm, setBillForm] = useState({ name: '', amount: '', dueDay: '1' });
  const [editForm, setEditForm] = useState({ target: '', cycle: 'monthly' as const, amount: '' });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    injectGlobalStyles();
    const load = (key: string, setter: any, fallback: any) => {
      const item = localStorage.getItem(key); if (item) { try { setter(JSON.parse(item)); } catch (e) { setter(fallback); } }
    };
    load('ios_finance_goals', setGoals, []); load('ios_finance_budgets', setBudgets, []); load('ios_finance_bills', setBills, []); load('ios_finance_tx', setTransactions, []);
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, confirmDelete: true, themeColor: 'blue' });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.themeColor);
    localStorage.setItem('ios_finance_settings', JSON.stringify(settings));
  }, [settings]);

  const saveGoals = (n: Goal[]) => { setGoals(n); localStorage.setItem('ios_finance_goals', JSON.stringify(n)); };
  const saveBudgets = (n: Budget[]) => { setBudgets(n); localStorage.setItem('ios_finance_budgets', JSON.stringify(n)); };
  const saveBills = (n: FixedBill[]) => { setBills(n); localStorage.setItem('ios_finance_bills', JSON.stringify(n)); };
  const saveTx = (n: Transaction[]) => { setTransactions(n); localStorage.setItem('ios_finance_tx', JSON.stringify(n)); };

  const executeTransaction = () => {
    if (!actionAmount || isNaN(Number(actionAmount)) || !actionModal) return;
    const amount = Number(actionAmount) * (actionModal.mode === 'add' ? 1 : -1);
    const txTimestamp = actionDate ? new Date(actionDate).getTime() : Date.now();

    if (actionModal.type === 'goal') {
      const goal = goals.find(g => g.id === actionModal.id);
      if (goal) {
        const newSaved = Math.max(0, goal.savedAmount + amount);
        if (newSaved !== goal.savedAmount) {
          saveGoals(goals.map(g => g.id === goal.id ? { ...g, savedAmount: newSaved } : g));
          saveTx([{ id: Date.now().toString(), type: 'goal', refId: goal.id, name: goal.name, amount: newSaved - goal.savedAmount, date: txTimestamp }, ...transactions].sort((a, b) => b.date - a.date));
        }
      }
    } else {
      const budget = budgets.find(b => b.id === actionModal.id);
      if (budget) {
        const newSpent = Math.max(0, budget.spent + amount);
        if (newSpent !== budget.spent) {
          saveBudgets(budgets.map(b => b.id === budget.id ? { ...b, spent: newSpent } : b));
          saveTx([{ id: Date.now().toString(), type: 'budget', refId: budget.id, name: budget.category, amount: -(newSpent - budget.spent), date: txTimestamp }, ...transactions].sort((a, b) => b.date - a.date));
        }
      }
    }
    setActionAmount(''); setActionModal(null);
  };

  const handlePayBill = (bill: FixedBill) => {
    const currentMonth = `${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
    saveBills(bills.map(b => b.id === bill.id ? { ...b, lastPaidMonth: currentMonth } : b));
    saveTx([{ id: Date.now().toString(), type: 'budget', refId: bill.id, name: `[账单] ${bill.name}`, amount: -bill.amount, date: Date.now() }, ...transactions]);
    alert(`已支付 ${bill.name} ${settings.currency}${bill.amount}`);
  };

  const handleDeleteGoal = (id: string) => {
    if (settings.confirmDelete && !window.confirm('确定删除该目标？')) return;
    saveGoals(goals.filter(g => g.id !== id)); setActiveGoalId(null);
  };
  const handleDeleteBudget = (id: string) => {
    if (settings.confirmDelete && !window.confirm('确定删除该预算？')) return;
    saveBudgets(budgets.filter(b => b.id !== id));
  };
  const handleUpdateGoalConfig = () => {
    if (!activeGoalId) return;
    saveGoals(goals.map(g => g.id === activeGoalId ? { ...g, targetAmount: Number(editForm.target) || g.targetAmount, saveCycle: editForm.cycle, saveAmount: Number(editForm.amount) || 0 } : g));
    alert('目标配置已更新');
  };

  const formatMoney = (amount: number) => settings.hideAmounts ? '***' : `${settings.currency} ${Math.abs(amount).toLocaleString()}`;

  const exportData = () => {
    const data = { goals, budgets, bills, transactions, settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = `finance_backup_${new Date().toISOString().split('T')[0]}.json`; link.click();
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.goals) saveGoals(parsed.goals);
        if (parsed.budgets) saveBudgets(parsed.budgets);
        if (parsed.bills) saveBills(parsed.bills);
        if (parsed.transactions) saveTx(parsed.transactions);
        if (parsed.settings) setSettings(parsed.settings);
        alert('数据导入成功！');
      } catch (err) { alert('导入失败，文件格式错误。'); }
    };
    reader.readAsText(file);
  };

  const getChartData = () => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const mKey = `${d.getFullYear()}-${d.getMonth()}`;
      const monthTxs = transactions.filter(t => { const td = new Date(t.date); return `${td.getFullYear()}-${td.getMonth()}` === mKey; });
      data.push({ name: `${d.getMonth() + 1}月`, income: monthTxs.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0), expense: Math.abs(monthTxs.filter(t => t.amount < 0).reduce((s, t) => s + t.amount, 0)) });
    }
    return data;
  };
  const chartData = getChartData();
  const maxChartValue = Math.max(...chartData.map(d => Math.max(d.income, d.expense)), 1000);

  // ================= 核心计算：今日可用额度 =================
  const totalSaved = goals.reduce((s, g) => s + g.savedAmount, 0);
  const totalBudgetLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalBudgetSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalBudgetLeft = totalBudgetLimit - totalBudgetSpent;

  const today = new Date();
  const currentDay = today.getDate();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const remainingDays = daysInMonth - currentDay + 1; // 包含今天

  // 避免除以 0，如果剩余预算为负，设为 0
  const dailyAvailable = totalBudgetLeft > 0 ? Math.floor(totalBudgetLeft / remainingDays) : 0;
  // =======================================================

  const activeGoal = goals.find(g => g.id === activeGoalId);
  const filteredTxs = transactions.filter(tx => tx.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div style={{ minHeight: '100vh', padding: '30px 20px', maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* 顶部导航 */}
      <header className="header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>财务中心</h1>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-glass" style={{ padding: '8px 12px', fontSize: '0.85rem' }} onClick={() => { setShowLedger(true); setSearchQuery(''); }}>流水</button>
          <button className="btn-glass" style={{ padding: '8px 12px', fontSize: '0.85rem' }} onClick={() => setShowSettings(true)}>设置</button>
        </div>
      </header>

      {/* 数据概览看板 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>我的总存款</p>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)' }}>{formatMoney(totalSaved)}</h2>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>本月预算剩余</p>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>{formatMoney(totalBudgetLeft)}</h2>
        </div>
        
        {/* 新增：今日可用额度 */}
        <div className="glass-card" style={{ padding: '16px 20px', border: '1px solid rgba(14, 165, 233, 0.3)', background: 'rgba(255, 255, 255, 0.8)' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600 }}>今日可用额度</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: totalBudgetLeft <= 0 ? 'var(--danger)' : 'var(--success)' }}>
              {totalBudgetLeft <= 0 ? '已超支' : formatMoney(dailyAvailable)}
            </h2>
            {totalBudgetLeft > 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>/ 剩 {remainingDays} 天</span>}
          </div>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="segmented-control">
        <button className={`segmented-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>存钱目标</button>
        <button className={`segmented-btn ${activeTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveTab('budgets')}>预算与账单</button>
        <button className={`segmented-btn ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>收支趋势</button>
      </div>

      {/* 存钱目标 */}
      {activeTab === 'goals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={() => setIsAddGoalOpen(true)}>+ 新建目标</button>
          </div>
          <div className="grid-container">
            {goals.map(goal => {
              const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
              return (
                <div key={goal.id} className="glass-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => { setActiveGoalId(goal.id); setEditForm({ target: goal.targetAmount.toString(), cycle: goal.saveCycle, amount: goal.saveAmount.toString() }); }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>{goal.name}</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>📅 {getEstimatedDate(goal.targetAmount, goal.savedAmount, goal.saveAmount, goal.saveCycle)}</p>
                    </div>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CircularProgress progress={progress} />
                      <span style={{ position: 'absolute', fontSize: '0.7rem', fontWeight: 800 }}>{progress.toFixed(0)}%</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>已存</p>
                      <p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>{formatMoney(goal.savedAmount)}</p>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>目标 {formatMoney(goal.targetAmount)}</p>
                  </div>
                </div>
              );
            })}
            {goals.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>暂无存钱目标</div>}
          </div>
        </div>
      )}

      {/* 预算与账单 */}
      {activeTab === 'budgets' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '1rem', margin: 0, color: 'var(--text-muted)', fontWeight: 700 }}>固定账单</h2>
              <button className="btn-glass" style={{ padding: '4px 12px', fontSize: '0.8rem' }} onClick={() => setIsAddBillOpen(true)}>+ 添加</button>
            </div>
            <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}>
              {bills.map(bill => {
                const currentMonth = `${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
                const isPaid = bill.lastPaidMonth === currentMonth;
                return (
                  <div key={bill.id} className="glass-card" style={{ padding: '16px', minWidth: '200px', opacity: isPaid ? 0.5 : 1 }}>
                    <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 700 }}>{bill.name}</h4>
                    <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>每月 {bill.dueDay} 号 · {formatMoney(bill.amount)}</p>
                    <button className="btn-primary" disabled={isPaid} style={{ width: '100%', padding: '6px', fontSize: '0.8rem', background: isPaid ? '#e2e8f0' : 'var(--grad)', color: isPaid ? '#94a3b8' : 'white' }} onClick={() => handlePayBill(bill)}>
                      {isPaid ? '本月已付' : '确认支付'}
                    </button>
                  </div>
                );
              })}
              {bills.length === 0 && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>暂无固定账单</p>}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '1rem', margin: 0, color: 'var(--text-muted)', fontWeight: 700 }}>日常预算</h2>
              <button className="btn-primary" style={{ padding: '4px 12px', fontSize: '0.8rem' }} onClick={() => setIsAddBudgetOpen(true)}>+ 新建预算</button>
            </div>
            <div className="grid-container">
              {budgets.map(b => {
                const p = (b.spent / b.limit) * 100;
                return (
                  <div key={b.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>{b.category}</h3>
                        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: b.spent > b.limit ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 600 }}>剩余 {formatMoney(b.limit - b.spent)}</p>
                      </div>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CircularProgress progress={p} />
                        <span style={{ position: 'absolute', fontSize: '0.7rem', fontWeight: 800 }}>{p.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-primary" style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }} onClick={() => { setActionModal({ isOpen: true, type: 'budget', mode: 'add', id: b.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>记一笔</button>
                      <button className="btn-glass" style={{ padding: '8px 12px' }} onClick={() => { setActionModal({ isOpen: true, type: 'budget', mode: 'subtract', id: b.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>退款</button>
                      <button className="btn-glass" style={{ padding: '8px 12px', color: 'var(--danger)' }} onClick={() => handleDeleteBudget(b.id)}>删除</button>
                    </div>
                  </div>
                );
              })}
              {budgets.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>暂无日常预算</div>}
            </div>
          </div>
        </div>
      )}

      {/* 收支趋势 */}
      {activeTab === 'stats' && (
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ margin: '0 0 24px', fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 700 }}>近 6 个月收支趋势</h3>
          
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '180px', paddingBottom: '16px', borderBottom: '1px solid rgba(14, 165, 233, 0.15)' }}>
            {chartData.map((d, i) => {
              const hInc = (d.income / maxChartValue) * 100; 
              const hExp = (d.expense / maxChartValue) * 100;
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '40px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '120px' }}>
                    {/* 收入柱 */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', width: '12px' }}>
                      {d.income > 0 && <span style={{ fontSize: '0.65rem', color: 'var(--primary)', marginBottom: '4px', fontWeight: 600 }}>{formatShortNumber(d.income)}</span>}
                      <div style={{ width: '100%', height: `${hInc}%`, background: 'var(--primary)', borderRadius: '4px 4px 0 0', minHeight: d.income > 0 ? '4px' : '0' }} title={`存入: ${d.income}`} />
                    </div>
                    {/* 支出柱 */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', width: '12px' }}>
                      {d.expense > 0 && <span style={{ fontSize: '0.65rem', color: 'var(--danger)', marginBottom: '4px', fontWeight: 600 }}>{formatShortNumber(d.expense)}</span>}
                      <div style={{ width: '100%', height: `${hExp}%`, background: 'var(--danger)', borderRadius: '4px 4px 0 0', minHeight: d.expense > 0 ? '4px' : '0' }} title={`花销: ${d.expense}`} />
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>{d.name}</span>
                </div>
              );
            })}
          </div>

          {/* 数据详情列表 */}
          <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {chartData.map((d, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(255,255,255,0.5)', borderRadius: '10px' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{d.name}</span>
                <div style={{ display: 'flex', gap: '24px', fontSize: '0.9rem', fontWeight: 600 }}>
                  <span style={{ color: 'var(--primary)' }}>存入: {formatMoney(d.income)}</span>
                  <span style={{ color: 'var(--danger)' }}>花销: {formatMoney(d.expense)}</span>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ================= 弹窗区 ================= */}
      {activeGoal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg-base)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '20px', borderBottom: '1px solid rgba(14, 165, 233, 0.15)', display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={() => setActiveGoalId(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1rem', cursor: 'pointer', fontWeight: 600 }}>← 返回</button>
            <button onClick={() => handleDeleteGoal(activeGoal.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>删除</button>
          </div>
          <div style={{ padding: '30px 20px', textAlign: 'center', flex: 1, overflowY: 'auto' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '8px', fontWeight: 800 }}>{activeGoal.name}</h2>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '24px' }}>{formatMoney(activeGoal.savedAmount)} <span style={{fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 500}}>/ {formatMoney(activeGoal.targetAmount)}</span></div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '30px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'goal', mode: 'add', id: activeGoal.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>存入</button>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'goal', mode: 'subtract', id: activeGoal.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>扣减</button>
            </div>
            <div className="glass-card" style={{ padding: '20px', textAlign: 'left' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '1rem', fontWeight: 700 }}>目标配置</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block', fontWeight: 600 }}>目标金额</label><input type="number" value={editForm.target} onChange={e => setEditForm({ ...editForm, target: e.target.value })} style={{ width: '100%' }} /></div>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block', fontWeight: 600 }}>周期</label><select value={editForm.cycle} onChange={e => setEditForm({ ...editForm, cycle: e.target.value as any })} style={{ width: '100%' }}><option value="monthly">每月</option><option value="weekly">每周</option><option value="daily">每日</option></select></div>
                <div style={{ gridColumn: '1 / -1' }}><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block', fontWeight: 600 }}>周期存款额</label><input type="number" value={editForm.amount} onChange={e => setEditForm({ ...editForm, amount: e.target.value })} style={{ width: '100%' }} /></div>
              </div>
              <button className="btn-primary" style={{ width: '100%', padding: '10px' }} onClick={handleUpdateGoalConfig}>保存</button>
            </div>
          </div>
        </div>
      )}

      {actionModal?.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '300px', padding: '24px', borderRadius: '20px' }}>
            <h3 style={{ margin: '0 0 16px', textAlign: 'center', fontSize: '1.1rem', fontWeight: 700 }}>{actionModal.type === 'goal' ? (actionModal.mode === 'add' ? '存入金额' : '扣减金额') : (actionModal.mode === 'add' ? '记一笔花销' : '退款')}</h3>
            <input type="number" style={{ width: '100%', marginBottom: '12px', fontSize: '1.5rem', textAlign: 'center', fontWeight: 700 }} value={actionAmount} onChange={e => setActionAmount(e.target.value)} autoFocus placeholder="0.00" />
            <input type="date" style={{ width: '100%', marginBottom: '20px' }} value={actionDate} onChange={e => setActionDate(e.target.value)} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setActionModal(null)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={executeTransaction}>确认</button>
            </div>
          </div>
        </div>
      )}

      {isAddGoalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '360px', padding: '24px', borderRadius: '20px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 700 }}>新建存钱目标</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="名称" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="目标金额" value={goalForm.target} onChange={e => setGoalForm({ ...goalForm, target: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <select value={goalForm.cycle} onChange={e => setGoalForm({ ...goalForm, cycle: e.target.value as any })} style={{ flex: 1 }}><option value="monthly">每月</option><option value="weekly">每周</option><option value="daily">每日</option></select>
              <input type="number" placeholder="金额" value={goalForm.amount} onChange={e => setGoalForm({ ...goalForm, amount: e.target.value })} style={{ flex: 1 }} />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddGoalOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(goalForm.name && goalForm.target) saveGoals([...goals, { id: Date.now().toString(), name: goalForm.name, targetAmount: Number(goalForm.target), savedAmount: 0, saveCycle: goalForm.cycle, saveAmount: Number(goalForm.amount) || 0, createdAt: Date.now() }]); setGoalForm({ name: '', target: '', cycle: 'monthly', amount: '' }); setIsAddGoalOpen(false); }}>创建</button>
            </div>
          </div>
        </div>
      )}

      {isAddBudgetOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '360px', padding: '24px', borderRadius: '20px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 700 }}>新建日常预算</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="分类 (如: 餐饮)" value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '20px' }} type="number" placeholder="限额" value={budgetForm.limit} onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBudgetOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(budgetForm.category && budgetForm.limit) saveBudgets([...budgets, { id: Date.now().toString(), category: budgetForm.category, limit: Number(budgetForm.limit), spent: 0, createdAt: Date.now() }]); setBudgetForm({ category: '', limit: '' }); setIsAddBudgetOpen(false); }}>创建</button>
            </div>
          </div>
        </div>
      )}

      {isAddBillOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '360px', padding: '24px', borderRadius: '20px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 700 }}>添加固定账单</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="名称 (如: 房租)" value={billForm.name} onChange={e => setBillForm({ ...billForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="金额" value={billForm.amount} onChange={e => setBillForm({ ...billForm, amount: e.target.value })} />
            <select style={{ width: '100%', marginBottom: '20px' }} value={billForm.dueDay} onChange={e => setBillForm({ ...billForm, dueDay: e.target.value })}>
              {[...Array(28)].map((_, i) => <option key={i+1} value={i+1}>每月 {i+1} 号</option>)}
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBillOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(billForm.name && billForm.amount) saveBills([...bills, { id: Date.now().toString(), name: billForm.name, amount: Number(billForm.amount), dueDay: Number(billForm.dueDay), lastPaidMonth: '' }]); setBillForm({ name: '', amount: '', dueDay: '1' }); setIsAddBillOpen(false); }}>创建</button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '100%', maxWidth: '320px', height: '100%', padding: '24px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h3 style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--text-muted)', fontWeight: 700 }}>主题</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[{ id: 'blue', name: '天空' }, { id: 'purple', name: '极光' }, { id: 'green', name: '翡翠' }].map(t => (
                    <button key={t.id} onClick={() => setSettings({ ...settings, themeColor: t.id as any })} style={{ flex: 1, padding: '8px 4px', borderRadius: '8px', cursor: 'pointer', border: settings.themeColor === t.id ? '2px solid var(--primary)' : '1px solid rgba(0,0,0,0.06)', background: settings.themeColor === t.id ? 'white' : 'transparent', color: 'var(--text-main)', fontSize: '0.8rem', fontWeight: 600 }}>{t.name}</button>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--text-muted)', fontWeight: 700 }}>偏好</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(14, 165, 233, 0.15)' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>隐私模式</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => setSettings({ ...settings, hideAmounts: e.target.checked })} style={{ width: '18px', height: '18px' }} />
                </div>
              </div>

              <div style={{ marginTop: '10px', paddingTop: '20px', borderTop: '1px solid rgba(14, 165, 233, 0.15)' }}>
                <h3 style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--danger)', fontWeight: 700 }}>数据管理</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }} onClick={exportData}>备份</button>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }} onClick={() => fileInputRef.current?.click()}>导入</button>
                </div>
                <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {showLedger && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '95%', maxWidth: '400px', maxHeight: '80vh', borderRadius: '20px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(14, 165, 233, 0.15)', display: 'flex', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>全局流水</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '12px 20px 0' }}>
              <input type="text" placeholder="搜索流水..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', fontSize: '0.85rem' }} />
            </div>
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {filteredTxs.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>暂无记录</p> : filteredTxs.map(tx => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(14, 165, 233, 0.1)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{tx.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>{new Date(tx.date).toLocaleString()}</div>
                  </div>
                  <div style={{ fontWeight: 700, color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
