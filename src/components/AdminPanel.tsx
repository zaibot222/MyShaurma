import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Check, X, Loader } from 'lucide-react'

interface Suggestion {
  id: string
  name: string
  description: string
  latitude: number
  longitude: number
  user_id: string
  status: string
  created_at: string
  photo_url?: string
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const { data } = await supabase
      .from('suggestions')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    if (data) setSuggestions(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const approve = async (s: Suggestion) => {
    await supabase.from('spots').insert({
      name: s.name,
      description: s.description,
      latitude: s.latitude,
      longitude: s.longitude,
      created_by: s.user_id,
      photo_url: s.photo_url || null,
    })
    await supabase.from('suggestions').update({ status: 'approved' }).eq('id', s.id)
    load()
  }

  const reject = async (id: string) => {
    await supabase.from('suggestions').update({ status: 'rejected' }).eq('id', id)
    load()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Заявки на модерацию</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><Loader className="animate-spin" size={32} /></div>
        ) : suggestions.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Нет новых заявок</p>
        ) : (
          <div className="space-y-3">
            {suggestions.map((s) => (
              <div key={s.id} className="border rounded-xl p-4">
                <h3 className="font-bold">{s.name}</h3>
                {s.photo_url && (
                  <img src={s.photo_url} alt={s.name} className="w-full h-28 object-cover rounded-lg my-2" />
                )}
                <p className="text-gray-600 text-sm">{s.description || '—'}</p>
                <p className="text-gray-400 text-xs mt-1">
                  {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}
                </p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => approve(s)} className="bg-green-500 hover:bg-green-600 text-white px-4 py-1.5 rounded-lg text-sm flex items-center gap-1">
                    <Check size={16} /> Принять
                  </button>
                  <button onClick={() => reject(s.id)} className="bg-red-500 hover:bg-red-600 text-white px-4 py-1.5 rounded-lg text-sm flex items-center gap-1">
                    <X size={16} /> Отклонить
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
