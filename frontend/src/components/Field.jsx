export default function Field({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = true,
  autoComplete,
  accept,
}) {
  const shared =
    'w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-[15px] text-gray-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20';

  return (
    <label className="block space-y-1.5" htmlFor={id}>
      <span className="text-sm font-medium text-gray-700">{label}</span>
      {type === 'file' ? (
        <input
          id={id}
          type="file"
          accept={accept}
          required={required}
          onChange={onChange}
          className={`${shared} file:mr-3 file:rounded-md file:border-0 file:bg-gray-800 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white`}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          className={shared}
        />
      )}
    </label>
  );
}
