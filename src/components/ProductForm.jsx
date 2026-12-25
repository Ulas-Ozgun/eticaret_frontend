function ProductForm({
  editingId,
  newProduct,
  setNewProduct,
  categories,
  filteredSubs,
  selectedSubCategory,
  setSelectedSubCategory,
  handleCategoryChange,
  previewUrl,
  handleImageChange,
  imageFile,
  bedenler,
  numaralar,
  selectedBedenler,
  setSelectedBedenler,
  selectedNumaralar,
  setSelectedNumaralar,
  showBedenler,
  showNumaralar,
  onSubmit,
  onReset,
}) {
  return (
    <form className="add-form" onSubmit={onSubmit}>
      <input
        placeholder="Ürün Adı"
        value={newProduct.name}
        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
        required
      />
      <textarea
        placeholder="Açıklama"
        value={newProduct.description}
        onChange={(e) =>
          setNewProduct({ ...newProduct, description: e.target.value })
        }
      />
      <input
        placeholder="Fiyat"
        type="number"
        value={newProduct.price}
        onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
        required
      />
      <input
        placeholder="Stok"
        type="number"
        value={newProduct.stock}
        onChange={(e) =>
          setNewProduct({
            ...newProduct,
            stock: parseInt(e.target.value, 10) || 0,
          })
        }
        required
      />

      <label>Kategori</label>
      <select value={newProduct.categoryId} onChange={handleCategoryChange} required>
        <option value="">Seçiniz</option>
        {categories.map((cat) => (
          <option key={cat.id} value={cat.id}>
            {cat.name}
          </option>
        ))}
      </select>

      <label>Alt Kategori</label>
      <select
        value={selectedSubCategory}
        onChange={(e) => setSelectedSubCategory(e.target.value)}
      >
        <option value="">Seçiniz</option>
        {filteredSubs.map((sub) => (
          <option key={sub.id} value={sub.id}>
            {sub.name}
          </option>
        ))}
      </select>

      <input type="file" accept="image/*" onChange={handleImageChange} />
      {imageFile && <span>{imageFile.name}</span>}
      {previewUrl && (
        <img src={previewUrl} width="120" alt="Önizleme" style={{ borderRadius: 8 }} />
      )}

      {showBedenler && bedenler.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <span style={{ fontWeight: "600", marginRight: "10px" }}>Bedenler:</span>
          {bedenler.map((b) => (
            <label key={b.id} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <input
                type="checkbox"
                checked={selectedBedenler.includes(b.id)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedBedenler([...selectedBedenler, b.id]);
                  } else {
                    setSelectedBedenler(selectedBedenler.filter((id) => id !== b.id));
                  }
                }}
              />
              {b.bedenAdi || b.BedenAdi || b.name}
            </label>
          ))}
        </div>
      )}

      {showNumaralar && numaralar.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
          <span style={{ fontWeight: "600", marginRight: "10px" }}>Numaralar:</span>
          {numaralar.map((n) => (
            <label key={n.id} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <input
                type="checkbox"
                checked={selectedNumaralar.includes(n.id)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedNumaralar([...selectedNumaralar, n.id]);
                  } else {
                    setSelectedNumaralar(
                      selectedNumaralar.filter((id) => id !== n.id)
                    );
                  }
                }}
              />
              {n.numara || n.NumaraDegeri || n.name}
            </label>
          ))}
        </div>
      )}

      <button type="submit">{editingId ? "💾 Güncelle" : "➕ Ürün Ekle"}</button>
      {editingId && (
        <button onClick={onReset} type="button">
          ❌ İptal
        </button>
      )}
    </form>
  );
}

export default ProductForm;
