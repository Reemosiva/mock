export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-svh grid lg:grid-cols-[1.05fr_0.95fr] bg-gray-50">
      <aside className="relative hidden overflow-hidden bg-gray-900 text-white lg:flex lg:flex-col lg:justify-between p-12">
        <p className="relative font-bold text-3xl tracking-tight text-white">Mock</p>
        <div className="relative max-w-md space-y-4">
          <h1 className="text-4xl font-bold leading-tight">
            Practice interviews. Tune your resume. Walk in ready.
          </h1>
          <p className="text-gray-300 text-base leading-relaxed">
            ATS scoring and live mock interviews, built around your resume.
          </p>
        </div>
        <p className="relative text-xs text-gray-400">For students and fresh graduates</p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <p className="lg:hidden text-2xl font-bold text-orange-600 mb-6">Mock</p>
            <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
            {subtitle ? (
              <p className="mt-2 text-sm text-gray-600">{subtitle}</p>
            ) : null}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
