export default function Button({
  children,
  type = 'submit',
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  onClick,
}) {
  const variants = {
    primary:
      'bg-orange-500 text-white hover:bg-orange-600 disabled:bg-orange-300 shadow-sm',
    dark: 'bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-400',
    ghost:
      'bg-transparent text-gray-700 border border-gray-300 hover:bg-gray-50 disabled:opacity-50',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-[15px] font-semibold transition ${variants[variant]} ${className}`}
    >
      {loading ? 'Please wait…' : children}
    </button>
  );
}
