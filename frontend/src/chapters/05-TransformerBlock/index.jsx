import React, { useState, useEffect } from 'react'

const BLOCK_STEPS = [
  {
    id: 0, phase: 'input',
    label: '输入 x', type: 'data',
    color: '#94a3b8', bg: '#94a3b815',
    desc: '上一层的输出（或嵌入层的输出），形状为 (seq_len, d_model)，保持残差连接的完整向量',
  },
  {
    id: 1, phase: 'norm1',
    label: 'RMSNorm', type: 'norm',
    color: '#f59e0b', bg: '#f59e0b15',
    desc: 'Pre-Norm 架构：在注意力计算之前先归一化。比 LayerNorm 更简单高效',
    formula: 'RMSNorm(x) = x / RMS(x) × γ,  RMS(x) = √(Σxᵢ²/d)',
  },
  {
    id: 2, phase: 'attn',
    label: 'Multi-Head Attention (GQA)', type: 'attention',
    color: '#0ea5e9', bg: '#0ea5e915',
    desc: '分组查询注意力：计算 Q/K/V 投影 → 缩放点积 → Softmax → 加权求和 → 线性输出投影',
    formula: 'Attn = softmax(QKᵀ/√dₖ) V，  GQA: num_kv_heads < num_q_heads',
  },
  {
    id: 3, phase: 'res1',
    label: '残差连接 +', type: 'residual',
    color: '#8b5cf6', bg: '#8b5cf615',
    desc: '将注意力输出加回原始输入（跳跃连接），缓解梯度消失，使梯度能直接传播到更早的层',
    formula: 'x = x + Attention(RMSNorm(x))',
  },
  {
    id: 4, phase: 'norm2',
    label: 'RMSNorm', type: 'norm',
    color: '#f59e0b', bg: '#f59e0b15',
    desc: '第二个 Pre-Norm，在 FFN 之前归一化',
    formula: 'RMSNorm(x) = x / RMS(x) × γ',
  },
  {
    id: 5, phase: 'ffn',
    label: 'SwiGLU FFN', type: 'ffn',
    color: '#10b981', bg: '#10b98115',
    desc: '前馈网络：先将维度扩大（4x），经过 SwiGLU 门控激活函数，再降维回来。提供非线性表达能力',
    formula: 'FFN(x) = (SiLU(xW₁) ⊗ xW₂) W₃\nSiLU(x) = x · σ(x)',
  },
  {
    id: 6, phase: 'res2',
    label: '残差连接 +', type: 'residual',
    color: '#8b5cf6', bg: '#8b5cf615',
    desc: '第二个残差连接，输出加回进入 FFN 之前的向量',
    formula: 'x = x + FFN(RMSNorm(x))',
  },
  {
    id: 7, phase: 'output',
    label: '输出 x (下一层)', type: 'data',
    color: '#94a3b8', bg: '#94a3b815',
    desc: '该 Transformer Block 的最终输出，传入下一个 Block 或最终输出头',
  },
]

function BlockDiagram({ activeStep, onStepClick }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 0,
      padding: '20px 40px',
      background: '#0d0d14',
      borderRadius: 16,
      border: '1px solid #2a2a3a',
    }}>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>
        Pre-norm Transformer Block（点击各层查看详情）
      </div>

      {BLOCK_STEPS.map((step, i) => {
        const isActive = activeStep === i
        const isData = step.type === 'data'
        const isResidual = step.type === 'residual'

        return (
          <React.Fragment key={step.id}>
            {/* 连接线 */}
            {i > 0 && !isResidual && (
              <div style={{
                width: 2,
                height: 16,
                background: isActive ? step.color : '#2a2a3a',
                transition: 'background 0.3s',
              }} />
            )}

            {/* 残差连接的特殊处理 */}
            {isResidual && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                justifyContent: 'center',
                position: 'relative',
                height: 24,
              }}>
                <div style={{ width: 2, height: '100%', background: '#2a2a3a', position: 'absolute' }} />
                <div style={{
                  position: 'absolute',
                  right: 40,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10,
                  color: '#8b5cf650',
                  fontFamily: 'JetBrains Mono, monospace',
                }}>
                  <div style={{ width: 30, height: 1, background: '#8b5cf630' }} />
                  <span>残差</span>
                </div>
              </div>
            )}

            {/* 层方块 */}
            <div
              onClick={() => onStepClick(i)}
              style={{
                width: 260,
                padding: isData ? '8px 16px' : '12px 20px',
                background: isActive ? step.bg : isData ? '#0a0a0f' : '#1a1a24',
                border: `${isActive ? '2px' : '1px'} solid ${isActive ? step.color : step.color + '30'}`,
                borderRadius: isData ? 8 : 10,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.2s',
                fontSize: isData ? 12 : 13,
                fontWeight: isData ? 400 : 600,
                color: isActive ? step.color : isData ? '#64748b' : '#94a3b8',
                fontFamily: step.type !== 'data' ? 'JetBrains Mono, monospace' : 'Inter, sans-serif',
                boxShadow: isActive ? `0 0 20px ${step.color}30` : 'none',
              }}
            >
              {step.label}
              {step.type === 'norm' && (
                <span style={{ fontSize: 10, color: '#f59e0b50', marginLeft: 6 }}>Pre-Norm</span>
              )}
            </div>
          </React.Fragment>
        )
      })}
    </div>
  )
}

function ActivationCompare() {
  const xVals = Array.from({ length: 60 }, (_, i) => -3 + i * 0.1)

  const relu = (x) => Math.max(0, x)
  const gelu = (x) => x * 0.5 * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3)))
  const silu = (x) => x / (1 + Math.exp(-x))
  const swiglu = (x, gate) => silu(x) * gate

  const W = 340, H = 140
  const scaleX = (x) => ((x + 3) / 6) * W
  const scaleY = (y) => H - ((y + 0.5) / 2.5) * H

  const toPath = (fn) => {
    const pts = xVals.map(x => `${scaleX(x).toFixed(1)},${scaleY(fn(x)).toFixed(1)}`)
    return 'M ' + pts.join(' L ')
  }

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: 16,
    }}>
      <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>激活函数对比</div>
      <svg width={W} height={H} style={{ background: '#080810', borderRadius: 8 }}>
        {/* 坐标轴 */}
        <line x1={0} y1={scaleY(0)} x2={W} y2={scaleY(0)} stroke="#2a2a3a" strokeWidth={1} />
        <line x1={scaleX(0)} y1={0} x2={scaleX(0)} y2={H} stroke="#2a2a3a" strokeWidth={1} />

        <path d={toPath(relu)} fill="none" stroke="#64748b" strokeWidth={1.5} strokeDasharray="4 3" />
        <path d={toPath(gelu)} fill="none" stroke="#0ea5e9" strokeWidth={1.5} />
        <path d={toPath(silu)} fill="none" stroke="#10b981" strokeWidth={1.5} />
      </svg>
      <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11 }}>
        <span style={{ color: '#64748b' }}>-- ReLU</span>
        <span style={{ color: '#0ea5e9' }}>— GELU</span>
        <span style={{ color: '#10b981' }}>— SiLU (用于SwiGLU)</span>
      </div>
    </div>
  )
}

export default function TransformerBlockChapter() {
  const [activeStep, setActiveStep] = useState(0)
  const [autoPlay, setAutoPlay] = useState(false)

  useEffect(() => {
    if (!autoPlay) return
    if (activeStep >= BLOCK_STEPS.length - 1) {
      setAutoPlay(false)
      return
    }
    const timer = setTimeout(() => setActiveStep(s => s + 1), 1200)
    return () => clearTimeout(timer)
  }, [autoPlay, activeStep])

  const currentStep = BLOCK_STEPS[activeStep]

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          Transformer Block
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          LLM 的核心重复模块：<b style={{ color: '#10b981' }}>Pre-norm + GQA + 残差连接 + SwiGLU FFN</b>，堆叠 N 次形成深层网络
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24 }}>
        {/* 左：Block 图 */}
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <button
              onClick={() => { setActiveStep(0); setAutoPlay(true); }}
              style={{
                padding: '7px 16px',
                background: '#10b981',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ▶ 动画演示
            </button>
            <button
              onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
              style={{
                padding: '7px 12px',
                background: '#1a1a24',
                border: '1px solid #3a3a50',
                borderRadius: 8,
                color: '#94a3b8',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >←</button>
            <button
              onClick={() => setActiveStep(Math.min(BLOCK_STEPS.length - 1, activeStep + 1))}
              style={{
                padding: '7px 12px',
                background: '#1a1a24',
                border: '1px solid #3a3a50',
                borderRadius: 8,
                color: '#94a3b8',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >→</button>
          </div>
          <BlockDiagram activeStep={activeStep} onStepClick={setActiveStep} />
        </div>

        {/* 右：详情 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 当前步骤详情 */}
          <div style={{
            background: '#111118',
            border: `1px solid ${currentStep.color}40`,
            borderRadius: 16,
            padding: 24,
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
            }}>
              <div style={{
                width: 40, height: 40,
                background: currentStep.bg,
                border: `1px solid ${currentStep.color}50`,
                borderRadius: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18,
              }}>
                {currentStep.type === 'norm' && '📐'}
                {currentStep.type === 'attention' && '👁️'}
                {currentStep.type === 'ffn' && '🔀'}
                {currentStep.type === 'residual' && '➕'}
                {currentStep.type === 'data' && '📊'}
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: currentStep.color }}>
                  {currentStep.label}
                </div>
                <div style={{ fontSize: 11, color: '#64748b' }}>
                  步骤 {activeStep + 1} / {BLOCK_STEPS.length}
                </div>
              </div>
            </div>

            <p style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.7, marginBottom: 16 }}>
              {currentStep.desc}
            </p>

            {currentStep.formula && (
              <div style={{
                background: '#0d0d14',
                border: `1px solid ${currentStep.color}20`,
                borderRadius: 8,
                padding: '12px 16px',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 12,
                color: currentStep.color,
                lineHeight: 1.7,
                whiteSpace: 'pre-line',
              }}>
                {currentStep.formula}
              </div>
            )}
          </div>

          {/* Pre-norm vs Post-norm 对比 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 20,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>
              Pre-Norm vs Post-Norm
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                {
                  name: 'Pre-Norm（现代模型）',
                  formula: 'x = x + Sublayer(Norm(x))',
                  pros: '训练更稳定，支持更深的网络',
                  color: '#10b981',
                  used: 'Claude, DeepSeek, LLaMA',
                },
                {
                  name: 'Post-Norm（原始论文）',
                  formula: 'x = Norm(x + Sublayer(x))',
                  pros: '理论上表达能力更强，但训练不稳定',
                  color: '#f59e0b',
                  used: 'BERT, 原始 Transformer',
                },
              ].map(item => (
                <div key={item.name} style={{
                  background: '#1a1a24',
                  border: `1px solid ${item.color}20`,
                  borderRadius: 10,
                  padding: 14,
                }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: item.color, marginBottom: 8 }}>{item.name}</div>
                  <div style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 11,
                    color: '#a5b4fc',
                    background: '#0d0d14',
                    borderRadius: 6,
                    padding: '5px 8px',
                    marginBottom: 8,
                  }}>
                    {item.formula}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{item.pros}</div>
                  <div style={{ fontSize: 10, color: item.color + '80' }}>使用：{item.used}</div>
                </div>
              ))}
            </div>
          </div>

          <ActivationCompare />

          {/* SwiGLU 详解 */}
          <div style={{
            background: '#111118',
            border: '1px solid #10b98130',
            borderRadius: 16,
            padding: 20,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#34d399', marginBottom: 12 }}>
              SwiGLU FFN 详解
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { step: '1', label: '上投影（分两路）', formula: 'gate = xW₁,  up = xW₂', color: '#6366f1' },
                { step: '2', label: 'SiLU 门控激活', formula: 'gate_act = SiLU(gate) = gate · σ(gate)', color: '#0ea5e9' },
                { step: '3', label: '逐元素门控乘法', formula: 'hidden = gate_act ⊗ up', color: '#10b981' },
                { step: '4', label: '下投影', formula: 'output = hidden W₃', color: '#f59e0b' },
              ].map(item => (
                <div key={item.step} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  background: '#1a1a24',
                  borderRadius: 8,
                }}>
                  <div style={{
                    width: 20, height: 20,
                    borderRadius: '50%',
                    background: item.color + '30',
                    border: `1px solid ${item.color}60`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, color: item.color, fontWeight: 700, flexShrink: 0,
                  }}>{item.step}</div>
                  <div style={{ fontSize: 11, color: '#64748b', minWidth: 120 }}>{item.label}</div>
                  <div style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 11, color: item.color,
                  }}>{item.formula}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>
              与 ReLU FFN 相比，SwiGLU 使用门控机制控制信息流，让网络能学习更复杂的特征交互。
              FFN 维度通常为 d_model × {8/3}（如 4096 → 11008）。
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
