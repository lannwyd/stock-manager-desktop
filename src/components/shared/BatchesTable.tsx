import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMonthYear, type BatchWithLocation } from '../../lib/inventory';

type BatchesTableProps = {
  batches: BatchWithLocation[];
  warehouseName?: string;
  showLotInSubtext?: boolean;
};

export function BatchesTable({
  batches,
  warehouseName,
  showLotInSubtext = false,
}: BatchesTableProps) {
  return (
    <div className="bg-white border border-[#dce5e9] rounded-[16px] p-4 overflow-x-auto">
      <table className="w-full border-collapse text-right min-w-[640px]">
        <thead>
          <tr className="bg-[#eaf0f2] text-[#41545f] text-[15px] font-semibold">
            <th className="py-3 px-4 rounded-s-[8px] font-semibold">اسم الدواء</th>
            <th className="py-3 px-4 font-semibold">DCI</th>
            <th className="py-3 px-4 font-semibold">الموقع</th>
            <th className="py-3 px-4 font-semibold">الصلاحية</th>
            <th className="py-3 px-4 font-semibold text-center">الكمية</th>
            <th className="py-3 px-3 rounded-e-[8px] w-10" />
          </tr>
        </thead>
        <tbody className="divide-y divide-[#dce5e9]">
          {batches.map((item) => {
            const href = `/sections/${item.sectionId}/${item.floorId}/${item.id}`;
            return (
              <tr
                key={item.id}
                className="hover:bg-[#f4f7f8] transition-colors group"
              >
                <td className="py-3.5 px-4">
                  <Link to={href} className="block">
                    <span className="text-[16px] font-bold text-[#142c38] group-hover:text-[#0f665f] transition-colors">
                      {item.products?.name}
                    </span>
                    {showLotInSubtext && item.lot ? (
                      <span className="block text-[13px] text-[#41545f] mt-0.5">
                        LOT {item.lot}
                      </span>
                    ) : null}
                  </Link>
                </td>
                <td className="py-3.5 px-4 text-[15px] text-[#41545f]">
                  <Link to={href} className="block">
                    {item.products?.dci}
                  </Link>
                </td>
                <td className="py-3.5 px-4 text-[15px] text-[#41545f]">
                  <Link to={href} className="block">
                    {warehouseName} · {item.sectionName} · {item.floorName}
                  </Link>
                </td>
                <td className="py-3.5 px-4 text-[15px] text-[#142c38]" dir="ltr">
                  <Link to={href} className="block text-right">
                    {formatMonthYear(item.expiry_date)}
                  </Link>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <Link to={href} className="block">
                    <span className="text-[16px] font-bold text-[#0f665f]">
                      {item.quantity}
                    </span>
                  </Link>
                </td>
                <td className="py-3.5 px-3 text-left">
                  <Link
                    to={href}
                    className="inline-flex items-center justify-center text-[#41545f] group-hover:text-[#0f665f]"
                  >
                    <ChevronLeft size={18} />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
