import { useState } from 'react';
import { exportStock, listIngredients, listTransactions } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { PageHeader, Tabs } from '../../shared/components';
import TxTable from './TxTable';
import StockForm from './StockForm';

// INVENTORY – 4. Xuất kho
export default function ExportStock() {
  const [tab, setTab] = useState('auto');

  const { data: ingredients } = useData(
    listIngredients, [], { initial: [] }
  );

  const { data: tx, reload } = useData(
    () => listTransactions({ type: tab }),
    [tab],
    { initial: [] }
  );

  const submit = async (form) => {
    const r = await exportStock(form);
    reload(true);
    return r;
  };

  return (
    <div className="page stack">
      <PageHeader title="Xuất kho" />

      <StockForm
        type="export"
        ingredients={ingredients}
        onSubmit={submit}
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'auto', label: 'Tự trừ theo đơn' },
          { id: 'export', label: 'Xuất hủy' },
          { id: 'return', label: 'Trả NCC' },
          { id: 'adjust', label: 'Kiểm kê' }
        ]}
      />

      <TxTable title="Lịch sử xuất kho" rows={tx} />
    </div>
  );
}