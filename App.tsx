
import React, { useState, useRef } from 'react';
import { 
  Camera, 
  Upload, 
  Loader2, 
  Copy, 
  CheckCircle2, 
  RefreshCcw, 
  Image as ImageIcon,
  AlertCircle,
  Languages,
  Sparkles
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const Header: React.FC = () => (
  <header className="mb-10 text-center">
    <div className="inline-flex items-center justify-center p-3 mb-4 rounded-2xl bg-indigo-50 text-indigo-600">
      <Sparkles size={32} />
    </div>
    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-3">
      灵感画笔 <span className="text-indigo-600">Pro</span>
    </h1>
    <p className="text-slate-500 text-lg max-w-xl mx-auto">
      深度解析图像视觉语言，为您生成符合主流 AI 绘画引擎逻辑的中英双语提示词。
    </p>
  </header>
);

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
      if (file.size > 10 * 1024 * 1024) {
        setError("文件过大，请上传 10MB 以内的图片");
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
        你是一个顶级的 AI 绘画提示词分析师。请分析用户提供的图片，并输出一套专业的中英文双语提示词。
        
        输出格式要求：
        1. 必须包含“### 中文提示词”和“### English Prompt”两个章节。
        2. 提示词内容必须严格遵循以下拆解优先级：
        
        【P0】文字内容 (Text Content):
        - 识别图中的汉字/字符内容。
        - 描述字体风格（毛笔书法/霓虹/金属/3D/极简等）。
        - 说明排版布局（居中/对齐方式/分布逻辑）。
        
        【P1】画面细节 (Visual Details):
        - 描述主体、构图、背景。
        - 描述材质纹理（丝绸/金属/玻璃/皮肤/面料等）。
        - 补充模糊部分的合理推断。
        - 说明元素间的空间与互动关系。
        
        【P2】光影渲染 (Lighting & Style):
        - 光源类型（丁达尔/聚光灯/漫反射/自然光）。
        - 渲染风格（写实/赛博朋克/复古胶片/UHD/8k/虚幻引擎渲染等）。
        
        约束规则：
        - 文字描述放最前面。
        - 细节要具体、可执行。
        - 不要分析过程，直接给出提示词结果。
        - 英文提示词部分应包含专业绘画术语，方便在 Midjourney 或 Stable Diffusion 中使用。
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              { text: "请基于此图，按 P0-P2 优先级生成中英双语提示词。" },
              { inlineData: { mimeType: 'image/jpeg', data: base64 } }
            ]
          }
        ],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.4,
        }
      });

      const textOutput = response.text;
      if (textOutput) {
        setPrompt(textOutput);
      } else {
        throw new Error("生成失败，请检查图片或稍后重试。");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "连接模型时发生错误");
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

  const reset = () => {
    setImage(null);
    setBase64(null);
    setPrompt('');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-12 flex flex-col items-center">
      <div className="w-full max-w-6xl bg-white rounded-[2.5rem] shadow-2xl shadow-indigo-100/50 overflow-hidden border border-white">
        <div className="p-6 md:p-12">
          <Header />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* 左侧：上传预览 */}
            <div className="flex flex-col space-y-6">
              <div 
                className={`relative group aspect-square lg:aspect-auto lg:h-[500px] rounded-3xl border-2 border-dashed transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center
                  ${image ? 'border-indigo-200' : 'border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-white'}`}
                onClick={() => !image && fileInputRef.current?.click()}
              >
                {image ? (
                  <>
                    <img src={image} alt="Original" className="w-full h-full object-contain bg-slate-100" />
                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-sm">
                      <button 
                        onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                        className="p-4 bg-white rounded-2xl text-indigo-600 font-bold flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform shadow-xl"
                      >
                        <RefreshCcw size={20} />
                        重新上传
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center px-10">
                    <div className="w-20 h-20 bg-indigo-50 text-indigo-500 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-12 transition-transform shadow-sm">
                      <Upload size={40} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-700 mb-2">选取图片进行分析</h3>
                    <p className="text-slate-400">支持主流图片格式，大小建议不超过 10MB</p>
                  </div>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>

              {image && (
                <button
                  onClick={generatePrompt}
                  disabled={isLoading}
                  className="w-full h-16 bg-indigo-600 text-white rounded-2xl font-bold text-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:translate-y-0.5 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={24} />
                      AI 深度解析中...
                    </>
                  ) : (
                    <>
                      <Languages size={24} />
                      生成双语提示词
                    </>
                  )}
                </button>
              )}
            </div>

            {/* 右侧：结果展示 */}
            <div className="flex flex-col min-h-[500px]">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-8 bg-indigo-600 rounded-full shadow-lg shadow-indigo-200" />
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">智能生成结果</h2>
                </div>
                {prompt && (
                  <button 
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 rounded-xl text-sm font-bold text-indigo-600 hover:bg-indigo-100 transition-all active:scale-95"
                  >
                    {isCopied ? (
                      <><CheckCircle2 size={16} /> 已成功复制</>
                    ) : (
                      <><Copy size={16} /> 复制全部</>
                    )}
                  </button>
                )}
              </div>

              <div className="flex-1 bg-slate-50 rounded-[2rem] p-8 border border-slate-100 relative overflow-y-auto max-h-[600px] custom-scrollbar">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center h-full space-y-6">
                    <div className="relative">
                      <Loader2 className="animate-spin text-indigo-500" size={64} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-8 h-8 bg-indigo-500/10 rounded-full animate-ping" />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-slate-700">正在解码视觉特征</p>
                      <p className="text-slate-400 mt-1">正在优化 P0 到 P2 的描述精度...</p>
                    </div>
                  </div>
                ) : prompt ? (
                  <div className="space-y-6">
                    {prompt.split('\n').map((line, i) => {
                      if (line.startsWith('###')) {
                        return (
                          <div key={i} className="flex items-center gap-2 mt-8 mb-4 border-b border-indigo-100 pb-2">
                            <span className="p-1.5 bg-indigo-600 rounded-lg text-white"><Languages size={14}/></span>
                            <h3 className="text-xl font-black text-indigo-600 uppercase tracking-wide">
                              {line.replace('###', '').trim()}
                            </h3>
                          </div>
                        );
                      }
                      const isPriorityLabel = line.includes('【P');
                      return (
                        <p key={i} className={`${isPriorityLabel ? 'font-bold text-slate-800' : 'text-slate-600'} leading-relaxed text-sm md:text-base`}>
                          {line}
                        </p>
                      );
                    })}
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center h-full text-red-500 space-y-4">
                    <AlertCircle size={64} className="opacity-50" />
                    <p className="font-bold text-lg">{error}</p>
                    <button 
                      onClick={generatePrompt} 
                      className="px-6 py-2 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-all"
                    >
                      重新尝试
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-300 space-y-6 text-center">
                    <div className="w-24 h-24 bg-white border border-slate-100 rounded-[2rem] flex items-center justify-center shadow-sm">
                      <ImageIcon size={48} className="opacity-20" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-slate-400">等待上传中</p>
                      <p className="text-sm text-slate-300 mt-1">上传一张富有创意的图片开始你的灵感之旅</p>
                    </div>
                  </div>
                )}
              </div>
              
              {prompt && (
                <button 
                  onClick={reset}
                  className="mt-6 py-3 text-slate-400 hover:text-indigo-600 text-sm font-bold flex items-center justify-center gap-2 transition-all group"
                >
                  <RefreshCcw size={16} className="group-hover:rotate-180 transition-transform duration-500" />
                  重置画布
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 底部功能条 */}
        <div className="bg-indigo-600/5 border-t border-indigo-100 px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-wrap justify-center gap-6 text-xs md:text-sm font-bold text-indigo-600/70">
            <span className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm">
              <span className="w-2 h-2 bg-green-500 rounded-full" /> P0 文字风格
            </span>
            <span className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm">
              <span className="w-2 h-2 bg-blue-500 rounded-full" /> P1 纹理交互
            </span>
            <span className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm">
              <span className="w-2 h-2 bg-purple-500 rounded-full" /> P2 光影渲染
            </span>
          </div>
          <p className="text-slate-400 text-xs font-medium">引擎：Gemini 3 Pro Visual Analyzer</p>
        </div>
      </div>
      
      <p className="mt-12 text-slate-400 text-xs tracking-widest uppercase font-bold">
        Designed for Prompt Engineering · 2024
      </p>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>
    </div>
  );
};

export default App;
