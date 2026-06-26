"""
LLM Demo — FastAPI 后端
提供 BPE 分词、注意力计算、MoE 路由、流式推理等 API
"""
import json
import asyncio
from typing import List, Optional
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from modules.tokenizer import tokenizer, compute_bpe_example
from modules.attention import compute_self_attention, compute_attention_steps
from modules.moe import compute_moe_routing, compute_moe_vs_dense
from modules.inference import stream_generate, compute_sampling_demo
from modules.chat import stream_chat_response, compute_context_stats, DEFAULT_SYSTEM_PROMPT

# ---- 应用初始化 ----
app = FastAPI(
    title="LLM Demo API",
    description="大语言模型原理可视化演示后端",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---- 请求/响应模型 ----

class TokenizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500, example="大语言模型通过训练学习语言")

class AttentionRequest(BaseModel):
    tokens: List[str] = Field(..., min_items=2, max_items=12)
    num_heads: int = Field(4, ge=1, le=8)
    causal: bool = True

class MoERequest(BaseModel):
    tokens: List[str] = Field(..., min_items=1, max_items=16)
    num_experts: int = Field(8, ge=2, le=16)
    top_k: int = Field(2, ge=1, le=4)

class SamplingDemoRequest(BaseModel):
    temperature: float = Field(1.0, ge=0.01, le=3.0)
    top_k: int = Field(0, ge=0, le=12)
    top_p: float = Field(1.0, ge=0.1, le=1.0)


# ---- 路由 ----

@app.get("/")
async def health_check():
    return {
        "status": "ok",
        "service": "LLM Demo API",
        "endpoints": ["/tokenize", "/tokenize/bpe-demo", "/attention",
                      "/attention/steps", "/moe", "/moe/vs-dense",
                      "/generate", "/sampling-demo"],
    }


# ── 分词器 ──

@app.post("/tokenize")
async def tokenize_text(req: TokenizeRequest):
    """BPE 分词：将文本切分为 token，返回 token IDs 和颜色"""
    result = tokenizer.encode(req.text)
    return result


@app.get("/tokenize/bpe-demo")
async def bpe_demo(text: str = Query(default="transformer model", max_length=50)):
    """BPE 合并过程演示：返回从字符到 token 的完整合并步骤"""
    result = compute_bpe_example(text)
    return result


# ── 注意力机制 ──

@app.post("/attention")
async def compute_attention(req: AttentionRequest):
    """计算 Multi-Head Self-Attention，返回注意力权重矩阵和 GQA 对比"""
    result = compute_self_attention(
        tokens=req.tokens,
        num_heads=req.num_heads,
        causal=req.causal,
    )
    return result


@app.post("/attention/steps")
async def attention_steps(req: AttentionRequest):
    """返回注意力计算的分步骤数据（用于动画展示）"""
    result = compute_attention_steps(req.tokens)
    return result


# ── MoE 路由 ──

@app.post("/moe")
async def moe_routing(req: MoERequest):
    """计算 MoE 路由分配，返回每个 token 对应的 expert 分配"""
    result = compute_moe_routing(
        tokens=req.tokens,
        num_experts=req.num_experts,
        top_k=req.top_k,
    )
    return result


@app.get("/moe/vs-dense")
async def moe_vs_dense(
    num_experts: int = Query(default=8, ge=2, le=64),
    top_k: int = Query(default=2, ge=1, le=8),
):
    """对比 MoE 与 Dense 模型的计算量和参数利用率"""
    result = compute_moe_vs_dense(num_experts=num_experts, top_k=top_k)
    return result


# ── 推理与采样 ──

@app.get("/generate")
async def generate_text(
    prompt: str = Query(..., min_length=1, max_length=200),
    max_tokens: int = Query(default=50, ge=5, le=100),
    temperature: float = Query(default=0.8, ge=0.01, le=3.0),
    top_k: int = Query(default=40, ge=0, le=200),
    top_p: float = Query(default=0.9, ge=0.1, le=1.0),
):
    """
    流式文本生成（SSE）
    模拟自回归生成过程，每步返回 token + 采样信息
    """
    async def event_stream():
        loop = asyncio.get_event_loop()

        def sync_generate():
            for chunk in stream_generate(
                prompt=prompt,
                max_tokens=max_tokens,
                temperature=temperature,
                top_k=top_k,
                top_p=top_p,
            ):
                yield chunk

        for chunk in sync_generate():
            data = json.dumps(chunk, ensure_ascii=False)
            yield f"data: {data}\n\n"
            await asyncio.sleep(0)  # 让出控制权，保持响应性

        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/sampling-demo")
async def sampling_demo(req: SamplingDemoRequest):
    """采样参数演示：实时计算不同参数下的概率分布变化"""
    result = compute_sampling_demo(
        temperature=req.temperature,
        top_k=req.top_k,
        top_p=req.top_p,
    )
    return result


# ── 对话流程 ──

class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(system|user|assistant)$")
    content: str = Field(..., min_length=1, max_length=2000)

class ChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(..., min_items=1, max_items=40)
    temperature: float = Field(0.8, ge=0.01, le=2.0)
    top_k: int = Field(40, ge=0, le=100)
    top_p: float = Field(0.9, ge=0.1, le=1.0)


@app.get("/chat/default-system")
async def get_default_system():
    """返回默认系统提示词"""
    return {"system_prompt": DEFAULT_SYSTEM_PROMPT}


@app.post("/chat/context")
async def analyze_context(req: ChatRequest):
    """分析对话上下文，返回 token 统计、KV Cache 大小等信息"""
    messages = [m.dict() for m in req.messages]
    stats = compute_context_stats(messages)
    return stats


@app.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    """
    流式对话回复（SSE，通过 POST body 传入历史消息）
    每步返回当前 pipeline 阶段 + token + 采样信息
    """
    messages = [m.dict() for m in req.messages]

    async def event_stream():
        def sync_gen():
            return stream_chat_response(
                messages=messages,
                temperature=req.temperature,
                top_k=req.top_k,
                top_p=req.top_p,
            )

        for chunk in sync_gen():
            data = json.dumps(chunk, ensure_ascii=False)
            yield f"data: {data}\n\n"
            await asyncio.sleep(0)

        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
