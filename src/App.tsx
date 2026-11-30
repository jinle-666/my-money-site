import { useState, useEffect } from 'react';

// 1. 定义类型
interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  monthlySave: number;
  createdAt: number;
}

// 2. 样式对象
const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f3f4f6',
    padding: '40px 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    color: '#1f2937',
  },
  maxWidth: {
    maxWidth: '900px',
    margin: '0 auto',
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '40px',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 800,
    background: 'linear-gradient(to right, #4f46e5, #ec4899)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    marginBottom: '10px',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: '1.1rem',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: '24px',
    padding: '32px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01)',
    marginBottom: '40px',
    border: '1px solid #f3f4f6',
  },
  formTitle: {
    fontSize: '1.25rem',
    fontWeight: 600,
    marginBottom: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  inputGroup: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '16px',
  },
  input: {
    flex: '1 1 200px',
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
    fontSize: '1rem',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    backgroundColor: '#f9fafb',
  },
  button: {
    padding: '14px 24px',
    backgroundColor: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.2s, transform 0.1s',
    flex: '0 0 auto',
  },
  goalsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '24px',
  },
  goalCard: {
    backgroundColor: '#ffffff',
    borderRadius: '20px',
    padding: '24px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
    border: '1px solid #f3f4f6',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
    transition: 'transform 0.2s, box-shadow 0.2s',
  },
  goalName: {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: '#111827',
  },
  goalDetail: {
    fontSize: '0.9rem',
    color: '#6b7280',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountHighlight: {
    fontWeight: 600,
    color: '#10b981',
  },
  timeBadge: {
    marginTop: '8px',
    padding: '10px 14px',
    backgroundColor: '#eef2ff',
    color: '#4f46e5',
    borderRadius: '10px',
    fontSize: '0.95rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  emptyState: {
    textAlign: 'center' as const,
    padding: '60px 20px',
    backgroundColor: '#ffffff',
    borderRadius: '20px',
    color: '#9ca3af',
    border: '2px dashed #e5e7eb',
  }
};

// ================= 核心计算函数 =================
// 传入目标金额和每月存款，计算需要的时间
const calculateTimeToGoal = (target: number, monthly: number) => {
  if (!monthly || monthly <= 0) return null;
  
  const totalMonths = Math.ceil(target / monthly);
  
  if (totalMonths < 12) {
    return `${totalMonths} 个月`;
  } else {
    const years = Math.floor(totalMonths / 12);
    const remainingMonths = totalMonths % 12;
    return remainingMonths > 0 
      ? `${years} 年 ${remainingMonths} 个月` 
      : `${years} 年`;
  }
};
// ===============================================

export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [monthlySave, setMonthlySave] = useState('');

  // 页面加载时读取本地数据
  useEffect(() => {
    const saved = localStorage.getItem('my_finance_goals');
    if (saved) {
      try {
        setGoals(JSON.parse(saved));
      } catch (e) {
        console.error("读取数据失败", e);
      }
    }
  }, []);

  const addGoal = () => {
    if (!name || !targetAmount) return;
    const newGoal: Goal = {
      id: Date.now().toString(),
      name,
      targetAmount: Number(targetAmount),
      monthlySave: Number(monthlySave) || 0,
      createdAt: Date.now(),
    };
    
    const updatedGoals = [...goals, newGoal];
    setGoals(updatedGoals);
    localStorage.setItem('my_finance_goals', JSON.stringify(updatedGoals));
    
    // 清空表单
    setName('');
    setTargetAmount('');
    setMonthlySave('');
  };

  const deleteGoal = (id: string) => {
    const updatedGoals = goals.filter(g => g.id !== id);
    setGoals(updatedGoals);
    localStorage.setItem('my_finance_goals', JSON.stringify(updatedGoals));
  };

  return (
    <div style={styles.container}>
      <div style={styles.maxWidth}>
        
        {/* 顶部标题 */}
        <header style={styles.header}>
          <h1 style={styles.title}>我的财务目标</h1>
          <p style={styles.subtitle}>让每一分钱都为目标服务</p>
        </header>

        {/* 添加表单卡片 */}
        <div style={styles.formCard}>
          <h2 style={styles.formTitle}>
            <span style={{ fontSize: '1.5rem' }}>🎯</span> 添加新目标
          </h2>
          <div style={styles.inputGroup}>
            <input 
              style={styles.input} 
              placeholder="目标名称（如：买相机）" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
            <input 
              style={styles.input} 
              type="number" 
              placeholder="目标金额（元）" 
              value={targetAmount} 
              onChange={(e) => setTargetAmount(e.target.value)} 
            />
            <input 
              style={styles.input} 
              type="number" 
              placeholder="每月计划存（元）" 
              value={monthlySave} 
              onChange={(e) => setMonthlySave(e.target.value)} 
            />
            <button 
              style={styles.button} 
              onClick={addGoal}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#4338ca'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#4f46e5'}
            >
              添加目标
            </button>
          </div>
        </div>

        {/* 目标列表 */}
        <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', fontWeight: 600 }}>目标列表</h2>
        
        {goals.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={{ fontSize: '2rem', marginBottom: '10px' }}>📭</p>
            <p>还没有目标，在上面添加一个吧！</p>
          </div>
        ) : (
          <div style={styles.goalsGrid}>
            {goals.map((g) => {
              // 在渲染卡片时，实时计算所需时间
              const timeNeeded = calculateTimeToGoal(g.targetAmount, g.monthlySave);

              return (
                <div 
                  key={g.id} 
                  style={styles.goalCard}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <h3 style={styles.goalName}>{g.name}</h3>
                    <button 
                      onClick={() => deleteGoal(g.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', opacity: 0.7 }}
                      title="删除目标"
                    >
                      ✕
                    </button>
                  </div>
                  
                  <div style={styles.goalDetail}>
                    <span>目标金额</span>
                    <span style={styles.amountHighlight}>¥ {g.targetAmount.toLocaleString()}</span>
                  </div>
                  
                  {g.monthlySave > 0 && (
                    <div style={styles.goalDetail}>
                      <span>每月计划存</span>
                      <span>¥ {g.monthlySave.toLocaleString()}</span>
                    </div>
                  )}

                  {/* 新增：预计达成时间展示 */}
                  {timeNeeded ? (
                    <div style={styles.timeBadge}>
                      <span>⏱️</span> 预计需要 {timeNeeded}
                    </div>
                  ) : (
                    <div style={{...styles.timeBadge, backgroundColor: '#fef2f2', color: '#ef4444'}}>
                      <span>⚠️</span> 未设置每月存款
                    </div>
                  )}
                  
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
