import { useState } from 'react';
import { listIngredients, listTransactions, TX_TYPE } from '../../services/inventory';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import TxTable from './TxTable';

// INVENTORY – 7. Lịch sử kho: nhập, xuất, trừ kho tự động, hoàn kho
export default function InventoryHistory() {
  const [type, setType] = useState('');
  const [ingredientId, setIngredientId] = useState('');
  const { data: ingredients } = useData(listIngredients, [], { initial: [] });
  const { data: tx, loading } = useData(() => listTransactions({ type, ingredientId }), [type, ingredientId], { initial: [] });

  return (
    <div className="page">
      <PageHeader title="Lịch sử kho" />
      <div className="toolbar">
        <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tất cả loại giao dịch</option>
          {Object.entries(TX_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="select" value={ingredientId} onChange={(e) => setIngredientId(e.target.value)}>
          <option value="">Tất cả nguyên liệu</option>
          {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </div>
      {loading ? <Loading /> : <TxTable rows={tx} />}
    </div>
  );
}
