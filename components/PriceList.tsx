import { formatAmount } from "@/lib/format";

export interface PriceListRow {
  name: string;
  /** Price in the asset's smallest unit, as a decimal string. */
  price: string;
  limit: number;
}

interface PriceListProps {
  caption: string;
  headers: { service: string; price: string; limit: string };
  rows: readonly PriceListRow[];
  assetCode: string;
}

/** A plan's price list, set like a printed receipt: names left, figures right. */
export function PriceList({ caption, headers, rows, assetCode }: PriceListProps) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="pb-3 text-left text-sm text-chart">{caption}</caption>
      <thead>
        <tr className="border-b border-line text-sm text-chart">
          <th scope="col" className="py-2 pr-4 font-normal">
            {headers.service}
          </th>
          <th scope="col" className="py-2 pr-4 text-right font-normal">
            {headers.price}
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            {headers.limit}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name} className="border-b border-line last:border-b-0">
            <th scope="row" className="py-3 pr-4 font-normal">
              {row.name}
            </th>
            <td className="whitespace-nowrap py-3 pr-4 text-right font-mono tabular-nums">{formatAmount(BigInt(row.price), assetCode)}</td>
            <td className="py-3 text-right font-mono tabular-nums">{row.limit}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
