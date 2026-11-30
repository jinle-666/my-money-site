import { useState, useEffect, useRef } from 'react';

// ================= 类型定义 =================
interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  monthlySave: number;
  createdAt: number;
}

// 新增：预算类型
interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  createdAt: number;
}

interface Transaction {
  id: string;
  type: 'goal' | 'budget'; // 区分是存钱还是花钱
  refId: string;
  name: string;
  amount: number; // 存钱为正，花钱为负
  date: number;
}

interface AppSettings {
  currency: '¥' | '$' | '€';
  hideAmounts: boolean;
  animations: boolean;
  confirmDelete: boolean;
}

// ================= iOS 高级质感全局 CSS =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root {
      --bg: #050505;
      --bg-glow-1: rgba(79, 70, 229, 0.15);
      --bg-glow-2: rgba(236, 72, 153, 0.1);
      --card-bg: rgba(30, 30, 35, 0.65);
      --card-border: rgba(255, 255, 255, 0.08);
      --card-hover: rgba(45, 45, 50, 0.8);
      --text-main: #ffffff;
      --text-muted: #a1a1aa;
      --primary: #6366f1;
      --primary-hover: #818cf8;
      --success: #10b981;
      --danger: #ef4444;
      --glass-blur: blur(24px);
      --radius-lg: 24px;
      --radius-md: 16px;
    }

    body {
      margin: 0; background-color: var(--bg); color: var(--text-main);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased; min-height: 100vh; overflow-x: hidden;
    }

    body::before {
      content: ''; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: -1;
      background: radial-gradient(circle at 15% 50%, var(--bg-glow-1), transparent 40%),
                  radial-gradient(circle at 85% 30%, var(--bg-glow-2), transparent 40%);
      filter: blur(80px); pointer-events: none;
    }

    * { box-sizing: border-box; }
    
    .glass-card {
      background: var(--card-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
      border: 1px solid var(--card-border); border-radius: var(--radius-lg);
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3); transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    }

    .glass-card:hover {
      background: var(--card-hover); border-color: rgba(255, 255, 255, 0.15);
      transform: translateY(-4px); box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.4);
    }

    .glass-modal {
      background: rgba(25, 25, 30, 0.85); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px);
      border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
    }

    .btn-primary {
      background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border: none;
      border-radius: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;
    }
    .btn-primary:active { transform: scale(0.97); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-glass {
      background: rgba(255, 255, 255, 0.1); color: white; border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px; font-weight: 500; cursor: pointer; transition: background 0.2s;
    }
    .btn-glass:hover { background: rgba(255, 255, 255, 0.15); }

    input {
      background: rgba(0, 0, 0, 0.3) !important; border: 1px solid rgba(255, 255, 255, 0.1) !important;
      color: white !important; border-radius: 12px; padding: 14px 16px; font-size: 1rem;
      outline: none; transition: border 0.2s;
    }
    input:focus { border-color: var(--primary) !important; }
    input::placeholder { color: rgba(255, 255, 255, 0.3); }

    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }

    @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }

    .tab-btn {
      padding: 10px 20px; border-radius: 12px; font-weight: 600; cursor: pointer;
      border: none; background: transparent; color: var(--text-muted); transition: all 0.2s;
    }
    .tab-btn.active {
      background: rgba(255,255,255,0.1); color: white; box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }
  `;
  document.head.appendChild(style);
};

// ================= 环形进度条 =================
const CircularProgress = ({ progress, size = 60, strokeWidth = 6, isDanger = false }: any) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;
  const gradId = isDanger ? "gradDanger" : "gradNormal";
  
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs>
        <linearGradient id="gradNormal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <linearGradient id="gradDanger" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.1)" strokeWidth={strokeWidth} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={radius} stroke={`url(#${gradId})`} strokeWidth={strokeWidth} fill="none" 
        strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
    </svg>
  );
};

const calculateTimeToGoal = (target: number, saved: number, monthly: number) => {
  if (saved >= target) return "已完成 ✨";
  if (!monthly || monthly <= 0) return null;
  const totalMonths = Math.ceil((target - saved) / monthly);
  if (totalMonths < 12) return `${totalMonths} 个月`;
  return `${Math.floor(totalMonths / 12)} 年 ${totalMonths % 12} 个月`;
};

// ================= 主应用 =================
export default function App() {
  // 状态
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    currency: '¥', hideAmounts: false, animations: true, confirmDelete: true
  });

  const [activeTab, setActiveTab] = useState<'goals' | 'budgets'>('goals');

  // 弹窗状态
  const [showSettings, setShowSettings] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isAddBudgetOpen, setIsAddBudgetOpen] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  
  // 交易弹窗状态
  const [actionModal, setActionModal] = useState<{
    isOpen: boolean; type: 'goal' | 'budget'; mode: 'add' | 'subtract'; id: string;
  } | null>(null);
  const [actionAmount, setActionAmount] = useState('');

  // 表单状态
  const [goalForm, setGoalForm] = useState({ name: '', target: '', monthly: '' });
  const [budgetForm, setBudgetForm] = useState({ category: '', limit: '' });
  const [editForm, setEditForm] = useState({ target: '', monthly: '' });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 加载数据
  useEffect(() => {
    injectGlobalStyles();
    const load = (key: string, setter: any, fallback: any) => {
      const item = localStorage.getItem(key);
      if (item) { try { setter(JSON.parse(item)); } catch (e) { setter(fallback); } }
    };
    load('ios_finance_goals', setGoals, []);
    load('ios_finance_budgets', setBudgets, []);
    load('ios_finance_tx', setTransactions, []);
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, animations: true, confirmDelete: true });
  }, []);

  // 保存数据
  const saveGoals = (newGoals: Goal[]) => { setGoals(newGoals); localStorage.setItem('ios_finance_goals', JSON.stringify(newGoals)); };
  const saveBudgets = (newBudgets: Budget[]) => { setBudgets(newBudgets); localStorage.setItem('ios_finance_budgets', JSON.stringify(newBudgets)); };
  const saveTx = (newTx: Transaction[]) => { setTransactions(newTx); localStorage.setItem('ios_finance_tx', JSON.stringify(newTx)); };
  const saveSettings = (newSet: AppSettings) => { setSettings(newSet); localStorage.setItem('ios_finance_settings', JSON.stringify(newSet)); };

  // 目标操作
  const handleAddGoal = () => {
    if (!goalForm.name || !goalForm.target) return;
    const newGoal: Goal = {
      id: Date.now().toString(), name: goalForm.name, targetAmount: Number(goalForm.target),
      savedAmount: 0, monthlySave: Number(goalForm.monthly) || 0, createdAt: Date.now(),
    };
    saveGoals([...goals, newGoal]);
    setGoalForm({ name: '', target: '', monthly: '' });
    setIsAddGoalOpen(false);
  };

  // 预算操作
  const handleAddBudget = () => {
    if (!budgetForm.category || !budgetForm.limit) return;
    const newBudget: Budget = {
      id: Date.now().toString(), category: budgetForm.category, limit: Number(budgetForm.limit), spent: 0, createdAt: Date.now(),
    };
    saveBudgets([...budgets, newBudget]);
    setBudgetForm({ category: '', limit: '' });
    setIsAddBudgetOpen(false);
  };

  // 执行交易（存钱或花钱）
  const executeTransaction = () => {
    if (!actionAmount || isNaN(Number(actionAmount)) || !actionModal) return;
    const amount = Number(actionAmount) * (actionModal.mode === 'add' ? 1 : -1);

    if (actionModal.type === 'goal') {
      const goal = goals.find(g => g.id === actionModal.id);
      if (goal) {
        const newSaved = Math.max(0, goal.savedAmount + amount);
        const actualChange = newSaved - goal.savedAmount;
        if (actualChange !== 0) {
          saveGoals(goals.map(g => g.id === goal.id ? { ...g, savedAmount: newSaved } : g));
          const newTx: Transaction = { id: Date.now().toString(), type: 'goal', refId: goal.id, name: goal.name, amount: actualChange, date: Date.now() };
          saveTx([newTx, ...transactions]);
        }
      }
    } else {
      const budget = budgets.find(b => b.id === actionModal.id);
      if (budget) {
        // 如果是扣减预算的花销（比如退款），就是 mode='subtract'，amount 为正
        const actualSpent = Math.max(0, budget.spent + amount);
        const actualChange = actualSpent - budget.spent;
        
        if (actualChange !== 0) {
          saveBudgets(budgets.map(b => b.id === budget.id ? { ...b, spent: actualSpent } : b));
          const newTx: Transaction = { 
            id: Date.now().toString(), type: 'budget', refId: budget.id, name: budget.category, 
            amount: -actualChange, // 流水里，花钱记为负数
            date: Date.now() 
          };
          saveTx([newTx, ...transactions]);
        }
      }
    }
    setActionAmount(''); setActionModal(null);
  };

  const handleDeleteGoal = (id: string) => {
    if (settings.confirmDelete && !window.confirm('确定删除该目标？')) return;
    saveGoals(goals.filter(g => g.id !== id));
    setActiveGoalId(null);
  };

  const handleDeleteBudget = (id: string) => {
    if (settings.confirmDelete && !window.confirm('确定删除该预算？')) return;
    saveBudgets(budgets.filter(b => b.id !== id));
  };

  const handleUpdateGoalConfig = () => {
    if (!activeGoalId) return;
    saveGoals(goals.map(g => g.id === activeGoalId ? { ...g, targetAmount: Number(editForm.target) || g.targetAmount, monthlySave: Number(editForm.monthly) || 0 } : g));
    alert('目标配置已更新');
  };

  const formatMoney = (amount: number) => settings.hideAmounts ? '***' : `${settings.currency} ${Math.abs(amount).toLocaleString()}`;

  const exportData = () => {
    const data = { goals, budgets, transactions, settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `finance_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.goals) saveGoals(parsed.goals);
        if (parsed.budgets) saveBudgets(parsed.budgets);
        if (parsed.transactions) saveTx(parsed.transactions);
        if (parsed.settings) saveSettings(parsed.settings);
        alert('数据导入成功！');
      } catch (err) { alert('导入失败，文件格式错误。'); }
    };
    reader.readAsText(file);
  };

  const activeGoal = goals.find(g => g.id === activeGoalId);
  const activeGoalTxs = transactions.filter(tx => tx.type === 'goal' && tx.refId === activeGoalId);

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* 顶部导航 */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: 0, letterSpacing: '-1px' }}>财务中心</h1>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', fontSize: '1rem' }}>极简 · 优雅 · 掌控</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-glass" style={{ padding: '10px 16px' }} onClick={() => setShowLedger(true)}>📖 总流水</button>
          <button className="btn-glass" style={{ padding: '10px', width: '44px' }} onClick={() => saveSettings({ ...settings, hideAmounts: !settings.hideAmounts })}>
            {settings.hideAmounts ? '🙈' : '👁️'}
          </button>
          <button className="btn-glass" style={{ padding: '10px', width: '44px' }} onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </header>

      {/* Tab 切换 */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '16px', width: 'fit-content' }}>
        <button className={`tab-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>🎯 存钱目标</button>
        <button className={`tab-btn ${activeTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveTab('budgets')}>🛒 日常预算</button>
      </div>

      {/* 顶部操作区 */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
        {activeTab === 'goals' ? (
          <button className="btn-primary" style={{ padding: '10px 20px' }} onClick={() => setIsAddGoalOpen(true)}>+ 新建目标</button>
        ) : (
          <button className="btn-primary" style={{ padding: '10px 20px' }} onClick={() => setIsAddBudgetOpen(true)}>+ 新建预算</button>
        )}
      </div>

      {/* 列表区 */}
      {activeTab === 'goals' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {goals.map(goal => {
            const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
            const isComplete = goal.savedAmount >= goal.targetAmount;
            return (
              <div key={goal.id} className="glass-card" style={{ padding: '24px', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
                onClick={() => { setActiveGoalId(goal.id); setEditForm({ target: goal.targetAmount.toString(), monthly: goal.monthlySave.toString() }); }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 600 }}>{goal.name}</h3>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {isComplete ? '已达成 ✨' : (calculateTimeToGoal(goal.targetAmount, goal.savedAmount, goal.monthlySave) || '未设目标')}
                    </p>
                  </div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CircularProgress progress={progress} />
                    <span style={{ position: 'absolute', fontSize: '0.8rem', fontWeight: 800 }}>{progress.toFixed(0)}%</span>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 'auto' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>已存</p>
                    <p style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>{formatMoney(goal.savedAmount)}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>目标</p>
                    <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500 }}>{formatMoney(goal.targetAmount)}</p>
                  </div>
                </div>
              </div>
            );
          })}
          {goals.length === 0 && <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}><p style={{ fontSize: '3rem', margin: 0 }}>💎</p><p>还没有存钱目标，新建一个吧</p></div>}
        </div>
      )}

      {activeTab === 'budgets' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {budgets.map(budget => {
            const progress = (budget.spent / budget.limit) * 100;
            const isOver = budget.spent > budget.limit;
            const remaining = budget.limit - budget.spent;

            return (
              <div key={budget.id} className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 600 }}>{budget.category}</h3>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: isOver ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {isOver ? '⚠️ 已超支' : `剩余 ${formatMoney(remaining)}`}
                    </p>
                  </div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CircularProgress progress={progress} isDanger={isOver} />
                    <span style={{ position: 'absolute', fontSize: '0.8rem', fontWeight: 800, color: isOver ? 'var(--danger)' : 'white' }}>{progress.toFixed(0)}%</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: '12px' }}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>总预算</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '1rem', fontWeight: 600 }}>{formatMoney(budget.limit)}</p>
                  </div>
                  <div style={{ width: '1px', height: '24px', background: 'var(--card-border)' }}></div>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>已花费</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '1rem', fontWeight: 600, color: 'var(--danger)' }}>{formatMoney(budget.spent)}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: 'auto' }}>
                  <button className="btn-primary" style={{ flex: 1, padding: '10px' }} onClick={() => setActionModal({ isOpen: true, type: 'budget', mode: 'add', id: budget.id })}>💸 记一笔</button>
                  <button className="btn-glass" style={{ padding: '10px 14px' }} onClick={() => setActionModal({ isOpen: true, type: 'budget', mode: 'subtract', id: budget.id })} title="退款/扣减">↩️</button>
                  <button className="btn-glass" style={{ padding: '10px 14px', color: 'var(--danger)' }} onClick={() => handleDeleteBudget(budget.id)}>✕</button>
                </div>
              </div>
            );
          })}
          {budgets.length === 0 && <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}><p style={{ fontSize: '3rem', margin: 0 }}>🛒</p><p>还没有日常预算，新建一个吧</p></div>}
        </div>
      )}

      {/* ================= 详情页（目标专用） ================= */}
      {activeGoal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg)', display: 'flex', flexDirection: 'column' }} className="animate-slide-up">
          <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--card-border)' }}>
            <button onClick={() => setActiveGoalId(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.2rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}><span>←</span> 返回</button>
            <button onClick={() => handleDeleteGoal(activeGoal.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>删除目标</button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '40px 20px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px' }}>{activeGoal.name}</h2>
              <div style={{ display: 'inline-flex', gap: '20px', alignItems: 'baseline' }}>
                <span style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(activeGoal.savedAmount)}</span>
                <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>/ {formatMoney(activeGoal.targetAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                <CircularProgress progress={Math.min((activeGoal.savedAmount / activeGoal.targetAmount) * 100, 100)} size={100} strokeWidth={8} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '40px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '16px', fontSize: '1.1rem' }} onClick={() => setActionModal({ isOpen: true, type: 'goal', mode: 'add', id: activeGoal.id })}>💰 存入一笔</button>
              <button className="btn-glass" style={{ flex: 1, padding: '16px', fontSize: '1.1rem' }} onClick={() => setActionModal({ isOpen: true, type: 'goal', mode: 'subtract', id: activeGoal.id })}>💸 扣减金额</button>
            </div>
            <div className="glass-card" style={{ padding: '24px', marginBottom: '40px' }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem' }}>⚙️ 目标配置</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>总金额目标</label>
                  <input type="number" value={editForm.target} onChange={e => setEditForm({ ...editForm, target: e.target.value })} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>每月计划存入</label>
                  <input type="number" value={editForm.monthly} onChange={e => setEditForm({ ...editForm, monthly: e.target.value })} style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>⏱️ 预计达成：{calculateTimeToGoal(Number(editForm.target), activeGoal.savedAmount, Number(editForm.monthly)) || '未设置'}</span>
                <button className="btn-primary" style={{ padding: '10px 20px' }} onClick={handleUpdateGoalConfig}>保存修改</button>
              </div>
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '20px' }}>📝 该目标流水记录</h3>
            {activeGoalTxs.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暂无记录，存一笔试试吧。</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activeGoalTxs.map(tx => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: tx.amount > 0 ? 'var(--text-main)' : 'var(--danger)' }}>{tx.amount > 0 ? '存入' : '扣除'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1.1rem', color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 设置 ================= */}
      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '100%', maxWidth: '400px', height: '100%', padding: '32px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
              <h2 style={{ margin: 0 }}>⚙️ 设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--text-muted)' }}>货币符号</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {['¥', '$', '€'].map(c => (
                    <button key={c} onClick={() => saveSettings({ ...settings, currency: c as any })} style={{ flex: 1, padding: '12px', borderRadius: '10px', cursor: 'pointer', border: settings.currency === c ? '2px solid var(--primary)' : '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)', color: 'white', fontWeight: 600 }}>{c}</button>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--text-muted)' }}>偏好设置</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border)' }}>
                  <span>隐藏金额 (隐私模式)</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => saveSettings({ ...settings, hideAmounts: e.target.checked })} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border)' }}>
                  <span>UI 交互动画</span>
                  <input type="checkbox" checked={settings.animations} onChange={e => saveSettings({ ...settings, animations: e.target.checked })} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0' }}>
                  <span>删除前二次确认</span>
                  <input type="checkbox" checked={settings.confirmDelete} onChange={e => saveSettings({ ...settings, confirmDelete: e.target.checked })} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
              </div>

              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--card-border)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--danger)' }}>数据管理</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px' }} onClick={exportData}>📤 备份</button>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px' }} onClick={() => fileInputRef.current?.click()}>📥 导入</button>
                </div>
                <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 总流水 ================= */}
      {showLedger && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '500px', maxHeight: '80vh', borderRadius: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '24px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>📖 全局流水</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
              {transactions.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>还没有任何流水</p> : 
                transactions.map(tx => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{tx.type === 'goal' ? '🎯 ' : '🛒 '}{tx.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                    </div>
                    <div style={{ fontWeight: 600, color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      )}

      {/* ================= 新建目标 ================= */}
      {isAddGoalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '32px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 24px 0' }}>✨ 新建存钱目标</h2>
            <input style={{ width: '100%', marginBottom: '16px' }} placeholder="目标名称 (如: 换新电脑)" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '16px' }} type="number" placeholder="目标金额" value={goalForm.target} onChange={e => setGoalForm({ ...goalForm, target: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '24px' }} type="number" placeholder="每月计划存 (可选)" value={goalForm.monthly} onChange={e => setGoalForm({ ...goalForm, monthly: e.target.value })} />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => setIsAddGoalOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={handleAddGoal}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 新建预算 ================= */}
      {isAddBudgetOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '32px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 24px 0' }}>✨ 新建日常预算</h2>
            <input style={{ width: '100%', marginBottom: '16px' }} placeholder="分类名称 (如: 买菜、交通)" value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '24px' }} type="number" placeholder="总预算限额 (如: 600)" value={budgetForm.limit} onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })} />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => setIsAddBudgetOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={handleAddBudget}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 执行交易弹窗 (存钱/花钱) ================= */}
      {actionModal?.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '320px', padding: '32px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 24px 0', fontSize: '1.2rem' }}>
              {actionModal.type === 'goal' 
                ? (actionModal.mode === 'add' ? '💰 存入金额' : '💸 扣减金额')
                : (actionModal.mode === 'add' ? '🛒 记一笔花销' : '↩️ 退款/回退')}
            </h2>
            <input 
              style={{ width: '100%', marginBottom: '24px', fontSize: '1.2rem', textAlign: 'center' }} 
              type="number" placeholder="0.00" value={actionAmount} 
              onChange={e => setActionAmount(e.target.value)} autoFocus 
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => setActionModal(null)}>取消</button>
              <button 
                className="btn-primary" 
                style={{ 
                  flex: 1, padding: '14px', 
                  background: (actionModal.mode === 'add') 
                    ? 'linear-gradient(135deg, #10b981, #059669)' 
                    : 'linear-gradient(135deg, #ef4444, #b91c1c)' 
                }} 
                onClick={executeTransaction}
              >
                确认{(actionModal.type === 'goal' ? actionModal.mode === 'add' : actionModal.mode === 'add') ? '提交' : '扣减'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
