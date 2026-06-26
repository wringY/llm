import React, { useState, useCallback } from 'react'
import { useApi } from '../../hooks/useApi.js'

// 颜色映射：0→深色，1→亮色
function heatColor(v) {
  const t = Math.max(0, Math.min(1, v))
  const r = Math.round(99 + t * (167 - 99))
  const g = Math.round(102 + t * (139 - 102))
  const b = Math.round(241 + t * (30 - 241))
  return `rgb(${r},${g},${b})`
}

// 注意力热图组件
function AttentionHeatmap({ tokens, weights, title, colorFn }) {
  const [tooltip, setTooltip] = useState(null)
  const n = tokens.length
  const cellSize = Math.min(44, Math.floor(340 / n))

  return (
    <div>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>{title}</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{
          borderCollapse: 'collapse',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 11,
        }}>
          <thead>
            <tr>
              <td style={{ width: 50 }} />
              {tokens.map((t, j) => (
                <th key={j} style={{
                  width: cellSize,
                  height: 32,
                  textAlign: 'center',
                  color: '#64748b',
                  fontWeight: 400,
                  padding: '0 2px',
                  verticalAlign: 'bottom',
                  fontSize: 10,
                }}>
                  <div style={{
                    transform: 'rotate(-45deg)',
                    transformOrigin: 'bottom left',
                    whiteSpace: 'nowrap',
                    color: '#94a3b8',
                  }}>
                    {t.length > 4 ? t.slice(0, 4) : t}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weights.map((row, i) => (
              <tr key={i}>
                <td style={{
                  paddingRight: 8,
                  color: '#94a3b8',
                  textAlign: 'right',
                  fontSize: 10,
                  whiteSpace: 'nowrap',
                }}>
                  {tokens[i].length > 5 ? tokens[i].slice(0, 5) : tokens[i]}
                </td>
                {row.map((v, j) => {
                  const c = colorFn ? colorFn(v, i, j) : heatColor(v)
                  const isHov = tooltip?.i === i && tooltip?.j === j
                  return (
                    <td key={j}
                      style={{
                        width: cellSize,
                        height: cellSize,
                        background: v === null ? '#1a1a2e' : c,
                        border: isHov ? '1.5px solid #e2e8f0' : '1px solid #0a0a0f',
                        cursor: 'default',
                        textAlign: 'center',
                        fontSize: 9,
                        color: v > 0.5 ? '#fff' : 'transparent',
                        position: 'relative',
                        transition: 'transform 0.1s',
                        transform: isHov ? 'scale(1.15)' : 'scale(1)',
                      }}
                      onMouseEnter={() => setTooltip({ i, j, v })}
                      onMouseLeave={() => setTooltip(null)}
                      title={v !== null ? `weight: ${typeof v === 'number' ? v.toFixed(4) : v}` : 'masked'}
                    >
                      {isHov && v !== null && (
                        <span style={{ fontSize: 8, color: '#fff', fontWeight: 700 }}>
                          {typeof v === 'number' ? v.toFixed(2) : 'M'}
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tooltip && (
        <div style={{
          marginTop: 6,
          fontSize: 11,
          color: '#94a3b8',
          fontFamily: 'JetBrains Mono, monospace',
        }}>
          {tokens[tooltip.i]} → {tokens[tooltip.j]}：
          <span style={{ color: '#818cf8' }}> {typeof tooltip.v === 'number' ? tooltip.v.toFixed(4) : '(masked)'}</span>
        </div>
      )}
    </div>
  )
}

// 矩阵小型可视化
function MiniMatrix({ data, label, color, size = 40 }) {
  if (!data || !data.length) return null
  const rows = data.length
  const cols = data[0].length
  const cellW = Math.min(size, Math.floor(200 / cols))
  const cellH = Math.min(size, Math.floor(160 / rows))

  const maxV = Math.max(...data.flat().map(v => typeof v === 'number' ? Math.abs(v) : 0)) || 1

  return (
    <div>
      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{label}</div>
      <div style={{ display: 'inline-block', border: '1px solid #2a2a3a', borderRadius: 4, overflow: 'hidden' }}>
        {data.map((row, i) => (
          <div key={i} style={{ display: 'flex' }}>
            {row.map((v, j) => {
              const val = typeof v === 'number' ? v : 0
              const intensity = Math.abs(val) / maxV
              const alpha = Math.round(intensity * 160)
              const hex = alpha.toString(16).padStart(2, '0')
              const bg = val >= 0 ? `${color}${hex}` : `#ef4444${hex}`
              return (
                <div key={j} style={{
                  width: cellW,
                  height: cellH,
                  background: bg,
                  border: '0.5px solid #0a0a0f',
                }} />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// 步骤说明卡片
function StepCard({ step, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        padding: '12px 14px',
        background: active ? '#6366f115' : '#1a1a24',
        border: `1px solid ${active ? '#6366f1' : '#2a2a3a'}`,
        borderRadius: 10,
        cursor: 'pointer',
        textAlign: 'left',
        width: '100%',
        transition: 'all 0.15s',
      }}
    >
      <div style={{
        width: 26, height: 26,
        borderRadius: '50%',
        background: active ? '#6366f1' : '#2a2a3a',
        color: active ? '#fff' : '#64748b',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 12, fontWeight: 700,
        flexShrink: 0,
        transition: 'all 0.15s',
      }}>
        {step.id}
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: active ? '#e2e8f0' : '#94a3b8', marginBottom: 2 }}>
          {step.name}
        </div>
        <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>{step.description}</div>
        {active && (
          <div style={{
            marginTop: 6,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
            color: '#818cf8',
            background: '#0d0d14',
            borderRadius: 4,
            padding: '4px 8px',
          }}>
            {step.formula}
          </div>
        )}
      </div>
    </button>
  )
}

const DEFAULT_TOKENS = ['大', '语', '言', '模', '型']
const DEFAULT_WEIGHTS = [
  [0.60, 0.20, 0.10, 0.07, 0.03],
  [0.15, 0.55, 0.18, 0.08, 0.04],
  [0.08, 0.12, 0.52, 0.20, 0.08],
  [0.05, 0.08, 0.15, 0.58, 0.14],
  [0.03, 0.05, 0.10, 0.18, 0.64],
]

export default function AttentionChapter() {
  const { post, loading, error } = useApi()
  const [tokens, setTokens] = useState(DEFAULT_TOKENS)
  const [inputText, setInputText] = useState('大 语 言 模 型')
  const [attnData, setAttnData] = useState(null)
  const [stepsData, setStepsData] = useState(null)
  const [activeStep, setActiveStep] = useState(0)
  const [activeHead, setActiveHead] = useState(0)
  const [view, setView] = useState('heatmap')  // 'heatmap' | 'steps' | 'compare'

  const handleCompute = useCallback(async () => {
    const toks = inputText.trim().split(/\s+/).filter(Boolean).slice(0, 8)
    setTokens(toks)
    try {
      const [attn, steps] = await Promise.all([
        post('/attention', { tokens: toks, num_heads: 4, causal: true }),
        post('/attention/steps', { tokens: toks, num_heads: 4, causal: true }),
      ])
      setAttnData(attn)
      setStepsData(steps)
    } catch (e) {
      console.error(e)
    }
  }, [inputText, post])

  const currentWeights = attnData
    ? attnData.attention_weights[activeHead]
    : DEFAULT_WEIGHTS

  const currentTokens = attnData ? attnData.tokens : DEFAULT_TOKENS

  const stepItems = stepsData?.steps || []
  const currentStepData = stepItems[activeStep]

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      {/* 标题 */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          注意力机制 (Self-Attention)
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          Transformer 的核心：每个 token 通过<b style={{ color: '#38bdf8' }}>查询(Q)、键(K)、值(V)</b>三种视角与其他 token 交互
        </p>
      </div>

      {/* 视图切换 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[
          { id: 'heatmap', label: '🔥 注意力热图' },
          { id: 'steps', label: '📽️ 分步计算' },
          { id: 'compare', label: '⚖️ MHA vs GQA' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setView(tab.id)}
            style={{
              padding: '8px 18px',
              background: view === tab.id ? '#0ea5e9' : '#1a1a24',
              border: `1px solid ${view === tab.id ? '#0ea5e9' : '#3a3a50'}`,
              borderRadius: 8,
              color: view === tab.id ? '#fff' : '#64748b',
              fontSize: 13,
              fontWeight: view === tab.id ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 输入区 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 12,
        padding: '14px 18px',
        marginBottom: 24,
        display: 'flex',
        gap: 10,
        alignItems: 'center',
      }}>
        <div style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>输入 tokens（空格分隔）：</div>
        <input
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCompute()}
          placeholder="大 语 言 模 型 最多8个"
          style={{
            flex: 1,
            background: '#1a1a24',
            border: '1px solid #3a3a50',
            borderRadius: 6,
            padding: '7px 12px',
            color: '#e2e8f0',
            fontSize: 13,
            outline: 'none',
            fontFamily: 'JetBrains Mono, monospace',
          }}
        />
        <button
          onClick={handleCompute}
          disabled={loading}
          style={{
            padding: '8px 18px',
            background: loading ? '#2a2a3a' : '#0ea5e9',
            border: 'none',
            borderRadius: 8,
            color: '#fff',
            fontSize: 13,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {loading ? '计算中...' : '▶ 计算 Attention'}
        </button>
      </div>

      {/* === 热图视图 === */}
      {view === 'heatmap' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* 热图 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 24,
          }}>
            {/* 头选择 */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 16, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>注意力头：</span>
              {(attnData ? Array.from({ length: attnData.num_heads }, (_, i) => i) : [0, 1, 2, 3]).map(h => (
                <button
                  key={h}
                  onClick={() => setActiveHead(h)}
                  style={{
                    padding: '4px 10px',
                    background: h === activeHead ? '#0ea5e9' : '#1a1a24',
                    border: `1px solid ${h === activeHead ? '#0ea5e9' : '#3a3a50'}`,
                    borderRadius: 20,
                    color: h === activeHead ? '#fff' : '#64748b',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  Head {h}
                </button>
              ))}
            </div>

            <AttentionHeatmap
              tokens={currentTokens}
              weights={currentWeights}
              title={`Head ${activeHead} 的注意力权重（因果掩码，行 = query，列 = key）`}
            />

            <div style={{
              marginTop: 12,
              padding: '8px 12px',
              background: '#1a1a24',
              borderRadius: 8,
              fontSize: 11,
              color: '#64748b',
              lineHeight: 1.5,
            }}>
              每行之和 = 1.0，颜色越深表示该 query 对该 key 的关注度越高。
              对角线以下的位置因因果掩码而为 0（未来 token 不可见）。
            </div>

            {/* 颜色条 */}
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10, color: '#64748b' }}>低</span>
              <div style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                background: 'linear-gradient(to right, #111118, #6366f1, #818cf8)',
              }} />
              <span style={{ fontSize: 10, color: '#64748b' }}>高</span>
            </div>
          </div>

          {/* 公式与解释 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{
              background: '#111118',
              border: '1px solid #2a2a3a',
              borderRadius: 16,
              padding: 20,
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
                核心公式
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Q, K, V 投影', formula: 'Q=XWᵩ, K=XWₖ, V=XWᵥ', color: '#8b5cf6' },
                  { label: '点积注意力分数', formula: 'scores = QKᵀ / √dₖ', color: '#0ea5e9' },
                  { label: '因果掩码', formula: 'scores[i,j] = -∞ (j > i)', color: '#ef4444' },
                  { label: 'Softmax 归一化', formula: 'weights = softmax(scores)', color: '#10b981' },
                  { label: '加权输出', formula: 'output = weights · V', color: '#f59e0b' },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{
                      width: 4, height: 30, borderRadius: 2,
                      background: item.color, flexShrink: 0,
                    }} />
                    <div>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>{item.label}</div>
                      <div style={{
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize: 12,
                        color: item.color,
                      }}>
                        {item.formula}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 统计 */}
            {attnData && (
              <div style={{
                background: '#111118',
                border: '1px solid #2a2a3a',
                borderRadius: 16,
                padding: 20,
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 12 }}>
                  计算统计
                </div>
                {[
                  { k: '序列长度', v: attnData.seq_len },
                  { k: '模型维度', v: attnData.d_model },
                  { k: '注意力头数', v: attnData.num_heads },
                  { k: '每头维度', v: attnData.head_dim },
                  { k: '缩放因子', v: `√${attnData.head_dim} ≈ ${attnData.scale.toFixed(2)}` },
                  { k: 'FLOPs (Attention)', v: `~${(2 * attnData.seq_len ** 2 * attnData.d_model / 1e6).toFixed(2)}M` },
                ].map(row => (
                  <div key={row.k} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                    borderBottom: '1px solid #1a1a24',
                    fontSize: 12,
                  }}>
                    <span style={{ color: '#64748b' }}>{row.k}</span>
                    <span style={{ color: '#a5b4fc', fontFamily: 'JetBrains Mono, monospace' }}>{row.v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === 分步计算视图 === */}
      {view === 'steps' && (
        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20 }}>
          {/* 步骤列表 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(stepsData?.steps || [
              { id: 1, name: '输入投影 (Q, K, V)', description: '通过线性变换得到查询、键、值矩阵', formula: 'Q=XWᵩ, K=XWₖ, V=XWᵥ' },
              { id: 2, name: '计算注意力分数', description: 'Q 与 K 的转置做点积', formula: 'scores = Q · Kᵀ' },
              { id: 3, name: '缩放', description: '防止点积值过大', formula: 'scores /= √dₖ' },
              { id: 4, name: '因果掩码', description: '遮盖未来位置', formula: 'mask future positions' },
              { id: 5, name: 'Softmax', description: '归一化为概率', formula: 'weights = softmax(scores)' },
              { id: 6, name: '加权输出', description: '用权重聚合 V', formula: 'output = weights · V' },
            ]).map((step, i) => (
              <StepCard
                key={step.id}
                step={step}
                active={activeStep === i}
                onClick={() => setActiveStep(i)}
              />
            ))}
          </div>

          {/* 步骤详情 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 24,
          }}>
            {currentStepData ? (
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0', marginBottom: 4 }}>
                  步骤 {currentStepData.id}：{currentStepData.name}
                </div>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
                  {currentStepData.description}
                </div>
                <div style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: 13,
                  color: '#818cf8',
                  background: '#0d0d14',
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 20,
                }}>
                  {currentStepData.formula}
                </div>

                {/* 数据矩阵展示 */}
                {currentStepData.data?.matrix && (
                  <MiniMatrix
                    data={currentStepData.data.matrix}
                    label={`输出矩阵 (${currentStepData.data.matrix.length}×${currentStepData.data.matrix[0]?.length})`}
                    color="#6366f1"
                    size={32}
                  />
                )}
                {currentStepData.data?.Q && (
                  <div style={{ display: 'flex', gap: 16 }}>
                    <MiniMatrix data={currentStepData.data.Q} label="Q 矩阵" color="#8b5cf6" size={28} />
                    <MiniMatrix data={currentStepData.data.K} label="K 矩阵" color="#0ea5e9" size={28} />
                    <MiniMatrix data={currentStepData.data.V} label="V 矩阵" color="#10b981" size={28} />
                  </div>
                )}

                {/* 步骤说明 */}
                {activeStep === 3 && (
                  <div style={{
                    marginTop: 16,
                    padding: '12px',
                    background: '#ef444410',
                    border: '1px solid #ef444430',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#fca5a5',
                  }}>
                    🔒 因果掩码确保生成时每个 token 只能看到它之前的 token（包括自己）。
                    上三角部分设为 -∞，经过 softmax 后变为 0，即完全不关注未来。
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: '#3a3a50', fontSize: 14 }}>
                请先点击左侧步骤，或点击「计算 Attention」按钮获取真实数据
              </div>
            )}
          </div>
        </div>
      )}

      {/* === MHA vs GQA 对比视图 === */}
      {view === 'compare' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            {[
              {
                name: 'Multi-Head Attention (MHA)',
                used: 'GPT-2, 早期模型',
                color: '#8b5cf6',
                numQ: 8, numK: 8, numV: 8,
                kvCache: '8 × seqlen × d_head × 2',
                desc: '每个注意力头都有独立的 Q, K, V 矩阵。KV Cache 内存需求大。',
              },
              {
                name: 'Grouped Query Attention (GQA)',
                used: 'Claude, LLaMA-2 70B, Mistral',
                color: '#0ea5e9',
                numQ: 8, numK: 2, numV: 2,
                kvCache: '2 × seqlen × d_head × 2（减少4x）',
                desc: '多个 Q 头共享一组 K, V 头。在保持多头表达能力的同时大幅减少 KV Cache。',
              },
            ].map(arch => (
              <div key={arch.name} style={{
                background: '#111118',
                border: `1px solid ${arch.color}30`,
                borderRadius: 16,
                padding: 20,
              }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>{arch.name}</div>
                <div style={{ fontSize: 12, color: arch.color, marginBottom: 16 }}>使用模型：{arch.used}</div>

                {/* 头结构可视化 */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>Query/Key/Value 头结构：</div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    {[
                      { label: 'Q Heads', count: arch.numQ, color: '#8b5cf6' },
                      { label: 'K Heads', count: arch.numK, color: '#0ea5e9' },
                      { label: 'V Heads', count: arch.numV, color: '#10b981' },
                    ].map(({ label, count, color }) => (
                      <div key={label} style={{ flex: 1 }}>
                        <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>{label}</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          {Array.from({ length: count }, (_, i) => (
                            <div key={i} style={{
                              height: 14,
                              background: `${color}30`,
                              border: `1px solid ${color}50`,
                              borderRadius: 3,
                              fontSize: 9,
                              color,
                              display: 'flex',
                              alignItems: 'center',
                              paddingLeft: 4,
                              fontFamily: 'JetBrains Mono, monospace',
                            }}>
                              H{i}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8, lineHeight: 1.5 }}>
                  {arch.desc}
                </div>

                <div style={{
                  padding: '8px 12px',
                  background: `${arch.color}10`,
                  border: `1px solid ${arch.color}20`,
                  borderRadius: 8,
                  fontSize: 11,
                  color: arch.color,
                  fontFamily: 'JetBrains Mono, monospace',
                }}>
                  KV Cache: {arch.kvCache}
                </div>
              </div>
            ))}
          </div>

          {/* MQA 也展示一下 */}
          <div style={{
            background: '#111118',
            border: '1px solid #34d39930',
            borderRadius: 16,
            padding: 20,
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>
              Multi-Query Attention (MQA)
            </div>
            <div style={{ fontSize: 12, color: '#34d399', marginBottom: 12 }}>使用模型：DeepSeek, 早期 Falcon</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
              极端情况：全部 Q 头共享 <b style={{ color: '#34d399' }}>1 个</b> K, V 头。KV Cache 减少最多（num_heads 倍），
              但质量可能略有下降。DeepSeek 则进一步演进为 MLA 用低秩压缩。
            </div>

            {/* 三种方式对比表 */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #2a2a3a' }}>
                  {['方式', 'Q 头数', 'KV 头数', 'KV Cache 大小', '推理速度', '质量'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { name: 'MHA', q: 'H', kv: 'H', cache: 'H × d × 2', speed: '慢', quality: '最高', color: '#8b5cf6' },
                  { name: 'GQA', q: 'H', kv: 'G (G<H)', cache: 'G × d × 2', speed: '快', quality: '高', color: '#0ea5e9' },
                  { name: 'MQA', q: 'H', kv: '1', cache: '1 × d × 2', speed: '最快', quality: '较高', color: '#34d399' },
                ].map((row, i) => (
                  <tr key={row.name} style={{
                    borderBottom: '1px solid #1a1a24',
                    background: i % 2 === 0 ? 'transparent' : '#0d0d14',
                  }}>
                    <td style={{ padding: '8px 12px', fontWeight: 700, color: row.color }}>{row.name}</td>
                    <td style={{ padding: '8px 12px', color: '#a5b4fc', fontFamily: 'monospace' }}>{row.q}</td>
                    <td style={{ padding: '8px 12px', color: '#a5b4fc', fontFamily: 'monospace' }}>{row.kv}</td>
                    <td style={{ padding: '8px 12px', color: '#67e8f9', fontFamily: 'monospace' }}>{row.cache}</td>
                    <td style={{ padding: '8px 12px', color: '#94a3b8' }}>{row.speed}</td>
                    <td style={{ padding: '8px 12px', color: '#94a3b8' }}>{row.quality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
