export interface BayesRow {
  label: string;
  carrier: string;
  non: string;
}

export function BayesTable({ caption, rows }: { caption: string; rows: BayesRow[] }) {
  return (
    <table className="w-full text-sm tabular">
      <caption className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-muted">{caption}</caption>
      <thead>
        <tr className="border-b border-line text-left">
          <th scope="col" className="py-2 pr-3 font-medium text-muted"> </th>
          <th scope="col" className="py-2 pr-3 font-semibold">Carrier</th>
          <th scope="col" className="py-2 font-semibold">Not a carrier</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-line last:border-0">
            <th scope="row" className="py-2 pr-3 text-left font-medium text-muted">{r.label}</th>
            <td className="py-2 pr-3">{r.carrier}</td>
            <td className="py-2">{r.non}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
