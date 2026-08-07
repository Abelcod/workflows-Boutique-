import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../store";
import { Camera, Image as ImageIcon, ArrowLeft } from "lucide-react";
import { compressImage } from "../utils";

export function EditItem() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { items, categories, activeShopId, updateItem } = useStore();

  const itemToEdit = items.find(i => i.id === id);

  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [stock, setStock] = useState("");
  const [isProcessingImg, setIsProcessingImg] = useState(false);

  useEffect(() => {
    if (itemToEdit) {
      setPhotoUrl(itemToEdit.photoUrl || "");
      setCategoryId(itemToEdit.categoryId || "");
      setDescription(itemToEdit.description || "");
      setCostPrice((itemToEdit.costPrice || 0).toString());
      setBasePrice((itemToEdit.basePrice || itemToEdit.price || 0).toString());
      setStock((itemToEdit.stockQuantity || 0).toString());
    } else {
      navigate("/inventory");
    }
  }, [itemToEdit, navigate]);

  const handleImageCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingImg(true);
      const compressedBase64 = await compressImage(file, 800, 800, 0.7);
      setPhotoUrl(compressedBase64);
    } catch (err) {
      console.error("Error processing image:", err);
      alert("Failed to process image.");
    } finally {
      setIsProcessingImg(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if (!categoryId) return alert("Please select a category.");
    if (!description || !costPrice || !basePrice || !stock) return alert("Please fill all required fields.");
    
    updateItem(id, {
      categoryId,
      description,
      costPrice: parseFloat(costPrice),
      basePrice: parseFloat(basePrice),
      stockQuantity: parseInt(stock, 10),
      photoUrl
    });

    navigate("/inventory");
  };

  if (!itemToEdit) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center space-x-4">
        <button onClick={() => navigate(-1)} className="p-2.5 bg-white border border-[#e5e1da] rounded-full hover:bg-[#fcfaf7] transition-colors">
          <ArrowLeft className="w-5 h-5 text-[#8b8c7a]" />
        </button>
        <h2 className="font-serif text-3xl font-bold text-[#8b8c7a]">Edit Item: {itemToEdit.itemNumber}</h2>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-[#ede9e1] rounded-3xl overflow-hidden shadow-sm">
        
        {/* Photo Section */}
        <div className="bg-[#fcfaf7] p-4 sm:p-8 flex flex-col items-center justify-center border-b border-[#ede9e1]">
          <div className="w-48 h-48 sm:w-64 sm:h-64 rounded-2xl bg-[#f5f2ed] border-2 border-dashed border-[#e5e1da] flex items-center justify-center relative overflow-hidden mb-6 group">
            {photoUrl ? (
              <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-4">
                <ImageIcon className="w-12 h-12 text-[#8b8c7a] opacity-30 mx-auto mb-2" />
                <p className="text-xs uppercase tracking-widest font-bold text-[#8b8c7a] opacity-60">No Image</p>
              </div>
            )}
            
            {/* Hidden File Input & Label Overlay */}
            <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white">
              <Camera className="w-8 h-8 mb-1" />
              <input 
                type="file" 
                accept="image/*" 
                capture="environment" 
                className="hidden" 
                onChange={handleImageCapture}
              />
            </label>
            
            {isProcessingImg && (
              <div className="absolute inset-0 bg-[#fcfaf7]/80 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-[#c48d70] border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
          
          <label className="inline-flex items-center px-6 py-2.5 bg-white border border-[#e5e1da] rounded-full text-sm font-bold text-[#8b8c7a] hover:bg-[#f5f2ed] cursor-pointer transition-colors shadow-sm">
            <Camera className="w-4 h-4 mr-2 text-[#c48d70]" />
            {photoUrl ? "Retake Photo" : "Take Photo"}
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              onChange={handleImageCapture} 
            />
          </label>
        </div>

        {/* Details Section */}
        <div className="p-4 sm:p-8 space-y-6">
          <div>
            <label className="block text-xs font-bold text-[#c48d70] uppercase mb-2 tracking-wider">Category <span className="text-red-400">*</span></label>
            <select 
              required
              value={categoryId} 
              onChange={e => setCategoryId(e.target.value)}
              className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
            >
              <option value="" disabled>Select category...</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.prefix})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#c48d70] uppercase mb-2 tracking-wider">Description <span className="text-red-400">*</span></label>
            <input 
              required
              type="text" 
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. Floral Summer Midi Dress"
              className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-bold text-[#c48d70] uppercase mb-2 tracking-wider">Cost Price ($) <span className="text-red-400">*</span></label>
              <input 
                required
                type="number" 
                min="0"
                step="0.01"
                value={costPrice}
                onChange={e => setCostPrice(e.target.value)}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
              />
              <p className="text-[10px] text-[#8b8c7a] mt-1 italic">Price paid for item.</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#c48d70] uppercase mb-2 tracking-wider">Base Price ($) <span className="text-red-400">*</span></label>
              <input 
                required
                type="number" 
                min="0"
                step="0.01"
                value={basePrice}
                onChange={e => setBasePrice(e.target.value)}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
              />
              <p className="text-[10px] text-[#8b8c7a] mt-1 italic">Minimum sale price.</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#c48d70] uppercase mb-2 tracking-wider">Stock <span className="text-red-400">*</span></label>
              <input 
                required
                type="number" 
                min="0"
                step="1"
                value={stock}
                onChange={e => setStock(e.target.value)}
                className="w-full px-4 py-3 bg-[#fcfaf7] border border-[#e5e1da] rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a]"
              />
            </div>
          </div>
        </div>
        
        <div className="px-8 py-6 bg-[#fcfaf7] border-t border-[#ede9e1] flex justify-end">
          <button 
            type="submit" 
            className="px-8 py-3 bg-[#8b8c7a] hover:bg-[#7a7b6a] text-white font-bold rounded-full transition-colors"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
