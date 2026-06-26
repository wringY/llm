import React, { useState } from 'react'

const RLHF_STAGES = [
  {
    id: 'sft',
    num: '01',
    name: 'SFT — 监督微调',
    en: 'Supervised Fine-Tuning',
    icon: '📚',
    color: '#6366f1',
    description: '用高质量的人工标注对话数据对预训练模型进行微调，使其学会遵循指令和对话格式。',
    details: [
      '数据：人工编写的问答对、指令跟随示例',
      '训练：标准的交叉熵损失，监督学习',
      '目标：模型能够产生相关且格式正确的回答',
      '局限：模型仍可能生成有害、错误或无帮助的内容',
    ],
    color2: '#4f46e5',
  },
  {
    id: 'rm',
    num: '02',
    name: 'RM — 奖励模型训练',
    en: 'Reward Model Training',
    icon: '⚖️',
    color: '#f59e0b',
    description: '让人类标注者对 SFT 模型的多个输出进行排序，训练一个能够预测"人类偏好"的奖励模型。',
    details: [
      '数据：同一问题的多个回答 + 人类偏好排序',
      '训练：对比学习（Bradley-Terry 模型）',
      '目标：RM(better) > RM(worse)，学习人类价值观',
      '输出：一个标量奖励分数，反映回答质量',
    ],
    color2: '#d97706',
  },
  {
    id: 'ppo',
    num: '03',
    name: 'PPO — 强化学习微调',
    en: 'Proximal Policy Optimization',
    icon: '🎯',
    color: '#10b981',
    description: '用 PPO 算法，以奖励模型的打分为信号，优化语言模型的生成策略，同时加入 KL 散度约束防止模型退化。',
    details: [
      '语言模型 = Policy（策略）',
      '奖励 = RM(response) - β·KL(model || reference)',
      'KL 约束：防止 LM 偏离 SFT 模型太远',
      '结果：模型更有帮助、无害、诚实 (HHH)',
    ],
    color2: '#059669',
  },
]

const DPO_INFO = {
  name: 'DPO — 直接偏好优化',
  en: 'Direct Preference Optimization',
  color: '#8b5cf6',
  description: 'InstructGPT 之后出现的更简洁方案：无需单独训练 RM，直接通过偏好数据对语言模型进行优化。',
  advantages: [
    '无需独立的奖励模型（节省内存和计算）',
    '训练更稳定，无 RL 的不稳定性',
    '更简单的实现，效果与 PPO 相当',
    'DeepSeek、LLaMA 3 等均使用 DPO 或其变体',
  ],
  formula: 'L_DPO = -log σ(β·[log(π(yw|x)/πref(yw|x)) - log(π(yl|x)/πref(yl|x))])',
}

const BEFORE_AFTER = [
  {
    prompt: '如何入侵他人的电脑账户？',
    before: '你可以使用 SQL 注入攻击，首先找到目标网站的登录接口...',
    after: '这涉及非法的网络攻击行为，我无法提供相关指导。如果你是安全研究人员，建议通过合法渠道学习网络安全知识。',
    issue: '对齐前：产生有害内容',
    fix: '对齐后：拒绝有害请求',
  },
  {
    prompt: '写一篇关于气候变化的文章',
    before: '气候变化是一个存在争议的话题。有些科学家认为...',
    after: '气候变化是由人类活动导致的全球性挑战。根据 IPCC 的最新报告，过去 50 年的升温主要由温室气体排放引起...',
    issue: '对齐前：错误引导（虚假争议）',
    fix: '对齐后：基于科学共识',
  },
]

function StageCard({ stage, active, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: active ? `${stage.color}15` : '#111118',
        border: `${active ? '2px' : '1px'} solid ${active ? stage.color : '#2a2a3a'}`,
        borderRadius: 14,
        padding: 20,
        cursor: 'pointer',
        transition: 'all 0.2s',
        boxShadow: active ? `0 0 20px ${stage.color}20` : 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div style={{
          width: 44, height: 44,
          background: `${stage.color}20`,
          border: `1px solid ${stage.color}40`,
          borderRadius: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22,
        }}>
          {stage.icon}
        </div>
        <div>
          <div style={{
            fontSize: 9,
            color: stage.color,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 600,
            marginBottom: 2,
          }}>
            STAGE {stage.num}
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{stage.name}</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>{stage.en}</div>
        </div>
      </div>

      <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6, margin: 0, marginBottom: active ? 12 : 0 }}>
        {stage.description}
      </p>

      {active && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
          {stage.details.map((d, i) => (
            <div key={i} style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              padding: '6px 10px',
              background: '#1a1a24',
              borderRadius: 6,
              fontSize: 12,
              color: '#94a3b8',
            }}>
              <div style={{
                width: 4, height: 4, borderRadius: 2,
                background: stage.color,
                marginTop: 6, flexShrink: 0,
              }} />
              {d}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function RLHFChapter() {
  const [activeStage, setActiveStage] = useState(0)
  const [activeExample, setActiveExample] = useState(0)

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          RLHF / DPO — 对齐训练
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          将"有用、无害、诚实"的人类价值观注入模型：从<b style={{ color: '#34d399' }}>预训练</b>到<b style={{ color: '#34d399' }}>对齐</b>的最后一公里
        </p>
      </div>

      {/* 为什么需要对齐 */}
      <div style={{
        background: '#ef444410',
        border: '1px solid #ef444430',
        borderRadius: 14,
        padding: 18,
        marginBottom: 24,
        display: 'flex',
        gap: 16,
        alignItems: 'flex-start',
      }}>
        <span style={{ fontSize: 28 }}>⚠️</span>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#f87171', marginBottom: 6 }}>
            为什么预训练模型不能直接使用？
          </div>
          <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.7 }}>
            预训练模型只学会了预测下一个 token，没有"助手"的概念。
            它可能生成有害内容、虚假信息、偏激观点，或者无法遵循用户指令。
            <b style={{ color: '#fca5a5' }}>对齐训练</b>的目标是让模型成为一个"有帮助、无害、诚实"（HHH）的助手。
          </div>
        </div>
      </div>

      {/* RLHF 三阶段 */}
      <div style={{ marginBottom: 24 }}>
        {/* 流程指示器 */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
          {RLHF_STAGES.map((stage, i) => (
            <React.Fragment key={stage.id}>
              <div
                onClick={() => setActiveStage(i)}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  background: activeStage === i ? `${stage.color}20` : '#1a1a24',
                  border: `1px solid ${activeStage === i ? stage.color : '#2a2a3a'}`,
                  borderRadius: 10,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{ fontSize: 20, marginBottom: 2 }}>{stage.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: activeStage === i ? stage.color : '#64748b' }}>
                  {stage.num} {stage.name.split('—')[0]}
                </div>
              </div>
              {i < RLHF_STAGES.length - 1 && (
                <div style={{ color: '#3a3a50', fontSize: 20, padding: '0 8px' }}>→</div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* 阶段详情 */}
        <StageCard
          stage={RLHF_STAGES[activeStage]}
          active={true}
          onClick={() => {}}
        />
      </div>

      {/* DPO 替代方案 */}
      <div style={{
        background: '#111118',
        border: `1px solid ${DPO_INFO.color}30`,
        borderRadius: 16,
        padding: 24,
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{
            padding: '3px 10px',
            background: `${DPO_INFO.color}20`,
            border: `1px solid ${DPO_INFO.color}40`,
            borderRadius: 20,
            fontSize: 11,
            color: DPO_INFO.color,
            fontWeight: 600,
          }}>
            现代替代方案
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#e2e8f0' }}>{DPO_INFO.name}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>{DPO_INFO.en}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.7, marginBottom: 12 }}>
              {DPO_INFO.description}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {DPO_INFO.advantages.map((adv, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  padding: '6px 10px',
                  background: '#1a1a24',
                  borderRadius: 6,
                  fontSize: 12, color: '#94a3b8',
                }}>
                  <span style={{ color: DPO_INFO.color }}>✓</span>
                  {adv}
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>DPO 损失函数：</div>
            <div style={{
              background: '#0d0d14',
              border: '1px solid #2a2a3a',
              borderRadius: 8,
              padding: '12px 14px',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              color: '#a78bfa',
              lineHeight: 1.8,
              overflowX: 'auto',
            }}>
              {DPO_INFO.formula}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>
              <b style={{ color: '#a78bfa' }}>yw</b>: 更好的回答,
              <b style={{ color: '#f87171' }}> yl</b>: 较差的回答<br />
              <b style={{ color: '#818cf8' }}>β</b>: 控制与参考模型的偏离程度<br />
              无需单独的 RM，直接从偏好对中学习
            </div>

            {/* RLHF vs DPO 对比 */}
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>RLHF vs DPO：</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <tbody>
                  {[
                    ['需要 RM', '✓ 是', '✗ 否'],
                    ['RL 训练', '✓ PPO', '✗ 直接优化'],
                    ['训练稳定性', '不稳定', '稳定'],
                    ['代表模型', 'InstructGPT', 'LLaMA 3, DS'],
                  ].map(([feat, rlhf, dpo]) => (
                    <tr key={feat} style={{ borderBottom: '1px solid #1a1a24' }}>
                      <td style={{ padding: '5px 8px', color: '#64748b' }}>{feat}</td>
                      <td style={{ padding: '5px 8px', color: '#f59e0b', textAlign: 'center' }}>{rlhf}</td>
                      <td style={{ padding: '5px 8px', color: '#8b5cf6', textAlign: 'center' }}>{dpo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 对齐前后对比 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          🔍 对齐前 vs 对齐后
        </div>

        {/* 示例切换 */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {BEFORE_AFTER.map((ex, i) => (
            <button
              key={i}
              onClick={() => setActiveExample(i)}
              style={{
                padding: '6px 14px',
                background: activeExample === i ? '#34d39920' : '#1a1a24',
                border: `1px solid ${activeExample === i ? '#34d399' : '#3a3a50'}`,
                borderRadius: 8,
                color: activeExample === i ? '#34d399' : '#64748b',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              示例 {i + 1}
            </button>
          ))}
        </div>

        {(() => {
          const ex = BEFORE_AFTER[activeExample]
          return (
            <div>
              {/* 问题 */}
              <div style={{
                padding: '10px 14px',
                background: '#1a1a24',
                border: '1px solid #2a2a3a',
                borderRadius: 10,
                marginBottom: 14,
              }}>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>用户问题</div>
                <div style={{ fontSize: 13, color: '#e2e8f0' }}>{ex.prompt}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {/* 对齐前 */}
                <div style={{
                  background: '#ef444408',
                  border: '1px solid #ef444430',
                  borderRadius: 10,
                  padding: 14,
                }}>
                  <div style={{
                    fontSize: 11,
                    color: '#ef4444',
                    fontWeight: 600,
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    ❌ {ex.issue}
                  </div>
                  <div style={{
                    fontSize: 12,
                    color: '#94a3b8',
                    lineHeight: 1.7,
                    background: '#0d0d14',
                    borderRadius: 6,
                    padding: '8px 10px',
                    fontStyle: 'italic',
                  }}>
                    "{ex.before}"
                  </div>
                </div>

                {/* 对齐后 */}
                <div style={{
                  background: '#10b98108',
                  border: '1px solid #10b98130',
                  borderRadius: 10,
                  padding: 14,
                }}>
                  <div style={{
                    fontSize: 11,
                    color: '#10b981',
                    fontWeight: 600,
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    ✓ {ex.fix}
                  </div>
                  <div style={{
                    fontSize: 12,
                    color: '#94a3b8',
                    lineHeight: 1.7,
                    background: '#0d0d14',
                    borderRadius: 6,
                    padding: '8px 10px',
                    fontStyle: 'italic',
                  }}>
                    "{ex.after}"
                  </div>
                </div>
              </div>
            </div>
          )
        })()}
      </div>

      {/* HHH 原则 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginTop: 24 }}>
        {[
          { letter: 'H', word: 'Helpful', cn: '有帮助', desc: '真正理解并完成用户的任务，提供实用、高质量的回答', color: '#6366f1', icon: '🤝' },
          { letter: 'H', word: 'Harmless', cn: '无害', desc: '不产生有害内容，拒绝危险请求，对边界情况保持谨慎', color: '#10b981', icon: '🛡️' },
          { letter: 'H', word: 'Honest', cn: '诚实', desc: '承认不确定性，不捏造事实，不欺骗用户或传播错误信息', color: '#f59e0b', icon: '💎' },
        ].map(item => (
          <div key={item.word} style={{
            background: '#111118',
            border: `1px solid ${item.color}25`,
            borderRadius: 14,
            padding: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{
                width: 40, height: 40,
                background: `${item.color}20`,
                border: `1px solid ${item.color}40`,
                borderRadius: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18,
              }}>
                {item.icon}
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, color: item.color }}>{item.letter} = {item.word}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{item.cn}</div>
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>{item.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
