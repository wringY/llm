import React, { useState, useEffect, useRef } from 'react'

// 预设的 2D 词向量位置（降维后的示例，展示语义聚类）
const WORD_VECTORS_2D = [
  // 语言模型相关词
  { word: 'transformer', x: 0.2,  y: 0.7,  group: 'arch',  color: '#6366f1' },
  { word: 'attention',   x: 0.35, y: 0.65, group: 'arch',  color: '#6366f1' },
  { word: 'encoder',     x: 0.15, y: 0.55, group: 'arch',  color: '#6366f1' },
  { word: 'decoder',     x: 0.25, y: 0.5,  group: 'arch',  color: '#6366f1' },
  { word: 'layer',       x: 0.3,  y: 0.6,  group: 'arch',  color: '#6366f1' },
  // 数学运算词
  { word: 'matrix',      x: 0.7,  y: 0.75, group: 'math',  color: '#10b981' },
  { word: 'vector',      x: 0.75, y: 0.65, group: 'math',  color: '#10b981' },
  { word: 'softmax',     x: 0.65, y: 0.7,  group: 'math',  color: '#10b981' },
  { word: 'gradient',    x: 0.8,  y: 0.8,  group: 'math',  color: '#10b981' },
  // 训练相关词
  { word: 'training',    x: 0.5,  y: 0.3,  group: 'train', color: '#f59e0b' },
  { word: 'loss',        x: 0.55, y: 0.25, group: 'train', color: '#f59e0b' },
  { word: 'optimizer',   x: 0.45, y: 0.2,  group: 'train', color: '#f59e0b' },
  { word: 'batch',       x: 0.6,  y: 0.35, group: 'train', color: '#f59e0b' },
  // 语言词汇
  { word: 'word',        x: 0.2,  y: 0.2,  group: 'lang',  color: '#e879f9' },
  { word: 'token',       x: 0.25, y: 0.3,  group: 'lang',  color: '#e879f9' },
  { word: 'sentence',    x: 0.15, y: 0.35, group: 'lang',  color: '#e879f9' },
  { word: 'context',     x: 0.3,  y: 0.4,  group: 'lang',  color: '#e879f9' },
]

// 位置编码演示（RoPE）
function RoPEViz() {
  const [pos, setPos] = useState(0)
  const positions = [0, 2, 4, 8, 16, 32, 64, 128]
  const dims = 8
  const d_model = 64

  // RoPE 计算：θ_i = pos / 10000^(2i/d)
  const getRoPEValues = (position) => {
    const vals = []
    for (let i = 0; i < dims; i++) {
      const theta = position / Math.pow(10000, (2 * i) / d_model)
      vals.push({
        sin: Math.sin(theta),
        cos: Math.cos(theta),
        i,
      })
    }
    return vals
  }

  const values = getRoPEValues(positions[pos])

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: 20,
    }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 12 }}>
        RoPE 旋转位置编码 — 不同位置的编码值
      </div>

      {/* 位置选择 */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {positions.map((p, i) => (
          <button
            key={p}
            onClick={() => setPos(i)}
            style={{
              padding: '5px 12px',
              background: i === pos ? '#6366f1' : '#1a1a24',
              border: `1px solid ${i === pos ? '#6366f1' : '#3a3a50'}`,
              borderRadius: 20,
              color: i === pos ? '#fff' : '#64748b',
              fontSize: 12,
              cursor: 'pointer',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            pos={p}
          </button>
        ))}
      </div>

      {/* 波形展示 */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>
          位置 {positions[pos]} 的旋转角度 sin/cos 值（各维度）：
        </div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 60 }}>
          {values.map(v => (
            <div key={v.i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, gap: 2 }}>
              <div style={{
                width: '100%',
                height: `${Math.abs(v.sin) * 48 + 2}px`,
                background: v.sin >= 0 ? '#6366f180' : '#ef444480',
                borderRadius: 2,
                border: `1px solid ${v.sin >= 0 ? '#6366f1' : '#ef4444'}40`,
                transition: 'height 0.3s, background 0.3s',
              }} />
              <span style={{ fontSize: 9, color: '#3a3a50', fontFamily: 'JetBrains Mono, monospace' }}>
                d{v.i * 2}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 数值表格（前4维） */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}>
          <thead>
            <tr>
              <th style={{ padding: '4px 8px', color: '#64748b', textAlign: 'left', borderBottom: '1px solid #2a2a3a' }}>维度 i</th>
              {values.slice(0, 4).map(v => (
                <th key={v.i} style={{ padding: '4px 8px', color: '#64748b', textAlign: 'center', borderBottom: '1px solid #2a2a3a' }}>
                  i={v.i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: '4px 8px', color: '#64748b' }}>θᵢ = pos/10000^(2i/d)</td>
              {values.slice(0, 4).map(v => {
                const theta = positions[pos] / Math.pow(10000, (2 * v.i) / d_model)
                return (
                  <td key={v.i} style={{ padding: '4px 8px', color: '#a78bfa', textAlign: 'center' }}>
                    {theta.toFixed(4)}
                  </td>
                )
              })}
            </tr>
            <tr>
              <td style={{ padding: '4px 8px', color: '#64748b' }}>sin(θᵢ)</td>
              {values.slice(0, 4).map(v => (
                <td key={v.i} style={{ padding: '4px 8px', color: '#6366f1', textAlign: 'center' }}>
                  {v.sin.toFixed(4)}
                </td>
              ))}
            </tr>
            <tr>
              <td style={{ padding: '4px 8px', color: '#64748b' }}>cos(θᵢ)</td>
              {values.slice(0, 4).map(v => (
                <td key={v.i} style={{ padding: '4px 8px', color: '#10b981', textAlign: 'center' }}>
                  {v.cos.toFixed(4)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 10, fontSize: 11, color: '#3a3a50' }}>
        RoPE 通过旋转变换将位置信息编码到 Q, K 向量中，无需独立的位置嵌入层。
        低维度变化快（高频），高维度变化慢（低频）。
      </div>
    </div>
  )
}

// 2D 词向量空间可视化
function VectorSpaceViz() {
  const svgRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const W = 420, H = 300

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: 20,
    }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 4 }}>
        词嵌入空间（降维示意）
      </div>
      <div style={{ fontSize: 11, color: '#3a3a50', marginBottom: 12 }}>
        语义相似的词在向量空间中聚集在一起（真实模型为 4096+ 维，此处为 2D 降维示意）
      </div>
      <svg
        ref={svgRef}
        width={W} height={H}
        style={{ background: '#080810', borderRadius: 8, cursor: 'crosshair' }}
      >
        {/* 网格 */}
        {[0.25, 0.5, 0.75].map(t => (
          <React.Fragment key={t}>
            <line x1={t * W} y1={0} x2={t * W} y2={H} stroke="#1a1a2e" strokeWidth={1} />
            <line x1={0} y1={t * H} x2={W} y2={t * H} stroke="#1a1a2e" strokeWidth={1} />
          </React.Fragment>
        ))}

        {/* 连接线（同组词之间的语义关系） */}
        {WORD_VECTORS_2D.flatMap((w1, i) =>
          WORD_VECTORS_2D.slice(i + 1).map((w2, j) => {
            if (w1.group !== w2.group) return null
            const x1 = w1.x * W, y1 = (1 - w1.y) * H
            const x2 = w2.x * W, y2 = (1 - w2.y) * H
            return (
              <line key={`${i}-${j}`}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={w1.color} strokeWidth={0.5} opacity={0.2}
              />
            )
          })
        )}

        {/* 词点 */}
        {WORD_VECTORS_2D.map((w, i) => {
          const cx = w.x * W
          const cy = (1 - w.y) * H
          const isHov = hovered === i
          return (
            <g key={i}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}
            >
              <circle cx={cx} cy={cy} r={isHov ? 7 : 5}
                fill={w.color} opacity={isHov ? 1 : 0.8}
                style={{ transition: 'r 0.15s' }}
              />
              <circle cx={cx} cy={cy} r={isHov ? 14 : 0}
                fill={w.color} opacity={0.2}
              />
              <text x={cx + 8} y={cy + 4}
                fontSize={isHov ? 11 : 10}
                fill={isHov ? '#e2e8f0' : '#64748b'}
                style={{ userSelect: 'none', transition: 'font-size 0.15s' }}
              >
                {w.word}
              </text>
            </g>
          )
        })}
      </svg>

      {/* 图例 */}
      <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 11 }}>
        {[
          { label: '架构组件', color: '#6366f1' },
          { label: '数学运算', color: '#10b981' },
          { label: '训练相关', color: '#f59e0b' },
          { label: '语言概念', color: '#e879f9' },
        ].map(g => (
          <div key={g.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: g.color }} />
            <span style={{ color: '#64748b' }}>{g.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// 向量维度展示
function VectorDimViz() {
  const [selectedWord, setSelectedWord] = useState('attention')
  const words = ['attention', 'matrix', 'training', 'token']

  // 每个词的 mock 特征向量（32维，展示用）
  const getVector = (word) => {
    const seed = word.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
    return Array.from({ length: 32 }, (_, i) => {
      const v = Math.sin(seed * (i + 1) * 0.37) * Math.cos(i * 0.5 + seed * 0.1)
      return Math.max(-1, Math.min(1, v))
    })
  }

  const vec = getVector(selectedWord)
  const maxV = Math.max(...vec.map(Math.abs))

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: 20,
    }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 12 }}>
        词向量可视化（32维示例）
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {words.map(w => (
          <button
            key={w}
            onClick={() => setSelectedWord(w)}
            style={{
              padding: '5px 12px',
              background: w === selectedWord ? '#6366f1' : '#1a1a24',
              border: `1px solid ${w === selectedWord ? '#6366f1' : '#3a3a50'}`,
              borderRadius: 20,
              color: w === selectedWord ? '#fff' : '#64748b',
              fontSize: 12,
              cursor: 'pointer',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            "{w}"
          </button>
        ))}
      </div>

      {/* 热图 */}
      <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginBottom: 8 }}>
        {vec.map((v, i) => {
          const intensity = Math.abs(v) / maxV
          const positive = v >= 0
          const alpha = Math.floor(intensity * 200)
          const hex = alpha.toString(16).padStart(2, '0')
          return (
            <div
              key={i}
              title={`dim ${i}: ${v.toFixed(4)}`}
              style={{
                width: 22, height: 22,
                background: positive ? `#6366f1${hex}` : `#ef4444${hex}`,
                border: `1px solid ${positive ? '#6366f130' : '#ef444430'}`,
                borderRadius: 3,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 8,
                color: intensity > 0.5 ? '#e2e8f0' : '#3a3a50',
                fontFamily: 'JetBrains Mono, monospace',
                cursor: 'default',
              }}
            >
              {i}
            </div>
          )
        })}
      </div>

      <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#64748b' }}>
        <span>■ 正值（<span style={{ color: '#818cf8' }}>蓝色</span>）</span>
        <span>■ 负值（<span style={{ color: '#f87171' }}>红色</span>）</span>
        <span>颜色深度 = 绝对值大小</span>
      </div>

      <div style={{
        marginTop: 12,
        padding: '8px 12px',
        background: '#1a1a24',
        borderRadius: 8,
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 11,
        color: '#64748b',
      }}>
        <span style={{ color: '#818cf8' }}>[</span>
        {vec.slice(0, 8).map((v, i) => (
          <span key={i} style={{ color: v >= 0 ? '#a5b4fc' : '#f87171' }}>
            {v.toFixed(3)}{i < 7 ? ', ' : ''}
          </span>
        ))}
        <span style={{ color: '#64748b' }}> ... </span>
        <span style={{ color: '#818cf8' }}>]</span>
        <span style={{ color: '#3a3a50' }}> // shape: [4096] (真实模型)</span>
      </div>
    </div>
  )
}

export default function EmbeddingChapter() {
  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      {/* 标题 */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          嵌入层 (Embedding Layer)
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          将离散的 Token ID 映射为<b style={{ color: '#22d3ee' }}>连续的高维向量</b>，并加入位置信息，这是模型理解语言的基础
        </p>
      </div>

      {/* 概念流程 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
        display: 'flex',
        alignItems: 'center',
        gap: 0,
        overflow: 'hidden',
      }}>
        {[
          { label: '"transformer"', sub: '原始文本', color: '#94a3b8', arrow: true },
          { label: '23847', sub: 'Token ID', color: '#8b5cf6', arrow: true },
          { label: '[0.23, -0.41, ...]', sub: '嵌入向量 (4096维)', color: '#06b6d4', arrow: true },
          { label: '+ RoPE(pos=5)', sub: '加入位置编码', color: '#6366f1', arrow: true },
          { label: 'x₅ ∈ ℝ⁴⁰⁹⁶', sub: '最终输入向量', color: '#10b981', arrow: false },
        ].map((step, i) => (
          <React.Fragment key={i}>
            <div style={{
              flex: 1,
              background: `${step.color}12`,
              border: `1px solid ${step.color}30`,
              borderRadius: 10,
              padding: '12px 14px',
              textAlign: 'center',
            }}>
              <div style={{
                fontSize: 12,
                fontFamily: 'JetBrains Mono, monospace',
                color: step.color,
                marginBottom: 4,
              }}>
                {step.label}
              </div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{step.sub}</div>
            </div>
            {step.arrow && (
              <div style={{ padding: '0 6px', color: '#3a3a50', fontSize: 16 }}>→</div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* 三个可视化 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        <VectorDimViz />
        <RoPEViz />
      </div>

      <VectorSpaceViz />

      {/* 关键概念 */}
      <div style={{
        marginTop: 24,
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 20,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          📐 关键数学概念
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {[
            {
              title: 'Token Embedding',
              formula: 'E = Embedding_Matrix[token_id]',
              desc: '词表大小为 V，嵌入矩阵 W_E ∈ ℝ^{V×d}，查表操作，可学习参数。',
              color: '#8b5cf6',
            },
            {
              title: 'RoPE 旋转位置编码',
              formula: 'θᵢ = pos / 10000^(2i/d)',
              desc: '在 attention 计算时将旋转矩阵 R(θ) 应用到 Q, K，隐式编码相对位置。',
              color: '#06b6d4',
            },
          ].map(item => (
            <div key={item.title} style={{
              background: '#1a1a24',
              border: `1px solid ${item.color}20`,
              borderRadius: 10,
              padding: 16,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', marginBottom: 8 }}>{item.title}</div>
              <div style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 12,
                color: item.color,
                background: '#0d0d14',
                borderRadius: 6,
                padding: '6px 10px',
                marginBottom: 8,
              }}>
                {item.formula}
              </div>
              <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
