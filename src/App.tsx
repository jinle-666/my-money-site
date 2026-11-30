import { useState, useEffect, useRef } from 'react';

// ================= 类型定义 =================
interface Goal { id: string; name: string; targetAmount: number; savedAmount: number; saveCycle: 'daily' | 'weekly' | 'monthly'; saveAmount: number; createdAt: number; }
interface Budget { id: string; category: string; limit: number; spent: number; createdAt: number; }
interface FixedBill { id: string; name: string; amount: number; dueDay: number; lastPaidMonth: string; }
interface Transaction { id: string; type: 'goal' | 'budget'; refId: string; name: string; amount: number; date: number; }
type ThemeColor = 'purple' | 'blue' | 'green';

interface AppSettings {
  currency: '¥' | '$' | '€'; hideAmounts: boolean; animations: boolean; confirmDelete: boolean;
  themeColor: ThemeColor; budgetResetDay: number;
}
interface UserStats { streak: number; lastActiveDate: string; unlockedAchievements: string[]; }

// ================= 炫酷撒花 =================
const fireConfetti = (isSuper = false) => {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const particles: any[] = [];
  const colors = isSuper ? ['#0ea5e9', '#8b5cf6', '#facc15', '#10b981'] : ['#38bdf8', '#818cf8'];
  for (let i = 0; i < (isSuper ? 200 : 50); i++) {
    particles.push({ x: canvas.width / 2, y: canvas.height / 2, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 - 5, size: Math.random() * 8 + 4, color: colors[Math.floor(Math.random() * colors.length)], life: 1, rot: Math.random() * 360, rotSpd: (Math.random() - 0.5) * 10 });
  }
  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life -= 0.015; p.rot += p.rotSpd;
      if (p.life > 0) {
        active = true; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); ctx.restore();
      }
    });
    if (active) requestAnimationFrame(animate); else canvas.remove();
  };
  animate();
};

// ================= 全局 CSS (纯净天蓝天空主题) =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root {
      color-scheme: light !important;
      
      /* 基础底色：极其清爽的天蓝色 */
      --bg-base: #e0f2fe; 
      
      /* 毛玻璃卡片，带有冰蓝色调 */
      --card-bg: rgba(255, 255, 255, 0.5); 
      --card-border: rgba(255, 255, 255, 0.8); 
      
      /* 字体：深邃的海军蓝，代替纯黑 */
      --text-main: #0f172a; 
      --text-muted: #475569; 
      
      --success: #059669; 
      --danger: #e11d48; 
      --glass-blur: blur(24px); 
      --radius-lg: 20px;
      --radius-md: 12px;
      
      /* 默认天蓝主题 */
      --primary: #0ea5e9;
      --grad: linear-gradient(135deg, #0ea5e9, #38bdf8); 
      
      /* 背景流动云彩（天蓝、淡紫、青色） */
      --mesh-1: rgba(56, 189, 248, 0.6); 
      --mesh-2: rgba(167, 139, 250, 0.4); 
      --mesh-3: rgba(45, 212, 191, 0.5); 
    }
    
    /* 如果想切换其他主题（保留赛博蓝和翡翠绿选项，但主基调依然是浅色天空） */
    [data-theme="blue"] { 
      --bg-base: #e0f2fe;
      --primary: #2563eb; 
      --grad: linear-gradient(135deg, #2563eb, #06b6d4); 
      --mesh-1: rgba(96, 165, 250, 0.6); 
      --mesh-2: rgba(45, 212, 191, 0.4); 
      --mesh-3: rgba(192, 132, 252, 0.4); 
    }
    
    [data-theme="green"] { 
      --bg-base: #ecfdf5;
      --primary: #059669; 
      --grad: linear-gradient(135deg, #059669, #14b8a6); 
      --mesh-1: rgba(52, 211, 153, 0.5); 
      --mesh-2: rgba(250, 204, 21, 0.3); 
      --mesh-3: rgba(56, 189, 248, 0.4); 
    }

    html, body { 
      margin: 0; padding: 0;
      background-color: var(--bg-base) !important; 
      color: var(--text-main); 
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; 
      -webkit-font-smoothing: antialiased; 
      min-height: 100vh; overflow-x: hidden; 
      transition: background-color 0.5s ease;
    }

    /* 动态天空云彩 */
    body::before {
      content: ''; position: fixed; inset: -20%; z-index: -1;
      background-image: 
        radial-gradient(circle at 20% 20%, var(--mesh-1), transparent 50%),
        radial-gradient(circle at 80% 60%, var(--mesh-2), transparent 50%),
        radial-gradient(circle at 40% 90%, var(--mesh-3), transparent 50%);
      filter: blur(80px); 
      animation: skyMove 20s ease-in-out infinite alternate; 
      pointer-events: none;
    }

    @keyframes skyMove { 
      0% { transform: scale(1) rotate(0deg); } 
      100% { transform: scale(1.1) rotate(8deg); } 
    }

    * { box-sizing: border-box; }
    
    .glass-card { 
      background: var(--card-bg); 
      backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); 
      border: 1px solid var(--card-border); 
      border-radius: var(--radius-lg); 
      box-shadow: 0 8px 32px rgba(14, 165, 233, 0.08), 0 1px 2px rgba(0,0,0,0.02); 
      transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); 
    }
    .glass-card:hover { 
      transform: translateY(-4px); 
      background: rgba(255, 255, 255, 0.7);
      box-shadow: 0 16px 40px rgba(14, 165, 233, 0.15); 
    }
    
    .glass-modal { 
      background: rgba(255, 255, 255, 0.85); 
      backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); 
      border: 1px solid rgba(255, 255, 255, 0.9); 
      box-shadow: 0 24px 64px -12px rgba(14, 165, 233, 0.2); 
    }

    .btn-primary { 
      background: var(--grad); color: white; border: none; border-radius: var(--radius-md); 
      font-weight: 600; cursor: pointer; transition: all 0.2s; 
      box-shadow: 0 4px 12px rgba(14, 165, 233, 0.3); 
    }
    .btn-primary:active { transform: scale(0.96); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
    
    .btn-glass { 
      background: rgba(255, 255, 255, 0.6); color: var(--text-main); 
      border: 1px solid rgba(255, 255, 255, 0.8); border-radius: var(--radius-md); 
      font-weight: 600; cursor: pointer; transition: background 0.2s; 
      backdrop-filter: blur(10px); box-shadow: 0 2px 8px rgba(0,0,0,0.02);
    }
    .btn-glass:hover { background: rgba(255, 255, 255, 0.9); }
    
    input, select { 
      background: rgba(255, 255, 255, 0.7) !important; border: 1px solid rgba(255, 255, 255, 0.9) !important; 
      color: var(--text-main) !important; border-radius: var(--radius-md); 
      padding: 12px 16px; font-size: 0.95rem; outline: none; font-family: inherit; 
      box-shadow: inset 0 1px 2px rgba(0,0,0,0.02);
    }
    input:focus, select:focus { 
      border-color: var(--primary) !important; 
      background: white !important;
      box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2) !important; 
    }
    input::placeholder { color: #94a3b8; }

    .segmented-control {
      display: flex; background: rgba(255, 255, 255, 0.4); 
      padding: 4px; border-radius: 14px; position: relative; 
      border: 1px solid rgba(255, 255, 255, 0.6);
    }
    .segmented-btn {
      flex: 1; padding: 10px 0; text-align: center; font-size: 0.9rem; font-weight: 600; color: var(--text-muted);
      cursor: pointer; border-radius: 10px; transition: all 0.3s; z-index: 1; border: none; background: transparent;
    }
    .segmented-btn.active { 
      color: var(--text-main); background: white; 
      box-shadow: 0 2px 8px rgba(0,0,0,0.05); 
    }

    .grid-container { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
    
    .fab-btn { 
      position: fixed; bottom: 24px; right: 24px; width: 50px; height: 50px; border-radius: 25px; 
      background: var(--grad); color: white; font-size: 1.2rem; 
      display: flex; align-items: center; justify-content: center; 
      box-shadow: 0 8px 24px rgba(14, 165, 233, 0.4); border: none; cursor: pointer; z-index: 900; transition: transform 0.2s; 
    }
    .fab-btn:active { transform: scale(0.9); }

    ::-webkit-scrollbar { width: 4px; height: 4px; } 
    ::-webkit-scrollbar-thumb { background: rgba(14, 165, 233, 0.2); border-radius: 10px; }
    
    @media (max-width: 600px) {
      .header-container { flex-direction: column; align-items: flex-start !important; gap: 16px; }
      .grid-container { grid-template-columns: 1fr !important; }
    }
  `;
  document.head.appendChild(style);
};

const CircularProgress = ({ progress, size = 60, strokeWidth = 6, isDanger = false }: any) => {
  const radius = (size - strokeWidth) / 2; 
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs>
        <linearGradient id={isDanger ? "gradD" : "gradN"} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isDanger ? "#e11d48" : "var(--primary)"} />
          <stop offset="100%" stopColor={isDanger ? "#be123c" : "#38bdf8"} />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(14, 165, 233, 0.1)" strokeWidth={strokeWidth} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={radius} stroke={`url(#${isDanger ? 'gradD' : 'gradN'})`} strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
    </svg>
  );
};

const getEstimatedDate = (target: number, saved: number, amount: number, cycle: 'daily' | 'weekly' | 'monthly') => {
  if (saved >= target) return "已完成 ✨"; if (!amount || amount <= 0) return "未设计划";
  const remaining = target - saved; const d = new Date();
  if (cycle === 'monthly') { d.setMonth(d.getMonth() + Math.ceil(remaining / amount)); return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月`; }
  if (cycle === 'weekly') d.setDate(d.getDate() + Math.ceil(remaining / amount) * 7);
  else d.setDate(d.getDate() + Math.ceil(remaining / amount));
  return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};

// ================= 主应用 =================
export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [bills, setBills] = useState<FixedBill[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<UserStats>({ streak: 0, lastActiveDate: '', unlockedAchievements: [] });
  const [settings, setSettings] = useState<AppSettings>({ currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'blue', budgetResetDay: 1 });

  const [activeTab, setActiveTab] = useState<'goals' | 'budgets' | 'stats'>('goals');
  const [showSettings, setShowSettings] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdSelectedIndex, setCmdSelectedIndex] = useState(0);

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
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'blue', budgetResetDay: 1 });
    load('ios_finance_stats', setStats, { streak: 0, lastActiveDate: '', unlockedAchievements: [] });

    const today = new Date().toISOString().split('T')[0];
    let currentStats = stats;
    if (stats.lastActiveDate !== today) {
      const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
      const isConsecutive = stats.lastActiveDate === yesterday.toISOString().split('T')[0];
      currentStats = { ...stats, streak: isConsecutive ? stats.streak + 1 : 1, lastActiveDate: today };
      setStats(currentStats); localStorage.setItem('ios_finance_stats', JSON.stringify(currentStats));
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.themeColor);
    localStorage.setItem('ios_finance_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setIsCmdOpen(true); setCmdQuery(''); setCmdSelectedIndex(0); }
      if (e.key === 'Escape') setIsCmdOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const saveGoals = (n: Goal[]) => { setGoals(n); localStorage.setItem('ios_finance_goals', JSON.stringify(n)); };
  const saveBudgets = (n: Budget[]) => { setBudgets(n); localStorage.setItem('ios_finance_budgets', JSON.stringify(n)); };
  const saveBills = (n: FixedBill[]) => { setBills(n); localStorage.setItem('ios_finance_bills', JSON.stringify(n)); };
  const saveTx = (n: Transaction[]) => { setTransactions(n); localStorage.setItem('ios_finance_tx', JSON.stringify(n)); };
  const saveStats = (n: UserStats) => { setStats(n); localStorage.setItem('ios_finance_stats', JSON.stringify(n)); };

  const checkAchievements = (newSavedTotal: number, completedGoals: number) => {
    const newUnlocked = [...stats.unlockedAchievements];
    if (stats.streak >= 3 && !newUnlocked.includes('streak_3')) newUnlocked.push('streak_3');
    if (stats.streak >= 7 && !newUnlocked.includes('streak_7')) newUnlocked.push('streak_7');
    if (newSavedTotal >= 10000 && !newUnlocked.includes('save_10k')) newUnlocked.push('save_10k');
    if (completedGoals >= 1 && !newUnlocked.includes('goal_1')) newUnlocked.push('goal_1');
    if (newUnlocked.length > stats.unlockedAchievements.length) {
      saveStats({ ...stats, unlockedAchievements: newUnlocked });
      fireConfetti(true);
      setTimeout(() => alert('🎉 恭喜解锁新成就！'), 500);
    }
  };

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
          fireConfetti(newSaved >= goal.targetAmount && goal.savedAmount < goal.targetAmount);
          checkAchievements(goals.reduce((s, g) => s + g.savedAmount, 0), goals.filter(g => g.savedAmount >= g.targetAmount).length);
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
    saveTx([{ id: Date.now().toString(), type: 'budget', refId: bill.id, name: `[订阅] ${bill.name}`, amount: -bill.amount, date: Date.now() }, ...transactions]);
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
    const data = { goals, budgets, bills, transactions, settings, stats };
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
        if (parsed.settings) saveSettings(parsed.settings);
        if (parsed.stats) saveStats(parsed.stats);
        alert('数据导入成功！');
      } catch (err) { alert('导入失败，文件格式错误。'); }
    };
    reader.readAsText(file);
  };

  const commands = [
    { id: 'goals', label: '切换到存钱目标', icon: '🎯', action: () => setActiveTab('goals') },
    { id: 'budgets', label: '切换到预算与账单', icon: '🛒', action: () => setActiveTab('budgets') },
    { id: 'stats', label: '切换到数据统计', icon: '📊', action: () => setActiveTab('stats') },
    { id: 'theme-sky', label: '主题：天空之境', icon: '☁️', action: () => saveSettings({ ...settings, themeColor: 'blue' }) },
  ];
  const filteredCommands = commands.filter(c => c.label.includes(cmdQuery));
  const executeCommand = (cmd: any) => { cmd.action(); setIsCmdOpen(false); };
  const handleCmdKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCmdSelectedIndex(prev => (prev + 1) % filteredCommands.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length); }
    else if (e.key === 'Enter' && filteredCommands.length > 0) { executeCommand(filteredCommands[cmdSelectedIndex]); }
  };

  const generateHeatmap = () => {
    const data = [];
    const today = new Date();
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const amount = transactions.filter(t => new Date(t.date).toISOString().split('T')[0] === dateStr).reduce((sum, t) => sum + Math.abs(t.amount), 0);
      data.push({ date: dateStr, amount });
    }
    return data;
  };
  const heatmapData = generateHeatmap();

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

  const activeGoal = goals.find(g => g.id === activeGoalId);
  const filteredTxs = transactions.filter(tx => tx.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const totalSaved = goals.reduce((s, g) => s + g.savedAmount, 0);
  const totalBudgetLeft = budgets.reduce((s, b) => s + (b.limit - b.spent), 0);

  return (
    <div style={{ minHeight: '100vh', padding: '30px 20px', maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      <header className="header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px', color: 'var(--text-main)' }}>财务中心</h1>
          <p style={{ color: 'var(--text-muted)', margin: '4px 0 0 0', fontSize: '0.9rem', fontWeight: 600 }}>连续记账 {stats.streak} 天</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-glass" style={{ padding: '8px 12px', fontSize: '0.9rem' }} onClick={() => { setShowLedger(true); setSearchQuery(''); }}>📖 流水</button>
          <button className="btn-glass" style={{ padding: '8px 10px', fontSize: '0.9rem' }} onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600 }}>我的总存款</p>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)' }}>{formatMoney(totalSaved)}</h2>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600 }}>本月预算剩余</p>
          <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{formatMoney(totalBudgetLeft)}</h2>
        </div>
        <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600 }}>成就进度</p>
            <h2 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>{stats.unlockedAchievements.length} <span style={{fontSize:'0.9rem', color:'var(--text-muted)', fontWeight: 600}}>/ 4</span></h2>
          </div>
          <CircularProgress progress={(stats.unlockedAchievements.length / 4) * 100} size={44} />
        </div>
      </div>

      <div className="segmented-control">
        <button className={`segmented-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>存钱目标</button>
        <button className={`segmented-btn ${activeTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveTab('budgets')}>预算与账单</button>
        <button className={`segmented-btn ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>数据统计</button>
      </div>

      {activeTab === 'goals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn-primary" style={{ padding: '10px 18px', fontSize: '0.9rem' }} onClick={() => setIsAddGoalOpen(true)}>+ 新建目标</button>
          </div>
          <div className="grid-container">
            {goals.map(goal => {
              const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
              return (
                <div key={goal.id} className="glass-card" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => { setActiveGoalId(goal.id); setEditForm({ target: goal.targetAmount.toString(), cycle: goal.saveCycle, amount: goal.saveAmount.toString() }); }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>{goal.name}</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>📅 {getEstimatedDate(goal.targetAmount, goal.savedAmount, goal.saveAmount, goal.saveCycle)}</p>
                    </div>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CircularProgress progress={progress} size={48} strokeWidth={5} />
                      <span style={{ position: 'absolute', fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-main)' }}>{progress.toFixed(0)}%</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px', fontWeight: 600 }}>已存</p>
                      <p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)' }}>{formatMoney(goal.savedAmount)}</p>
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

      {activeTab === 'budgets' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '1rem', margin: 0, color: 'var(--text-muted)', fontWeight: 700 }}>固定账单/订阅</h2>
              <button className="btn-glass" style={{ padding: '4px 12px', fontSize: '0.8rem' }} onClick={() => setIsAddBillOpen(true)}>+ 添加</button>
            </div>
            <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}>
              {bills.map(bill => {
                const currentMonth = `${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
                const isPaid = bill.lastPaidMonth === currentMonth;
                const isDue = new Date().getDate() >= bill.dueDay && !isPaid;
                return (
                  <div key={bill.id} className="glass-card" style={{ padding: '16px', minWidth: '220px', opacity: isPaid ? 0.6 : 1 }}>
                    <h4 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>{bill.name}</h4>
                    <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>每月 {bill.dueDay} 号 · {formatMoney(bill.amount)}</p>
                    <button className="btn-primary" disabled={isPaid} style={{ width: '100%', padding: '8px', fontSize: '0.85rem', background: isPaid ? 'rgba(200,200,200,0.5)' : (isDue ? 'var(--danger)' : 'var(--grad)'), color: isPaid ? '#94a3b8' : 'white' }} onClick={() => handlePayBill(bill)}>
                      {isPaid ? '本月已付' : (isDue ? '待缴费 (点击支付)' : '提前支付')}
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
                const p = (b.spent / b.limit) * 100; const over = b.spent > b.limit;
                return (
                  <div key={b.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>{b.category}</h3>
                        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: over ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 600 }}>剩余 {formatMoney(b.limit - b.spent)}</p>
                      </div>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <CircularProgress progress={p} size={44} strokeWidth={5} isDanger={over} />
                        <span style={{ position: 'absolute', fontSize: '0.7rem', fontWeight: 800, color: over ? 'var(--danger)' : 'var(--text-main)' }}>{p.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-primary" style={{ flex: 1, padding: '10px', fontSize: '0.9rem' }} onClick={() => { setActionModal({ isOpen: true, type: 'budget', mode: 'add', id: b.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>记一笔花销</button>
                      <button className="btn-glass" style={{ padding: '10px 14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'budget', mode: 'subtract', id: b.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>↩️</button>
                      <button className="btn-glass" style={{ padding: '10px 14px', color: 'var(--danger)' }} onClick={() => handleDeleteBudget(b.id)}>✕</button>
                    </div>
                  </div>
                );
              })}
              {budgets.length === 0 && <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>暂无日常预算</div>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'stats' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="glass-card" style={{ padding: '20px', overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 700 }}>近一年资金活跃度</h3>
            <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 10px)', gridAutoFlow: 'column', gap: '4px', width: 'max-content' }}>
              {heatmapData.map((d, i) => {
                let bg = 'rgba(14, 165, 233, 0.05)';
                if (d.amount > 0 && d.amount <= 100) bg = 'rgba(14, 165, 233, 0.3)';
                else if (d.amount > 100 && d.amount <= 500) bg = 'rgba(14, 165, 233, 0.6)';
                else if (d.amount > 500) bg = 'var(--primary)';
                return <div key={i} title={`${d.date}: ${d.amount}元`} style={{ width: '10px', height: '10px', borderRadius: '2px', background: bg }} />;
              })}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 700 }}>近 6 个月收支趋势</h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '120px', paddingBottom: '16px', borderBottom: '1px solid rgba(14, 165, 233, 0.15)' }}>
              {chartData.map((d, i) => {
                const hInc = (d.income / maxChartValue) * 100; const hExp = (d.expense / maxChartValue) * 100;
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '80px' }}>
                      <div style={{ width: '8px', height: `${hInc}%`, background: 'var(--primary)', borderRadius: '3px 3px 0 0' }} title={`存入: ${d.income}`} />
                      <div style={{ width: '8px', height: `${hExp}%`, background: 'var(--danger)', borderRadius: '3px 3px 0 0' }} title={`花销: ${d.expense}`} />
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{d.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 700 }}>🏆 成就殿堂</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '12px' }}>
              {[
                { id: 'streak_3', name: '初露锋芒', icon: '🔥' },
                { id: 'streak_7', name: '坚持到底', icon: '⚡' },
                { id: 'save_10k', name: '万元户', icon: '💰' },
                { id: 'goal_1', name: '说到做到', icon: '🎯' },
              ].map(ach => {
                const unlocked = stats.unlockedAchievements.includes(ach.id);
                return (
                  <div key={ach.id} style={{ padding: '16px 12px', background: unlocked ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255,255,255,0.4)', borderRadius: '12px', border: unlocked ? '1px solid rgba(14, 165, 233, 0.3)' : '1px solid transparent', textAlign: 'center', opacity: unlocked ? 1 : 0.5 }}>
                    <div style={{ fontSize: '1.8rem', marginBottom: '8px', filter: unlocked ? 'none' : 'grayscale(100%)' }}>{ach.icon}</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: unlocked ? 'var(--primary)' : 'var(--text-muted)' }}>{ach.name}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗区 ================= */}
      <button className="fab-btn" onClick={() => { setIsCmdOpen(true); setCmdQuery(''); setCmdSelectedIndex(0); }}>✨</button>

      {isCmdOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 9999 }} onClick={() => setIsCmdOpen(false)}>
          <div style={{ width: '100%', maxWidth: '500px', background: 'rgba(255, 255, 255, 0.95)', borderTopLeftRadius: '24px', borderTopRightRadius: '24px', border: '1px solid rgba(255,255,255,0.9)', display: 'flex', flexDirection: 'column', maxHeight: '60vh', boxShadow: '0 -10px 40px rgba(14, 165, 233, 0.2)' }} onClick={e => e.stopPropagation()}>
            <input style={{ width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid rgba(0,0,0,0.05)', padding: '20px', fontSize: '1rem', borderRadius: 0 }} placeholder="搜索指令..." value={cmdQuery} onChange={e => setCmdQuery(e.target.value)} autoFocus />
            <div style={{ overflowY: 'auto', padding: '10px' }}>
              {filteredCommands.map((cmd, idx) => (
                <div key={cmd.id} style={{ padding: '12px 16px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', color: idx === cmdSelectedIndex ? 'var(--text-main)' : 'var(--text-muted)', background: idx === cmdSelectedIndex ? 'rgba(0,0,0,0.04)' : 'transparent', fontWeight: 600 }} onClick={() => executeCommand(cmd)}>
                  <span>{cmd.icon}</span> <span>{cmd.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeGoal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg-base)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '20px', borderBottom: '1px solid rgba(14, 165, 233, 0.15)', display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={() => setActiveGoalId(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1rem', cursor: 'pointer', fontWeight: 600 }}>← 返回</button>
            <button onClick={() => handleDeleteGoal(activeGoal.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>删除目标</button>
          </div>
          <div style={{ padding: '30px 20px', textAlign: 'center', flex: 1, overflowY: 'auto' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '8px', fontWeight: 800, color: 'var(--text-main)' }}>{activeGoal.name}</h2>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '24px' }}>{formatMoney(activeGoal.savedAmount)} <span style={{fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 500}}>/ {formatMoney(activeGoal.targetAmount)}</span></div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '30px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'goal', mode: 'add', id: activeGoal.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>存入一笔</button>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'goal', mode: 'subtract', id: activeGoal.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>扣减金额</button>
            </div>
            <div className="glass-card" style={{ padding: '20px', textAlign: 'left' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '1rem', fontWeight: 700 }}>配置修改</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block', fontWeight: 600 }}>目标金额</label><input type="number" value={editForm.target} onChange={e => setEditForm({ ...editForm, target: e.target.value })} style={{ width: '100%' }} /></div>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block', fontWeight: 600 }}>存款周期</label><select value={editForm.cycle} onChange={e => setEditForm({ ...editForm, cycle: e.target.value as any })} style={{ width: '100%' }}><option value="monthly">每月</option><option value="weekly">每周</option><option value="daily">每日</option></select></div>
                <div style={{ gridColumn: '1 / -1' }}><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', display: 'block', fontWeight: 600 }}>周期存款金额</label><input type="number" value={editForm.amount} onChange={e => setEditForm({ ...editForm, amount: e.target.value })} style={{ width: '100%' }} /></div>
              </div>
              <button className="btn-primary" style={{ width: '100%', padding: '10px' }} onClick={handleUpdateGoalConfig}>保存修改</button>
            </div>
          </div>
        </div>
      )}

      {actionModal?.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '320px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px', textAlign: 'center', fontSize: '1.1rem', fontWeight: 700 }}>{actionModal.type === 'goal' ? (actionModal.mode === 'add' ? '💰 存入金额' : '💸 扣减金额') : (actionModal.mode === 'add' ? '🛒 记一笔花销' : '↩️ 退款')}</h3>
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
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 700 }}>新建存钱目标</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="名称" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="总目标金额" value={goalForm.target} onChange={e => setGoalForm({ ...goalForm, target: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <select value={goalForm.cycle} onChange={e => setGoalForm({ ...goalForm, cycle: e.target.value as any })} style={{ flex: 1 }}><option value="monthly">每月存</option><option value="weekly">每周存</option><option value="daily">每日存</option></select>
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
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 700 }}>新建日常预算</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="分类 (如: 餐饮)" value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '20px' }} type="number" placeholder="总限额" value={budgetForm.limit} onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBudgetOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(budgetForm.category && budgetForm.limit) saveBudgets([...budgets, { id: Date.now().toString(), category: budgetForm.category, limit: Number(budgetForm.limit), spent: 0, createdAt: Date.now() }]); setBudgetForm({ category: '', limit: '' }); setIsAddBudgetOpen(false); }}>创建</button>
            </div>
          </div>
        </div>
      )}

      {isAddBillOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 700 }}>添加固定账单</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="名称 (如: 房租)" value={billForm.name} onChange={e => setBillForm({ ...billForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="金额" value={billForm.amount} onChange={e => setBillForm({ ...billForm, amount: e.target.value })} />
            <select style={{ width: '100%', marginBottom: '20px' }} value={billForm.dueDay} onChange={e => setBillForm({ ...billForm, dueDay: e.target.value })}>
              {[...Array(28)].map((_, i) => <option key={i+1} value={i+1}>每月 {i+1} 号交费</option>)}
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBillOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(billForm.name && billForm.amount) saveBills([...bills, { id: Date.now().toString(), name: billForm.name, amount: Number(billForm.amount), dueDay: Number(billForm.dueDay), lastPaidMonth: '' }]); setBillForm({ name: '', amount: '', dueDay: '1' }); setIsAddBillOpen(false); }}>创建</button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '100%', maxWidth: '360px', height: '100%', padding: '24px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>⚙️ 设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h3 style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--text-muted)', fontWeight: 700 }}>色彩主题</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[{ id: 'blue', name: '天空之境' }, { id: 'purple', name: '极光紫' }, { id: 'green', name: '翡翠绿' }].map(t => (
                    <button key={t.id} onClick={() => saveSettings({ ...settings, themeColor: t.id as any })} style={{ flex: 1, padding: '10px 4px', borderRadius: '10px', cursor: 'pointer', border: settings.themeColor === t.id ? '2px solid var(--primary)' : '1px solid rgba(0,0,0,0.06)', background: settings.themeColor === t.id ? 'white' : 'transparent', color: 'var(--text-main)', fontSize: '0.8rem', fontWeight: 600 }}>{t.name}</button>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--text-muted)', fontWeight: 700 }}>偏好设置</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(14, 165, 233, 0.15)' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>隐藏金额 (隐私)</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => saveSettings({ ...settings, hideAmounts: e.target.checked })} style={{ width: '18px', height: '18px' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>删除前确认</span>
                  <input type="checkbox" checked={settings.confirmDelete} onChange={e => saveSettings({ ...settings, confirmDelete: e.target.checked })} style={{ width: '18px', height: '18px' }} />
                </div>
              </div>

              <div style={{ marginTop: '10px', paddingTop: '20px', borderTop: '1px solid rgba(14, 165, 233, 0.15)' }}>
                <h3 style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--danger)', fontWeight: 700 }}>数据管理</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }} onClick={exportData}>📤 备份</button>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px', fontSize: '0.85rem' }} onClick={() => fileInputRef.current?.click()}>📥 导入</button>
                </div>
                <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {showLedger && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(14, 165, 233, 0.2)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '95%', maxWidth: '460px', maxHeight: '80vh', borderRadius: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(14, 165, 233, 0.15)', display: 'flex', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>📖 全局流水</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '12px 20px 0' }}>
              <input type="text" placeholder="🔍 搜索流水..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '10px', fontSize: '0.85rem' }} />
            </div>
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {filteredTxs.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>暂无记录</p> : filteredTxs.map(tx => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(14, 165, 233, 0.1)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{tx.type === 'goal' ? '🎯 ' : '🛒 '}{tx.name}</div>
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
