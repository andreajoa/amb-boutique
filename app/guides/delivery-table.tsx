import Link from "next/link";
import type { DeliveryRow } from "./select";

export function DeliveryTable({ rows, caption = "Delivery by country" }: { rows: DeliveryRow[]; caption?: string }) {
  return <div className="guide-table-wrap">
    <table className="guide-table">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Country</th><th scope="col">Timing</th><th scope="col">Delivery cost</th><th scope="col">Duties</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.code}>
        <th scope="row"><Link href={row.href}>{row.country}</Link><small>{row.currency}</small></th>
        <td data-label="Timing">{row.days}</td>
        <td data-label="Delivery cost">{row.from}</td>
        <td data-label="Duties">{row.note}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}
