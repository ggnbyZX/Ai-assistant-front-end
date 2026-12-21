export function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-8 sm:mt-12 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 pb-safe">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-center sm:text-left">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            ნაბიჯი · სასკოლო AI ასისტენტი
          </span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span>არა მზა პასუხი — გააზრებული პირველი ნაბიჯი ყოველ გაკვეთილზე</span>
        </div>

        <a
          href="https://www.tbceducation.ge/"
          target="_blank"
          rel="noopener noreferrer"
          className="nabiji-press inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:border-sky-400 dark:hover:border-sky-600 transition-colors"
        >
          <img
            src="/tbc-logo.png"
            alt="თიბისი განათლება"
            className="w-5 h-5 object-contain shrink-0"
          />
          <span className="font-medium text-slate-700 dark:text-slate-200">
            თიბისი განათლება · tbceducation.ge
          </span>
        </a>
      </div>
    </footer>
  );
}
