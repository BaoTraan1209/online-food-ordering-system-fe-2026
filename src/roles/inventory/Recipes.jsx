
import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Alert, Button, Modal, useToast } from '../../components/ui';
import { listIngredients, listRecipes, saveRecipe } from '../../services/inventory';
import { parseError } from '../../api/client';
import { useData } from '../../shared/hooks';
import { Loading, PageHeader } from '../../shared/components';
import { formatQty } from '../../utils/format';

// Modal chỉnh sửa định mức
function RecipeEditor({ recipe, ingredients, onClose, onSaved }) {
  const [lines, setLines] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLines(
      recipe.lines.map((l) => ({
        ingredientId: String(l.ingredientId),
        amount: String(l.amount)
      }))
    );
    setError('');
  }, [recipe]);

  const set = (i, k, v) => {
    setLines((ls) =>
      ls.map((l, idx) =>
        idx === i ? { ...l, [k]: v } : l
      )
    );
  };

  const save = async () => {
    setError('');

    if (lines.some((l) =>
      !l.ingredientId ||
      !Number.isFinite(Number(l.amount)) ||
      Number(l.amount) <= 0
    )) {
      return setError('Vui lòng chọn nguyên liệu và nhập số lượng lớn hơn 0.');
    }

    if (new Set(lines.map((l) => l.ingredientId)).size !== lines.length) {
      return setError('Không được chọn trùng nguyên liệu.');
    }

    setSaving(true);

    try {
      await saveRecipe(recipe.dishId, lines);
      onSaved(`Đã lưu định mức ${recipe.dishName}.`);
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={true}
      title={`Định mức: ${recipe.dishName}`}
      onClose={() => !saving && onClose()}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={saving}
          >
            Hủy
          </Button>

          <Button onClick={save} loading={saving} disabled={saving}>
            Lưu định mức
          </Button>
        </>
      }
    >
      <div className="stack">
        <Alert onClose={() => setError('')}>
          {error}
        </Alert>

        <strong>Nguyên liệu cho 1 suất</strong>

        {!lines.length && (
          <p className="muted">
            Chưa khai báo nguyên liệu.
          </p>
        )}

        {lines.map((l, i) => {
          const ing = ingredients.find(
            (x) => String(x.id) === l.ingredientId
          );

          return (
            <div key={i} className="recipe-line">
              <select
                className="select"
                value={l.ingredientId}
                onChange={(e) =>
                  set(i, 'ingredientId', e.target.value)
                }
              >
                <option value="">— Nguyên liệu —</option>

                {ingredients.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>

              <div className="price-cell">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={l.amount}
                  placeholder="0"
                  onChange={(e) =>
                    set(i, 'amount', e.target.value)
                  }
                />

                <span>{ing?.unit || ''}</span>
              </div>

              <button
                className="icon-btn"
                aria-label="Bỏ dòng"
                onClick={() =>
                  setLines((ls) =>
                    ls.filter((_, idx) => idx !== i)
                  )
                }
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
          );
        })}

        <Button
          variant="ghost"
          className="btn-sm"
          onClick={() =>
            setLines((ls) => [
              ...ls,
              { ingredientId: '', amount: '' }
            ])
          }
        >
          <Icon name="plus" size={15} />
          Thêm nguyên liệu
        </Button>

        <small className="muted">
          Kho tự trừ theo định mức × số suất khi đơn
          được thanh toán (VNPay) hoặc xác nhận (COD).
          Mỗi đơn chỉ trừ một lần.
        </small>
      </div>
    </Modal>
  );
}

// Tìm kiếm không phân biệt dấu tiếng Việt
const plain = (s) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

// INVENTORY – 5. Công thức & định mức
export default function Recipes() {
  const [toast, showToast] = useToast();
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');

  const { data: recipes, loading, reload } = useData(
    listRecipes, [], { initial: [] }
  );

  const { data: ingredients } = useData(
    listIngredients, [], { initial: [] }
  );

  const list = recipes.filter((r) =>
    plain(r.dishName).includes(plain(q.trim()))
  );

  const onSaved = (message) => {
    setEditing(null);
    showToast(message);
    reload(true);
  };

  return (
    <div className="page">
      {toast}

      <PageHeader title="Công thức & định mức" />

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={17} />

          <input
            placeholder="Tìm kiếm món ăn..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {loading ? <Loading /> : (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Món ăn</th>
                <th>Nguyên liệu</th>
                <th className="right">Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {list.map((r) => (
                <tr key={r.dishId}>
                  <td>
                    <strong>{r.dishName}</strong>
                  </td>

                  <td>
                    {r.lines.length ? (
                      r.lines.map((l) => (
                        <div key={l.ingredientId}>
                          {l.ingredientName}: {formatQty(l.amount)} {l.unit}
                        </div>
                      ))
                    ) : (
                      <span className="muted">
                        Chưa có định mức
                      </span>
                    )}
                  </td>

                  <td className="right nowrap">
                    <Button
                      variant="ghost"
                      className="btn-sm"
                      onClick={() => setEditing(r)}
                    >
                      Sửa
                    </Button>
                  </td>
                </tr>
              ))}

              {!list.length && (
                <tr>
                  <td
                    colSpan={3}
                    className="muted"
                    style={{ textAlign: 'center' }}
                  >
                    Không có món ăn phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <RecipeEditor
          recipe={editing}
          ingredients={ingredients}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}
