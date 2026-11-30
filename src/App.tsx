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

// 新增：流水账本类型
interface Transaction {
  id: string;
  goalId: string;
  goalName: string;
  amount: number;
  date: number;
}

interface AppSettings {
  theme: 'light' | 'dark';
  currency: '¥' | '$' | '€';
  hideAmounts: boolean;
  animations: boolean;
  confirmDelete: boolean;
}

// ================= 全局 CSS 注入 =================
const injectGlobalStyles = () => {
  if (document.getElementById('finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'finance-styles';
  style.innerHTML = `
    :root {
      --bg-color: #f3f4f6;
      --card-bg: #ffffff;
      --text-main: #111827;
      --text-muted: #6b7280;
      --primary: #4f46e5;
      --border: #e5e7eb;
      --input-bg: #f9fafb;
      --danger: #ef4444;
      --success: #10b981;
      --shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
      --badge-bg: #eef2ff;
    }
    
    [data-theme="dark"] {
      --bg-color: #111827;
      --card-bg: #1f2937;
      --text-main: #f9fafb;
      --text-muted: #9ca3af;
      --primary: #6366f1;
      --border: #374151;
      --input-bg: #374151;
      --shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
      --badge-bg: #312e81;
    }

    body { margin: 0; background-color: var(--bg-color); transition: background-color 0.3s; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    * { box-sizing: border-box; }
    .hover-lift:hover { transform: translateY(-4px); box-shadow: 0 15px 30px -5px rgba(0, 0, 0, 0.1); }
    input, button { font-family: inherit; }
    .drawer-content::-webkit-scrollbar { width: 6px; }
    .drawer-content::-webkit-scrollbar-thumb { background: var(--border); border-radius: 10px; }
    
    @keyframes gradientAnim {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    .wealth-banner {
      background: linear-gradient(-45deg, #4f46e5, #ec4899, #8b5cf6, #3b82f6);
      background-size: 400% 400%;
      animation: gradientAnim 10s ease infinite;
    }
  `;
  document.head.appendChild(style);
};

const calculateTimeToGoal = (target: number, saved: number, monthly: number) => {
  if (saved >= target) return "已达成 🎉";
  if (!monthly || monthly <= 0) return null;
  const remaining = target - saved;
  const totalMonths = Math.ceil(remaining / monthly);
  if (totalMonths < 12) return `${totalMonths} 个月`;
  const years = Math.floor(totalMonths / 12);
  const remainingMonths = totalMonths % 12;
  return remainingMonths > 0 ? `${years} 年 ${remainingMonths} 个月` : `${years} 年`;
};

export default function App() {
  // 状态：业务数据
  const [goals, setGoals] = useState<Goal[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalWealthGoal, setTotalWealthGoal] = useState(100000); // 全局自定义总目标

  // 状态：UI控制
  const [settings, setSettings] = useState<AppSettings>({
    theme: 'light', currency: '¥', hideAmounts: false, animations: true, confirmDelete: true,
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showLedger, setShowLedger] = useState(false); // 流水账本弹窗
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [editTotalGoal, setEditTotalGoal] = useState(false);
  const [tempTotalGoal, setTempTotalGoal] = useState('');

  // 表单状态
  const [formData, setFormData] = useState({ name: '', target: '', monthly: '' });
  const [depositAmount, setDepositAmount] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 初始化加载
  useEffect(() => {
    injectGlobalStyles();
    const savedGoals = localStorage.getItem('my_finance_goals_v2');
    const savedSettings = localStorage.getItem('my_finance_settings');
    const savedTx = localStorage.getItem('my_finance_tx');
    const savedTotal = localStorage.getItem('my_finance_total_goal');
    
    if (savedGoals) { try { setGoals(JSON.parse(savedGoals)); } catch (e) {} }
    if (savedSettings) { try { setSettings(JSON.parse(savedSettings)); } catch (e) {} }
    if (savedTx) { try { setTransactions(JSON.parse(savedTx)); } catch (e) {} }
    if (savedTotal) { setTotalWealthGoal(Number(savedTotal)); }
  }, []);

  // 保存与主题应用
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    localStorage.setItem('my_finance_settings', JSON.stringify(settings));
  }, [settings]);

  const saveGoals = (newGoals: Goal[]) => {
    setGoals(newGoals);
    localStorage.setItem('my_finance_goals_v2', JSON.stringify(newGoals));
  };

  const saveTx = (newTx: Transaction[]) => {
    setTransactions(newTx);
    localStorage.setItem('my_finance_tx', JSON.stringify(newTx));
  };

  // 动作：添加目标
  const handleAddGoal = () => {
    if (!formData.name || !formData.target) return;
    const newGoal: Goal = {
      id: Date.now().toString(),
      name: formData.name,
      targetAmount: Number(formData.target),
      savedAmount: 0,
      monthlySave: Number(formData.monthly) || 0,
      createdAt: Date.now(),
    };
    saveGoals([...goals, newGoal]);
    setFormData({ name: '', target: '', monthly: '' });
    setIsAddModalOpen(false);
  };

  // 动作：删除目标
  const handleDelete = (id: string) => {
    if (settings.confirmDelete && !window.confirm('确定要删除这个目标吗？相关流水记录不会丢失。')) return;
    saveGoals(goals.filter((g) => g.id !== id));
  };

  // 动作：存入（核心会计功能）
  const handleDeposit = () => {
    if (!depositAmount || isNaN(Number(depositAmount)) || !depositGoalId) return;
    const amount = Number(depositAmount);
    const goal = goals.find(g => g.id === depositGoalId);
    
    if (goal) {
      // 1. 更新目标进度
      const updatedGoals = goals.map(g => 
        g.id === depositGoalId ? { ...g, savedAmount: g.savedAmount + amount } : g
      );
      saveGoals(updatedGoals);

      // 2. 写入流水账本
      const newTx: Transaction = {
        id: Date.now().toString(),
        goalId: goal.id,
        goalName: goal.name,
        amount: amount,
        date: Date.now()
      };
      saveTx([newTx, ...transactions]);
    }

    setDepositAmount('');
    setDepositGoalId(null);
  };

  // 动作：保存总目标
  const handleSaveTotalGoal = () => {
    const val = Number(tempTotalGoal);
    if (!isNaN(val) && val > 0) {
      setTotalWealthGoal(val);
      localStorage.setItem('my_finance_total_goal', val.toString());
    }
    setEditTotalGoal(false);
  };

  // 导入导出
  const exportData = () => {
    const data = { goals, transactions, totalWealthGoal, settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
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
        // 兼容老版本纯数组数据
        if (Array.isArray(parsed)) {
          saveGoals(parsed);
        } else if (parsed.goals) {
          saveGoals(parsed.goals);
          if (parsed.transactions) saveTx(parsed.transactions);
          if (parsed.totalWealthGoal) setTotalWealthGoal(parsed.totalWealthGoal);
        }
        alert('数据导入成功！');
      } catch (err) {
        alert('文件格式错误，导入失败。');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatMoney = (amount: number) => {
    if (settings.hideAmounts) return '***';
    return `${settings.currency} ${amount.toLocaleString()}`;
  };

  // 统计数据
  const totalSaved = goals.reduce((sum, g) => sum + g.savedAmount, 0);
  const totalProgress = totalWealthGoal > 0 ? Math.min((totalSaved / totalWealthGoal) * 100, 100) : 0;

  const ui = {
    container: { minHeight: '100vh', backgroundColor: 'var(--bg-color)', color: 'var(--text-main)', transition: 'all 0.3s' },
    maxWidth: { maxWidth: '1000px', margin: '0 auto', padding: '40px 20px' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' },
    iconBtn: { background: 'var(--card-bg)', border: '1px solid var(--border)', padding: '10px 16px', borderRadius: '12px', cursor: 'pointer', fontSize: '1rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: 'var(--shadow)', transition: 'all 0.2s' },
    primaryBtn: { background: 'var(--primary)', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '12px', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s', boxShadow: 'var(--shadow)' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px', marginTop: '30px' },
    card: { background: 'var(--card-bg)', borderRadius: '20px', padding: '24px', boxShadow: 'var(--shadow)', border: '1px solid var(--border)', position: 'relative', transition: settings.animations ? 'all 0.2s' : 'none' },
    input: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text-main)', marginBottom: '16px', outline: 'none' }
  };

  return (
    <div style={ui.container}>
      <div style={ui.maxWidth}>
        
        {/* 顶部导航 */}
        <header style={ui.header}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, background: 'linear-gradient(to right, #4f46e5, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>财务目标</h1>
            <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0' }}>积少成多，向着目标进发</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button style={ui.iconBtn} onClick={() => setShowLedger(true)}>📖 流水</button>
            <button style={ui.iconBtn} onClick={() => setSettings(s => ({ ...s, hideAmounts: !s.hideAmounts }))} title="隐私模式">
              {settings.hideAmounts ? '👁️‍🗨️' : '👁️'}
            </button>
            <button style={ui.iconBtn} onClick={() => setShowSettings(true)}>⚙️ 设置</button>
            <button style={ui.primaryBtn} onClick={() => setIsAddModalOpen(true)}>+ 新增目标</button>
          </div>
        </header>

        {/* 🌟 极其醒目的总财富看板 */}
        <div className="wealth-banner" style={{ borderRadius: '24px', padding: '40px', color: 'white', boxShadow: '0 20px 40px -10px rgba(79, 70, 229, 0.4)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ margin: '0 0 10px 0', opacity: 0.8, fontSize: '1.1rem' }}>总财富目标</p>
                {editTotalGoal ? (
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input 
                      type="number" 
                      value={tempTotalGoal} 
                      onChange={e => setTempTotalGoal(e.target.value)}
                      style={{ fontSize: '2rem', background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', borderRadius: '8px', padding: '5px 10px', width: '200px', outline: 'none' }}
                      autoFocus
                    />
                    <button onClick={handleSaveTotalGoal} style={{ background: 'white', color: '#4f46e5', border: 'none', padding: '0 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>保存</button>
                  </div>
                ) : (
                  <h2 style={{ margin: 0, fontSize: '3rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {formatMoney(totalWealthGoal)}
                    <button 
                      onClick={() => { setTempTotalGoal(totalWealthGoal.toString()); setEditTotalGoal(true); }}
                      style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      title="自定义目标"
                    >
                      ✏️
                    </button>
                  </h2>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: '0 0 10px 0', opacity: 0.8, fontSize: '1.1rem' }}>当前总存款</p>
                <h2 style={{ margin: 0, fontSize: '2rem', fontWeight: 700 }}>{formatMoney(totalSaved)}</h2>
              </div>
            </div>

            {/* 大进度条 */}
            <div style={{ marginTop: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '1rem', fontWeight: 600 }}>
                <span>目标进度</span>
                <span>{totalProgress.toFixed(1)}%</span>
              </div>
              <div style={{ width: '100%', height: '12px', background: 'rgba(255,255,255,0.3)', borderRadius: '6px', overflow: 'hidden' }}>
                <div style={{ width: `${totalProgress}%`, height: '100%', background: 'white', borderRadius: '6px', transition: 'width 1s ease-out', boxShadow: '0 0 10px rgba(255,255,255,0.5)' }} />
              </div>
            </div>
          </div>
        </div>

        {/* 目标列表 */}
        <h2 style={{ marginTop: '40px', marginBottom: '0', fontSize: '1.5rem' }}>我的所有目标</h2>
        <div style={ui.grid}>
          {goals.map(goal => {
            const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
            const timeNeeded = calculateTimeToGoal(goal.targetAmount, goal.savedAmount, goal.monthlySave);
            const isComplete = goal.savedAmount >= goal.targetAmount;

            return (
              <div key={goal.id} style={ui.card} className={settings.animations ? "hover-lift" : ""}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>{goal.name}</h3>
                  <button onClick={() => handleDelete(goal.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}>✕</button>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>进度</span>
                    <span style={{ fontWeight: 600 }}>{progress.toFixed(0)}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${progress}%`, height: '100%', background: isComplete ? 'var(--success)' : 'var(--primary)', transition: 'width 0.5s ease-out' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>已存 / 目标</span>
                  <span style={{ fontWeight: 600 }}>
                    <span style={{ color: 'var(--success)' }}>{formatMoney(goal.savedAmount)}</span>
                    <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>/</span>
                    {formatMoney(goal.targetAmount)}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '16px' }}>
                  {timeNeeded && (
                    <span style={{ background: 'var(--badge-bg)', color: 'var(--primary)', padding: '6px 10px', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                      ⏱️ {timeNeeded}
                    </span>
                  )}
                  {goal.monthlySave > 0 && (
                    <span style={{ background: 'var(--input-bg)', color: 'var(--text-muted)', padding: '6px 10px', borderRadius: '8px', fontSize: '0.85rem' }}>
                      月存 {formatMoney(goal.monthlySave)}
                    </span>
                  )}
                </div>

                {!isComplete && (
                  <button onClick={() => setDepositGoalId(goal.id)} style={{ ...ui.primaryBtn, width: '100%', marginTop: '20px', padding: '10px', background: 'var(--input-bg)', color: 'var(--primary)', border: '1px solid var(--primary)' }}>
                    存入一笔
                  </button>
                )}
              </div>
            );
          })}
        </div>

      </div>

      {/* ================= 弹窗：流水账本（会计功能） ================= */}
      {showLedger && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ width: '90%', maxWidth: '500px', maxHeight: '80vh', background: 'var(--card-bg)', borderRadius: '20px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>📖 我的流水账本</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-main)' }}>✕</button>
            </div>
            <div className="drawer-content" style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
              {transactions.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>还没有任何流水，快去存一笔吧！</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {transactions.map(tx => (
                    <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border)' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '4px' }}>存入 {tx.goalName}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                      </div>
                      <div style={{ fontWeight: 700, color: 'var(--success)', fontSize: '1.1rem' }}>+{formatMoney(tx.amount)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗：设置面板 ================= */}
      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000 }}>
          <div style={{ width: '100%', maxWidth: '400px', background: 'var(--card-bg)', height: '100%', padding: '32px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
              <h2 style={{ margin: 0 }}>⚙️ 系统设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-main)' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>外观主题</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setSettings(s => ({ ...s, theme: 'light' }))} style={{ flex: 1, padding: '12px', borderRadius: '10px', cursor: 'pointer', border: settings.theme === 'light' ? '2px solid var(--primary)' : '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text-main)' }}>☀️ 浅色</button>
                  <button onClick={() => setSettings(s => ({ ...s, theme: 'dark' }))} style={{ flex: 1, padding: '12px', borderRadius: '10px', cursor: 'pointer', border: settings.theme === 'dark' ? '2px solid var(--primary)' : '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text-main)' }}>🌙 深色</button>
                </div>
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>显示货币</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {['¥', '$', '€'].map(c => (
                    <button key={c} onClick={() => setSettings(s => ({ ...s, currency: c as any }))} style={{ flex: 1, padding: '12px', borderRadius: '10px', cursor: 'pointer', border: settings.currency === c ? '2px solid var(--primary)' : '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text-main)', fontWeight: 600 }}>{c}</button>
                  ))}
                </div>
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>功能开关</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <span>隐私模式 (隐藏金额)</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => setSettings(s => ({ ...s, hideAmounts: e.target.checked }))} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <span>卡片交互动画</span>
                  <input type="checkbox" checked={settings.animations} onChange={e => setSettings(s => ({ ...s, animations: e.target.checked }))} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
                  <span>删除时二次确认</span>
                  <input type="checkbox" checked={settings.confirmDelete} onChange={e => setSettings(s => ({ ...s, confirmDelete: e.target.checked }))} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
              </div>
              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--danger)' }}>数据安全</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={exportData} style={{ flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text-main)' }}>📤 导出备份</button>
                  <button onClick={() => fileInputRef.current?.click()} style={{ flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text-main)' }}>📥 导入数据</button>
                </div>
                <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗：新增目标 ================= */}
      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ width: '90%', maxWidth: '400px', background: 'var(--card-bg)', padding: '32px', borderRadius: '20px' }}>
            <h2 style={{ margin: '0 0 24px 0' }}>🎯 新增目标</h2>
            <input style={ui.input} placeholder="目标名称 (如: 买电脑)" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            <input style={ui.input} type="number" placeholder="目标金额" value={formData.target} onChange={e => setFormData({ ...formData, target: e.target.value })} />
            <input style={ui.input} type="number" placeholder="每月计划存 (可选)" value={formData.monthly} onChange={e => setFormData({ ...formData, monthly: e.target.value })} />
            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button onClick={() => setIsAddModalOpen(false)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'var(--input-bg)', color: 'var(--text-main)', cursor: 'pointer' }}>取消</button>
              <button onClick={handleAddGoal} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'var(--primary)', color: 'white', cursor: 'pointer', fontWeight: 600 }}>保存</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗：存入金额 ================= */}
      {depositGoalId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ width: '90%', maxWidth: '320px', background: 'var(--card-bg)', padding: '32px', borderRadius: '20px' }}>
            <h2 style={{ margin: '0 0 24px 0', fontSize: '1.2rem' }}>💰 存入金额</h2>
            <input style={ui.input} type="number" placeholder="输入存入金额" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} autoFocus />
            <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
              <button onClick={() => setDepositGoalId(null)} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'var(--input-bg)', color: 'var(--text-main)', cursor: 'pointer' }}>取消</button>
              <button onClick={handleDeposit} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: 'var(--success)', color: 'white', cursor: 'pointer', fontWeight: 600 }}>确认存入</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
