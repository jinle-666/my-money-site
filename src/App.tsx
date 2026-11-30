import { useState, useEffect, useRef } from 'react';

// ================= 类型定义 =================
interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  saveCycle: 'daily' | 'weekly' | 'monthly';
  saveAmount: number;
  createdAt: number;
}

interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  createdAt: number;
}

interface Transaction {
  id: string;
  type: 'goal' | 'budget';
  refId: string;
  name: string;
  amount: number;
  date: number;
}

type ThemeColor = 'purple' | 'blue' | 'green';

interface AppSettings {
  currency: '¥' | '$' | '€';
  hideAmounts: boolean;
  animations: boolean;
  confirmDelete: boolean;
  themeColor: ThemeColor;
  budgetResetDay: number;
}

// ================= 炫酷撒花特效 =================
const fireConfetti = (isSuper = false) => {
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0'; canvas.style.left = '0';
  canvas.style.width = '100vw'; canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none'; canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d')!;
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;

  const particles: any[] = [];
  const colors = isSuper ? ['#f43f5e', '#8b5cf6', '#facc15', '#10b981'] : ['#6366f1', '#ec4899'];
  const count = isSuper ? 200 : 50;

  for (let i = 0; i < count; i++) {
    particles.push({
      x: window.innerWidth / 2, y: window.innerHeight / 2,
      vx: (Math.random() - 0.5) * (isSuper ? 20 : 12), vy: (Math.random() - 0.5) * (isSuper ? 20 : 12) - 5,
      size: Math.random() * 8 + 4, color: colors[Math.floor(Math.random() * colors.length)],
      life: 1, rotation: Math.random() * 360, rotSpeed: (Math.random() - 0.5) * 10
    });
  }

  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life -= 0.015; p.rotation += p.rotSpeed;
      if (p.life > 0) {
        active = true;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rotation * Math.PI / 180);
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
    });
    if (active) requestAnimationFrame(animate);
    else canvas.remove();
  };
  animate();
};

// ================= 全局 CSS（强化移动端适配） =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root {
      --bg: #050505;
      --card-bg: rgba(30, 30, 35, 0.65);
      --card-border: rgba(255, 255, 255, 0.08);
      --card-hover: rgba(45, 45, 50, 0.8);
      --text-main: #ffffff;
      --text-muted: #a1a1aa;
      --success: #10b981;
      --danger: #ef4444;
      --glass-blur: blur(24px);
      --radius-lg: 24px;
    }

    [data-theme="blue"] { --primary: #3b82f6; --bg-glow-1: rgba(59, 130, 246, 0.15); --bg-glow-2: rgba(6, 182, 212, 0.1); --grad: linear-gradient(135deg, #3b82f6, #06b6d4); }
    [data-theme="purple"] { --primary: #6366f1; --bg-glow-1: rgba(79, 70, 229, 0.15); --bg-glow-2: rgba(236, 72, 153, 0.1); --grad: linear-gradient(135deg, #6366f1, #ec4899); }
    [data-theme="green"] { --primary: #10b981; --bg-glow-1: rgba(16, 185, 129, 0.15); --bg-glow-2: rgba(20, 184, 166, 0.1); --grad: linear-gradient(135deg, #10b981, #14b8a6); }

    body {
      margin: 0; background-color: var(--bg); color: var(--text-main);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased; min-height: 100vh; overflow-x: hidden;
    }

    body::before {
      content: ''; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: -1;
      background: radial-gradient(circle at 15% 50%, var(--bg-glow-1), transparent 40%), radial-gradient(circle at 85% 30%, var(--bg-glow-2), transparent 40%);
      filter: blur(80px); pointer-events: none; transition: background 0.5s ease;
    }

    * { box-sizing: border-box; }
    
    .glass-card {
      background: var(--card-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
      border: 1px solid var(--card-border); border-radius: var(--radius-lg);
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3); transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    }
    .glass-card:hover { background: var(--card-hover); border-color: rgba(255, 255, 255, 0.15); transform: translateY(-4px); box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.4); }
    .glass-modal { background: rgba(25, 25, 30, 0.85); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7); }
    .btn-primary { background: var(--grad); color: white; border: none; border-radius: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s; }
    .btn-primary:active { transform: scale(0.97); }
    .btn-glass { background: rgba(255, 255, 255, 0.1); color: white; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; font-weight: 500; cursor: pointer; transition: background 0.2s; }
    .btn-glass:hover { background: rgba(255, 255, 255, 0.15); }

    input, select {
      background: rgba(0, 0, 0, 0.3) !important; border: 1px solid rgba(255, 255, 255, 0.1) !important;
      color: white !important; border-radius: 12px; padding: 12px 14px; font-size: 1rem;
      outline: none; transition: border 0.2s; font-family: inherit;
    }
    select { cursor: pointer; appearance: none; -webkit-appearance: none; }
    select option { background: #1e1e23; color: white; }
    input:focus, select:focus { border-color: var(--primary) !important; }
    input::placeholder { color: rgba(255, 255, 255, 0.3); }

    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }

    @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
    
    .tab-btn { padding: 8px 16px; border-radius: 12px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: var(--text-muted); transition: all 0.2s; font-size: 0.95rem; }
    .tab-btn.active { background: rgba(255,255,255,0.1); color: white; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }

    /* 👇 移动端专门适配优化 👇 */
    @media (max-width: 600px) {
      h1 { font-size: 1.8rem !important; }
      .header-container { flex-direction: column; align-items: flex-start !important; gap: 16px; }
      .header-actions { width: 100%; justify-content: space-between; }
      .tab-container { width: 100%; justify-content: center; }
      .grid-container { grid-template-columns: 1fr !important; }
      .page-padding { padding: 20px 16px !important; }
    }
  `;
  document.head.appendChild(style);
};

// ================= 环形进度条 =================
const CircularProgress = ({ progress, size = 60, strokeWidth = 6, isDanger = false }: any) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs>
        <linearGradient id={isDanger ? "gradD" : "gradN"} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isDanger ? "#ef4444" : "var(--primary)"} />
          <stop offset="100%" stopColor={isDanger ? "#b91c1c" : "#ec4899"} />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.1)" strokeWidth={strokeWidth} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={radius} stroke={`url(#${isDanger ? 'gradD' : 'gradN'})`} strokeWidth={strokeWidth} fill="none" 
        strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
    </svg>
  );
};

const getEstimatedDate = (target: number, saved: number, amount: number, cycle: 'daily' | 'weekly' | 'monthly') => {
  if (saved >= target) return "已完成 ✨";
  if (!amount || amount <= 0) return "未设计划";
  const remaining = target - saved;
  
  const d = new Date();
  if (cycle === 'monthly') {
    const months = Math.ceil(remaining / amount);
    d.setMonth(d.getMonth() + months);
    return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月 达成`;
  } else if (cycle === 'weekly') {
    const weeks = Math.ceil(remaining / amount);
    d.setDate(d.getDate() + weeks * 7);
  } else {
    const days = Math.ceil(remaining / amount);
    d.setDate(d.getDate() + days);
  }
  return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 达成`;
};

// ================= 主应用 =================
export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'purple', budgetResetDay: 1
  });

  const [activeTab, setActiveTab] = useState<'goals' | 'budgets'>('goals');
  const [showSettings, setShowSettings] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);
  const [isAddBudgetOpen, setIsAddBudgetOpen] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [actionModal, setActionModal] = useState<{ isOpen: boolean; type: 'goal' | 'budget'; mode: 'add' | 'subtract'; id: string; } | null>(null);
  const [actionAmount, setActionAmount] = useState('');
  const [actionDate, setActionDate] = useState('');

  const [goalForm, setGoalForm] = useState({ name: '', target: '', cycle: 'monthly' as const, amount: '' });
  const [budgetForm, setBudgetForm] = useState({ category: '', limit: '' });
  const [editForm, setEditForm] = useState({ target: '', cycle: 'monthly' as const, amount: '' });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    injectGlobalStyles();
    const load = (key: string, setter: any, fallback: any) => {
      const item = localStorage.getItem(key);
      if (item) { try { setter(JSON.parse(item)); } catch (e) { setter(fallback); } }
    };
    load('ios_finance_goals', setGoals, []);
    load('ios_finance_budgets', setBudgets, []);
    load('ios_finance_tx', setTransactions, []);
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'purple', budgetResetDay: 1 });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.themeColor || 'purple');
    localStorage.setItem('ios_finance_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const today = new Date();
    const currentMonthKey = `${today.getFullYear()}-${today.getMonth()}`;
    const lastReset = localStorage.getItem('budget_last_reset');
    const resetDay = settings.budgetResetDay || 1;
    
    if (today.getDate() >= resetDay && lastReset !== currentMonthKey) {
      if (budgets.length > 0 && budgets.some(b => b.spent > 0)) {
        saveBudgets(budgets.map(b => ({ ...b, spent: 0 })));
      }
      localStorage.setItem('budget_last_reset', currentMonthKey);
    }
  }, [budgets, settings.budgetResetDay]);

  const saveGoals = (newGoals: Goal[]) => { setGoals(newGoals); localStorage.setItem('ios_finance_goals', JSON.stringify(newGoals)); };
  const saveBudgets = (newBudgets: Budget[]) => { setBudgets(newBudgets); localStorage.setItem('ios_finance_budgets', JSON.stringify(newBudgets)); };
  const saveTx = (newTx: Transaction[]) => { setTransactions(newTx); localStorage.setItem('ios_finance_tx', JSON.stringify(newTx)); };
  const saveSettings = (newSet: AppSettings) => { setSettings(newSet); localStorage.setItem('ios_finance_settings', JSON.stringify(newSet)); };

  const handleAddGoal = () => {
    if (!goalForm.name || !goalForm.target) return;
    const newGoal: Goal = {
      id: Date.now().toString(), name: goalForm.name, targetAmount: Number(goalForm.target),
      savedAmount: 0, saveCycle: goalForm.cycle, saveAmount: Number(goalForm.amount) || 0, createdAt: Date.now(),
    };
    saveGoals([...goals, newGoal]);
    setGoalForm({ name: '', target: '', cycle: 'monthly', amount: '' });
    setIsAddGoalOpen(false);
  };

  const handleAddBudget = () => {
    if (!budgetForm.category || !budgetForm.limit) return;
    const newBudget: Budget = {
      id: Date.now().toString(), category: budgetForm.category, limit: Number(budgetForm.limit), spent: 0, createdAt: Date.now(),
    };
    saveBudgets([...budgets, newBudget]);
    setBudgetForm({ category: '', limit: '' });
    setIsAddBudgetOpen(false);
  };

  const openActionModal = (type: 'goal' | 'budget', mode: 'add' | 'subtract', id: string) => {
    setActionModal({ isOpen: true, type, mode, id });
    const todayStr = new Date().toISOString().split('T')[0];
    setActionDate(todayStr);
  };

  const executeTransaction = () => {
    if (!actionAmount || isNaN(Number(actionAmount)) || !actionModal) return;
    const amount = Number(actionAmount) * (actionModal.mode === 'add' ? 1 : -1);
    const txTimestamp = actionDate ? new Date(actionDate).getTime() : Date.now();

    if (actionModal.type === 'goal') {
      const goal = goals.find(g => g.id === actionModal.id);
      if (goal) {
        const oldSaved = goal.savedAmount;
        const newSaved = Math.max(0, oldSaved + amount);
        const actualChange = newSaved - oldSaved;

        if (actualChange !== 0) {
          saveGoals(goals.map(g => g.id === goal.id ? { ...g, savedAmount: newSaved } : g));
          const newTx: Transaction = { id: Date.now().toString(), type: 'goal', refId: goal.id, name: goal.name, amount: actualChange, date: txTimestamp };
          saveTx([newTx, ...transactions].sort((a, b) => b.date - a.date));

          const oldPct = (oldSaved / goal.targetAmount) * 100;
          const newPct = (newSaved / goal.targetAmount) * 100;
          if (oldPct < 100 && newPct >= 100) fireConfetti(true);
          else if (oldPct < 75 && newPct >= 75) fireConfetti();
          else if (oldPct < 50 && newPct >= 50) fireConfetti();
          else if (oldPct < 25 && newPct >= 25) fireConfetti();
        }
      }
    } else {
      const budget = budgets.find(b => b.id === actionModal.id);
      if (budget) {
        const oldSpent = budget.spent;
        const actualSpent = Math.max(0, oldSpent + amount);
        const actualChange = actualSpent - oldSpent;
        
        if (actualChange !== 0) {
          saveBudgets(budgets.map(b => b.id === budget.id ? { ...b, spent: actualSpent } : b));
          const newTx: Transaction = { 
            id: Date.now().toString(), type: 'budget', refId: budget.id, name: budget.category, 
            amount: -actualChange, date: txTimestamp 
          };
          saveTx([newTx, ...transactions].sort((a, b) => b.date - a.date));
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
    saveGoals(goals.map(g => g.id === activeGoalId ? { ...g, targetAmount: Number(editForm.target) || g.targetAmount, saveCycle: editForm.cycle, saveAmount: Number(editForm.amount) || 0 } : g));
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

  const totalSaved = goals.reduce((sum, g) => sum + g.savedAmount, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalFlow = totalSaved + totalSpent;
  const savedPercent = totalFlow === 0 ? 0 : (totalSaved / totalFlow) * 100;

  const activeGoal = goals.find(g => g.id === activeGoalId);
  const activeGoalTxs = transactions.filter(tx => tx.type === 'goal' && tx.refId === activeGoalId);
  const filteredTxs = transactions.filter(tx => tx.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="page-padding" style={{ minHeight: '100vh', padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* 移动端优化：添加 header-container 类 */}
      <header className="header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: 0, letterSpacing: '-1px' }}>财务中心</h1>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', fontSize: '1rem' }}>极简 · 优雅 · 掌控</p>
        </div>
        
        {/* 移动端优化：添加 header-actions 类 */}
        <div className="header-actions" style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-glass" style={{ padding: '8px 14px', fontSize: '0.9rem' }} onClick={() => { setShowLedger(true); setSearchQuery(''); }}>📖 总流水</button>
          <button className="btn-glass" style={{ padding: '8px 12px' }} onClick={() => saveSettings({ ...settings, hideAmounts: !settings.hideAmounts })}>
            {settings.hideAmounts ? '🙈' : '👁️'}
          </button>
          <button className="btn-glass" style={{ padding: '8px 12px' }} onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </header>

      <div className="glass-card" style={{ padding: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: '0 0 8px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>总储蓄 / 总花销</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
            <h2 style={{ margin: 0, fontSize: 'clamp(1.5rem, 4vw, 2rem)', fontWeight: 800, color: 'var(--primary)' }}>{formatMoney(totalSaved)}</h2>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>vs</span>
            <h2 style={{ margin: 0, fontSize: 'clamp(1.2rem, 3vw, 1.5rem)', fontWeight: 600, color: 'var(--danger)' }}>{formatMoney(totalSpent)}</h2>
          </div>
        </div>
        <div style={{ position: 'relative', width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="70" height="70" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="35" cy="35" r="29" stroke="var(--danger)" strokeWidth="10" fill="none" opacity="0.3" />
            <circle cx="35" cy="35" r="29" stroke="var(--primary)" strokeWidth="10" fill="none" 
              strokeDasharray={2 * Math.PI * 29} 
              strokeDashoffset={2 * Math.PI * 29 * (1 - savedPercent / 100)} 
              strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease' }} 
            />
          </svg>
          <span style={{ position: 'absolute', fontSize: '0.75rem', fontWeight: 700 }}>{savedPercent.toFixed(0)}%</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="tab-container" style={{ display: 'flex', gap: '8px', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '16px' }}>
          <button className={`tab-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>🎯 存钱目标</button>
          <button className={`tab-btn ${activeTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveTab('budgets')}>🛒 日常预算</button>
        </div>
        {activeTab === 'goals' ? (
          <button className="btn-primary" style={{ padding: '10px 18px', fontSize: '0.95rem' }} onClick={() => setIsAddGoalOpen(true)}>+ 新建目标</button>
        ) : (
          <button className="btn-primary" style={{ padding: '10px 18px', fontSize: '0.95rem' }} onClick={() => setIsAddBudgetOpen(true)}>+ 新建预算</button>
        )}
      </div>

      {/* 移动端优化：添加 grid-container 类 */}
      <div className="grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
        {activeTab === 'goals' && goals.map(goal => {
          const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
          return (
            <div key={goal.id} className="glass-card" style={{ padding: '20px', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
              onClick={() => { 
                setActiveGoalId(goal.id); 
                setEditForm({ target: goal.targetAmount.toString(), cycle: goal.saveCycle, amount: goal.saveAmount.toString() }); 
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>{goal.name}</h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    📅 {getEstimatedDate(goal.targetAmount, goal.savedAmount, goal.saveAmount, goal.saveCycle)}
                  </p>
                </div>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CircularProgress progress={progress} size={55} />
                  <span style={{ position: 'absolute', fontSize: '0.75rem', fontWeight: 800 }}>{progress.toFixed(0)}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 'auto' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>已存</p>
                  <p style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700 }}>{formatMoney(goal.savedAmount)}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>目标</p>
                  <p style={{ margin: 0, fontSize: '0.95rem', fontWeight: 500 }}>{formatMoney(goal.targetAmount)}</p>
                </div>
              </div>
            </div>
          );
        })}

        {activeTab === 'budgets' && budgets.map(budget => {
          const progress = (budget.spent / budget.limit) * 100;
          const isOver = budget.spent > budget.limit;
          const remaining = budget.limit - budget.spent;
          return (
            <div key={budget.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>{budget.category}</h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: isOver ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {isOver ? '⚠️ 已超支' : `剩余 ${formatMoney(remaining)}`}
                  </p>
                </div>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CircularProgress progress={progress} size={55} isDanger={isOver} />
                  <span style={{ position: 'absolute', fontSize: '0.75rem', fontWeight: 800, color: isOver ? 'var(--danger)' : 'white' }}>{progress.toFixed(0)}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '12px' }}>
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>总预算</p>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.95rem', fontWeight: 600 }}>{formatMoney(budget.limit)}</p>
                </div>
                <div style={{ width: '1px', height: '20px', background: 'var(--card-border)' }}></div>
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>已花费</p>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.95rem', fontWeight: 600, color: 'var(--danger)' }}>{formatMoney(budget.spent)}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                <button className="btn-primary" style={{ flex: 1, padding: '10px', fontSize: '0.9rem' }} onClick={() => openActionModal('budget', 'add', budget.id)}>💸 记一笔</button>
                <button className="btn-glass" style={{ padding: '10px 12px', fontSize: '0.9rem' }} onClick={() => openActionModal('budget', 'subtract', budget.id)} title="退款/扣减">↩️</button>
                <button className="btn-glass" style={{ padding: '10px 12px', color: 'var(--danger)', fontSize: '0.9rem' }} onClick={() => handleDeleteBudget(budget.id)}>✕</button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= 详情页 ================= */}
      {activeGoal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg)', display: 'flex', flexDirection: 'column' }} className="animate-slide-up">
          <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--card-border)' }}>
            <button onClick={() => setActiveGoalId(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}><span>←</span> 返回</button>
            <button onClick={() => handleDeleteGoal(activeGoal.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '1rem' }}>删除目标</button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '30px 20px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
              <h2 style={{ fontSize: 'clamp(1.5rem, 5vw, 2.5rem)', fontWeight: 800, marginBottom: '10px' }}>{activeGoal.name}</h2>
              <div style={{ display: 'inline-flex', gap: '10px', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'center' }}>
                <span style={{ fontSize: 'clamp(2rem, 6vw, 3rem)', fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(activeGoal.savedAmount)}</span>
                <span style={{ fontSize: '1.1rem', color: 'var(--text-muted)' }}>/ {formatMoney(activeGoal.targetAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                <CircularProgress progress={Math.min((activeGoal.savedAmount / activeGoal.targetAmount) * 100, 100)} size={90} strokeWidth={8} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '30px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '14px', fontSize: '1rem' }} onClick={() => openActionModal('goal', 'add', activeGoal.id)}>💰 存入一笔</button>
              <button className="btn-glass" style={{ flex: 1, padding: '14px', fontSize: '1rem' }} onClick={() => openActionModal('goal', 'subtract', activeGoal.id)}>💸 扣减金额</button>
            </div>
            <div className="glass-card" style={{ padding: '20px', marginBottom: '30px' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '1.05rem' }}>⚙️ 目标配置</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px' }}>总金额目标</label>
                  <input type="number" value={editForm.target} onChange={e => setEditForm({ ...editForm, target: e.target.value })} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px' }}>存款周期</label>
                  <select value={editForm.cycle} onChange={e => setEditForm({ ...editForm, cycle: e.target.value as any })} style={{ width: '100%' }}>
                    <option value="monthly">每月存</option>
                    <option value="weekly">每周存</option>
                    <option value="daily">每日存</option>
                  </select>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px' }}>每周期计划存入</label>
                  <input type="number" value={editForm.amount} onChange={e => setEditForm({ ...editForm, amount: e.target.value })} style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--primary)' }}>📅 {getEstimatedDate(Number(editForm.target), activeGoal.savedAmount, Number(editForm.amount), editForm.cycle)}</span>
                <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem' }} onClick={handleUpdateGoalConfig}>保存修改</button>
              </div>
            </div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>📝 该目标流水记录</h3>
            {activeGoalTxs.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暂无记录，存一笔试试吧。</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activeGoalTxs.map(tx => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: tx.amount > 0 ? 'var(--text-main)' : 'var(--danger)', fontSize: '0.95rem' }}>{tx.amount > 0 ? '存入' : '扣除'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1.05rem', color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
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
          <div className="glass-modal" style={{ width: '100%', maxWidth: '400px', height: '100%', padding: '24px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '1.3rem' }}>⚙️ 设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.3rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              <div>
                <h3 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--text-muted)' }}>个性主题光晕</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[
                    { id: 'purple', name: '暗夜紫', color: '#6366f1' },
                    { id: 'blue', name: '赛博蓝', color: '#3b82f6' },
                    { id: 'green', name: '翡翠绿', color: '#10b981' }
                  ].map(t => (
                    <button key={t.id} onClick={() => saveSettings({ ...settings, themeColor: t.id as ThemeColor })} 
                      style={{ flex: 1, padding: '10px 4px', borderRadius: '10px', cursor: 'pointer', 
                        border: settings.themeColor === t.id ? `2px solid ${t.color}` : '1px solid var(--card-border)', 
                        background: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '0.8rem', transition: 'all 0.2s' }}>
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--text-muted)' }}>偏好与重置</h3>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--card-border)' }}>
                  <span style={{ fontSize: '0.9rem' }}>预算每月几号重置</span>
                  <select 
                    value={settings.budgetResetDay} 
                    onChange={e => saveSettings({ ...settings, budgetResetDay: Number(e.target.value) })}
                    style={{ width: '90px', padding: '6px 10px', fontSize: '0.85rem' }}
                  >
                    {[...Array(28)].map((_, i) => (
                      <option key={i+1} value={i+1}>{i+1} 号</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--card-border)' }}>
                  <span style={{ fontSize: '0.9rem' }}>隐藏金额 (隐私模式)</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => saveSettings({ ...settings, hideAmounts: e.target.checked })} style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}>
                  <span style={{ fontSize: '0.9rem' }}>删除前二次确认</span>
                  <input type="checkbox" checked={settings.confirmDelete} onChange={e => saveSettings({ ...settings, confirmDelete: e.target.checked })} style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }} />
                </div>
              </div>

              <div style={{ marginTop: '10px', paddingTop: '20px', borderTop: '1px solid var(--card-border)' }}>
                <h3 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--danger)' }}>数据管理</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px', fontSize: '0.9rem' }} onClick={exportData}>📤 备份</button>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px', fontSize: '0.9rem' }} onClick={() => fileInputRef.current?.click()}>📥 导入</button>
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
          <div className="glass-modal" style={{ width: '95%', maxWidth: '500px', maxHeight: '80vh', borderRadius: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>📖 全局流水</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '12px 20px 0' }}>
              <input 
                type="text" 
                placeholder="🔍 搜索流水记录..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', fontSize: '0.85rem' }}
              />
            </div>
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {filteredTxs.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>没有找到匹配的流水</p> : 
                filteredTxs.map(tx => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: '0.95rem' }}>{tx.type === 'goal' ? '🎯 ' : '🛒 '}{tx.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1rem', color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      )}

      {/* ================= 新建目标/预算弹窗 ================= */}
      {isAddGoalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 20px 0', fontSize: '1.2rem' }}>✨ 新建存钱目标</h2>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="目标名称 (如: 换新电脑)" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="目标金额" value={goalForm.target} onChange={e => setGoalForm({ ...goalForm, target: e.target.value })} />
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <select value={goalForm.cycle} onChange={e => setGoalForm({ ...goalForm, cycle: e.target.value as any })} style={{ flex: 1 }}>
                <option value="monthly">每月计划存</option>
                <option value="weekly">每周计划存</option>
                <option value="daily">每日计划存</option>
              </select>
              <input type="number" placeholder="金额" value={goalForm.amount} onChange={e => setGoalForm({ ...goalForm, amount: e.target.value })} style={{ flex: 1 }} />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddGoalOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={handleAddGoal}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {isAddBudgetOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 20px 0', fontSize: '1.2rem' }}>✨ 新建日常预算</h2>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="分类名称 (如: 买菜、交通)" value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '20px' }} type="number" placeholder="总预算限额 (如: 600)" value={budgetForm.limit} onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBudgetOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={handleAddBudget}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {actionModal?.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '320px', padding: '24px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 20px 0', fontSize: '1.1rem' }}>
              {actionModal.type === 'goal' 
                ? (actionModal.mode === 'add' ? '💰 存入金额' : '💸 扣减金额')
                : (actionModal.mode === 'add' ? '🛒 记一笔花销' : '↩️ 退款/回退')}
            </h2>
            
            <input 
              style={{ width: '100%', marginBottom: '12px', fontSize: '1.2rem', textAlign: 'center' }} 
              type="number" placeholder="金额 0.00" value={actionAmount} 
              onChange={e => setActionAmount(e.target.value)} autoFocus 
            />
            
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '6px' }}>日期（补记/改日期）</label>
              <input 
                type="date"
                value={actionDate}
                onChange={e => setActionDate(e.target.value)}
                style={{ width: '100%', padding: '10px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setActionModal(null)}>取消</button>
              <button 
                className="btn-primary" 
                style={{ 
                  flex: 1, padding: '12px', 
                  background: (actionModal.mode === 'add') 
                    ? 'linear-gradient(135deg, #10b981, #059669)' 
                    : 'linear-gradient(135deg, #ef4444, #b91c1c)' 
                }} 
                onClick={executeTransaction}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
