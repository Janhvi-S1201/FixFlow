export default function Pagination({ page, totalPages, onPage }) {
  if (!totalPages || totalPages <= 1) return null
  const pages = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, page + 2)
  for (let i = start; i <= end; i++) pages.push(i)

  const btn = (active) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium ${
      active ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
    }`

  return (
    <div className="mt-4 flex items-center justify-center gap-2">
      <button
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        className={`${btn(false)} disabled:opacity-40`}
      >
        Prev
      </button>
      {start > 1 && (
        <>
          <button onClick={() => onPage(1)} className={btn(false)}>1</button>
          {start > 2 && <span className="text-slate-400">…</span>}
        </>
      )}
      {pages.map((p) => (
        <button key={p} onClick={() => onPage(p)} className={btn(p === page)}>
          {p}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="text-slate-400">…</span>}
          <button onClick={() => onPage(totalPages)} className={btn(false)}>
            {totalPages}
          </button>
        </>
      )}
      <button
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
        className={`${btn(false)} disabled:opacity-40`}
      >
        Next
      </button>
    </div>
  )
}
