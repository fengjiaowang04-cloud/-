
import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  Upload, 
  Loader2, 
  Copy, 
  CheckCircle2, 
  RefreshCcw, 
  Image as ImageIcon,
  AlertCircle,
  Languages,
  Sparkles,
  Zap,
  MousePointer2
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const App: React.FC = () => {
  const [image, setImage] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setError("文件过大，请上传 15MB 以内的图片");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImage(result);
        setBase64(result.split(',')[1]);
        setPrompt('');
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const generatePrompt = async () => {
    if (!base64) return;
    setIsLoading(true);
    setError(null);
    setPrompt('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const systemInstruction = `
        你是一个全球顶级的 AI 绘画提示词专家。请分析用户提供的图片，并输出一套专业的中英文双语提示词，用于在 Midjourney, Stable Diffusion, DALL-E 3 等模型中重新生成类似风格的图片。
        
        输出格式要求：
        1. 必须明确分为“### 中文提示词”和“### English Prompt”两个章节。
        2. 每一段提示词必须严格按照以下拆解优先级组织内容（不要在输出中写出 P0/P1 字样，但结构需符合）：
        
        【优先级 P0】文字与排版内容：
        - 明确提取并列出图中的具体文字（汉字或字符）。
        - 描述字体风格（例如：苍劲有力的毛笔书法、复古发光的霓虹文字、冷峻的金属拉丝文字、3D 浮雕建模效果等）。
        - 详细说明文字的排版布局（例如：视觉中心对齐、对角线分布、作为背景底纹等）。
        
        【优先级 P1】画面核心细节：
        - 描述核心主体及其动作/状态。
        - 描述画面中所有关键装饰元素和环境背景。
        - 刻画材质纹理（例如：丝绸的垂坠感、磨砂玻璃的透光性、高级皮革的纹路、皮肤的细腻毛孔等）。
        - 描述元素间的物理交互（例如：手持物品的姿态、光线投射的角度关系）。
        
        【优先级 P2】光影渲染与整体风格：
        - 说明光源类型与方向（例如：戏剧性的顶光、柔和的侧方窗光、丁达尔效应、环境全局漫反射）。
        - 说明渲染精度与艺术风格（例如：8K 超清细节、虚幻引擎 5 渲染效果、赛博朋克极简风格、复古胶片颗粒感、皮克斯 3D 卡通渲染等）。
        
        输出约束：
        - 必须中文在前，英文在后。
        - 英文提示词部分应使用最地道的 AI 绘图指令词汇。
        - 禁止输出任何分析过程，直接给出提示词全文。
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              { text: "分析此图，生成中英双语提示词，文字内容优先。" },
              { inlineData: { mimeType: 'image/jpeg', data: base64 } }
            ]
          }
        ],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.5,
        }
      });

      const textOutput = response.text;
      if (textOutput) {
        setPrompt(textOutput);
      } else {
        throw new Error("模型响应异常，请重试");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "生成提示词时出错，请检查网络连接或 API 配置");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (prompt) {
      navigator.clipboard.writeText(prompt);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 md:py-16 md:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-600 font-bold text-sm tracking-wider uppercase animate-float">
            <Sparkles size={16} />
            AI-Powered Image Analyzer
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tight">
            灵感画笔 <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Pro</span>
          </h1>
          <p className="text-slate-500 text-lg md:text-xl max-w-2xl mx-auto font-medium">
            一键解码图像视觉基因，生成专业的双语绘画指令
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* Upload & Preview Area */}
          <div className="space-y-6">
            <div 
              className={`relative group h-[450px] md:h-[550px] rounded-[2.5rem] border-4 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center
                ${image ? 'border-indigo-100 shadow-inner' : 'border-slate-200 hover:border-indigo-400 bg-white/50 hover:bg-white shadow-sm'}`}
              onClick={() => !image && fileInputRef.current?.click()}
            >
              {image ? (
                <>
                  <img src={image} alt="Preview" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-sm">
                    <button 
                      onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                      className="px-6 py-3 bg-white rounded-2xl text-indigo-600 font-bold flex items-center gap-2 hover:scale-105 transition-transform"
                    >
                      <RefreshCcw size={20} />
                      更换图片
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center space-y-6 px-12">
                  <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-violet-500 text-white rounded-[2rem] flex items-center justify-center mx-auto shadow-xl shadow-indigo-200 group-hover:scale-110 transition-transform">
                    <Upload size={40} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-800">上传灵感素材</h3>
                    <p className="text-slate-400 mt-2 font-medium">支持海报、摄影、插画等多种类型图片</p>
                  </div>
                  <div className="flex gap-2 justify-center">
                    <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold uppercase">Max 15MB</span>
                    <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold uppercase">PNG / JPG</span>
                  </div>
                </div>
              )}
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </div>

            {image && (
              <button
                onClick={generatePrompt}
                disabled={isLoading}
                className="w-full h-20 bg-slate-900 text-white rounded-[1.5rem] font-bold text-xl shadow-2xl hover:bg-black active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-4 group"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" size={28} />
                ) : (
                  <>
                    <Zap className="text-yellow-400 group-hover:scale-125 transition-transform" fill="currentColor" size={28} />
                    <span>即刻生成专业提示词</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Results Area */}
          <div className="flex flex-col h-full lg:min-h-[646px]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-3 h-10 bg-indigo-600 rounded-full shadow-lg shadow-indigo-200" />
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">生成结果</h2>
              </div>
              {prompt && (
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-2 px-6 py-3 bg-indigo-600 rounded-2xl text-sm font-bold text-white hover:bg-indigo-700 transition-all active:scale-95 shadow-lg shadow-indigo-200"
                >
                  {isCopied ? (
                    <><CheckCircle2 size={18} /> 已复制</>
                  ) : (
                    <><Copy size={18} /> 复制全部</>
                  )}
                </button>
              )}
            </div>

            <div className="flex-1 glass-card rounded-[2.5rem] p-8 border border-slate-100 relative overflow-y-auto custom-scrollbar max-h-[700px]">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center h-full space-y-6">
                  <div className="relative">
                    <Loader2 className="animate-spin text-indigo-500" size={80} strokeWidth={1.5} />
                    <div className="absolute inset-0 flex items-center justify-center text-indigo-500">
                      <Sparkles size={24} />
                    </div>
                  </div>
                  <div className="text-center animate-pulse">
                    <p className="text-2xl font-bold text-slate-800">AI 正在捕捉细节</p>
                    <p className="text-slate-400 mt-2">正在翻译视觉语言为中英提示词...</p>
                  </div>
                </div>
              ) : prompt ? (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {prompt.split('\n').map((line, i) => {
                    if (line.startsWith('###')) {
                      return (
                        <div key={i} className="flex items-center gap-3 mt-12 mb-6 group">
                          <span className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-100 group-hover:rotate-12 transition-transform">
                            <Languages size={18}/>
                          </span>
                          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">
                            {line.replace('###', '').trim()}
                          </h3>
                        </div>
                      );
                    }
                    return (
                      <p key={i} className="text-slate-600 leading-relaxed text-lg font-medium tracking-tight">
                        {line}
                      </p>
                    );
                  })}
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center h-full text-rose-500 space-y-4">
                  <AlertCircle size={70} className="opacity-30" />
                  <p className="font-bold text-xl">{error}</p>
                  <button onClick={generatePrompt} className="px-8 py-3 bg-rose-50 text-rose-600 rounded-2xl font-bold hover:bg-rose-100 transition-all">重试</button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-300 space-y-8 text-center px-10">
                  <div className="w-32 h-32 bg-slate-50 rounded-[3rem] flex items-center justify-center shadow-inner border border-slate-100">
                    <MousePointer2 size={60} className="opacity-10" />
                  </div>
                  <div className="space-y-2">
                    <p className="text-2xl font-bold text-slate-400">等待输入素材</p>
                    <p className="text-slate-300">左侧上传图片后，这里将展示详细的中英文分析词</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-100 shadow-sm space-y-3">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <span className="font-black text-lg">P0</span>
            </div>
            <h4 className="font-bold text-slate-800">文字与排版</h4>
            <p className="text-slate-500 text-sm">精准提取图中文字并描述字体风格与空间布局逻辑。</p>
          </div>
          <div className="p-6 rounded-3xl bg-white border border-slate-100 shadow-sm space-y-3">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <span className="font-black text-lg">P1</span>
            </div>
            <h4 className="font-bold text-slate-800">核心视觉细节</h4>
            <p className="text-slate-500 text-sm">深度分析材质、纹理、背景及元素间的物理交互关系。</p>
          </div>
          <div className="p-6 rounded-3xl bg-white border border-slate-100 shadow-sm space-y-3">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
              <span className="font-black text-lg">P2</span>
            </div>
            <h4 className="font-bold text-slate-800">艺术光影渲染</h4>
            <p className="text-slate-500 text-sm">提供符合专业 3D 渲染与摄影逻辑的风格及光效术语。</p>
          </div>
        </div>

        <footer className="text-center pb-12">
          <p className="text-slate-400 text-sm font-medium">© 2024 Inspiration Brush Pro · 让 AI 更懂你的创意意图</p>
        </footer>
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
