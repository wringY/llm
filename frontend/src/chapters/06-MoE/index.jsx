import React, { useState, useCallback, useEffect } from 'react'
import { useApi } from '../../hooks/useApi.js'

const EXPERT_COLORS = [
  '#6366f1', '#8b5cf6', '#06b6d4', '#10b981',
  '#f59e0b', '#ef4444', '#e879f9', '#0ea5e9',
]
const EXPERT_NAMES = [
  '语言专家', '代码专家', '数学专家', '推理专家',
  '摘要专家', '翻译专家', '创意专家', '事实专家',
]

function ExpertGrid({ numExperts, loads, idealLoad, tokenRouting, selectedToken }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
        专家负载分布（激活次数 / 理想均匀负载）
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${Math.min(4, numExperts)}, 1fr)`,
        gap: 10,
      }}>
        {Array.from({ length: numExperts }, (_, i) => {
          const load = loads ? loads[i] : 0
          const isSelected = selectedToken !== null && tokenRouting?.[selectedToken]?.selected_experts?.includes(i)
          const color = EXPERT_COLORS[i % EXPERT_COLORS.length]
          const loadRatio = idealLoad > 0 ? load / idealLoad : 0
          const barH = Math.min(100, loadRatio * 40)

          return (
            <div key={i} style={{
              background: isSelected ? `${color}25` : '#1a1a24',
              border: `${isSelected ? '2px' : '1px'} solid ${isSelected ? color : color + '30'}`,
              borderRadius: 10,
              padding: '10px 12px',
              transition: 'all 0.3s',
              boxShadow: isSelected ? `0 0 16px ${color}40` : 'none',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <div style={{
                  width: 8, height: 8,
                  borderRadius: 4,
                  background: color,
                  boxShadow: isSelected ? `0 0 8px ${color}` : 'none',
                }} />
                <span style={{ fontSize: 11, color: isSelected ? color : '#64748b', fontWeight: isSelected ? 600 : 400 }}>
                  {EXPERT_NAMES[i % EXPERT_NAMES.length]}
                </span>
              </div>

              {/* 负载条 */}
              <div style={{
                height: 36,
                background: '#0d0d14',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'flex-end',
                overflow: 'hidden',
                marginBottom: 4,
              }}>
                <div style={{
                  width: '100%',
                  height: `${Math.max(4, barH)}%`,
                  background: isSelected ? color : color + '50',
                  borderRadius: '4px 4px 0 0',
                  transition: 'height 0.5s ease',
                }} />
              </div>

              <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'JetBrains Mono, monospace' }}>
                {load} 次 / 理想 {idealLoad.toFixed(1)}
              </div>
              {isSelected && (
                <div style={{
                  marginTop: 4,
                  fontSize: 10,
                  color: color,
                  fontWeight: 600,
                }}>
                  ← 当前 token
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function RouterViz({ tokenRouting, selectedToken, onSelectToken }) {
  if (!tokenRouting) return null

  return (
    <div>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
        每个 token 的路由分配（点击 token 查看详情）
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {tokenRouting.map((item, i) => {
          const isSelected = selectedToken === i
          return (
            <div
              key={i}
              onClick={() => onSelectToken(isSelected ? null : i)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 12px',
                background: isSelected ? '#1a1a2e' : '#1a1a24',
                border: `1px solid ${isSelected ? '#6366f1' : '#2a2a3a'}`,
                borderRadius: 8,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {/* Token */}
              <div style={{
                minWidth: 60,
                padding: '3px 8px',
                background: '#6366f115',
                border: '1px solid #6366f130',
                borderRadius: 4,
                fontSize: 12,
                color: '#818cf8',
                fontFamily: 'JetBrains Mono, monospace',
                textAlign: 'center',
              }}>
                {item.token}
              </div>

              {/* 箭头 */}
              <span style={{ color: '#3a3a50', fontSize: 14 }}>→</span>

              {/* 选中的专家 */}
              <div style={{ display: 'flex', gap: 6, flex: 1 }}>
                {item.selected_experts.map((expertIdx, j) => {
                  const color = EXPERT_COLORS[expertIdx % EXPERT_COLORS.length]
                  const weight = item.expert_weights[j]
                  return (
                    <div key={j} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 8px',
                      background: `${color}20`,
                      border: `1px solid ${color}40`,
                      borderRadius: 4,
                      fontSize: 11,
                    }}>
                      <div style={{ width: 6, height: 6, borderRadius: 3, background: color }} />
                      <span style={{ color }}>Expert {expertIdx}</span>
                      <span style={{ color: '#64748b' }}>({(weight * 100).toFixed(0)}%)</span>
                    </div>
                  )
                })}
              </div>

              {/* 概率条 */}
              <div style={{
                display: 'flex',
                gap: 2,
                alignItems: 'flex-end',
                height: 24,
                width: 80,
              }}>
                {item.expert_probs.map((p, j) => (
                  <div key={j} style={{
                    flex: 1,
                    height: `${Math.max(2, p * 100)}%`,
                    background: item.selected_experts.includes(j)
                      ? EXPERT_COLORS[j % EXPERT_COLORS.length]
                      : EXPERT_COLORS[j % EXPERT_COLORS.length] + '30',
                    borderRadius: '1px 1px 0 0',
                    transition: 'height 0.3s',
                  }} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function MoEChapter() {
  const { post, get, loading } = useApi()
  const [tokens, setTokens] = useState(['大', '语', '言', '模', '型', '训', '练'])
  const [inputText, setInputText] = useState('大 语 言 模 型 训 练')
  const [numExperts, setNumExperts] = useState(8)
  const [topK, setTopK] = useState(2)
  const [moeData, setMoeData] = useState(null)
  const [vsData, setVsData] = useState(null)
  const [selectedToken, setSelectedToken] = useState(null)

  const handleCompute = useCallback(async () => {
    const toks = inputText.trim().split(/\s+/).filter(Boolean).slice(0, 12)
    setTokens(toks)
    try {
      const [moe, vs] = await Promise.all([
        post('/moe', { tokens: toks, num_experts: numExperts, top_k: topK }),
        get('/moe/vs-dense', { num_experts: numExperts, top_k: topK }),
      ])
      setMoeData(moe)
      setVsData(vs)
      setSelectedToken(null)
    } catch (e) {
      console.error(e)
    }
  }, [inputText, numExperts, topK, post, get])

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          混合专家模型 (MoE)
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          DeepSeek 的核心创新：用<b style={{ color: '#fbbf24' }}>稀疏激活</b>替代密集 FFN——大参数量，低计算量
        </p>
      </div>

      {/* 概念对比 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {[
          {
            title: 'Dense FFN（标准）',
            color: '#64748b',
            desc: '每个 token 都经过同一个 FFN，所有参数都参与计算',
            formula: 'output = FFN(x)    // 100% 参数激活',
            badge: '计算密集',
          },
          {
            title: 'MoE FFN（混合专家）',
            color: '#f59e0b',
            desc: '每个 token 由 Router 分配给少数几个专家，其他专家不参与计算',
            formula: `output = Σ wᵢ · Expert_i(x)  // 仅 top-${topK} 激活`,
            badge: '稀疏激活',
          },
        ].map(item => (
          <div key={item.title} style={{
            background: '#111118',
            border: `1px solid ${item.color}30`,
            borderRadius: 14,
            padding: 18,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: item.color }}>{item.title}</div>
              <span style={{
                padding: '2px 8px',
                background: `${item.color}20`,
                border: `1px solid ${item.color}40`,
                borderRadius: 20,
                fontSize: 10,
                color: item.color,
              }}>{item.badge}</span>
            </div>
            <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6, margin: 0, marginBottom: 10 }}>
              {item.desc}
            </p>
            <div style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              color: item.color,
              background: '#0d0d14',
              borderRadius: 6,
              padding: '6px 10px',
            }}>
              {item.formula}
            </div>
          </div>
        ))}
      </div>

      {/* 控制面板 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 12,
        padding: '14px 18px',
        marginBottom: 24,
        display: 'flex',
        gap: 16,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}>
        <input
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          placeholder="tokens（空格分隔）"
          style={{
            flex: 1, minWidth: 200,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>专家数</span>
          <select
            value={numExperts}
            onChange={e => setNumExperts(Number(e.target.value))}
            style={{
              background: '#1a1a24',
              border: '1px solid #3a3a50',
              borderRadius: 6,
              padding: '6px 10px',
              color: '#e2e8f0',
              fontSize: 12,
              outline: 'none',
            }}
          >
            {[4, 8, 16].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: '#64748b' }}>TopK</span>
          <select
            value={topK}
            onChange={e => setTopK(Number(e.target.value))}
            style={{
              background: '#1a1a24',
              border: '1px solid #3a3a50',
              borderRadius: 6,
              padding: '6px 10px',
              color: '#e2e8f0',
              fontSize: 12,
              outline: 'none',
            }}
          >
            {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <button
          onClick={handleCompute}
          disabled={loading}
          style={{
            padding: '8px 20px',
            background: loading ? '#2a2a3a' : '#f59e0b',
            border: 'none',
            borderRadius: 8,
            color: '#000',
            fontSize: 13,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '路由中...' : '🧩 计算路由'}
        </button>
      </div>

      {/* 路由结果 */}
      {moeData && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 20,
          }}>
            <RouterViz
              tokenRouting={moeData.token_routing}
              selectedToken={selectedToken}
              onSelectToken={setSelectedToken}
            />
          </div>
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 20,
          }}>
            <ExpertGrid
              numExperts={moeData.num_experts}
              loads={moeData.expert_loads}
              idealLoad={moeData.ideal_load}
              tokenRouting={moeData.token_routing}
              selectedToken={selectedToken}
            />
            <div style={{
              marginTop: 12,
              padding: '8px 12px',
              background: '#1a1a24',
              borderRadius: 8,
              fontSize: 11,
              color: '#64748b',
            }}>
              负载均衡系数：<span style={{ color: '#fbbf24' }}>{(moeData.load_imbalance * 100).toFixed(1)}%</span>
              （越低越均衡，训练时通过辅助损失控制）
            </div>
          </div>
        </div>
      )}

      {/* Dense vs MoE 对比 */}
      {vsData && (
        <div style={{
          background: '#111118',
          border: '1px solid #2a2a3a',
          borderRadius: 16,
          padding: 24,
          marginBottom: 24,
        }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
            ⚡ Dense vs MoE 效率对比
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            {[
              {
                label: '总参数量',
                value: `${(vsData.total_params_moe / 1e9).toFixed(1)}B`,
                sub: 'MoE 全部参数',
                color: '#f59e0b',
              },
              {
                label: '激活参数',
                value: `${(vsData.activated_params / 1e9).toFixed(2)}B`,
                sub: `仅 ${(vsData.activation_ratio * 100).toFixed(1)}% 参与计算`,
                color: '#10b981',
              },
              {
                label: 'FLOPs 比率',
                value: `${(vsData.flops_ratio * 100).toFixed(1)}%`,
                sub: '相比同维度 Dense',
                color: '#0ea5e9',
              },
              {
                label: '参数利用率',
                value: `${(vsData.activation_ratio * 100).toFixed(1)}%`,
                sub: `top-${vsData.top_k} / ${vsData.num_experts} 专家`,
                color: '#6366f1',
              },
            ].map(stat => (
              <div key={stat.label} style={{
                background: `${stat.color}10`,
                border: `1px solid ${stat.color}25`,
                borderRadius: 10,
                padding: '14px 16px',
              }}>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{stat.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: stat.color, marginBottom: 2 }}>{stat.value}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DeepSeek MoE 架构说明 */}
      <div style={{
        background: '#111118',
        border: '1px solid #06b6d430',
        borderRadius: 16,
        padding: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#22d3ee', marginBottom: 16 }}>
          DeepSeek Fine-grained MoE 设计
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>设计特点</div>
            {[
              { icon: '🔢', title: '超细粒度专家', desc: '比 GPT-MoE 更多的小专家（256个 vs 8个），每个专家更专业' },
              { icon: '📊', title: '共享专家', desc: '部分专家始终激活（处理通用知识），其余专家竞争激活（处理专业知识）' },
              { icon: '⚖️', title: '负载均衡损失', desc: '辅助损失函数确保训练时 token 均匀分配到各专家，避免专家退化' },
              { icon: '🔄', title: 'MLA 配合', desc: '用 Multi-head Latent Attention 压缩 KV Cache，与 MoE 共同提效' },
            ].map(item => (
              <div key={item.title} style={{
                display: 'flex',
                gap: 10,
                padding: '8px 0',
                borderBottom: '1px solid #1a1a24',
              }}>
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', marginBottom: 2 }}>{item.title}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>路由算法</div>
            <div className="code-block" style={{
              background: '#0d0d14',
              border: '1px solid #2a2a3a',
              borderRadius: 8,
              padding: '12px 14px',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              lineHeight: 1.8,
              color: '#94a3b8',
            }}>
              <div><span style={{ color: '#64748b' }}># 路由器计算</span></div>
              <div>router_logits = <span style={{ color: '#818cf8' }}>x</span> <span style={{ color: '#f59e0b' }}>@</span> <span style={{ color: '#818cf8' }}>W_router</span></div>
              <br />
              <div><span style={{ color: '#64748b' }}># Softmax 概率</span></div>
              <div>probs = <span style={{ color: '#10b981' }}>softmax</span>(router_logits)</div>
              <br />
              <div><span style={{ color: '#64748b' }}># TopK 选择</span></div>
              <div>indices = <span style={{ color: '#10b981' }}>topk</span>(probs, k=<span style={{ color: '#06b6d4' }}>top_k</span>)</div>
              <br />
              <div><span style={{ color: '#64748b' }}># 归一化门控权重</span></div>
              <div>weights = probs[indices] / <span style={{ color: '#10b981' }}>sum</span>(probs[indices])</div>
              <br />
              <div><span style={{ color: '#64748b' }}># 加权求和</span></div>
              <div>out = <span style={{ color: '#10b981' }}>sum</span>(weights[i] * Expert[i](x))</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
