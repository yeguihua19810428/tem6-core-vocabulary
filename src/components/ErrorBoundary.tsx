import React from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { exportBugReportsJson, loadLocalBugReports, reportBug } from '../utils/bugReporter';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '未知界面异常',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    reportBug({
      source: 'auto',
      category: 'crash',
      message: error?.message || '未知渲染错误',
      stack: [error?.stack, info?.componentStack].filter(Boolean).join('\n') || undefined,
    });
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#F7F3EA] text-[#243342] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#EDE6D6] bg-[#FDFBF6] p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#FDF2F0] text-[#C94A38] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#243342]">
                星象罗盘暂时卡住了
              </h1>
              <p className="text-xs text-[#5E6E7E]">
                你的学习进度已安全保存在本地浏览器中
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#F4EFE4] border border-[#E5DCC8] p-3 text-xs text-[#3C4E5E] font-mono break-all mb-5">
            {this.state.message}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#245643] px-4 py-2.5 text-sm font-semibold text-[#FDFBF6] hover:bg-[#1D4636] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              重新加载学院
            </button>
            <button
              type="button"
              onClick={() => exportBugReportsJson(loadLocalBugReports())}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D9D0BC] bg-[#FDFBF6] px-3.5 py-2.5 text-sm font-medium text-[#2F4152] hover:bg-[#F3EDE0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              导出日志
            </button>
          </div>
        </div>
      </div>
    );
  }
}
