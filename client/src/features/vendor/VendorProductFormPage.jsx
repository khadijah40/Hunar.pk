import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Save,
  ArrowLeft,
  ImagePlus,
  Film,
  X,
  Trash2,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getCategoriesApi } from '../../api/categoryApi';
import {
  getProductApi,
  createProductApi,
  updateProductApi,
  uploadProductImagesApi,
  uploadProductVideoApi,
} from '../../api/productApi';

const UNITS = ['piece', 'kg', 'g', 'dozen', 'packet', 'box', 'litre'];

const EMPTY_FORM = {
  name: '',
  category: '',
  price: '',
  compareAtPrice: '',
  unit: 'piece',
  stock: '',
  description: '',
  isAvailable: true,
  isActive: true,
  tags: '',
};

const VendorProductFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [unlimited, setUnlimited] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  // Media
  const [existingImages, setExistingImages] = useState([]);
  const [newImageFiles, setNewImageFiles] = useState([]);
  const [existingVideo, setExistingVideo] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [removeVideo, setRemoveVideo] = useState(false);

  useEffect(() => {
    getCategoriesApi({ active: true })
      .then(setCategories)
      .catch(() => toast.error('Could not load categories.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    (async () => {
      try {
        const p = await getProductApi(id);
        if (cancelled) return;
        setForm({
          name: p.name || '',
          category: p.category?._id || '',
          price: p.price != null ? String(p.price) : '',
          compareAtPrice: p.compareAtPrice != null ? String(p.compareAtPrice) : '',
          unit: p.unit || 'piece',
          stock: p.stock === -1 ? '' : String(p.stock ?? ''),
          description: p.description || '',
          isAvailable: p.isAvailable,
          isActive: p.isActive,
          tags: (p.tags || []).join(', '),
        });
        setUnlimited(p.stock === -1);
        setExistingImages(p.images || []);
        setExistingVideo(p.video || '');
      } catch (e) {
        toast.error(e.response?.data?.message || 'Could not load product.');
        navigate('/vendor/products');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
        unit: form.unit,
        stock: unlimited ? -1 : Number(form.stock) || 0,
        description: form.description.trim(),
        isAvailable: form.isAvailable,
        isActive: form.isActive,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      let productId = id;
      if (isEdit) {
        // Always pass the current image list so removals are persisted deterministically.
        payload.images = existingImages;
        if (removeVideo) payload.video = '';
        await updateProductApi(id, payload);
      } else {
        const created = await createProductApi(payload);
        productId = created._id;
      }

      // Media uploads
      if (newImageFiles.length > 0) {
        await uploadProductImagesApi(productId, newImageFiles);
      }
      if (videoFile) {
        await uploadProductVideoApi(productId, videoFile);
      }

      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/vendor/products');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading product..." />;
  }

  const imgInputKey = existingImages.join('|') + newImageFiles.length;

  return (
    <div className="max-w-3xl">
      <Link
        to="/vendor/products"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to products
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? 'Edit product' : 'Add a new product'}
        </h1>
        <p className="text-gray-500 mt-1">
          {isEdit
            ? 'Update your product details, pricing, and media.'
            : 'Fill in the details below. Your product goes live immediately after saving.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic info */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Basic info</h2>
          <Input
            label="Product name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Sourdough Loaf"
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Category <span className="text-red-500 ml-0.5">*</span>
            </label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              className="input-field"
            >
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              maxLength={2000}
              placeholder="Ingredients, what makes it special, allergens..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="isAvailable"
                checked={form.isAvailable}
                onChange={handleChange}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              Available for sale
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={handleChange}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              Visible on storefront
            </label>
          </div>
        </div>

        {/* Pricing & stock */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Pricing & stock</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Price (Rs)"
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="0"
              required
            />
            <Input
              label="Compare-at price (Rs, optional)"
              name="compareAtPrice"
              type="number"
              min="0"
              step="0.01"
              value={form.compareAtPrice}
              onChange={handleChange}
              placeholder="Show a strikethrough discount"
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Unit</label>
              <select
                name="unit"
                value={form.unit}
                onChange={handleChange}
                className="input-field"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Stock quantity
              </label>
              <Input
                name="stock"
                type="number"
                min="0"
                value={form.stock}
                onChange={handleChange}
                placeholder="e.g. 10"
                disabled={unlimited}
              />
              <label className="flex items-center gap-2 mt-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unlimited}
                  onChange={(e) => setUnlimited(e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                Unlimited stock (handmade to order)
              </label>
            </div>
            <Input
              label="Tags (comma-separated, optional)"
              name="tags"
              value={form.tags}
              onChange={handleChange}
              placeholder="fresh, organic, sugar-free"
              className="sm:col-span-2"
            />
          </div>
        </div>

        {/* Media */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Photos & video</h2>
          <p className="text-sm text-gray-500">
            Photos: JPEG, PNG, WebP or GIF, up to 5MB each (max 10 total). Video: MP4 up to 50MB.
          </p>

          {/* Existing images (edit mode) */}
          {existingImages.length > 0 && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Current photos</p>
              <div className="flex flex-wrap gap-3">
                {existingImages.map((url) => (
                  <div key={url} className="relative">
                    <img
                      src={url}
                      alt="Product"
                      className="w-20 h-20 rounded-xl object-cover border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => setExistingImages((prev) => prev.filter((u) => u !== url))}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow hover:bg-red-600"
                      aria-label="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New upload */}
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {newImageFiles.length > 0 ? `Add ${newImageFiles.length} more photo(s)` : 'Upload photos'}
          </label>
          <input
            key={imgInputKey}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(e) => setNewImageFiles((prev) => [...prev, ...Array.from(e.target.files)])}
            className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 file:text-sm file:font-medium hover:file:bg-primary-100 cursor-pointer"
          />

          {/* Video */}
          <div className="pt-2 border-t border-gray-100">
            {existingVideo && !removeVideo ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Film className="w-4 h-4 text-gray-400" />
                  <a
                    href={existingVideo}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary-600 hover:text-primary-700 underline truncate max-w-xs"
                  >
                    Current video
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setRemoveVideo(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ) : (
              <>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Upload video (optional)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/quicktime"
                  onChange={(e) => {
                    setVideoFile(e.target.files[0]);
                    setRemoveVideo(false);
                  }}
                  className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 file:text-sm file:font-medium hover:file:bg-primary-100 cursor-pointer"
                />
                {videoFile && (
                  <p className="text-xs text-gray-500 mt-1">
                    {videoFile.name} selected — will be uploaded on save.
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" fullWidth loading={saving}>
            <Save className="w-4 h-4 mr-1.5" />
            {isEdit ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default VendorProductFormPage;
