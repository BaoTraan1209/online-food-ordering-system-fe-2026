import { importStock, listIngredients, listTransactions } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { PageHeader } from '../../shared/components';
import TxTable from './TxTable';
import StockForm from './StockForm';

// INVENTORY – 3. Nhập kho: phiếu nhập ở TRÊN, lịch sử nhập kho ở DƯỚI
export default function ImportStock() {
  const { data: ingredients } = useData(listIngredients, [], { initial: [] });
  const { data: tx, reload } = useData(() => listTransactions({ type: 'import' }), [], { initial: [] });

  // Nhập xong → tải lại lịch sử ngay (khỏi chờ lần tự làm mới)
  const submit = async (form) => {
    const r = await importStock(form);
    reload(true);
    return r;
  };

  return (
    <div className="page stack">
      <PageHeader title="Nhập kho" />
      <StockForm type="import" ingredients={ingredients} onSubmit={submit} />
      <TxTable title="Lịch sử nhập kho" rows={tx} />
    </div>
  );
}