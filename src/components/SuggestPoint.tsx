import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { X, Send, MapPin, Camera, Loader2 } from 'lucide-react'

interface Props {
  position: [number, number]
  onClose: () => void
}

export default function SuggestPoint({ position, onClose }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [uploading, setUploading] = useState(false)
  const [sent, setSent] = useState(false)

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    setUploading(true)
    let photoUrl = ''

    if (photo) {
      const ext = photo.name.split('.').pop() || 'jpg'
      const path = `suggestions/${user.id}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('spot-photos')
        .upload(path, photo, { cacheControl: '3600', upsert: false })
      if (uploadError) {
        console.error('Upload error:', uploadError)
      } else {
        const { data: { publicUrl } } = supabase.storage
          .from('spot-photos')
          .getPublicUrl(path)
        photoUrl = publicUrl
      }
    }

    const { error: insertError } = await supabase.from('suggestions').insert({
      name,
      description,
      latitude: position[0],
      longitude: position[1],
      user_id: user.id,
      status: 'pending',
      photo_url: photoUrl || null,
    })

    setUploading(false)

    if (insertError) {
      console.error('Insert error:', insertError)
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
          <MapPin size={48} className="text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold mb-2">Заявка отправлена!</h3>
          <p className="text-gray-500 mb-4">После проверки точка появится на карте</p>
          <button onClick={onClose} className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2 rounded-xl font-medium">
            Готово
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
        <button onClick={onClose} className="float-right text-gray-400 hover:text-gray-600">
          <X size={24} />
        </button>
        <h3 className="text-xl font-bold mb-2">Предложить точку</h3>
        <p className="text-gray-500 text-sm mb-4">После модерации точка появится на карте</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Название"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            required
          />
          <textarea
            placeholder="Описание"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
            rows={3}
          />

          <label className="flex items-center gap-2 cursor-pointer text-gray-600 hover:text-amber-600 transition-colors">
            <Camera size={20} />
            <span className="text-sm">{photo ? 'Фото выбрано' : 'Прикрепить фото'}</span>
            <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
          </label>
          {photoPreview && (
            <div className="relative">
              <img src={photoPreview} alt="preview" className="w-full h-32 object-cover rounded-xl" />
              <button
                type="button"
                onClick={() => { setPhoto(null); setPhotoPreview('') }}
                className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 bg-gray-200 hover:bg-gray-300 py-3 rounded-xl font-medium">
              Отмена
            </button>
            <button type="submit" disabled={uploading} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50">
              {uploading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              {uploading ? 'Загрузка...' : 'Отправить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
