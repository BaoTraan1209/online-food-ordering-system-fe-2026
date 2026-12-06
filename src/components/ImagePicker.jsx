import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const MAX_MB = 2;
const ACCEPT = 'image/jpeg,image/png,image/webp';

/**
 * Chọn ảnh + xem trước. Chưa tải lên ngay – form cha sẽ tải khi bấm Lưu.
 *   currentUrl: ảnh đang có trên server
 *   file / onChange(file): file người dùng vừa chọn
 *   onRemove: (tùy chọn) nút xóa ảnh hiện tại
 */
export default function ImagePicker({ label = 'Hình ảnh', currentUrl, file, onChange, onRemove, error, round = false }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!ACCEPT.split(',').includes(f.type)) return setLocalError('Chỉ nhận ảnh JPG, PNG, WEBP.');
    if (f.size > MAX_MB * 1024 * 1024) return setLocalError(`Ảnh tối đa ${MAX_MB}MB.`);
    setLocalError('');
    onChange(f);
  };

  const shown = preview || currentUrl;

  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="image-picker">
        <button
          type="button"
          className={`image-picker-box ${round ? 'round' : ''}`}
          onClick={() => inputRef.current?.click()}
          title="Chọn ảnh"
        >
          {shown ? <img src={shown} alt="" /> : <Icon name="plus" size={22} />}
        </button>
        <div className="image-picker-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => inputRef.current?.click()}>
            {shown ? 'Đổi ảnh' : 'Chọn ảnh'}
          </button>
          {file && (
            <button type="button" className="link" onClick={() => onChange(null)}>Bỏ ảnh vừa chọn</button>
          )}
          {!file && currentUrl && onRemove && (
            <button type="button" className="link danger-link" onClick={onRemove}>Xóa ảnh hiện tại</button>
          )}
          <small className="field-hint">JPG, PNG, WEBP – tối đa {MAX_MB}MB</small>
        </div>
        <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={pick} />
      </div>
      {(localError || error) && <span className="field-error">{localError || error}</span>}
    </div>
  );
}
