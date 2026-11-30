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
  const colors = isSuper ? ['#f43f5e', '#8b5cf6', '#facc15', '#10b981'] : ['#6366f1', '#ec4899'];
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

// ================= 全局 CSS (前沿极光背景) =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root { 
      --bg: #0a0a0f; 
      --card-bg: rgba(22, 22, 30, 0.65); 
      --card-border: rgba(255, 255, 255, 0.1); 
      --text-main: #fff; 
      --text-muted: #a1a1aa; 
      --success: #10b981; 
      --danger: #ef4444; 
      --glass-blur: blur(24px); 
      --radius-lg: 24px;
      --primary: #6366f1;
      
      /* 极光默认色（紫） */
      --glow-1: rgba(99, 102, 241, 0.6); 
      --glow-2: rgba(236, 72, 153, 0.5);
      --glow-3: rgba(59, 130, 246, 0.4);
      --grad: linear-gradient(135deg, #6366f1, #ec4899); 
    }
    
    [data-theme="blue"] { 
      --bg: #050b14; 
      --primary: #3b82f6; 
      --glow-1: rgba(59, 130, 246, 0.6); 
      --glow-2: rgba(6, 182, 212, 0.5); 
      --glow-3: rgba(139, 92, 246, 0.3); 
      --grad: linear-gradient(135deg, #3b82f6, #06b6d4); 
    }
    
    [data-theme="purple"] { 
      --bg: #0b0614; 
      --primary: #6366f1; 
      --glow-1: rgba(139, 92, 246, 0.6); 
      --glow-2: rgba(236, 72, 153, 0.5); 
      --glow-3: rgba(99, 102, 241, 0.4); 
      --grad: linear-gradient(135deg, #6366f1, #ec4899); 
    }
    
    [data-theme="green"] { 
      --bg: #050f0c; 
      --primary: #10b981; 
      --glow-1: rgba(16, 185, 129, 0.6); 
      --glow-2: rgba(20, 184, 166, 0.5); 
      --glow-3: rgba(59, 130, 246, 0.3); 
      --grad: linear-gradient(135deg, #10b981, #14b8a6); 
    }

    body { 
      margin: 0; background-color: var(--bg); color: var(--text-main); 
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; 
      -webkit-font-smoothing: antialiased; min-height: 100vh; overflow-x: hidden; 
    }

    /* 动态极光背景 */
    body::before {
      content: '';
      position: fixed;
      inset: -20%;
      z-index: -1;
      background-image: 
        radial-gradient(circle at 20% 30%, var(--glow-1), transparent 45%),
        radial-gradient(circle at 80% 70%, var(--glow-2), transparent 45%),
        radial-gradient(circle at 50% 90%, var(--glow-3), transparent 50%);
      filter: blur(90px);
      animation: auroraMove 15s ease-in-out infinite alternate;
      pointer-events: none;
    }

    @keyframes auroraMove {
      0% { transform: rotate(0deg) scale(1); }
      50% { transform: rotate(10deg) scale(1.1); }
      100% { transform: rotate(-5deg) scale(1.05); }
    }

    * { box-sizing: border-box; }
    .glass-card { background: var(--card-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); border: 1px solid var(--card-border); border-radius: var(--radius-lg); box-shadow: 0 8px 32px 0 rgba(0,0,0,0.3); transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); }
    .glass-card:hover { background: rgba(45, 45, 55, 0.85); transform: translateY(-4px); }
    .glass-modal { background: rgba(25, 25, 30, 0.85); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); border: 1px solid rgba(255,255,255,0.1); }
    .btn-primary { background: var(--grad); color: white; border: none; border-radius: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-glass { background: rgba(255, 255, 255, 0.1); color: white; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; font-weight: 500; cursor: pointer; transition: background 0.2s; }
    input, select { background: rgba(0, 0, 0, 0.3) !important; border: 1px solid rgba(255, 255, 255, 0.1) !important; color: white !important; border-radius: 12px; padding: 12px 14px; font-size: 1rem; outline: none; font-family: inherit; }
    ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
    .tab-btn { padding: 8px 16px; border-radius: 12px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: var(--text-muted); transition: all 0.2s; font-size: 0.95rem; white-space: nowrap; }
    .tab-btn.active { background: rgba(255,255,255,0.15); color: white; }
    
    /* 极客控制台 */
    .cmd-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); backdrop-filter: blur(10px); display: flex; z-index: 9999; }
    .cmd-box { width: 100%; max-width: 500px; background: rgba(25, 25, 30, 0.95); border: 1px solid rgba(255,255,255,0.15); display: flex; flex-direction: column; }
    @media (min-width: 601px) {
      .cmd-overlay { align-items: flex-start; justify-content: center; padding-top: 15vh; }
      .cmd-box { border-radius: 20px; box-shadow: 0 30px 60px rgba(0,0,0,0.6); overflow: hidden; max-height: 60vh; }
    }
    @media (max-width: 600px) {
      .cmd-overlay { align-items: flex-end; }
      .cmd-box { border-radius: 24px 24px 0 0; border-bottom: none; max-height: 80vh; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    }
    .cmd-input { width: 100%; background: transparent !important; border: none !important; border-bottom: 1px solid rgba(255,255,255,0.1) !important; padding: 20px; font-size: 1.1rem; border-radius: 0 !important; }
    .cmd-results { flex: 1; overflow-y: auto; padding: 10px; }
    .cmd-item { padding: 14px 16px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 12px; color: var(--text-muted); font-size: 1rem; }
    .cmd-item:hover, .cmd-item.selected { background: rgba(255,255,255,0.1); color: white; }

    /* 手机悬浮按钮 */
    .fab-btn { position: fixed; bottom: 30px; right: 30px; width: 56px; height: 56px; border-radius: 28px; background: var(--grad); color: white; font-size: 1.5rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 25px rgba(0,0,0,0.5); border: none; cursor: pointer; z-index: 900; transition: transform 0.2s; }
    .fab-btn:active { transform: scale(0.9); }

    /* 移动端适配 */
    @media (max-width: 600px) {
      .header-container { flex-direction: column; align-items: flex-start !important; gap: 16px; }
      .header-actions { width: 100%; justify-content: space-between; }
      .tab-container { width: 100%; overflow-x: auto; }
      .grid-container { grid-template-columns: 1fr !important; }
    }
  `;
  document.head.appendChild(style);
};

const CircularProgress = ({ progress, size = 60, strokeWidth = 6, isDanger = false }: any) => {
  const radius = (size - strokeWidth) / 2; const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs><linearGradient id={isDanger ? "gradD" : "gradN"}><stop offset="0%" stopColor={isDanger ? "#ef4444" : "var(--primary)"} /><stop offset="100%" stopColor={isDanger ? "#b91c1c" : "#ec4899"} /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.1)" strokeWidth={strokeWidth} fill="none" />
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
  const [settings, setSettings] = useState<AppSettings>({ currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'purple', budgetResetDay: 1 });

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
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'purple', budgetResetDay: 1 });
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
    { id: 'budgets', label: '切换到预算与订阅', icon: '🛒', action: () => setActiveTab('budgets') },
    { id: 'stats', label: '切换到数据成就', icon: '📊', action: () => setActiveTab('stats') },
    { id: 'theme-purple', label: '主题：暗夜紫', icon: '🎨', action: () => saveSettings({ ...settings, themeColor: 'purple' }) },
    { id: 'theme-blue', label: '主题：赛博蓝', icon: '🎨', action: () => saveSettings({ ...settings, themeColor: 'blue' }) },
    { id: 'theme-green', label: '主题：翡翠绿', icon: '🎨', action: () => saveSettings({ ...settings, themeColor: 'green' }) },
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
  const activeGoalTxs = transactions.filter(tx => tx.type === 'goal' && tx.refId === activeGoalId);
  const filteredTxs = transactions.filter(tx => tx.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
      
      <button className="fab-btn animate-fade-in" onClick={() => { setIsCmdOpen(true); setCmdQuery(''); setCmdSelectedIndex(0); }}>✨</button>

      {isCmdOpen && (
        <div className="cmd-overlay animate-fade-in" onClick={() => setIsCmdOpen(false)}>
          <div className="cmd-box" onClick={e => e.stopPropagation()}>
            <input className="cmd-input" placeholder="输入指令..." value={cmdQuery} onChange={e => setCmdQuery(e.target.value)} onKeyDown={handleCmdKeyDown} autoFocus />
            <div className="cmd-results">
              {filteredCommands.map((cmd, idx) => (
                <div key={cmd.id} className={`cmd-item ${idx === cmdSelectedIndex ? 'selected' : ''}`} onClick={() => executeCommand(cmd)}>
                  <span>{cmd.icon}</span> <span>{cmd.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <header className="header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: 0, letterSpacing: '-1px' }}>财务中心</h1>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', fontSize: '0.95rem' }}>连续打卡 {stats.streak} 天</p>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-glass" style={{ padding: '8px 14px' }} onClick={() => { setShowLedger(true); setSearchQuery(''); }}>📖 流水</button>
          <button className="btn-glass" style={{ padding: '8px 12px' }} onClick={() => setShowSettings(true)}>⚙️</button>
        </div>
      </header>

      <div className="tab-container" style={{ display: 'flex', gap: '8px', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '16px', marginBottom: '24px', overflowX: 'auto' }}>
        <button className={`tab-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>🎯 存钱目标</button>
        <button className={`tab-btn ${activeTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveTab('budgets')}>🛒 预算与订阅</button>
        <button className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>📊 数据成就</button>
      </div>

      {activeTab === 'goals' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
            <button className="btn-primary" style={{ padding: '10px 18px' }} onClick={() => setIsAddGoalOpen(true)}>+ 新建目标</button>
          </div>
          <div className="grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {goals.map(goal => {
              const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
              return (
                <div key={goal.id} className="glass-card animate-fade-in" style={{ padding: '20px', cursor: 'pointer' }} onClick={() => { setActiveGoalId(goal.id); setEditForm({ target: goal.targetAmount.toString(), cycle: goal.saveCycle, amount: goal.saveAmount.toString() }); }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{goal.name}</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>📅 {getEstimatedDate(goal.targetAmount, goal.savedAmount, goal.saveAmount, goal.saveCycle)}</p>
                    </div>
                    <CircularProgress progress={progress} size={55} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div><p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>已存</p><p style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700 }}>{formatMoney(goal.savedAmount)}</p></div>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>目标: {formatMoney(goal.targetAmount)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'budgets' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1.2rem', margin: 0 }}>固定账单/订阅</h2>
            <button className="btn-glass" style={{ padding: '6px 14px', fontSize: '0.85rem' }} onClick={() => setIsAddBillOpen(true)}>+ 添加</button>
          </div>
          <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '16px', marginBottom: '16px' }}>
            {bills.map(bill => {
              const currentMonth = `${new Date().getFullYear()}-${new Date().getMonth() + 1}`;
              const isPaid = bill.lastPaidMonth === currentMonth;
              const isDue = new Date().getDate() >= bill.dueDay && !isPaid;
              return (
                <div key={bill.id} className="glass-card" style={{ padding: '16px', minWidth: '200px', opacity: isPaid ? 0.6 : 1 }}>
                  <h4 style={{ margin: '0 0 4px', fontSize: '1rem' }}>{bill.name}</h4>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>每月 {bill.dueDay} 号 · {formatMoney(bill.amount)}</p>
                  <button className="btn-primary" disabled={isPaid} style={{ width: '100%', marginTop: '12px', padding: '8px', background: isPaid ? '#333' : (isDue ? 'var(--danger)' : 'var(--grad)') }} onClick={() => handlePayBill(bill)}>
                    {isPaid ? '本月已付' : (isDue ? '待缴费 (点击支付)' : '提前支付')}
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', marginTop: '24px' }}>
            <h2 style={{ fontSize: '1.2rem', margin: 0 }}>日常预算</h2>
            <button className="btn-primary" style={{ padding: '6px 14px', fontSize: '0.85rem' }} onClick={() => setIsAddBudgetOpen(true)}>+ 新建预算</button>
          </div>
          <div className="grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {budgets.map(b => {
              const p = (b.spent / b.limit) * 100; const over = b.spent > b.limit;
              return (
                <div key={b.id} className="glass-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div><h3 style={{ margin: 0, fontSize: '1.1rem' }}>{b.category}</h3><p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: over ? 'var(--danger)' : 'var(--text-muted)' }}>剩余 {formatMoney(b.limit - b.spent)}</p></div>
                    <CircularProgress progress={p} size={50} isDanger={over} />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button className="btn-primary" style={{ flex: 1, padding: '8px', fontSize: '0.9rem' }} onClick={() => { setActionModal({ isOpen: true, type: 'budget', mode: 'add', id: b.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>记一笔</button>
                    <button className="btn-glass" style={{ padding: '8px 12px' }} onClick={() => { setActionModal({ isOpen: true, type: 'budget', mode: 'subtract', id: b.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>↩️</button>
                    <button className="btn-glass" style={{ padding: '8px 12px', color: 'var(--danger)' }} onClick={() => handleDeleteBudget(b.id)}>✕</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div className="glass-card" style={{ padding: '24px', overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem' }}>🟩 近一年资金活跃度</h3>
            <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 12px)', gridAutoFlow: 'column', gap: '4px', width: 'max-content' }}>
              {heatmapData.map((d, i) => {
                let bg = 'rgba(255,255,255,0.05)';
                if (d.amount > 0 && d.amount <= 100) bg = 'rgba(255,255,255,0.2)';
                else if (d.amount > 100 && d.amount <= 500) bg = 'rgba(255,255,255,0.5)';
                else if (d.amount > 500) bg = 'var(--primary)';
                return <div key={i} title={`${d.date}: ${d.amount}元`} style={{ width: '12px', height: '12px', borderRadius: '2px', background: bg }} />;
              })}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>📊 近 6 个月收支趋势</h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '150px', paddingBottom: '20px', borderBottom: '1px solid var(--card-border)' }}>
              {chartData.map((d, i) => {
                const hInc = (d.income / maxChartValue) * 100; const hExp = (d.expense / maxChartValue) * 100;
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '30px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '100px' }}>
                      <div style={{ width: '10px', height: `${hInc}%`, background: 'var(--primary)', borderRadius: '4px 4px 0 0', transition: 'height 1s ease' }} title={`存入: ${d.income}`} />
                      <div style={{ width: '10px', height: `${hExp}%`, background: 'var(--danger)', borderRadius: '4px 4px 0 0', transition: 'height 1s ease' }} title={`花销: ${d.expense}`} />
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{d.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem' }}>🏆 成就殿堂</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '12px' }}>
              {[
                { id: 'streak_3', name: '初露锋芒', desc: '连续打卡 3 天', icon: '🔥' },
                { id: 'streak_7', name: '坚持到底', desc: '连续打卡 7 天', icon: '⚡' },
                { id: 'save_10k', name: '万元户', desc: '总存款突破 1 万', icon: '💰' },
                { id: 'goal_1', name: '说到做到', desc: '完成 1 个存钱目标', icon: '🎯' },
              ].map(ach => {
                const unlocked = stats.unlockedAchievements.includes(ach.id);
                return (
                  <div key={ach.id} style={{ padding: '16px', background: unlocked ? 'rgba(255,215,0,0.1)' : 'rgba(255,255,255,0.03)', borderRadius: '12px', border: unlocked ? '1px solid rgba(255,215,0,0.3)' : '1px solid var(--card-border)', textAlign: 'center', opacity: unlocked ? 1 : 0.5 }}>
                    <div style={{ fontSize: '2rem', marginBottom: '8px', filter: unlocked ? 'none' : 'grayscale(100%)' }}>{ach.icon}</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: unlocked ? '#fbbf24' : 'white' }}>{ach.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>{ach.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeGoal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg)', display: 'flex', flexDirection: 'column' }} className="animate-fade-in">
          <div style={{ padding: '20px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={() => setActiveGoalId(null)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.1rem', cursor: 'pointer' }}>← 返回</button>
            <button onClick={() => handleDeleteGoal(activeGoal.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>删除目标</button>
          </div>
          <div style={{ padding: '30px 20px', textAlign: 'center', flex: 1, overflowY: 'auto' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>{activeGoal.name}</h2>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '20px' }}>{formatMoney(activeGoal.savedAmount)} <span style={{fontSize: '1rem', color: 'var(--text-muted)'}}>/ {formatMoney(activeGoal.targetAmount)}</span></div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '30px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'goal', mode: 'add', id: activeGoal.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>存入</button>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => { setActionModal({ isOpen: true, type: 'goal', mode: 'subtract', id: activeGoal.id }); setActionDate(new Date().toISOString().split('T')[0]); }}>扣减</button>
            </div>
            
            <div className="glass-card" style={{ padding: '20px', textAlign: 'left' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem' }}>⚙️ 目标配置</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>目标金额</label><input type="number" value={editForm.target} onChange={e => setEditForm({ ...editForm, target: e.target.value })} style={{ width: '100%' }} /></div>
                <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>存款周期</label><select value={editForm.cycle} onChange={e => setEditForm({ ...editForm, cycle: e.target.value as any })} style={{ width: '100%' }}><option value="monthly">每月</option><option value="weekly">每周</option><option value="daily">每日</option></select></div>
                <div style={{ gridColumn: '1 / -1' }}><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>周期存款金额</label><input type="number" value={editForm.amount} onChange={e => setEditForm({ ...editForm, amount: e.target.value })} style={{ width: '100%' }} /></div>
              </div>
              <button className="btn-primary" style={{ width: '100%', padding: '10px' }} onClick={handleUpdateGoalConfig}>保存配置</button>
            </div>
          </div>
        </div>
      )}

      {actionModal?.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '320px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px', textAlign: 'center' }}>{actionModal.type === 'goal' ? (actionModal.mode === 'add' ? '💰 存入金额' : '💸 扣减金额') : (actionModal.mode === 'add' ? '🛒 记一笔花销' : '↩️ 退款')}</h3>
            <input type="number" style={{ width: '100%', marginBottom: '12px', fontSize: '1.5rem', textAlign: 'center' }} value={actionAmount} onChange={e => setActionAmount(e.target.value)} autoFocus placeholder="0.00" />
            <input type="date" style={{ width: '100%', marginBottom: '20px' }} value={actionDate} onChange={e => setActionDate(e.target.value)} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setActionModal(null)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={executeTransaction}>确认</button>
            </div>
          </div>
        </div>
      )}

      {isAddGoalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px' }}>新建存钱目标</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="名称 (如: 换电脑)" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="总目标金额" value={goalForm.target} onChange={e => setGoalForm({ ...goalForm, target: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <select value={goalForm.cycle} onChange={e => setGoalForm({ ...goalForm, cycle: e.target.value as any })} style={{ flex: 1 }}><option value="monthly">每月计划存</option><option value="weekly">每周计划存</option><option value="daily">每日计划存</option></select>
              <input type="number" placeholder="金额" value={goalForm.amount} onChange={e => setGoalForm({ ...goalForm, amount: e.target.value })} style={{ flex: 1 }} />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddGoalOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(goalForm.name && goalForm.target) saveGoals([...goals, { id: Date.now().toString(), name: goalForm.name, targetAmount: Number(goalForm.target), savedAmount: 0, saveCycle: goalForm.cycle, saveAmount: Number(goalForm.amount) || 0, createdAt: Date.now() }]); setGoalForm({ name: '', target: '', cycle: 'monthly', amount: '' }); setIsAddGoalOpen(false); }}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {isAddBudgetOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px' }}>新建日常预算</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="分类 (如: 买菜、交通)" value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '20px' }} type="number" placeholder="总限额" value={budgetForm.limit} onChange={e => setBudgetForm({ ...budgetForm, limit: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBudgetOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(budgetForm.category && budgetForm.limit) saveBudgets([...budgets, { id: Date.now().toString(), category: budgetForm.category, limit: Number(budgetForm.limit), spent: 0, createdAt: Date.now() }]); setBudgetForm({ category: '', limit: '' }); setIsAddBudgetOpen(false); }}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {isAddBillOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '24px', borderRadius: '24px' }}>
            <h3 style={{ margin: '0 0 16px' }}>添加固定账单/订阅</h3>
            <input style={{ width: '100%', marginBottom: '12px' }} placeholder="名称 (如: 房租、Netflix)" value={billForm.name} onChange={e => setBillForm({ ...billForm, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '12px' }} type="number" placeholder="金额" value={billForm.amount} onChange={e => setBillForm({ ...billForm, amount: e.target.value })} />
            <select style={{ width: '100%', marginBottom: '20px' }} value={billForm.dueDay} onChange={e => setBillForm({ ...billForm, dueDay: e.target.value })}>
              {[...Array(28)].map((_, i) => <option key={i+1} value={i+1}>每月 {i+1} 号交费</option>)}
            </select>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '12px' }} onClick={() => setIsAddBillOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => { if(billForm.name && billForm.amount) saveBills([...bills, { id: Date.now().toString(), name: billForm.name, amount: Number(billForm.amount), dueDay: Number(billForm.dueDay), lastPaidMonth: '' }]); setBillForm({ name: '', amount: '', dueDay: '1' }); setIsAddBillOpen(false); }}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '100%', maxWidth: '400px', height: '100%', padding: '24px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '1.3rem' }}>⚙️ 设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.3rem', cursor: 'pointer' }}>✕</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--text-muted)' }}>主题光晕</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[{ id: 'purple', name: '暗夜紫' }, { id: 'blue', name: '赛博蓝' }, { id: 'green', name: '翡翠绿' }].map(t => (
                    <button key={t.id} onClick={() => saveSettings({ ...settings, themeColor: t.id as any })} style={{ flex: 1, padding: '10px 4px', borderRadius: '10px', cursor: 'pointer', border: settings.themeColor === t.id ? '2px solid var(--primary)' : '1px solid var(--card-border)', background: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '0.8rem' }}>{t.name}</button>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '0.95rem', marginBottom: '10px', color: 'var(--text-muted)' }}>偏好设置</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--card-border)' }}>
                  <span style={{ fontSize: '0.9rem' }}>隐藏金额 (隐私)</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => saveSettings({ ...settings, hideAmounts: e.target.checked })} style={{ width: '18px', height: '18px' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}>
                  <span style={{ fontSize: '0.9rem' }}>删除前确认</span>
                  <input type="checkbox" checked={settings.confirmDelete} onChange={e => saveSettings({ ...settings, confirmDelete: e.target.checked })} style={{ width: '18px', height: '18px' }} />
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

      {showLedger && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-modal" style={{ width: '95%', maxWidth: '500px', maxHeight: '80vh', borderRadius: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>📖 全局流水</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '12px 20px 0' }}>
              <input type="text" placeholder="🔍 搜索流水..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '12px', fontSize: '0.85rem' }} />
            </div>
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {filteredTxs.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>暂无记录</p> : filteredTxs.map(tx => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{tx.type === 'goal' ? '🎯 ' : '🛒 '}{tx.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                  </div>
                  <div style={{ fontWeight: 600, color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
