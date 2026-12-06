import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Alert, Button, useToast } from '../../components/ui';
import { DISH_STATUS, listDishes, updateStatus, updateStock } from '../../services/catalog';
import { createOrder } from '../../services/orders';
import { parseError } from '../../api/client';
import { useAction, useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';

function StockInput({ dish, onSave, disabled = false }) {
  const [v, setV] = useState(String(dish.stock ?? 0));

  useEffect(() => {
    setV(String(dish.stock ?? 0));
  }, [dish.stock]);

  const commit = async () => {
    const stock = Number(v);

    if (
      v.trim() === '' ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      stock > 999
    ) {
      setV(String(dish.stock ?? 0));
      return;
    }

    if (stock !== Number(dish.stock ?? 0)) {
      try {
        await onSave(stock);
      } finally {
        setV(String(dish.stock ?? 0));
      }
    }
  };

  return (
    <input
      className="stock-input"
      type="number"
      min={0}
      max={999}
      step={1}
      value={v}
      disabled={disabled}
      onChange={(e) => setV(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) =>
        e.key === 'Enter' && e.currentTarget.blur()
      }
    />
  );
}

// MANAGER – 5. Trạng thái món: còn hàng, hết hàng, ngừng bán + số suất
export default function DishStatus() {
  const [toast, showToast] = useToast();
  const [busy, run] = useAction(showToast);
  const { data: dishes, loading, reload } = useData(() => listDishes({ includeHidden: true }), [], { initial: [] });

  return (
    <div className="page">
      {toast}

      <PageHeader
        title="Trạng thái món ăn"
        subtitle="Chuyển còn hàng / hết hàng / ngừng bán. Số suất về 0 thì món tự chuyển “Hết hàng”."
      />

      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Món</th>
                <th>Suất còn lại</th>
                <th>Trạng thái</th>
              </tr>
            </thead>

            <tbody>
              {dishes.length === 0 && (
                <tr>
                  <td colSpan={3} className="table-empty">
                    Không có món nào.
                  </td>
                </tr>
              )}

              {dishes.map((d) => (
                <tr key={d.id} className={busy === d.id ? 'row-busy' : ''}>
                  <td>
                    <div className="dish-cell">
                      <span className={`dish-thumb ${d.hasOwnImage ? '' : 'is-illustration'}`}>
                        <img src={d.image} alt="" />
                      </span>

                      <div>
                        <strong>{d.name}</strong>
                        <small className="muted">
                          {d.category?.name}
                          {d.status === 'sold_out' && Number(d.stock ?? 0) === 0
                            ? ' · hết suất'
                            : ''}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <StockInput
                      dish={d}
                      disabled={busy === d.id}
                      onSave={(v) =>
                        run(async () => {
                          await updateStock(d.id, v);
                          await reload(true);
                        }, `Đã cập nhật suất ${d.name}.`, d.id)
                      }
                    />
                  </td>

                  <td>
                    <div className="segmented">
                      {Object.entries(DISH_STATUS).map(([k, v]) => (
                        <button
                          key={k}
                          className={`seg seg-${k} ${d.status === k ? 'active' : ''}`}
                          disabled={
                            busy === d.id ||
                            (k === 'available' && Number(d.stock ?? 0) <= 0)
                          }
                          onClick={() =>
                            d.status !== k &&
                            run(async () => {
                              await updateStatus(d.id, k);
                              await reload(true);
                            }, `${d.name}: ${v.label}.`, d.id)
                          }
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && <RaceDemo dishes={dishes} />}
    </div>
  );
}