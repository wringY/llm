import React, { useState, useEffect } from 'react'

const PIPELINE_STEPS = [
  { id: 'input',       label: '输入文本',    en: 'Input Text',         icon: '📝', color: '#94a3b8' },
  { id: 'tokenizer',   label: '分词器',      en: 'Tokenizer (BPE)',    icon: '✂️',  color: '#8b5cf6', chapter: 'tokenizer' },
  { id: 'embedding',   label: '嵌入层',      en: 'Embedding + RoPE',   icon: '🔢', color: '#06b6d4', chapter: 'embedding' },
  { id: 'transformer', label: '×N Transformer Block', en: 'N × Transformer Blocks', icon: '⚙️', color: '#6366f1', chapter: 'transformer' },
  { id: 'head',        label: '输出头',      en: 'LM Head (Linear)',   icon: '🎯', color: '#10b981' },
  { id: 'sampling',    label: '采样',        en: 'Sampling Strategy',  icon: '🎲', color: '#e879f9', chapter: 'inference' },
  { id: 'output',      label: '输出 Token',  en: 'Output Token',       icon: '💬', color: '#f59e0b' },
]

const ARCH_COMPARE = [
  {
    name: 'Claude',
    org: 'Anthropic',
    color: '#6366f1',
    bg: '#6366f115',
    attention: 'GQA (Grouped Query Attention)',
    ffn: 'Dense SwiGLU FFN',
    norm: 'RMSNorm (Pre-norm)',
    pos: 'RoPE',
    context: '200K tokens',
    params: '~100B+',
    active: '100%（密集模型）',
    special: 'Constitutional AI · RLHF 对齐',
    blocks: [
      { name: 'RMSNorm', color: '#4f46e5' },
      { name: 'GQA', color: '#6366f1' },
      { name: 'Residual +', color: '#818cf8' },
      { name: 'RMSNorm', color: '#4f46e5' },
      { name: 'SwiGLU FFN', color: '#6366f1' },
      { name: 'Residual +', color: '#818cf8' },
    ],
  },
  {
    name: 'DeepSeek',
    org: 'DeepSeek AI',
    color: '#06b6d4',
    bg: '#06b6d415',
    attention: 'MLA (Multi-head Latent Attention)',
    ffn: 'Fine-grained MoE (稀疏激活)',
    norm: 'RMSNorm (Pre-norm)',
    pos: 'RoPE',
    context: '128K tokens',
    params: '671B（激活 37B）',
    active: '~5.5%（稀疏 MoE）',
    special: 'MoE + MLA · 极低推理成本',
    blocks: [
      { name: 'RMSNorm', color: '#0891b2' },
      { name: 'MLA', color: '#06b6d4' },
      { name: 'Residual +', color: '#22d3ee' },
      { name: 'RMSNorm', color: '#0891b2' },
      { name: 'MoE Router', color: '#f59e0b' },
      { name: 'TopK Experts', color: '#06b6d4' },
    ],
  },
]

function PipelineArrow() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: 28,
    }}>
      <svg width="20" height="20" viewBox="0 0 20 20">
        <line x1="10" y1="2" x2="10" y2="14" stroke="#3a3a50" strokeWidth="1.5" strokeDasharray="3 2" />
        <polygon points="5,12 15,12 10,18" fill="#3a3a50" />
      </svg>
    </div>
  )
}

export default function Overview({ onNavigate }) {
  const [activeStep, setActiveStep] = useState(null)
  const [flowStep, setFlowStep] = useState(0)

  // 自动循环高亮数据流
  useEffect(() => {
    const interval = setInterval(() => {
      setFlowStep(s => (s + 1) % PIPELINE_STEPS.length)
    }, 900)
    return () => clearInterval(interval)
  }, [])

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          大语言模型架构总览
        </h1>
        <p style={{ color: '#64748b', fontSize: 15, margin: 0 }}>
          从输入文本到输出 token，了解 LLM 的完整处理流程，以及 Claude 与 DeepSeek 的设计差异
        </p>
      </div>

      {/* 两栏布局：流程图 + 架构对比 */}
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24, marginBottom: 32 }}>

        {/* 左：完整 Pipeline */}
        <div style={{
          background: '#111118',
          border: '1px solid #2a2a3a',
          borderRadius: 16,
          padding: 24,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 16, letterSpacing: '0.05em' }}>
            完整处理流程
          </div>
          {PIPELINE_STEPS.map((step, i) => (
            <React.Fragment key={step.id}>
              <div
                onClick={() => step.chapter && onNavigate(step.chapter)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: (i === flowStep) ? `${step.color}18` : 'transparent',
                  border: `1px solid ${(i === flowStep) ? step.color + '40' : 'transparent'}`,
                  cursor: step.chapter ? 'pointer' : 'default',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={e => {
                  if (step.chapter) e.currentTarget.style.background = `${step.color}10`
                }}
                onMouseLeave={e => {
                  if (i !== flowStep) e.currentTarget.style.background = 'transparent'
                }}
              >
                <span style={{ fontSize: 18 }}>{step.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: i === flowStep ? '#e2e8f0' : '#94a3b8',
                    transition: 'color 0.3s',
                  }}>
                    {step.label}
                  </div>
                  <div style={{ fontSize: 11, color: '#3a3a50' }}>{step.en}</div>
                </div>
                {step.chapter && (
                  <span style={{ fontSize: 11, color: step.color, opacity: 0.7 }}>→</span>
                )}
              </div>
              {i < PIPELINE_STEPS.length - 1 && <PipelineArrow />}
            </React.Fragment>
          ))}
        </div>

        {/* 右：架构对比 */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}>
          {/* 顶部对比卡片 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {ARCH_COMPARE.map(arch => (
              <div key={arch.name} style={{
                background: arch.bg,
                border: `1px solid ${arch.color}30`,
                borderRadius: 16,
                padding: 20,
              }}>
                {/* 标题 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <div style={{
                    width: 36, height: 36,
                    background: `${arch.color}25`,
                    border: `1px solid ${arch.color}50`,
                    borderRadius: 10,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, fontWeight: 700, color: arch.color,
                  }}>
                    {arch.name[0]}
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0' }}>{arch.name}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{arch.org}</div>
                  </div>
                </div>

                {/* Transformer Block 可视化 */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>Transformer Block 结构</div>
                  <div style={{
                    background: '#0a0a0f',
                    border: `1px solid ${arch.color}20`,
                    borderRadius: 10,
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}>
                    {arch.blocks.map((block, bi) => (
                      <div key={bi} style={{
                        padding: '5px 10px',
                        background: `${block.color}18`,
                        border: `1px solid ${block.color}30`,
                        borderRadius: 6,
                        fontSize: 11,
                        color: block.color,
                        fontFamily: 'JetBrains Mono, monospace',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}>
                        <span style={{
                          width: 4, height: 4,
                          borderRadius: 2,
                          background: block.color,
                          display: 'inline-block',
                        }} />
                        {block.name}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 参数信息 */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    ['注意力', arch.attention],
                    ['FFN', arch.ffn],
                    ['参数量', arch.params],
                    ['激活参数', arch.active],
                    ['上下文', arch.context],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                      <span style={{ color: '#64748b', minWidth: 52 }}>{k}</span>
                      <span style={{ color: '#cbd5e1' }}>{v}</span>
                    </div>
                  ))}
                </div>

                {/* 特色 */}
                <div style={{
                  marginTop: 12,
                  padding: '6px 10px',
                  background: `${arch.color}10`,
                  border: `1px solid ${arch.color}20`,
                  borderRadius: 8,
                  fontSize: 11,
                  color: arch.color,
                }}>
                  ✦ {arch.special}
                </div>
              </div>
            ))}
          </div>

          {/* 关键技术对比表 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '14px 20px',
              borderBottom: '1px solid #2a2a3a',
              fontSize: 13,
              fontWeight: 600,
              color: '#94a3b8',
            }}>
              关键技术对比
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#0d0d14' }}>
                  {['技术点', 'Claude', 'DeepSeek'].map((h, i) => (
                    <th key={h} style={{
                      padding: '10px 16px',
                      fontSize: 12,
                      color: i === 1 ? '#818cf8' : i === 2 ? '#22d3ee' : '#64748b',
                      fontWeight: 600,
                      textAlign: 'left',
                      borderBottom: '1px solid #2a2a3a',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Attention 类型', 'GQA', 'MLA'],
                  ['FFN 类型', 'Dense FFN', 'MoE (稀疏)'],
                  ['归一化', 'RMSNorm', 'RMSNorm'],
                  ['位置编码', 'RoPE', 'RoPE'],
                  ['KV Cache', '标准 GQA Cache', 'MLA 压缩 Cache'],
                  ['训练对齐', 'RLHF / CAI', 'RLHF / DPO'],
                  ['架构类型', 'Dense Transformer', 'Sparse MoE Transformer'],
                ].map(([feature, claude, deepseek], ri) => (
                  <tr key={feature} style={{
                    background: ri % 2 === 0 ? 'transparent' : '#0d0d14',
                    borderBottom: '1px solid #1a1a24',
                  }}>
                    <td style={{ padding: '9px 16px', fontSize: 12, color: '#94a3b8' }}>{feature}</td>
                    <td style={{ padding: '9px 16px', fontSize: 12, color: '#a5b4fc' }}>{claude}</td>
                    <td style={{ padding: '9px 16px', fontSize: 12, color: '#67e8f9' }}>{deepseek}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 底部：核心概念导航 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
        marginBottom: 8,
      }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          🗺️ 点击任意模块深入学习
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
          {[
            { id: 'tokenizer',   icon: '✂️',  label: '分词器',       desc: 'BPE 算法',           color: '#8b5cf6' },
            { id: 'embedding',   icon: '🔢', label: '嵌入层',       desc: 'Token → 向量',      color: '#06b6d4' },
            { id: 'attention',   icon: '👁️',  label: '注意力机制',   desc: 'Q·K·V 计算',       color: '#0ea5e9' },
            { id: 'transformer', icon: '⚙️',  label: 'Transformer', desc: '完整 Block 结构',   color: '#10b981' },
            { id: 'moe',         icon: '🧩', label: 'MoE 专家',    desc: 'TopK 路由',         color: '#f59e0b' },
            { id: 'kvcache',     icon: '💾', label: 'KV Cache',    desc: '推理加速',           color: '#ef4444' },
            { id: 'inference',   icon: '⚡',  label: '推理采样',     desc: 'Temperature/Top-p', color: '#e879f9' },
            { id: 'rlhf',        icon: '🎯', label: 'RLHF 对齐',   desc: 'SFT → PPO',        color: '#34d399' },
          ].map(item => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              style={{
                background: `${item.color}10`,
                border: `1px solid ${item.color}30`,
                borderRadius: 10,
                padding: '12px 14px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = `${item.color}20`
                e.currentTarget.style.borderColor = `${item.color}60`
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = `${item.color}10`
                e.currentTarget.style.borderColor = `${item.color}30`
              }}
            >
              <div style={{ fontSize: 20, marginBottom: 6 }}>{item.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', marginBottom: 2 }}>{item.label}</div>
              <div style={{ fontSize: 11, color: item.color }}>{item.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
